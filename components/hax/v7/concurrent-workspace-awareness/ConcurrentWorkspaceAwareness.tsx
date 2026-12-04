"use client";
import { useId } from "react";
import { Settings, UserRound } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/hax/v7/vendor/components/ui/select";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { cn } from "@/lib/utils";
import { CONTACTS, READING, S7_FEEDBACK, S8, STEPS, type Change, type Reading, type Step } from "@/components/hax/v7/concurrent-workspace-awareness/model";

// Concurrent Workspace Awareness (shadcn/ui): people edit a document while an agent is writing it.
// Claude Code won't write over a file that changed since it read it and reads it again, but can't tell
// a person's edit from a formatter's; Codex works in its own worktree and doesn't see the edits until
// merge; ChatGPT canvas rewrites the whole piece unless text is selected. None says how it read a
// change. Here the agent stops before writing again, lists every change since it last read, with who
// made it, and says how it treats each one: the person's call (kept, never reverted), feedback
// (applied elsewhere too) or unrelated (left alone). The person can change that reading, and the agent
// asks about a change it can't read. Research and spec on the HAX Components board (3 Dec).

const TONE: Record<Reading, "default" | "warning" | "secondary"> = { override: "default", feedback: "warning", unrelated: "secondary" };

export type ChangeProps = {
  c: Change;
  reading: Reading;
  onReading: (r: Reading) => void;
  answer: string | null;
  onAnswer: (id: string | null) => void;
  /** The agent has written on from these readings, so they can no longer change. */
  locked?: boolean;
};

function outcome(c: Change, r: Reading) {
  if (r === "unrelated") return "Left as it is.";
  if (r === "feedback") return c.elsewhere ? "Step 7 will wait 5 minutes too." : "Nothing else it applies to; kept as written.";
  return "Kept as written. I won't put it back.";
}

