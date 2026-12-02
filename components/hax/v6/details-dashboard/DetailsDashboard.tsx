"use client";
import { useId, type ReactNode } from "react";
import { ChevronDown, CircleAlert, CircleCheck, Clock, Eye, LoaderCircle, RefreshCw, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BEFORE, changes, fmtMs, fmtPct, LIMIT, metrics, RECOVERED_AT, REPLICAS, status, SUBJECT, WATCH_UNTIL, type Phase, type Status } from "./model";

// Details Dashboard (shadcn/ui): the one thing the work is about, pinned beside the chat and kept
// current, as the Claude Code desktop app keeps a session's PR and its CI checks in cards beside
// the chat. Status first; the few measures that matter against their limit and against before;
// what is running now; the actions on it (the same ones the chat offers); what changed and who
// changed it. It says how fresh it is, and when data stops arriving it shows the last values as of
// a time and the status as unknown instead of showing them as current (Claude Code's status line
// warns its triggers "can go quiet"). On a narrow screen it folds into one line above the composer,
// as Codex keeps a goal's progress row. Research on the HAX Components board.

export type PanelState = {
  phase: Phase;
  step: number;
  stale: boolean;
  /** When data last arrived, e.g. "03:44", if it stopped. */
  staleAt: string | null;
  /** Seconds since the last update. */
  ago: number;
  stoppedAt: number | null;
  resumed: boolean;
  watching: boolean;
};

export type PanelActions = {
  onRollBack: () => void;
  onStop: () => void;
  onRetry: () => void;
  onWatch: (on: boolean) => void;
};

const TONE: Record<Status, string> = {
  Degraded: "border-destructive/40 text-destructive",
  Recovering: "border-warning/40 text-warning",
  Healthy: "border-success/40 text-success",
  Unknown: "text-muted-foreground",
};
const ICON: Record<Status, typeof CircleAlert> = { Degraded: CircleAlert, Recovering: LoaderCircle, Healthy: CircleCheck, Unknown: TriangleAlert };

export function StatusBadge({ s }: { s: Status }) {
  const I = ICON[s];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-px text-xs font-medium leading-4", TONE[s])}>
      <I aria-hidden className={cn("size-3.5", s === "Recovering" && "motion-safe:animate-spin")} />{s}
    </span>
  );
}

const freshness = (p: PanelState) => (p.stale ? `No data since ${p.staleAt}` : p.ago < 2 ? "Updated just now" : `Updated ${p.ago} s ago`);

function Measure({ label, value, limit, over, before, stale, children }: { label: string; value: string; limit: string; over: boolean; before?: string; stale: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-2.5">
      <dt className="flex items-center justify-between gap-2 text-xs leading-4 text-muted-foreground">
        <span>{label}</span><span>{limit}</span>
      </dt>
      <dd className="flex flex-col gap-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("text-xl font-semibold leading-7 tabular-nums", stale && "text-muted-foreground")}>{value}</span>
          {!stale && limit && <span className={cn("text-xs leading-4", over ? "text-destructive" : "text-success")}>{over ? "Over the limit" : "Within the limit"}</span>}
          {stale && <span className="text-xs leading-4 text-muted-foreground">Last known value</span>}
        </span>
        {before && <span className="text-xs leading-4 text-muted-foreground">{before}</span>}
        {children}
      </dd>
    </div>
  );
}

