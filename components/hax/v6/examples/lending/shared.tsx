"use client";
import { createContext, useContext, useEffect, useId, useReducer, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { StreamOfThought } from "../../stream-of-thought/StreamOfThought";
import { initialWorld, reduce, type Step, type World } from "../../stream-of-thought/model";
import { PATTERNS, type Status } from "./model";

// Pieces every page of the lending example shares: the "Show patterns" label, a card, the status
// badge, and the agents' live work (Stream of Thought) that runs once and then reports it's done.
// Same shapes as the fintech disputes desk, with this app's own pattern names.

export const ShowCtx = createContext(false);

/** A part of the app that is one HAX pattern. With "Show patterns" on, it gets an outline and a
 *  label that links to the pattern's page. */
export function Pattern({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  const show = useContext(ShowCtx);
  return (
    <div className={cn("relative min-w-0", show && "mt-7 rounded-xl outline-dashed outline-2 outline-offset-4 outline-[#7c3aed]", className)}>
      {show && (
        <a href={`/v4/interaction-patterns/${id}`} target="_blank" rel="noreferrer"
          className="absolute -top-[30px] left-0 z-10 whitespace-nowrap rounded-full bg-[#5b21b6] px-2 py-0.5 text-[11px] font-semibold leading-4 text-white shadow-sm hover:bg-[#4c1d95]">
          {PATTERNS[id] ?? id} ↗
        </a>
      )}
      {children}
    </div>
  );
}

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className={cn("flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title && <h2 id={id} className="text-sm font-semibold leading-5">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONE: Record<Status, string> = {
  "Waiting on you": "bg-warning-soft text-warning",
  "Agents working": "bg-accent text-accent-foreground",
  "Waiting on applicant": "bg-muted text-muted-foreground",
  "Waiting on appraisal": "bg-muted text-muted-foreground",
  Approved: "bg-success-soft text-success",
  "Counter-offered": "bg-success-soft text-success",
  Declined: "bg-muted text-foreground",
};
export function StatusBadge({ status }: { status: Status }) {
  return <span className={cn("inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5", TONE[status])}>{status}</span>;
}

/** The agents' live work for one question or application; calls onDone once, when it finishes. */
export function AgentWork({ script, onDone, tickMs = 600 }: { script: Step[]; onDone: () => void; tickMs?: number }) {
  const [world, dispatch] = useReducer(reduce, undefined, () => ({ ...initialWorld(), script }) as World);
  useEffect(() => {
    if (world.phase !== "running") return;
    const t = window.setInterval(() => dispatch({ type: "tick" }), tickMs);
    return () => window.clearInterval(t);
  }, [world.phase, tickMs]);
  useEffect(() => { if (world.phase === "done") onDone(); }, [world.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  if (world.phase === "done") return null;
  return (
    <Pattern id="stream-of-thought">
      <StreamOfThought world={world} onStop={() => dispatch({ type: "stop" })} onResume={() => dispatch({ type: "resume" })}
        onBackground={() => dispatch({ type: "background" })} onAnswerNow={() => dispatch({ type: "answerNow" })} />
    </Pattern>
  );
}

export function UserBubble({ children }: { children: ReactNode }) {
  return <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;
}
