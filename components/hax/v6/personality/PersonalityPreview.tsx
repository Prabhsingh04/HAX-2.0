"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { PersonalityChannel, PersonalityChat, PersonalitySettings } from "./Personality";
import { ANSWER, FACTS, FIXED, PUSHBACK, START, WORKSPACE, label, type Style, type World } from "./model";

// Personality's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas whether the Starter plan can
// launch on Monday; the answer is in her chosen style, bad news first, and "Just tell me it's fine"
// gets the same facts back. Shared UI: the team's launch channel, where Atlas uses the workspace's
// style, set by Acme IT. Settings panel: three styles, each previewed on the same real answer before
// it's used, and what stays the same in every style. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Default style", "Previewing a style", "New style on", "Asked to just agree"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "previewing" ? "Previewing a style" : w.step === "pushed" ? "Asked to just agree" : w.style === "balanced" ? "Default style" : "New style on");

export function PersonalityPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);

  const chip = (s: State) => {
    if (s === "Default style") setW(START);
    else if (s === "Previewing a style") setW((x) => ({ step: "previewing", style: x.style, draft: x.style === "direct" ? "warm" : "direct" }));
    else if (s === "New style on") setW({ step: "talking", style: "direct", draft: "direct" });
    else setW((x) => ({ ...x, step: "pushed", draft: x.style }));
  };
  const push = () => { want.current = '[data-reply="push"]'; setW((x) => ({ ...x, step: "pushed", draft: x.style })); };
  const change = () => { want.current = "[data-style][data-state=checked]"; setPlace("Settings panel"); };
  const draft = (s: Style) => setW((x) => ({ ...x, draft: s, step: s === x.style ? "talking" : "previewing" }));
  const apply = () => {
    want.current = "[data-in-use]";
    setAnnounce(`Atlas now uses ${label(w.draft)} in your chats.`);
    setW((x) => ({ step: "talking", style: x.draft, draft: x.draft }));
  };
  const cancel = () => { want.current = "[data-style][data-state=checked]"; setW((x) => ({ ...x, step: "talking", draft: x.style })); };

  const signal = {
    type: "personality",
    style: w.style,
    previewing: w.step === "previewing" ? w.draft : null,
    applies_to: "your chats with Atlas",
    shared_channels: { style: WORKSPACE.style, set_by: WORKSPACE.setBy },
    unchanged_by_style: FIXED,
    facts: FACTS,
    last_reply: w.step === "pushed" ? { asked: "Just tell me it's fine for Monday.", text: PUSHBACK[w.style], verdict_changed: false } : { text: ANSWER[w.style], verdict: FACTS.verdict },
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
        {place === "Chat" && <PersonalityChat w={w} onPush={push} onChange={change} />}
        {place === "Shared UI" && <PersonalityChannel w={w} />}
        {place === "Settings panel" && <PersonalitySettings w={w} onDraft={draft} onApply={apply} onCancel={cancel} />}
        {place === "State signal" && (
          <pre data-pattern="personality" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
