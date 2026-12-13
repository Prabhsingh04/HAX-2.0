"use client";
import { useId, useState } from "react";
import { CalendarDays, Check, Eye, Lightbulb, LoaderCircle, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { DAYS, NUDGE, REQUEST, TIP, WHY, dayName, type World } from "./model";

// Nudges (shadcn/ui): hints about what the agent can do, timed so they don't interrupt. Claude Code
// shows a tip under its spinner while it works, and the tips can be turned off; Slack apps answer
// "only visible to you" in shared channels; Clippy interrupted on a guess. Here a quiet tip shows only
// while the agent works; a stronger nudge comes only after a task is done, for something the person
// keeps doing, and says why; declining is as easy as accepting; nothing switches on until the person
// sets it up; and in a shared channel the nudge is visible only to them. Research and spec on the HAX Components board (8 Dec).

type Act = { onSetup: () => void; onLater: () => void; onNever: () => void };

/** The nudge itself: the reason, one offer, and two equal ways to say no. */
export function NudgeCard({ onSetup, onLater, onNever, only }: Act & { only?: boolean }) {
  const uid = useId();
  const [why, setWhy] = useState(false);
  return (
    <div data-nudge className="flex flex-col gap-2 rounded-lg border p-3">
      {only && <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Eye aria-hidden className="size-3.5" />Only visible to you</p>}
      <p data-nudge-text tabIndex={-1} className="flex items-start gap-2 text-sm leading-5 outline-offset-2"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{NUDGE}</p>
      <Button type="button" variant="link" size="sm" className="h-auto self-start p-0 text-xs" aria-expanded={why} aria-controls={`${uid}-w`} onClick={() => setWhy((x) => !x)}>Why am I seeing this?</Button>
      {why && <p id={`${uid}-w`} className="text-xs leading-4 text-muted-foreground">{WHY}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" data-action="setup" onClick={onSetup}>Set it up</Button>
        <Button type="button" size="sm" variant="outline" data-action="later" onClick={onLater}>Not now</Button>
        <Button type="button" size="sm" variant="ghost" data-action="never" onClick={onNever}>Don&apos;t suggest this</Button>
      </div>
    </div>
  );
}

/** Setting it up: the person chooses when; the agent drafts and asks before posting. */
function Setup({ w, onDay, onTime, onSave, onCancel }: { w: World; onDay: (d: string) => void; onTime: (t: string) => void; onSave: () => void; onCancel: () => void }) {
  const uid = useId();
  return (
    <div data-setup className="flex flex-col gap-3 rounded-lg border p-3">
      <p className="text-sm font-medium leading-5">Draft the weekly status for you</p>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-d`} className="text-xs font-medium leading-4">Day</p>
        <ToggleGroup type="single" data-field="day" value={w.day} onValueChange={(v) => v && onDay(v)} aria-labelledby={`${uid}-d`} className="h-auto flex-wrap self-start">
          {DAYS.map((d) => <ToggleGroupItem key={d} value={d} aria-label={dayName(d)} className="px-3">{d}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-t`} className="text-xs font-medium leading-4">Time</label>
        <Input id={`${uid}-t`} data-field="time" value={w.time} onChange={(e) => onTime(e.target.value)} className="h-8 w-24" />
      </div>
      <p className="text-xs leading-4 text-muted-foreground">Atlas drafts it and asks you before posting anything.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" data-action="save" onClick={onSave}><CalendarDays aria-hidden />Schedule</Button>
        <Button type="button" size="sm" variant="outline" data-action="cancel" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

export type ChatProps = Act & { w: World; onHideTips: () => void; onDay: (d: string) => void; onTime: (t: string) => void; onSave: () => void; onCancel: () => void; onSettings: () => void };

/** Chat: a quiet tip while working; the nudge only once the status is done. */
export function NudgeChat(p: ChatProps) {
  const { w } = p;
  return (
    <div data-pattern="nudges" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} status={w.step === "working" ? "working" : "idle"} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{REQUEST}</p>
      {w.step === "working" ? (
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1.5 text-sm leading-5"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Reading this week&apos;s Starter launch tickets in Jira…</p>
          {w.tips && (
            <p data-tip className="flex flex-wrap items-center gap-x-1.5 pl-[22px] text-xs leading-4 text-muted-foreground">
              {TIP}<Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="hide-tips" onClick={p.onHideTips}>Hide tips</Button>
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm leading-5">Your status is ready in Docs: 4 things shipped, 1 blocked (EU payments), 3 next.</p>
      )}
      {w.step === "nudge" && !w.setup && <NudgeCard onSetup={p.onSetup} onLater={p.onLater} onNever={p.onNever} />}
      {w.step === "nudge" && w.setup && <Setup w={w} onDay={p.onDay} onTime={p.onTime} onSave={p.onSave} onCancel={p.onCancel} />}
      {w.step === "scheduled" && (
        <p data-outcome tabIndex={-1} className="flex flex-wrap items-center gap-x-1.5 text-sm leading-5 outline-offset-2"><Check aria-hidden className="size-4" />Scheduled: every {dayName(w.day)} at {w.time}. Atlas drafts it and asks you before posting.
          <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={p.onSettings}>Change in Settings</Button></p>
      )}
      {w.step === "declined" && (
        <p data-outcome tabIndex={-1} className="text-sm leading-5 text-muted-foreground outline-offset-2">
          {w.declined === "never" ? "Got it. Atlas won't suggest automating your asks. You can turn this back on in Settings." : w.declined === "stopped" ? "The weekly status isn't scheduled any more. Ask for it any time." : "OK. Atlas won't bring this up again this week."}
        </p>
      )}
    </div>
  );
}

/** Shared UI: the status goes to the team; the nudge is only visible to Maya. */
export function NudgeChannel({ w, act }: { w: World; act: Act }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="nudges" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} data-channel-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">#starter-launch</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 members</p>
      </div>
      {w.step === "working" ? (
        <p className="border-t pt-3 text-sm leading-5 text-muted-foreground">Nothing posted yet. Atlas is drafting Maya&apos;s status.</p>
      ) : (
        <div className="flex flex-col gap-1 border-t pt-3">
          <span className="flex flex-wrap items-center gap-2"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span><span className="text-xs leading-4 text-muted-foreground">for Maya Chen</span></span>
          <p className="pl-8 text-sm leading-5 text-muted-foreground">Weekly status, Starter launch: 4 shipped, 1 blocked (EU payments), 3 next. Full status in Docs.</p>
          {w.step === "scheduled" && <p className="pl-8 text-xs leading-4 text-muted-foreground">Drafted every {dayName(w.day)} at {w.time}, posted after Maya checks it.</p>}
        </div>
      )}
      {w.step === "nudge" && !w.setup && <NudgeCard only {...act} />}
      {w.step === "nudge" && w.setup && <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Eye aria-hidden className="size-3.5" />Only visible to you: finish setting it up in your chat with Atlas.</p>}
    </Card>
  );
}

/** Settings panel: tips and suggestions can be turned off, capped, and the schedule stopped. */
export function NudgeSettings({ w, onTips, onAutomations, onOften, onStop }: { w: World; onTips: (v: boolean) => void; onAutomations: (v: boolean) => void; onOften: (v: World["often"]) => void; onStop: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="nudges" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Tips and suggestions</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-tp`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Tips while Atlas works</span><span className="text-xs leading-4 text-muted-foreground">One line under the working line. Never while you&apos;re typing.</span></label>
        <Switch id={`${uid}-tp`} data-setting="tips" checked={w.tips} onCheckedChange={onTips} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-au`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Suggest automating asks I repeat</span><span className="text-xs leading-4 text-muted-foreground">After a task is done. Nothing is set up until you say so.</span></label>
        <Switch id={`${uid}-au`} data-setting="automations" checked={w.automations} onCheckedChange={onAutomations} />
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p id={`${uid}-o`} className="text-xs font-medium leading-4">Suggest at most</p>
        <ToggleGroup type="single" value={w.often} onValueChange={(v) => v && onOften(v as World["often"])} aria-labelledby={`${uid}-o`} className="self-start">
          <ToggleGroupItem value="day" className="px-3">Once a day</ToggleGroupItem>
          <ToggleGroupItem value="week" className="px-3">Once a week</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p className="text-xs font-medium leading-4">Scheduled from a suggestion</p>
        {w.step === "scheduled" ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm leading-5">Weekly status, every {dayName(w.day)} at {w.time}</p>
            <Button type="button" size="sm" variant="outline" data-action="stop" onClick={onStop}>Stop</Button>
          </div>
        ) : <p className="text-xs leading-4 text-muted-foreground" data-none tabIndex={-1}>Nothing scheduled.</p>}
      </div>
    </Card>
  );
}
