"use client";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, CircleDashed, Hand, LoaderCircle, Lock, Mail, Pause, Play, RotateCcw, Square, Trash2, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer } from "../patterns/Composer";
import { ASK, TOTAL, account, plural, working, type Steer, type World } from "./model";

// Controls (shadcn/ui): stopping, pausing and steering an agent while it works. Claude, ChatGPT and Codex
// turn Send into Stop while they work and keep what was already written; Claude Code also stops on Esc;
// Codex and Claude Code let a message typed mid-run wait for the next step or steer from there; ChatGPT's
// agent can be paused or stopped and asks before anything consequential. Here: Stop in the box (and Esc
// there), no confirmation; Pause after the current email, so nothing is left half-done; a stop says what's
// kept, what was discarded and what never started, with Resume and Undo; a correction says which email it
// applies from and can be withdrawn until then; and in a shared run only its owner or an admin can stop it,
// unless the team allows anyone, and it says who did.

export type Acts = {
  onStart: () => void; onStop: (by: "button" | "esc") => void; onPause: () => void; onKeepGoing: () => void; onResume: () => void;
  onUndo: () => void; onSteer: (text: string) => void; onWithdraw: (i: number) => void;
};

/** Where the run is, in words. */
function status(w: World) {
  const cur = w.done + 1;
  if (w.run === "running") return `Writing email ${cur} of ${TOTAL}: ${account(cur)}`;
  if (w.run === "pausing") return `Pausing after email ${cur}, once ${account(cur)} is finished`;
  if (w.run === "paused") return `Paused after email ${w.done}. ${TOTAL - w.done} left.`;
  if (w.run === "stopped" || w.run === "undone") return `Stopped at email ${w.stoppedAt}`;
  if (w.run === "done") return `All ${TOTAL} saved as drafts`;
  return "";
}