// what runs now on the subject, and the actions that go with it
function Now({ p, a }: { p: PanelState; a: PanelActions }) {
  const m = metrics(p.step);
  let line: ReactNode;
  let actions: ReactNode = null;
  if (p.stale) {
    line = <>Can&apos;t see the rollback: {SUBJECT.source} stopped sending data at {p.staleAt}. It was at {m.onGood} of {REPLICAS} replicas.</>;
    actions = (
      <>
        <Button type="button" size="sm" data-action="retry" onClick={a.onRetry} className="gap-1.5"><RefreshCw aria-hidden className="size-3.5" />Retry {SUBJECT.source}</Button>
        <Button type="button" size="sm" variant="outline" data-action="stop" onClick={a.onStop}>Stop rollback</Button>
      </>
    );
  } else if (p.phase === "waiting") {
    line = <><span className="font-medium">Waiting for you:</span> roll back to {SUBJECT.good}, the last version before p99 rose. About 6 minutes.</>;
    actions = <Button type="button" size="sm" data-action="rollback" onClick={a.onRollBack}>Roll back to {SUBJECT.good}</Button>;
  } else if (p.phase === "rolling") {
    line = <>Rolling back to {SUBJECT.good}: {m.onGood} of {REPLICAS} replicas</>;
    actions = <Button type="button" size="sm" variant="outline" data-action="stop" onClick={a.onStop}>Stop rollback</Button>;
  } else if (p.phase === "stopped") {
    line = <>Nothing running. {m.onGood} of {REPLICAS} replicas are on {SUBJECT.good}; {REPLICAS - m.onGood} still serve {SUBJECT.bad}.</>;
    actions = <Button type="button" size="sm" data-action="rollback" onClick={a.onRollBack}>Roll back the rest</Button>;
  } else {
    line = p.watching
      ? <>Watching until {WATCH_UNTIL}. The agent tells you if p99 goes over {fmtMs(LIMIT.p99)}.</>
      : <>Not watching. Recovered at {RECOVERED_AT}.</>;
    actions = p.watching
      ? <Button type="button" size="sm" variant="ghost" data-action="watch" onClick={() => a.onWatch(false)}>Stop watching</Button>
      : <Button type="button" size="sm" variant="outline" data-action="watch" onClick={() => a.onWatch(true)} className="gap-1.5"><Eye aria-hidden className="size-3.5" />Keep watching</Button>;
  }
  return (
    <div className={cn("flex flex-col gap-2 rounded-lg px-3 py-2.5", p.stale ? "border border-warning/40 bg-warning-soft" : "bg-muted")}>
      <p className="text-xs font-medium leading-4 text-muted-foreground">Now</p>
      <p className="text-sm leading-5">{line}</p>
      {p.phase === "rolling" && !p.stale && (
        <div role="progressbar" aria-label="Replicas rolled back" aria-valuemin={0} aria-valuemax={REPLICAS} aria-valuenow={m.onGood} className="h-1.5 overflow-hidden rounded-full bg-background">
          <div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(m.onGood / REPLICAS) * 100}%` }} />
        </div>
      )}
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// the pinned panel
export function DetailsPanel({ p, a, className }: { p: PanelState; a: PanelActions; className?: string }) {
  const id = useId();
  const m = metrics(p.step);
  const s = status(p.phase, p.stale);
  return (
    <aside data-pattern="details-dashboard" aria-labelledby={`${id}-t`} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <header className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <h3 id={`${id}-t`} className="font-mono text-sm font-semibold leading-5">{SUBJECT.name}</h3>
            <p className="text-xs leading-4 text-muted-foreground">{SUBJECT.where} · pinned to this chat</p>
          </div>
          <StatusBadge s={s} />
        </div>
        <p className={cn("flex items-center gap-1.5 text-xs leading-4", p.stale ? "font-medium text-warning" : "text-muted-foreground")}>
          {p.stale ? <TriangleAlert aria-hidden className="size-3.5" /> : <Clock aria-hidden className="size-3.5" />}
          {freshness(p)} · from {SUBJECT.source}
        </p>
      </header>

      <dl className="flex flex-col divide-y border-y">
        <Measure label="p99 latency" value={fmtMs(m.p99)} limit={`Limit ${fmtMs(LIMIT.p99)}`} over={m.p99 > LIMIT.p99} stale={p.stale}
          before={`${fmtMs(BEFORE.p99)} before ${SUBJECT.bad} (${BEFORE.at})`} />
        <Measure label="5xx error rate" value={fmtPct(m.err)} limit={`Limit ${fmtPct(LIMIT.err)}`} over={m.err > LIMIT.err} stale={p.stale}
          before={`${fmtPct(BEFORE.err)} before ${SUBJECT.bad}`} />
        <Measure label={`Replicas on ${SUBJECT.good}`} value={`${m.onGood} of ${REPLICAS}`} limit="" over={false} stale={p.stale} />
      </dl>

      <Now p={p} a={a} />

      <section aria-labelledby={`${id}-c`} className="flex flex-col gap-1.5">
        <h4 id={`${id}-c`} className="text-xs font-medium leading-4 text-muted-foreground">What changed</h4>
        <ol className="flex flex-col gap-1.5">
          {changes(p.phase, p.stoppedAt, p.resumed).map((c, i) => (
            <li key={i} className="flex gap-2 text-xs leading-4">
              <span className="w-9 shrink-0 tabular-nums text-muted-foreground">{c.at}</span>
              <span className="min-w-0">{c.text} <span className="text-muted-foreground">· {c.by}</span></span>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}

// on a narrow screen: one line above the composer that opens to the whole panel
export function FoldedRow({ p, open, onOpenChange, controls }: { p: PanelState; open: boolean; onOpenChange: (o: boolean) => void; controls: string }) {
  const m = metrics(p.step);
  const s = status(p.phase, p.stale);
  return (
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={() => onOpenChange(!open)}
      className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border bg-card px-3 py-2 text-left text-xs leading-4 hover:bg-muted/50">
      <span className="font-mono font-semibold">{SUBJECT.name}</span>
      <StatusBadge s={s} />
      <ChevronDown aria-hidden className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", !open && "rotate-180")} />
      <span className="basis-full text-muted-foreground">p99 {fmtMs(m.p99)} · 5xx {fmtPct(m.err)} · {p.stale ? `no data since ${p.staleAt}` : `${m.onGood} of ${REPLICAS} on ${SUBJECT.good}`}</span>
    </button>
  );
}
