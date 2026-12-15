"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { CostEstimatesChat, CostEstimatesSettings, CostEstimatesShared, runsUsedNow, weeklyNow, type Acts } from "./CostEstimates";
import {
  DRIVERS, MORE, PLAN, STEPS, TEAM, START, actualOf, estimateOf, modelLabel, pct, pctRange, range, scopeLabel, usedOf,
  type Estimate, type World,
} from "./model";

// Cost Estimates' live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for deep research on how three
// competitors priced their 2027 renewals. Before it starts, Atlas says what it will take, as ChatGPT's
// deep research and Claude's usage meter do: about 8–15 min, 6–10% of the weekly limit and 1 of 25
// deep research runs, what drives it, with Start and a Change menu of cheaper ways (quick research,
// one competitor first, Atlas Lite), each with its own estimate. While it runs, "used so far" against
// the estimate (and the meter in the prompt box, like Claude Code's /cost); past the top of the range it
// pauses and asks; at the end, the actual next to the estimate. Shared UI: a Codex-style cloud task in
// #pricing-eng paid from team credits, over 50 needing the admin's OK. Settings panel: the plan's
// meters, when to show an estimate, the pause, and a monthly cap on extra usage. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Estimate", "Cheaper option", "Running", "Over estimate", "Stopped", "Done"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.phase === "estimate" ? (w.scope !== "full" || w.model !== "pro" ? "Cheaper option" : "Estimate")
    : w.phase === "running" ? "Running" : w.phase === "over" ? "Over estimate" : w.phase === "stopped" ? "Stopped" : "Done";
const said = (e: Estimate) => `about ${range(e.minutes)} minutes, ${pctRange(e.usage)} of your weekly limit${e.runs ? ", and 1 deep research run" : ", no deep research run"}`;

