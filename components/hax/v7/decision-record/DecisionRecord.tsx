"use client";
import { useId, useState, type ReactNode, type Ref } from "react";
import { ChevronDown, CircleCheck, CircleX, Clock, Hand, Lock, PencilLine, Settings, ShieldCheck, type LucideIcon } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Decider, Decision } from "@/components/hax/v7/decision-record/model";

// Decision Record (shadcn/ui): a decision kept with the action it allowed or stopped. Agent tools
// ask before an action (Claude Code's permission dialog, ChatGPT agent's confirmation, Codex's
// approval, or Codex's reviewer agent that "returns a rationale"), but the why ends up scattered: a
// rule in a settings file, a line in a transcript, a denial in a picker. Here one record holds it:
// what was proposed and why it needed a decision, who decided (a person, a standing rule or a
// reviewer agent) and their reason, the agent's reason, what else it considered and what it rests
// on. Once made, the record is sealed; a correction is added under it with who and when, never
// edited in. Research and spec on the HAX Components board (3 Dec).

const DECIDER_ICON: Record<Decider, LucideIcon> = { person: Hand, rule: Settings, reviewer: ShieldCheck };

export function VerdictBadge({ d }: { d: Decision }) {
  if (d.verdict === "waiting") return <Badge variant="warning"><Clock aria-hidden />Waiting for {d.decidedBy.split(" ")[0]}</Badge>;
  if (d.verdict === "approved") return <Badge variant="success"><CircleCheck aria-hidden />Approved</Badge>;
  return <Badge variant="destructive"><CircleX aria-hidden />Declined</Badge>;
}

const label = "text-xs font-medium leading-4 text-muted-foreground";

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <p className={label}>{title}</p>
      <div className="text-sm leading-5">{children}</div>
    </div>
  );
}

// what the agent says about the action: shared by the request and the sealed record
function AgentSide({ d }: { d: Decision }) {
  return (
    <>
      <Field title={`${d.proposedBy}'s reason`}>{d.agentReason}</Field>
      <Field title="Also considered">
        <ul className="flex flex-col gap-1">
          {d.considered.map((c) => <li key={c.option}><span className="font-medium">{c.option}.</span> <span className="text-muted-foreground">{c.why}</span></li>)}
        </ul>
      </Field>
      <Field title="Rests on">
        <ul className="flex flex-col gap-1">
          {d.restsOn.map((r) => <li key={r.label}><span className="font-medium">{r.label}:</span> <span className="text-muted-foreground">{r.detail}</span></li>)}
        </ul>
      </Field>
    </>
  );
}

export type RequestProps = {
  d: Decision;
  onApprove: (note: string) => void;
  onDecline: (reason: string) => void;
  headingRef?: Ref<HTMLDivElement>;
};

