"use client";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Brain, ChevronDown, ChevronRight, CircleCheck, CircleDashed, FileText, GitPullRequest, Hand, Pencil, RotateCcw, ScrollText, Search, Terminal, type LucideIcon } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { Card } from "@/components/ui/card";
import { Item } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { citeNumber, GROUPS, type Claim, type Kind, type Output, type RunRecord, type Session } from "@/components/hax/v7/activity/model";

// Activity Record (shadcn/ui): the lasting record of an agent's turn, kept the way Claude, Codex
// and ChatGPT keep it (research on the HAX Components board, 1 Dec). Under the answer, the steps
// fold into one line that names them; it opens to each step with its result, and a step opens to
// its output. The answer cites the step behind each claim and says what wasn't checked. The full
// transcript adds the time of every step, and Rewind restores the code, the conversation or both.
// Across sessions, a list grouped by what each needs holds work until someone reviews it.
// While the work runs, the same steps show in Stream of Thought; this is what remains.

const KIND_ICON: Record<Kind, LucideIcon> = { think: Brain, read: FileText, search: Search, run: Terminal, ask: Hand, edit: Pencil };

function OutputBlock({ o }: { o: Output }) {
  if (o.kind === "text") return <p className="text-sm leading-5 text-muted-foreground">{o.text}</p>;
  if (o.kind === "list") return <ul className="flex flex-col gap-1 text-sm leading-5 text-muted-foreground">{o.lines.map((l) => <li key={l}>{l}</li>)}</ul>;
  return (
    <div className="overflow-hidden rounded-lg border bg-muted/40">
      {o.kind === "diff" && <p className="border-b px-3 py-1.5 font-mono text-xs leading-4 text-muted-foreground">{o.file}</p>}
      <pre className="overflow-x-auto px-3 py-2 font-mono text-xs leading-5">
        {o.lines.map((l, i) => (
          <span key={i} className={cn("block", o.kind === "diff" && l.startsWith("+") && "bg-success-soft text-success", o.kind === "diff" && l.startsWith("-") && "bg-destructive/10 text-destructive", o.kind === "terminal" && /✕|FAIL|failed/.test(l) && "text-destructive", o.kind === "terminal" && /^PASS|^Tests: \d+ passed/.test(l) && "text-success")}>
            {o.kind === "diff" && <span className="sr-only">{l.startsWith("+") ? "Added: " : l.startsWith("-") ? "Removed: " : ""}</span>}
            {l}
          </span>
        ))}
      </pre>
    </div>
  );
}

export type RecordLineProps = {
  record: RunRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The step whose output is open. */
  output: string | null;
  onOutputChange: (id: string | null) => void;
  /** A step to bring into view and focus (after a citation is followed). */
  focus?: string | null;
  /** What it is doing now, for a session still working. */
  live?: string;
  className?: string;
};

