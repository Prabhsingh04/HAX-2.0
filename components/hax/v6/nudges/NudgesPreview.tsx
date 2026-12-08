"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { NudgeChannel, NudgeChat, NudgeSettings } from "./Nudges";
import { ASKED, NUDGE, START, TIP, dayName, type World } from "./model";

// Nudges' live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for her weekly status; while Atlas
// works, one quiet tip sits under the working line; once the status is done, and because she's asked
// for it three Mondays running, Atlas offers to draft it every Monday, says why, and takes "Not now"
// or "Don't suggest this" as readily as "Set it up". Shared UI: the team channel gets the status; the
// nudge is visible only to Maya. Settings panel: tips and suggestions can be turned off or capped, and
// the schedule stopped. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Working, with a tip", "Nudge after the task", "Set up", "Declined"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "working" ? "Working, with a tip" : w.step === "nudge" ? "Nudge after the task" : w.step === "scheduled" ? "Set up" : "Declined");

export function NudgesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = root.current?.querySelector(want.current) as HTMLElement | null;
    (el?.matches("[role=group],[role=radiogroup]") ? (el.querySelector("button[data-state=on], button") as HTMLElement | null) : el)?.focus();
    want.current = null;
  }, [w, place]);

  const chip = (s: State) => {
    const keep = { tips: w.tips, often: w.often, day: w.day, time: w.time };
    if (s === "Working, with a tip") setW({ ...START, ...keep, tips: true });
    else if (s === "Nudge after the task") setW({ ...START, ...keep, step: "nudge", automations: true });
    else if (s === "Set up") setW({ ...START, ...keep, step: "scheduled" });
    else setW({ ...START, ...keep, step: "declined", declined: "later" });
  };
  const act = {
    onSetup: () => { want.current = '[data-field="day"]'; set({ setup: true }); },
    onLater: () => { want.current = "[data-outcome]"; set({ step: "declined", declined: "later", setup: false }); setAnnounce("Not now. Atlas won't bring this up again this week."); },
    onNever: () => { want.current = "[data-outcome]"; set({ step: "declined", declined: "never", automations: false, setup: false }); setAnnounce("Atlas won't suggest automating your asks."); },
  };
  const onSetupShared = () => { want.current = '[data-field="day"]'; set({ setup: true }); setPlace("Chat"); };

  const signal = {
    type: "nudges",
    tip: w.step === "working" && w.tips ? { text: TIP, shown: "while the agent works", never_while_typing: true } : null,
    nudge: w.step === "nudge" ? { text: NUDGE, why: { repeated: "weekly status", asked: ASKED }, after_task: true, visible_to: "Maya Chen only", options: ["Set it up", "Not now", "Don't suggest this"] } : null,
    setting_up: w.step === "nudge" && w.setup ? { day: dayName(w.day), time: w.time } : null,
    scheduled: w.step === "scheduled" ? { what: "weekly status draft", every: dayName(w.day), at: w.time, posts_without_asking: false } : null,
    declined: w.step === "declined" ? w.declined : null,
    settings: { tips: w.tips, suggest_automations: w.automations, at_most: w.often === "day" ? "once a day" : "once a week" },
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
        {place === "Chat" && (
          <NudgeChat
            w={w}
            {...act}
            onHideTips={() => { set({ tips: false }); setAnnounce("Tips hidden. Turn them back on in Settings."); }}
            onDay={(d) => set({ day: d })}
            onTime={(t) => set({ time: t })}
            onSave={() => { want.current = "[data-outcome]"; set({ step: "scheduled", setup: false }); setAnnounce(`Scheduled every ${dayName(w.day)} at ${w.time}.`); }}
            onCancel={() => { want.current = '[data-action="setup"]'; set({ setup: false }); }}
            onSettings={() => { want.current = '[data-action="stop"]'; setPlace("Settings panel"); }}
          />
        )}
        {place === "Shared UI" && <NudgeChannel w={w} act={{ onSetup: onSetupShared, onLater: () => { act.onLater(); want.current = "[data-channel-title]"; }, onNever: () => { act.onNever(); want.current = "[data-channel-title]"; } }} />}
        {place === "Settings panel" && (
          <NudgeSettings
            w={w}
            onTips={(v) => { set({ tips: v }); setAnnounce(v ? "Tips on." : "Tips off."); }}
            onAutomations={(v) => { set({ automations: v }); setAnnounce(v ? "Atlas can suggest automating asks you repeat." : "Atlas won't suggest automations."); }}
            onOften={(v) => set({ often: v })}
            onStop={() => { want.current = "[data-none]"; set({ step: "declined", declined: "stopped" }); setAnnounce("The weekly status isn't scheduled any more."); }}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="nudges" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
