"use client";
import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Brain, ChevronDown, CircleCheck, FileText, Pause, Pencil, Play, Redo2, Search, Square, Terminal, type LucideIcon } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { fmt, inBackground, type Kind, type Step, type World } from "./model";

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
  onRedirect: () => void;
  onCancelRedirect: () => void;
  onSendRedirect: (text: string) => void;
  onBackground: () => void;
  onAnswerNow: () => void;
  redirect: string;
  onRedirectChange: (text: string) => void;
  className?: string;
};

export function StreamOfThought({ world: w, onStop, onResume, onRedirect, onCancelRedirect, onSendRedirect, onBackground, onAnswerNow, redirect, onRedirectChange, className }: StreamOfThoughtProps) {
  const [openDone, setOpenDone] = useState(false);
  const listId = useId();
  const noteId = useId();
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
  const send = (e: FormEvent) => { e.preventDefault(); if (redirect.trim()) onSendRedirect(redirect.trim()); };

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

      {/* the live line: what it is doing now, for how long, and how to stop it */}
      {s && (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="flex min-w-0 flex-1 items-start gap-2.5">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground">
                {w.phase === "running" ? <Spinner aria-hidden role="presentation" className="size-4" /> : <Pause aria-hidden className="size-4" />}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium leading-5">{w.phase === "running" ? `${s.live}…` : `Stopped while ${s.live.charAt(0).toLowerCase()}${s.live.slice(1)}`}</span>
                <span className="text-xs leading-4 text-muted-foreground">
                  {w.phase === "running" ? `${fmt(w.sec - w.started)} · Esc to stop` : "The work so far is kept. Nothing new will start."}
                </span>
              </span>
            </span>
            <span role="group" aria-label="Control the work" className="flex flex-wrap gap-2">
              {w.phase === "running" && s.kind === "think" && <Button type="button" size="sm" variant="ghost" onClick={onAnswerNow}>Answer now</Button>}
              {w.phase === "running" && s.long && <Button type="button" size="sm" variant="ghost" onClick={onBackground}>Run in background</Button>}
              {w.phase === "running" && <Button type="button" size="sm" variant="outline" onClick={onStop}><Square aria-hidden className="fill-current" />Stop</Button>}
              {w.phase === "stopped" && (
                <>
                  <Button type="button" size="sm" variant="outline" onClick={onRedirect}><Redo2 aria-hidden />Redirect</Button>
                  <Button type="button" size="sm" onClick={onResume}><Play aria-hidden />Resume</Button>
                </>
              )}
            </span>
          </div>

          {w.phase === "redirecting" && (
            <form onSubmit={send} className="flex flex-col gap-2">
              <label htmlFor={noteId} className="text-sm font-medium leading-5">What should it do instead?</label>
              <Textarea id={noteId} value={redirect} onChange={(e) => onRedirectChange(e.target.value)} placeholder={"Check the EU region too."} />
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={onCancelRedirect}>Cancel</Button>
                <Button type="submit" size="sm" disabled={!redirect.trim()}>Send</Button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}
