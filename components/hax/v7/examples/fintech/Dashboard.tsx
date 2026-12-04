"use client";
import { ArrowRight, Bot, CircleAlert } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { DecisionList } from "@/components/hax/v7/deferred-detail/DeferredDetail";
import type { Decision } from "@/components/hax/v7/deferred-detail/model";
import { AGENT_LOG, BY_REASON, KPIS, LEAD, MODES, money, TODAY, type Dispute, type ModeId } from "@/components/hax/v7/examples/fintech/model";
import { Card, Pattern } from "@/components/hax/v7/examples/fintech/shared";

// The dashboard: the disputes lead's day at a glance. What needs them (Deferred Detail), what the
// agent is doing and may do (Presence Boundary), what it did today (Activity Record), and the week.

function Kpi({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border bg-card p-4 text-card-foreground shadow-xs">
      <p className="text-xs leading-4 text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold leading-8 tabular-nums">{value}</p>
      <p className="text-xs leading-4 text-muted-foreground">{note}</p>
    </div>
  );
}

// one series, so no legend: the title names it, and each bar carries its value
function ByReason() {
  const max = Math.max(...BY_REASON.map((r) => r.count));
  const total = BY_REASON.reduce((s, r) => s + r.count, 0);
  return (
    <Card title="Disputes opened this week, by reason">
      <ul aria-label="Disputes opened this week, by reason" className="flex flex-col gap-2.5">
        {BY_REASON.map((r) => (
          <li key={r.reason} title={`${r.reason}: ${r.count} of ${total}`} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_2rem] items-center gap-3 text-sm leading-5">
            <span className="truncate text-muted-foreground">{r.reason}</span>
            <span className="h-2.5 rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums">{r.count}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-4 text-muted-foreground">{total} disputes, 26 Nov to 2 Dec</p>
    </Card>
  );
}

export function Dashboard({ disputes, mode, refunded, working, go, ask }: {
  disputes: Dispute[]; mode: ModeId; refunded: number; working: number;
  go: (view: string) => void; ask: (questionId: string) => void;
}) {
  const waiting = disputes.filter((d) => d.status === "Waiting on you");
  const decisions: Decision[] = waiting.map((d) => ({ id: d.id, title: `${d.id} · ${d.customer}`, state: "yours", value: d.agent, why: d.reason }));
  const m = MODES.find((x) => x.id === mode)!;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm leading-5 text-muted-foreground">{TODAY}</p>
          <h1 className="text-2xl font-semibold leading-8">Good morning, {LEAD.name.split(" ")[0]}</h1>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => go("agent")} className="gap-1.5"><Bot aria-hidden className="size-4" />Ask the agent</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Open disputes" value={String(KPIS.open)} note={`${KPIS.openNew} opened today`} />
        <Kpi label="Waiting on you" value={String(waiting.length)} note={waiting.length ? "Approvals the agent can't make" : "All clear"} />
        <Kpi label="Resolved by the agent" value={`${Math.round((KPIS.resolvedByAgent / KPIS.resolvedTotal) * 100)}%`} note={`${KPIS.resolvedByAgent} of ${KPIS.resolvedTotal} this week`} />
        <Kpi label="Refunded this week" value={money(refunded)} note={`Median time to resolve ${KPIS.median}, was ${KPIS.medianBefore}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Pattern id="deferred-detail">
            <Card title="Waiting on you">
              {decisions.length ? <DecisionList decisions={decisions} label="Waiting on you" /> : <p className="text-sm leading-5 text-muted-foreground">Nothing yet. The agent is still investigating {working} {working === 1 ? "case" : "cases"} and will ask when it needs you.</p>}
              {waiting.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {waiting.map((d) => <Button key={d.id} type="button" size="sm" variant="outline" onClick={() => go(d.id)}>Open {d.id}</Button>)}
                </div>
              )}
            </Card>
          </Pattern>

          <Card>
            <div className="flex items-start gap-3">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h2 className="text-sm font-semibold leading-5">Bluebird Coffee Roasters: 7 double charges this week</h2>
                <p className="text-sm leading-5 text-muted-foreground">The agent noticed they all come from one terminal. Ask it to review them together.</p>
              </div>
              <Button type="button" size="sm" onClick={() => ask("merchant")} className="shrink-0 gap-1">Review<ArrowRight aria-hidden className="size-3.5" /></Button>
            </div>
          </Card>

          <ByReason />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Pattern id="presence-boundary">
            <Card title="Disputes agent" action={<Button type="button" size="sm" variant="ghost" onClick={() => go("agent-settings")}>Settings</Button>}>
              <p className="flex items-center gap-2 text-sm leading-5">
                <span aria-hidden className={working ? "size-2 rounded-full bg-warning motion-safe:animate-pulse" : "size-2 rounded-full bg-success"} />
                {working ? `Working on ${working} ${working === 1 ? "case" : "cases"}` : "Idle"}
              </p>
              <div className="rounded-lg bg-muted px-3 py-2">
                <p className="text-sm font-medium leading-5">{m.label}</p>
                <p className="text-xs leading-4 text-muted-foreground">{m.line}</p>
              </div>
            </Card>
          </Pattern>

          <Pattern id="activity-record">
            <Card title="What the agent did today">
              <ol className="flex flex-col">
                {AGENT_LOG.map((e) => (
                  <li key={e.at + e.text} className="flex gap-3 border-l py-1.5 pl-3 text-sm leading-5">
                    <span className="w-10 shrink-0 tabular-nums text-muted-foreground">{e.at}</span>
                    {e.case ? <button type="button" onClick={() => go(e.case!)} className="min-w-0 text-left hover:underline">{e.text}</button> : <span className="min-w-0">{e.text}</span>}
                  </li>
                ))}
              </ol>
            </Card>
          </Pattern>
        </div>
      </div>
    </div>
  );
}
