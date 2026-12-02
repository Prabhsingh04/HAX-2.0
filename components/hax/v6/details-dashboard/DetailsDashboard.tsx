"use client";
import { useId } from "react";
import { CircleAlert, CircleHelp, Clock, LoaderCircle, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AGENT, BY_RANGE, DEFINE, LIMITS, money, PERIOD, PRS, project, RANGES, SKIPPED, SPEND, type KpiId, type PR, type Range, type Situation } from "./model";

// Details Dashboard (shadcn/ui): a KPI dashboard for one agent's work, as Claude Code, Code Review,
// Codex and ChatGPT give the people who run their agents (research on the HAX Components board).
// Headline numbers, each with its comparison and what it counts; how fresh they are and what the
// agent is doing now; the pull requests behind the chosen number; and a warning, with ways to step
// in, before the spend limit stops the reviews. Stale numbers are marked, never shown as current.

export type Change = { kind: "limit" | "once"; at: string };

export type DashState = {
  situation: Situation; range: Range;
  /** #482 finished reviewing while the person watched. */
  done482: boolean;
  limit: number; oncePerPR: boolean; changes: Change[];
};

// everything the view shows, worked out once so the dashboard, the chat and the signal agree
export function figures(s: DashState) {
  const b = BY_RANGE[s.range];
  const stale = s.situation === "Data delayed";
  const reached = s.situation === "Limit reached";
  const paused = reached && s.limit <= LIMITS.base;
  const extra = s.done482 && !stale && !reached ? 1 : 0;
  const skipped = reached ? SKIPPED.length : 0;
  const reviewed = b.reviewed + extra;
  const opened = b.opened + skipped;
  const findings = b.important + b.nit + extra;
  const spent = SPEND[s.situation].spent + (extra ? 3.2 : 0);
  const p = project(spent, s.limit, SPEND[s.situation].pace, s.oncePerPR);
  return {
    ...b, stale, reached, paused, extra, skipped, reviewed, opened, findings, nit: b.nit + extra, spent,
    asOf: stale ? SPEND[s.situation].asOf : s.done482 && !reached ? "14:06" : SPEND[s.situation].asOf,
    projection: p, fixedPct: Math.round((b.fixed / findings) * 100),
    warn: paused ? "reached" as const : p.reaches && p.reaches !== "today" ? "near" as const : null,
  };
}
export type Figures = ReturnType<typeof figures>;

function Kpi({ id, value, sub, selected, onSelect, open, onOpen, stale, asOf, children }: {
  id: KpiId; value: string; sub: string; selected: boolean; onSelect: () => void; open: boolean; onOpen: () => void; stale: boolean; asOf: string; children?: React.ReactNode;
}) {
  const d = DEFINE[id];
  const help = useId();
  return (
    <div className={cn("flex min-w-0 flex-col rounded-xl border bg-card text-card-foreground shadow-xs", selected && "border-foreground/50 ring-1 ring-foreground/20")}>
      <button type="button" aria-pressed={selected} onClick={onSelect} className="flex flex-col gap-1 rounded-t-xl p-3 text-left hover:bg-muted/40">
        <span className="text-xs leading-4 text-muted-foreground">{d.title}</span>
        <span className={cn("text-2xl font-semibold leading-8 tabular-nums", stale && "text-muted-foreground")}>{value}</span>
        <span className="text-xs leading-4 text-muted-foreground">{stale ? `As of ${asOf} · ` : ""}{sub}</span>
        {children}
      </button>
      <button type="button" aria-expanded={open} aria-controls={help} onClick={onOpen} className="flex items-center gap-1 border-t px-3 py-1.5 text-left text-xs leading-4 text-muted-foreground hover:text-foreground">
        <CircleHelp aria-hidden className="size-3.5 shrink-0" />What it counts
      </button>
      {open && (
        <div id={help} className="flex flex-col gap-1 px-3 pb-3 text-xs leading-4">
          <p>{d.counts}</p>
          <p className="text-muted-foreground">{d.leaves}</p>
        </div>
      )}
    </div>
  );
}

