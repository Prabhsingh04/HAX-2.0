"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Check, CircleAlert, Copy, Download, LoaderCircle, Lock, Settings, ShieldCheck, ThumbsDown, ThumbsUp, Trash2, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutPanel } from "../patterns/Composer";
import { ASK, CHANNEL, CHAT_COUNT, CHOICE, EXPORT, FEEDBACK, POLICY, REASONS, REPLY, TODAY, type World } from "./model";

// Data Ownership (shadcn/ui): the person's chats are theirs to see, take out, delete, and decide on,
// as in ChatGPT's Data controls and Claude's privacy settings.
//   · Settings: one switch in plain words, what each side means and how long data is kept, the choice
//     dated; turning it off says what it can't undo; Export (a request with progress, then a link) and
//     Delete all chats. On a team plan the admin's policy shows as a locked row with who set it.
//   · Chat: a thumbs-down asks before it includes the conversation, with No as the default.
//   · Shared UI: in a channel, the person's choice covers only their own messages.

export type Acts = {
  onSend: () => void;
  onDataControls: () => void;
  onRateUp: () => void;
  onAsk: (open: boolean) => void;
  onInclude: (v: boolean) => void;
  onSendFeedback: () => void;
  onSharedAsk: (open: boolean) => void;
  onSharedInclude: (v: boolean) => void;
  onSharedSend: () => void;
  onSwitch: (v: boolean) => void;
  onConfirmOff: () => void;
  onKeepOn: () => void;
  onExport: () => void;
  onDownload: () => void;
  onDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const team = (w: World) => w.plan === "team";

/** One line saying what happens to this chat, under the prompt box. */
function dataLine(w: World) {
  if (team(w)) return `${POLICY.workspace} workspace: chats aren't used for training (set by ${POLICY.by}).`;
  return w.improve ? "Your chats may be used to improve Atlas." : "Your chats aren't used to improve Atlas.";
}

/** The include-this-conversation choice in a rating: off by default, or locked by the workspace. */
function IncludeRow({ w, checked, onChange, label, note }: { w: World; checked: boolean; onChange: (v: boolean) => void; label: string; note: string }) {
  const id = useId();
  if (team(w)) {
    return <p data-include-locked className={cn(quiet, "flex items-start gap-1.5")}><Lock aria-hidden className="mt-px size-3.5 shrink-0" />{FEEDBACK.locked}</p>;
  }
  return (
    <div className="flex items-start gap-2.5 rounded-lg border px-3 py-2.5">
      <Checkbox id={id} data-include checked={checked} onCheckedChange={(v) => onChange(v === true)} aria-describedby={`${id}-n`} className="mt-0.5" />
      <span className="flex flex-col gap-0.5">
        <label htmlFor={id} className="cursor-pointer text-sm leading-5">{label}</label>
        <span id={`${id}-n`} className={quiet}>{note} {FEEDBACK.leaveOff}</span>
      </span>
    </div>
  );
}

/** Thumbs-down: what went wrong, an optional note, and whether to include the conversation (No by default). */
function RateDown({ open, onOpenChange, box, w, checked, onInclude, onSend, label, note, title }: {
  open: boolean; onOpenChange: (o: boolean) => void; box: RefObject<HTMLDivElement | null>; w: World;
  checked: boolean; onInclude: (v: boolean) => void; onSend: () => void; label: string; note: string; title: string;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const uid = useId();
  return (
    <FlyoutPanel open={open} onOpenChange={onOpenChange} box={box} side="bottom" width={340} label={title} returnFocus={false}
      trigger={<Button type="button" size="icon-sm" variant="ghost" aria-label="Bad reply" data-action="rate-down" aria-pressed={open || w.rating === "sent"}><ThumbsDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium leading-5">{title}</p>
        <div role="group" aria-label="What went wrong" className="flex flex-wrap gap-1.5">
          {REASONS.map((r) => {
            const on = picked.includes(r);
            return <Button key={r} type="button" size="xs" variant={on ? "secondary" : "outline"} aria-pressed={on} data-reason className="rounded-full font-normal"
              onClick={() => setPicked(on ? picked.filter((x) => x !== r) : [...picked, r])}>{r}</Button>;
          })}
        </div>
        <label htmlFor={`${uid}-t`} className="sr-only">Tell us more (optional)</label>
        <Textarea id={`${uid}-t`} rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell us more (optional)" className="min-h-14 text-sm" />
        <IncludeRow w={w} checked={checked} onChange={onInclude} label={label} note={note} />
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" data-action="send-feedback" onClick={onSend}>Send feedback</Button>
          <Button type="button" size="sm" variant="ghost" data-action="cancel-feedback" onClick={() => onOpenChange(false)}>Cancel</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

function Sent({ included, what }: { included: boolean; what: string }) {
  return (
    <p data-feedback-sent tabIndex={-1} className={cn(quiet, "flex items-center gap-1.5 outline-offset-2")}>
      <Check aria-hidden className="size-3.5" />Feedback sent {included ? `with ${what}.` : `without ${what}.`}
    </p>
  );
}

/** Chat: the reply, its rating, and a line under the prompt box saying what happens to this chat. */
export function DataOwnershipChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  return (
    <div ref={frame} data-pattern="data-ownership" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={w.rating === "asking" ? 510 : 300}
        composer={
          <Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(); setText(""); }} placeholder="Reply to Atlas"
            note={<span data-data-line className="flex flex-wrap items-center gap-x-1.5">
              {team(w) ? <Lock aria-hidden className="size-3" /> : <ShieldCheck aria-hidden className="size-3" />}{dataLine(w)}
              <button type="button" data-action="data-controls" onClick={a.onDataControls} className="underline underline-offset-2 hover:text-foreground">Data controls</button>
            </span>} />
        }>
        {w.del === "done" ? (
          <p data-deleted className={cn(quiet, "flex items-center gap-1.5 py-2")}><Trash2 aria-hidden className="size-3.5" />Your {CHAT_COUNT} chats were deleted on {TODAY}. Start a new one below.</p>
        ) : (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-answer aria-label="Atlas's reply" className="flex flex-col gap-2 text-sm leading-6">
              <p className="font-medium">{REPLY[0]}</p>
              <p>{REPLY[1]}</p>
              <p>{REPLY[2]}</p>
            </section>
            <div className="-mt-2 flex flex-col gap-1.5">
              <div role="group" aria-label="Reply actions" className="flex items-center gap-0.5">
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Copy" data-action="copy"><Copy aria-hidden /></Button>
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Good reply" data-action="rate-up" aria-pressed={w.rating === "up"} onClick={a.onRateUp}><ThumbsUp aria-hidden /></Button>
                <RateDown open={w.rating === "asking"} onOpenChange={a.onAsk} box={frame} w={w} checked={w.included} onInclude={a.onInclude} onSend={a.onSendFeedback}
                  title="What went wrong?" label={FEEDBACK.include} note={FEEDBACK.includeNote} />
              </div>
              {w.rating === "up" && <p className={quiet}>Thanks. Only your rating was sent.</p>}
              {w.rating === "sent" && <Sent included={w.included} what="this conversation" />}
            </div>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** "Your data here": what the person's choice covers in this channel, and what it never covers. */
function ChannelData({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const mine = team(w)
    ? `No one's messages in ${POLICY.workspace} are used for training. Set by ${POLICY.by} (${POLICY.role}) on ${POLICY.since}.`
    : w.improve ? `Your messages here may be used to improve Atlas (your choice since ${w.since}).` : `Your messages here aren't used for training (your choice since ${w.since}).`;
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={320} label="Your data in this channel"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="channel-data" className="gap-1 text-muted-foreground"><ShieldCheck aria-hidden />Your data here</Button>}>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-medium leading-5">Your data in {CHANNEL.name}</p>
        <p data-channel-mine className="text-sm leading-5">{mine}</p>
        {!team(w) && <p className={quiet}>{CHANNEL.others}</p>}
        <Button type="button" size="sm" variant="outline" className="w-fit" data-action="channel-settings" onClick={() => { setOpen(false); a.onDataControls(); }}><Settings aria-hidden />Data controls</Button>
      </div>
    </FlyoutPanel>
  );
}

/** Shared UI: #deals, seen by Maya. Rating a reply can include only her own messages. */
export function DataOwnershipShared({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const frame = useRef<HTMLDivElement>(null);
  return (
    <div ref={frame} data-pattern="data-ownership" className="flex flex-col gap-4" style={{ minHeight: w.shared.rating === "asking" ? 550 : undefined }}>
      <Card size="sm" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
        <div className="flex items-start gap-2">
          <div className="flex flex-col gap-0.5">
            <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL.name} · Atlas</p>
            <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{CHANNEL.people} people · you&apos;re Maya Chen</p>
          </div>
          <span className="ml-auto"><ChannelData w={w} a={a} box={frame} /></span>
        </div>
        <ul aria-label="Thread" className="flex flex-col gap-2.5 border-t pt-3">
          {CHANNEL.thread.map((m) => (
            <li key={m.who} className="flex flex-col gap-0.5 text-sm leading-5">
              <span className="font-medium">{m.who}{m.who === "Maya Chen" && <span className="font-normal text-muted-foreground"> (you)</span>}</span>
              <span>{m.text}</span>
            </li>
          ))}
          <li className="flex flex-col gap-0.5 text-sm leading-5">
            <span className="flex items-center gap-1.5 font-medium">Atlas<Badge variant="secondary">AI</Badge></span>
            <span>{CHANNEL.reply}</span>
            <span className="mt-1 flex items-center gap-0.5">
              <RateDown open={w.shared.rating === "asking"} onOpenChange={a.onSharedAsk} box={frame} w={{ ...w, rating: w.shared.rating }}
                checked={w.shared.included} onInclude={a.onSharedInclude} onSend={a.onSharedSend}
                title="What went wrong?" label="Include my messages from this thread"
                note="Sends your 1 message and Atlas's reply. Jordan's message is never included; he decides for his own." />
            </span>
            {w.shared.rating === "sent" && <Sent included={w.shared.included} what="your message" />}
          </li>
        </ul>
      </Card>
    </div>
  );
}

function Row({ title, note, children, id }: { title: ReactNode; note?: ReactNode; children?: ReactNode; id?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-t pt-3">
      <div className="flex flex-col gap-0.5"><span id={id} className="text-sm leading-5">{title}</span>{note && <span className={quiet}>{note}</span>}</div>
      {children}
    </div>
  );
}

/** Settings panel: the one switch, said plainly and dated; Export; Delete all chats. */
export function DataOwnershipSettings({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const locked = team(w);
  const on = w.improve;
  return (
    <Card size="sm" data-pattern="data-ownership" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Data controls</p>
        <p className={quiet}>Maya Chen · {locked ? `${POLICY.workspace} workspace (Team plan)` : "Personal plan"}</p>
      </div>

      <div className="flex flex-col gap-2.5 border-t pt-3">
        <div className="flex items-start justify-between gap-3">
          {locked
            ? <span className="text-sm font-medium leading-5">{CHOICE.title}</span>
            : <label htmlFor={`${uid}-s`} className="cursor-pointer text-sm font-medium leading-5">{CHOICE.title}</label>}
          {locked
            ? <span data-locked className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Off</span>
            : <Switch id={`${uid}-s`} data-setting="improve" checked={on || w.confirmOff} onCheckedChange={a.onSwitch} aria-describedby={`${uid}-d`} />}
        </div>
        <dl id={`${uid}-d`} className="flex flex-col gap-1.5">
          {([["On", CHOICE.on, on], ["Off", CHOICE.off, !on]] as const).map(([k, v, cur]) => (
            <div key={k} data-side={k.toLowerCase()} data-current={cur || undefined} className={cn("flex gap-2 rounded-md px-2 py-1.5 text-xs leading-4", cur ? "bg-muted text-foreground" : "text-muted-foreground")}>
              <dt className="w-7 shrink-0 font-medium">{k}</dt><dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className={quiet}>{CHOICE.either}</p>
        {locked ? (
          <p data-policy className="flex items-start gap-1.5 rounded-lg border px-3 py-2 text-xs leading-4">
            <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
            <span>Set by <span className="font-medium">{POLICY.by}</span> ({POLICY.role}) for the {POLICY.workspace} workspace on {POLICY.since}. Ask {POLICY.by.split(" ")[0]} to change it.</span>
          </p>
        ) : (
          <p data-since className={quiet}>Your choice: <span className="font-medium text-foreground">{on ? "On" : "Off"}</span> since {w.since}.{on && w.since === TODAY ? ` ${CHOICE.turnedOn}` : ""}</p>
        )}
        {w.confirmOff && (
          <div data-confirm-off role="group" aria-label="Turn off Improve Atlas" tabIndex={-1} className="flex flex-col gap-2 rounded-xl border bg-muted/50 px-3 py-2.5 outline-offset-2">
            <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">Turn it off?</span> {CHOICE.cantUndo}</span></p>
            <div className="flex flex-wrap gap-1.5 pl-[22px]">
              <Button type="button" size="xs" data-action="confirm-off" onClick={a.onConfirmOff}>Turn off</Button>
              <Button type="button" size="xs" variant="ghost" data-action="keep-on" onClick={a.onKeepOn}>Keep on</Button>
            </div>
          </div>
        )}
      </div>

      <Row title="Export data" note={EXPORT.what}>
        {w.exp.status === "idle" && <Button type="button" size="sm" variant="outline" data-action="export" onClick={a.onExport}>Export</Button>}
      </Row>
      {w.exp.status === "preparing" && (
        <div data-export-progress tabIndex={-1} className="-mt-1 flex flex-col gap-1.5 outline-offset-2">
          <Progress value={w.exp.pct} aria-label="Export progress" />
          <p className={cn(quiet, "flex items-center gap-1.5")}><LoaderCircle aria-hidden className="size-3.5 animate-spin" />Preparing your export… {w.exp.pct}%. You can leave this page; we&apos;ll email you the link.</p>
        </div>
      )}
      {w.exp.status === "ready" && (
        <div data-export-ready className="-mt-1 flex items-center gap-2 rounded-lg border px-3 py-2">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm leading-5">{EXPORT.file} · {EXPORT.size}</span>
            <span className={quiet}>Ready. The link works until {EXPORT.expires}.</span>
          </span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="download" onClick={a.onDownload}><Download aria-hidden />Download</Button>
        </div>
      )}

      <Row title="Delete all chats" note={w.del === "done" ? <span data-delete-done tabIndex={-1} className="outline-offset-2">{CHAT_COUNT} chats deleted on {TODAY}. Erased from our systems within 30 days.</span> : `Removes all ${CHAT_COUNT} chats from your history.`}>
        {w.del === "idle" && <Button type="button" size="sm" variant="outline" data-action="delete" onClick={a.onDelete}><Trash2 aria-hidden />Delete all</Button>}
      </Row>
      {w.del === "confirm" && (
        <div data-confirm-delete role="group" aria-label="Delete all chats" tabIndex={-1} className="-mt-1 flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 outline-offset-2">
          <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" /><span><span className="font-medium">Delete all {CHAT_COUNT} chats?</span> This can&apos;t be undone. Chats already used for training stay in those models.</span></p>
          <div className="flex flex-wrap gap-1.5 pl-[22px]">
            <Button type="button" size="xs" variant="destructive" data-action="confirm-delete" onClick={a.onConfirmDelete}>Delete all {CHAT_COUNT} chats</Button>
            <Button type="button" size="xs" variant="ghost" data-action="cancel-delete" onClick={a.onCancelDelete}>Cancel</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
