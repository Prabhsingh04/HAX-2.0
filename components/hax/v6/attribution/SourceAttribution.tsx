"use client";
import { Fragment, useEffect, useId, useRef, type PointerEvent, type ReactElement } from "react";
import { ChevronDown, Globe, Lock } from "@/components/hax/v6/ds/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Part, Source } from "./model";

// Source Attribution (shadcn/ui): a citation right after each claim it supports, the way Claude,
// Codex and ChatGPT cite (research on the HAX Components board, 1 Dec). The chip names the source
// ("+1" for a second) and opens to where it is and the exact passage the claim rests on, the
// cited text the Claude API returns with every citation. One control under the answer lists every
// source cited, apart from results found but not cited (ChatGPT's "View sources"). A source that
// can't be opened is still listed, with the reason. Parts with no citation are the agent's own.

function SourceCard({ s }: { s: Source }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium leading-5">{s.title}</p>
      <p className="flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Globe aria-hidden className="size-3.5 shrink-0" /><span className="truncate">{s.where}</span></p>
      {s.unavailable ? (
        <p className="flex items-start gap-1.5 text-sm leading-5 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />{s.unavailable}</p>
      ) : (
        <blockquote className="border-l-2 pl-2 text-sm leading-5 text-muted-foreground">{s.quote}</blockquote>
      )}
    </div>
  );
}

/**
 * A source preview anchored to its trigger. A mouse opens it on hover (as ChatGPT previews a
 * citation on desktop); a click, a tap, Enter or Space opens it; Escape or a click outside closes
 * it, and focus goes back to the trigger.
 */
export function SourcePopover({ sources, open, onOpenChange, children }: { sources: Source[]; open: boolean; onOpenChange: (open: boolean) => void; children: ReactElement }) {
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const later = (next: boolean, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => onOpenChange(next), ms); };
  const hover = {
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") later(true, 150); },
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") later(false, 200); },
  };
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild {...hover} onClick={(e) => { e.preventDefault(); window.clearTimeout(timer.current); onOpenChange(!open); }}>
        {children}
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="flex w-80 max-w-[calc(100vw-32px)] flex-col gap-3 p-3" onOpenAutoFocus={(e) => e.preventDefault()} {...hover}>
        {sources.map((s, i) => (
          <div key={s.id} className={cn(i > 0 && "border-t pt-3")}><SourceCard s={s} /></div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export type CitedAnswerProps = {
  parts: Part[];
  sources: Source[];
  /** The open citation: its part's index. */
  open: number | null;
  onOpenChange: (i: number | null) => void;
  className?: string;
};

// the answer, with a chip after each cited part
export function CitedAnswer({ parts, sources, open, onOpenChange, className }: CitedAnswerProps) {
  const byId = Object.fromEntries(sources.map((s) => [s.id, s]));
  return (
    // a div, not a p: the citation popover renders in place and holds paragraphs
    <div data-pattern="source-attribution" className={cn("text-sm leading-6", className)}>
      {parts.map((part, i) => {
        const cited = (part.cite ?? []).map((id) => byId[id]).filter(Boolean);
        return (
          <Fragment key={i}>
            {part.text}
            {cited.length > 0 && (
              <SourcePopover sources={cited} open={open === i} onOpenChange={(o) => onOpenChange(o ? i : open === i ? null : open)}>
                <button
                  type="button"
                  aria-label={`Source${cited.length > 1 ? "s" : ""}: ${cited.map((s) => s.title + (s.unavailable ? " (can't be opened)" : "")).join(", ")}`}
                  className={cn(
                    "ml-1 inline-flex h-5 max-w-[11rem] items-center gap-1 rounded-md border bg-muted px-1.5 align-[1px] text-[11px] font-medium leading-none text-muted-foreground hover:text-foreground data-[state=open]:border-foreground/40 data-[state=open]:text-foreground",
                    cited.some((s) => s.unavailable) && "border-dashed",
                  )}
                >
                  <span className="truncate">{cited[0].short}</span>
                  {cited.length > 1 && <span className="shrink-0">+{cited.length - 1}</span>}
                </button>
              </SourcePopover>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

export type SourcesListProps = {
  sources: Source[];
  /** Found but not cited. */
  other?: { title: string; where: string }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The source whose preview is open. */
  preview: string | null;
  onPreviewChange: (id: string | null) => void;
};

// every source cited, in one place, apart from what was found but not used
export function SourcesList({ sources, other = [], open, onOpenChange, preview, onPreviewChange }: SourcesListProps) {
  const list = useId();
  return (
    <div className="flex flex-col gap-1">
      <button type="button" aria-expanded={open} aria-controls={list} onClick={() => onOpenChange(!open)} className="-mx-1.5 flex w-fit items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium leading-4 text-muted-foreground hover:bg-muted hover:text-foreground">
        {sources.length} {sources.length === 1 ? "source" : "sources"}
        <ChevronDown aria-hidden className={cn("size-3.5 motion-safe:transition-transform", open && "rotate-180")} />
      </button>
      {/* the wrapper carries `hidden` and no display class, so nothing overrides it */}
      <div id={list} hidden={!open}>
        {open && (
          <div className="flex flex-col gap-3 rounded-lg border p-2">
            <div className="flex flex-col">
              <p className="px-2 py-1 text-xs font-medium leading-4 text-muted-foreground">Cited</p>
              <ol className="flex flex-col">
                {sources.map((s, i) => (
                  <li key={s.id}>
                    <SourcePopover sources={[s]} open={preview === s.id} onOpenChange={(o) => onPreviewChange(o ? s.id : preview === s.id ? null : preview)}>
                      <button type="button" className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted data-[state=open]:bg-muted">
                        <span className="w-3 shrink-0 text-xs leading-5 tabular-nums text-muted-foreground">{i + 1}</span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className={cn("text-sm leading-5", s.unavailable && "text-muted-foreground")}>{s.title}</span>
                          <span className="truncate text-xs leading-4 text-muted-foreground">{s.unavailable ? "Can't be opened" : s.where}</span>
                        </span>
                      </button>
                    </SourcePopover>
                  </li>
                ))}
              </ol>
            </div>
            {other.length > 0 && (
              <div className="flex flex-col border-t pt-2">
                <p className="px-2 py-1 text-xs font-medium leading-4 text-muted-foreground">Found, not cited</p>
                <ul className="flex flex-col">
                  {other.map((o) => (
                    <li key={o.where} className="flex flex-col px-2 py-1.5 pl-7">
                      <span className="text-sm leading-5 text-muted-foreground">{o.title}</span>
                      <span className="truncate text-xs leading-4 text-muted-foreground">{o.where}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

