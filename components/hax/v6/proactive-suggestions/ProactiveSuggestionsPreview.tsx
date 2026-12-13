"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ProactiveChat, ProactiveSettings, ProactiveShared, type ChatActs } from "./ProactiveSuggestions";
import { ATTENDEES, FROM, NOTICED, OFFER, START, WHY, type World } from "./model";

// Proactive Suggestions' live preview on v6 (shadcn/ui). Chat: Atlas notices that Maya's launch review
// now clashes with Priya's moved EU payments sync, says why it's telling her, and offers to move the
// review to Friday. She can preview it (the new time, who's free, and that 4 people get an update),
// move it and undo, say not now, or say it wasn't useful and why. During focus time the suggestion
// waits. Shared UI: attendees see only the event, and the change if she makes it. Settings panel: on or
// off, what Atlas looks at, focus time, and topics turned off. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Noticed", "Previewing", "Accepted", "Held for focus time"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State | "" => (w.step === "noticed" ? "Noticed" : w.step === "preview" ? "Previewing" : w.step === "done" ? "Accepted" : w.step === "held" ? "Held for focus time" : "");

export function ProactiveSuggestionsPreview({ name }: { name: string }) {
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

  const chip = (s: State) => {
    const keep = { on: w.on, sources: w.sources, focus: w.focus, clashesOff: w.clashesOff };
    setW({ ...START, ...keep, step: s === "Noticed" ? "noticed" : s === "Previewing" ? "preview" : s === "Accepted" ? "done" : "held" });
  };
  const a: ChatActs = {
    onPreview: () => { want.current = "[data-preview-title]"; set({ step: "preview" }); },
    onBack: () => { want.current = '[data-action="preview"]'; set({ step: "noticed" }); },
    onMove: () => { want.current = "[data-outcome]"; set({ step: "done" }); setAnnounce(`Moved to ${FROM.to}. Updated invite sent to 4 people.`); },
    onUndo: () => { want.current = "[data-outcome]"; set({ step: "undone" }); setAnnounce("Moved back to Thursday. Another update sent."); },
    onLater: () => { want.current = "[data-outcome]"; set({ step: "declined", reason: null }); setAnnounce("OK. Atlas will leave it."); },
    onNotUseful: () => { want.current = "[data-reason]"; set({ askWhy: true }); },
    onReason: (r) => { want.current = "[data-outcome]"; set({ step: "declined", reason: r, askWhy: false, clashesOff: r !== "Wrong time to ask" }); setAnnounce(r === "Wrong time to ask" ? "Thanks. Noted." : "Thanks. No more suggestions about meeting clashes."); },
    onShow: () => { want.current = "[data-notice]"; set({ step: "noticed" }); },
  };

  const shown = w.on && !w.clashesOff && w.sources.calendar;
  const signal = {
    type: "proactive-suggestions",
    step: w.step,
    suggestion: shown && (w.step === "noticed" || w.step === "preview") ? { noticed: NOTICED, why: WHY, source: "calendar", offer: OFFER, changes_nothing_until_accepted: true } : null,
    preview: w.step === "preview" ? { from: FROM.when, to: FROM.to, all_free: ATTENDEES, notifies: 4 } : null,
    done: w.step === "done" ? { moved_to: FROM.to, invites_sent: 4, undo: true } : null,
    held: w.step === "held" ? { until: "11:00", reason: "focus time", urgent: false } : null,
    feedback: w.step === "declined" ? { reason: w.reason ?? "not now" } : null,
    visible_to: "Maya Chen (organizer) only",
    settings: { on: w.on, sources: w.sources, during_focus: w.focus === "hold" ? "hold until it ends" : "let urgent ones through", topics_off: w.clashesOff ? ["meeting clashes"] : [] },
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
        {place === "Chat" && <ProactiveChat w={w} a={a} />}
        {place === "Shared UI" && <ProactiveShared w={w} />}
        {place === "Settings panel" && (
          <ProactiveSettings
            w={w}
            onOn={(v) => { set({ on: v }); setAnnounce(v ? "Proactive suggestions on." : "Proactive suggestions off."); }}
            onSource={(k, v) => set({ sources: { ...w.sources, [k]: v } })}
            onFocus={(v) => set({ focus: v })}
            onClashes={() => { want.current = "[data-topics]"; set({ clashesOff: false }); setAnnounce("Suggestions about meeting clashes are back on."); }}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="proactive-suggestions" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
