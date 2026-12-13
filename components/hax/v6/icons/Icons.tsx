"use client";
import { useId } from "react";
import { Eye, Lock, Pause, PencilLine, Play, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ACTS, DOC, PEOPLE, type Act, type World } from "./model";

// Icons (shadcn/ui): familiar icons that show where AI is present and what it's doing now. Zoom's AI
// Companion and Google Meet's note-taking show everyone in the meeting an icon while the AI is on;
// operating systems show a dot while the microphone is in use; docs show who's in them and where their
// cursor is. Here: Atlas's own mark wherever it's present, a small second icon for what it's doing
// (reading, editing, paused), always with words; shown to everyone in the doc; one click to see who it
// works for and pause it; and motion only while it's active, which people can turn off. Research and
// spec on the HAX Components board (8 Dec).

const BADGE: Record<Act, typeof Eye | null> = { idle: null, reading: Eye, editing: PencilLine, paused: Pause };
const active = (a: Act) => a === "reading" || a === "editing";

/** The agent's mark, plus a small icon for what it's doing. Decorative: words always go with it. */
export function Presence({ act, animate, size = 24 }: { act: Act; animate: boolean; size?: 24 | 40 }) {
  const I = BADGE[act];
  return (
    <span data-presence={act} className="relative inline-flex shrink-0">
      <AgentMark agent={AGENTS.atlas} size={size} status={active(act) && animate ? "working" : "idle"} />
      {I && <span aria-hidden className="absolute -bottom-1 -right-1 inline-flex size-4 items-center justify-center rounded-full border-2 border-background bg-foreground text-background"><I className="size-2.5" /></span>}
    </span>
  );
}

function Initials({ initials }: { initials: string }) {
  return <span aria-hidden className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-background bg-muted text-[10px] font-semibold text-muted-foreground">{initials}</span>;
}

type Acts = { onPause: () => void; onResume: () => void };

/** Chat: where Atlas is, and what it's doing there, with pause beside it. */
export function IconsChat({ w, onPause, onResume, onOpen }: { w: World; onOpen: () => void } & Acts) {
  return (
    <div data-pattern="icons" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <Presence act={w.act} animate={w.animate} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span data-act-word className="text-xs leading-4 text-muted-foreground">{w.act === "idle" ? "Ready" : `${ACTS[w.act].word} · ${DOC}`}</span>
      </div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">Tighten the Risks section of the launch plan.</p>
      <p className="text-sm leading-5">{w.act === "idle" ? "Done. I can pick this up again whenever you ask." : w.act === "paused" ? "Paused. I'll pick up where I stopped when you resume." : w.act === "reading" ? "Reading the plan first, then I'll edit Risks." : "Editing Risks now. My changes are marked in the doc."}</p>
      <section aria-label="Where Atlas is" className="flex flex-col gap-2 rounded-lg border p-3">
        <p className="text-xs font-medium leading-4 text-muted-foreground">Where Atlas is</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Presence act={w.act} animate={w.animate} />
          <span className="flex min-w-0 flex-col">
            <span className="text-sm leading-5">{DOC}</span>
            <span className="text-xs leading-4 text-muted-foreground">{ACTS[w.act].word}. Everyone in the doc sees this.</span>
          </span>
          <span className="ml-auto flex flex-wrap gap-2">
            {w.act === "paused" ? (
              <Button type="button" size="sm" variant="outline" data-action="resume" onClick={onResume}><Play aria-hidden />Resume</Button>
            ) : (
              <Button type="button" size="sm" variant="outline" data-action="pause" disabled={w.act === "idle"} onClick={onPause}><Pause aria-hidden />Pause</Button>
            )}
            <Button type="button" size="sm" variant="ghost" data-action="open-doc" onClick={onOpen}>Open doc</Button>
          </span>
        </div>
      </section>
    </div>
  );
}

