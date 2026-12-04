"use client";
import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUp, Brain, ChevronDown, CircleCheck, FileText, Pencil, Plus, Redo2, Search, Square, Terminal, type LucideIcon } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { cn } from "@/lib/utils";
import { fmt, inBackground, type Kind, type Step, type World } from "@/components/hax/v7/stream-of-thought/model";

// Stream of Thought (shadcn/ui): the agent's work as it unfolds, thoughts and actions in one
// stream, as Claude Code's transcript shows it. Each finished step is one line with its result
// under it; a thought or a folded repeat opens for its details. The step in progress is the live
// line at the bottom: what it is doing now, for how long, and Stop (Esc). Stopping keeps the work
// so far; a redirect goes into the stream and the work continues from it; a long command can move
// to the background; "Answer now" cuts the thinking short. When the work ends, the stream folds
// into one line ("Worked for 23s · 7 steps"), the way Claude folds a finished turn's steps.

const KIND_ICON: Record<Kind, LucideIcon> = { think: Brain, read: FileText, search: Search, run: Terminal, edit: Pencil };

function StepLine({ s, running }: { s: Step; running?: boolean }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const I = KIND_ICON[s.kind];
  const more = s.detail ?? s.repeats;
  const icon = running ? <Spinner aria-hidden role="presentation" className="size-4" /> : <I aria-hidden className="size-4" />;
  const body = (
    <span className="flex min-w-0 flex-col gap-0.5 text-left">
      <span className={cn("text-sm leading-5", running && "text-muted-foreground")}>{running ? `${s.live} in the background…` : s.text}</span>
      {!running && s.result && <span className="text-xs leading-4 text-muted-foreground">{s.result}</span>}
    </span>
  );
  return (
    <li className="flex flex-col gap-1.5">
      {more && !running ? (
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} className="-mx-1.5 flex items-start gap-2.5 rounded-md px-1.5 py-0.5 hover:bg-muted">
          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground">{icon}</span>
          {body}
          <ChevronDown aria-hidden className={cn("ml-auto mt-0.5 size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")} />
        </button>
      ) : (
        <div className="flex items-start gap-2.5 py-0.5">
          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground">{icon}</span>
          {body}
        </div>
      )}
      {/* the hidden wrapper has no display class, so `hidden` isn't overridden */}
      <div id={panel} hidden={!open}>
        {open && (s.detail
          ? <p className="ml-[26px] border-l-2 pl-3 text-sm leading-5 text-muted-foreground">{s.detail}</p>
          : <ul className="ml-[26px] flex flex-col gap-1 border-l-2 pl-3 text-sm leading-5 text-muted-foreground">{s.repeats!.map((r) => <li key={r}>{r}</li>)}</ul>)}
      </div>
    </li>
  );
}

export type StreamOfThoughtProps = {
  world: World;
  onStop: () => void;
  onResume: () => void;
  onBackground: () => void;
  onAnswerNow: () => void;
  className?: string;
};

export function StreamOfThought({ world: w, onStop, onResume, onBackground, onAnswerNow, className }: StreamOfThoughtProps) {
  const [openDone, setOpenDone] = useState(false);
  const listId = useId();
  const done = w.phase === "done";
  const s = done ? undefined : w.script[w.at];
  const finished = w.script.slice(0, w.at);
  const showList = !done || openDone;

  const rows: ReactNode[] = [];
  const notes = (n: number) => w.notes.filter((x) => x.after === n).forEach((x, i) => rows.push(
    <li key={`note${n}-${i}`} className="flex items-start gap-2.5 py-0.5 text-sm leading-5">
      <Redo2 aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span><span className="text-muted-foreground">You redirected it:</span> {x.text}</span>
    </li>,
  ));
  finished.forEach((step, i) => {
    notes(i);
    rows.push(<StepLine key={step.id} s={step} running={inBackground(w, step.id)} />);
  });
  notes(finished.length);

  const keys = (e: KeyboardEvent) => { if (e.key === "Escape" && w.phase === "running") { e.preventDefault(); onStop(); } };

  return (
    <article data-pattern="stream-of-thought" aria-label="What the agent is doing" onKeyDown={keys} className={cn("flex flex-col gap-3", className)}>
      {done && (
        <button type="button" aria-expanded={openDone} aria-controls={listId} onClick={() => setOpenDone(!openDone)} className="-mx-1.5 flex w-fit items-center gap-2 rounded-md px-1.5 py-0.5 text-sm leading-5 text-muted-foreground hover:bg-muted hover:text-foreground">
          <CircleCheck aria-hidden className="size-4 text-success" />
          {w.early ? `Answered early after ${fmt(w.worked)} · ${finished.length} steps` : `Worked for ${fmt(w.worked)} · ${finished.length} steps`}
          <ChevronDown aria-hidden className={cn("size-4 motion-safe:transition-transform", openDone && "rotate-180")} />
        </button>
      )}

      <div id={listId} hidden={!showList}>
        {showList && <ol aria-label="Steps so far" className="flex flex-col gap-2">{rows}</ol>}
      </div>

          {/* the live line, as Claude Code and Codex show it: plain text that pulses, the time and how
          to stop it; Stop itself is in the prompt box, where Send was */}
      {s && w.phase === "running" && (
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm leading-5">
          <span className="motion-safe:animate-pulse">{s.live}…</span>
          <span className="text-xs text-muted-foreground">{fmt(w.sec - w.started)} · esc to stop</span>
          {s.kind === "think" && <button type="button" onClick={onAnswerNow} className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Answer now</button>}
          {s.long && <button type="button" onClick={onBackground} className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Run in background</button>}
        </p>
      )}
      {s && w.phase !== "running" && (
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm leading-5 text-muted-foreground">
          <span>Stopped. What should it do instead?</span>
          <button type="button" onClick={onResume} className="text-xs underline-offset-2 hover:text-foreground hover:underline">Resume</button>
        </p>
      )}
    </article>
  );
}

/** The prompt box under the stream: while it works, Send becomes Stop; once stopped, what you type
 *  redirects it. */
export function StreamComposer({ working, value, onChange, onStop, onSend }: { working: boolean; value: string; onChange: (v: string) => void; onStop: () => void; onSend: (text: string) => void }) {
  const id = useId();
  const send = (e: FormEvent) => { e.preventDefault(); if (value.trim()) onSend(value.trim()); };
  return (
    <form onSubmit={send} className="flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-xs">
      <label htmlFor={id} className="sr-only">Message</label>
      <textarea id={id} rows={1} value={value} onChange={(e) => onChange(e.target.value)} placeholder={working ? "Reply…" : "Tell it what to do instead"}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }}
        className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Add files"><Plus aria-hidden /></Button>
        {working && !value.trim()
          ? <Button type="button" size="icon-sm" className="ml-auto rounded-full" aria-label="Stop" onClick={onStop}><Square aria-hidden className="size-3 fill-current" /></Button>
          : <Button type="submit" size="icon-sm" className="ml-auto rounded-full" aria-label="Send" disabled={!value.trim()}><ArrowUp aria-hidden /></Button>}
      </div>
    </form>
  );
}
