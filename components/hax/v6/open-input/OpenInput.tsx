"use client";
import { useId, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ChevronRight, CircleX, Clock, FileText, LoaderCircle, Pencil, SendHorizontal, Square, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ANSWERS, PASTE, mentions, sendKeys, type World } from "./model";

// Open Input (shadcn/ui): the free-form field itself. ChatGPT and Claude grow the field as you type,
// with Enter to send and Shift+Enter for a line; Claude turns a long paste into an attachment; Send
// becomes Stop while a reply is written, and Claude Code reads what you type while it works at its next
// step; a sent message can be edited and resent, keeping the earlier answer. Here: a growing field with
// the send keys said, long pastes kept apart, typing never blocked while Atlas works (Stop beside Send,
// a queued note that can be cancelled), edit and resend with both answers kept, and in a channel a clear
// sign of who a message goes to. Research and spec on the HAX Components board (8 Dec).

/** Send on Enter (or Ctrl/⌘+Enter), as the person chose; never on a composing IME keystroke. */
const onKeys = (enterSends: boolean, send: () => void) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
  const mod = e.metaKey || e.ctrlKey;
  if ((enterSends && !e.shiftKey && !mod) || (!enterSends && mod)) { e.preventDefault(); send(); }
};

type FieldProps = { w: World; value: string; label: string; placeholder: string; hint: string; onText: (t: string) => void; onSend: () => void; children?: ReactNode; working?: boolean; onStop?: () => void; canSendEmpty?: boolean };

function Field({ w, value, label, placeholder, hint, onText, onSend, children, working, onStop, canSendEmpty }: FieldProps) {
  const uid = useId();
  const can = !!value.trim() || !!canSendEmpty;
  const send = () => { if (can) onSend(); };
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); send(); }} className="flex flex-col gap-2 rounded-xl border p-2">
      {children}
      <label htmlFor={`${uid}-c`} className="sr-only">{label}</label>
      <Textarea id={`${uid}-c`} data-composer value={value} onChange={(e) => onText(e.target.value)} onKeyDown={onKeys(w.enterSends, send)} placeholder={placeholder} aria-describedby={`${uid}-h`} className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
      <div className="flex items-center justify-between gap-2">
        <p id={`${uid}-h`} className="px-1 text-xs leading-4 text-muted-foreground">{hint}</p>
        <div className="flex shrink-0 gap-1.5">
          {working && <Button type="button" size="icon" variant="outline" aria-label="Stop Atlas" data-action="stop" onClick={onStop}><Square aria-hidden /></Button>}
          <Button type="submit" size="icon" aria-label={working ? "Send (Atlas reads it at its next step)" : "Send"} data-action="send" disabled={!can}><SendHorizontal aria-hidden /></Button>
        </div>
      </div>
    </form>
  );
}

/** A long paste, kept apart from the request so the field stays readable. */
function Pasted({ open, onView, onRemove }: { open: boolean; onView: () => void; onRemove: () => void }) {
  const uid = useId();
  return (
    <div data-pasted className="flex flex-col gap-1.5 rounded-lg border bg-muted/40 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <FileText aria-hidden className="size-4 text-muted-foreground" />
        <span className="text-sm leading-5">Pasted text · {PASTE.lines} lines</span>
        <span className="text-xs leading-4 text-muted-foreground">{PASTE.from}</span>
        <span className="ml-auto flex gap-1">
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2" aria-expanded={open} aria-controls={`${uid}-p`} data-action="view" onClick={onView}>{open ? "Hide" : "View"}</Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2" aria-label="Remove pasted text" data-action="remove" onClick={onRemove}><CircleX aria-hidden />Remove</Button>
        </span>
      </div>
      {open && <ul id={`${uid}-p`} className="flex flex-col gap-0.5 pl-6 text-xs leading-4 text-muted-foreground">{PASTE.preview.map((l) => <li key={l}>{l}</li>)}<li>…and {PASTE.lines - PASTE.preview.length} more lines</li></ul>}
    </div>
  );
}

export type ChatProps = {
  w: World; view: boolean;
  onText: (t: string) => void; onSend: () => void; onStop: () => void; onUnqueue: () => void;
  onView: () => void; onRemove: () => void;
  onEdit: () => void; onEditText: (t: string) => void; onResend: () => void; onCancelEdit: () => void; onShow: (i: number) => void;
};

