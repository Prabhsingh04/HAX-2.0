"use client";
import { Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Lock, MessageSquareReply, Pencil, PencilLine, Quote, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ANSWER, ANSWER_EDITED, FOR, REFINE, SHARED, answerText, followReply, forLabel, sentencesAfter, words,
  type For, type Turn, type World,
} from "./model";

// Reply (shadcn/ui): refining an answer with follow-up messages, as Claude, ChatGPT and Codex do it.
//   · Select part of Atlas's answer: a small Reply button appears above it and puts the passage as a
//     quote above the prompt box (× removes it). The follow-up is about that part only, and Atlas's
//     answer changes that part and says what changed. The rest stands.
//   · Edit on your own message turns it into a text box with Cancel and Send. Sending starts a new
//     branch with a "‹ 2 / 2 ›" pager; the old branch and its follow-ups are kept.
//   · A message sent while Atlas is still writing waits above the prompt box and goes after, with
//     Send now and ×. Codex and Claude Code queue follow-ups the same way.
//   · In a shared thread a reply says who it's for, @Atlas or a person, so the right one answers.
// Keyboard: in the answer, Up and Down select a sentence, Enter replies to it, Esc clears it.

export type Acts = {
  onSel: (i: number | null) => void;
  onReply: (i: number) => void;
  onUnquote: () => void;
  onDraft: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  onEdit: () => void;
  onEditText: (v: string) => void;
  onEditCancel: () => void;
  onEditSend: () => void;
  onView: (i: number, dir: "prev" | "next") => void;
  onUnqueue: () => void;
  onSendNow: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end whitespace-pre-line rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The quoted passage over a sent message, as ChatGPT and Claude show it. */
function QuoteLine({ text, className }: { text: string; className?: string }) {
  return (
    <p data-quoted className={cn("flex max-w-[85%] items-start gap-1.5 text-xs leading-4 text-muted-foreground", className)}>
      <Quote aria-hidden className="mt-px size-3.5 shrink-0" /><span className="sr-only">Quoting: </span><span className="line-clamp-2">{text}</span>
    </p>
  );
}

/** The quote above the prompt box, with × to remove it. */
function QuoteChip({ text, onRemove }: { text: string; onRemove: () => void }) {
  return (
    <span data-quote className="flex min-w-0 max-w-full items-start gap-1.5 rounded-lg bg-muted py-1 pl-2 pr-0.5 text-xs leading-4">
      <Quote aria-hidden className="mt-px size-3.5 shrink-0 text-muted-foreground" />
      <span className="line-clamp-2 min-w-0 flex-1"><span className="sr-only">Replying to: </span>{text}</span>
      <Button type="button" size="icon-xs" variant="ghost" aria-label="Remove quote" data-action="unquote" onClick={onRemove}><X aria-hidden /></Button>
    </span>
  );
}

/**
 * An answer whose sentences can be replied to: select one with the mouse (or Up and Down), and a small
 * Reply button appears above it. Esc clears the selection; Enter replies.
 */
export function Sentences({ items, sel, enabled, onSel, onReply, label }: {
  items: string[]; sel: number | null; enabled: boolean; onSel: (i: number | null) => void; onReply: (i: number) => void; label: string;
}) {
  const body = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const on = enabled && sel !== null;
  useLayoutEffect(() => {
    if (!on || !body.current) { setPos(null); return; }
    const el = body.current.querySelector(`[data-sentence="${sel}"]`) as HTMLElement | null;
    if (!el) return;
    const b = body.current.getBoundingClientRect();
    const r = el.getClientRects()[0] ?? el.getBoundingClientRect();
    setPos({ top: r.top - b.top, left: Math.max(0, Math.min(r.left - b.left, b.width - 84)) });
  }, [on, sel, items]);
  const onMouseUp = () => {
    if (!enabled) return;
    const s = window.getSelection();
    if (!s || s.isCollapsed) { if (sel !== null) onSel(null); return; }
    const of = (n: Node | null) => (n instanceof Element ? n : n?.parentElement)?.closest<HTMLElement>("[data-sentence]") ?? null;
    const el = of(s.anchorNode) ?? of(s.focusNode);
    if (!el || !body.current?.contains(el)) return;
    s.removeAllRanges();
    onSel(Number(el.dataset.sentence));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!enabled || e.target !== e.currentTarget) return;
    const n = items.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      onSel(Math.max(0, Math.min(n - 1, (sel ?? (d > 0 ? -1 : n)) + d)));
    } else if (e.key === "Escape" && sel !== null) { e.preventDefault(); onSel(null); }
    else if (e.key === "Enter" && sel !== null) { e.preventDefault(); onReply(sel); }
  };
  return (
    <div className="relative">
      <div ref={body} data-sentences tabIndex={enabled ? 0 : undefined} role={enabled ? "group" : undefined} aria-label={enabled ? label : undefined}
        aria-describedby={enabled ? hint : undefined} onMouseUp={onMouseUp} onKeyDown={onKey} className="rounded-sm text-sm leading-6 outline-offset-4">
        {items.map((t, i) => (
          <Fragment key={i}>
            <span data-sentence={i} data-selected={on && sel === i ? "" : undefined} className={cn("rounded-sm transition-colors", on && sel === i && "bg-primary/15")}>{t}</span>
            {i < items.length - 1 && " "}
          </Fragment>
        ))}
      </div>
      {enabled && <p id={hint} className="sr-only">Select a sentence with the mouse, or with Up and Down, then Reply to ask about that part.{on ? ` Selected: ${items[sel!]}` : ""}</p>}
      {on && pos && (
        <Button type="button" size="xs" variant="outline" data-action="reply" aria-label={`Reply to: ${items[sel!]}`}
          className="absolute z-10 bg-background shadow-md" style={{ top: pos.top - 28, left: pos.left }} onClick={() => onReply(sel!)}>
          <MessageSquareReply aria-hidden />Reply
        </Button>
      )}
    </div>
  );
}

