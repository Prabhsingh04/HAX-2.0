"use client";
import { useId, type ReactNode } from "react";
import { Bot, CircleHelp, MessageSquare, PencilLine, ShieldCheck } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { cn } from "@/lib/utils";
import { DOC, KIND_LABEL, optionOf, THREADS, V1, type Answers, type Paragraph, type Thread, type ThreadId } from "@/components/hax/v7/review-as-dialogue/model";

// Review as Dialogue (shadcn/ui): review comments on an agent's draft, each answered in its own
// thread. Codex takes inline comments as "review guidance", ChatGPT canvas offers Apply on each
// suggestion, and "@claude" or "@codex fix" in a pull request comment makes the change; in each the
// comment is an instruction. Here the agent answers each comment one of three ways: it revises (the
// change shown before and after), asks one question when the comment is ambiguous, or keeps a line
// and says why (a rule it rests on). The reviewer settles each thread; the next version is built
// from the settled threads and shows what changed, and is approved on its own.
// Research and spec on the HAX Components board (3 Dec).

const KIND_TONE = { revised: "success", asks: "warning", "pushes-back": "secondary" } as const;
const KIND_ICON = { revised: PencilLine, asks: CircleHelp, "pushes-back": ShieldCheck };
export const num = (id: ThreadId) => THREADS.findIndex((t) => t.id === id) + 1;
const textOf = (pid: string) => V1.find((p) => p.id === pid)!.text;

export type ThreadProps = {
  t: Thread;
  sent: boolean;
  working: boolean;
  answers: Answers;
  onAnswer: (id: ThreadId, option: string) => void;
  onUndo: (id: ThreadId) => void;
};

// one comment, the agent's answer to it, and how the reviewer settled it
export function ThreadCard({ t, sent, working, answers, onAnswer, onUndo }: ThreadProps) {
  const id = useId();
  const chosen = optionOf(t, answers);
  const I = KIND_ICON[t.kind];
  const before = textOf(t.on);
  return (
    <Card asChild size="sm" className={cn("gap-2.5 px-3", sent && !working && !chosen && "border-foreground/30")}>
      <li data-thread={t.id} aria-labelledby={`${id}-h`}>
        <p id={`${id}-h`} className="flex items-start gap-2 text-xs leading-4 text-muted-foreground">
          <span aria-hidden className="flex size-4 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-foreground">{num(t.id)}</span>
          <span className="min-w-0">On &ldquo;{before}&rdquo;</span>
        </p>
        <div className="flex flex-col gap-0.5 text-sm leading-5">
          <p className="text-xs leading-4 text-muted-foreground"><span className="font-medium text-foreground">You</span>{sent ? ` · ${DOC.sentAt}` : " · not sent"}</p>
          <p>{t.comment}</p>
        </div>

        {working && <p className="flex items-center gap-2 border-t pt-2.5 text-sm leading-5 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-4" />{DOC.agent} is answering…</p>}

        {sent && !working && (
          <div className="flex flex-col gap-2 border-t pt-2.5">
            <p className="flex flex-wrap items-center gap-2 text-xs leading-4 text-muted-foreground">
              <Bot aria-hidden className="size-3.5" /><span className="font-medium text-foreground">{DOC.agent}</span> · {DOC.repliedAt}
              <Badge variant={KIND_TONE[t.kind]}><I aria-hidden />{KIND_LABEL[t.kind]}</Badge>
            </p>
            <p data-reply tabIndex={-1} className="text-sm leading-5 outline-none">{t.reply}</p>
            {t.after !== undefined && (
              <div className="flex flex-col gap-1 rounded-md bg-muted px-2.5 py-2 text-sm leading-5">
                <p><span className="sr-only">Was: </span><del className="text-muted-foreground">{before}</del></p>
                <p><span className="sr-only">Now: </span><ins className="no-underline">{t.after}</ins></p>
              </div>
            )}
            {t.rests && <p className="text-xs leading-4 text-muted-foreground">Rests on {t.rests}</p>}
            {chosen ? (
              <Item variant="muted" size="xs" className="px-2.5 py-1.5">
                <ItemContent><p className="text-xs leading-4"><span className="font-medium">Settled:</span> {chosen.label === "Resolve" ? "resolved" : chosen.label}{chosen.note ? `. ${chosen.note}.` : ""}</p></ItemContent>
                <ItemActions><Button type="button" size="xs" variant="ghost" data-undo={t.id} onClick={() => onUndo(t.id)}>Undo</Button></ItemActions>
              </Item>
            ) : (
              <div className="flex flex-wrap gap-2">
                {t.options.map((o, i) => (
                  <Button key={o.id} type="button" size="sm" variant={i === 0 ? "default" : "outline"} data-answer={`${t.id}-${o.id}`} onClick={() => onAnswer(t.id, o.id)}>{o.label}</Button>
                ))}
              </div>
            )}
          </div>
        )}
      </li>
    </Card>
  );
}

export function Threads({ label = "Comments", ...p }: Omit<ThreadProps, "t"> & { label?: string }) {
  return (
    <ol aria-label={label} className="flex flex-col gap-2">
      {THREADS.map((t) => <ThreadCard key={t.id} t={t} {...p} />)}
    </ol>
  );
}

// the draft: version 1 with its comment markers, or version 2 with what changed
export function Draft({ version, paragraphs, showChanges, className }: { version: 1 | 2; paragraphs: Paragraph[]; showChanges: boolean; className?: string }) {
  const rows = version === 1 || !showChanges
    ? paragraphs.map((p) => ({ p, old: null as string | null, gone: false }))
    : V1.map((old) => {
        const now = paragraphs.find((x) => x.id === old.id);
        return { p: now ?? old, old: now && now.text !== old.text ? old.text : null, gone: !now };
      });
  return (
    <div data-pattern="review-as-dialogue" className={cn("flex flex-col gap-2.5 text-sm leading-6", className)}>
      {rows.map(({ p, old, gone }, i) => (
        <p key={p.id} className={cn(i === 0 && "font-medium")}>
          {gone ? (
            <><span className="sr-only">Removed: </span><del className="bg-destructive/10 text-destructive">{p.text}</del></>
          ) : old ? (
            <><span className="sr-only">Removed: </span><del className="bg-destructive/10 text-destructive">{old}</del>{" "}<span className="sr-only">Added: </span><ins className="bg-success/10 text-success no-underline">{p.text}</ins></>
          ) : p.text}
          {version === 1 && p.thread && <sup className="ml-1 inline-flex size-4 items-center justify-center rounded-full bg-warning/15 text-[10px] font-semibold not-italic text-warning" aria-label={`Comment ${num(p.thread)}`}>{num(p.thread)}</sup>}
        </p>
      ))}
    </div>
  );
}

// the comments, before they go to the agent
export function SendBar({ onSend, children }: { onSend: () => void; children?: ReactNode }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><MessageSquare aria-hidden className="size-3.5" />{children ?? `${THREADS.length} comments, not sent yet`}</p>
      <Button type="button" size="sm" data-action="send" onClick={onSend}>Send to the {DOC.agent.toLowerCase()}</Button>
    </div>
  );
}
