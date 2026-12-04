"use client";
import { useId, type ReactNode } from "react";
import { Lock } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { cn } from "@/lib/utils";
import { AUTHORS, type Author, type Para } from "@/components/hax/v7/co-editing-surface/model";

// Co-Editing Surface (shadcn/ui): one document a person and several agents write together. Agent
// tools keep writers apart (Claude Code agent teams advise one owner per file; Codex gives each task
// its own worktree) or let the agent rewrite the whole piece (ChatGPT canvas without a selection).
// Here each section shows who holds it, and only its holder writes in it. The person can take over
// an agent's section, which stops the agent there, and hand it back with their text kept: the agent
// writes around it, never over it. An agent that wants to change a section it doesn't hold suggests
// the change. Every paragraph keeps its author. Research and spec on the HAX Components board (3 Dec).

export function AuthorMark({ by, className }: { by: Author; className?: string }) {
  return (
    <span title={AUTHORS[by].name} className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold leading-none", by === "you" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", className)}>
      <span aria-hidden>{AUTHORS[by].initials}</span><span className="sr-only">{AUTHORS[by].name}: </span>
    </span>
  );
}

export function HolderBadge({ holder, writing }: { holder: Author; writing?: boolean }) {
  return (
    <Badge variant={holder === "you" ? "default" : "secondary"}>
      {writing && <Spinner aria-hidden role="presentation" />}
      {holder === "you" ? "You" : AUTHORS[holder].name}{writing ? " · writing" : ""}
    </Badge>
  );
}

export type SectionProps = {
  title: string;
  holder: Author;
  writing?: boolean;
  paras: Para[];
  showAuthors: boolean;
  /** "Take over" or "Hand back to …", for the section's controls. */
  action?: ReactNode;
  children?: ReactNode;
};

// one section: its holder, its paragraphs with their authors, and what the person can do there
export function DocSection({ title, holder, writing, paras, showAuthors, action, children }: SectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-h`} data-section={title} className="flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h4 id={`${id}-h`} className="text-sm font-semibold leading-5">{title}</h4>
          <HolderBadge holder={holder} writing={writing} />
        </div>
        {action}
      </div>
      {paras.map((p) => (
        <div key={p.id} className="flex items-start gap-2">
          {showAuthors && <AuthorMark by={p.by} className="mt-0.5" />}
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm leading-6">{p.text}</p>
            {p.note && <p className="text-xs leading-4 text-muted-foreground">{p.note}</p>}
            {p.kept && <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3" />Your text. The {holder === "you" ? "agent" : AUTHORS[holder].name.toLowerCase()} writes around it, not over it.</p>}
          </div>
        </div>
      ))}
      {writing && <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-3.5" />{AUTHORS[holder].name} is writing the rest of this section…</p>}
      {children}
    </section>
  );
}

export function TakeOver({ agent, onClick }: { agent: Author; onClick: () => void }) {
  return <Button type="button" size="sm" variant="ghost" data-action="take" onClick={onClick} aria-label={`Take over from the ${AUTHORS[agent].name.toLowerCase()}`}>Take over</Button>;
}
