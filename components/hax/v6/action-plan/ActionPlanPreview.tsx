"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ActionPlanChat, ActionPlanSettings, ActionPlanShared, type Acts } from "./ActionPlan";
import {
  ADD_HINT, APP_LABEL, CHANNEL, COUNTDOWN, EFFECT_LABEL, PLAN, REVISE, START, TICK, advance, approveLabel, arrive, asks, inferStep, revise,
  type World,
} from "./model";

// Action Plan's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to get the Northwind renewal ready;
// before doing anything Atlas proposes a five-step plan, as Claude Code and Codex do in plan mode. Each
// step says what it touches (Salesforce, the pricing sheet, the tracker, Gmail) and whether it reads,
// edits, sends or updates, and the steps that will stop for Maya say "Asks you first". She can Edit the
// steps in place (reword, remove, reorder, add), or Keep planning and say what to change in a message,
// which brings back a revised plan; the Start flyout picks "auto-accept edits" or "approve each change".
// With auto-start on, the plan starts after 10 seconds unless she edits it, as ChatGPT's deep research
// does. Once started, the same list becomes the progress checklist and pauses on each step that asks;
// Send becomes Stop. Shared UI: the plan in #deals, where Jordan can only suggest a change. Settings
// panel: always plan first or only for big tasks, auto-start, and how a run asks. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Plan ready", "Editing", "Revised", "Auto-start", "Running", "Needs approval", "Stopped", "Done"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.phase === "editing" ? "Editing"
    : w.phase === "ready" ? (w.countdown !== null ? "Auto-start" : w.version === 2 ? "Revised" : "Plan ready")
      : w.phase === "running" ? "Running" : w.phase === "approval" ? "Needs approval" : w.phase === "stopped" ? "Stopped" : "Done";

