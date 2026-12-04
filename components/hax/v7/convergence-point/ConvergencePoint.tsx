"use client";
import { forwardRef, useId, type ReactNode, type Ref } from "react";
import { Check, ChevronDown, CircleCheck, CircleX, LoaderCircle, Users } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { agent, AGENTS, AGREED, backersAfter, RULED_OUT, SPLIT, type AgentId, type Challenge, type Decision, type Evidence, type Outcome, type SideId } from "@/components/hax/v7/convergence-point/model";

// Convergence Point (shadcn/ui): several agents tested competing theories against each other, as
// Claude Code agent teams do ("try to disprove each other's theories, like a scientific debate").
// The result keeps three things apart: what they agreed on, what they ruled out, and what is still
// split, with each side's backers, evidence and risk and the lead's recommendation. The person
// adopts a side, sends another round, or leaves it open (Codex and ChatGPT likewise leave the pick
// between differing answers to the person). Each teammate opens to its theory and the challenges
// it made and met. The findings doc is the shared record. Research on the HAX Components board.

const nameOf = (id: AgentId | "lead") => (id === "lead" ? "lead" : agent(id).name);
const list = (ids: AgentId[]) => ids.map(nameOf).join(", ");

function Cite({ e }: { e: Evidence }) {
  return (
    <span className="text-xs leading-4 text-muted-foreground">
      <code className="rounded bg-muted px-1 py-px font-mono text-[11px] text-foreground">{e.label}</code> {e.text}
    </span>
  );
}

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  const I = outcome === "Held up" ? CircleCheck : outcome === "Withdrawn" ? CircleX : LoaderCircle;
  return (
    <Badge variant={outcome === "Held up" ? "success" : "secondary"} className={cn("self-start", outcome !== "Held up" && "text-muted-foreground")}>
      <I aria-hidden className={cn(outcome === "Investigating" && "motion-safe:animate-spin")} />{outcome}
    </Badge>
  );
}

// the debate's messages, oldest first
export function ChallengeLog({ challenges }: { challenges: Challenge[] }) {
  return (
    <ol aria-label="Challenges between teammates" className="flex flex-col gap-2">
      {challenges.map((c) => (
        <Item key={c.id} asChild variant="outline" size="sm" className="flex-col items-stretch gap-1 px-3"><li>
          <p className="text-xs leading-4 text-muted-foreground"><span className="tabular-nums">{c.at}</span> · {c.round === 2 ? "Round 2 · " : ""}<span className="font-medium text-foreground">{nameOf(c.from)}</span> challenged <span className="font-medium text-foreground">{nameOf(c.to)}</span></p>
          <p>{c.text}</p>
          <p className="text-muted-foreground"><span className="font-medium text-foreground">{nameOf(c.to)}:</span> {c.reply}</p>
          <OutcomeBadge outcome={c.result} />
        </li></Item>
      ))}
    </ol>
  );
}

// one row per teammate; each opens to its theory, evidence and the challenges it made or met
export function Teammates({ outcomes, challenges, openId, onOpenChange }: {
  outcomes: Record<AgentId, Outcome>; challenges: Challenge[];
  openId: AgentId | null; onOpenChange: (id: AgentId | null) => void;
}) {
  const id = useId();
  return (
    <Card asChild size="sm" className="gap-0 divide-y py-0"><ul aria-label="Teammates">
      {AGENTS.map((a) => {
        const open = openId === a.id;
        const mine = challenges.filter((c) => c.from === a.id || c.to === a.id);
        return (
          <li key={a.id}>
            <Item asChild size="sm" className="w-full flex-nowrap gap-2 rounded-none px-3 text-left hover:bg-muted/50"><button type="button" aria-expanded={open} aria-controls={`${id}-${a.id}`} onClick={() => onOpenChange(open ? null : a.id)}>
              <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", !open && "-rotate-90")} />
              <span className="shrink-0 font-medium">{a.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.theory}</span>
              <OutcomeBadge outcome={outcomes[a.id]} />
            </button></Item>
            {open && (
              <div id={`${id}-${a.id}`} className="flex flex-col gap-2 px-3 pb-3 pl-9 text-sm leading-5">
                <p>{a.theory}</p>
                <ul className="flex flex-col gap-1">{a.evidence.map((e) => <li key={e.label}><Cite e={e} /></li>)}</ul>
                {mine.length > 0 ? (
                  <ul className="flex flex-col gap-1 border-l pl-3 text-xs leading-4 text-muted-foreground">
                    {mine.map((c) => <li key={c.id}>{c.from === a.id ? `Challenged ${nameOf(c.to)}: ${c.result === "Withdrawn" ? "they withdrew" : "it held up"}` : `Challenged by ${nameOf(c.from)}: ${c.result === "Withdrawn" ? "withdrew" : "held up"}`}</li>)}
                  </ul>
                ) : <p className="text-xs leading-4 text-muted-foreground">No challenges yet.</p>}
              </div>
            )}
          </li>
        );
      })}
    </ul></Card>
  );
}

