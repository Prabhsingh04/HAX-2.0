"use client";
import { useEffect, useId, useRef } from "react";
import { CircleHelp, Clock, SendHorizontal } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { DRAFT, GUESS_AT, OPTIONS, QUESTION, RECOMMENDED, type OptionId } from "./model";

// Follow Up (shadcn/ui): when one fact the agent can't infer changes the outcome, it asks for that
// fact, once. Claude Code asks with up to four multiple-choice questions and an "Other" answer and
// waits; ChatGPT deep research asks before it starts; Codex asks mostly in Plan mode and otherwise
// tends to guess. Agents stop and ask, or guess without saying so, and their options don't say what
// each leads to. Here the agent does what doesn't depend on the answer first, asks one question,
// shows what each answer leads to with its recommendation and why, takes a free answer, goes ahead
// on its guess only where that can still be changed, and offers to remember the answer.
// Research and spec on the HAX Components board (4 Dec).

export type Phase = "asking" | "answered" | "guessed";

export const recipient = (choice: OptionId, other: string) => (choice === "other" ? other.trim() : OPTIONS.find((o) => o.id === choice)!.label);

/** What the agent already did: the draft, ready except for who it goes to. */
export function DraftCard({ to }: { to: string | null }) {
  const id = useId();
  return (
    <Card size="sm" data-pattern="follow-up" aria-labelledby={`${id}-t`} className="gap-2 px-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${id}-t`} className="text-sm font-medium leading-5">{DRAFT.title}</p>
        <Badge variant={to ? "secondary" : "outline"}>{to ? `To: ${to}` : "To: not set"}</Badge>
      </div>
      <ul className="flex list-disc flex-col gap-0.5 pl-4 text-sm leading-5 text-muted-foreground">
        {DRAFT.lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
    </Card>
  );
}

export type FollowUpProps = {
  phase: Phase;
  choice: OptionId;
  other: string;
  remember: boolean;
  onChoice: (c: OptionId) => void;
  onOther: (v: string) => void;
  onAnswer: () => void;
  onGuess: () => void;
  onChange: () => void;
  onRemember: (on: boolean) => void;
};

export function FollowUpQuestion({ phase, choice, other, remember, onChoice, onOther, onAnswer, onGuess, onChange, onRemember }: FollowUpProps) {
  const uid = useId();
  const otherRef = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const prev = useRef(phase);
  useEffect(() => {
    const was = prev.current;
    prev.current = phase;
    if (was === phase) return;
    if (phase === "asking") (group.current?.querySelector('[data-state="checked"]') as HTMLElement | null)?.focus();
    else result.current?.focus();
  }, [phase]);
  const to = recipient(choice, other);
  const recommended = OPTIONS.find((o) => o.id === RECOMMENDED)!;

  return (
    <Card size="sm" data-pattern="follow-up" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", phase === "asking" && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex items-center gap-1.5 text-sm font-medium leading-5"><CircleHelp aria-hidden className="size-4 text-muted-foreground" />{QUESTION.text}</p>
        {phase === "asking" ? <Badge variant="warning">Waiting for you</Badge> : phase === "guessed" ? <Badge variant="secondary"><Clock aria-hidden />Sends at {GUESS_AT}</Badge> : <Badge variant="success">Sent</Badge>}
      </div>

      {phase === "asking" ? (
        <>
          <p className="text-sm leading-5 text-muted-foreground">{QUESTION.why}</p>
          <RadioGroup ref={group} value={choice} onValueChange={(v) => { onChoice(v as OptionId); if (v === "other") setTimeout(() => otherRef.current?.focus(), 0); }} aria-labelledby={`${uid}-h`} className="gap-2">
            {OPTIONS.map((o) => (
              <label key={o.id} htmlFor={`${uid}-${o.id}`} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5", choice === o.id && "border-foreground/40 bg-muted/50")}>
                <RadioGroupItem id={`${uid}-${o.id}`} value={o.id} className="mt-0.5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium leading-5">{o.label}{o.id === RECOMMENDED && <Badge variant="secondary">Recommended</Badge>}</span>
                  <span className="text-xs leading-4 text-muted-foreground">{o.who}{o.why ? ` · ${o.why}` : ""}</span>
                </span>
              </label>
            ))}
            <div className={cn("flex items-start gap-3 rounded-lg border px-3 py-2.5", choice === "other" && "border-foreground/40 bg-muted/50")}>
              <RadioGroupItem id={`${uid}-other`} value="other" className="mt-2.5" aria-label="Someone else" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <label htmlFor={`${uid}-other-in`} className="text-sm font-medium leading-5">Someone else</label>
                <Input ref={otherRef} id={`${uid}-other-in`} value={other} placeholder="A team, a list or names" onFocus={() => onChoice("other")} onChange={(e) => onOther(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && other.trim()) onAnswer(); }} className="h-8" />
              </div>
            </div>
          </RadioGroup>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Button type="button" size="sm" data-action="send" disabled={!to} onClick={onAnswer}><SendHorizontal aria-hidden />{to ? `Send to ${to}` : "Send"}</Button>
            <Button type="button" size="sm" variant="outline" data-action="guess" onClick={onGuess}>Go with your guess</Button>
          </div>
          <p className="text-xs leading-4 text-muted-foreground">Nothing goes out until you answer. My guess is {recommended.label}; I&apos;d schedule it for {GUESS_AT} so you can still change it.</p>
        </>
      ) : (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent className="gap-2">
            <p ref={result} tabIndex={-1} data-result className="text-sm leading-5 outline-none">
              {phase === "answered"
                ? <>Sent to {to}{choice !== "other" ? ` (${OPTIONS.find((o) => o.id === choice)!.who.split(";")[0]})` : ""}.</>
                : <>Scheduled for {GUESS_AT} to {recommended.label}. That&apos;s my guess: {recommended.why?.toLowerCase()}</>}
            </p>
            {phase === "answered" && choice !== "other" && (
              <label className="flex items-start gap-2 text-sm leading-5">
                <Checkbox checked={remember} onCheckedChange={(v) => onRemember(v === true)} data-remember className="mt-0.5" />
                <span>Send weekly updates to {to} from now on, without asking</span>
              </label>
            )}
            {phase === "answered" && remember && <p className="text-xs leading-4 text-muted-foreground">Saved for weekly updates only. I&apos;ll ask again if you join another team.</p>}
          </ItemContent>
          {phase === "guessed" && <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onChange}>Change who gets it</Button></ItemActions>}
        </Item>
      )}
    </Card>
  );
}
