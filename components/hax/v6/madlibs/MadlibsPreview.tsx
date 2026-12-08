"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { MadlibChat, MadlibSettings, MadlibShared, type Acts } from "./Madlibs";
import { EMPTY, FROM_CONTEXT, empty, hintOf, sentence, START, type Blank, type World } from "./model";

// Madlibs' live preview on v6 (shadcn/ui). Chat: “Write a [how it sounds] update for [who it's for] about
// [what it covers].” Each blank opens its choices and a field for your own words; the topic is filled in
// from #launch and says so; the whole request shows under the sentence, and Send points out any empty
// blank. Edit as text turns it into plain text. Shared UI: the team's pinned sentence in #launch, which
// doesn't change when Jordan fills it in. Settings panel: filling from context and remembering answers.
// Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Blanks to fill", "Choosing a blank", "Ready to send", "Edit as text"] as const;
type State = (typeof STATES)[number];
const FULL = { tone: "friendly", aud: "the Starter team", topic: FROM_CONTEXT.value };
const stateOf = (w: World): State => (w.mode === "text" ? "Edit as text" : w.open ? "Choosing a blank" : empty(w.v).length ? "Blanks to fill" : "Ready to send");

export function MadlibsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);

  const first = (p: boolean) => ({ v: { ...EMPTY, topic: p ? FROM_CONTEXT.value : null }, fromContext: p });
  const keep = () => ({ prefill: w.prefill, remember: w.remember, shared: w.shared });
  const chip = (s: State) => {
    const base = { ...START, ...keep(), ...first(w.prefill) };
    if (s === "Blanks to fill") setW(base);
    else if (s === "Choosing a blank") setW({ ...base, open: "aud" });
    else if (s === "Ready to send") setW({ ...base, v: { ...FULL } });
    else setW({ ...base, mode: "text", text: sentence(base.v) });
  };

  // turning context-filling on fills the topic only if it's empty; turning it off clears only what it filled
  const prefill = (on: boolean) => {
    if (on && !w.v.topic?.trim()) set({ prefill: on, v: { ...w.v, topic: FROM_CONTEXT.value }, fromContext: true });
    else if (!on && w.fromContext) set({ prefill: on, v: { ...w.v, topic: null }, fromContext: false });
    else set({ prefill: on });
  };

  const a: Acts = {
    onOpen: (b) => { want.current = w.open === b ? `[data-blank=${b}]` : `[data-panel=${b}] [role=radio]`; set({ open: w.open === b ? null : b }); },
    onPick: (b, v) => set({ v: { ...w.v, [b]: v }, fromContext: b === FROM_CONTEXT.blank ? v === FROM_CONTEXT.value && w.fromContext : w.fromContext }),
    onDone: () => {
      const b = w.open!;
      const next = empty(w.v).find((x) => x !== b);
      want.current = next ? `[data-blank=${next}]` : "[data-action=send]";
      set({ open: null });
      const H = hintOf(b).replace(/^./, (c) => c.toUpperCase());
      setAnnounce(w.v[b]?.trim() ? `${H}: ${w.v[b]}.${next ? ` Next blank: ${hintOf(next)}.` : " All blanks filled."}` : `${H} is still empty.`);
    },
    onSend: () => {
      if (w.mode === "text") { want.current = "[data-sent]"; set({ sent: w.text.trim() }); setAnnounce("Sent."); return; }
      const left = empty(w.v);
      if (left.length) {
        want.current = `[data-blank=${left[0]}]`;
        set({ tried: true, open: null });
        setAnnounce(left.length === 1 ? `1 blank left: ${hintOf(left[0])}.` : `${left.length} blanks left: ${left.map(hintOf).join(", ")}.`);
        return;
      }
      want.current = "[data-sent]"; set({ sent: sentence(w.v), open: null }); setAnnounce("Sent.");
    },
    onTextMode: () => { want.current = "[data-composer]"; set({ mode: "text", text: sentence(w.v), open: null }); setAnnounce("Your request is now plain text. Edit it freely."); },
    onBlanksMode: () => { want.current = "[data-action=text-mode]"; set({ mode: "blanks" }); setAnnounce("Back to blanks."); },
    onText: (t) => set({ text: t }),
  };

  const signal = {
    type: "madlibs",
    template: "Write a {how it sounds} update for {who it's for} about {what it covers}.",
    blanks: Object.fromEntries(Object.entries(w.v).map(([k, v]) => [hintOf(k as Blank), v?.trim() || null])),
    filled_from_context: w.fromContext && w.prefill ? { blank: hintOf(FROM_CONTEXT.blank), source: "#launch" } : null,
    empty: empty(w.v).map(hintOf),
    mode: w.mode === "text" ? "plain_text" : "blanks",
    will_send: w.mode === "text" ? w.text : sentence(w.v),
    own_words_allowed: true,
    sent: w.sent,
    settings: { fill_from_context: w.prefill, start_with_last_answers: w.remember },
    shared: { channel: "#launch", pinned_by: "Maya Chen", changes_for_others: false, used_by_jordan: w.shared === "used" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <MadlibChat w={w} a={a} />}
        {place === "Shared UI" && <MadlibShared w={w} onUse={() => { want.current = "[data-shared-status]"; set({ shared: "used" }); setAnnounce("Added to your chat with Atlas. The pinned request doesn't change for others."); }} />}
        {place === "Settings panel" && <MadlibSettings w={w} onPrefill={prefill} onRemember={(v) => set({ remember: v })} />}
        {place === "State signal" && (
          <pre data-pattern="madlibs" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
