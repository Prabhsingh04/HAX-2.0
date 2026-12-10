"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ControlsChat, ControlsSettings, ControlsShared, type Acts } from "./Controls";
import { STEER, START, TOTAL, account, plural, tick, working, type World } from "./model";

// Controls' live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to draft 12 renewal emails; it writes
// one about every two seconds. Send becomes Stop (Esc in the box too, no confirmation); Pause waits for
// the current email, then Resume; a stop says what's kept, discarded and not started, with Resume and
// Undo; a correction typed mid-run waits above the box for the next email and can be withdrawn. Shared
// UI: in #renewals Jordan sees Maya's run and can only ask her to pause, unless the team lets anyone stop
// runs; a stop says who did it. Settings panel: what a stop does to finished work, who can stop a shared
// run, and sending always waiting. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Ready to start", "Running", "Paused", "Steered", "Stopped", "Resumed", "Finished"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.run === "idle" ? "Ready to start" : w.run === "stopped" || w.run === "undone" ? "Stopped" : w.run === "paused" || w.run === "pausing" ? "Paused" : w.run === "done" ? "Finished" : w.steers.length ? "Steered" : w.resumedFrom ? "Resumed" : "Running";

const STEP_MS = 2500;

export function ControlsPreview({ name }: { name: string }) {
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

  // the run: one email every couple of seconds while it's working
  const busy = working(w.run);
  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => {
      // if the person is on Stop or Pause when the last email finishes, those go away: keep their place
      const on = document.activeElement as HTMLElement | null;
      const to = on?.matches?.("[data-action=stop]") ? "[data-composer]" : on?.matches?.("[data-action=pause]") ? "[data-finished]" : null;
      setW((x) => {
        const n = tick(x);
        if (to && n.run === "done" && x.run !== "done") want.current = to;
        return n;
      });
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [busy]);

  // say what changed when the run itself changes state (not every email)
  const prev = useRef(w);
  useEffect(() => {
    const p = prev.current;
    prev.current = w;
    if (p.run === "pausing" && w.run === "paused") setAnnounce(`Paused after email ${w.done}. ${TOTAL - w.done} left.`);
    if (working(p.run) && w.run === "done") {
      setAnnounce(`All ${TOTAL} drafts saved in Gmail. Nothing was sent.`);
    }
    const applied = w.steers.find((s, i) => s.status === "applied" && p.steers[i]?.status === "queued");
    if (applied) setAnnounce(`Correction applied from email ${applied.from}.`);
  }, [w]);

  const chip = (s: State) => {
    const base: World = { ...START, onStop: w.onStop, who: w.who };
    if (s === "Ready to start") setW(base);
    else if (s === "Running") setW({ ...base, run: "running", done: 4 });
    else if (s === "Paused") setW({ ...base, run: "paused", done: 8 });
    else if (s === "Steered") setW({ ...base, run: "running", done: 7, steers: [{ text: STEER, from: 9, status: "queued" }] });
    else if (s === "Stopped") setW({ ...base, run: "stopped", done: 7, stoppedAt: 8, stoppedBy: "you" });
    else if (s === "Resumed") setW({ ...base, run: "running", done: 8, resumedFrom: 8 });
    else setW({ ...base, run: "done", done: TOTAL });
  };

  const stop = (by: World["stoppedBy"], focus: string | null) => {
    const at = w.done + 1;
    if (focus) want.current = focus;
    const undo = w.onStop === "undo";
    set({ run: undo ? "undone" : "stopped", stoppedAt: at, stoppedBy: by, steers: w.steers.filter((s) => s.status === "applied") });
    setAnnounce(`Stopped at email ${at}. ${undo ? `Removed the ${plural(w.done, "draft")} it made, as set.` : `${plural(w.done, "draft")} kept.`} Email ${at} discarded. Nothing was sent.`);
  };

  const a: Acts = {
    onStart: () => { want.current = "[data-run]"; set({ run: "running", done: 0 }); setAnnounce(`Started. Writing email 1 of ${TOTAL}. Stop, pause or correct it at any point.`); },
    // Stop from the button: focus goes to what the stop kept. Esc in the box: focus stays where they're typing.
    onStop: (by) => stop("you", by === "button" ? "[data-stopped]" : null),
    onPause: () => { set({ run: "pausing" }); setAnnounce(`Pausing once email ${w.done + 1} is finished.`); },
    onKeepGoing: () => { set({ run: "running" }); setAnnounce("Pause cancelled. It keeps going."); },
    onResume: () => {
      want.current = "[data-run]";
      const from = w.done + 1;
      const fresh = w.run === "undone";
      set({ run: "running", stoppedAt: null, stoppedBy: null, resumedFrom: fresh ? null : from, ...(fresh ? { done: 0 } : {}) });
      setAnnounce(fresh ? "Started again from email 1." : `Resumed from email ${from}.`);
    },
    onUndo: () => { want.current = "[data-stopped]"; set({ run: "undone" }); setAnnounce(`Removed the ${plural(w.done, "draft")} from Gmail.`); },
    onSteer: (text) => {
      if (!text) return;
      const from = w.run === "paused" ? w.done + 1 : w.done + 2;
      set({ steers: [...w.steers, { text, from, status: "queued" }] });
      setAnnounce(`Correction queued. It applies from email ${from}, ${account(from)}. You can withdraw it until then.`);
    },
    onWithdraw: (i) => { want.current = "[data-composer]"; set({ steers: w.steers.filter((_, j) => j !== i) }); setAnnounce("Correction withdrawn. Nothing changed."); },
  };

  const signal = {
    type: "controls",
    task: "Draft 12 January renewal emails as Gmail drafts",
    run: { state: w.run, drafts_saved: w.run === "undone" ? 0 : w.done, of: TOTAL, current: working(w.run) ? { email: w.done + 1, account: account(w.done + 1) } : null, resumed_from: w.resumedFrom },
    controls: { stop: { where: "prompt box", keyboard: "Esc", confirm: false }, pause: "after the current email", steer: "a message typed mid-run applies from the next email" },
    corrections: w.steers.map((s) => ({ text: s.text, applies_from: s.from, status: s.status, withdrawable: s.status === "queued" })),
    stopped: w.stoppedAt ? { by: w.stoppedBy === "you" ? "Maya Chen" : w.stoppedBy, at_email: w.stoppedAt, kept: w.run === "undone" ? 0 : w.done, discarded: `email ${w.stoppedAt}, half-written`, not_started: TOTAL - w.stoppedAt, undone: w.run === "undone" } : null,
    settings: { on_stop: w.onStop, who_can_stop_shared_runs: w.who === "owner" ? "starter and admins" : "anyone in the channel", pause_before_sending: "always" },
    shared: { channel: "#renewals", viewer: "Jordan Lee", can_stop: w.who === "anyone", asked_to_pause: w.asked },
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
        {place === "Chat" && <ControlsChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ControlsShared w={w}
            onAsk={() => { want.current = "[data-asked]"; set({ asked: true }); setAnnounce("Asked Maya to pause. The run keeps going until she does."); }}
            onPause={() => { want.current = "[data-shared-status]"; set({ run: "pausing" }); setAnnounce(`Pausing once email ${w.done + 1} is finished. Maya will see it was you.`); }}
            onStop={() => stop("Jordan Lee", "[data-shared-status]")} />
        )}
        {place === "Settings panel" && <ControlsSettings w={w} onStopSetting={(v) => set({ onStop: v })} onWho={(v) => set({ who: v, asked: false })} />}
        {place === "State signal" && (
          <pre data-pattern="controls" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
