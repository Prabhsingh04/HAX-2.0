"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ExpandChat, ExpandSettings, ExpandShared, streamOf, type Acts } from "./Expand";
import {
  LABEL, LEVELS, NO_SOURCE, SECS, SHARED, START, count, fromOf, keysForLevel, levelOf, moreFor, readAsk, textOf, textOfKey, words,
  type Added, type Key, type Level, type Sec, type World,
} from "./model";

// Expand's live preview on v6 (shadcn/ui). Chat: Atlas has written Maya a three-point Northwind
// renewal brief for Jordan. Length in the prompt box steps the whole brief longer (Longer, Longest),
// as ChatGPT's canvas "Adjust the length" does, or adds an example to each point; Say more and Add an
// example sit beside each point, and "say more about point 2" works in the prompt box, as in Claude
// and ChatGPT. Added sentences come after Maya's own, which never change, marked as new, each with
// its source or a mark to check it. With no source for an example, Atlas asks for one (or says it
// left it out). While it writes, Send is Stop, which keeps the finished sentences. Then the word
// count before and after, with Undo and Keep. Shared UI: #deals, where Jordan asks Atlas for more on
// one point for himself, then suggests it to Maya. Settings panel: marking added text, what happens
// with no source, and the two rules that always hold. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Short draft", "Writing", "Longer draft", "One point", "No source", "Kept"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  if (w.writing) return "Writing";
  if (w.noSource !== null) return "No source";
  const fresh = w.added.filter((x) => !x.kept);
  if (fresh.length) return new Set(fresh.map((x) => x.key[0])).size === 1 ? "One point" : "Longer draft";
  if (w.note === "kept" && w.added.length) return "Kept";
  return "Short draft";
};
const TICK = 70;
const n = (k: number) => (k === 1 ? "1 sentence" : `${k} sentences`);
const totalOf = (keys: Key[]) => keys.reduce((t, k) => t + words(textOfKey(k)), 0);

