"use client";
import { useId } from "react";
import { ArrowRight, CalendarDays, Check, Clock, Eye, Lightbulb, RotateCcw, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ATTENDEES, FOCUS, FROM, NOTICED, OFFER, REASONS, WHY, type Reason, type World } from "./model";

// Proactive Suggestions (shadcn/ui): help offered unasked, when something in the person's work calls for
// it. Gmail nudges about mail you haven't answered; ChatGPT Pulse brings a short set of updates each
// morning and asks for feedback on each; calendars flag clashes, and focus modes hold notifications.
// Here: Atlas says what it noticed and why it's telling Maya; offers one change, previewed, and does
// nothing until she accepts; says before it updates other people, and can undo; holds suggestions during
// focus time; learns from "not useful"; and only Maya sees it. Research and spec on the HAX Components
// board (8 Dec).

export type ChatActs = { onPreview: () => void; onBack: () => void; onMove: () => void; onUndo: () => void; onLater: () => void; onNotUseful: () => void; onReason: (r: Reason) => void; onShow: () => void };

/** Chat: what Atlas noticed, why, one offer, and ways to say no. */
export function ProactiveChat({ w, a }: { w: World; a: ChatActs }) {
  const uid = useId();
  const off = !w.on || w.clashesOff || !w.sources.calendar;
  return (
    <div data-pattern="proactive-suggestions" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        {w.step === "held" && <Badge variant="outline" className="ml-auto"><Clock aria-hidden />{FOCUS}</Badge>}
      </div>

      {w.step === "held" && (
        <div className="flex flex-col items-start gap-2 rounded-lg border p-3">
          <p className="text-sm leading-5">1 suggestion is waiting until your focus time ends at 11:00. Nothing urgent.</p>
          <Button type="button" size="sm" variant="outline" data-action="show" onClick={a.onShow}>Show it now</Button>
        </div>
      )}

      {off && (w.step === "noticed" || w.step === "preview") && (
        <p data-none className="text-sm leading-5 text-muted-foreground">{!w.on ? "Proactive suggestions are off. Atlas only helps when you ask." : !w.sources.calendar ? "Atlas isn't looking at your calendar, so it won't suggest anything about meetings." : "You turned off suggestions about meeting clashes. Turn them back on in Settings."}</p>
      )}

      {!off && w.step === "noticed" && (
        <section aria-labelledby={`${uid}-n`} data-card className="flex flex-col gap-2.5 rounded-lg border p-3">
          <h4 id={`${uid}-n`} data-notice tabIndex={-1} className="flex items-center gap-1.5 text-xs font-medium leading-4 text-muted-foreground outline-offset-2"><CalendarDays aria-hidden className="size-3.5" />Atlas noticed, from your calendar</h4>
          <p className="text-sm leading-5">{NOTICED}</p>
          <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Lightbulb aria-hidden className="mt-px size-3.5 shrink-0" />Why you&apos;re seeing this: {WHY}</p>
          <p className="text-sm font-medium leading-5">{OFFER}</p>
          {!w.askWhy ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" data-action="preview" onClick={a.onPreview}><Eye aria-hidden />Preview the change</Button>
              <Button type="button" size="sm" variant="outline" data-action="later" onClick={a.onLater}>Not now</Button>
              <Button type="button" size="sm" variant="ghost" data-action="not-useful" onClick={a.onNotUseful}>Not useful</Button>
            </div>
          ) : (
            <div role="group" aria-labelledby={`${uid}-r`} className="flex flex-col gap-1.5">
              <p id={`${uid}-r`} className="text-xs font-medium leading-4">What was wrong with it?</p>
              <div className="flex flex-wrap gap-2">{REASONS.map((r) => <Button key={r} type="button" size="sm" variant="outline" data-reason={r} onClick={() => a.onReason(r)}>{r}</Button>)}</div>
            </div>
          )}
        </section>
      )}

      {!off && w.step === "preview" && (
        <section aria-labelledby={`${uid}-p`} className="flex flex-col gap-2.5 rounded-lg border p-3">
          <h4 id={`${uid}-p`} data-preview-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">Starter launch review</h4>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-5">
            <span className="text-muted-foreground line-through"><span className="sr-only">From </span>{FROM.when}</span>
            <ArrowRight aria-hidden className="size-4 text-muted-foreground" />
            <span className="font-medium"><span className="sr-only">to </span>{FROM.to}</span>
          </p>
          <ul aria-label="Attendees" className="flex flex-col gap-1">
            {ATTENDEES.map((n) => <li key={n} className="flex items-center gap-1.5 text-sm leading-5"><Check aria-hidden className="size-3.5 text-success" />{n}<span className="text-xs text-muted-foreground">free</span></li>)}
          </ul>
          <p className="flex items-start gap-1.5 rounded-md bg-muted px-2 py-1.5 text-xs leading-4"><Users aria-hidden className="mt-px size-3.5 shrink-0" />Moving it sends an updated invite to all 4 people.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" data-action="move" onClick={a.onMove}>Move and send update</Button>
            <Button type="button" size="sm" variant="outline" data-action="back" onClick={a.onBack}>Back</Button>
          </div>
        </section>
      )}

      {(w.step === "done" || w.step === "undone" || w.step === "declined") && (
        <div className="flex flex-col items-start gap-2">
          <p data-outcome tabIndex={-1} className="text-sm leading-5 outline-offset-2">
            {w.step === "done" ? `Moved to ${FROM.to}. An updated invite went to 4 people.`
              : w.step === "undone" ? "Moved back to Thursday, 14:00. Another update went to the 4 people."
              : w.reason === "Wrong time to ask" ? "Thanks. Atlas will bring suggestions like this at a quieter time of day."
              : w.reason ? "Thanks. Atlas won't suggest fixes for meeting clashes. You can turn this back on in Settings."
              : "OK. Atlas will leave it. The clash is still on your calendar."}
          </p>
          {w.step === "done" && <Button type="button" size="sm" variant="outline" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>}
        </div>
      )}
    </div>
  );
}

