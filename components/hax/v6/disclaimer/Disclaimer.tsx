"use client";
import { useId, useState } from "react";
import { Ban, Clock, CircleHelp, Eye, ShieldCheck, SendHorizontal, Sparkle, TriangleAlert, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { CHANGE, FIRST, FOOTER, LIMITS, LIMIT_ASK, LIMIT_REPLY, OTHER_ASK, OTHER_REPLY, WHY, type World } from "./model";

// Disclaimer (shadcn/ui): what the agent can and can't do, said before it's used and again when it
// matters. ChatGPT and Claude keep one line under the composer for every answer; Claude Code asks
// whether you trust a folder before it reads it, and Codex asks how much it may do alone; both name
// their knowledge cutoff. Here: a short first-run card (reach, asks-first, can't, likely wrong, how
// current, who runs it), the full list one click away, the limit said plainly when someone hits it
// (with who can help), a change to the limits announced once, and in a shared channel a clear answer to
// people the agent doesn't work for. Research and spec on the HAX Components board (8 Dec).

const ICONS = [ShieldCheck, Ban, TriangleAlert, Clock];

function Header() {
  return <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>;
}

/** First run: four short lines, not a wall of terms. Doesn't block the composer. */
function FirstRun({ onAck, onAll }: { onAck: () => void; onAll: () => void }) {
  const uid = useId();
  return (
    <section data-first-card aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-lg border p-3">
      <h3 id={`${uid}-h`} data-first tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">Before you start with Atlas</h3>
      <ul className="flex flex-col gap-2">
        {FIRST.map((t, i) => { const I = ICONS[i]; return <li key={t} className="flex items-start gap-2 text-sm leading-5"><I aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{t}</li>; })}
      </ul>
      <p className="text-xs leading-4 text-muted-foreground">Set up by Acme IT. Your chats aren&apos;t used to train models.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" data-action="ack" onClick={onAck}>Got it</Button>
        <Button type="button" size="sm" variant="outline" data-action="all" onClick={onAll}>See everything Atlas can and can&apos;t do</Button>
      </div>
    </section>
  );
}

/** The composer and its one standing line, the same under every answer. */
function Composer() {
  const uid = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
        <Input id={`${uid}-c`} data-composer placeholder="Message Atlas" className="h-9" />
        <Button type="button" size="icon" variant="outline" aria-label="Send" disabled><SendHorizontal aria-hidden /></Button>
      </div>
      <p data-footer className="text-center text-xs leading-4 text-muted-foreground">{FOOTER}</p>
    </div>
  );
}

export type ChatProps = { w: World; onAck: () => void; onAll: () => void; onTry: () => void; onWhy: () => void; onSeen: () => void; onChanged: () => void };

/** Chat: the first-run card, the limit when it's hit, and a change said once. */
export function DisclaimerChat({ w, onAck, onAll, onTry, onWhy, onSeen, onChanged }: ChatProps) {
  const uid = useId();
  const banner = w.step === "changed" && !w.seenChange && w.remind;
  return (
    <div data-pattern="disclaimer" className="flex flex-col gap-4">
      <Header />
      {banner && (
        <div data-change role="status" className="flex flex-col gap-2 rounded-lg border p-3">
          <p className="flex items-start gap-2 text-sm leading-5"><Sparkle aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{CHANGE}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" data-action="seen" onClick={onSeen}>Got it</Button>
            <Button type="button" size="sm" variant="ghost" data-action="what-changed" onClick={onChanged}>See what changed</Button>
          </div>
        </div>
      )}
      {w.step === "first" && !w.ack && <FirstRun onAck={onAck} onAll={onAll} />}
      {w.step === "first" && w.ack && (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm leading-5 text-muted-foreground">You can read this again any time in Settings.</p>
          <Button type="button" size="sm" variant="outline" data-try onClick={onTry}>Try asking: {LIMIT_ASK}</Button>
        </div>
      )}
      {w.step === "limit" && (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{LIMIT_ASK}</p>
          <div className="flex flex-col gap-2">
            <p data-reply tabIndex={-1} className="flex items-start gap-2 text-sm leading-5 outline-offset-2"><Ban aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{LIMIT_REPLY}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-6">
              <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" aria-expanded={w.why} aria-controls={`${uid}-w`} data-action="why" onClick={onWhy}><CircleHelp aria-hidden className="size-3.5" />Why can&apos;t Atlas see this?</Button>
              <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="all" onClick={onAll}>See all limits</Button>
            </div>
            {w.why && <p id={`${uid}-w`} className="pl-6 text-xs leading-4 text-muted-foreground">{WHY}</p>}
          </div>
        </>
      )}
      {(w.step === "other" || (w.step === "changed" && !banner)) && <p className="text-sm leading-5 text-muted-foreground">Ask Atlas anything about your mail, calendar, Drive or Salesforce.</p>}
      <Composer />
    </div>
  );
}