export function ChangeCard({ c, reading, onReading, answer, onAnswer, locked }: ChangeProps) {
  const id = useId();
  const I = c.kind === "tool" ? Settings : UserRound;
  const chosen = c.ask?.options.find((o) => o.id === answer);
  return (
    <Card asChild size="sm" className={cn("gap-2 px-3", c.ask && !chosen && "border-warning/50")}>
      <li data-change={c.id} aria-labelledby={`${id}-h`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id={`${id}-h`} className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><I aria-hidden className="size-3.5" /><span className="font-medium text-foreground">{c.who}</span> · {c.where}</p>
          {c.ask ? (chosen ? <Badge variant="secondary">You answered</Badge> : <Badge variant="warning">Asking you</Badge>) : <Badge variant={TONE[reading]}>{READING[reading].short}</Badge>}
        </div>
        <div className="flex flex-col gap-0.5 rounded-md bg-muted px-2.5 py-2 text-sm leading-5">
          <p><span className="sr-only">Was: </span><del className="text-muted-foreground">{c.before}</del></p>
          {c.after ? <p><span className="sr-only">Now: </span><ins className="no-underline">{c.after}</ins></p> : <p className="text-xs leading-4 text-muted-foreground">Removed</p>}
        </div>
        <p data-why tabIndex={-1} className="text-sm leading-5 outline-none">{c.why}</p>

        {c.ask ? (
          chosen ? (
            <Item variant="muted" size="xs" className="px-2.5 py-1.5">
              <ItemContent><p className="text-xs leading-4"><span className="font-medium">{chosen.label}.</span> {chosen.result}</p></ItemContent>
              {!locked && <ItemActions><Button type="button" size="xs" variant="ghost" onClick={() => onAnswer(null)}>Undo</Button></ItemActions>}
            </Item>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium leading-5">{c.ask.question}</p>
              <div className="flex flex-wrap gap-2">
                {c.ask.options.map((o, i) => <Button key={o.id} type="button" size="sm" variant={i === 0 ? "default" : "outline"} data-answer={o.id} onClick={() => onAnswer(o.id)}>{o.label}</Button>)}
              </div>
            </div>
          )
        ) : locked ? (
          <p className="border-t pt-2 text-xs leading-4 text-muted-foreground"><span className="font-medium text-foreground">{READING[reading].label}.</span> {outcome(c, reading)}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 border-t pt-2">
            <Select value={reading} onValueChange={(v) => onReading(v as Reading)}>
              <SelectTrigger size="sm" aria-label={`How the agent treats ${c.who}'s change to ${c.where}`} data-reading={c.id} className="w-[15.5rem] max-w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(READING) as Reading[]).filter((r) => c.kind === "person" || r === "unrelated" || r === reading).map((r) => <SelectItem key={r} value={r}>{READING[r].label}</SelectItem>)}
              </SelectContent>
            </Select>
            <span className="text-xs leading-4 text-muted-foreground">{outcome(c, reading)}</span>
          </div>
        )}
      </li>
    </Card>
  );
}

export type Phase = "drafting" | "paused" | "writing" | "done";

// the runbook as the agent now sees it, each changed line marked with who changed it
export function Runbook({ phase, feedback, answer }: { phase: Phase; feedback: boolean; answer: string | null }) {
  const edited = phase !== "drafting";
  const steps: (Step & { mark?: string; gone?: boolean })[] = STEPS.filter((s) => s.id !== "s7").map((s) => {
    if (s.id === "s4") return edited ? { ...s, mark: "Changed by Maya" } : { ...s, text: s.text.replace("5 minutes", "10 minutes") };
    if (s.id === "s6") return edited ? { ...s, gone: true, mark: answer === "move" ? "Removed by Maya, moving to Contacts" : "Removed by Maya" } : s;
    return s;
  });
  const s7 = STEPS.find((s) => s.id === "s7")!;
  const written = phase === "done";
  const rows = (part: Step["part"]) => steps.filter((s) => s.part === part && !(s.gone && answer));
  const Row = ({ s }: { s: Step & { mark?: string; gone?: boolean } }) => (
    <li className="flex gap-2 text-sm leading-6">
      <span className="w-4 shrink-0 text-right tabular-nums text-muted-foreground">{s.n}</span>
      <span className="min-w-0">
        {s.gone ? <del className="text-muted-foreground">{s.text}</del> : s.text}
        {s.mark && <span className="ml-1.5 align-[1px]"><Badge variant="outline" className="font-normal text-muted-foreground">{s.mark}</Badge></span>}
      </span>
    </li>
  );
  return (
    <div data-pattern="concurrent-workspace-awareness" className="flex flex-col gap-3">
      <section aria-label="Before you start" className="flex flex-col gap-1">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Before you start · Maya</h4>
        <ol className="flex flex-col">{rows("before").map((s) => <Row key={s.id} s={s} />)}</ol>
      </section>
      <section aria-label="Rolling back" className="flex flex-col gap-1">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Rolling back · Deploy agent is writing this part</h4>
        <ol className="flex flex-col">
          {rows("rollback").map((s) => <Row key={s.id} s={s} />)}
          {written && <Row s={{ ...s7, n: 6, text: feedback ? S7_FEEDBACK : s7.text, mark: feedback ? "5 minutes, from your step 4" : undefined }} />}
          {written && <Row s={{ ...S8, n: 7 }} />}
        </ol>
        {phase === "drafting" && <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-3.5" />Writing step 7…</p>}
        {phase === "paused" && <p className="text-xs leading-4 text-muted-foreground">Stopped before step 7 until the changes below are sorted.</p>}
        {phase === "writing" && <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-3.5" />Writing the last steps from the runbook as it is now…</p>}
      </section>
      <section aria-label="Contacts" className="flex flex-col gap-1">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Contacts · Dev Patel</h4>
        <p className="text-sm leading-6">{edited ? CONTACTS.after : CONTACTS.before}{edited && <span className="ml-1.5 align-[1px]"><Badge variant="outline" className="font-normal text-muted-foreground">Changed by Dev</Badge></span>}</p>
        {answer === "move" && <p className="text-sm leading-6 text-muted-foreground">Maya is adding the #payments-oncall notification here.</p>}
      </section>
    </div>
  );
}
