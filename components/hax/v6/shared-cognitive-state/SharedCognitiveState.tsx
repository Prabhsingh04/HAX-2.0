"use client";
import { useId } from "react";
import { Bot, Split } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { AGENTS, CHOICES, CONFLICT, EFFORT, ENTRIES, KIND, LEADS, YOU, type Choice, type Entry, type Kind, type Team } from "./model";

// Shared Cognitive State (shadcn/ui): what a cross-team effort currently holds true, in one place
// that people and agents work from. ChatGPT shared projects share instructions, files and memory
// that anyone with edit access changes; Claude Code agent teams each keep their own context and
// read the project files on their own; Codex builds its instructions from AGENTS.md on every run.
// That's what to follow, not what the effort believes now, and none says who owns a belief, who
// agreed, which agents rely on it or which version each agent works from. Here each goal, decision,
// assumption and question has an owner, the teams that agreed and the agents that use it; an agent
// raises a conflict between two items; a change lands only when the teams that own them agree; and
// every agent shows the version it works from until it catches up. Research and spec on the HAX
// Components board (4 Dec).

export type Phase = "conflict" | "waiting" | "catching" | "synced";

export const version = (phase: Phase) => (phase === "catching" || phase === "synced" ? EFFORT.version + 1 : EFFORT.version);

/** The entries as they stand in this phase: the chosen change lands once both teams agree. */
export function entriesFor(phase: Phase, choice: Choice | null): Entry[] {
  const c = CHOICES.find((x) => x.id === choice);
  if (!c || (phase !== "catching" && phase !== "synced")) return ENTRIES;
  return ENTRIES.map((e) => (e.id === c.changes ? { ...e, text: c.text, agreed: ["Payments", "Platform"], since: EFFORT.version + 1 } : e));
}

const teams = (t: Team[]) => t.join(", ");

function EntryRow({ e, phase }: { e: Entry; phase: Phase }) {
  const inConflict = (phase === "conflict" || phase === "waiting") && (CONFLICT.between as readonly string[]).includes(e.id);
  const changed = e.since > EFFORT.version;
  const meta = e.kind === "question"
    ? "No owner yet"
    : e.kind === "assumption" && !e.agreed.length
      ? `Owner: ${e.owner} · unconfirmed`
      : `Owner: ${e.owner} · agreed by ${teams(e.agreed)}`;
  return (
    <li data-entry={e.id} className={cn("flex flex-col gap-1 py-3 first:pt-0 last:pb-0")}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <p className="min-w-0 text-sm leading-5">{e.text}</p>
        {inConflict && <Badge variant="warning"><Split aria-hidden />In conflict</Badge>}
        {changed && <Badge variant="success">Changed in v{e.since}</Badge>}
        {e.kind === "assumption" && !e.agreed.length && <Badge variant="secondary">Unconfirmed</Badge>}
      </div>
      <p className="text-xs leading-4 text-muted-foreground">{meta}</p>
      {e.usedBy.length > 0 && <p className="text-xs leading-4 text-muted-foreground">Used by: {e.usedBy.join(", ")}</p>}
    </li>
  );
}

export type BoardProps = { phase: Phase; choice: Choice | null; conflict?: React.ReactNode };

