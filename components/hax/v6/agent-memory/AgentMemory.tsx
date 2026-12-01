"use client";
import { useEffect, useId, useRef } from "react";
import { Brain, Check, Pencil, Trash2 } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Agent Memory (shadcn/ui): what the agent remembers across turns and sessions, and the person's
// control over it. In chat the agent proposes one line to keep (Keep, Edit, Forget); in the
// settings panel the full memory is listed, each entry traced to where it came from, and any entry
// can be edited or forgotten. The agent adapts from that point on.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/agent-memory/0-*): a
// "Memory" panel in settings and a chat message with keep, edit and forget.

export type MemoryEntry = { id: string; text: string; source: string };

export type AgentMemoryProps = {
  entries: MemoryEntry[];
  /** The entry being edited, if any. */
  editingId: string | null;
  onEditingChange: (id: string | null) => void;
  draft: string;
  onDraftChange: (text: string) => void;
  onSave: (id: string, text: string) => void;
  onForget: (id: string) => void;
  /** What happened last, e.g. "Forgot one entry." */
  status?: string;
  className?: string;
};

export function AgentMemory({ entries, editingId, onEditingChange, draft, onDraftChange, onSave, onForget, status, className }: AgentMemoryProps) {
  const titleId = useId();
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!editingId && last.current) triggers.current[last.current]?.focus();
    last.current = editingId;
  }, [editingId]);

  return (
    <section data-pattern="agent-memory" aria-labelledby={titleId} className={cn("overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-0.5 border-b px-4 py-3">
        <h3 id={titleId} className="flex items-center gap-1.5 text-sm font-semibold leading-5"><Brain aria-hidden className="size-4" />Memory</h3>
        <p className="text-xs leading-4 text-muted-foreground">What this agent keeps about you and your work. Edit or forget anything.</p>
      </div>
      {entries.length === 0 ? (
        <p className="px-4 py-6 text-sm leading-5 text-muted-foreground">Nothing is remembered yet. The agent will propose entries as it learns.</p>
      ) : (
        <ul className="divide-y">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 px-4 py-3">
              {editingId === e.id ? (
                <form className="flex flex-col gap-2" onSubmit={(ev) => { ev.preventDefault(); if (draft.trim()) onSave(e.id, draft.trim()); }}>
                  <label htmlFor={`${titleId}-${e.id}`} className="text-xs font-medium leading-4 text-muted-foreground">Edit entry</label>
                  <Input id={`${titleId}-${e.id}`} autoFocus value={draft} onChange={(ev) => onDraftChange(ev.target.value)} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => onEditingChange(null)}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={!draft.trim()}>Save</Button>
                  </div>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-sm leading-5">{e.text}</p>
                    <p className="text-xs leading-4 text-muted-foreground">{e.source}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button ref={(el) => { triggers.current[e.id] = el; }} type="button" size="icon-sm" variant="ghost" aria-label={`Edit: ${e.text}`} onClick={() => onEditingChange(e.id)}><Pencil aria-hidden /></Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Forget: ${e.text}`} className="text-muted-foreground hover:text-destructive" onClick={() => onForget(e.id)}><Trash2 aria-hidden /></Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p role="status" aria-live="polite" className="border-t px-4 py-2.5 text-xs leading-4 text-muted-foreground">{status}</p>
    </section>
  );
}

// the inline proposal in chat: one line the agent wants to keep
export type MemoryProposalPhase = "proposed" | "editing" | "kept" | "forgotten";

export type MemoryProposalProps = {
  text: string;
  phase: MemoryProposalPhase;
  onPhaseChange: (phase: MemoryProposalPhase) => void;
  draft: string;
  onDraftChange: (text: string) => void;
  onKeep: (text: string) => void;
  status: string;
  className?: string;
};

export function MemoryProposal({ text, phase, onPhaseChange, draft, onDraftChange, onKeep, status, className }: MemoryProposalProps) {
  const titleId = useId();
  const edit = useRef<HTMLButtonElement>(null);
  const was = useRef(phase);
  useEffect(() => {
    if (was.current === "editing" && phase !== "editing") edit.current?.focus();
    was.current = phase;
  }, [phase]);
  const open = phase === "proposed" || phase === "editing";

  return (
    <article data-pattern="agent-memory" aria-labelledby={titleId} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="flex items-center gap-1.5 text-xs font-medium leading-4 text-muted-foreground"><Brain aria-hidden className="size-3.5" />Remember this?</h3>
        {phase === "editing" ? (
          <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) onKeep(draft.trim()); }}>
            <label htmlFor={`${titleId}-draft`} className="sr-only">Edit what to remember</label>
            <Input id={`${titleId}-draft`} autoFocus value={draft} onChange={(e) => onDraftChange(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => onPhaseChange("proposed")}>Cancel</Button>
              <Button type="submit" size="sm" disabled={!draft.trim()}><Check aria-hidden />Keep edited</Button>
            </div>
          </form>
        ) : (
          <p className={cn("text-sm leading-5", phase === "forgotten" && "text-muted-foreground line-through")}>{text}</p>
        )}
      </div>
      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "kept" ? "text-success" : "text-muted-foreground")}>
        {phase === "kept" && <Check aria-hidden className="size-3.5" />}{status}
      </p>
      {open && phase === "proposed" && (
        <div role="group" aria-label="Keep, edit or forget" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => onKeep(text)}><Check aria-hidden />Keep</Button>
          <Button ref={edit} type="button" size="sm" variant="outline" aria-expanded={false} onClick={() => onPhaseChange("editing")}>Edit</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("forgotten")}>Forget</Button>
        </div>
      )}
    </article>
  );
}
