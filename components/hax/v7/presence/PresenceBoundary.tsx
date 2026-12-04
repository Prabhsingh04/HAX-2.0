"use client";
import { useRef, type ReactNode } from "react";
import { Activity, Check, ChevronDown, CircleCheck, Eye, FileText, Globe, Hand, Pause, Pencil, Play, Search, Sparkle, Square, Terminal, Zap, type LucideIcon } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/hax/v7/vendor/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ago, current, fmt, MODE_ORDER, MODES, phase, type Action, type Agent, type Kind, type Mode } from "@/components/hax/v7/presence/model";

// Presence Boundary (shadcn/ui): what an agent is doing right now, and what it may do, in one strip.
//  · The live line says what it is doing ("Searching checkout-api logs…"), with Stop right on it,
//    the way Claude, Claude Code and Codex show work between chat turns. Stopped, it offers Resume.
//  · When its next step is a change it may not make on its own, the line turns into the ask:
//    Allow, Allow and don't ask again (an explicit widening), or Deny.
//  · Under it, the boundary: what it looks at, kept apart from what it changes and whether it asks
//    first. The item the current step uses is the one in full colour, so the person can see the work
//    stay inside the boundary. The mode menu narrows at once; a wider mode needs an explicit yes.

const KIND_ICON: Record<Kind, LucideIcon> = { think: Sparkle, read: FileText, search: Search, tool: Activity, browse: Globe, edit: Pencil, run: Terminal };
const MODE_ICON: Record<Mode, LucideIcon> = { read: Eye, ask: Hand, auto: Zap };

export type PresenceBoundaryProps = {
  agent: Agent;
  /** The current simulated second, for "just now" and "2m ago". */
  sec: number;
  dispatch: (action: Action) => void;
  /** Shared UI: the agent's name on top, one strip per agent. */
  named?: boolean;
  className?: string;
};