/** Shared UI: the doc's presence row shows Atlas to everyone, with its own mark and what it's doing. */
export function IconsDoc({ w, onToggle, onPause, onResume }: { w: World; onToggle: () => void } & Acts) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="icons" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-t`} data-doc-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{w.tabTitle && active(w.act) && <span aria-hidden>● </span>}{DOC}{w.tabTitle && active(w.act) && <span className="sr-only"> (Atlas is working)</span>}</p>
        <div className="flex items-center gap-2">
          <span className="flex -space-x-1.5" aria-label={`In this doc: ${PEOPLE.map((p) => p.name).join(", ")}`} role="img">{PEOPLE.map((p) => <Initials key={p.initials} initials={p.initials} />)}</span>
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 rounded-full pl-1 pr-2.5 [&_[data-mark]_svg]:!size-6" aria-expanded={w.open} aria-controls={`${uid}-d`} data-action="presence" onClick={onToggle}>
            <Presence act={w.act} animate={w.animate} />
            <span className="text-xs">Atlas · {ACTS[w.act].word}</span>
          </Button>
        </div>
      </div>
      {w.open && (
        <div id={`${uid}-d`} data-details className="flex flex-col gap-2 rounded-lg border p-3">
          <p className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge><span className="text-xs font-normal leading-4 text-muted-foreground">Maya Chen&apos;s assistant</span></p>
          <p className="text-sm leading-5">{ACTS[w.act].line}</p>
          <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Everyone in this doc sees this icon.</p>
          <div className="flex flex-wrap gap-2">
            {w.act === "paused"
              ? <Button type="button" size="sm" variant="outline" data-action="resume" onClick={onResume}><Play aria-hidden />Resume Atlas</Button>
              : <Button type="button" size="sm" variant="outline" data-action="pause" disabled={w.act === "idle"} onClick={onPause}><Pause aria-hidden />Pause Atlas</Button>}
          </div>
          <p className="text-xs leading-4 text-muted-foreground">Only Maya can pause or resume her assistant. Others can ask her.</p>
        </div>
      )}
      <div className="flex flex-col gap-1.5 border-t pt-3 text-sm leading-5">
        <p className="font-medium">Risks</p>
        {w.act === "editing" ? (
          <p className="relative mt-4 rounded-sm bg-muted/60 px-1">
            <span className="absolute -top-4 left-1 inline-flex items-center gap-1 rounded-sm bg-foreground px-1 text-[10px] leading-4 text-background"><PencilLine aria-hidden className="size-2.5" />Atlas, for Maya</span>
            EU card payments could slip the launch by a week; Priya owns the fix, due Wednesday.
          </p>
        ) : <p>EU payments might be late, which could be a problem for the launch.</p>}
        <p className="text-muted-foreground">Mobile checkout fails on retry for some cards.</p>
      </div>
    </Card>
  );
}

/** Settings panel: what others always see, motion, and the tab marker. */
export function IconsSettings({ w, onAnimate, onTab }: { w: World; onAnimate: (v: boolean) => void; onTab: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="icons" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Atlas&apos;s presence</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Others see when Atlas is in a doc</span><span className="text-xs leading-4 text-muted-foreground">Its mark, and what it&apos;s doing. Set by Acme IT; can&apos;t be turned off.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always on</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-a`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Animate the icon while Atlas works</span><span className="text-xs leading-4 text-muted-foreground">A turning ring. Off: the small icon and words only.</span></label>
        <Switch id={`${uid}-a`} data-setting="animate" checked={w.animate} onCheckedChange={onAnimate} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-t`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Mark the doc&apos;s title while Atlas works</span><span className="text-xs leading-4 text-muted-foreground">A dot before the title, so you see it from another tab.</span></label>
        <Switch id={`${uid}-t`} data-setting="tab" checked={w.tabTitle} onCheckedChange={onTab} />
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-xs font-medium leading-4">What the icons mean</p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(Object.keys(ACTS) as Act[]).map((a) => (
            <li key={a} className="flex items-center gap-2 text-sm leading-5"><Presence act={a} animate={false} /><span>{a === "idle" ? "Here, not doing anything" : ACTS[a].word}</span></li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
