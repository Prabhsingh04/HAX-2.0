"use client";
import { ArrowRight, Bot, CircleAlert } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import type { AuthorityArea } from "../../authority-gradient/AuthorityGradient";
import { DecisionList } from "../../deferred-detail/DeferredDetail";
import type { Decision } from "../../deferred-detail/model";
import { AGENT_LOG, AGENTS, KPIS, money, OFFICER, STAGES, TODAY, type Application } from "./model";
import { Card, Pattern } from "./shared";

// The dashboard: the credit officer's day at a glance. What needs them (Deferred Detail), what each
// agent is doing and how much it may do alone (Presence Boundary), what the agents did today
// (Activity Record), and the pipeline.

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
function ByStage({ apps }: { apps: Application[] }) {
  const rows = STAGES.map((s) => ({ stage: s.stage, count: apps.filter((a) => s.statuses.includes(a.status)).length }));
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Card title="Applications by stage">
      <ul aria-label="Applications by stage" className="flex flex-col gap-2.5">
        {rows.map((r) => (
          <li key={r.stage} title={`${r.stage}: ${r.count}`} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_2rem] items-center gap-3 text-sm leading-5">
            <span className="truncate text-muted-foreground">{r.stage}</span>
            <span className="h-2.5 rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums">{r.count}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-4 text-muted-foreground">{apps.length} applications this month</p>
    </Card>
  );
}

const LEVEL: Record<AuthorityArea["level"], string> = { suggest: "Suggest", ask: "Ask first", review: "Act + review", alone: "Act alone" };

export function Dashboard({ apps, areas, go, ask }: {
  apps: Application[]; areas: AuthorityArea[];
  go: (view: string) => void; ask: (questionId: string) => void;
}) {
  const waiting = apps.filter((a) => a.status === "Waiting on you");
  const working = apps.filter((a) => a.status === "Agents working");
  const open = apps.filter((a) => !["Approved", "Counter-offered", "Declined"].includes(a.status));
  const decisions: Decision[] = waiting.map((a) => ({ id: a.id, title: `${a.id} · ${a.business}`, state: "yours", value: a.agent, why: `${money(a.amount)} · ${a.product}` }));
  const doing: Record<string, string> = {
    "Intake agent": working.some((a) => a.id === "L-2211" || a.id === "L-2213") ? "Checking documents" : "Idle",
    "Cash-flow agent": working.some((a) => a.id === "L-2207") ? "Spreading L-2207" : "Idle",
    "Risk agent": working.some((a) => a.id === "L-2207") ? "Policy checks on L-2207" : "Idle",
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm leading-5 text-muted-foreground">{TODAY}</p>
          <h1 className="text-2xl font-semibold leading-8">Good morning, {OFFICER.name.split(" ")[0]}</h1>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => go("agent")} className="gap-1.5"><Bot aria-hidden className="size-4" />Ask the agents</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Open applications" value={String(open.length)} note={`${working.length} with the agents`} />
        <Kpi label="Waiting on you" value={String(waiting.length)} note={waiting.length ? "Decisions only you can make" : "All clear"} />
        <Kpi label="Approved this month" value={money(KPIS.approvedMonth)} note="Every one decided by a credit officer" />
        <Kpi label="Median time to decision" value={KPIS.median} note={`Was ${KPIS.medianBefore} before the agents`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Pattern id="deferred-detail">
            <Card title="Waiting on you">
              {decisions.length ? <DecisionList decisions={decisions} label="Waiting on you" /> : <p className="text-sm leading-5 text-muted-foreground">Nothing yet. The agents are working on {working.length} {working.length === 1 ? "application" : "applications"} and will ask when they need you.</p>}
              {waiting.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {waiting.map((a) => <Button key={a.id} type="button" size="sm" variant="outline" onClick={() => go(a.id)}>Open {a.id}</Button>)}
                </div>
              )}
            </Card>
          </Pattern>

          <Card>
            <div className="flex items-start gap-3">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h2 className="text-sm font-semibold leading-5">2 applications are close to a policy limit</h2>
                <p className="text-sm leading-5 text-muted-foreground">The risk agent flagged coverage on L-2207 and loan-to-value on L-2209.</p>
              </div>
              <Button type="button" size="sm" onClick={() => ask("limits")} className="shrink-0 gap-1">Review<ArrowRight aria-hidden className="size-3.5" /></Button>
            </div>
          </Card>

          <ByStage apps={apps} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Pattern id="presence-boundary">
            <Card title="Underwriting agents" action={<Button type="button" size="sm" variant="ghost" onClick={() => go("agent-settings")}>Settings</Button>}>
              <ul className="flex flex-col gap-3">
                {AGENTS.map((g) => {
                  const now = doing[g.name];
                  const own = areas.filter((a) => a.agent === g.name);
                  return (
                    <li key={g.id} className="flex flex-col gap-1">
                      <p className="flex items-center gap-2 text-sm font-medium leading-5">
                        <span aria-hidden className={now !== "Idle" ? "size-2 rounded-full bg-warning motion-safe:animate-pulse" : "size-2 rounded-full bg-success"} />
                        {g.name}<span className="font-normal text-muted-foreground">· {now}</span>
                      </p>
                      <p className="pl-4 text-xs leading-4 text-muted-foreground">{own.map((a) => `${a.area}: ${LEVEL[a.level]}`).join(" · ")}</p>
                    </li>
                  );
                })}
              </ul>
              <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-4 text-muted-foreground">No agent can approve or decline a loan. You make every credit decision.</p>
            </Card>
          </Pattern>

          <Pattern id="activity-record">
            <Card title="What the agents did today">
              <ol className="flex flex-col">
                {AGENT_LOG.map((e) => (
                  <li key={e.at + e.text} className="flex gap-3 border-l py-1.5 pl-3 text-sm leading-5">
                    <span className="w-10 shrink-0 tabular-nums text-muted-foreground">{e.at}</span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-xs leading-4 text-muted-foreground">{e.agent}</span>
                      {e.app ? <button type="button" onClick={() => go(e.app!)} className="text-left hover:underline">{e.text}</button> : <span>{e.text}</span>}
                    </span>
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
