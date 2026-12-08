"use client";
import { useId, type ReactNode } from "react";
import { Bot, CalendarDays, Clock, MapPin } from "@/components/hax/v6/ds/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { AGENDA, ANSWER, CHOICES, PEOPLE, SESSION, SOFIA_NOTE, type Answer, type Choice } from "./model";

// Workshop Card (shadcn/ui): a session an agent schedules for a group, kept current as people
// answer. Claude's calendar connector finds free time; ChatGPT's reads events; Copilot in Outlook
// reschedules only one-to-ones, can't tell what a decline means, and doesn't tell attendees. Codex
// doesn't schedule. Agents find a slot and stop. Here each agenda item names the person it needs,
// a decline says whether the time is the problem, and the card says whether the session can still
// run. When someone it needs can't come, the agent brings the organiser times when everyone needed
// is free, or the option to run without that item, and tells everyone why it changed.
// Research and spec on the HAX Components board (4 Dec).

export type Phase = "waiting" | "risk" | "settled";

export function answers(phase: Phase, choice: Choice | null): Record<string, Answer> {
  const base: Record<string, Answer> = { priya: "going", omar: "going", sofia: "none", sean: "maybe", agent: "notes" };
  if (phase === "waiting") return base;
  if (phase === "risk" || choice === "without") return { ...base, sofia: "cant" };
  if (choice === "wed") return { ...base, sofia: "going", sean: "cant" };
  return { ...base, sofia: "going", sean: "going" };
}

export function readiness(phase: Phase, choice: Choice | null): { tone: "secondary" | "warning" | "success"; label: string; line: string } {
  if (phase === "waiting") return { tone: "secondary", label: "Waiting on a reply", line: "Sofia hasn't replied, and item 2 needs her." };
  if (phase === "risk") return { tone: "warning", label: "At risk", line: "Sofia can't make this time, and item 2 needs her." };
  if (choice === "without") return { tone: "success", label: "Ready", line: "Items 1 and 3 have who they need. Sofia reviews item 2 on her own." };
  return { tone: "success", label: "Ready", line: "Everyone each item needs is coming." };
}

const row = (icon: ReactNode, children: ReactNode) => (
  <p className="flex items-start gap-2.5 text-sm leading-5"><span aria-hidden className="mt-0.5 text-muted-foreground [&_svg]:size-4">{icon}</span><span>{children}</span></p>
);

export type SessionCardProps = { phase: Phase; choice: Choice | null; className?: string };

