"use client";
import { useEffect, useId, useRef } from "react";
import { Brain, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CORRECTED_REGION, MEMORIES, cluster, type Memory, type MemoryId } from "./model";

// Agent Memory (shadcn/ui): memory at the moment the agent uses it. ChatGPT lists the memories
// behind an answer under Sources and corrects one from a menu; Claude shows a search of past chats
// with links; Codex switches memory on or off per chat. None says which part of the answer a memory
// changed, notices one that may be out of date, or redoes the answer once it's corrected. Here each
// part of the answer is marked with the memory behind it, a memory that may be stale says why,
// correcting it or not using it in this chat redoes the answer, and memory can be switched off for
// the chat. The settings list shows the same memories, with where each was learned and what was
// corrected. Research and spec on the HAX Components board (4 Dec).

export type MemoryWorld = {
  on: boolean;
  region: string;
  corrected: boolean;
  skip: MemoryId[];
  editing: MemoryId | null;
  draft: string;
  /** Forgotten in Settings: gone everywhere. */
  forgotten: MemoryId[];
};

export const memoryText = (m: Memory, w: MemoryWorld) => (m.id === "region" ? `You deploy payments-api to ${w.region}.` : m.text);
const usedHere = (m: Memory, w: MemoryWorld) => (m.id === "region" ? `Picked the ${w.region} cluster` : m.used);
export const inUse = (w: MemoryWorld) => (w.on ? MEMORIES.filter((m) => !w.skip.includes(m.id) && !w.forgotten.includes(m.id)) : []);

/** The command, built from whichever memories are in use; each line marked with the memories behind it. */
export function answerLines(w: MemoryWorld): { code: string; from: number[] }[] {
  const u = inUse(w).map((m) => m.id);
  const ctx = u.includes("context") ? `prod-payments${u.includes("region") ? `-${cluster(w.region)}` : ""}` : "<your-context>";
  const from = [u.includes("region") ? 1 : 0, u.includes("context") ? 2 : 0].filter(Boolean);
  const cmd = `kubectl --context ${ctx} rollout undo deployment/payments-api`;
  return u.includes("dryrun") ? [{ code: `${cmd} --dry-run=server`, from: [...from, 3] }, { code: cmd, from }] : [{ code: cmd, from }];
}

export type MemoryAnswerProps = {
  w: MemoryWorld;
  onToggle: (on: boolean) => void;
  onSkip: (id: MemoryId, skip: boolean) => void;
  onEdit: (id: MemoryId | null) => void;
  onDraft: (v: string) => void;
  onCorrect: () => void;
  onUndoCorrect: () => void;
};