/** Shared UI: attendees see only the event, and a change if Maya makes one. */
export function ProactiveShared({ w }: { w: World }) {
  const uid = useId();
  const moved = w.step === "done";
  return (
    <Card size="sm" data-pattern="proactive-suggestions" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Starter launch review</p>
        <p className="text-xs leading-4 text-muted-foreground">As Jordan Lee sees it</p>
      </div>
      <div className="flex flex-col gap-1 border-t pt-3">
        <p className="flex items-center gap-1.5 text-sm leading-5"><CalendarDays aria-hidden className="size-4 text-muted-foreground" />{moved ? FROM.to : FROM.when}</p>
        <p className="text-xs leading-4 text-muted-foreground">Organizer: Maya Chen · {ATTENDEES.length} people</p>
        {moved && <p className="flex flex-wrap items-center gap-x-1.5 text-xs leading-4"><Badge variant="outline">Updated</Badge>Moved by Maya Chen, with Atlas, from Thursday 14:00.</p>}
        {!moved && <p className="text-xs leading-4 text-muted-foreground">Also at this time: EU payments sync (Priya Shah).</p>}
      </div>
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Eye aria-hidden className="mt-px size-3.5 shrink-0" />Only Maya, the organizer, got Atlas&apos;s suggestion. Others see a change only if she makes it.</p>
    </Card>
  );
}

/** Settings panel: on or off, what Atlas looks at, focus time, and topics turned off. */
export function ProactiveSettings({ w, onOn, onSource, onFocus, onClashes }: { w: World; onOn: (v: boolean) => void; onSource: (k: keyof World["sources"], v: boolean) => void; onFocus: (v: World["focus"]) => void; onClashes: () => void }) {
  const uid = useId();
  const SRC: { k: keyof World["sources"]; label: string }[] = [{ k: "calendar", label: "Calendar" }, { k: "mail", label: "Mail" }, { k: "jira", label: "Jira" }];
  return (
    <Card size="sm" data-pattern="proactive-suggestions" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Proactive suggestions</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-o`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Suggest things Atlas notices</span><span className="text-xs leading-4 text-muted-foreground">Always with why. Nothing changes until you say so.</span></label>
        <Switch id={`${uid}-o`} data-setting="on" checked={w.on} onCheckedChange={onOn} />
      </div>
      <fieldset disabled={!w.on} className="flex flex-col gap-1.5 border-t pt-3 disabled:opacity-60">
        <legend className="text-xs font-medium leading-4">Atlas looks at</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1.5">
          {SRC.map((s) => (
            <label key={s.k} htmlFor={`${uid}-${s.k}`} className="flex items-center gap-2 text-sm leading-5">
              <Checkbox id={`${uid}-${s.k}`} data-source={s.k} checked={w.sources[s.k]} onCheckedChange={(v) => onSource(s.k, v === true)} />{s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p id={`${uid}-f`} className="text-xs font-medium leading-4">During focus time</p>
        <ToggleGroup type="single" value={w.focus} onValueChange={(v) => v && onFocus(v as World["focus"])} aria-labelledby={`${uid}-f`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="hold" className="px-3">Hold until it ends</ToggleGroupItem>
          <ToggleGroupItem value="urgent" className="px-3">Let urgent ones through</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p data-topics tabIndex={-1} className="text-xs font-medium leading-4 outline-offset-2">Topics you turned off</p>
        {w.clashesOff ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm leading-5">Meeting clashes</p>
            <Button type="button" size="sm" variant="outline" data-action="clashes-on" onClick={onClashes}>Turn back on</Button>
          </div>
        ) : <p className="text-xs leading-4 text-muted-foreground">None.</p>}
      </div>
    </Card>
  );
}
