"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, FileText, Lock, Sparkle, TriangleAlert, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ANSWER, ASK, ENTRIES, FILE, FOLLOW, KIND, MODELS, NOTICE, POST, SINCE, URGENT, modelLabel, type Model, type World } from "./model";

// Update Notifications (shadcn/ui): Atlas tells Maya that something changed, the way ChatGPT, Claude and
// Codex do it today.
//   · A short notice at the top of the chat the first time the change matters ("Atlas now uses Atlas
//     Pro 2"), with What changed, a way to keep the old model until it retires, and Dismiss. It waits
//     while an answer is being written, and never interrupts it.
//   · The first answer from the new model is labelled once, under the answer.
//   · A change that needs action (a feature being removed) looks different, has no Dismiss, and stays
//     until it's done; Remind me tomorrow shrinks it to one line, it doesn't hide it.
//   · Every notice is kept with its date in What's new (the header, and Settings).

export type Acts = {
  onSend: (text: string) => void;
  onStop: () => void;
  onToggle: () => void;
  onDismiss: () => void;
  onKeep: () => void;
  onModel: (m: Model) => void;
  onSeen: () => void;
  onMove: () => void;
  onLater: () => void;
  onReview: () => void;
  onClear: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

const User = ({ children }: { children: ReactNode }) => <div className="flex max-w-[85%] flex-col items-end gap-1.5 self-end">{children}</div>;

/** The kind of a notice, as a badge: changes that need action stand out. */
function KindBadge({ kind }: { kind: keyof typeof KIND }) {
  return <Badge variant={kind === "action" ? "warning" : kind === "model" ? "secondary" : "outline"}>{KIND[kind]}</Badge>;
}

/** Every notice with its date: the header's What's new, and the list in Settings. */
function WhatsNewList({ w, full }: { w: World; full?: boolean }) {
  const moved = w.urgent === "moved" || w.urgent === "cleared";
  return (
    <ul aria-label="Updates" className="flex flex-col">
      {ENTRIES.map((e, i) => (
        <li key={e.id} data-entry={e.id} className={cn("flex flex-col gap-1 py-2.5", i > 0 && "border-t")}>
          <span className="flex flex-wrap items-center gap-1.5">
            <span className={quiet}>{e.date}</span>
            <KindBadge kind={e.kind} />
            {e.kind === "action" && <span className={cn(quiet, "ml-auto flex items-center gap-1")}>{moved ? <><Check aria-hidden className="size-3" />Done</> : "To do"}</span>}
          </span>
          <span className="text-sm font-medium leading-5">{e.title}</span>
          {(full || e.kind !== "cli") && <span className={quiet}>{e.kind === "cli" ? <>Run <code className="rounded bg-muted px-1 font-mono text-[11px]">atlas update</code> to install it.</> : e.text}</span>}
        </li>
      ))}
    </ul>
  );
}

/** What's new, in the header: a dot while there's something unread; the full list with dates. */
function WhatsNew({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const unread = !w.seen;
  return (
    <FlyoutPanel open={open} onOpenChange={(o) => { setOpen(o); if (o) a.onSeen(); }} box={box} side="bottom" width={340} label="What's new"
      trigger={
        <Button type="button" size="xs" variant="ghost" data-action="whats-new" className={toolClass} aria-label={unread ? "What's new, 2 unread" : "What's new"}>
          <Sparkle aria-hidden />What&apos;s new
          {unread && <span aria-hidden data-unread className="-ml-0.5 -mt-2 size-1.5 rounded-full bg-primary" />}
        </Button>
      }>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium leading-5">What&apos;s new</p>
        <WhatsNewList w={w} />
        <p className={cn(quiet, "border-t pt-2")}>All updates are also kept in Settings.</p>
      </div>
    </FlyoutPanel>
  );
}

/** The model menu in the prompt box: the new default, and the old one until it retires. */
function ModelMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Model"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="model" className={toolClass}>{modelLabel(w.model)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Model</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.model} onValueChange={(v) => a.onModel(v as Model)}>
        {MODELS.map((m) => (
          <DropdownMenuRadioItem key={m.id} value={m.id} data-model={m.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5">{m.label}<span className="text-xs font-normal leading-4 text-muted-foreground">{m.tag}</span></span>
              <span className="text-xs leading-4 text-muted-foreground">{m.note}</span>
            </span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** The minor notice: what changed, what you can do, Dismiss. */
function ModelNotice({ w, a }: { w: World; a: Acts }) {
  const id = useId();
  return (
    <section data-notice tabIndex={-1} aria-labelledby={`${id}-t`} className="relative flex flex-col gap-2 rounded-xl border bg-muted/40 py-2.5 pl-3 pr-9 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5">
        <Sparkle aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span><span id={`${id}-t`} className="font-medium">{NOTICE.title}.</span> {NOTICE.text}</span>
      </p>
      {w.open && (
        <ul id={`${id}-c`} data-changes className="flex list-disc flex-col gap-1 pl-[40px] text-sm leading-5">
          {NOTICE.changes.map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2 pl-[22px]">
        <Button type="button" size="xs" variant="ghost" data-action="what-changed" aria-expanded={w.open} aria-controls={`${id}-c`} onClick={a.onToggle}>
          What changed<ChevronDown aria-hidden className={cn("transition-transform", w.open && "rotate-180")} />
        </Button>
        <Button type="button" size="xs" variant="outline" data-action="keep" onClick={a.onKeep}>{NOTICE.keep}</Button>
        <span className={quiet}>Since {SINCE}</span>
      </div>
      <Button type="button" size="icon-xs" variant="ghost" data-action="dismiss" aria-label="Dismiss update" className="absolute right-2 top-2" onClick={a.onDismiss}><X aria-hidden /></Button>
    </section>
  );
}

/** The urgent notice: looks different, has no Dismiss, and stays until the notes are moved. */
function UrgentNotice({ w, a }: { w: World; a: Acts }) {
  const id = useId();
  if (w.urgent === "later") {
    return (
      <div data-urgent tabIndex={-1} role="group" aria-label="Action needed" className="flex flex-wrap items-center gap-2 rounded-xl border border-warning/50 bg-warning/10 px-3 py-2 outline-offset-2">
        <TriangleAlert aria-hidden className="size-4 shrink-0 text-warning" />
        <span className="text-sm leading-5">{URGENT.slim}</span>
        <Button type="button" size="xs" variant="outline" data-action="review" className="ml-auto" onClick={a.onReview}>Review</Button>
      </div>
    );
  }
  if (w.urgent === "moved") {
    return (
      <section data-urgent tabIndex={-1} aria-labelledby={`${id}-t`} className="relative flex items-start gap-1.5 rounded-xl border py-2.5 pl-3 pr-9 text-sm leading-5 outline-offset-2">
        <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span><span id={`${id}-t`} className="font-medium">{URGENT.title}.</span> {URGENT.done}</span>
        <Button type="button" size="icon-xs" variant="ghost" data-action="clear" aria-label="Dismiss" className="absolute right-2 top-2" onClick={a.onClear}><X aria-hidden /></Button>
      </section>
    );
  }
  return (
    <section data-urgent tabIndex={-1} aria-labelledby={`${id}-t`} className="flex flex-col gap-2 rounded-xl border border-warning/50 bg-warning/10 px-3 py-2.5 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
        <span className="flex flex-col gap-1">
          <span className="flex flex-wrap items-center gap-1.5"><span id={`${id}-t`} className="font-medium">{URGENT.title}</span><Badge variant="warning">Action needed</Badge></span>
          <span>{URGENT.text}</span>
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2 pl-[22px]">
        <Button type="button" size="xs" data-action="move" onClick={a.onMove}>{URGENT.move}</Button>
        <Button type="button" size="xs" variant="ghost" data-action="later" onClick={a.onLater}>{URGENT.later}</Button>
      </div>
      <p className={cn(quiet, "pl-[22px]")}>This stays until your notes are moved. {URGENT.emailed}</p>
    </section>
  );
}

/** Chat: the notices at the top, Maya's message and Atlas's answer, and the prompt box. */
export function UpdateNotificationsChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const showNotice = w.notice === "shown" && w.settings.chatNotices && !w.streaming;
  const showUrgent = w.urgent !== "none" && w.urgent !== "cleared" && !w.streaming;
  const done = !w.streaming;
  const lines = ANSWER.slice(0, w.lines);
  return (
    <div ref={frame} data-pattern="update-notifications" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span className="ml-auto"><WhatsNew w={w} a={a} box={frame} /></span>
      </div>
      <ChatShell minHeight={320}
        composer={
          <Composer box={box} value={text} onChange={setText} busy={w.streaming} onStop={a.onStop}
            onSend={() => { if (w.streaming) return; a.onSend(text.trim()); setText(""); }} placeholder="Reply to Atlas"
            tools={<ModelMenu w={w} a={a} box={box} />} />
        }>
        {(showUrgent || showNotice || (w.model === "pro1" && !w.streaming)) && (
          <div className="flex flex-col gap-2">
            {showUrgent && <UrgentNotice w={w} a={a} />}
            {showNotice && <ModelNotice w={w} a={a} />}
            {w.model === "pro1" && !w.streaming && (
              <p data-kept tabIndex={-1} className={cn(quiet, "flex items-center gap-1.5 rounded-lg border px-3 py-2 outline-offset-2")}><Check aria-hidden className="size-3.5 shrink-0" />{NOTICE.kept}</p>
            )}
          </div>
        )}
        <User>
          <span className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs leading-4"><FileText aria-hidden className="size-3.5 shrink-0" />{FILE}</span>
          <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        </User>
        <section data-answer tabIndex={-1} aria-label="Atlas's answer" aria-busy={w.streaming} className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">
          {lines[0] && <p>{lines[0]}</p>}
          {lines.length > 1 && <ul className="flex list-disc flex-col gap-1 pl-5">{lines.slice(1, 4).map((l) => <li key={l}>{l}</li>)}</ul>}
          {lines[4] && <p>{lines[4]}</p>}
          {w.streaming && <span aria-hidden className="inline-block h-4 w-1.5 animate-pulse rounded-sm bg-foreground/60" />}
          {done && w.settings.labelAnswers && (
            <p data-model-label className={cn(quiet, "flex items-center gap-1.5")}><Sparkle aria-hidden className="size-3.5" />Atlas Pro 2<Badge variant="secondary">New model</Badge></p>
          )}
        </section>
        {w.followed && (
          <>
            <User><p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.followed}</p></User>
            <p data-followup tabIndex={-1} className="text-sm leading-6 outline-offset-2">{FOLLOW}</p>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: one summary post in the team channel, not a notice for every person in it. */
export function UpdateNotificationsShared({ w, onSeen }: { w: World; onSeen: () => void }) {
  const uid = useId();
  const seen = POST.seen + (w.shared.seen ? 1 : 0);
  return (
    <Card size="sm" data-pattern="update-notifications" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{POST.channel} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{POST.members} people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-medium leading-5">{POST.title}</p>
        <p className="flex items-start gap-1.5 text-sm leading-5"><Sparkle aria-hidden className="mt-0.5 size-4 shrink-0" /><span>{POST.model}</span></p>
        <p className="flex items-start gap-1.5 rounded-lg border border-warning/50 bg-warning/10 px-2.5 py-2 text-sm leading-5">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <span><span className="font-medium">Action needed.</span> {POST.action}</span>
        </p>
        <p className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3.5" />{POST.by}. Each person also sees a notice in their own chat.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <span data-seen-count className={quiet}>{seen} of {POST.members} have seen this</span>
        {w.shared.seen
          ? <span data-shared-seen tabIndex={-1} className={cn(quiet, "ml-auto flex items-center gap-1 outline-offset-2")}><Check aria-hidden className="size-3.5" />You&apos;ve seen this</span>
          : <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-seen" onClick={onSeen}>Mark as seen</Button>}
      </div>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: What's new with every notice and its date, and how notices reach the person. */
export function UpdateNotificationsSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="update-notifications" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">What&apos;s new</p>
      <WhatsNewList w={w} full />
      <p className="border-t pt-3 text-sm font-medium leading-5">Notices</p>
      <label htmlFor={`${uid}-c`} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show changes in the chat</span><span className={quiet}>A short notice at the top, the first time a change matters.</span></span>
        <Switch id={`${uid}-c`} data-setting="chat-notices" checked={w.settings.chatNotices} onCheckedChange={(v) => onSet({ chatNotices: v })} />
      </label>
      <label htmlFor={`${uid}-l`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Label answers from a new model</span><span className={quiet}>Once, under its first answer.</span></span>
        <Switch id={`${uid}-l`} data-setting="label-answers" checked={w.settings.labelAnswers} onCheckedChange={(v) => onSet({ labelAnswers: v })} />
      </label>
      <div className={row}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Changes that need action</span><span className={quiet}>Shown until you act, and emailed. A feature being removed, or a change to how your data is kept.</span></span>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <label htmlFor={`${uid}-d`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Monthly email of what&apos;s new</span><span className={quiet}>Smaller changes, in one email.</span></span>
        <Switch id={`${uid}-d`} data-setting="digest" checked={w.settings.digest} onCheckedChange={(v) => onSet({ digest: v })} />
      </label>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Notices never appear while Atlas is writing an answer.</p>
    </Card>
  );
}
