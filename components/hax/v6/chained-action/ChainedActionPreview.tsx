"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ChainedActionChat, ChainedActionSettings, ChainedActionShared, statusOf, type Acts } from "./ChainedAction";
import { DEFS, FAIL, FIRST, IDLE, NAME, START, TOOL_LABEL, acts, inferStep, issues, scheduleOf, usesText, type Step, type World } from "./model";

// Chained Action's live preview on v6 (shadcn/ui). Chat: Atlas has just found Maya's renewals at risk in
// Salesforce, read their Zendesk tickets, drafted check-ins in Gmail and posted in #renewals; she asks to
// turn that into a workflow, and Atlas shows it as a chain: a trigger, then four steps joined by a line,
// each with its tool and what it uses from the steps before ("uses the 5 accounts from step 1"). She can
// add a step from a menu (or by describing it in the prompt box), move or remove steps and set one to
// "Ask me first" in its menu; a step that needs a later step's result says so and Run waits. Run lights
// each step in turn with its output, pauses at "Ask me first", and Send becomes Stop. If Zendesk's
// sign-in has expired, the chain stops at step 2 and keeps step 1's result, with Reconnect and retry.
// Save names it and schedules it (every Monday at 9:00), as ChatGPT's scheduled tasks do. Shared UI:
// the post in #renewals, where Jordan can save his own copy. Settings panel: ask first, what a failure
// does, run notifications, saved workflows. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Built from chat", "Out of order", "Running", "Asks first", "Stopped", "Step failed", "Finished", "Scheduled"] as const;
type State = (typeof STATES)[number];
const ALL: Step["id"][] = ["find", "tickets", "draft", "post"];
const TICK = 1100;

const stateOf = (w: World): State => {
  const s = w.run.status;
  if (s === "running") return "Running";
  if (s === "asking") return "Asks first";
  if (s === "failed") return "Step failed";
  if (s === "stopped") return "Stopped";
  if (issues(w.steps).length) return "Out of order";
  if (w.saved && w.saved.schedule !== "manual") return "Scheduled";
  if (s === "done") return "Finished";
  return "Built from chat";
};