/** The agent's answer with the memories it used, each one correctable or set aside right there. */
export function MemoryAnswer({ w, onToggle, onSkip, onEdit, onDraft, onCorrect, onUndoCorrect }: MemoryAnswerProps) {
  const uid = useId();
  const lines = answerLines(w);
  const editRef = useRef<HTMLInputElement>(null);
  const prev = useRef<MemoryId | null>(null);
  useEffect(() => {
    if (w.editing && !prev.current) editRef.current?.focus();
    prev.current = w.editing;
  }, [w.editing]);
  const steps = lines.length > 1;

  return (
    <div data-pattern="agent-memory" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
        <label htmlFor={`${uid}-sw`} className="flex flex-col gap-0.5">
          <span className="text-sm font-medium leading-5">Use memory in this chat</span>
          <span className="text-xs leading-4 text-muted-foreground">{w.on ? "On: answers can use what I remember about you." : "Off for this chat: nothing remembered is used, and nothing from it is saved."}</span>
        </label>
        <Switch id={`${uid}-sw`} checked={w.on} onCheckedChange={onToggle} data-memory-switch />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm leading-5">{w.on ? (steps ? "Dry run first, then the rollback:" : "The rollback:") : "Here's the rollback. Fill in your context:"}</p>
        <ol data-answer tabIndex={-1} aria-label="Commands" className="flex flex-col gap-1.5 outline-none">
          {lines.map((l, i) => (
            <li key={l.code} className="flex flex-col gap-1 rounded-lg bg-muted px-3 py-2">
              {steps && <span className="text-xs leading-4 text-muted-foreground">{i === 0 ? "1 · Dry run" : "2 · Then run it"}</span>}
              <code className="font-mono text-xs leading-5 [overflow-wrap:anywhere]">{l.code}</code>
              {l.from.length > 0 && <span className="text-xs leading-4 text-muted-foreground">From memory {l.from.map((n) => `[${n}]`).join(" ")}</span>}
            </li>
          ))}
        </ol>
        {!w.on && <p className="text-xs leading-4 text-muted-foreground">With memory on, I&apos;d fill in your context and region and add a dry run.</p>}
      </div>

      {w.on && (
        <section aria-labelledby={`${uid}-m`} className="flex flex-col gap-2">
          <h3 id={`${uid}-m`} className="flex items-center gap-1.5 text-xs font-medium leading-4 text-muted-foreground"><Brain aria-hidden className="size-3.5" />Memory I used · {inUse(w).length} of {MEMORIES.length - w.forgotten.length}</h3>
          <ul className="flex flex-col gap-2">
            {MEMORIES.filter((m) => !w.forgotten.includes(m.id)).map((m) => {
              const skipped = w.skip.includes(m.id);
              const stale = m.stale && m.id === "region" && !w.corrected;
              return (
                <Card asChild size="sm" key={m.id} className={cn("gap-2 px-3", stale && !skipped && "border-warning/50", skipped && "bg-muted/40")}>
                  <li data-memory={m.id}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className={cn("min-w-0 text-sm leading-5", skipped && "text-muted-foreground")}><span className="mr-1.5 tabular-nums text-muted-foreground">[{m.n}]</span>{memoryText(m, w)}</p>
                      {skipped ? <Badge variant="outline">Not used here</Badge> : stale ? <Badge variant="warning"><TriangleAlert aria-hidden />May be out of date</Badge> : m.id === "region" && w.corrected ? <Badge variant="success">Corrected</Badge> : null}
                    </div>
                    <p className="text-xs leading-4 text-muted-foreground">
                      {m.id === "region" && w.corrected ? "Corrected by you in this chat, today · was eu-west" : m.source}
                      {!skipped && <> · <span className="text-foreground">{usedHere(m, w)}</span></>}
                    </p>
                    {stale && !skipped && <p className="text-xs leading-4">{m.stale}</p>}

                    {w.editing === m.id ? (
                      <form className="flex flex-col gap-2 border-t pt-2" onSubmit={(e) => { e.preventDefault(); if (w.draft.trim()) onCorrect(); }}>
                        <label htmlFor={`${uid}-ed`} className="text-xs font-medium leading-4">Where do you deploy payments-api now?</label>
                        <Input ref={editRef} id={`${uid}-ed`} value={w.draft} onChange={(e) => onDraft(e.target.value)} className="h-8" />
                        <div className="flex flex-wrap gap-2">
                          <Button type="submit" size="sm" disabled={!w.draft.trim()} data-action="correct">Correct and redo the answer</Button>
                          <Button type="button" size="sm" variant="ghost" onClick={() => onEdit(null)}>Cancel</Button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 border-t pt-2">
                        {m.id === "region" && !skipped && (w.corrected
                          ? <Button type="button" size="xs" variant="ghost" onClick={onUndoCorrect}>Undo correction</Button>
                          : <Button type="button" size="xs" variant={stale ? "outline" : "ghost"} data-edit={m.id} onClick={() => onEdit(m.id)}>Correct it</Button>)}
                        <Button type="button" size="xs" variant="ghost" data-skip={m.id} aria-pressed={skipped} onClick={() => onSkip(m.id, !skipped)}>{skipped ? "Use it here" : "Don't use here"}</Button>
                      </div>
                    )}
                  </li>
                </Card>
              );
            })}
          </ul>
          <p className="text-xs leading-4 text-muted-foreground">&ldquo;Don&apos;t use here&rdquo; applies to this chat only. A correction changes the memory everywhere.</p>
        </section>
      )}
    </div>
  );
}

export type MemoryListProps = { w: MemoryWorld; onForget: (id: MemoryId) => void; onRestore: () => void; onReview: () => void };

/** Settings: everything the agent remembers, where it was learned, when it was last used, and what's stale. */
export function MemoryList({ w, onForget, onRestore, onReview }: MemoryListProps) {
  const uid = useId();
  const forgotten = w.forgotten;
  const kept = MEMORIES.filter((m) => !forgotten.includes(m.id));
  return (
    <Card data-pattern="agent-memory" aria-labelledby={`${uid}-t`} className="gap-4">
      <CardHeader>
        <CardTitle id={`${uid}-t`}>Memory</CardTitle>
        <CardDescription>What the agent remembers about you and your work, where it learned each, and when it last used it.</CardDescription>
        <CardAction><Badge variant="secondary">{kept.length} memories</Badge></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {forgotten.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2">
            <p data-forgot tabIndex={-1} className="text-sm leading-5 outline-none">Forgot it. Answers won&apos;t use it from now on.</p>
            <Button type="button" size="xs" variant="ghost" onClick={onRestore}>Undo</Button>
          </div>
        )}
        <ul className="flex flex-col divide-y">
          {kept.map((m) => {
            const stale = m.stale && m.id === "region" && !w.corrected;
            return (
              <li key={m.id} data-entry={m.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 text-sm leading-5">{memoryText(m, w)}</p>
                  {stale ? <Badge variant="warning"><TriangleAlert aria-hidden />May be out of date</Badge> : m.id === "region" && w.corrected ? <Badge variant="success">Corrected today</Badge> : null}
                </div>
                <p className="text-xs leading-4 text-muted-foreground">{m.id === "region" && w.corrected ? "Corrected by you in chat, today · was eu-west" : m.source} · used in {m.id === "dryrun" ? 9 : 6} answers, last today</p>
                {stale && <p className="text-xs leading-4">{m.stale}</p>}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {stale && <Button type="button" size="xs" variant="outline" onClick={onReview}>Correct it in chat</Button>}
                  <Button type="button" size="xs" variant="ghost" data-forget={m.id} onClick={() => onForget(m.id)}>Forget</Button>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="text-xs leading-4 text-muted-foreground">Deleting a chat doesn&apos;t forget what was learned from it. Forget a memory here.</p>
      </CardContent>
    </Card>
  );
}

export { CORRECTED_REGION };
