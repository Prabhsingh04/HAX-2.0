"use client";
import { useEffect, useRef, useState } from "react";
import { useMedia } from "../fx";
import { LiveStage } from "../patterns/LiveStage";
import { StreamChat, StreamSettings, StreamShared, type Acts } from "./Streaming";
import { QUEUED, SHARED_REPLY, START, TABLE_END, TABLE_START, TOTAL, UNITS, WORDS, nextStop, reply2For, shown, type World } from "./model";

// Streaming's live preview on v6 (shadcn/ui). Chat: Maya asks for Q1 churn risk; the answer appears word
// by word (a sentence at a time with less motion) while Send is Stop; the table waits behind "Building
// the table…" until its rows are complete; Stop keeps what's written, "Stopped by you · N words", with
// Continue and Retry (the stopped one stays, 1 / 2); a message typed meanwhile waits in the box and goes
// when the answer ends. Screen readers hear the answer once, when it's finished. Shared UI: in #cs-leads
// the answer forms in the thread for everyone and notifies once. Settings panel: show answers as written or
// when finished, and what screen readers hear. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Ready", "Streaming", "Table forming", "Message queued", "Stopped", "Finished"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.asked ? "Ready" : w.queued ? "Message queued" : w.phase === "streaming" ? (!w.turn2 && shown(w.pos).table === "forming" ? "Table forming" : "Streaming") : w.phase === "stopped" ? "Stopped" : "Finished";

const P1_END = UNITS.filter((u) => u.p === 1).length;
const REPLY_STOPS = (words: string[]) => words.map((x, i) => (/[.:”]$/.test(x) ? i + 1 : 0)).filter(Boolean);