export function PresenceBoundary({ agent: a, sec, dispatch, named, className }: PresenceBoundaryProps) {
  const root = useRef<HTMLElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const p = phase(a);
  const s = current(a);
  const running = p === "working" || p === "observing" || p === "acting";
  const who = named ? ` ${a.name}` : "";

  // a click that removes its own button (Stop, Allow, Deny…) keeps focus in the strip
  const send = (action: Action) => {
    dispatch(action);
    requestAnimationFrame(() => {
      if (root.current && !root.current.contains(document.activeElement)) (control.current ?? menu.current)?.focus();
    });
  };
  const id = a.id;

  const Icon = p === "waiting" ? Hand : p === "stopped" ? Pause : p === "idle" ? CircleCheck : KIND_ICON[s!.kind];
  const line =
    p === "waiting" ? "Waiting for you"
    : p === "stopped" ? "Stopped. Nothing new will start."
    : p === "idle" ? (a.denied ? `Done, without ${a.denied}` : "Done")
    : s!.text;
  const meta =
    p === "stopped" ? `${a.stopped!.by === "You" ? "You" : a.stopped!.by} stopped it ${ago(sec - a.stopped!.at)} · Next: ${s?.text ?? ""}`
    : p === "idle" ? `Worked for ${fmt(a.elapsed)}`
    : p === "acting" ? `${fmt(a.elapsed)} · ${a.allowed ? "You allowed this change" : "Changing on its own"}`
    : p === "waiting" ? null
    : fmt(a.elapsed);
  // the latest stop, resume or change of mode, and who made it; a stop already says so on the line
  const last = a.changes[0] && !(p === "stopped" && a.changes[0].text === "stopped it") ? a.changes[0] : undefined;

  return (
    <section
      ref={root}
      data-pattern="presence-boundary"
      aria-label={`${a.name}: what it is doing and what it may do`}
      className={cn("flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", className)}
    >
      {/* 1 · the live line, with Stop right on it */}
      <div className="flex flex-col gap-3 px-4 py-3">
        {named && <p className="text-sm font-semibold leading-5">{a.name}</p>}
        <div className="flex items-start gap-3">
          <Icon
            aria-hidden
            className={cn(
              "mt-0.5 size-4 shrink-0",
              p === "waiting" ? "text-warning" : p === "idle" ? "text-success" : "text-muted-foreground",
              running && "motion-safe:animate-pulse",
            )}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className={cn("text-sm leading-5", (p === "waiting" || p === "stopped") && "font-medium")}>{line}</p>
            {meta && <p className="text-xs leading-4 text-muted-foreground">{meta}</p>}
          </div>
          {running && (
            <Button ref={control} type="button" size="sm" variant="outline" aria-label={`Stop${who}`} onClick={() => send({ type: "stop", agent: id })}>
              <Square aria-hidden className="fill-current" />Stop
            </Button>
          )}
          {p === "stopped" && (
            <Button ref={control} type="button" size="sm" aria-label={`Resume${who}`} onClick={() => send({ type: "resume", agent: id })}>
              <Play aria-hidden />Resume
            </Button>
          )}
        </div>

        {/* the ask, in place of the line: a change outside what it may do on its own */}
        {p === "waiting" && s && (
          <div className="flex flex-col gap-3 pl-7">
            <p className="text-sm leading-5">{s.ask}</p>
            {a.pending === "blocked" && <p className="text-xs leading-4 text-muted-foreground">It&apos;s set to Read only, so it can&apos;t make this change without you.</p>}
            <div role="group" aria-label={`Answer${who}`} className="flex flex-wrap gap-2">
              {a.pending === "ask" ? (
                <>
                  <Button ref={control} type="button" size="sm" onClick={() => send({ type: "allow", agent: id })}>Allow</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => send({ type: "allowAlways", agent: id })}>Allow, don&apos;t ask again</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => send({ type: "deny", agent: id })}>Deny</Button>
                </>
              ) : (
                <>
                  <Button ref={control} type="button" size="sm" onClick={() => send({ type: "allow", agent: id })}>Allow this change</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => send({ type: "deny", agent: id })}>Keep read only</Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2 · the boundary: what it looks at, apart from what it changes and whether it asks first */}
      <div className="flex flex-col gap-3 border-t bg-muted/40 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <dl className="m-0 grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs leading-4">
            <dt className="text-muted-foreground">Looks at</dt>
            <dd className="m-0"><Items items={a.scope.looks} using={p === "observing" ? s?.uses : undefined} /></dd>
            <dt className="text-muted-foreground">Changes</dt>
            <dd className="m-0">
              {a.mode === "read" || a.scope.changes.length === 0 ? (
                <span className="text-muted-foreground">Nothing</span>
              ) : (
                <>
                  <Items items={a.scope.changes} using={p === "acting" || p === "waiting" ? s?.uses : undefined} />
                  <span className="text-muted-foreground">{a.mode === "ask" ? ", asks you first" : ", without asking"}</span>
                </>
              )}
            </dd>
          </dl>
          {last && <p className="text-xs leading-4 text-muted-foreground">{last.by} {last.text} · {ago(sec - last.at)}</p>}
        </div>

        {a.scope.changes.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button ref={menu} type="button" size="sm" variant="outline" className="self-start" aria-label={`What${who || " it"} may do: ${MODES[a.mode].label}`}>
                <ModeIcon mode={a.mode} />{MODES[a.mode].label}<ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-64">
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">What it may do</DropdownMenuLabel>
              {MODE_ORDER.map((m) => (
                <DropdownMenuItem key={m} role="menuitemradio" aria-checked={a.mode === m} className="items-start" onSelect={() => send({ type: "pickMode", agent: id, mode: m })}>
                  <ModeIcon mode={m} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-medium">{MODES[m].label}</span>
                    <span className="text-xs leading-4 text-muted-foreground">{MODES[m].menu}</span>
                  </span>
                  {a.mode === m && <Check aria-hidden />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <p className="flex items-center gap-1.5 self-start text-xs font-medium leading-4 text-muted-foreground [&>svg]:size-3.5"><ModeIcon mode="read" />Read only</p>
        )}
      </div>

      {/* 3 · widening is never one click: it says what changes and waits for a yes */}
      {a.confirm && (
        <div role="group" aria-label={`Confirm wider access${who}`} className="flex flex-col gap-3 border-t px-4 py-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium leading-5">{a.confirm === "auto" ? "Let it act without asking?" : "Let it make changes?"}</p>
            <p className="text-xs leading-4 text-muted-foreground">
              {a.confirm === "auto"
                ? `It will ${a.scope.does ?? "make changes"} without checking with you first. You can stop it at any time.`
                : `It may ${a.scope.does ?? "make changes"}, and asks you before each change.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => send({ type: "confirmMode", agent: id })}>{a.confirm === "auto" ? "Let it act" : "Allow changes"}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => send({ type: "cancelMode", agent: id })}>Cancel</Button>
          </div>
        </div>
      )}
    </section>
  );
}

function ModeIcon({ mode }: { mode: Mode }) {
  const I = MODE_ICON[mode];
  return <I aria-hidden />;
}

// the boundary's items; the one the current step uses is in full colour
function Items({ items, using }: { items: string[]; using?: string }) {
  const out: ReactNode[] = [];
  items.forEach((it, i) => {
    if (i) out.push(<span key={`s${i}`} className="text-muted-foreground"><span aria-hidden> · </span><span className="sr-only">, </span></span>);
    out.push(<span key={it} className={it === using ? "font-medium text-foreground" : "text-muted-foreground"}>{it}{it === using && <span className="sr-only"> (in use now)</span>}</span>);
  });
  return <>{out}</>;
}