// one series, so no legend: the title names it, and each bar carries its value
function Bars({ f, range }: { f: Figures; range: Range }) {
  const max = Math.max(...f.bars.map((x) => x.n), 1);
  return (
    <section aria-labelledby="dd-bars" className="flex flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-xs">
      <h4 id="dd-bars" className="text-sm font-medium leading-5">{f.barsTitle} <span className="font-normal text-muted-foreground">· {range.toLowerCase()}</span></h4>
      <ul className="flex h-[120px] items-end gap-1.5" aria-label={f.barsTitle}>
        {f.bars.map((x) => (
          <li key={x.label} title={`${x.label}: ${x.n} PRs reviewed`} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="text-xs leading-4 tabular-nums">{x.n}</span>
            <span aria-hidden className={cn("w-full max-w-10 rounded-t-[4px] bg-primary", f.stale && "bg-muted-foreground/50")} style={{ height: `${Math.max((x.n / max) * 80, x.n ? 4 : 1)}px` }} />
            <span className="w-full text-center text-[11px] leading-[14px] text-muted-foreground">{x.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SORT: Record<KpiId, (a: PR, b: PR) => number> = {
  reviewed: () => 0,
  findings: (a, b) => b.important - a.important || b.important + b.nit - (a.important + a.nit),
  fixed: (a, b) => b.fixed - a.fixed,
  spend: (a, b) => b.cost - a.cost,
};

// the pull requests behind the chosen number (Code Review's "per-PR view")
function Behind({ selected, s, f }: { selected: KpiId; s: DashState; f: Figures }) {
  const reviewed = PRS.map((p) => (p.id === "#482" && (s.done482 || f.reached) ? { ...p, status: "Reviewed" as const } : p));
  const skipped = SKIPPED.map((p) => (f.reached && !f.paused ? { ...p, status: "Reviewing now" as const } : p));
  const rows = [...(f.reached ? skipped : []), ...[...reviewed].sort(SORT[selected])];
  const by = selected === "reviewed" ? "most recent first" : selected === "findings" ? "most findings first" : selected === "fixed" ? "most fixed first" : "highest cost first";
  const findings = (p: PR) => (p.important || p.nit ? [p.important && `${p.important} Important`, p.nit && `${p.nit} Nit`].filter(Boolean).join(", ") : "None");
  return (
    <section aria-labelledby="dd-behind" className="flex flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h4 id="dd-behind" className="text-sm font-medium leading-5">Behind &ldquo;{DEFINE[selected].title}&rdquo;</h4>
        <p className="text-xs leading-4 text-muted-foreground">{rows.length} most recent of {f.reviewed + f.skipped} · {by}</p>
      </div>
      <ul className="flex flex-col divide-y text-sm leading-5">
        {rows.map((p) => (
          <li key={p.id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-x-2 gap-y-0.5 py-2">
            <span className="font-mono text-xs leading-5 text-muted-foreground">{p.id}</span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{p.title}</span>
              <span className="text-xs leading-4 text-muted-foreground">
                {p.status === "Reviewed" ? `${findings(p)} · ${p.fixed} fixed · ${p.pushes} ${p.pushes === 1 ? "push" : "pushes"}` : p.status}
              </span>
            </span>
            <span className={cn("text-right tabular-nums", selected === "spend" && "font-medium")}>
              {p.status === "Reviewed" ? money(p.cost) : p.status === "Reviewing now" ? <LoaderCircle aria-label="Reviewing now" className="ml-auto size-4 text-muted-foreground motion-safe:animate-spin" /> : <span className="text-xs text-muted-foreground">Skipped</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-4 text-muted-foreground">Costs are estimates at list price. Your invoice can differ.</p>
    </section>
  );
}

export function DetailsDashboard({ s, f, onRange, selected, onSelect, openDef, onOpenDef, onRaise, onOnce, onUndo, actRef }: {
  s: DashState; f: Figures; onRange: (r: Range) => void;
  selected: KpiId; onSelect: (k: KpiId) => void; openDef: KpiId | null; onOpenDef: (k: KpiId | null) => void;
  onRaise: () => void; onOnce: () => void; onUndo: (kind: Change["kind"]) => void;
  actRef?: React.Ref<HTMLDivElement>;
}) {
  const kpi = (id: KpiId) => ({ id, selected: selected === id, onSelect: () => onSelect(id), open: openDef === id, onOpen: () => onOpenDef(openDef === id ? null : id), stale: f.stale, asOf: f.asOf });
  const delta = f.reviewed - f.prev;
  const pct = Math.min(100, Math.round((f.spent / s.limit) * 100));
  const working = f.paused ? null : f.reached ? `Reviewing the ${f.skipped} skipped PRs now` : s.done482 ? "Finished #482 at 14:06. Waiting for the next push." : "Reviewing #482 now";

  return (
    <article data-pattern="details-dashboard" aria-labelledby="dd-h" className="flex flex-col gap-3">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h3 id="dd-h" className="text-base font-semibold leading-6">{AGENT.name} · {AGENT.repo}</h3>
          <p className="text-xs leading-4 text-muted-foreground">{s.oncePerPR ? "Reviews each pull request once" : AGENT.runs}</p>
        </div>
        <div role="group" aria-label="Period" className="flex rounded-lg border p-0.5">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={s.range === r} onClick={() => onRange(r)}
              className="rounded-md px-2.5 py-1 text-xs leading-4 text-muted-foreground aria-[pressed=true]:bg-muted aria-[pressed=true]:font-medium aria-[pressed=true]:text-foreground">{r}</button>
          ))}
        </div>
      </header>

      {/* how fresh the numbers are, and what the agent is doing now */}
      <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-xs leading-4", f.stale ? "bg-warning-soft text-foreground" : "bg-muted text-muted-foreground")}>
        <span className="flex items-center gap-1.5">
          {f.stale ? <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-warning" /> : <Clock aria-hidden className="size-3.5 shrink-0" />}
          {f.stale ? `Last updated ${f.asOf}, about 5 hours ago. The numbers may be behind.` : `Updated ${f.asOf} · new reviews show within a few minutes`}
        </span>
        {working && <span className="flex items-center gap-1.5">{!working.startsWith("Finished") && <LoaderCircle aria-hidden className="size-3.5 shrink-0 motion-safe:animate-spin" />}{working}</span>}
        {f.stale && s.done482 && <span>1 review finished since {f.asOf} isn&apos;t counted yet.</span>}
      </div>

      {/* before a limit stops the work: when, what stops, and ways to step in */}
      <div ref={actRef} tabIndex={-1} className="flex flex-col gap-2 outline-none">
        {f.warn && (
          <div role="alert" className={cn("flex flex-col gap-2 rounded-lg border px-3 py-2.5 text-sm leading-5", f.warn === "reached" ? "border-destructive/40 bg-destructive/5" : "border-warning/40 bg-warning-soft")}>
            <p className="flex items-start gap-2">
              {f.warn === "reached" ? <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" /> : <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />}
              <span>
                {f.warn === "reached"
                  ? <><span className="font-medium">Spend limit reached at 13:52.</span> {f.skipped} pull requests were skipped, and each got a comment linking to the usage settings. Reviews stay off until the limit is raised or the period ends on 18 Dec.</>
                  : <><span className="font-medium">At this pace, spend reaches the {money(s.limit)} limit around {f.projection.reaches}.</span> After that, reviews are skipped and each pull request gets a comment linking to the usage settings.</>}
              </span>
            </p>
            <div className="flex flex-wrap gap-2 pl-6">
              {s.limit === LIMITS.base && <Button type="button" size="sm" variant={f.warn === "reached" ? "default" : "outline"} onClick={onRaise} className="h-auto min-h-8 max-w-full shrink whitespace-normal text-left">Raise the limit to {money(LIMITS.raised)}</Button>}
              {!s.oncePerPR && f.warn === "near" && <Button type="button" size="sm" variant="outline" onClick={onOnce} className="h-auto min-h-8 max-w-full shrink whitespace-normal text-left">Review once per PR, not every push</Button>}
            </div>
          </div>
        )}
        {!f.warn && s.changes.length > 0 && (
          <p className="rounded-lg border border-success/40 px-3 py-2 text-sm leading-5">
            {f.reached ? `Reviews resumed. ` : ""}At this pace the period ends at about {money(f.projection.endsAt)}, under the {money(s.limit)} limit.
          </p>
        )}
        {s.changes.map((c) => (
          <div key={c.kind} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs leading-4 text-muted-foreground">
            <span>{c.kind === "limit" ? `Limit raised from ${money(LIMITS.base)} to ${money(LIMITS.raised)}` : "Changed to one review per pull request"} by you at {c.at}</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => onUndo(c.kind)} aria-label={`Undo: ${c.kind === "limit" ? "raised limit" : "one review per pull request"}`}>Undo</Button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Kpi {...kpi("reviewed")} value={String(f.reviewed)} sub={`of ${f.opened} opened · ${delta >= 0 ? "+" : ""}${delta} vs the ${s.range === "Last 7 days" ? "7" : "30"} days before`} />
        <Kpi {...kpi("findings")} value={String(f.findings)} sub={`${f.important} Important · ${f.nit} Nit`} />
        <Kpi {...kpi("fixed")} value={`${f.fixedPct}%`} sub={`${f.fixed} of ${f.findings} findings`} />
        <Kpi {...kpi("spend")} value={money(f.spent)} sub={`of ${money(s.limit)} · ${PERIOD.label}`}>
          <span role="meter" aria-label="Spend against the limit" aria-valuemin={0} aria-valuemax={s.limit} aria-valuenow={f.spent} aria-valuetext={`${money(f.spent)} of ${money(s.limit)}`} className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <span className={cn("block h-full rounded-full", pct >= 100 ? "bg-destructive" : f.warn ? "bg-warning" : "bg-primary")} style={{ width: `${pct}%` }} />
          </span>
        </Kpi>
      </div>

      <Bars f={f} range={s.range} />
      <Behind selected={selected} s={s} f={f} />
    </article>
  );
}
