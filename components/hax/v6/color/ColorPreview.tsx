"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ColorChat, ColorDoc, ColorSettings } from "./Color";
import { ACCENTS, CLASH, SECTIONS, START, WARNING, hexOf, labelOf, written, type Accent, type Step, type World } from "./model";

// Color's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to draft the Q3 customer update;
// while it writes, the AI color glows around the working line (still if motion is off), and when it's
// done the color moves to the doc. Shared UI: each section Atlas wrote carries the accent and "Written
// by Atlas · Not reviewed" until Maya marks it reviewed; a warning inside AI text keeps the warning
// color. Settings panel: the AI color, checked against the status colors, and switches for the
// highlight and the glow. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Working", "AI text to review", "Warning in AI text", "All reviewed"] as const;
type State = (typeof STATES)[number];
const STEP: Record<State, Step> = { Working: "working", "AI text to review": "review", "Warning in AI text": "warning", "All reviewed": "reviewed" };

export function ColorPreview({ name }: { name: string }) {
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

  const state = (Object.keys(STEP) as State[]).find((k) => STEP[k] === w.step)!;
  const chip = (s: State) => setW((x) => ({ ...x, step: STEP[s], reviewed: STEP[s] === "reviewed" ? SECTIONS.map((y) => y.id) : [], stopped: false }));
  const stop = () => { want.current = "[data-reply]"; set({ step: "review", reviewed: [], stopped: true }); setAnnounce("Stopped. Atlas wrote 2 of 3 sections."); };
  const done = written(w);
  const open = () => {
    const next = SECTIONS.find((s) => done.includes(s.id) && !w.reviewed.includes(s.id));
    want.current = next ? `[data-review="${next.id}"]` : "[data-doc-title]";
    setPlace("Shared UI");
  };
  const review = (id: string) => {
    const reviewed = [...w.reviewed, id];
    const all = done.every((d) => reviewed.includes(d));
    const next = SECTIONS.find((s) => done.includes(s.id) && !reviewed.includes(s.id));
    want.current = next ? `[data-review="${next.id}"]` : "[data-doc-title]";
    set({ reviewed, step: all ? "reviewed" : w.step });
    setAnnounce(all ? "All sections reviewed. Highlights are off." : `${SECTIONS.find((s) => s.id === id)!.title} reviewed.`);
  };
  const pick = (a: Accent) => {
    const ok = ACCENTS.find((x) => x.id === a)!.ok;
    set(ok ? { pick: a, accent: a } : { pick: a });
    setAnnounce(ok ? `AI color: ${labelOf(a)}.` : CLASH);
  };

  const signal = {
    type: "color",
    ai_color: { name: labelOf(w.accent), hex: hexOf(w.accent), rejected: w.pick !== w.accent ? { name: labelOf(w.pick), reason: CLASH } : null },
    used_for: ["agent working now", "agent-written text not yet reviewed"],
    never_for: ["warning", "error", "success"],
    working: w.step === "working" ? { glow: w.glow, reduced_motion: "still glow", words: "Atlas is writing…" } : null,
    sections: SECTIONS.map((s) => ({ id: s.id, written_by: done.includes(s.id) ? "Atlas" : w.stopped ? null : "writing", reviewed: w.reviewed.includes(s.id), highlighted: done.includes(s.id) && !w.reviewed.includes(s.id) && w.highlight, label: done.includes(s.id) ? (w.reviewed.includes(s.id) ? "Written by Atlas · Reviewed by Maya Chen" : "Written by Atlas · Not reviewed") : null })),
    warning: w.step === "warning" ? { section: "churn", color: "warning", text: WARNING } : null,
    settings: { highlight: w.highlight, glow: w.glow },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ColorChat w={w} onStop={stop} onOpen={open} />}
        {place === "Shared UI" && <ColorDoc w={w} onReview={review} />}
        {place === "Settings panel" && <ColorSettings w={w} onPick={pick} onHighlight={(on) => { set({ highlight: on }); setAnnounce(on ? "Highlights on." : "Highlights off. Labels stay."); }} onGlow={(on) => { set({ glow: on }); setAnnounce(on ? "Glow on." : "Glow off."); }} />}
        {place === "State signal" && (
          <pre data-pattern="color" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
