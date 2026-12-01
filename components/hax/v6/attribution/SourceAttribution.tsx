"use client";
import { Fragment, useEffect, useId, useRef, useState, type PointerEvent, type ReactElement } from "react";
import { ChevronDown, FileCode, FileDiff, LayoutDashboard, Link2, Lock, ScrollText, type LucideIcon } from "@/components/hax/v6/ds/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Source Attribution (shadcn/ui): citation pills right after the part of a claim they support,
// a preview of each source on hover or tap, and a "n sources" list below, where every source
// opens the same preview. A source that can't be opened is still listed, with the reason.
// Grounded in the 27 Nov research: Claude's inline citations (Anthropic requires them to be
// visible and clickable wherever they're shown), Claude Code's "Sources:" list and file:line
// links, and AI Elements' InlineCitation (a pill with the source name and "+n", previewed on hover)
// with its collapsible Sources list.

export type Source = {
  id: string;
  /** Full name: "payments-svc error logs". */
  title: string;
  /** Short name on the citation pill: "error logs". */
  short: string;
  kind: "Logs" | "Config" | "Diff" | "Dashboard";
  /** Where in it: a time range, a deploy, a service. */
  where: string;
  /** What it shows, in one sentence. */
  shows: string;
  /** Why it can't be opened, when it can't. */
  unavailable?: string;
};

/** A claim in parts; a part with `cite` gets a pill after it. */
export type ClaimPart = { text: string; cite?: string[] };

const ICON: Record<Source["kind"], LucideIcon> = { Logs: ScrollText, Config: FileCode, Diff: FileDiff, Dashboard: LayoutDashboard };

function SourceCard({ s }: { s: Source }) {
  const Icon = ICON[s.kind];
  return (
    <div className="flex flex-col gap-1">
      <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Icon aria-hidden className="size-3.5 shrink-0" />{s.kind} · {s.where}</p>
      <p className="text-sm font-medium leading-5">{s.title}</p>
      {s.unavailable ? (
        <p className="flex items-start gap-1.5 text-sm leading-5 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />{s.unavailable}</p>
      ) : (
        <p className="border-l-2 pl-2 text-sm leading-5 text-muted-foreground">{s.shows}</p>
      )}
    </div>
  );
}

/**
 * A source preview anchored to its trigger. A mouse opens it on hover; a click, a tap, Enter or
 * Space opens it; Escape or a click outside closes it. Controlled when `open` is passed.
 */
export function SourcePopover({ sources, open: openProp, onOpenChange, children }: { sources: Source[]; open?: boolean; onOpenChange?: (open: boolean) => void; children: ReactElement }) {
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const set = (next: boolean) => { if (openProp === undefined) setOpenState(next); onOpenChange?.(next); };
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const later = (next: boolean, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => set(next), ms); };
  const hover = {
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") later(true, 150); },
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") later(false, 200); },
  };
  return (
    <Popover open={open} onOpenChange={set}>
      <PopoverTrigger asChild {...hover} onClick={(e) => { e.preventDefault(); window.clearTimeout(timer.current); set(true); }}>
        {children}
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-72 flex-col gap-3 p-3" onOpenAutoFocus={(e) => e.preventDefault()} {...hover}>
        {sources.map((s, i) => (
          <div key={s.id} className={cn(i > 0 && "border-t pt-3")}><SourceCard s={s} /></div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** One row of a sources list: number, kind, name and where; it opens the source's preview. */
export function SourceRow({ s, n, open, onOpenChange }: { s: Source; n?: number; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const Icon = ICON[s.kind];
  return (
    <SourcePopover sources={[s]} open={open} onOpenChange={onOpenChange}>
      <button type="button" className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm leading-5 hover:bg-muted data-[state=open]:bg-muted">
        {n !== undefined && <span className="w-3 shrink-0 text-xs tabular-nums text-muted-foreground">{n}</span>}
        <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className={cn("min-w-0 flex-1 truncate", s.unavailable && "text-muted-foreground")}>{s.title}</span>
        <span className="shrink-0 text-xs leading-4 text-muted-foreground">{s.unavailable ? "Unavailable" : s.where}</span>
      </button>
    </SourcePopover>
  );
}

export type SourceAttributionProps = {
  claim: ClaimPart[];
  sources: Source[];
  listOpen: boolean;
  onListOpenChange: (open: boolean) => void;
  /** Which preview is open: "pill-<part index>" or "list-<source id>". */
  preview: string | null;
  onPreviewChange: (key: string | null) => void;
  className?: string;
};

export function SourceAttribution({ claim, sources, listOpen, onListOpenChange, preview, onPreviewChange, className }: SourceAttributionProps) {
  const list = useId();
  const byId = Object.fromEntries(sources.map((s) => [s.id, s]));
  const control = (key: string) => ({ open: preview === key, onOpenChange: (o: boolean) => onPreviewChange(o ? key : preview === key ? null : preview) });
  return (
    <div data-pattern="source-attribution" className={cn("flex flex-col gap-2", className)}>
      <div className="text-sm leading-6">
        {claim.map((part, i) => {
          const cited = (part.cite ?? []).map((id) => byId[id]).filter(Boolean);
          return (
            <Fragment key={i}>
              {part.text}
              {cited.length > 0 && (
                <SourcePopover sources={cited} {...control(`pill-${i}`)}>
                  <button
                    type="button"
                    aria-label={`Sources: ${cited.map((s) => s.title + (s.unavailable ? " (unavailable)" : "")).join(", ")}`}
                    className={cn(
                      "ml-1 inline-flex h-5 items-center gap-0.5 rounded-full border bg-muted px-2 align-[1px] text-[11px] font-medium leading-none text-muted-foreground hover:bg-accent hover:text-foreground data-[state=open]:border-foreground/30 data-[state=open]:text-foreground",
                      cited.some((s) => s.unavailable) && "border-dashed",
                    )}
                  >
                    {cited[0].short}
                    {cited.length > 1 && <span>+{cited.length - 1}</span>}
                  </button>
                </SourcePopover>
              )}
            </Fragment>
          );
        })}
      </div>
      <button type="button" aria-expanded={listOpen} aria-controls={list} onClick={() => onListOpenChange(!listOpen)} className="-mx-1 flex w-fit items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-medium leading-4 text-muted-foreground hover:text-foreground">
        <Link2 aria-hidden className="size-3.5" />
        {sources.length} sources
        <ChevronDown aria-hidden className={cn("size-3.5 motion-safe:transition-transform", listOpen && "rotate-180")} />
      </button>
      {/* the hidden wrapper carries no display class, so `hidden` isn't overridden by flex */}
      <div id={list} hidden={!listOpen}>
        {listOpen && (
          <ol className="-mx-2 flex flex-col">
            {sources.map((s, i) => (
              <li key={s.id}><SourceRow s={s} n={i + 1} {...control(`list-${s.id}`)} /></li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

/** The same attribution as a peer agent receives it: the claim, what each part rests on, and each source's state. */
export function attributionMessage(claim: ClaimPart[], sources: Source[], from: string, to: string[]) {
  return {
    from,
    to,
    claim: claim.map((p) => p.text).join("").trim(),
    supports: claim.filter((p) => p.cite?.length).map((p) => ({ text: p.text.replace(/^[\s,]+|[\s,.]+$/g, ""), sources: p.cite })),
    sources: sources.map((s) => ({
      id: s.id,
      title: s.title,
      kind: s.kind.toLowerCase(),
      where: s.where,
      status: s.unavailable ? "unavailable" : "available",
      ...(s.unavailable ? { reason: s.unavailable } : { shows: s.shows }),
    })),
  };
}