// the folded line and, when open, the steps under it
export function RecordLine({ record, open, onOpenChange, output, onOutputChange, focus, live, className }: RecordLineProps) {
  const listId = useId();
  const refs = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    if (!focus || !open) return;
    const el = refs.current.get(focus);
    el?.focus();
    el?.scrollIntoView({ block: "nearest" });
  }, [focus, open]);
  const n = record.steps.length;
  return (
    <div data-pattern="activity-record" className={cn("flex flex-col gap-2", className)}>
      <Button type="button" variant="ghost" size="sm" aria-expanded={open} aria-controls={listId} onClick={() => onOpenChange(!open)} className="-mx-2 h-auto min-h-7 w-fit max-w-full items-start justify-start gap-2 whitespace-normal py-1 text-left font-normal text-muted-foreground">
        {live ? <Spinner aria-hidden role="presentation" className="mt-0.5 size-4 shrink-0" /> : <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />}
        <span className="min-w-0">
          <span className="text-foreground">{record.title}</span>
          <span> · {n} {n === 1 ? "step" : "steps"} · {record.took}</span>
        </span>
        <ChevronDown aria-hidden className={cn("mt-0.5 size-4 shrink-0 motion-safe:transition-transform", open && "rotate-180")} />
      </Button>
      {/* the wrapper carries `hidden` and no display class, so nothing overrides it */}
      <div id={listId} hidden={!open}>
        {open && (
          <ol aria-label="Steps" className="ml-[7px] flex flex-col gap-1 border-l-2 pl-4">
            {record.steps.map((s, i) => {
              const I = KIND_ICON[s.kind];
              const isOpen = output === s.id;
              const panel = `${listId}-o${i}`;
              const line = (
                <>
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground"><I aria-hidden className="size-4" /></span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm leading-5"><span className="sr-only">Step {i + 1}: </span>{s.text}</span>
                    {s.result && <span className={cn("text-xs leading-4 text-muted-foreground", s.kind === "ask" && s.result.startsWith("Waiting") && "text-warning")}>{s.result}</span>}
                  </span>
                </>
              );
              return (
                <li key={s.id} className="flex flex-col gap-1.5">
                  {s.output ? (
                    <button
                      type="button"
                      ref={(el) => { if (el) refs.current.set(s.id, el); else refs.current.delete(s.id); }}
                      aria-expanded={isOpen}
                      aria-controls={panel}
                      onClick={() => onOutputChange(isOpen ? null : s.id)}
                      className={cn("-mx-1.5 flex items-start gap-2.5 rounded-md px-1.5 py-1 text-left hover:bg-muted", focus === s.id && "bg-muted")}
                    >
                      {line}
                      <ChevronRight aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", isOpen && "rotate-90")} />
                    </button>
                  ) : (
                    <div ref={(el) => { if (el) refs.current.set(s.id, el); else refs.current.delete(s.id); }} tabIndex={-1} className={cn("-mx-1.5 flex items-start gap-2.5 rounded-md px-1.5 py-1", focus === s.id && "bg-muted")}>{line}</div>
                  )}
                  {s.output && <div id={panel} hidden={!isOpen}>{isOpen && <div className="ml-[26px] pb-1"><OutputBlock o={s.output} /></div>}</div>}
                </li>
              );
            })}
            {live && (
              <li className="flex items-start gap-2.5 px-0 py-1 text-sm leading-5 text-muted-foreground">
                <Spinner aria-hidden role="presentation" className="mt-0.5 size-4 shrink-0" />
                <span>{live}…</span>
              </li>
            )}
          </ol>
        )}
      </div>
    </div>
  );
}

// the answer, each claim followed by the number of the step it rests on
export function Answer({ claims, record, onCite, className }: { claims: Claim[]; record: RunRecord; onCite: (id: string) => void; className?: string }) {
  return (
    <p className={cn("text-sm leading-6", className)}>
      {claims.map((c, i) => {
        // numbered in reading order; the label names the step it opens
        const n = claims.slice(0, i + 1).filter((x) => x.cite).length;
        const step = c.cite ? record.steps[citeNumber(record, c.cite) - 1] : undefined;
        return (
          <span key={i}>
            {c.text}
            {step && (
              <button type="button" onClick={() => onCite(step.id)} aria-label={`Source ${n}: ${step.text}`} title={step.text} className="mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-muted px-1 align-[1px] font-mono text-[11px] font-medium leading-none text-muted-foreground hover:bg-foreground hover:text-background">
                {n}
              </button>
            )}
          </span>
        );
      })}
    </p>
  );
}

// what wasn't checked, named rather than left out, with the follow-up that would check it
export function NotChecked({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p className="flex min-w-0 flex-1 items-start gap-2 text-sm leading-5 text-muted-foreground">
        <CircleDashed aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span><span className="font-medium text-foreground">Not checked.</span> {text}</span>
      </p>
      {action}
    </div>
  );
}

export const REWIND_OPTIONS = [
  { id: "both", label: "Restore code and conversation", text: "Undo the edit and remove this turn. Your message goes back in the box." },
  { id: "conversation", label: "Restore conversation", text: "Remove this turn and keep the edited file." },
  { id: "code", label: "Restore code", text: "Undo the edit to config/payment.yaml and keep this turn." },
] as const;
export type RewindChoice = (typeof REWIND_OPTIONS)[number]["id"];

// Rewind: back to before this turn (Claude Code's /rewind, from the turn instead of a list)
export function RewindMenu({ onPick, onCancel }: { onPick: (c: RewindChoice) => void; onCancel: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  useEffect(() => { first.current?.focus(); }, []);
  const keys = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onCancel(); } };
  return (
    <Card asChild size="sm" className="gap-0.5 p-1 shadow-md"><div role="group" aria-labelledby={titleId} onKeyDown={keys}>
      <p id={titleId} className="px-2 pb-1 pt-1 text-xs font-medium leading-4 text-muted-foreground">Rewind to before this turn</p>
      {REWIND_OPTIONS.map((o, i) => (
        <Item key={o.id} asChild size="xs" className="flex-col items-start gap-0.5 px-2 py-1.5 text-left hover:bg-muted"><button ref={i === 0 ? first : undefined} type="button" onClick={() => onPick(o.id)}>
          <span className="text-sm font-medium leading-5">{o.label}</span>
          <span className="text-xs leading-4 text-muted-foreground">{o.text}</span>
        </button></Item>
      ))}
      <div className="flex justify-end px-1 pt-1"><Button type="button" size="sm" variant="ghost" onClick={onCancel}>Never mind</Button></div>
    </div></Card>
  );
}