/** The effort's shared state: each item with its owner, who agreed, and the agents that use it. */
export function SharedBoard({ phase, choice, conflict }: BoardProps) {
  const uid = useId();
  const entries = entriesFor(phase, choice);
  return (
    <Card data-pattern="shared-cognitive-state" aria-labelledby={`${uid}-t`} className="gap-4">
      <CardHeader>
        <CardTitle id={`${uid}-t`}>{EFFORT.name}</CardTitle>
        <CardDescription>What Payments, Platform and Support hold true now · version {version(phase)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {conflict}
        {(Object.keys(KIND) as Kind[]).map((k) => {
          const rows = entries.filter((e) => e.kind === k);
          return (
            <section key={k} aria-labelledby={`${uid}-${k}`} className="flex flex-col gap-3">
              <h3 id={`${uid}-${k}`} className="border-b pb-2 text-xs font-medium leading-4 text-muted-foreground">{KIND[k].group}</h3>
              <ul className="flex flex-col divide-y">{rows.map((e) => <EntryRow key={e.id} e={e} phase={phase} />)}</ul>
            </section>
          );
        })}
      </CardContent>
    </Card>
  );
}

export type ConflictProps = { phase: Phase; choice: Choice | null; onChoose: (c: Choice) => void; onWithdraw: () => void };

/** An agent raises a clash between two items; the change needs both owning teams. */
export function ConflictCard({ phase, choice, onChoose, onWithdraw }: ConflictProps) {
  const uid = useId();
  const [a, b] = CONFLICT.between.map((id) => ENTRIES.find((e) => e.id === id)!);
  const c = CHOICES.find((x) => x.id === choice);
  const open = phase === "conflict" || phase === "waiting";
  return (
    <Card size="sm" data-pattern="shared-cognitive-state" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", phase === "conflict" && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex items-center gap-1.5 text-xs font-medium leading-4"><Bot aria-hidden className="size-3.5" />{CONFLICT.by} · {open ? "two decisions conflict" : "conflict settled"}</p>
        {phase === "conflict" ? <Badge variant="warning">Needs both teams</Badge> : phase === "waiting" ? <Badge variant="secondary">Waiting for {c?.needs.find((t) => t !== YOU.team)}</Badge> : <Badge variant="success">Agreed · v{EFFORT.version + 1}</Badge>}
      </div>
      {phase === "conflict" && (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            {[a, b].map((e) => (
              <div key={e.id} className="flex flex-col gap-0.5 rounded-md bg-muted px-2.5 py-2">
                <p className="text-xs font-medium leading-4 text-muted-foreground">{e.owner} · agreed by {teams(e.agreed)}</p>
                <p className="text-sm leading-5">{e.text}</p>
              </div>
            ))}
          </div>
          <p className="text-sm leading-5">{CONFLICT.text}</p>
          <div className="flex flex-wrap gap-2">
            {CHOICES.map((o, i) => <Button key={o.id} type="button" size="sm" variant={i === 0 ? "default" : "outline"} data-choose={o.id} onClick={() => onChoose(o.id)}>{o.label}</Button>)}
          </div>
          <p className="text-xs leading-4 text-muted-foreground">You propose for {YOU.team}; {LEADS.Platform} agrees or not for Platform. Until then, both stay as they are.</p>
        </>
      )}
      {phase !== "conflict" && c && (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p data-proposal tabIndex={-1} className="text-sm leading-5 outline-none">
              {phase === "waiting" ? <>You proposed: {c.text}</> : <>Now in version {EFFORT.version + 1}: {c.text}</>}
            </p>
            <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
              {phase === "waiting" && <Spinner aria-hidden role="presentation" className="size-3" />}
              {phase === "waiting" ? `${YOU.team} agreed (you) · waiting for ${LEADS.Platform}, Platform` : `Agreed by ${YOU.team} (you) and Platform (${LEADS.Platform})`}
            </p>
          </ItemContent>
          {phase === "waiting" && <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onWithdraw}>Withdraw</Button></ItemActions>}
        </Item>
      )}
    </Card>
  );
}

/** Which version each agent works from, and what that means for its work. */
export function AgentVersions({ phase, choice }: { phase: Phase; choice: Choice | null }) {
  const uid = useId();
  const v = version(phase);
  const day = choice === "exception" ? "Friday, under the exception" : "Wednesday";
  const note: Record<string, { v: number; text: string }> = phase === "conflict" || phase === "waiting"
    ? {
        "Release agent": { v: 7, text: "Paused on the release date until it's settled." },
        "Migration agent": { v: 7, text: "Working to the freeze as it stands." },
        "Support agent": { v: 7, text: "Its replies still say Friday." },
        "Docs agent": { v: 7, text: "Working." },
      }
    : phase === "catching"
      ? {
          "Release agent": { v: 8, text: `Picked up v8: release scheduled for ${day}.` },
          "Migration agent": { v: 8, text: "Picked up v8." },
          "Support agent": { v: 7, text: choice === "exception" ? "Picks up v8 at its next step." : "Picks up v8 at its next step. Until then its replies say Friday." },
          "Docs agent": { v: 7, text: "Picks up v8 at its next step." },
        }
      : {
          "Release agent": { v: 8, text: `Release scheduled for ${day}.` },
          "Migration agent": { v: 8, text: "Working from v8." },
          "Support agent": { v: 8, text: `Picked up v8: replies now say ${choice === "exception" ? "Friday, as planned" : "Wednesday"}.` },
          "Docs agent": { v: 8, text: "Picked up v8." },
        };
  const behind = AGENTS.filter((a) => note[a.name].v < v).length;
  return (
    <section data-pattern="shared-cognitive-state" aria-labelledby={`${uid}-h`} className="flex flex-col gap-2">
      <h3 id={`${uid}-h`} className="text-xs font-medium leading-4 text-muted-foreground">What each agent works from · {behind ? `${behind} behind v${v}` : `all on v${v}`}</h3>
      <ul className="flex flex-col gap-2">
        {AGENTS.map((a) => {
          const n = note[a.name];
          return (
            <li key={a.name} data-agent={a.name} className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm font-medium leading-5">{a.name} <span className="font-normal text-muted-foreground">· {a.team}</span></p>
                <p className="text-xs leading-4 text-muted-foreground">{n.text}</p>
              </div>
              <Badge variant={n.v < v ? "warning" : "secondary"}>v{n.v}</Badge>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