export function ChainedActionPreview({ name }: { name: string }) {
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

  // the run: each step lights up in turn; an "Ask me first" step waits; Zendesk can fail
  useEffect(() => {
    const r = w.run;
    if (r.status !== "running") return;
    const s = w.steps[r.at];
    if (!s) {
      setW((x) => ({ ...x, run: { ...x.run, status: "done" } }));
      setAnnounce(`Finished: all ${w.steps.length} steps ran.`);
      return;
    }
    if (s.ask && !r.approved.includes(s.id)) {
      setW((x) => ({ ...x, run: { ...x.run, status: "asking" } }));
      setAnnounce(`Step ${r.at + 1}, ${DEFS[s.id].title}, asks you first. Run this step or stop here.`);
      return;
    }
    const id = window.setTimeout(() => {
      if (s.id === "tickets" && w.zendesk === "expired") {
        setW((x) => ({ ...x, run: { ...x.run, status: "failed" } }));
        setAnnounce(`Step ${r.at + 1} failed. ${FAIL.why} The chain stopped; what ran before it is kept.`);
        return;
      }
      setW((x) => ({ ...x, run: { ...x.run, at: x.run.at + 1, done: [...x.run.done, s.id] } }));
      setAnnounce(`Step ${r.at + 1} done: ${DEFS[s.id].output}.`);
    }, TICK);
    return () => window.clearTimeout(id);
  }, [w.run, w.steps, w.zendesk]);

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    if (s === "Built from chat") setW(base);
    else if (s === "Out of order") setW({ ...base, steps: [FIRST[0], FIRST[2], FIRST[1], FIRST[3]] });
    else if (s === "Running") setW({ ...base, run: { ...IDLE, status: "running", at: 1, done: ["find"] } });
    else if (s === "Asks first") setW({ ...base, run: { ...IDLE, status: "asking", at: 3, done: ["find", "tickets", "draft"] } });
    else if (s === "Stopped") setW({ ...base, run: { ...IDLE, status: "stopped", at: 2, done: ["find", "tickets"] } });
    else if (s === "Step failed") setW({ ...base, zendesk: "expired", run: { ...IDLE, status: "failed", at: 1, done: ["find"] } });
    else if (s === "Finished") setW({ ...base, run: { ...IDLE, status: "done", at: 4, done: ALL, approved: ["post"] } });
    else setW({ ...base, saved: { name: NAME, schedule: "monday" }, run: { ...IDLE, status: "done", at: 4, done: ALL, approved: ["post"] } });
  };

  // an edit clears the last run's results: the chain has changed
  const withStep = (id: Step["id"]): Step[] => [...w.steps, { id, ask: w.settings.askActs && acts(id) }];
  const addedText = (steps: Step[]) => {
    const n = steps.length;
    const id = steps[n - 1].id;
    const uses = usesText(steps, n - 1);
    return `step ${n}: ${DEFS[id].title} in ${TOOL_LABEL[DEFS[id].tool]}${uses ? `, using ${uses}` : ""}.${steps[n - 1].ask ? " It asks you first." : ""}`;
  };

  const a: Acts = {
    onAdd: (id) => {
      const steps = withStep(id);
      want.current = `[data-step=${id}] [data-step-menu]`;
      set({ steps, run: IDLE });
      setAnnounce(`Added ${addedText(steps)}`);
    },
    onAsk: (i, v) => {
      set({ steps: w.steps.map((s, j) => (j === i ? { ...s, ask: v } : s)), run: IDLE });
      setAnnounce(v ? `Step ${i + 1} will ask you first.` : `Step ${i + 1} runs without asking.`);
    },
    onMove: (i, d) => {
      const steps = [...w.steps];
      [steps[i], steps[i + d]] = [steps[i + d], steps[i]];
      set({ steps, run: IDLE });
      const probs = issues(steps);
      setAnnounce(`Moved "${DEFS[w.steps[i].id].title}" to step ${i + d + 1}.${probs.length ? ` Step ${probs[0].at + 1} now needs a result from a later step; fix the order to run.` : ""}`);
    },
    onRemove: (i) => {
      const steps = w.steps.filter((_, j) => j !== i);
      want.current = "[data-chain]";
      set({ steps, run: IDLE });
      const probs = issues(steps);
      setAnnounce(`Removed "${DEFS[w.steps[i].id].title}".${probs.length ? ` Step ${probs[0].at + 1} needs its result.` : ""}`);
    },
    onRun: () => {
      set({ run: { ...IDLE, status: "running" } });
      setAnnounce(`Running ${w.steps.length} steps. Step 1: ${DEFS[w.steps[0].id].title}.`);
    },
    onStop: () => {
      want.current = "[data-run-line]";
      set({ run: { ...w.run, status: "stopped" } });
      setAnnounce(`Stopped before step ${w.run.at + 1} finished. ${w.run.done.length ? "What's done is kept." : "Nothing ran."}`);
    },
    onApprove: () => {
      const s = w.steps[w.run.at];
      want.current = "[data-run-line]";
      set({ run: { ...w.run, status: "running", approved: [...w.run.approved, s.id] } });
      setAnnounce(`Running step ${w.run.at + 1}: ${DEFS[s.id].title}.`);
    },
    onStopHere: () => {
      want.current = "[data-run-line]";
      set({ run: { ...w.run, status: "stopped" } });
      setAnnounce(`Stopped before step ${w.run.at + 1}. ${w.run.done.length ? "What's done is kept." : "Nothing ran."}`);
    },
    onRetry: () => {
      want.current = "[data-run-line]";
      set({ zendesk: "ok", run: { ...w.run, status: "running" } });
      setAnnounce(`Zendesk reconnected. Retrying from step ${w.run.at + 1}.`);
    },
    onSave: (n, schedule) => {
      want.current = "[data-chain]";
      set({ saved: { name: n, schedule } });
      const sc = scheduleOf(schedule);
      setAnnounce(`Saved "${n}". ${schedule === "manual" ? "It runs when you press Run." : `It runs ${sc.label.toLowerCase()}; next ${sc.next}.`}`);
    },
    onSay: (text) => {
      if (!text) return;
      const id = inferStep(text);
      want.current = "[data-said]";
      const free = w.run.status !== "running" && w.run.status !== "asking";
      if (id && free && !w.steps.some((s) => s.id === id)) {
        const steps = withStep(id);
        set({ steps, run: IDLE, said: { you: text, atlas: `Added it as ${addedText(steps)}` } });
        setAnnounce(`Atlas added ${addedText(steps)}`);
        return;
      }
      const atlas = id && free ? "That step is already in the chain." : !free ? "I'll add it once this run finishes." : "I can add steps that log tasks in Salesforce, fill a Google Sheet, or send the drafted emails. Pick one from Add step, or describe it.";
      set({ said: { you: text, atlas } });
      setAnnounce(atlas);
    },
  };

  const sched = w.saved ? scheduleOf(w.saved.schedule) : null;
  const signal = {
    type: "chained-action",
    state: stateOf(w),
    workflow: {
      name: w.saved?.name ?? NAME,
      saved: !!w.saved,
      trigger: sched ? sched.trigger : "When you press Run",
      next_run: sched?.next ?? null,
      steps: w.steps.map((s, i) => ({
        n: i + 1, id: s.id, title: DEFS[s.id].title, tool: DEFS[s.id].tool, effect: DEFS[s.id].effect,
        uses: DEFS[s.id].uses.map((u) => ({ from: u, step: w.steps.findIndex((x) => x.id === u) + 1 || null })),
        ask_first: s.ask, status: statusOf(w, i), output: w.run.done.includes(s.id) ? DEFS[s.id].output : null,
      })),
      problems: issues(w.steps).map((x) => ({ step: x.at + 1, needs: x.need, why: x.kind === "later" ? "runs later" : "removed" })),
    },
    run: {
      status: w.run.status, at_step: w.run.status === "idle" ? null : w.run.at + 1, done: w.run.done,
      on_failure: "stop there; keep earlier results",
      error: w.run.status === "failed" ? { tool: "zendesk", code: FAIL.code } : null,
    },
    settings: { ask_before_send_post_update: w.settings.askActs, notify_scheduled_runs: w.settings.notify === "every" ? "every run" : "only when stopped or waiting" },
    shared: { channel: "#renewals", viewer: "Jordan Lee", can_edit: false, saved_own_copy: w.shared.copied },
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
        {place === "Chat" && <ChainedActionChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ChainedActionShared w={w} onCopy={() => { want.current = "[data-shared-copied]"; set({ shared: { copied: true } }); setAnnounce("Saved a copy to your workflows. It uses your own connections."); }} />
        )}
        {place === "Settings panel" && (
          <ChainedActionSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.askActs !== undefined) setAnnounce(p.askActs ? "New steps that send, post or update will ask you first." : "New steps run without asking.");
            if (p.notify) setAnnounce(p.notify === "every" ? "Atlas tells you after every scheduled run." : "Atlas tells you only when a run stops or needs you.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="chained-action" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
