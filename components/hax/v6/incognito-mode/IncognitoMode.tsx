"use client";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, CircleCheck, Clock, Copy, EyeOff, HardDrive, Lock, MessageSquare, Plus, ShieldAlert, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK, CHATS, DRIVE, FOLLOW_DRIVE, FOLLOW_MEMORY, GREETING, INCOGNITO_INTRO, INCOGNITO_USED, MEMORY_REPLY, NEVER, NORMAL_INTRO,
  NORMAL_TITLE, NORMAL_USED, NOTE, OTHER_REPLY, SAFETY_DAYS, keptLine, retentionLabel, type Turn, type World,
} from "./model";

// Incognito Mode (shadcn/ui): a chat that isn't kept, as ChatGPT's Temporary Chat and Claude's incognito
// chat work. The toggle sits at the top of a new chat only; an ongoing chat can't switch over. Once on,
// a dark marker sits on the header and on the prompt box, and one line under the box says what's kept
// and for how long, the whole time. Memory isn't used or saved, and connected apps ask again. Leaving
// warns "This chat won't be saved" with Copy first; afterwards it isn't in History. In the Acme
// workspace, the admin's retention policy still applies, and the chat says so.

export type Acts = {
  onToggle: () => void;
  onSend: (text: string) => void;
  onDrive: (allow: boolean) => void;
  onNewChat: () => void;
  onStay: () => void;
  onCopy: () => void;
  onLeave: () => void;
  onStartIncognito: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const marker = "inline-flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-xs font-medium leading-4 text-background";

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** History, in the header: saved chats. An incognito chat is never listed. */
function History({ w, box }: { w: World; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const saved = w.phase === "chat" && !w.incognito ? [{ title: NORMAL_TITLE, when: "Now" }, ...CHATS] : CHATS;
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={290} label="History"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="history" className={toolClass}><Clock aria-hidden />History</Button>}>
      <div className="flex flex-col gap-1.5">
        <p className="px-1.5 text-sm font-medium leading-5">History</p>
        <ul aria-label="Saved chats" className="flex flex-col">
          {saved.map((c) => (
            <li key={c.title} className="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm leading-5">
              <MessageSquare aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /><span className="truncate">{c.title}</span><span className={cn(quiet, "ml-auto shrink-0")}>{c.when}</span>
            </li>
          ))}
        </ul>
        {(w.incognito || w.phase === "left") && (
          <p data-history-note className={cn(quiet, "flex items-start gap-1.5 border-t px-1.5 pt-2")}><EyeOff aria-hidden className="mt-px size-3.5 shrink-0" />{w.phase === "left" ? "Your incognito chat isn't here. It can't be opened again." : "This incognito chat isn't listed, and won't be."}</p>
        )}
      </div>
    </FlyoutPanel>
  );
}

