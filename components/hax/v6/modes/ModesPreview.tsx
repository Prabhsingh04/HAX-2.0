"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ModesChat, ModesSettings, ModesShared, type Acts } from "./Modes";
import { ANSWERS, AUTO_PICK, AUTO_WHY, MODES, START, modeOf, type World } from "./model";

// Modes' live preview on v6 (shadcn/ui). Chat: the box shows Balanced next to Send; its flyout offers Quick, Balanced and
// Thorough with what each costs in time and usage, and Auto, which says what it picked and why. Each answer
// carries its mode, time and sources, and can be asked again in a deeper mode, keeping the first. Shared UI:
// in #vendors, Jordan's answer was Quick and Maya's is Thorough; her mode is only hers. Settings panel: the
// mode a conversation starts in, and Auto. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Choosing a mode", "Answered", "Auto picked", "Asked again"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.answers.length > 1 ? "Asked again" : w.answers[0]?.auto ? "Auto picked" : w.answers.length ? "Answered" : "Choosing a mode";

export function ModesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  // (a tick later, so a closing flyout has let go of focus first)
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const chip = (s: State) => {
    const base: World = { ...START, fallback: w.fallback, shared: w.shared };
    if (s === "Choosing a mode") setW({ ...base, open: true });
    else if (s === "Answered") setW({ ...base, text: "", asked: base.text, answers: [{ mode: "balanced", auto: false }] });
    else if (s === "Auto picked") setW({ ...base, auto: true, text: "", asked: base.text, answers: [{ mode: AUTO_PICK, auto: true }] });
    else setW({ ...base, mode: "quick", text: "", asked: base.text, answers: [{ mode: "quick", auto: false }, { mode: "thorough", auto: false, again: true }] });
  };

  const a: Acts = {
    onOpen: (v) => set({ open: v }),
    onPick: (m) => {
      if (m === "auto") { set({ auto: true }); setAnnounce("Auto: Atlas picks a mode for each message, and says which."); }
      else { set({ auto: false, mode: m }); setAnnounce(`${modeOf(m).name} for your next message.`); }
    },
    onText: (t) => set({ text: t }),
    onSend: () => {
      const mode = w.auto ? AUTO_PICK : w.mode;
      want.current = "[data-answer]:last-of-type";
      set({ asked: w.text.trim(), text: "", open: false, answers: [{ mode, auto: w.auto }] });
      setAnnounce(w.auto ? `Auto picked ${modeOf(mode).name}, because ${AUTO_WHY}. Answered in ${ANSWERS[mode].took}.` : `${modeOf(mode).name} answer, in ${ANSWERS[mode].took}.`);
    },
    onAgain: (m) => {
      want.current = "[data-answer]:last-of-type";
      set({ answers: [...w.answers, { mode: m, auto: false, again: true }] }); // the mode on the box stays as the person set it
      setAnnounce(`Asked again in ${modeOf(m).name}. The first answer is kept.`);
    },
  };

  const signal = {
    type: "modes",
    next_message_mode: w.auto ? "auto" : w.mode,
    modes: MODES.map((m) => ({ id: m.id, name: m.name, time: m.time, usage: m.usage, recommended: !!m.recommended })),
    auto: w.auto ? { on: true, picks: AUTO_PICK, why: AUTO_WHY } : { on: false },
    question: w.asked,
    answers: w.answers.map((x) => ({ mode: x.mode, picked_by: x.auto ? "auto" : "person", took: ANSWERS[x.mode].took, sources_read: ANSWERS[x.mode].sources, asked_again: !!x.again })),
    change_applies_to: "next message only",
    answers_labelled_with_mode: true,
    settings: { start_new_conversations_in: w.fallback, auto: w.auto },
    shared: { channel: "#vendors", modes_are_per_person: true, jordan: "quick", maya: "thorough", maya_posted: w.shared === "posted" },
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
        {place === "Chat" && <ModesChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ModesShared w={w} onPost={() => { want.current = "[data-posted]"; set({ shared: "posted" }); setAnnounce("Posted. Atlas answered in Thorough, Maya's mode."); }} />
        )}
        {place === "Settings panel" && (
          <ModesSettings
            w={w}
            onFallback={(m) => set({ fallback: m, mode: m })}
            onAuto={(v) => set({ auto: v })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="modes" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