const Heading = forwardRef<HTMLHeadingElement, { children: ReactNode }>(function Heading({ children }, ref) {
  return <h4 ref={ref} tabIndex={-1} className="text-xs font-medium leading-4 text-muted-foreground outline-none">{children}</h4>;
});

// where the agents landed, and the person's decision on what is still split
export const Convergence = forwardRef<HTMLHeadingElement, {
  round2: boolean; roundRunning: boolean; decision: Decision;
  onAdopt: (side: SideId) => void; onRound: () => void; onLeaveOpen: () => void; onReopen: () => void;
  reopenRef?: Ref<HTMLButtonElement>;
}>(function Convergence({ round2, roundRunning, decision, onAdopt, onRound, onLeaveOpen, onReopen, reopenRef }, splitRef) {
  const all = AGENTS.length;
  const rec = SPLIT.sides.find((s) => s.id === SPLIT.recommend)!;
  const adopted = decision?.kind === "adopted" ? SPLIT.sides.find((s) => s.id === decision.side)! : null;
  const where = adopted ? "Decided" : decision ? "Left open" : round2 ? "Agreed after another round" : "Still split";

  return (
    <div data-pattern="convergence-point" className="flex flex-col gap-4">
      <section aria-label="Agreed" className="flex flex-col gap-2">
        <Heading>Agreed · {AGREED.length}</Heading>
        <ul className="flex flex-col gap-2">
          {AGREED.map((a) => (
            <li key={a.id} className="flex items-start gap-2 text-sm leading-5">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              <span className="flex min-w-0 flex-col gap-0.5"><span>{a.text} <span className="text-muted-foreground">{a.backers.length} of {all} agree</span></span><Cite e={a.evidence} /></span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Ruled out" className="flex flex-col gap-2">
        <Heading>Ruled out · 1</Heading>
        <p className="flex items-start gap-2 text-sm leading-5">
          <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span className="flex min-w-0 flex-col gap-0.5"><span>{RULED_OUT.text} <span className="text-muted-foreground">disproved by {nameOf(RULED_OUT.by)}, withdrawn by {nameOf(RULED_OUT.withdrawnBy)}</span></span><Cite e={RULED_OUT.evidence} /></span>
        </p>
      </section>

      <Card asChild size="sm" className="gap-3 px-3"><section aria-label={`${where}: ${SPLIT.question}`}>
        <div className="flex flex-col gap-0.5">
          <h4 ref={splitRef} tabIndex={-1} className="text-sm font-medium leading-5 outline-none"><span className="text-muted-foreground">{where} ·</span> {SPLIT.question}</h4>
          {!decision && <p className="text-sm leading-5">{round2 ? `All ${all} now back reusing the key first. It's your call to go ahead.` : `${SPLIT.sides.length} answers. The agents couldn't settle this, so it's your call.`}</p>}
        </div>

        {decision ? (
          <Item variant="muted" size="sm" className="px-3">
            <ItemContent>{adopted
              ? <p className="text-sm leading-5"><span className="font-medium">Adopted by you, {decision.at}:</span> {adopted.title}. The lead gave the fix to {nameOf(adopted.owner)}.</p>
              : <p className="text-sm leading-5"><span className="font-medium">Left open by you, {decision.at}.</span> Both answers are in the findings doc; nothing ships until someone decides.</p>}</ItemContent>
            <ItemActions><Button ref={reopenRef} type="button" size="sm" variant="ghost" onClick={onReopen}>Reopen</Button></ItemActions>
          </Item>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {SPLIT.sides.map((s) => {
                const backers = backersAfter(round2, s);
                const recommended = s.id === SPLIT.recommend;
                return (
                  <Card key={s.id} asChild size="sm" className={cn("gap-2 px-3", recommended && "border-foreground/40")}><section aria-label={s.title}>
                    {recommended && <Badge variant="secondary" className="self-start">Lead recommends</Badge>}
                    <p className="text-sm font-medium leading-5">{s.title}</p>
                    <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5 shrink-0" />{backers.length ? `Backed by ${list(backers)}` : "No one backs this now"}</p>
                    <p className="text-sm leading-5">{s.why}</p>
                    <p className="text-sm leading-5 text-muted-foreground"><span className="font-medium text-foreground">Risk:</span> {s.risk}</p>
                    <Cite e={s.evidence} />
                    <Button type="button" size="sm" variant={recommended ? "default" : "outline"} onClick={() => onAdopt(s.id)} disabled={roundRunning} className="mt-auto self-start" aria-label={`Adopt: ${s.title}`}>Adopt</Button>
                  </section></Card>
                );
              })}
            </div>
            <p className="text-sm leading-5 text-muted-foreground"><span className="font-medium text-foreground">Lead:</span> I recommend &ldquo;{rec.title.toLowerCase()}&rdquo; first, because {SPLIT.because}</p>
            <div className="flex flex-wrap gap-2 border-t pt-3">
              {!round2 && (
                <Button type="button" size="sm" variant="outline" onClick={onRound} disabled={roundRunning} className="gap-1.5">
                  {roundRunning && <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" />}{roundRunning ? "Running another round…" : "Send them another round"}
                </Button>
              )}
              <Button type="button" size="sm" variant="ghost" onClick={onLeaveOpen} disabled={roundRunning}>Leave it open</Button>
            </div>
          </>
        )}
      </section></Card>
    </div>
  );
});

// the shared record: the findings doc the lead keeps, as Claude Code's example asks ("Update the
// findings doc with whatever consensus emerges")
export function FindingsDoc({ round2, decision, challenges }: { round2: boolean; decision: Decision; challenges: Challenge[] }) {
  const adopted = decision?.kind === "adopted" ? SPLIT.sides.find((s) => s.id === decision.side)! : null;
  const updated = decision?.at ?? (round2 ? "14:11" : "14:08");
  return (
    <Card asChild className="gap-4 px-5 py-5"><article data-pattern="convergence-point" aria-labelledby="cp-doc">
      <header className="flex flex-col gap-0.5 border-b pb-3">
        <h3 id="cp-doc" className="text-base font-semibold leading-6">Findings: double charges on 30 Nov</h3>
        <p className="text-xs leading-4 text-muted-foreground">findings.md · kept by the lead · updated {updated} · {AGENTS.length} teammates, {challenges.length} challenges</p>
      </header>

      <section aria-label="Consensus" className="flex flex-col gap-1.5 text-sm leading-5">
        <h4 className="font-medium">Consensus</h4>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {AGREED.map((a) => <li key={a.id}>{a.text} <span className="text-muted-foreground">({a.backers.length} of {AGENTS.length}; {a.evidence.label})</span></li>)}
        </ul>
      </section>

      <section aria-label="Ruled out" className="flex flex-col gap-1.5 text-sm leading-5">
        <h4 className="font-medium">Ruled out</h4>
        <p>{RULED_OUT.text}: {RULED_OUT.evidence.label} {RULED_OUT.evidence.text}. <span className="text-muted-foreground">Disproved by {nameOf(RULED_OUT.by)}, withdrawn by {nameOf(RULED_OUT.withdrawnBy)} at 14:04.</span></p>
      </section>

      <section aria-label={SPLIT.question} className="flex flex-col gap-1.5 text-sm leading-5">
        <h4 className="font-medium">{SPLIT.question}</h4>
        {adopted ? (
          <p><span className="font-medium">Decided:</span> {adopted.title}. <span className="text-muted-foreground">Adopted by you at {decision!.at}; fix given to {nameOf(adopted.owner)}.</span></p>
        ) : (
          <>
            <p><span className="font-medium">{decision?.kind === "open" ? `Open, left open by you at ${decision.at}.` : round2 ? "Agreed by all after round 2, waiting for you." : "Open, still split, waiting for you."}</span></p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {SPLIT.sides.map((s) => { const b = backersAfter(round2, s); return <li key={s.id}>{s.title} <span className="text-muted-foreground">({b.length ? list(b) : "no backers after round 2"}). Risk: {s.risk}</span></li>; })}
            </ul>
          </>
        )}
      </section>
    </article></Card>
  );
}