/** "‹ 2 / 2 ›" under the edited message: every version kept. */
function Pager({ i, n, disabled, onStep }: { i: number; n: number; disabled: boolean; onStep: (dir: -1 | 1) => void }) {
  return (
    <span role="group" aria-label="Versions of your message" data-pager className="flex items-center text-xs tabular-nums leading-4 text-muted-foreground">
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous version" data-dir="prev" disabled={disabled || i === 0} onClick={() => onStep(-1)}><ChevronLeft aria-hidden /></Button>
      <span aria-label={`Version ${i + 1} of ${n}`}>{i + 1} / {n}</span>
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Next version" data-dir="next" disabled={disabled || i === n - 1} onClick={() => onStep(1)}><ChevronRight aria-hidden /></Button>
    </span>
  );
}

/** Maya's own message: Edit turns it into a text box with Cancel and Send; the pager shows its versions. */
function Ask({ w, a }: { w: World; a: Acts }) {
  const id = useId();
  const n = w.prompts.length;
  if (w.editing) {
    const changed = w.editText.trim() && w.editText.trim() !== w.prompts[w.view].trim();
    const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Escape") { e.preventDefault(); a.onEditCancel(); }
      else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (changed) a.onEditSend(); }
    };
    return (
      <div data-editing className="flex w-[85%] flex-col gap-2 self-end rounded-2xl bg-muted p-2">
        <label htmlFor={id} className="sr-only">Edit your message</label>
        <Textarea id={id} data-edit-input value={w.editText} onChange={(e) => a.onEditText(e.target.value)} onKeyDown={onKey}
          onFocus={(e) => { const end = e.currentTarget.value.length; e.currentTarget.setSelectionRange(end, end); }} className="min-h-16 resize-none bg-background text-sm leading-5" />
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn(quiet, "mr-auto pl-1")}>Sending starts a new branch. This one is kept.</span>
          <Button type="button" size="sm" variant="ghost" data-action="edit-cancel" onClick={a.onEditCancel}>Cancel</Button>
          <Button type="button" size="sm" data-action="edit-send" disabled={!changed} onClick={a.onEditSend}>Send</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-end gap-0.5">
      <User>{w.prompts[w.view]}</User>
      <div className="-mr-1 flex items-center">
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Edit message" data-action="edit" disabled={w.writing} className="text-muted-foreground" onClick={a.onEdit}><Pencil aria-hidden /></Button>
        {n > 1 && <Pager i={w.view} n={n} disabled={w.writing} onStep={(d) => a.onView(w.view + d, d < 0 ? "prev" : "next")} />}
      </div>
    </div>
  );
}