export function CostEstimatesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));
  const e = estimateOf(w.scope, w.model);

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

  // after the person's Start or Resume, the run moves on by itself and finishes inside the estimate
  useEffect(() => {
    if (w.phase !== "running" || !w.auto) return;
    const id = window.setTimeout(() => {
      if (w.step < STEPS.length - 1) { set({ step: w.step + 1 }); return; }
      const act = actualOf(e, "within");
      // the run block is replaced by the result: if focus was on it, it moves to the result, not lost to the page
      if (document.activeElement?.closest("[data-run]")) want.current = "[data-done]";
      set({ phase: "done", finish: "within", auto: false });
      setAnnounce(`Research done in ${act.minutes} minutes. It used ${pct(act.usage)} of your weekly limit, within the estimate of ${pctRange(e.usage)}.`);
    }, 1800);
    return () => window.clearTimeout(id);
  }, [w.phase, w.auto, w.step]); // eslint-disable-line react-hooks/exhaustive-deps

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    const keep = { scope: w.scope, model: w.model };
    if (s === "Estimate") setW(base);
    else if (s === "Cheaper option") setW({ ...base, scope: "quick" });
    else if (s === "Running") setW({ ...base, ...keep, phase: "running", step: 2 });
    else if (s === "Over estimate") setW({ ...base, ...keep, phase: "over", step: STEPS.length - 1, past: true });
    else if (s === "Stopped") setW({ ...base, ...keep, phase: "stopped", step: 2 });
    else setW({ ...base, ...keep, phase: "done" });
  };

  const a: Acts = {
    onStart: () => {
      want.current = "[data-run]";
      set({ phase: "running", step: 0, auto: true, past: false });
      setAnnounce(`Started ${scopeLabel(w.scope).toLowerCase()}: ${said(e)}. Usage so far shows against the estimate.`);
    },
    onScope: (s) => {
      set({ scope: s });
      setAnnounce(`${scopeLabel(s)}: ${said(estimateOf(s, w.model))}.`);
    },
    onModel: (m) => {
      set({ model: m });
      setAnnounce(`${modelLabel(m)}: ${said(estimateOf(w.scope, m))}.`);
    },
    onStop: () => {
      want.current = "[data-stopped]";
      set({ phase: "stopped", auto: false });
      const s = usedOf(e, w);
      setAnnounce(`Stopped after ${s.minutes} minutes. Used ${pct(s.usage)} of your weekly limit. Sources kept.`);
    },
    onResume: () => { want.current = "[data-run]"; set(w.past ? { phase: "over" } : { phase: "running", auto: true }); setAnnounce(w.past ? "Resumed. It's past the estimate." : "Resumed from where it stopped."); },
    onKeep: () => {
      want.current = "[data-done]";
      const act = actualOf(e, "kept");
      set({ phase: "done", finish: "kept", auto: false });
      setAnnounce(`Done in ${act.minutes} minutes. Used ${pct(act.usage)} of your weekly limit, ${MORE(e)}% over the estimate, as you chose.`);
    },
    onWrap: () => {
      want.current = "[data-done]";
      const act = actualOf(e, "wrapped");
      set({ phase: "done", finish: "wrapped", auto: false });
      setAnnounce(`Report written from ${act.sources} sources. Used ${pct(act.usage)} of your weekly limit, the top of the estimate.`);
    },
    onExtend: () => {
      want.current = "[data-estimate]";
      set({ phase: "estimate", scope: "full", step: 0, finish: "within" });
      setAnnounce(`New estimate for all three competitors: ${said(estimateOf("full", w.model))}.`);
    },
    onSend: () => setAnnounce("Sent."),
    onSettings: () => { want.current = `[data-setting=ask-${w.settings.ask}]`; setPlace("Settings panel"); setAnnounce("Settings panel: usage and estimates."); },
  };

  const live = w.phase === "running" || w.phase === "over" || w.phase === "stopped";
  const snap = usedOf(e, w);
  const act = actualOf(e, w.finish);
  const signal = {
    type: "cost-estimates",
    state: stateOf(w),
    job: { kind: "deep research", scope: scopeLabel(w.scope), model: modelLabel(w.model) },
    estimate: {
      minutes: range(e.minutes), weekly_limit_share: pctRange(e.usage), deep_research_runs: e.runs, sources: range(e.sources),
      drivers: DRIVERS(w.scope), output: e.output, shown: w.phase === "estimate" ? "before starting; waiting for Start or Change" : "accepted",
    },
    used_so_far: live ? { minutes: snap.minutes, sources: snap.sources, weekly_limit_share: pct(snap.usage), paused: w.phase === "over" && w.settings.pauseOver, stopped: w.phase === "stopped" } : null,
    actual: w.phase === "done" ? { minutes: act.minutes, sources: act.sources, weekly_limit_share: pct(act.usage), vs_estimate: { within: "within", kept: "over, chosen by you", wrapped: "at the top" }[w.finish] } : null,
    plan: { weekly_limit_used: `${Math.round(weeklyNow(w))}%`, resets: PLAN.resets, deep_research_runs: `${runsUsedNow(w)} of ${PLAN.runsTotal}` },
    shown_as: "a range, never one exact number",
    settings: {
      show_estimate: w.settings.ask === "always" ? "before every long task" : `above ${w.settings.ask}% of the weekly limit`,
      pause_past_estimate: w.settings.pauseOver,
      extra_usage: w.settings.extra ? { monthly_cap_eur: w.settings.cap } : "off",
    },
    shared: {
      channel: TEAM.channel, viewer: "Jordan Lee", task: TEAM.ask.replace("@Atlas ", ""),
      estimate: { minutes: range(TEAM.minutes), credits: range(TEAM.credits), team_credits_left: TEAM.left },
      needs_approval_over: TEAM.approveOver, approver: TEAM.admin,
      status: { estimate: "waiting", asked: "asked admin to approve", sample: `started on ${TEAM.sample.files} files, no approval needed` }[w.shared],
    },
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
        {place === "Chat" && <CostEstimatesChat w={w} a={a} />}
        {place === "Shared UI" && (
          <CostEstimatesShared w={w}
            onAsk={() => { want.current = "[data-shared-asked]"; set({ shared: "asked" }); setAnnounce(`Asked ${TEAM.admin} to approve. No credits are used until she does.`); }}
            onSample={() => { want.current = "[data-shared-done]"; set({ shared: "sample" }); setAnnounce(`Started on ${TEAM.sample.files} files: ${range(TEAM.sample.credits)} credits, no approval needed.`); }} />
        )}
        {place === "Settings panel" && (
          <CostEstimatesSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.ask) setAnnounce(p.ask === "always" ? "Estimates show before every long task." : `Estimates show only above ${p.ask}% of your weekly limit.`);
            if (p.pauseOver !== undefined) setAnnounce(p.pauseOver ? "Atlas pauses and asks when a run passes its estimate." : "Runs keep going past their estimate.");
            if (p.extra !== undefined) setAnnounce(p.extra ? `Extra usage on, capped at €${w.settings.cap} a month.` : "Extra usage off. Work stops at the weekly limit.");
            if (p.cap) setAnnounce(`Monthly cap: €${p.cap}.`);
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="cost-estimates" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
