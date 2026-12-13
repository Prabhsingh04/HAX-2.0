"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { IconsChat, IconsDoc, IconsSettings } from "./Icons";
import { ACTS, DOC, START, type Act, type World } from "./model";

// Icons' live preview on v6 (shadcn/ui). Chat: Atlas's header and a "Where Atlas is" row show its own
// mark plus a small icon for what it's doing in the launch plan, with words, and Pause beside it.
// Shared UI: the doc's presence row shows Atlas to everyone in it, next to the people; one click says
// who it works for and what it's doing, and Maya can pause it; its edit is marked in the text. Settings
// panel: presence to others is always on; the motion and the title marker can be turned off; a key says
// what each icon means. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Here, idle", "Reading", "Editing", "Paused"] as const;
type State = (typeof STATES)[number];
const BY: Record<State, Act> = { "Here, idle": "idle", Reading: "reading", Editing: "editing", Paused: "paused" };
const stateOf = (w: World): State => (Object.keys(BY) as State[]).find((s) => BY[s] === w.act)!;

export function IconsPreview({ name }: { name: string }) {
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

  const chip = (s: State) => { const a = BY[s]; set({ act: a, before: a === "paused" ? "editing" : a }); };
  const onPause = () => { want.current = '[data-action="resume"]'; set({ act: "paused", before: w.act }); setAnnounce(`Atlas paused. It won't read or change ${DOC} until you resume it.`); };
  const onResume = () => { want.current = '[data-action="pause"]'; set({ act: w.before }); setAnnounce(`Atlas resumed: ${ACTS[w.before].word.toLowerCase()}.`); };

  const signal = {
    type: "icons",
    agent: "Atlas",
    works_for: "Maya Chen",
    present_in: DOC,
    activity: w.act,
    words: ACTS[w.act].word,
    shown_to: "everyone in the doc",
    presence_to_others: { on: true, set_by: "Acme IT", can_turn_off: false },
    motion: w.animate && (w.act === "reading" || w.act === "editing"),
    title_marker: w.tabTitle && (w.act === "reading" || w.act === "editing"),
    can_pause: "Maya Chen only",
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
        {place === "Chat" && <IconsChat w={w} onPause={onPause} onResume={onResume} onOpen={() => { want.current = "[data-doc-title]"; set({ open: true }); setPlace("Shared UI"); }} />}
        {place === "Shared UI" && <IconsDoc w={w} onToggle={() => set({ open: !w.open })} onPause={onPause} onResume={onResume} />}
        {place === "Settings panel" && <IconsSettings w={w} onAnimate={(v) => set({ animate: v })} onTab={(v) => set({ tabTitle: v })} />}
        {place === "State signal" && (
          <pre data-pattern="icons" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