/** On an ongoing normal chat, the incognito button explains why it can't switch, and offers a new one. */
function CantSwitch({ a, box }: { a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={310} label="Incognito" returnFocus={false}
      trigger={<Button type="button" size="xs" variant="ghost" data-action="incognito" className={toolClass}><EyeOff aria-hidden />Incognito</Button>}>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-medium leading-5">This chat can&apos;t go incognito</p>
        <p className="text-sm leading-5">It&apos;s already saved to your history. Start a new incognito chat instead. This one stays as it is.</p>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" data-action="start-incognito" onClick={() => { setOpen(false); a.onStartIncognito(); }}><EyeOff aria-hidden />Start incognito chat</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** New chat, from an incognito chat: "This chat won't be saved", with Copy before leaving. */
function LeavePanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  // opened by a state chip, it mounts open: wait a tick so the frame it lines up with is measured
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <FlyoutPanel open={w.leaving && ready} onOpenChange={(o) => (o ? a.onNewChat() : a.onStay())} box={box} side="bottom" width={320} label="Leave incognito chat"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="new-chat" className={toolClass}><Plus aria-hidden />New chat</Button>}>
      <div data-leave className="flex flex-col gap-2.5">
        <p className="text-sm font-medium leading-5">This chat won&apos;t be saved</p>
        <p className="text-sm leading-5">Once you leave, it&apos;s gone from your history and can&apos;t be opened again. Copy anything you need first.</p>
        <p className={quiet}>{w.workspace ? `Acme's retention policy keeps it for ${retentionLabel(w.admin.retention)}.` : `Atlas keeps a copy for ${SAFETY_DAYS} days for safety, then deletes it.`}</p>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="outline" data-action="copy" aria-pressed={w.copied} onClick={a.onCopy}>{w.copied ? <><Check aria-hidden />Copied</> : <><Copy aria-hidden />Copy chat</>}</Button>
          <Button type="button" size="sm" data-action="leave" onClick={a.onLeave}>Leave chat</Button>
          <Button type="button" size="sm" variant="ghost" data-action="stay" onClick={a.onStay}>Stay</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

function Header({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const blocked = w.workspace && !w.admin.allowed;
  return (
    <div className="flex flex-wrap items-center gap-2 border-b pb-3">
      <AgentMark agent={AGENTS.atlas} />
      <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge>{w.workspace && <Badge variant="outline">Acme</Badge>}</span>
      {w.incognito && <span data-marker="header" className={marker}><EyeOff aria-hidden className="size-3" />Incognito chat</span>}
      <span className="ml-auto flex items-center gap-1">
        <History w={w} box={box} />
        {w.phase !== "chat" && (
          <Button type="button" size="xs" variant={w.incognito ? "default" : "ghost"} data-action="incognito" aria-pressed={w.incognito} disabled={blocked}
            onClick={a.onToggle} className={w.incognito ? undefined : toolClass}>
            <EyeOff aria-hidden />{w.incognito ? "Incognito on" : "Incognito"}
          </Button>
        )}
        {w.phase === "chat" && !w.incognito && <CantSwitch a={a} box={box} />}
        {w.phase === "chat" && (w.incognito
          ? <LeavePanel w={w} a={a} box={box} />
          : <Button type="button" size="xs" variant="ghost" data-action="new-chat" className={toolClass} onClick={a.onNewChat}><Plus aria-hidden />New chat</Button>)}
      </span>
    </div>
  );
}

function Suggest({ a }: { a: Acts }) {
  return <Button type="button" size="sm" variant="outline" data-suggestion className="h-auto max-w-full whitespace-normal rounded-full py-1.5 text-left font-normal" onClick={() => a.onSend(ASK)}>{ASK}</Button>;
}

function NewChat({ w, a }: { w: World; a: Acts }) {
  const blocked = w.workspace && !w.admin.allowed;
  if (!w.incognito) {
    return (
      <div data-empty-chat className="flex flex-col items-start gap-3 py-2">
        {w.phase === "left" && (
          <p data-left tabIndex={-1} className="flex w-full items-start gap-1.5 rounded-xl border bg-muted/50 px-3 py-2.5 text-sm leading-5 outline-offset-2">
            <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span><span className="font-medium">Incognito chat closed.</span> It isn&apos;t in your history and can&apos;t be opened again. {w.workspace ? `Acme keeps it for ${retentionLabel(w.admin.retention)} under its retention policy.` : `Atlas deletes its copy after ${SAFETY_DAYS} days.`}</span>
          </p>
        )}
        <p className="text-lg font-medium leading-7">{GREETING}</p>
        <Suggest a={a} />
        {blocked && <p data-blocked className={cn(quiet, "flex items-center gap-1.5")}><Lock aria-hidden className="size-3.5" />Your Acme admin has turned off incognito chats.</p>}
      </div>
    );
  }
  return (
    <div data-incognito-intro className="flex flex-col items-start gap-3 py-2">
      <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-foreground text-background"><EyeOff className="size-5" /></span>
      <p className="text-lg font-medium leading-7">Incognito chat</p>
      <ul aria-label="In this chat" className="flex flex-col gap-1">
        {NEVER.map((n) => <li key={n} className="flex items-center gap-1.5 text-sm leading-5"><Check aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />{n}</li>)}
      </ul>
      {w.workspace && (
        <p data-policy className="flex items-start gap-1.5 rounded-xl border px-3 py-2.5 text-sm leading-5">
          <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span><span className="font-medium">Acme&apos;s retention policy still applies.</span> Workspace chats, incognito ones too, are kept {retentionLabel(w.admin.retention)} and your admins can export them.</span>
        </p>
      )}
      <Suggest a={a} />
    </div>
  );
}

function Note() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border px-3.5 py-3 text-sm leading-6">
      {NOTE.map((l) => <p key={l}>{l}</p>)}
    </div>
  );
}

function Reply({ last, label, children }: { last: boolean; label: string; children: ReactNode }) {
  return <section data-answer={last ? "" : undefined} tabIndex={last ? -1 : undefined} aria-label={label} className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">{children}</section>;
}