export function ExpandPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const [text, setText] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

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

  // Atlas writes the added sentences a word at a time
  const writing = !!w.writing;
  useEffect(() => {
    if (!writing) return;
    const id = window.setInterval(() => setW((x) => (x.writing ? { ...x, writing: { ...x.writing, words: x.writing.words + 1 } } : x)), TICK);
    return () => window.clearInterval(id);
  }, [writing]);

  // when the last word is in: the sentences join the brief as new, to keep or undo
  useEffect(() => {
    const wr = w.writing;
    if (!wr || wr.words < totalOf(wr.keys)) return;
    const added: Added[] = [...w.added, ...wr.keys.map((key) => ({ key, kept: false }))];
    const checks = added.filter((x) => !x.kept && fromOf(x).kind === "check").length;
    // focus follows only if it was on Stop (which goes away); otherwise the person is elsewhere
    if (root.current?.querySelector("[data-action=stop]") === document.activeElement) want.current = "[data-review]";
    setW((x) => ({ ...x, added, writing: null, noSource: wr.then }));
    const ask = wr.then !== null ? ` ${w.settings.noSource === "ask" ? NO_SOURCE.question : NO_SOURCE.skipped}` : "";
    setAnnounce(`Added ${n(wr.keys.length)}, each with ${checks ? "its source or a mark to check it" : "its source"}. ${count(added, (x) => x.kept)} to ${count(added)} words. Undo or Keep is under the brief.${ask}`);
  }, [w.writing, w.added, w.settings.noSource]);

  const reply = (r: string) => { want.current = "[data-reply]"; set({ reply: r }); setAnnounce(r); };

  const start = (label: string, keys: Key[], then: Sec | null) => {
    if (!keys.length) {
      if (then === null) return;
      want.current = "[data-no-source]";
      set({ noSource: then, note: null, reply: null });
      setAnnounce(w.settings.noSource === "ask" ? NO_SOURCE.question : NO_SOURCE.skipped);
      return;
    }
    want.current = "[data-action=stop]";
    set({ writing: { label, keys, words: 0, then }, note: null, reply: null, noSource: null });
    setAnnounce(`Atlas is adding ${label}. Your points stay as they are. Stop is in the prompt box.`);
  };
  const has = (k: string) => w.added.some((x) => x.key === k);

  const a: Acts = {
    onLevel: (l: Level) => {
      if (l <= levelOf(w.added)) return;
      start(l === 1 ? "a sentence of detail on each point" : "more detail on each point", keysForLevel(w.added, l), null);
    },
    onExamples: () => {
      const keys = SECS.filter((s) => s.id !== NO_SOURCE.sec && !has(`${s.id}.ex`)).map((s) => `${s.id}.ex` as Key);
      const then = has(`${NO_SOURCE.sec}.you`) ? null : NO_SOURCE.sec;
      if (!keys.length && then === null) { reply("Each point already has an example."); return; }
      start("an example to each point", keys, then);
    },
    onMore: (s) => {
      const k = moreFor(w.added, s);
      if (!k) { reply(`That's all I have a source for on ${LABEL[s]}. Tell me what to add, or point me to a file.`); return; }
      start(`more about ${LABEL[s]}`, [k], null);
    },
    onExample: (s) => {
      if (has(`${s}.ex`) || has(`${s}.you`)) { reply(`There's already an example on ${LABEL[s]}.`); return; }
      if (s === NO_SOURCE.sec) { start("", [], s); return; }
      start(`an example for ${LABEL[s]}`, [`${s}.ex` as Key], null);
    },
    onStop: () => {
      if (!w.writing) return;
      const done = streamOf(w).filter((x) => x.done).map((x) => ({ key: x.key, kept: false }));
      const added = [...w.added, ...done];
      want.current = done.length ? "[data-review]" : "[data-brief]";
      set({ added, writing: null, note: "stopped", noSource: null });
      setAnnounce(done.length ? `Stopped. Kept ${done.length === 1 ? "the finished sentence" : `the ${done.length} finished sentences`}. ${count(added, (x) => x.kept)} to ${count(added)} words.` : "Stopped before a sentence was finished. Nothing was added.");
    },
    onUndo: () => {
      want.current = "[data-brief]";
      const added = w.added.filter((x) => x.kept);
      set({ added, note: "undone", noSource: null, reply: null });
      setAnnounce(`Undone. The brief is back to ${count(added)} words, as you had it.`);
    },
    onKeep: () => {
      want.current = "[data-brief]";
      const added = w.added.map((x) => ({ ...x, kept: true }));
      set({ added, note: "kept", noSource: null, reply: null });
      setAnnounce(`Kept. The added sentences are part of the brief now: ${count(added)} words.`);
    },
    onGive: () => {
      setText(NO_SOURCE.prefill);
      window.setTimeout(() => {
        const box = root.current?.querySelector("[data-composer]") as HTMLTextAreaElement | null;
        box?.focus();
        box?.setSelectionRange(box.value.length, box.value.length);
      }, 0);
      setAnnounce("Type the example in the prompt box. Atlas adds it to the offer, marked as from you.");
    },
    onSkip: () => {
      want.current = w.added.some((x) => !x.kept) ? "[data-review]" : "[data-brief]";
      set({ noSource: null });
      setAnnounce("Skipped. No example was added to the offer.");
    },
    onSend: (t) => {
      const said = t.trim();
      if (!said) return;
      if (w.noSource !== null && w.settings.noSource === "ask") {
        // with the prefill kept, or anything that isn't another expand request, it's the person's example
        const prefilled = /^example for the offer:/i.test(said);
        const ex = said.replace(/^example for the offer:\s*/i, "").trim();
        if (ex && (prefilled || !readAsk(said))) {
          want.current = "[data-review]";
          set({ asked: said, reply: null, noSource: null, note: null, added: [...w.added, { key: `${NO_SOURCE.sec}.you` as Key, kept: false, text: ex }] });
          setAnnounce(`Added your example to ${LABEL[NO_SOURCE.sec]}, marked as from you. Undo or Keep is under the brief.`);
          return;
        }
      }
      set({ asked: said });
      const r = readAsk(said);
      if (!r) { reply("I can say more about a point or add an example to it. Which point: Renewal, Risk or Offer?"); return; }
      if (r.kind === "longer") {
        const l = levelOf(w.added);
        if (l === 2) { reply("That's as long as I can make it with sources. Tell me what to add, or point me to a file."); return; }
        a.onLevel((l + 1) as Level);
        return;
      }
      if (r.sec === null) { a.onExamples(); return; }
      if (r.kind === "example") a.onExample(r.sec); else a.onMore(r.sec);
    },
  };

  // a state as it first appears: the settings and the shared thread carry over
  const chip = (s: string) => {
    const b: World = { ...START, settings: w.settings, shared: w.shared };
    const fresh = (keys: Key[], kept = false): Added[] => keys.map((key) => ({ key, kept }));
    const d1 = keysForLevel([], 1);
    if (s === "Short draft") setW(b);
    else if (s === "Writing") setW({ ...b, writing: { label: "a sentence of detail on each point", keys: d1, words: words(textOfKey(d1[0])) + 4, then: null } });
    else if (s === "Longer draft") setW({ ...b, added: fresh(d1) });
    else if (s === "One point") setW({ ...b, added: fresh(["1.d1"]) });
    else if (s === "No source") setW({ ...b, added: fresh(["0.ex", "1.ex"]), noSource: NO_SOURCE.sec });
    else setW({ ...b, added: fresh(d1, true), note: "kept" });
  };

  const freshAdds = w.added.filter((x) => !x.kept);
  const stream = streamOf(w);
  const signal = {
    type: "expand",
    state: stateOf(w),
    draft: {
      title: "Northwind renewal brief", for: "Jordan Lee",
      words: count(w.added) + stream.reduce((t, x) => t + words(x.text), 0),
      length: LEVELS[levelOf(w.added)].label,
      points: SECS.map((s) => ({
        label: s.label, original: s.text, original_changed: false,
        added: w.added.filter((x) => x.key[0] === String(s.id)).map((x) => ({ text: textOf(x), from: fromOf(x).label, needs_check: fromOf(x).kind === "check", new: !x.kept })),
      })),
    },
    writing: w.writing ? { adding: w.writing.label, sentences_finished: stream.filter((x) => x.done).length, of: w.writing.keys.length, stop: "keeps the finished sentences" } : null,
    change: freshAdds.length && !w.writing ? {
      sentences_added: freshAdds.length, words_before: count(w.added, (x) => x.kept), words_after: count(w.added),
      sources: freshAdds.filter((x) => fromOf(x).kind !== "check").map((x) => fromOf(x).label),
      to_check: freshAdds.filter((x) => fromOf(x).kind === "check").map((x) => textOf(x)),
      stopped_early: w.note === "stopped", actions: ["undo", "keep"],
    } : null,
    no_source: w.noSource !== null ? { point: LABEL[w.noSource], wanted: "a customer example", invented: false, then: w.settings.noSource === "ask" ? "asks the person for one" : "left out, and says so" } : null,
    settings: { mark_added_text: w.settings.mark, keep_my_wording: "always", say_where_each_fact_came_from: "always", when_no_source: w.settings.noSource === "ask" ? "ask me" : "leave it out and say so" },
    shared: { channel: SHARED.channel, viewer: "Jordan Lee", expanded_for_him: w.shared.more ? LABEL[SHARED.sec] : null, maya_brief_changed: false, suggested_to_maya: w.shared.sent },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ExpandChat w={w} a={a} text={text} setText={setText} />}
        {place === "Shared UI" && (
          <ExpandShared w={w}
            onMore={() => { want.current = "[data-shared-more]"; set({ shared: { ...w.shared, more: true } }); setAnnounce("Atlas added 2 sentences to Risk, for you only, each with its source. Maya's brief is unchanged."); }}
            onSend={() => { want.current = "[data-shared-sent]"; set({ shared: { ...w.shared, sent: true } }); setAnnounce("Suggested to Maya. She keeps or undoes the added lines in her brief."); }} />
        )}
        {place === "Settings panel" && (
          <ExpandSettings w={w} onSet={(p) => {
            setW((x) => ({ ...x, settings: { ...x.settings, ...p } }));
            if (p.mark !== undefined) setAnnounce(p.mark ? "New sentences are highlighted until you keep them." : "New sentences aren't highlighted. Undo and Keep still show.");
            if (p.noSource) setAnnounce(p.noSource === "ask" ? "With no source, Atlas asks you for one." : "With no source, Atlas leaves it out and says so.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="expand" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