export function ActionPlanPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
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

  // a running plan ticks a step at a time; it stops by itself on a step that asks
  useEffect(() => {
    if (w.phase !== "running") return;
    const id = window.setTimeout(() => {
      const next = advance(w);
      setW(next);
      if (next.phase === "approval") setAnnounce(`Waiting for you on step ${next.current + 1}: ${next.steps[next.current].ask.q}`);
      else if (next.phase === "done") setAnnounce("Plan done.");
    }, TICK);
    return () => window.clearTimeout(id);
  }, [w]);

  // deep research's auto-start: counts down while the plan is untouched, then starts
  useEffect(() => {
    if (w.phase !== "ready" || w.countdown === null) return;
    const id = window.setTimeout(() => {
      if (w.countdown! > 1) { setW({ ...w, countdown: w.countdown! - 1 }); return; }
      setW(arrive({ ...w, countdown: null }, 0));
      setAnnounce("The plan started by itself.");
    }, 1000);
    return () => window.clearTimeout(id);
  }, [w]);

  // a state as it first appears: the settings and the shared thread carry over
  const fresh = (p: Partial<World> = {}): World => ({ ...START, approve: w.settings.approve, settings: w.settings, shared: w.shared, ...p });
  const doneThrough = (n: number) => PLAN.slice(0, n).map((s) => s.id);

  const chip = (s: string) => {
    switch (s as State) {
      case "Plan ready": setW(fresh()); break;
      case "Editing": setW(fresh({ phase: "editing" })); break;
      case "Revised": setW(fresh({ version: 2, steps: revise(PLAN) })); break;
      case "Auto-start": setW(fresh({ countdown: COUNTDOWN, settings: { ...w.settings, autoStart: true } })); break;
      case "Running": setW(fresh({ phase: "running", current: 1, done: doneThrough(1) })); break;
      case "Needs approval": setW(fresh({ phase: "approval", current: 3, done: doneThrough(3), approved: w.settings.approve === "each" ? ["tracker"] : [] })); break;
      case "Stopped": setW(fresh({ phase: "stopped", current: 2, done: doneThrough(2) })); break;
      case "Done": setW(fresh({ phase: "done", current: PLAN.length, done: doneThrough(PLAN.length), approved: PLAN.filter((x) => asks(x, w.settings.approve)).map((x) => x.id) })); break;
    }
  };

  const a: Acts = {
    onStart: () => {
      want.current = "[data-plan]";
      setW((x) => arrive({ ...x, countdown: null }, 0));
      setAnnounce(`Started, ${approveLabel(w.approve).toLowerCase()}. The plan is now the progress list.`);
    },
    onApprove: (ap) => { set({ approve: ap }); setAnnounce(ap === "each" ? "Atlas will ask before every step that edits, sends or updates." : "Atlas will edit files without asking, and ask before sending or updating."); },
    onEdit: () => { want.current = "[data-step-input]"; set({ phase: "editing", countdown: null }); setAnnounce(w.countdown !== null ? "Editing the plan. It won't start by itself now." : "Editing the plan."); },
    onSave: (steps) => { want.current = "[data-action=start]"; set({ phase: "ready", steps }); setAnnounce(`Plan saved: ${steps.length} steps. Nothing runs until you start it.`); },
    onCancelEdit: () => { want.current = "[data-action=edit]"; set({ phase: "ready" }); setAnnounce("Edits discarded. The plan is as it was."); },
    onKeepPlanning: () => { want.current = "[data-composer]"; set({ draft: REVISE, countdown: null }); setAnnounce("Say what to change in the box, then send."); },
    onDraft: (v) => set({ draft: v }),
    onSend: () => {
      if ((w.phase === "ready" || w.phase === "editing") && w.version === 1) {
        want.current = "[data-plan]";
        set({ phase: "ready", version: 2, steps: revise(w.steps), draft: "", countdown: w.settings.autoStart ? COUNTDOWN : null });
        setAnnounce("Atlas revised the plan: the Salesforce update is out, and Jordan is on cc.");
        return;
      }
      set({ draft: "" });
      setAnnounce(w.phase === "running" || w.phase === "approval" ? "Sent. Atlas will take it into account from the next step." : "Sent.");
    },
    onAllow: () => {
      want.current = "[data-plan]";
      const s = w.steps[w.current];
      set({ phase: "running", approved: [...w.approved, s.id] });
      setAnnounce(`Allowed: ${s.text}.`);
    },
    onSkip: () => {
      want.current = "[data-plan]";
      const s = w.steps[w.current];
      setW((x) => arrive({ ...x, skipped: [...x.skipped, s.id] }, x.current + 1));
      setAnnounce(`Skipped: ${s.text}.`);
    },
    onStop: () => { want.current = "[data-action=resume]"; set({ phase: "stopped" }); setAnnounce(`Stopped before step ${w.current + 1}. Nothing after it ran.`); },
    onResume: () => { want.current = "[data-plan]"; setW((x) => arrive(x, x.current)); setAnnounce(`Resumed from step ${w.current + 1}.`); },
    onWhen: (v) => { setW((x) => ({ ...x, settings: { ...x.settings, when: v } })); setAnnounce(v === "always" ? "Atlas plans first for every task." : "Atlas plans first only for big tasks."); },
    onAddSuggested: () => {
      want.current = "[data-action=start]";
      set({ steps: [...w.steps, inferStep(ADD_HINT, w.steps.filter((s) => s.added).length + 1)] });
      setAnnounce(`Added Jordan's suggestion as step ${w.steps.length + 1}. It asks you first.`);
    },
    onSay: setAnnounce,
  };

  const step = w.phase === "done" ? null : w.steps[w.current];
  const signal = {
    type: "action-plan",
    state: stateOf(w),
    phase: w.phase,
    version: w.version,
    runs_when: w.phase === "ready" ? (w.countdown !== null ? `auto-start in ${w.countdown}s unless edited` : "the person presses Start") : w.phase === "editing" ? "after the edits are saved and Start is pressed" : "started",
    approval: approveLabel(w.approve),
    steps: w.steps.map((s, i) => ({
      n: i + 1,
      text: s.text,
      touches: { app: APP_LABEL[s.app], target: s.target, effect: EFFECT_LABEL[s.effect].toLowerCase() },
      asks_first: asks(s, w.approve),
      status: w.done.includes(s.id) ? "done" : w.skipped.includes(s.id) ? "skipped" : i === w.current && w.phase === "running" ? "running" : i === w.current && w.phase === "approval" ? "waiting_for_approval" : "not_started",
      ...(s.edited ? { edited_by: "person" } : {}), ...(s.added ? { added_by: "person" } : {}), ...(s.changed ? { changed_by: "atlas, on request" } : {}),
    })),
    waiting_on: w.phase === "approval" && step ? { step: w.current + 1, question: step.ask.q, detail: step.ask.detail } : null,
    settings: { plan_first: w.settings.when === "always" ? "always" : "big tasks only", auto_start: w.settings.autoStart ? `after ${COUNTDOWN}s unless edited` : false, default_approval: approveLabel(w.settings.approve), sends_and_updates: "always ask" },
    shared: { channel: CHANNEL, viewer: "Jordan Lee", can_edit: false, can_suggest: true, suggested: w.shared.suggested },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ActionPlanChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ActionPlanShared w={w} onSuggest={() => { want.current = "[data-shared-suggested]"; set({ shared: { suggested: true } }); setAnnounce("Suggestion sent to Maya."); }} />
        )}
        {place === "Settings panel" && (
          <ActionPlanSettings w={w} onSet={(p) => {
            setW((x) => ({ ...x, settings: { ...x.settings, ...p }, ...(p.approve && (x.phase === "ready" || x.phase === "editing") ? { approve: p.approve } : {}) }));
            if (p.when) setAnnounce(p.when === "always" ? "Atlas plans first for every task." : "Atlas plans first only for big tasks.");
            if (p.autoStart !== undefined) setAnnounce(p.autoStart ? `The next plan starts after ${COUNTDOWN} seconds unless you edit it.` : "Plans wait for you to start them.");
            if (p.approve) setAnnounce(p.approve === "each" ? "Runs ask before every step that edits, sends or updates." : "Runs edit files without asking, and ask before sending or updating.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="action-plan" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