/** The words written so far, with a caret while it's still writing. */
function Written({ text, shown, writing }: { text: string; shown: number; writing: boolean }) {
  return (
    <p className="text-sm leading-6">
      {words(text).slice(0, shown).join(" ")}
      {writing && <span aria-hidden className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-foreground/70" />}
    </p>
  );
}

/** Atlas's answer to the message on screen: written live, then (on the first branch) open to replies. */
function Answer({ w, a }: { w: World; a: Acts }) {
  const first = w.view === 0;
  const stopped = w.stopped === w.view;
  const done = !w.writing && !stopped;
  return (
    <section data-answer tabIndex={-1} aria-label="Atlas's answer" aria-busy={w.writing} className="flex flex-col gap-1.5 outline-offset-2">
      {(w.writing || stopped) && (
        <p className={cn(quiet, "flex items-center gap-1.5")}>
          {w.writing ? <Badge variant="secondary" data-badge="writing">Writing</Badge> : <Badge variant="outline" data-badge="stopped">Stopped early · kept</Badge>}
        </p>
      )}
      {!done ? <Written text={answerText(w.view)} shown={w.shown} writing={w.writing} />
        : first ? <Sentences items={ANSWER} sel={w.sel} enabled={w.settings.replyButton} onSel={a.onSel} onReply={a.onReply} label="Atlas's answer, by sentence" />
        : <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-6">{ANSWER_EDITED.map((t) => <li key={t}>{t}</li>)}</ul>}
    </section>
  );
}

/** A follow-up and Atlas's answer to it. A reply to a quote changes that part and says what changed. */
function TurnView({ t, i, turns }: { t: Turn; i: number; turns: Turn[] }) {
  if (t.kind === "follow") {
    return (
      <>
        <div className="flex flex-col items-end gap-1">
          {t.after !== "now" && <p className={cn(quiet, "flex items-center gap-1")}><Clock aria-hidden className="size-3.5" />{t.after === "queued" ? "Waited, then sent when Atlas finished" : "Stopped Atlas and sent"}</p>}
          <User>{t.text}</User>
        </div>
        <section data-turn={i} tabIndex={-1} aria-label="Atlas's answer to your follow-up" className="flex flex-col gap-1.5 text-sm leading-6 outline-offset-2">
          <p>{followReply(t.text)}</p>
        </section>
      </>
    );
  }
  const r = REFINE[t.on];
  const all = sentencesAfter(turns, i);
  return (
    <>
      <div className="flex flex-col items-end gap-1">
        <QuoteLine text={ANSWER[t.on]} className="self-end" />
        <User>{t.text}</User>
      </div>
      <section data-turn={i} tabIndex={-1} aria-label="Atlas's answer about the quoted part" className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">
        <p>{r.lead}</p>
        {t.scope === "part" ? (
          <p data-updated className="border-l-2 border-primary/40 pl-3">{r.updated}</p>
        ) : (
          <p data-updated-whole>
            {all.map((s, k) => (
              <Fragment key={k}>
                {k === t.on ? <mark className="rounded-sm bg-primary/15 px-0.5 text-foreground">{s}</mark> : s}
                {k < all.length - 1 && " "}
              </Fragment>
            ))}
          </p>
        )}
        <p data-changed className={cn(quiet, "flex items-start gap-1.5")}>
          <PencilLine aria-hidden className="mt-px size-3.5 shrink-0" />
          <span><span className="font-medium text-foreground">What changed:</span> {r.changed}. {t.scope === "part" ? "The rest of the answer still stands." : "The other points are as before."}</span>
        </p>
      </section>
    </>
  );
}

/** The message waiting while Atlas writes: it goes after, or now (which stops Atlas), or is removed. */
function QueuedBar({ text, a }: { text: string; a: Acts }) {
  return (
    <div data-queued role="group" aria-label="Queued message" className="flex items-start gap-2 rounded-xl border bg-muted/50 px-3 py-2">
      <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={quiet}>Queued · goes when Atlas finishes</span>
        <span className="truncate text-sm leading-5">{text}</span>
      </span>
      <Button type="button" size="xs" variant="outline" data-action="send-now" onClick={a.onSendNow}>Send now</Button>
      <Button type="button" size="icon-xs" variant="ghost" aria-label="Remove queued message" data-action="unqueue" onClick={a.onUnqueue}><X aria-hidden /></Button>
    </div>
  );
}

/** Chat: Maya's message (editable, with its versions), Atlas's answer, the follow-ups, and the prompt box. */
export function ReplyChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const turns = w.turns[w.view] ?? [];
  const quote = w.quote !== null ? ANSWER[w.quote] : null;
  const note = w.writing
    ? (w.settings.whileWriting === "queue" ? "Atlas is writing. A message you send now waits and goes after." : "Sending now stops Atlas. What it wrote is kept.")
    : undefined;
  return (
    <div data-pattern="reply" className="flex flex-col gap-4">
      <ChatShell minHeight={360}
        composer={
          <div className="flex flex-col gap-2">
            {w.queued && <QueuedBar text={w.queued} a={a} />}
            <Composer box={box} value={w.draft} onChange={a.onDraft} onSend={a.onSend} busy={w.writing} onStop={a.onStop}
              sendLabel={w.writing && w.settings.whileWriting === "queue" ? "Queue message" : "Send"}
              placeholder={quote ? "Ask about the quoted part" : w.writing ? "Add a follow-up" : "Reply to Atlas"}
              top={quote ? <QuoteChip text={quote} onRemove={a.onUnquote} /> : undefined}
              note={note} />
          </div>
        }>
        <Ask w={w} a={a} />
        <Answer w={w} a={a} />
        {turns.map((t, i) => <TurnView key={i} t={t} i={i} turns={turns} />)}
      </ChatShell>
    </div>
  );
}

export type SharedActs = {
  onSel: (i: number | null) => void;
  onReply: (i: number) => void;
  onUnquote: () => void;
  onTo: (f: For) => void;
  onDraft: (v: string) => void;
  onSend: () => void;
};

/** Who a thread reply is for: Atlas answers, or a person is mentioned and Atlas stays out. */
function ForMenu({ to, onTo, box }: { to: For; onTo: (f: For) => void; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={260} label="Who it's for"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="for" aria-label={`For: @${forLabel(to)}`} className={toolClass}>For @{forLabel(to)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Who it&apos;s for</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={to} onValueChange={(v) => onTo(v as For)}>
        {FOR.map((f) => (
          <DropdownMenuRadioItem key={f.id} value={f.id} data-for={f.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>@{f.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{f.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** Shared UI: #deals, where Atlas posted Maya's summary. Jordan replies to one sentence and says who it's for. */
export function ReplyShared({ w, a }: { w: World; a: SharedActs }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const s = w.shared;
  return (
    <Card size="sm" data-pattern="reply" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <section data-shared-post aria-label="Atlas's post" className="flex flex-col gap-2 rounded-xl border px-3 pb-2.5 pt-2">
        <p className={quiet}>Atlas · for Maya Chen · 14:12</p>
        <Sentences items={ANSWER} sel={s.sel} enabled onSel={a.onSel} onReply={a.onReply} label="Atlas's post, by sentence" />
      </section>
      {s.sent.length > 0 && (
        <ul aria-label="Thread" className="flex flex-col gap-3 border-l-2 pl-3">
          {s.sent.map((m, i) => (
            <li key={i} data-thread-reply={i} tabIndex={-1} className="flex flex-col gap-1.5 outline-offset-2">
              {m.on !== null && <QuoteLine text={ANSWER[m.on]} />}
              <p className="text-sm leading-5"><span className="font-medium">Jordan Lee</span> <span className="rounded bg-primary/10 px-1 font-medium">@{forLabel(m.to)}</span> {m.text}</p>
              {m.to === "atlas"
                ? <p className="text-sm leading-5"><span className="font-medium">Atlas</span> <span className="rounded bg-primary/10 px-1 font-medium">@Jordan Lee</span> {m.on !== null ? SHARED.answers[m.on] : SHARED.plain}</p>
                : <p className={cn(quiet, "flex items-center gap-1")}><Check aria-hidden className="size-3.5" />For Maya, so Atlas didn&apos;t answer. Maya was notified.</p>}
            </li>
          ))}
        </ul>
      )}
      <Composer box={box} value={s.draft} onChange={a.onDraft} onSend={a.onSend} label="Reply in thread" placeholder={s.quote !== null ? "Ask about the quoted part" : "Reply in thread"}
        top={s.quote !== null ? <QuoteChip text={ANSWER[s.quote]} onRemove={a.onUnquote} /> : undefined}
        tools={<ForMenu to={s.to} onTo={a.onTo} box={box} />} />
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: the Reply button, how much a reply changes, messages sent while Atlas writes, and edits. */
export function ReplySettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="reply" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Replies and follow-ups</p>
      <label htmlFor={`${uid}-r`} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show Reply when I select part of an answer</span><span className={quiet}>It puts the part as a quote above the prompt box.</span></span>
        <Switch id={`${uid}-r`} data-setting="reply-button" checked={w.settings.replyButton} onCheckedChange={(v) => onSet({ replyButton: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-s`} className="text-sm leading-5">When I reply to part of an answer</p>
        <RadioGroup value={w.settings.scope} onValueChange={(v) => onSet({ scope: v as World["settings"]["scope"] })} aria-labelledby={`${uid}-s`} className="gap-2">
          <label htmlFor={`${uid}-sp`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sp`} value="part" data-setting="scope-part" /><span className="text-sm leading-5">Show only the changed part, and say what changed</span></label>
          <label htmlFor={`${uid}-sw`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sw`} value="whole" data-setting="scope-whole" /><span className="text-sm leading-5">Show the whole answer again, with the change marked</span></label>
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-q`} className="text-sm leading-5">A message I send while Atlas is writing</p>
        <RadioGroup value={w.settings.whileWriting} onValueChange={(v) => onSet({ whileWriting: v as World["settings"]["whileWriting"] })} aria-labelledby={`${uid}-q`} className="gap-2">
          <label htmlFor={`${uid}-qq`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-qq`} value="queue" data-setting="queue" /><span className="text-sm leading-5">Waits, and goes when Atlas finishes</span></label>
          <label htmlFor={`${uid}-qs`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-qs`} value="stop" data-setting="stop" /><span className="text-sm leading-5">Stops Atlas and goes now</span></label>
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep the earlier version when I edit a message</span><span className={quiet}>An edit starts a new branch. The pager shows both.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">In shared threads, a reply always says who it&apos;s for.</p>
    </Card>
  );
}
