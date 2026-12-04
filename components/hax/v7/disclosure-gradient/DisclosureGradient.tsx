"use client";
import { useId } from "react";
import { ArrowRight, CircleCheck, FileText, ShieldCheck } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/hax/v7/vendor/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AGENTS, DEPTHS, HANDOFFS, INCIDENT, OUTCOME, REASONS, TRACE, type AgentId, type Depth } from "@/components/hax/v7/disclosure-gradient/model";

// Disclosure Gradient (shadcn/ui): a team of agents' result, with the detail behind it in four
// depths the person moves through: the outcome, why it holds (each reason with its evidence), who
// did what (what each agent was asked and what it gave back), and the full trace. Each depth adds to
// the one before, so the result stays at the top. Agent tools offer two depths, the answer and the
// whole transcript (Claude Code's Ctrl+O), with a subagent's run folded to a line; deep research
// shows a sidebar of steps and sources. The middle is what's missing. When the result changes, the
// outcome says so and each depth marks what's new until the person has looked at it.
// Research and spec on the HAX Components board (3 Dec).

export type GradientProps = {
  depth: Depth;
  onDepth: (d: Depth) => void;
  /** The result has changed since it was first reported. */
  later: boolean;
  /** Depths the person has looked at and moved on from since it changed. */
  seen: Depth[];
  agent: "all" | AgentId;
  onAgent: (a: "all" | AgentId) => void;
  className?: string;
};

const NewBadge = () => <Badge variant="warning">New</Badge>;
const order = (d: Depth) => DEPTHS.findIndex((x) => x.id === d);

export function DisclosureGradient({ depth, onDepth, later, seen, agent, onAgent, className }: GradientProps) {
  const id = useId();
  const o = later ? OUTCOME.later : OUTCOME.first;
  const reasons = REASONS.filter((r) => later || !r.later);
  const handoffs = HANDOFFS.filter((h) => later || !h.later);
  const trace = TRACE.filter((e) => (later || !e.later) && (agent === "all" || e.agent === agent));
  const counts: Record<Depth, number> = { outcome: 0, why: reasons.length, who: handoffs.length, trace: TRACE.filter((e) => later || !e.later).length };
  const at = order(depth);
  // a depth not yet open that has news gets a dot; news stays marked New until the person moves on
  const unseen = (d: Depth) => later && d !== "outcome" && !seen.includes(d) && order(d) > at;
  const fresh = (d: Depth, isLater?: boolean) => !!isLater && later && !seen.includes(d);

  return (
    <div data-pattern="disclosure-gradient" className={cn("flex flex-col gap-4", className)}>
      <section aria-labelledby={`${id}-o`} className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={o.status === "Resolved" ? "success" : "warning"}>{o.status === "Resolved" ? <CircleCheck aria-hidden /> : <ShieldCheck aria-hidden />}{o.status}</Badge>
          <span className="text-xs leading-4 text-muted-foreground">{INCIDENT.id} · {later ? <>updated {o.at}, was {OUTCOME.first.status.toLowerCase()}</> : <>as of {o.at}</>}</span>
        </div>
        <h4 id={`${id}-o`} className="sr-only">Outcome</h4>
        <p className="text-sm leading-5">{o.text}</p>
        <p className="text-sm leading-5 text-muted-foreground">{o.next}</p>
      </section>

      <div className="flex flex-col gap-1.5">
        <p id={`${id}-d`} className="text-xs font-medium leading-4 text-muted-foreground">How much detail</p>
        <ToggleGroup type="single" value={depth} onValueChange={(v) => v && onDepth(v as Depth)} aria-labelledby={`${id}-d`} className="w-full sm:w-fit">
          {DEPTHS.map((d) => (
            <ToggleGroupItem key={d.id} value={d.id} data-depth={d.id} className="flex-1 gap-1 px-1.5 sm:flex-none sm:gap-1.5 sm:px-2" aria-label={`${d.label}${counts[d.id] ? `, ${counts[d.id]}` : ""}${unseen(d.id) ? ", new since you looked" : ""}`}>
              <span className="hidden sm:inline">{d.label}</span><span className="sm:hidden">{d.short}</span>
              {counts[d.id] > 0 && <span className="text-xs tabular-nums text-muted-foreground">{counts[d.id]}</span>}
              {unseen(d.id) && <span aria-hidden className="size-1.5 rounded-full bg-warning" />}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {at >= 1 && (
        <section aria-label="Why" className="flex flex-col gap-2">
          <h4 className="text-xs font-medium leading-4 text-muted-foreground">Why this holds</h4>
          <ol className="flex flex-col gap-2">
            {reasons.map((r) => (
              <li key={r.text} className="flex flex-col gap-1 text-sm leading-5">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">{r.text}{fresh("why", r.later) && <NewBadge />}</span>
                <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><FileText aria-hidden className="size-3.5" />{r.evidence}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {at >= 2 && (
        <section aria-label="Who did what" className="flex flex-col gap-2">
          <h4 className="text-xs font-medium leading-4 text-muted-foreground">Who did what · {AGENTS.triage} led</h4>
          <ol className="flex flex-col gap-1.5">
            {handoffs.map((h) => (
              <li key={h.at + h.to}>
                <Item variant="outline" size="sm" className="px-3">
                  <ItemContent className="gap-1">
                    <ItemTitle className="w-auto flex-wrap gap-1.5">
                      {AGENTS[h.from]}<ArrowRight aria-label="to" className="size-3.5 text-muted-foreground" />{AGENTS[h.to]}
                      <span className="text-xs font-normal text-muted-foreground">{h.at} · {h.steps} steps</span>
                      {fresh("who", h.later) && <NewBadge />}
                    </ItemTitle>
                    <ItemDescription><span className="font-medium text-foreground">Asked:</span> {h.asked}</ItemDescription>
                    <ItemDescription><span className="font-medium text-foreground">Gave back:</span> {h.gave}</ItemDescription>
                  </ItemContent>
                </Item>
              </li>
            ))}
          </ol>
        </section>
      )}

      {at >= 3 && (
        <section aria-label="Full trace" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-medium leading-4 text-muted-foreground">Full trace · {trace.length} events</h4>
            <Select value={agent} onValueChange={(v) => onAgent(v as "all" | AgentId)}>
              <SelectTrigger size="sm" aria-label="Show events from" className="w-[10rem]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All agents</SelectItem>
                {(Object.keys(AGENTS) as AgentId[]).map((a) => <SelectItem key={a} value={a}>{AGENTS[a]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Table className="text-xs leading-4">
            <TableCaption className="sr-only">Every event in {INCIDENT.id}, oldest first</TableCaption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="h-8 w-14 text-muted-foreground">Time</TableHead>
                <TableHead scope="col" className="h-8 w-28 text-muted-foreground">Agent</TableHead>
                <TableHead scope="col" className="h-8 text-muted-foreground">Event</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trace.map((e) => (
                <TableRow key={e.at + e.text}>
                  <TableCell className="align-top tabular-nums text-muted-foreground">{e.at}</TableCell>
                  <TableCell className="align-top">{AGENTS[e.agent].replace(" agent", "")}</TableCell>
                  <TableCell className="whitespace-normal align-top">{e.text}{fresh("trace", e.later) && <> <NewBadge /></>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  );
}