function DriveTurn({ w, a, last }: { w: World; a: Acts; last: boolean }) {
  if (w.drive === "asking") {
    return (
      <div data-answer={last ? "" : undefined} tabIndex={last ? -1 : undefined} role="group" aria-label="Allow Google Drive?" className="flex flex-col gap-2 rounded-xl border bg-muted/50 px-3 py-2.5 outline-offset-2">
        <p className="flex items-start gap-1.5 text-sm leading-5"><HardDrive aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">Allow Atlas to read Google Drive in this chat?</span> {DRIVE.ask}</span></p>
        <div className="flex flex-wrap gap-2 pl-[22px]">
          <Button type="button" size="xs" variant="outline" data-action="drive-allow" onClick={() => a.onDrive(true)}>Allow for this chat</Button>
          <Button type="button" size="xs" variant="ghost" data-action="drive-deny" onClick={() => a.onDrive(false)}>Don&apos;t allow</Button>
        </div>
      </div>
    );
  }
  return (
    <>
      {w.drive === "allowed" && (
        <p className={cn(quiet, "flex items-center gap-1.5")}><CircleCheck aria-hidden className="size-3.5" />Read Google Drive · {DRIVE.file} · this chat only</p>
      )}
      <Reply last={last} label="Atlas's reply"><p>{w.drive === "allowed" ? DRIVE.allowed : w.drive === "off" ? DRIVE.off : DRIVE.declined}</p></Reply>
    </>
  );
}

function TurnView({ t, w, a, last }: { t: Turn; w: World; a: Acts; last: boolean }) {
  return (
    <>
      <User>{t.text}</User>
      {t.kind === "ask" && (
        <Reply last={last} label="Atlas's reply">
          <p>{w.incognito ? INCOGNITO_INTRO : w.settings.memory ? NORMAL_INTRO : "Here's a note for Priya:"}</p>
          <Note />
          {(w.incognito || w.settings.memory) && <p data-memory className={cn(quiet, "flex items-center gap-1.5")}>{w.incognito ? <EyeOff aria-hidden className="size-3.5 shrink-0" /> : <CircleCheck aria-hidden className="size-3.5 shrink-0" />}{w.incognito ? INCOGNITO_USED : NORMAL_USED}</p>}
        </Reply>
      )}
      {t.kind === "drive" && <DriveTurn w={w} a={a} last={last} />}
      {t.kind === "memory" && (
        <Reply last={last} label="Atlas's reply">
          <p>{MEMORY_REPLY}</p>
          <p data-memory className={cn(quiet, "flex items-center gap-1.5")}><EyeOff aria-hidden className="size-3.5 shrink-0" />Nothing was saved to memory.</p>
        </Reply>
      )}
      {t.kind === "other" && <Reply last={last} label="Atlas's reply"><p>{OTHER_REPLY}</p><Note /></Reply>}
    </>
  );
}

/** Chat: the header (History, the incognito toggle or marker, New chat), the conversation and the prompt box. */
export function IncognitoModeChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const done = new Set(w.turns.map((t) => t.kind));
  const follow = w.incognito && w.drive !== "asking" ? [FOLLOW_DRIVE, FOLLOW_MEMORY].filter((f) => !done.has(f === FOLLOW_DRIVE ? "drive" : "memory")) : [];
  return (
    <div ref={frame} data-pattern="incognito-mode" data-incognito={w.incognito || undefined} className="flex flex-col gap-4">
      <Header w={w} a={a} box={frame} />
      <ChatShell minHeight={w.phase === "chat" ? 200 : 300}
        composer={
          <Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(text); setText(""); }}
            label={w.incognito ? "Message Atlas, incognito" : "Message Atlas"}
            placeholder={w.incognito ? "Ask anything. This chat won't be saved." : w.phase === "chat" ? "Reply to Atlas" : "Ask Atlas anything"}
            top={w.incognito ? <span data-marker="prompt" className={marker}><EyeOff aria-hidden className="size-3" />Incognito · memory off</span> : undefined}
            note={w.incognito ? <span data-kept className="flex items-start gap-1.5">{w.workspace ? <ShieldAlert aria-hidden className="mt-px size-3.5 shrink-0" /> : <Clock aria-hidden className="mt-px size-3.5 shrink-0" />}{keptLine(w)}</span> : "Atlas can make mistakes. Check important info."} />
        }>
        {w.phase !== "chat" ? <NewChat w={w} a={a} /> : (
          <>
            {w.turns.map((t, i) => <TurnView key={i} t={t} w={w} a={a} last={i === w.turns.length - 1} />)}
            {follow.length > 0 && (
              <div role="group" aria-label="Follow-ups" className="flex flex-wrap gap-1.5">
                {follow.map((f) => <Button key={f} type="button" size="sm" variant="outline" data-follow={f === FOLLOW_DRIVE ? "drive" : "memory"} className="rounded-full font-normal" onClick={() => a.onSend(f)}>{f}</Button>)}
              </div>
            )}
          </>
        )}
      </ChatShell>
    </div>
  );
}