// the decision as it is asked: the action, why it needs a person, the agent's case, and a reason box
export function DecisionRequest({ d, onApprove, onDecline, headingRef }: RequestProps) {
  const id = useId();
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const decline = () => { if (!note.trim()) { setTried(true); document.getElementById(`${id}-n`)?.focus(); return; } onDecline(note.trim()); };
  return (
    <Card asChild><section data-pattern="decision-record" aria-labelledby={`${id}-t`}>
      <CardHeader>
        <div className="mb-1 flex flex-wrap items-center gap-2"><VerdictBadge d={d} /><span className="text-xs leading-4 text-muted-foreground">{d.id}</span></div>
        <CardTitle id={`${id}-t`} ref={headingRef} tabIndex={-1} className="outline-none">{d.action}</CardTitle>
        <CardDescription>{d.subject} · {d.gate}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <AgentSide d={d} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-n`} className={label}>Your reason <span className="font-normal">(kept with the decision; needed to decline)</span></label>
          <Textarea id={`${id}-n`} value={note} onChange={(e) => { setNote(e.target.value); setTried(false); }} rows={2} aria-invalid={tried || undefined} aria-describedby={tried ? `${id}-e` : undefined} className="min-h-0 text-sm" placeholder="Optional to approve" />
          {tried && <p id={`${id}-e`} className="text-xs leading-4 text-destructive">Say why you&apos;re declining. The agent passes it on, and the record keeps it.</p>}
        </div>
      </CardContent>
      <CardFooter className="flex-wrap justify-between">
        <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Sealed once you decide</p>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" data-action="decline" onClick={decline}>Decline</Button>
          <Button type="button" size="sm" data-action="approve" onClick={() => onApprove(note.trim())}>Approve refund</Button>
        </div>
      </CardFooter>
    </section></Card>
  );
}

export type RecordProps = {
  d: Decision;
  /** Add a correction under the sealed record. */
  onCorrect?: (text: string) => void;
  correctionRef?: Ref<HTMLLIElement>;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
};

// the sealed record: read-only, with corrections added under it
export function SealedRecord({ d, onCorrect, correctionRef, headingRef, className }: RecordProps) {
  const id = useId();
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const I = DECIDER_ICON[d.decider];
  const by = d.decider === "rule" ? `the rule “${d.decidedBy}”` : d.decidedBy;
  const reason = d.deciderReason ?? (d.decider === "rule" ? "The rule allows it; no reason beyond the rule." : "Approved without a note.");
  return (
    <section data-pattern="decision-record" aria-labelledby={`${id}-t`} className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h4 id={`${id}-t`} ref={headingRef} tabIndex={-1} className="text-sm font-semibold leading-5 outline-none">{d.action}</h4>
          <p className="text-xs leading-4 text-muted-foreground">{d.subject} · {d.id}</p>
        </div>
        <span className="flex items-center gap-2"><Lock aria-label="Sealed" className="size-3.5 text-muted-foreground" /><VerdictBadge d={d} /></span>
      </div>

      <Item variant="muted" size="sm" className="flex-nowrap items-start gap-2.5 px-3">
        <ItemMedia className="mt-0.5"><I aria-hidden className="text-muted-foreground" /></ItemMedia>
        <ItemContent className="gap-0.5">
          <ItemTitle className="w-auto">{d.verdict === "declined" ? "Declined" : "Approved"} by {by} at {d.decidedAt}</ItemTitle>
          {d.deciderNote && <ItemDescription className="text-xs leading-4">{d.deciderNote}</ItemDescription>}
          <p className="text-sm leading-5">{d.deciderReason ? <>&ldquo;{reason}&rdquo;</> : <span className="text-muted-foreground">{reason}</span>}</p>
        </ItemContent>
      </Item>

      <Field title="Why it needed a decision">{d.gate}. Proposed by the {d.proposedBy.toLowerCase()} at {d.proposedAt}.</Field>
      <AgentSide d={d} />
      {d.result && <Field title="What happened">{d.result}</Field>}

      <div className="flex flex-col gap-2 border-t pt-3">
        <p className={label}>Corrections</p>
        {d.corrections.length ? (
          <ol className="flex flex-col gap-2">
            {d.corrections.map((c, i) => (
              <li key={i} ref={i === d.corrections.length - 1 ? correctionRef : undefined} tabIndex={-1} className="flex items-start gap-2 text-sm leading-5 outline-none">
                <PencilLine aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-col"><span className="text-xs leading-4 text-muted-foreground">{c.by} · {c.at}</span>{c.text}</span>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm leading-5 text-muted-foreground">None. The record above can&apos;t be edited; a correction is added here.</p>}
        {onCorrect && (writing ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-c`} className="sr-only">Correction</label>
            <Textarea id={`${id}-c`} autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setText(""); setWriting(false); } }} rows={2} className="min-h-0 text-sm" placeholder="What the record should also say" />
            <div className="flex gap-2">
              <Button type="button" size="sm" data-action="add-correction" disabled={!text.trim()} onClick={() => { onCorrect(text.trim()); setText(""); setWriting(false); }}>Add correction</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => { setText(""); setWriting(false); }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="sm" variant="outline" data-action="correct" onClick={() => setWriting(true)} className="self-start"><PencilLine aria-hidden />Add a correction</Button>
        ))}
      </div>
    </section>
  );
}

// in the chat, once decided: one line under the agent's reply that opens to the sealed record
export function RecordLine({ d, open, onOpenChange, buttonRef, children }: { d: Decision; open: boolean; onOpenChange: (o: boolean) => void; buttonRef?: Ref<HTMLButtonElement>; children?: ReactNode }) {
  const id = useId();
  const who = d.decider === "person" ? "you" : d.decidedBy;
  const n = d.corrections.length;
  return (
    <div className="flex flex-col gap-2">
      <Button ref={buttonRef} type="button" variant="ghost" size="sm" aria-expanded={open} aria-controls={id} data-action="record" onClick={() => onOpenChange(!open)}
        className="-mx-2 h-auto min-h-7 max-w-full justify-start whitespace-normal py-1 text-left font-normal text-muted-foreground">
        <Lock aria-hidden />
        <span className="min-w-0"><span className="text-foreground">Decision recorded</span> · {d.verdict === "approved" ? "Approved" : "Declined"} by {who} at {d.decidedAt}{n ? ` · ${n} ${n === 1 ? "correction" : "corrections"}` : ""}</span>
        <ChevronDown aria-hidden className={cn("motion-safe:transition-transform", open && "rotate-180")} />
      </Button>
      {/* the wrapper carries `hidden` and no display class, so nothing overrides it */}
      <div id={id} hidden={!open}>{open && <Card size="sm" className="px-3">{children}</Card>}</div>
    </div>
  );
}
