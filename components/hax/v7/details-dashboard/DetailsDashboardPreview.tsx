"use client";
import { useEffect, useRef, useState } from "react";
import { SendHorizontal } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { DetailsPanel, FoldedRow, type PanelState } from "@/components/hax/v7/details-dashboard/DetailsDashboard";
import { BEFORE, clock, fmtMs, fmtPct, LIMIT, metrics, PROMPT, RECOVERED_AT, REPLICAS, START, status, SUBJECT, WATCH_UNTIL, type Phase } from "@/components/hax/v7/details-dashboard/model";

// Details Dashboard's live preview on v6 (shadcn/ui). Chat: an incident conversation with
// payments-svc pinned beside it (on a narrow screen, folded into a line above the composer). The
// person approves the rollback from the panel or the chat, and the numbers move as it runs. Shared
// UI: the panel on its own. State signal: the same as data. The states (waiting, rolling back,
// stopped, recovered, data stale) are page chips. Simulated; nothing runs.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Waiting for you", "Rolling back", "Rollback stopped", "Recovered", "Data stale"] as const;
const TICK = 1400;

const INITIAL: PanelState = { phase: "waiting", step: 0, stale: false, staleAt: null, ago: 3, stoppedAt: null, resumed: false, watching: true };

export function DetailsDashboardPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [p, setP] = useState<PanelState>(INITIAL);
  const [folded, setFolded] = useState(true);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const prevStatus = useRef(status(p.phase, p.stale));

  // seconds since the last update; with nothing changing it still re-reads every 5 s, like a
  // status line's refreshInterval
  useEffect(() => {
    if (p.stale) return;
    const t = window.setInterval(() => setP((x) => ({ ...x, ago: x.ago >= 5 ? 0 : x.ago + 1 })), 1000);
    return () => window.clearInterval(t);
  }, [p.stale]);

  // the rollback moves a replica at a time; the numbers follow
  useEffect(() => {
    if (p.phase !== "rolling" || p.stale) return;
    const t = window.setTimeout(() => setP((x) => {
      if (x.phase !== "rolling" || x.stale) return x;
      const step = x.step + 1;
      return step >= REPLICAS ? { ...x, step: REPLICAS, phase: "recovered", ago: 0, watching: true } : { ...x, step, ago: 0 };
    }), TICK);
    return () => window.clearTimeout(t);
  }, [p.phase, p.step, p.stale]);

  // announce status changes, not every number
  useEffect(() => {
    const s = status(p.phase, p.stale);
    if (s === prevStatus.current) return;
    prevStatus.current = s;
    const m = metrics(p.step);
    setAnnounce(
      s === "Healthy" ? `${SUBJECT.name} recovered at ${RECOVERED_AT}. p99 ${fmtMs(m.p99)}, 5xx ${fmtPct(m.err)}.`
      : s === "Unknown" ? `${SUBJECT.source} stopped sending data at ${p.staleAt}. The status of ${SUBJECT.name} is unknown.`
      : s === "Recovering" ? `${SUBJECT.name} is recovering. Rolling back to ${SUBJECT.good}.`
      : `${SUBJECT.name} is degraded.`,
    );
  }, [p.phase, p.stale, p.step, p.staleAt]);

  // the panel can be on the page twice (beside the chat, or folded above the composer); focus the one that shows
  const focusAction = (name: string) => window.setTimeout(() => ([...(root.current?.querySelectorAll(`[data-action="${name}"]`) ?? [])] as HTMLElement[]).find((el) => el.offsetParent !== null)?.focus(), 0);

  const actions = {
    onRollBack: () => { setP((x) => ({ ...x, phase: "rolling", ago: 0, resumed: x.stoppedAt !== null })); focusAction("stop"); },
    onStop: () => { setP((x) => ({ ...x, phase: "stopped", stale: false, staleAt: null, stoppedAt: x.step, resumed: false, ago: 0 })); setAnnounce("Rollback stopped."); focusAction("rollback"); },
    onRetry: () => { setP((x) => ({ ...x, stale: false, staleAt: null, ago: 0 })); focusAction("stop"); },
    onWatch: (on: boolean) => { setP((x) => ({ ...x, watching: on })); setAnnounce(on ? `Watching ${SUBJECT.name} until ${WATCH_UNTIL}.` : `Stopped watching ${SUBJECT.name}.`); focusAction("watch"); },
  };

  const state = p.stale ? "Data stale" : p.phase === "waiting" ? "Waiting for you" : p.phase === "rolling" ? "Rolling back" : p.phase === "stopped" ? "Rollback stopped" : "Recovered";
  const setState = (s: string) => {
    const next: Record<string, PanelState> = {
      "Waiting for you": INITIAL,
      "Rolling back": { ...INITIAL, phase: "rolling", step: 2, ago: 0 },
      "Rollback stopped": { ...INITIAL, phase: "stopped", step: 3, stoppedAt: 3, ago: 0 },
      Recovered: { ...INITIAL, phase: "recovered", step: REPLICAS, ago: 0 },
      "Data stale": { ...INITIAL, phase: "rolling", step: 3, stale: true, staleAt: clock(3) },
    };
    setP(next[s]);
  };

  const m = metrics(p.step);
  const signal = {
    type: "details-dashboard",
    subject: { kind: "service", name: SUBJECT.name, where: SUBJECT.where, pinned_to: "chat" },
    status: status(p.phase, p.stale).toLowerCase(),
    freshness: p.stale ? { stale: true, last_data_at: p.staleAt, source: SUBJECT.source } : { stale: false, updated_seconds_ago: p.ago, source: SUBJECT.source },
    measures: [
      { name: "p99_latency_ms", value: m.p99, limit: LIMIT.p99, before: BEFORE.p99, ...(p.stale ? { as_of: p.staleAt } : {}) },
      { name: "error_rate_5xx_pct", value: m.err, limit: LIMIT.err, before: BEFORE.err, ...(p.stale ? { as_of: p.staleAt } : {}) },
      { name: `replicas_on_${SUBJECT.good}`, value: m.onGood, of: REPLICAS },
    ],
    now: p.phase === "waiting" ? { waiting_for: "operator", action: `rollback_to_${SUBJECT.good}` } : p.phase === "rolling" ? { running: `rollback_to_${SUBJECT.good}`, progress: `${m.onGood}/${REPLICAS}` } : p.phase === "stopped" ? { running: null, stopped_at: `${m.onGood}/${REPLICAS}` } : { running: null, watching: p.watching ? { until: WATCH_UNTIL, alert_if: `p99 > ${LIMIT.p99} ms` } : false },
    actions: p.stale ? ["retry_source", "stop_rollback"] : p.phase === "waiting" ? ["rollback"] : p.phase === "rolling" ? ["stop_rollback"] : p.phase === "stopped" ? ["rollback_rest"] : [p.watching ? "stop_watching" : "keep_watching"],
  };

  // the agent's side of the conversation follows the same state as the panel
  const reply = (
    <AgentTurn>
      <p className="text-sm leading-5">p99 latency jumped from {fmtMs(BEFORE.p99)} to 2.4 s at {BEFORE.at}, right after deploy {SUBJECT.bad}, and 5xx is at 4.1%. Rolling back to {SUBJECT.good} should fix it. I&apos;ve pinned {SUBJECT.name} to this chat so you can watch it.</p>
      {p.phase === "waiting" ? (
        <Card size="sm" className="gap-2 px-3">
          <p className="text-sm font-medium leading-5">Roll back {SUBJECT.name} to {SUBJECT.good}?</p>
          <p className="text-xs leading-4 text-muted-foreground">One replica at a time, about 6 minutes. You can stop it from the panel.</p>
          <Button type="button" size="sm" onClick={actions.onRollBack} className="self-start">Roll back</Button>
        </Card>
      ) : (
        <p className="text-sm leading-5 text-muted-foreground">Approved by you at {START} · rollback to {SUBJECT.good}</p>
      )}
      {p.stale && <p className="text-sm leading-5">{SUBJECT.source} stopped sending metrics at {p.staleAt}, so I can&apos;t see whether it&apos;s working. The rollback was at {m.onGood} of {REPLICAS} replicas then. I&apos;ll keep trying.</p>}
      {!p.stale && p.phase === "stopped" && <p className="text-sm leading-5">Stopped at {p.stoppedAt} of {REPLICAS} replicas. The rest still serve {SUBJECT.bad}, so p99 is {fmtMs(m.p99)}. Roll back the rest when you&apos;re ready.</p>}
      {!p.stale && p.phase === "recovered" && <p className="text-sm leading-5">Recovered at {RECOVERED_AT}: p99 {fmtMs(m.p99)}, 5xx {fmtPct(m.err)}, all {REPLICAS} replicas on {SUBJECT.good}.{p.watching ? ` I'll keep watching until ${WATCH_UNTIL} and tell you if p99 goes over ${fmtMs(LIMIT.p99)}.` : ""}</p>}
    </AgentTurn>
  );

  const composer = (
    <div aria-hidden className="flex items-center gap-2 rounded-2xl border bg-background px-3 py-2.5 text-sm text-muted-foreground shadow-xs">
      <span className="flex-1">Reply to the agent…</span><SendHorizontal className="size-4" />
    </div>
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={place === "Chat" ? 880 : 420}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      <div ref={root} className="contents">
        {place === "Chat" && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="flex min-w-0 flex-col gap-4">
              <UserTurn>{PROMPT}</UserTurn>
              {reply}
              {/* narrow: folded above the composer */}
              <div className="flex flex-col gap-2 lg:hidden">
                {!folded && <div id="dd-narrow"><DetailsPanel p={p} a={actions} /></div>}
                <FoldedRow p={p} open={!folded} onOpenChange={(o) => setFolded(!o)} controls="dd-narrow" />
              </div>
              {composer}
            </div>
            <div className="hidden lg:sticky lg:top-4 lg:block">
              <DetailsPanel p={p} a={actions} />
            </div>
          </div>
        )}

        {place === "Shared UI" && <DetailsPanel p={p} a={actions} />}

        {place === "State signal" && (
          <pre data-pattern="details-dashboard" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