export function StreamingPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));
  const reduce = useMedia("(prefers-reduced-motion: reduce)");

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // the writing: one word per tick (the table forms over its own ticks); a sentence per tick with less motion
  useEffect(() => {
    if (w.phase !== "streaming") return;
    const unit = !w.turn2 ? UNITS[w.pos] : null;
    const delay = reduce ? 650 : unit?.p === "table" ? 170 : 85;
    const id = window.setTimeout(() => setW((x) => {
      if (x.phase !== "streaming") return x;
      if (!x.turn2) {
        const pos = reduce ? nextStop(x.pos) : x.pos + 1;
        if (pos < TOTAL) return { ...x, pos };
        // finished: a waiting message goes now
        return x.queued ? { ...x, pos: TOTAL, turn2: x.queued, queued: null, pos2: 0 } : { ...x, pos: TOTAL, phase: "done" };
      }
      const r = reply2For(x.turn2);
      const pos2 = reduce ? (REPLY_STOPS(r).find((n) => n > x.pos2) ?? r.length) : x.pos2 + 1;
      return pos2 < r.length ? { ...x, pos2 } : { ...x, pos2: r.length, phase: "done" };
    }), delay);
    return () => window.clearTimeout(id);
  }, [w.phase, w.pos, w.pos2, w.turn2, reduce]);

  // what screen readers hear: once when an answer is finished (or each paragraph, if asked for); and if
  // Stop had focus when the answer ended, focus goes back to the box rather than to the page
  const prev = useRef(w);
  useEffect(() => {
    const was = prev.current;
    prev.current = w;
    if (!w.asked || was.phase !== "streaming") return;
    const lost = () => { if (document.activeElement === document.body) { want.current = "[data-composer]"; setW((x) => ({ ...x })); } };
    if (!was.turn2 && w.turn2) { setAnnounce(`Atlas finished: ${WORDS} words and a table. Your waiting message was sent.`); lost(); return; }
    if (w.phase === "done") { setAnnounce(w.turn2 ? "Atlas finished its reply." : `Atlas finished: ${WORDS} words and a table.`); lost(); return; }
    if (w.speak === "paragraph" && !w.turn2 && w.phase === "streaming") {
      const crossed = (n: number) => was.pos < n && w.pos >= n;
      if (crossed(P1_END)) setAnnounce(shown(w.pos).p1);
      else if (crossed(TABLE_START)) setAnnounce(shown(w.pos).p2);
      else if (crossed(TABLE_END)) setAnnounce("The table is ready: 3 accounts by revenue at risk.");
    }
  }, [w]);

  // Shared UI: the channel's answer forms while you watch it, then posts once
  useEffect(() => {
    if (place !== "Shared UI" || w.sharedPos >= SHARED_REPLY.length) return;
    const stops = REPLY_STOPS(SHARED_REPLY);
    const id = window.setTimeout(() => {
      const next = reduce ? (stops.find((n) => n > w.sharedPos) ?? SHARED_REPLY.length) : w.sharedPos + 1;
      set({ sharedPos: next });
      if (next >= SHARED_REPLY.length) setAnnounce("Atlas posted its answer in #cs-leads.");
    }, reduce ? 650 : 110);
    return () => window.clearTimeout(id);
  }, [place, w.sharedPos, reduce]);

  const chip = (s: State) => {
    const base: World = { ...START, display: w.display, speak: w.speak, sharedPos: w.sharedPos };
    const on: World = { ...base, asked: true, draft: QUEUED };
    if (s === "Ready") setW(base);
    else if (s === "Streaming") setW({ ...on, phase: "streaming", pos: P1_END + 6 });
    else if (s === "Table forming") setW({ ...on, phase: "streaming", pos: TABLE_START + 2 });
    else if (s === "Message queued") setW({ ...on, phase: "streaming", pos: P1_END + 3, draft: "", queued: QUEUED });
    else if (s === "Stopped") setW({ ...on, phase: "stopped", pos: TABLE_START + 3 });
    else setW({ ...on, phase: "done", pos: TOTAL });
  };

  const a: Acts = {
    onAsk: () => { want.current = "[data-composer]"; set({ asked: true, phase: "streaming", pos: 0, draft: QUEUED }); setAnnounce("Atlas is writing. Stop is in the message box."); },
    onStop: () => {
      if (w.turn2) { want.current = "[data-answer2] [data-stopped]"; set({ phase: "stopped" }); setAnnounce(`Stopped at ${w.pos2} words.`); return; }
      want.current = "[data-answer] [data-stopped]";
      set({ phase: "stopped", ...(w.queued ? { queued: null, draft: w.queued } : {}) });
      setAnnounce(`Stopped at ${shown(w.pos).words} words.${shown(w.pos).table === "forming" ? " The table wasn't finished." : ""}${w.queued ? " Your waiting message is back in the box." : ""}`);
    },
    onContinue: () => { want.current = "[data-composer]"; set({ phase: "streaming" }); setAnnounce("Continuing from where it stopped."); },
    onRetry: () => { want.current = "[data-composer]"; set({ earlier: w.pos, attempt: 2, pos: 0, phase: "streaming", view: "now" }); setAnnounce("Writing a new answer. The first one is kept: 1 of 2."); },
    onDraft: (t) => set({ draft: t }),
    onSend: () => {
      const t = w.draft.trim();
      if (!t) return;
      want.current = "[data-composer]";
      if (w.phase === "streaming") { set({ queued: t, draft: "" }); setAnnounce(`${w.queued ? "Replaced the waiting message" : "Queued"}. It sends when Atlas finishes.`); }
      else { set({ turn2: t, draft: "", pos2: 0, phase: "streaming" }); setAnnounce("Atlas is writing."); }
    },
    onUnqueue: () => { want.current = "[data-composer]"; set({ queued: null }); setAnnounce("Removed the waiting message. It won't be sent."); },
    onView: (v) => { want.current = `[data-attempt-nav=${v === "earlier" ? "next" : "prev"}]`; set({ view: v }); setAnnounce(v === "earlier" ? "Showing the first answer." : "Showing the latest answer."); },
  };

  const s1 = shown(w.pos);
  const signal = {
    type: "streaming",
    request: w.asked ? "Summarize churn risk for Q1" : null,
    status: w.phase,
    shown: { words: s1.words, of: WORDS, table: s1.table === "whole" ? "complete" : s1.table === "forming" ? "placeholder; rows shown only when complete" : "not yet" },
    stop_available: w.phase === "streaming",
    stopped: w.phase === "stopped" ? { by: "person", kept_words: w.turn2 ? w.pos2 : s1.words, can_continue: true, can_retry: !w.turn2 } : null,
    attempts: w.earlier !== null ? [{ attempt: 1, words: shown(w.earlier).words, ended: w.earlier < TOTAL ? "stopped" : "finished" }, { attempt: 2, status: w.phase }] : null,
    queued_message: w.queued ? { text: w.queued, sends: "when the current answer finishes" } : null,
    second_message: w.turn2,
    scroll: "never forced; the person stays where they're reading",
    screen_reader: w.speak === "finished" ? "announced once, when finished" : "each paragraph, then once when finished",
    settings: { show_answers: w.display === "live" ? "as they're written" : "when finished", less_motion: reduce ? "on: a sentence at a time" : "off" },
    shared: { channel: "#cs-leads", others_see_it_forming: true, notifications: "one, when finished", posted: w.sharedPos >= SHARED_REPLY.length },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <StreamChat w={w} a={a} />}
        {place === "Shared UI" && <StreamShared w={w} onReplay={() => { want.current = "[data-shared-reply]"; set({ sharedPos: 0 }); setAnnounce("Atlas is writing in #cs-leads."); }} />}
        {place === "Settings panel" && <StreamSettings w={w} reduce={reduce} onDisplay={(v) => set({ display: v })} onSpeak={(v) => set({ speak: v })} />}
        {place === "State signal" && (
          <pre data-pattern="streaming" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