// the turn's footer: the changed file, the transcript and Rewind
export function RecordActions({ changed, onTranscript, onRewind, rewindOpen, rewindRef }: { changed?: ReactNode; onTranscript: () => void; onRewind?: () => void; rewindOpen?: boolean; rewindRef?: Ref<HTMLButtonElement> }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {changed}
      <Button type="button" size="sm" variant="ghost" onClick={onTranscript}><ScrollText aria-hidden />Transcript</Button>
      {onRewind && <Button ref={rewindRef} type="button" size="sm" variant="ghost" aria-expanded={rewindOpen} onClick={onRewind}><RotateCcw aria-hidden />Rewind</Button>}
    </div>
  );
}

// the full transcript: every step with its time and output, in a native dialog so it stays inside
// the shadcn stage's styles (as Inline Rationale's trace does)
export function TranscriptDialog({ open, onClose, turns }: { open: boolean; onClose: () => void; turns: { prompt: string; record: RunRecord }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} className="m-auto max-h-[80vh] w-[min(92vw,520px)] overflow-y-auto rounded-xl border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-black/40">
      <div className="flex flex-col gap-4 p-4">
        <div>
          <p id={titleId} className="text-sm font-semibold leading-5">Transcript</p>
          <p className="text-xs leading-4 text-muted-foreground">Fix payment timeout · every step, with its time and output</p>
        </div>
        {turns.map((t) => (
          <section key={t.prompt} className="flex flex-col gap-2">
            <p className="rounded-lg bg-muted px-3 py-2 text-sm leading-5">{t.prompt}</p>
            <ol className="flex flex-col gap-3">
              {t.record.steps.map((s) => {
                const I = KIND_ICON[s.kind];
                return (
                  <li key={s.id} className="flex gap-3 text-sm leading-5">
                    <span className="w-[60px] shrink-0 font-mono text-xs leading-5 tabular-nums text-muted-foreground">{s.at}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-start gap-2"><I aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{s.text}</span>
                      {s.result && <span className="text-xs leading-4 text-muted-foreground">{s.result}</span>}
                      {s.output && <OutputBlock o={s.output} />}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
        <div className="flex justify-end"><Button type="button" size="sm" variant="outline" onClick={onClose}>Close</Button></div>
      </div>
    </dialog>
  );
}

const GROUP_ICON = {
  "Needs input": <Hand aria-hidden className="size-4 text-warning" />,
  "Ready for review": <CircleCheck aria-hidden className="size-4 text-success" />,
  Working: <Spinner aria-hidden role="presentation" className="size-4 text-muted-foreground" />,
  Completed: <CircleCheck aria-hidden className="size-4 text-muted-foreground" />,
};

// coming back: every session in one list, grouped by what it needs (Claude Code's agent view)
export function SessionList({ sessions, selected, onSelect }: { sessions: Session[]; selected: string | null; onSelect: (id: string | null) => void }) {
  return (
    <nav aria-label="Sessions" className="flex flex-col gap-4">
      {GROUPS.map((g) => {
        const rows = sessions.filter((s) => s.group === g);
        if (!rows.length) return null;
        return (
          <section key={g} className="flex flex-col gap-1">
            <h3 className="px-2 text-xs font-medium leading-4 text-muted-foreground">{g} · {rows.length}</h3>
            <ul className="flex flex-col">
              {rows.map((s) => (
                <li key={s.id}>
                  <Item asChild size="sm" variant={selected === s.id ? "muted" : "default"} className="w-full flex-nowrap items-start gap-3 px-2 text-left hover:bg-muted"><button type="button" aria-pressed={selected === s.id} onClick={() => onSelect(selected === s.id ? null : s.id)}>
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">{GROUP_ICON[s.group]}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-baseline gap-2">
                        <span className="min-w-0 flex-1 truncate text-sm font-medium leading-5">{s.title}</span>
                        <span className="shrink-0 text-xs leading-4 tabular-nums text-muted-foreground">{s.age}</span>
                      </span>
                      <span className="text-sm leading-5 text-muted-foreground">{s.line}</span>
                      {s.pr && <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><GitPullRequest aria-hidden className="size-3.5 text-success" />{s.pr.n} · {s.pr.state}</span>}
                    </span>
                  </button></Item>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