/** The session as everyone invited sees it: when, the agenda with who each item needs, and the answers. */
export function SessionCard({ phase, choice, className }: SessionCardProps) {
  const uid = useId();
  const a = answers(phase, choice);
  const r = readiness(phase, choice);
  const moved = phase === "settled" && choice !== "without" ? CHOICES.find((c) => c.id === choice)?.when : undefined;
  return (
    <Card data-pattern="workshop-card" aria-labelledby={`${uid}-t`} className={cn("gap-4", className)}>
      <CardHeader>
        <CardTitle id={`${uid}-t`}>{SESSION.title}</CardTitle>
        <CardDescription>{SESSION.type} · {SESSION.purpose}</CardDescription>
        <CardAction><Badge variant={r.tone} data-readiness>{r.label}</Badge></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          {row(<CalendarDays />, moved ? <>{moved} <span className="text-muted-foreground">· moved from <del>{SESSION.when}</del></span></> : SESSION.when)}
          {row(<Clock />, SESSION.duration)}
          {row(<MapPin />, SESSION.place)}
        </div>
        <p className="text-sm leading-5" data-line>{r.line}</p>

        <section aria-labelledby={`${uid}-ag`} className="flex flex-col gap-2">
          <h3 id={`${uid}-ag`} className="border-b pb-2 text-xs font-medium leading-4 text-muted-foreground">Agenda · who each item needs</h3>
          <ol className="flex flex-col gap-1.5">
            {AGENDA.map((it) => {
              const p = PEOPLE.find((x) => x.id === it.needs)!;
              const ans = a[it.needs];
              const async = phase === "settled" && choice === "without" && it.n === 2;
              return (
                <li key={it.n} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm leading-5">
                  <span><span className="tabular-nums text-muted-foreground">{it.n}.</span> {it.text} <span className="text-muted-foreground">· needs {p.id === "priya" ? "you" : p.name}</span></span>
                  {async ? <Badge variant="secondary">Reviewed on her own</Badge> : <Badge variant={ans === "going" ? "success" : ans === "cant" ? "warning" : "outline"}>{ans === "going" ? "Covered" : ans === "cant" ? "Not covered" : "Not yet"}</Badge>}
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby={`${uid}-pe`} className="flex flex-col gap-2">
          <h3 id={`${uid}-pe`} className="border-b pb-2 text-xs font-medium leading-4 text-muted-foreground">Invited · {PEOPLE.filter((p) => a[p.id] === "going").length} going</h3>
          <ul className="flex flex-col divide-y">
            {PEOPLE.map((p) => {
              const ans = a[p.id];
              const label = p.id === "sean" && ans === "cant" ? "Can't make the new time" : ANSWER[ans].label;
              return (
                <li key={p.id} data-person={p.id} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs font-medium">{p.agent ? <Bot aria-hidden className="size-4" /> : p.initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-sm font-medium leading-5">{p.name}</p>
                    <p className="text-xs leading-4 text-muted-foreground">{p.role}</p>
                    {p.id === "sofia" && ans === "cant" && <p className="text-xs leading-4">&ldquo;{SOFIA_NOTE}&rdquo;</p>}
                  </div>
                  <Badge variant={ANSWER[ans].tone} className="shrink-0">{label}</Badge>
                </li>
              );
            })}
          </ul>
        </section>
      </CardContent>
    </Card>
  );
}

export type ProposalProps = { phase: Phase; choice: Choice | null; onChoose: (c: Choice) => void; onUndo: () => void };

/** What the agent brings the organiser when someone the session needs can't come. */
export function Proposal({ phase, choice, onChoose, onUndo }: ProposalProps) {
  const uid = useId();
  if (phase === "waiting") return null;
  const c = CHOICES.find((x) => x.id === choice);
  return (
    <Card size="sm" data-pattern="workshop-card" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", phase === "risk" && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex items-center gap-1.5 text-xs font-medium leading-4"><Bot aria-hidden className="size-3.5" />{SESSION.agent} · for you, as the organiser</p>
        {phase === "risk" ? <Badge variant="warning">Needs you</Badge> : <Badge variant="success">Done</Badge>}
      </div>
      {phase === "risk" ? (
        <>
          <p className="text-sm leading-5">Sofia can&apos;t make {SESSION.when}, and item 2 needs her. She says: &ldquo;{SOFIA_NOTE}&rdquo;</p>
          <ul aria-label="Options" className="flex flex-col gap-2">
            {CHOICES.map((o, i) => (
              <li key={o.id}>
                <Item variant="outline" size="sm" className="px-3">
                  <ItemContent>
                    <ItemTitle>{o.label}</ItemTitle>
                    <ItemDescription>{o.text}</ItemDescription>
                  </ItemContent>
                  <ItemActions><Button type="button" size="sm" variant={i === 0 ? "default" : "outline"} data-choose={o.id} aria-label={`Choose: ${o.label}`} onClick={() => onChoose(o.id)}>{o.when ? "Move it" : "Keep it"}</Button></ItemActions>
                </Item>
              </li>
            ))}
          </ul>
          <p className="text-xs leading-4 text-muted-foreground">I&apos;ll tell everyone invited what changed and why, and ask again only the people it affects.</p>
        </>
      ) : c && (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p data-done tabIndex={-1} className="text-sm leading-5 outline-none">
              {c.when
                ? <>Moved to {c.when}. I told everyone why, and asked them again: {choice === "wed" ? "Omar and Sofia are going; Sean can't make it, and he's optional." : "everyone is going."}</>
                : <>Kept {SESSION.when}, without item 2. I sent Sofia the fix proposal and told everyone item 2 is handled on its own.</>}
            </p>
          </ItemContent>
          <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onUndo}>Undo</Button></ItemActions>
        </Item>
      )}
    </Card>
  );
}