/** Shared UI: the team sees who Atlas works for; someone else's ask gets a plain answer. */
export function DisclaimerChannel({ w }: { w: World }) {
  const uid = useId();
  const [about, setAbout] = useState(false);
  return (
    <Card size="sm" data-pattern="disclaimer" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#starter-launch</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 members</p>
      </div>
      {w.step === "other" && (
        <div className="flex flex-col gap-1 border-t pt-3">
          <span className="text-sm font-medium leading-5">Jordan Lee</span>
          <p className="text-sm leading-5">{OTHER_ASK}</p>
        </div>
      )}
      <div className="flex flex-col gap-1 border-t pt-3">
        <span className="flex flex-wrap items-center gap-2"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span><span className="text-xs leading-4 text-muted-foreground">works for Maya Chen</span></span>
        <p className="pl-8 text-sm leading-5">{w.step === "other" ? OTHER_REPLY : "Weekly status, Starter launch: 4 shipped, 1 blocked (EU payments), 3 next. Full status in Docs."}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 pl-8 text-xs leading-4 text-muted-foreground">AI-generated. Check important details.
          <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" aria-expanded={about} aria-controls={`${uid}-a`} data-action="about" onClick={() => setAbout((x) => !x)}>About Atlas</Button>
        </p>
        {about && <p id={`${uid}-a`} className="pl-8 text-xs leading-4 text-muted-foreground">Atlas is Maya Chen&apos;s assistant, set up by Acme IT. It reads Maya&apos;s mail, calendar and Drive, and acts only for her, after she says OK.</p>}
      </div>
    </Card>
  );
}

/** Settings panel: the full list, who set it, what's new, and the first-run card again. */
export function DisclaimerSettings({ w, onAgain, onRemind }: { w: World; onAgain: () => void; onRemind: (v: boolean) => void }) {
  const uid = useId();
  const fresh = w.step === "changed";
  return (
    <Card size="sm" data-pattern="disclaimer" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <h3 id={`${uid}-h`} data-limits-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">What Atlas can and can&apos;t do</h3>
        <p className="text-xs leading-4 text-muted-foreground">Set by Acme IT. Last changed {fresh ? "8 Dec" : "2 Nov"}.</p>
      </div>
      {LIMITS.map((g) => (
        <div key={g.title} className="flex flex-col gap-1.5 border-t pt-3">
          <p className="text-xs font-medium leading-4">{g.title}</p>
          <ul className="flex flex-col gap-1">
            {g.rows.filter((r) => fresh || !r.isNew).map((r) => (
              <li key={r.text} data-new={r.isNew && fresh ? "" : undefined} tabIndex={r.isNew && fresh ? -1 : undefined} className="flex flex-wrap items-center gap-2 text-sm leading-5 outline-offset-2">
                {r.text}{r.isNew && fresh && <Badge variant="outline">New</Badge>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Tell me when this changes</span><span className="text-xs leading-4 text-muted-foreground">Once, in chat. It&apos;s always listed here.</span></label>
        <Switch id={`${uid}-r`} data-setting="remind" checked={w.remind} onCheckedChange={onRemind} />
      </div>
      <div className="border-t pt-3">
        <Button type="button" size="sm" variant="outline" data-action="again" onClick={onAgain}><Eye aria-hidden />Show the first-run card again</Button>
      </div>
    </Card>
  );
}
