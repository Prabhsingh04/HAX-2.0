"use client";
import { useEffect, useRef, useState } from "react";
import { CircleAlert, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { DetailsDashboard, figures, type Change, type DashState } from "./DetailsDashboard";
import { AGENT, DEFINE, LIMITS, money, PERIOD, SITUATIONS, type KpiId, type Range, type Situation } from "./model";

// Details Dashboard's live preview on v6 (shadcn/ui). Shared UI: the review agent's KPI dashboard,
// still working while you look (it finishes reviewing #482 a few seconds in). Chat: asking the agent
// how it's doing gets the same numbers in short, with the warning and a way into the dashboard.
// State signal: the same figures as data. The situation chips beside the preview show the
// dashboard on track, near the spend limit, at the limit, and with delayed data. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];

export function DetailsDashboardPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [s, setS] = useState<DashState>({ situation: "Near the limit", range: "Last 7 days", done482: false, limit: LIMITS.base, oncePerPR: false, changes: [] });
  const [selected, setSelected] = useState<KpiId>("reviewed");
  const [openDef, setOpenDef] = useState<KpiId | null>(null);
  const [announce, setAnnounce] = useState("");
  const actRef = useRef<HTMLDivElement>(null);
  const f = figures(s);

  // the agent keeps working while the dashboard is open
  useEffect(() => {
    if (s.done482 || s.situation === "Limit reached") return;
    const t = window.setTimeout(() => {
      setS((x) => ({ ...x, done482: true }));
      setAnnounce(s.situation === "Data delayed" ? "The agent finished reviewing #482. It isn't counted yet because the data is delayed." : "The agent finished reviewing #482 and found 1 Nit. The numbers are updated.");
    }, 5000);
    return () => window.clearTimeout(t);
  }, [s.done482, s.situation]);

  const situate = (v: string) => {
    setS({ situation: v as Situation, range: s.range, done482: v === "Limit reached", limit: LIMITS.base, oncePerPR: false, changes: [] });
    setAnnounce(`Showing: ${v.toLowerCase()}.`);
  };
  const change = (kind: Change["kind"]) => {
    const next: DashState = { ...s, limit: kind === "limit" ? LIMITS.raised : s.limit, oncePerPR: kind === "once" ? true : s.oncePerPR, changes: [...s.changes.filter((c) => c.kind !== kind), { kind, at: "14:07" }] };
    setS(next);
    const nf = figures(next);
    const what = kind === "limit" ? `Limit raised to ${money(LIMITS.raised)}.` : "The agent now reviews each pull request once.";
    setAnnounce(`${what} ${nf.warn === "near" ? `At this pace, spend reaches the limit around ${nf.projection.reaches}.` : `${s.situation === "Limit reached" ? "Reviews resumed. " : ""}At this pace the period ends at about ${money(nf.projection.endsAt)}, under the limit.`}`);
    window.requestAnimationFrame(() => actRef.current?.focus());
  };
  const undo = (kind: Change["kind"]) => {
    setS({ ...s, limit: kind === "limit" ? LIMITS.base : s.limit, oncePerPR: kind === "once" ? false : s.oncePerPR, changes: s.changes.filter((c) => c.kind !== kind) });
    setAnnounce(kind === "limit" ? `Limit back to ${money(LIMITS.base)}.` : "The agent reviews every push again.");
    window.requestAnimationFrame(() => actRef.current?.focus());
  };

  const signal = {
    type: "details-dashboard",
    agent: `${AGENT.name} · ${AGENT.repo}`,
    period: s.range,
    updated: f.asOf,
    stale: f.stale,
    working: f.paused ? "paused: spend limit reached" : f.reached ? "reviewing skipped PRs" : s.done482 ? "idle" : "reviewing #482",
    kpis: {
      prs_reviewed: { value: f.reviewed, of_opened: f.opened, previous_period: f.prev, ...(f.skipped ? { skipped_limit: f.skipped } : {}) },
      findings: { value: f.findings, important: f.important, nit: f.nit },
      findings_fixed: { value: f.fixed, share: f.fixedPct / 100, underestimate: true },
      spend: { value: f.spent, limit: s.limit, period: PERIOD.label, estimate: true },
    },
    limit: f.warn === "reached" ? { status: "reached", at: "13:52", stops: "reviews skipped, PR gets a comment" } : f.warn === "near" ? { status: "near", reaches_around: f.projection.reaches } : { status: "ok", period_ends_at: f.projection.endsAt },
    settings: { review: s.oncePerPR ? "once_per_pr" : "every_push", changes: s.changes.map((c) => ({ change: c.kind === "limit" ? `limit ${LIMITS.base}→${LIMITS.raised}` : "every_push→once_per_pr", by: "operator", at: c.at })) },
    expects: ["monitor", "open_items", ...(f.warn ? ["raise_limit", "review_less_often"] : [])],
  };

  return (
    <LiveStage
      name={name}
      width={640}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "Situation", options: SITUATIONS, value: s.situation, onChange: situate }}
    >
      {place === "Shared UI" && (
        <DetailsDashboard s={s} f={f} actRef={actRef}
          onRange={(r: Range) => { setS({ ...s, range: r }); setAnnounce(`Showing the ${r.toLowerCase()}.`); }}
          selected={selected} onSelect={(k) => { setSelected(k); setAnnounce(`Showing the pull requests behind ${DEFINE[k].title}.`); }}
          openDef={openDef} onOpenDef={setOpenDef}
          onRaise={() => change("limit")} onOnce={() => change("once")} onUndo={undo} />
      )}

      {place === "Chat" && (
        <>
          <UserTurn>How is the review agent doing on payments-api?</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">
              {f.stale ? `As of ${f.asOf} (the numbers are about 5 hours behind): ` : `Over the ${s.range.toLowerCase()}: `}
              it reviewed {f.reviewed} of {f.opened} pull requests and posted {f.findings} findings ({f.important} Important). Developers fixed {f.fixed} of them, {f.fixedPct}%, which is an underestimate.
              Spend is {money(f.spent)} of the {money(s.limit)} limit for {PERIOD.label}, an estimate.
            </p>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {([["PRs reviewed", `${f.reviewed}/${f.opened}`], ["Findings", String(f.findings)], ["Fixed", `${f.fixedPct}%`], ["Spend", `${money(f.spent)}/${money(s.limit)}`]] as const).map(([k, v]) => (
                <div key={k} className="rounded-lg border px-3 py-2"><dt className="text-xs leading-4 text-muted-foreground">{k}</dt><dd className="text-base font-semibold leading-6 tabular-nums">{v}</dd></div>
              ))}
            </dl>
            {f.warn && (
              <p className="flex items-start gap-2 text-sm leading-5">
                {f.warn === "reached" ? <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" /> : <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />}
                <span>{f.warn === "reached" ? `The spend limit was reached at 13:52, so I've skipped ${f.skipped} pull requests. Raise the limit and I'll review them.` : `At this pace I'll reach the limit around ${f.projection.reaches}, and then I'll skip reviews. You can raise the limit or have me review each pull request once.`}</span>
              </p>
            )}
            <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setPlace("Shared UI")}>Open the dashboard</Button>
          </AgentTurn>
        </>
      )}

      {place === "State signal" && (
        <pre data-pattern="details-dashboard" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