type SetA = (p: Partial<World["admin"]>) => void;

/** Shared UI: the Acme admin's data controls, and exactly what members see in an incognito chat. */
export function IncognitoModeShared({ w, onSet }: { w: World; onSet: SetA }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="incognito-mode" aria-labelledby={`${uid}-t`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Acme workspace · Data controls</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />42 members · you&apos;re Jordan Lee, workspace admin</p>
      </div>
      <label htmlFor={`${uid}-a`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Allow incognito chats</span><span className={quiet}>Members can start chats that stay out of their history and memory.</span></span>
        <Switch id={`${uid}-a`} data-admin="allowed" checked={w.admin.allowed} onCheckedChange={(v) => onSet({ allowed: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-r`} className="text-sm leading-5">Keep workspace chats for</p>
        <RadioGroup value={w.admin.retention} onValueChange={(v) => onSet({ retention: v as World["admin"]["retention"] })} aria-labelledby={`${uid}-r`} className="gap-2">
          <label htmlFor={`${uid}-90`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-90`} value="90d" data-admin="90d" /><span className="text-sm leading-5">90 days</span></label>
          <label htmlFor={`${uid}-1y`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-1y`} value="1y" data-admin="1y" /><span className="text-sm leading-5">1 year</span></label>
        </RadioGroup>
        <p className={quiet}>Applies to incognito chats too, and each one says so.</p>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p className="text-sm leading-5">Members see under the prompt box</p>
        <p data-members-see className="flex items-start gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2 text-xs leading-4">
          <ShieldAlert aria-hidden className="mt-px size-3.5 shrink-0" />{w.admin.allowed ? keptLine({ ...w, workspace: true }) : "Your Acme admin has turned off incognito chats."}
        </p>
      </div>
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground">
        <Lock aria-hidden className="mt-px size-3.5 shrink-0" />Incognito chats never show in anyone&apos;s history or in shared projects. Admins can&apos;t open them here, only in compliance exports.
      </p>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: what an incognito chat keeps (fixed), the leave warning, connected apps and memory. */
export function IncognitoModeSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="incognito-mode" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Incognito chats</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">What an incognito chat keeps</span><span className={quiet}>Not in history, no memory, not used for training. Kept {SAFETY_DAYS} days for safety, then deleted.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <label htmlFor={`${uid}-w`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Warn before I leave an incognito chat</span><span className={quiet}>Says &ldquo;This chat won&apos;t be saved&rdquo; and offers Copy first.</span></span>
        <Switch id={`${uid}-w`} data-setting="warn" checked={w.settings.warnLeave} onCheckedChange={(v) => onSet({ warnLeave: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-p`} className="text-sm leading-5">Connected apps in incognito chats</p>
        <RadioGroup value={w.settings.apps} onValueChange={(v) => onSet({ apps: v as World["settings"]["apps"] })} aria-labelledby={`${uid}-p`} className="gap-2">
          <label htmlFor={`${uid}-pa`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-pa`} value="ask" data-setting="apps-ask" /><span className="text-sm leading-5">Ask each time</span></label>
          <label htmlFor={`${uid}-po`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-po`} value="off" data-setting="apps-off" /><span className="text-sm leading-5">Don&apos;t use them</span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-m`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Memory in normal chats</span><span className={quiet}>Incognito chats never use or save memories, whatever this is set to.</span></span>
        <Switch id={`${uid}-m`} data-setting="memory" checked={w.settings.memory} onCheckedChange={(v) => onSet({ memory: v })} />
      </label>
      {w.workspace && <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><ShieldAlert aria-hidden className="mt-px size-3.5 shrink-0" />In the Acme workspace, Acme&apos;s retention policy ({retentionLabel(w.admin.retention)}) also applies.</p>}
    </Card>
  );
}
