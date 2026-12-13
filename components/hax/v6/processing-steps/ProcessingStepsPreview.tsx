"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { StepsChat, StepsSettings, StepsShared, type Acts } from "./ProcessingSteps";
import { FAIL, SEC, SLOW, START, STEPS, TOTAL, advance, doneCount, fmt, live, report, total, type World } from "./model";

// Processing Steps' live preview on v6 (shadcn/ui). Chat: Maya asks for the Q4 churn report; Atlas names a
// four-step plan as a checklist and ticks it off, the step in progress saying what it's doing (“Pulling
// usage: 140 of 240 accounts”) and for how long; the CRM slows down and the step says why and about how much
// longer; a failed step keeps the finished ones and offers Retry step or Skip and continue; at the end the
// steps fold into “Done in 1 min 12 s · 4 steps” above the report. Send becomes Stop while it works. Shared
// UI: in #cs-leads one message is updated in place and Jordan asks for one notification at the end.
// Settings panel: every step or just the current one; notify when a long task finishes. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Ready", "Planning", "Running", "Slow step", "Step failed", "Stopped", "Done"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.asked ? "Ready" : w.phase === "planning" ? "Planning" : w.phase === "failed" ? "Step failed" : w.phase === "stopped" ? "Stopped" : w.phase === "done" ? "Done" : w.slow ? "Slow step" : "Running";
const TICK_MS = 700;

export function ProcessingStepsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // the simulated run: one tick at a time while Atlas plans or works
  const running = w.phase === "planning" || w.phase === "running";
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setW(advance), TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  // announce a new step, a slow step and the end; never every tick
  const was = useRef({ cur: -1, phase: w.phase, slow: false });
  useEffect(() => {
    const p = was.current;
    if (w.phase === "running" && (w.cur !== p.cur || p.phase !== "running")) setAnnounce(`Step ${w.cur + 1} of ${STEPS.length}: ${STEPS[w.cur].label}.`);
    else if (w.slow && !p.slow) setAnnounce(SLOW);
    else if (w.phase === "done" && p.phase !== "done") {
      setAnnounce(`Done in ${fmt(total(w))}. ${report(w).lead}`);
      // the plan folds away: if focus was on one of its steps, keep it in the run rather than lose it
      window.setTimeout(() => { if (document.activeElement === document.body) (root.current?.querySelector("[data-run]") as HTMLElement | null)?.focus(); }, 0);
    }
    was.current = { cur: w.cur, phase: w.phase, slow: w.slow };
  }, [w]);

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

  const chip = (s: State) => {
    const base: World = { ...START, show: w.show, notify: w.notify, follow: w.follow };
    const on: World = { ...base, asked: true };
    if (s === "Ready") setW(base);
    else if (s === "Planning") setW({ ...on, phase: "planning" });
    else if (s === "Running") setW({ ...on, phase: "running", cur: 1, ticks: 4, prog: 80, took: [6, null, null, null] });
    else if (s === "Slow step") setW({ ...on, phase: "running", cur: 1, ticks: 8, prog: 145, slow: true, took: [6, null, null, null] });
    else if (s === "Step failed") setW({ ...on, phase: "failed", cur: 2, ticks: 2, prog: TOTAL, took: [6, 45, null, null] });
    else if (s === "Stopped") setW({ ...on, phase: "stopped", cur: 1, ticks: 0, prog: 120, took: [6, null, null, null] });
    else setW({ ...on, phase: "done", cur: STEPS.length, prog: TOTAL, took: [6, 45, 9, 12] });
  };

  const a: Acts = {
    onAsk: () => { want.current = "[data-run]"; set({ asked: true, phase: "planning" }); setAnnounce("Planning the steps."); },
    onStop: () => {
      // the step in progress stops where it is; finished steps stay
      want.current = "[data-stopped]";
      set({ phase: "stopped", ticks: 0, slow: false });
      setAnnounce(`Stopped during step ${w.cur + 1}. ${doneCount(w)} ${doneCount(w) === 1 ? "step is" : "steps are"} kept.`);
    },
    onRetry: () => { want.current = `[data-step=${STEPS[w.cur].id}]`; set({ phase: "running", ticks: 0 }); setAnnounce(`Retrying step ${w.cur + 1}: ${STEPS[w.cur].label}.`); },
    onSkip: () => {
      const id = STEPS[w.cur].id;
      want.current = `[data-step=${id}]`;
      set({ phase: "running", skipped: [...w.skipped, id], cur: w.cur + 1, ticks: 0 });
      setAnnounce(`Skipped ${STEPS[w.cur].label}. The report won't compare with Q3.`);
    },
    onContinue: () => { want.current = "[data-run]"; set({ phase: "running", ticks: 0 }); setAnnounce(`Continuing from step ${w.cur + 1}.`); },
  };

  const signal = {
    type: "processing_steps",
    request: w.asked ? "Build the Q4 churn report" : null,
    phase: w.phase,
    plan: STEPS.map((s, i) => ({
      step: i + 1,
      label: s.label,
      status: w.skipped.includes(s.id) ? "skipped" : w.took[i] !== null ? "done" : i === w.cur && w.phase === "running" ? "in_progress" : i === w.cur && w.phase === "failed" ? "failed" : "pending",
      took_s: w.took[i],
    })),
    current: w.phase === "running" && STEPS[w.cur] ? { step: w.cur + 1, doing: live(w), so_far_s: w.ticks * SEC, progress: STEPS[w.cur].id === "usage" ? { done: w.prog, of: TOTAL } : null, slow: w.slow ? SLOW : null } : null,
    failure: w.phase === "failed" ? { step: w.cur + 1, what: FAIL, kept_steps: doneCount(w), offers: ["retry_step", "skip_and_continue"], skipping_costs: "no comparison with Q3" } : null,
    finished: w.phase === "done" ? { took_s: total(w), folded_to: `Done in ${fmt(total(w))} · ${STEPS.length} steps`, result: report(w).lead } : null,
    settings: { show: w.show === "all" ? "every_step" : "current_step_only", notify_when_long_task_finishes: w.notify },
    shared: { channel: "#cs-leads", one_message_updated_in_place: true, notifications: "one, when done", jordan_follows: w.follow },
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
        {place === "Chat" && <StepsChat w={w} a={a} />}
        {place === "Shared UI" && <StepsShared w={w} onFollow={() => { want.current = "[data-following]"; set({ follow: true }); setAnnounce("Jordan will get one notification when the report is ready."); }} />}
        {place === "Settings panel" && <StepsSettings w={w} onShow={(v) => { set({ show: v }); setAnnounce(v === "all" ? "Every step." : "Just the current step."); }} onNotify={(v) => set({ notify: v })} />}
        {place === "State signal" && (
          <pre data-pattern="processing-steps" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
