"use client";
import { useId, type FormEvent } from "react";
import { Clock, Eye, LoaderCircle, Lock, Plus, SendHorizontal, TriangleAlert, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, DOWN, EXAMPLE, RESUME, SCOPES, SHARED_EXAMPLE, type Scope, type World } from "./model";

// Initial CTA (shadcn/ui): the empty state's one place to start. ChatGPT opens on one question over one
// composer that moves to the bottom once the chat starts; Claude greets by name; Codex shows the repo and
// branch it will work in beside the composer. Here: a question that says what the agent is for, an
// example in the field (not an instruction), where it will work and who sees the chat shown before
// sending, a way back to unfinished work for people who return, the empty state gone once the chat
// starts, and, if it can't start now, why and until when, with the draft kept. Research and spec on the
// HAX Components board (8 Dec).

type Field = { w: World; placeholder: string; onText: (t: string) => void; onSend: () => void; label: string };

/** The composer: Send stays off until there's text, and while the agent can't take requests. */
function Composer({ w, placeholder, onText, onSend, label }: Field) {
  const uid = useId();
  const down = w.step === "down";
  const submit = (e: FormEvent) => { e.preventDefault(); if (w.text.trim() && !down) onSend(); };
  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-xl border p-1.5 pl-3">
      <label htmlFor={`${uid}-c`} className="sr-only">{label}</label>
      <Input id={`${uid}-c`} data-composer value={w.text} onChange={(e) => onText(e.target.value)} placeholder={placeholder} aria-describedby={down ? `${uid}-d` : undefined} className="h-9 border-0 px-0 shadow-none focus-visible:ring-0" />
      <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim() || down}><SendHorizontal aria-hidden /></Button>
      {down && <span id={`${uid}-d`} className="sr-only">{DOWN}</span>}
    </form>
  );
}

function ScopeLine({ scope }: { scope: Scope }) {
  const s = SCOPES[scope];
  const I = scope === "personal" ? Lock : Users;
  return <p data-scope className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><I aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium text-foreground">{s.label}.</span> {s.detail}</span></p>;
}

function Down() {
  return <p role="status" data-down className="flex items-start gap-2 rounded-lg border p-3 text-sm leading-5"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />{DOWN}</p>;
}

export type ChatProps = { w: World; onText: (t: string) => void; onSend: () => void; onResume: () => void; onNew: () => void };

/** Chat: one question and one composer; the empty state goes once the chat starts. */
export function CtaChat({ w, onText, onSend, onResume, onNew }: ChatProps) {
  const uid = useId();
  if (w.step === "started") {
    return (
      <div data-pattern="initial-cta" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 border-b pb-3">
          <span className="flex items-center gap-2"><AgentMark agent={AGENTS.atlas} status="working" /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></span>
          <Button type="button" size="sm" variant="ghost" data-action="new" onClick={onNew}><Plus aria-hidden />New chat</Button>
        </div>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.sent}</p>
        <p className="flex items-center gap-1.5 text-sm leading-5"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Reading this week&apos;s Starter launch tickets in Jira…</p>
        <div className="flex flex-col gap-1.5 pt-6">
          <Composer w={w} placeholder="Reply to Atlas" onText={onText} onSend={onSend} label="Reply to Atlas" />
          <ScopeLine scope={w.scope} />
        </div>
      </div>
    );
  }
  return (
    <section data-pattern="initial-cta" aria-labelledby={`${uid}-h`} className="flex flex-col items-stretch gap-4 py-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <AgentMark agent={AGENTS.atlas} />
        <h3 id={`${uid}-h`} className="text-xl font-medium leading-7">{w.byName ? "Good morning, Maya. " : ""}{ASK}</h3>
      </div>
      {w.step === "down" && <Down />}
      <div className="flex flex-col gap-1.5">
        <Composer w={w} placeholder={EXAMPLE} onText={onText} onSend={onSend} label={ASK} />
        <ScopeLine scope={w.scope} />
      </div>
      {w.returning && w.resume && (
        <div className="flex flex-col items-start gap-1.5 border-t pt-3">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Pick up where you left off</p>
          <Button type="button" size="sm" variant="outline" data-action="resume" disabled={w.step === "down"} onClick={onResume}><Clock aria-hidden />{RESUME.title}<span className="text-muted-foreground">· {RESUME.when}</span></Button>
        </div>
      )}
    </section>
  );
}

/** Shared UI: a project's chat says, before anyone types, who will see it. */
export function CtaShared({ w, onText, onSend }: { w: World; onText: (t: string) => void; onSend: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="initial-cta" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Starter launch · project chat</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 members</p>
      </div>
      {w.step === "started" ? (
        <div className="flex flex-col gap-2 border-t pt-3">
          <span className="text-sm font-medium leading-5">Maya Chen</span>
          <p data-sent tabIndex={-1} className="text-sm leading-5 outline-offset-2">{w.sent}</p>
          <p className="flex items-center gap-1.5 text-sm leading-5 text-muted-foreground"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Atlas is working on it…</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-t pt-3">
          <p className="text-sm leading-5">Ask Atlas about anything in the Starter launch project.</p>
          {w.step === "down" && <Down />}
          <Composer w={w} placeholder={SHARED_EXAMPLE} onText={onText} onSend={onSend} label="Ask Atlas in the Starter launch project" />
          <p data-scope className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Eye aria-hidden className="mt-px size-3.5 shrink-0" />Everyone in Starter launch sees what you ask and Atlas&apos;s answer.</p>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: how a new chat opens. */
export function CtaSettings({ w, onByName, onResume, onScope }: { w: World; onByName: (v: boolean) => void; onResume: (v: boolean) => void; onScope: (s: Scope) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="initial-cta" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">New chats</p>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-s`} className="text-xs font-medium leading-4">Start in</p>
        <ToggleGroup type="single" data-field="scope" value={w.scope} onValueChange={(v) => v && onScope(v as Scope)} aria-labelledby={`${uid}-s`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="personal" className="px-3">Personal</ToggleGroupItem>
          <ToggleGroupItem value="project" className="px-3">Starter launch project</ToggleGroupItem>
        </ToggleGroup>
        <p className="text-xs leading-4 text-muted-foreground">{SCOPES[w.scope].detail}</p>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-n`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Greet me by name</span><span className="text-xs leading-4 text-muted-foreground">“Good morning, Maya.” above the question.</span></label>
        <Switch id={`${uid}-n`} data-setting="by-name" checked={w.byName} onCheckedChange={onByName} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show where I left off</span><span className="text-xs leading-4 text-muted-foreground">Your last unfinished chat, under the composer.</span></label>
        <Switch id={`${uid}-r`} data-setting="resume" checked={w.resume} onCheckedChange={onResume} />
      </div>
    </Card>
  );
}