/** Chat: the field grows; it stays open while Atlas works; a sent message can be edited and resent. */
export function InputChat(p: ChatProps) {
  const { w } = p;
  const uid = useId();
  const n = w.versions.length;
  return (
    <div data-pattern="open-input" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} status={w.step === "working" ? "working" : "idle"} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.step === "working" && (
        <>
          <p className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.sent}</p>
          <p className="flex items-center gap-1.5 text-sm leading-5"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Reading this week&apos;s Starter launch tickets in Jira…</p>
          {w.queued && (
            <p data-queued tabIndex={-1} className="flex flex-wrap items-center gap-x-2 gap-y-1 self-end rounded-2xl border border-dashed px-3 py-2 text-sm leading-5 outline-offset-2">
              <Clock aria-hidden className="size-4 text-muted-foreground" /><span>Queued: {w.queued}</span>
              <span className="text-xs leading-4 text-muted-foreground">Atlas reads it at its next step.</span>
              <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="unqueue" onClick={p.onUnqueue}>Cancel</Button>
            </p>
          )}
        </>
      )}
      {w.step === "edit" && (
        <>
          {w.editing ? (
            <form onSubmit={(e) => { e.preventDefault(); if (w.editText.trim()) p.onResend(); }} className="flex flex-col gap-2 self-stretch rounded-2xl border p-2 sm:ml-[15%]">
              <label htmlFor={`${uid}-e`} className="sr-only">Edit your message</label>
              <Textarea id={`${uid}-e`} data-edit value={w.editText} onChange={(e) => p.onEditText(e.target.value)} onKeyDown={onKeys(w.enterSends, () => w.editText.trim() && p.onResend())} className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
              <p className="px-1 text-xs leading-4 text-muted-foreground">Atlas writes a new answer. The one you have now is kept.</p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" size="sm" variant="outline" data-action="cancel-edit" onClick={p.onCancelEdit}>Cancel</Button>
                <Button type="submit" size="sm" data-action="resend" disabled={!w.editText.trim()}>Save and resend</Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col items-end gap-1">
              <p data-sent-text className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.versions[w.shown]}</p>
              <div className="flex items-center gap-1">
                {n > 1 && (
                  <span className="flex items-center gap-0.5 text-xs leading-4 text-muted-foreground">
                    <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Earlier version" data-action="prev" disabled={w.shown === 0} onClick={() => p.onShow(w.shown - 1)}><ChevronRight aria-hidden className="rotate-180" /></Button>
                    <span data-version tabIndex={-1} aria-live="polite" className="outline-offset-2">{w.shown + 1} / {n}</span>
                    <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Later version" data-action="next" disabled={w.shown === n - 1} onClick={() => p.onShow(w.shown + 1)}><ChevronRight aria-hidden /></Button>
                  </span>
                )}
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" data-action="edit" onClick={p.onEdit}><Pencil aria-hidden />Edit</Button>
              </div>
            </div>
          )}
          <p data-answer tabIndex={-1} className="text-sm leading-5 outline-offset-2">{ANSWERS[Math.min(w.shown, ANSWERS.length - 1)]}</p>
        </>
      )}
      <Field
        w={w} value={w.text} label="Message Atlas" placeholder="Message Atlas" hint={sendKeys(w.enterSends)} onText={p.onText} onSend={p.onSend}
        working={w.step === "working"} onStop={p.onStop} canSendEmpty={w.step === "paste" && w.attached}
      >
        {w.step === "paste" && w.attached && <Pasted open={p.view} onView={p.onView} onRemove={p.onRemove} />}
      </Field>
      {w.step === "paste" && !w.attached && !w.pasteAsFile && <p className="-mt-2 text-xs leading-4 text-muted-foreground">Long pastes go into the box as text. Change this in Settings.</p>}
    </div>
  );
}

/** Shared UI: in a channel, a message goes to people unless Atlas is mentioned. */
export function InputChannel({ w, onText, onMention, onSend }: { w: World; onText: (t: string) => void; onMention: () => void; onSend: () => void }) {
  const uid = useId();
  const to = mentions(w.channelText);
  const answered = w.posted && mentions(w.posted);
  return (
    <Card size="sm" data-pattern="open-input" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#starter-launch</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 members</p>
      </div>
      <div className="flex flex-col gap-1 border-t pt-3">
        <span className="text-sm font-medium leading-5">Priya Shah</span>
        <p className="text-sm leading-5">EU card payments are still timing out in staging.</p>
      </div>
      {w.posted && (
        <div className="flex flex-col gap-1 border-t pt-3">
          <span className="text-sm font-medium leading-5">Maya Chen</span>
          <p data-posted tabIndex={-1} className="whitespace-pre-wrap text-sm leading-5 outline-offset-2">{w.posted}</p>
          {answered && <span className="mt-1 flex flex-wrap items-center gap-2"><AgentMark agent={AGENTS.atlas} status="working" /><span className="text-sm leading-5 text-muted-foreground">Atlas is checking the EU payments tickets…</span></span>}
        </div>
      )}
      <Field
        w={w} value={w.channelText} label="Message #starter-launch" placeholder="Message #starter-launch"
        hint={to ? "Atlas answers here, in the channel." : "Goes to the 12 people here. Atlas answers only if you mention @Atlas."}
        onText={onText} onSend={onSend}
      >
        {!to && <Button type="button" size="sm" variant="outline" className="self-start" data-action="mention" onClick={onMention}>@ Mention Atlas</Button>}
      </Field>
    </Card>
  );
}

/** Settings panel: how the field sends, long pastes, and drafts. */
export function InputSettings({ w, onEnter, onPaste, onDrafts }: { w: World; onEnter: (v: boolean) => void; onPaste: (v: boolean) => void; onDrafts: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="open-input" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Message box</p>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-e`} className="text-xs font-medium leading-4">Send with</p>
        <ToggleGroup type="single" data-field="enter" value={w.enterSends ? "enter" : "mod"} onValueChange={(v) => v && onEnter(v === "enter")} aria-labelledby={`${uid}-e`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="enter" className="px-3">Enter</ToggleGroupItem>
          <ToggleGroupItem value="mod" className="px-3">Ctrl+Enter or ⌘+Enter</ToggleGroupItem>
        </ToggleGroup>
        <p className="text-xs leading-4 text-muted-foreground">{sendKeys(w.enterSends)}.</p>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-p`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Turn long pastes into attachments</span><span className="text-xs leading-4 text-muted-foreground">Over 20 lines. You can open or remove them before sending.</span></label>
        <Switch id={`${uid}-p`} data-setting="paste" checked={w.pasteAsFile} onCheckedChange={onPaste} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-d`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep unsent text when I leave a chat</span><span className="text-xs leading-4 text-muted-foreground">On this device only.</span></label>
        <Switch id={`${uid}-d`} data-setting="drafts" checked={w.drafts} onCheckedChange={onDrafts} />
      </div>
    </Card>
  );
}
