"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Pre-Action Handshake (shadcn/ui), as Claude Code and Codex ask: what it wants to do, exactly what
// will run, then a question with numbered answers. The first answer is highlighted; arrows move,
// Enter or the number picks, Esc picks the last. The last answer can be typed into ("No, and tell
// it what to do differently"), so a no can steer. Once answered, the card folds to one line.
// The same shape serves one action, a plan and a question with choices.

export type Option = { label: string; detail?: string; /** a row you type your own answer into */ typed?: boolean };
export type Answer = { index: number; text?: string };

export type AskProps = {
  /** "Bash command", "Plan", "Question" */
  kind: string;
  children?: ReactNode;
  question: string;
  options: Option[];
  answer: Answer | null;
  onAnswer: (a: Answer) => void;
  /** The folded line once answered. */
  summary?: (a: Answer) => ReactNode;
  className?: string;
};

export function Ask({ kind, children, question, options, answer, onAnswer, summary, className }: AskProps) {
  const [at, setAt] = useState(0);
  const [text, setText] = useState("");
  const qId = useId();
  const refs = useRef<(HTMLElement | null)[]>([]);
  const move = (i: number) => { const n = (i + options.length) % options.length; setAt(n); refs.current[n]?.focus(); };
  const pick = (i: number) => { if (options[i].typed && !text.trim()) return move(i); onAnswer({ index: i, text: options[i].typed ? text.trim() : undefined }); };

  if (answer) return <div data-pattern="pre-action-handshake" className={cn("text-sm leading-5 text-muted-foreground", className)}>{summary ? summary(answer) : options[answer.index].label}</div>;

  const keys = (e: KeyboardEvent) => {
    const typing = (e.target as HTMLElement).tagName === "INPUT";
    if (e.key === "ArrowDown") { e.preventDefault(); move(at + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(at - 1); }
    else if (e.key === "Escape") { e.preventDefault(); move(options.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); pick(at); }
    else if (!typing && /^[1-9]$/.test(e.key) && Number(e.key) <= options.length) { e.preventDefault(); pick(Number(e.key) - 1); }
  };

  return (
    <div data-pattern="pre-action-handshake" onKeyDown={keys} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground", className)}>
      <p className="text-sm font-medium leading-5">{kind}</p>
      {children}
      <p id={qId} className="text-sm leading-5">{question}</p>
      <div role="radiogroup" aria-labelledby={qId} className="-mx-2 flex flex-col">
        {options.map((o, i) => {
          const on = at === i;
          const row = cn("flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm leading-5", on ? "bg-accent text-accent-foreground" : "text-muted-foreground");
          const num = <span aria-hidden className="w-4 shrink-0 tabular-nums">{i + 1}.</span>;
          if (o.typed) return (
            <div key={i} className={row} onClick={() => move(i)}>
              {num}
              <input ref={(el) => { refs.current[i] = el; }} role="radio" aria-checked={on} aria-label={o.label} tabIndex={on ? 0 : -1}
                value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setAt(i)} placeholder={o.label}
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-inherit" />
            </div>
          );
          return (
            <button key={i} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
              onFocus={() => setAt(i)} onMouseEnter={() => setAt(i)} onClick={() => pick(i)} className={row}>
              {num}
              <span className="flex min-w-0 flex-col">
                <span className={on ? "text-foreground" : undefined}>{o.label}</span>
                {o.detail && <span className="text-xs leading-4 text-muted-foreground">{o.detail}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-xs leading-4 text-muted-foreground">↑↓ to move · Enter to pick · Esc to say no</p>
    </div>
  );
}

/** Exactly what will run, in a quiet code block, with a one-line description under it. */
export function Command({ code, description }: { code: string; description: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <pre className="overflow-x-auto rounded-lg bg-muted px-3 py-2 font-mono text-xs leading-5"><code>{code}</code></pre>
      <p className="text-xs leading-4 text-muted-foreground">{description}</p>
    </div>
  );
}