/** The run, where the work is: progress, what's saved, and Pause / Keep going / Resume beside it. */
function RunCard({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const pct = Math.round((w.done / TOTAL) * 100);
  const saved = w.run === "undone" ? 0 : w.done;
  const live = working(w.run) || w.run === "paused";
  return (
    <div data-run tabIndex={-1} aria-labelledby={`${uid}-h`} role="group" className="flex flex-col gap-2.5 rounded-xl border p-3 outline-offset-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={`${uid}-h`} className="flex items-center gap-1.5 text-sm font-medium leading-5"><Mail aria-hidden className="size-4" />Renewal emails</span>
        <Badge variant={w.run === "done" ? "secondary" : "outline"}>{w.run === "running" ? "Running" : w.run === "pausing" ? "Pausing" : w.run === "paused" ? "Paused" : w.run === "done" ? "Finished" : "Stopped"}</Badge>
      </div>
      <div role="progressbar" aria-label="Emails drafted" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={w.done} aria-valuetext={`${w.done} of ${TOTAL}`} className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p data-run-status className="flex items-center gap-1.5 text-sm leading-5">
        {working(w.run) ? <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" /> : w.run === "done" ? <Check aria-hidden className="size-4 shrink-0" /> : w.run === "paused" ? <Pause aria-hidden className="size-4 shrink-0" /> : <Square aria-hidden className="size-4 shrink-0" />}
        {status(w)}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs leading-4 text-muted-foreground">{saved ? `${plural(saved, "draft")} saved in Gmail. Nothing sent.` : "Nothing saved yet. Nothing sent."}{w.resumedFrom && live ? ` Resumed from email ${w.resumedFrom}.` : ""}</span>
        {live && (
          w.run === "running" ? <Button type="button" size="sm" variant="outline" data-action="pause" onClick={a.onPause}><Pause aria-hidden />Pause</Button>
          : w.run === "pausing" ? <Button type="button" size="sm" variant="outline" data-action="pause" onClick={a.onKeepGoing}><Play aria-hidden />Keep going</Button>
          : <Button type="button" size="sm" data-action="pause" onClick={a.onResume}><Play aria-hidden />Resume</Button>
        )}
      </div>
      {w.run === "pausing" && <p className="text-xs leading-4 text-muted-foreground">It pauses once this email is finished, so none is left half-written.</p>}
    </div>
  );
}

/** What a stop kept, what it discarded and what never started, with Resume and Undo. No dialog first. */
function Stopped({ w, a }: { w: World; a: Acts }) {
  const at = w.stoppedAt ?? w.done + 1;
  const left = TOTAL - at;
  const by = w.stoppedBy === "you" ? "you" : `${w.stoppedBy} in #renewals`;
  return (
    <section data-stopped tabIndex={-1} aria-label="What the stop kept" className="flex flex-col gap-2 rounded-xl border border-dashed p-3 outline-offset-2">
      <p className="text-sm font-medium leading-5">Stopped by {by} at email {at}.</p>
      <ul className="flex flex-col gap-1 text-sm leading-5">
        {w.run === "undone" ? (
          <li data-undone className="flex items-start gap-1.5"><Trash2 aria-hidden className="mt-0.5 size-4 shrink-0" />Removed the {plural(w.done, "draft")} this run made from Gmail. Nothing was sent.</li>
        ) : (
          <li className="flex items-start gap-1.5"><Check aria-hidden className="mt-0.5 size-4 shrink-0" />{plural(w.done, "draft")} saved in Gmail{w.done ? ` (${account(1)} to ${account(w.done)})` : ""}. Nothing was sent.</li>
        )}
        <li className="flex items-start gap-1.5"><X aria-hidden className="mt-0.5 size-4 shrink-0" />Email {at} ({account(at)}) was half-written and is discarded.</li>
        {left > 0 && <li className="flex items-start gap-1.5"><CircleDashed aria-hidden className="mt-0.5 size-4 shrink-0" />{plural(left, "email")} not started.</li>}
      </ul>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="resume" onClick={a.onResume}><Play aria-hidden />{w.run === "undone" ? "Start again" : `Resume from email ${at}`}</Button>
        {w.run === "stopped" && w.done > 0 && <Button type="button" size="sm" variant="ghost" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo the {plural(w.done, "draft")}</Button>}
      </div>
    </section>
  );
}

/** A correction typed mid-run, waiting for its email: shown above the text, withdrawable until then. */
function Queued({ s, i, a }: { s: Steer; i: number; a: Acts }) {
  return (
    <span data-queued={i} className="flex max-w-full items-center gap-1 rounded-full border bg-muted/50 py-0.5 pl-2.5 pr-1 text-xs leading-4">
      <span className="truncate">Applies from email {s.from}: {s.text}</span>
      <Button type="button" size="icon-sm" variant="ghost" className="size-5 shrink-0 rounded-full" aria-label={`Withdraw: ${s.text}`} data-withdraw={i} onClick={() => a.onWithdraw(i)}><X aria-hidden /></Button>
    </span>
  );
}

/** Chat: the run where the work is, Stop in the box (Esc there too), Pause beside the progress, and
 *  corrections typed while it works. */
export function ControlsChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [steer, setSteer] = useState("");
  const busy = working(w.run);
  const queued = w.steers.map((s, i) => ({ s, i })).filter(({ s }) => s.status === "queued");
  const applied = w.steers.filter((s) => s.status === "applied");
  const esc = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && busy && (e.target as HTMLElement).matches("[data-composer]")) { e.preventDefault(); a.onStop("esc"); }
  };
  const live = busy || w.run === "paused";
  return (
    <div data-pattern="controls" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={
          <div onKeyDown={esc}>
            {w.run === "idle" ? (
              <Composer box={box} value={text} onChange={setText} onSend={a.onStart} sendAction="start" note="Atlas saves drafts only. Sending always waits for you." />
            ) : live ? (
              <Composer box={box} value={steer} onChange={setSteer} busy={busy} onStop={() => a.onStop("button")} stopLabel="Stop Atlas"
                onSend={() => { a.onSteer(steer.trim()); setSteer(""); }} sendLabel="Send correction" sendAction="steer"
                label="Correct Atlas while it works" placeholder={busy ? "Correct Atlas while it works, or press Esc to stop" : "Add a correction for when it resumes"}
                top={queued.length ? queued.map(({ s, i }) => <Queued key={i} s={s} i={i} a={a} />) : undefined}
                note={busy ? "A correction applies from the next email. Emails already written stay as they are." : undefined} />
            ) : (
              <Composer box={box} value={steer} onChange={setSteer} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" />
            )}
          </div>
        }>
        {w.run === "idle" ? (
          <p className="text-sm leading-5 text-muted-foreground">What should I work on?</p>
        ) : (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <p className="text-sm leading-5">I'll write each email as a Gmail draft and send nothing. You can pause, stop or correct me at any point.</p>
            <RunCard w={w} a={a} />
            {applied.map((s, i) => (
              <div key={i} data-applied className="flex flex-col gap-1.5">
                <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{s.text}</p>
                <p className="text-xs leading-4 text-muted-foreground">Applied from email {s.from} ({account(s.from)}). Emails 1 to {s.from - 1} stay as they were written.</p>
              </div>
            ))}
            {(w.run === "stopped" || w.run === "undone") && <Stopped w={w} a={a} />}
            {w.run === "done" && <p data-finished tabIndex={-1} className="text-sm leading-5 outline-offset-2">All {TOTAL} drafts are in Gmail, ready for you to check and send.{applied.length ? ` From email ${applied[0].from}, each mentions the 5% discount.` : ""}</p>}
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: Maya's run in #renewals, as Jordan sees it. Only Maya or an admin can pause or stop it
 *  (unless the team allows anyone); Jordan can ask her; and a stop says who did it. */
export function ControlsShared({ w, onAsk, onPause, onStop }: { w: World; onAsk: () => void; onPause: () => void; onStop: () => void }) {
  const uid = useId();
  const live = working(w.run) || w.run === "paused";
  const stopped = w.run === "stopped" || w.run === "undone";
  return (
    <Card size="sm" data-pattern="controls" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#renewals</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 people · you're Jordan Lee</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">@Atlas draft the January renewal emails, drafts only</span></li>
        <li className="flex flex-col gap-1.5">
          <span className="text-xs font-medium leading-4">Atlas, for Maya</span>
          <span data-shared-status tabIndex={-1} className="flex items-center gap-1.5 text-sm leading-5 outline-offset-2">
            {working(w.run) ? <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" /> : w.run === "done" ? <Check aria-hidden className="size-4 shrink-0" /> : w.run === "paused" ? <Pause aria-hidden className="size-4 shrink-0" /> : w.run === "idle" ? <CircleDashed aria-hidden className="size-4 shrink-0" /> : <Square aria-hidden className="size-4 shrink-0" />}
            {w.run === "idle" ? "Not started yet." : stopped ? `Stopped by ${w.stoppedBy === "you" ? "Maya Chen" : w.stoppedBy} at email ${w.stoppedAt}. ${w.run === "undone" ? "Its drafts were removed." : `${plural(w.done, "draft")} kept.`}` : `${status(w)}.`}
          </span>
          <span className="text-xs leading-4 text-muted-foreground">One message, updated in place. Drafts go to Maya's Gmail; nothing is sent.</span>
        </li>
      </ul>
      {live && (
        <div className="flex flex-col gap-2 border-t pt-3">
          {w.who === "anyone" ? (
            <>
              <p className="text-xs leading-4 text-muted-foreground">Anyone here can pause or stop runs, as set for #renewals. Maya will see it was you.</p>
              <div className="flex flex-wrap gap-1.5">
                {w.run === "running" && <Button type="button" size="sm" variant="outline" data-action="shared-pause" onClick={onPause}><Pause aria-hidden />Pause</Button>}
                <Button type="button" size="sm" variant="outline" data-action="shared-stop" onClick={onStop}><Square aria-hidden className="fill-current" />Stop</Button>
              </div>
            </>
          ) : w.asked ? (
            <p data-asked tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya to pause. She sees your request beside her run; it keeps going until she does.</p>
          ) : (
            <>
              <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Only Maya or a workspace admin can pause or stop this run.</p>
              <Button type="button" size="sm" variant="outline" className="self-start" data-action="ask-pause" onClick={onAsk}><Hand aria-hidden />Ask Maya to pause</Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/** Settings panel: what a stop does to finished work, who can stop a shared run, and sending. */
export function ControlsSettings({ w, onStopSetting, onWho }: { w: World; onStopSetting: (v: World["onStop"]) => void; onWho: (v: World["who"]) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="controls" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">When you stop a run</p>
      <RadioGroup value={w.onStop} onValueChange={(v) => onStopSetting(v as World["onStop"])} aria-labelledby={`${uid}-h`} className="gap-2">
        <label htmlFor={`${uid}-keep`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-keep`} value="keep" data-setting="keep" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep what's finished</span><span className="text-xs leading-4 text-muted-foreground">Finished drafts stay; you can undo them from the stop.</span></span></label>
        <label htmlFor={`${uid}-undo`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-undo`} value="undo" data-setting="undo" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Undo what the run did</span><span className="text-xs leading-4 text-muted-foreground">Removes its drafts, and says so. Anything sent can't be undone, which is why sending waits for you.</span></span></label>
      </RadioGroup>
      <div className="flex flex-col gap-2 border-t pt-3">
        <span id={`${uid}-w`} className="text-sm leading-5">Who can pause or stop a run in a channel</span>
        <RadioGroup value={w.who} onValueChange={(v) => onWho(v as World["who"])} aria-labelledby={`${uid}-w`} className="gap-2">
          <label htmlFor={`${uid}-owner`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-owner`} value="owner" data-setting="owner" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">The person who started it, and admins</span><span className="text-xs leading-4 text-muted-foreground">Others can ask them to pause.</span></span></label>
          <label htmlFor={`${uid}-anyone`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-anyone`} value="anyone" data-setting="anyone" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Anyone in the channel</span><span className="text-xs leading-4 text-muted-foreground">The run says who paused or stopped it.</span></span></label>
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Pause before sending anything</span><span className="text-xs leading-4 text-muted-foreground">Atlas drafts; you send. A send can't be stopped once it's out.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Esc stops a run</span><span className="text-xs leading-4 text-muted-foreground">While you're typing in the message box, as Stop does. Neither asks to confirm.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
