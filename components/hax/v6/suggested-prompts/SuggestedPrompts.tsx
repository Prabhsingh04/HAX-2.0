"use client";
import { useId, type FormEvent } from "react";
import { Lock, MessageSquareReply, SendHorizontal, ShieldCheck, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ANSWER, CATS, FOLLOW, FOR_YOU, GENERAL, SHARED, type Cat, type Prompt, type World } from "./model";

// Suggested Prompts (shadcn/ui): a few ready-made asks that help people start. ChatGPT and Claude show
// starters on an empty chat, and Claude groups more under categories; picking one in Claude fills the
// box rather than sending it; Perplexity and Copilot suggest follow-ups under an answer. Here: three
// prompts grounded in what Maya has, each saying where it comes from; categories for more; a pick fills
// the box to edit and nothing is sent until she presses Send; follow-ups tied to the answer, with an
// action marked as asking first; in a shared project chat, suggestions from the project only; and an
// easy way to hide them or make them less personal. Research and spec on the HAX Components board (8 Dec).

/** One suggestion: the ask, and where it comes from. Wraps on narrow screens. */
function Chip({ p, onPick }: { p: Prompt; onPick: (p: Prompt) => void }) {
  return (
    <Button type="button" variant="outline" size="sm" data-prompt={p.id} onClick={() => onPick(p)} className="h-auto min-h-8 max-w-full flex-col items-start gap-0 whitespace-normal rounded-2xl px-3 py-1.5 text-left">
      <span className="text-sm leading-5">{p.text}</span>
      {(p.why || p.asks) && <span className="flex items-center gap-1 text-xs font-normal leading-4 text-muted-foreground">{p.asks && <ShieldCheck aria-hidden className="size-3" />}{p.asks ? "Atlas asks before posting" : p.why}</span>}
    </Button>
  );
}

function Composer({ value, label, onText, onSend }: { value: string; label: string; onText: (t: string) => void; onSend: () => void }) {
  const uid = useId();
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (value.trim()) onSend(); }} className="flex items-center gap-2 rounded-xl border p-1.5 pl-3">
      <label htmlFor={`${uid}-c`} className="sr-only">{label}</label>
      <Input id={`${uid}-c`} data-composer value={value} onChange={(e) => onText(e.target.value)} placeholder={label} className="h-9 border-0 px-0 shadow-none focus-visible:ring-0" />
      <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!value.trim()}><SendHorizontal aria-hidden /></Button>
    </form>
  );
}

export type ChatProps = { w: World; onText: (t: string) => void; onSend: () => void; onPick: (p: Prompt) => void; onCat: (c: Cat | null) => void; onHide: () => void };

/** Chat: grounded starters and categories before the first message; follow-ups after an answer. */
export function PromptsChat({ w, onText, onSend, onPick, onCat, onHide }: ChatProps) {
  const uid = useId();
  const starting = w.step === "start" || w.step === "category" || w.step === "picked";
  const list = w.personal ? FOR_YOU : GENERAL;
  const cat = CATS.find((c) => c.id === w.cat)!;
  return (
    <div data-pattern="suggested-prompts" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.step === "follow" && (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.sent}</p>
          <p className="text-sm leading-5">{ANSWER}</p>
          {w.on && w.followups && (
            <section aria-labelledby={`${uid}-f`} className="flex flex-col gap-1.5">
              <h4 id={`${uid}-f`} className="flex items-center gap-1 text-xs font-medium leading-4 text-muted-foreground"><MessageSquareReply aria-hidden className="size-3.5" />Follow-ups</h4>
              <div className="flex flex-wrap gap-2">{FOLLOW.map((p) => <Chip key={p.id} p={p} onPick={onPick} />)}</div>
            </section>
          )}
        </>
      )}
      {starting && <p className="text-base font-medium leading-6">What should Atlas work on?</p>}
      <Composer value={w.text} label={w.step === "follow" ? "Reply to Atlas" : "Message Atlas"} onText={onText} onSend={onSend} />
      {(w.step === "picked" || (w.step === "follow" && FOLLOW.some((f) => f.fill === w.text))) && <p data-filled className="-mt-2 text-xs leading-4 text-muted-foreground">Filled in for you to change. Nothing is sent until you press Send.</p>}
      {starting && w.on && (
        <section aria-labelledby={`${uid}-s`} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h4 id={`${uid}-s`} className="text-xs font-medium leading-4 text-muted-foreground">{w.step === "category" ? `${cat.label} ideas` : "Suggestions"}</h4>
            <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="hide" onClick={onHide}>Hide suggestions</Button>
          </div>
          <div data-list className="flex flex-wrap gap-2">{(w.step === "category" ? cat.prompts : list).map((p) => <Chip key={p.id} p={p} onPick={onPick} />)}</div>
          {w.step !== "category" && (
            <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />{w.personal ? "Based on your calendar, mail and recent asks. Only you see these." : "General ideas. Atlas isn't using your mail or calendar for suggestions."}</p>
          )}
          <div role="group" aria-label="More ideas by type" className="flex flex-wrap gap-2 border-t pt-3">
            {CATS.map((c) => {
              const on = w.step === "category" && w.cat === c.id;
              return <Button key={c.id} type="button" size="sm" variant={on ? "secondary" : "ghost"} aria-pressed={on} data-cat={c.id} onClick={() => onCat(on ? null : c.id)}>{c.label}</Button>;
            })}
          </div>
        </section>
      )}
      {starting && !w.on && <p className="text-xs leading-4 text-muted-foreground">Suggestions are off. Turn them back on in Settings.</p>}
    </div>
  );
}

/** Shared UI: in a project chat, suggestions come from the project only, never anyone's own data. */
export function PromptsShared({ w, onPick, onText, onSend }: { w: World; onPick: (p: Prompt) => void; onText: (t: string) => void; onSend: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="suggested-prompts" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Starter launch · project chat</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 members</p>
      </div>
      {w.posted && (
        <div className="flex flex-col gap-1 border-t pt-3">
          <span className="text-sm font-medium leading-5">Maya Chen</span>
          <p data-posted tabIndex={-1} className="text-sm leading-5 outline-offset-2">{w.posted}</p>
          <span className="mt-1 flex items-center gap-2"><AgentMark agent={AGENTS.atlas} status="working" /><span className="text-sm leading-5 text-muted-foreground">Atlas is reading the project…</span></span>
        </div>
      )}
      <div className="flex flex-col gap-3 border-t pt-3">
        {w.on && !w.posted && (
          <>
            <div className="flex flex-wrap gap-2">{SHARED.map((p) => <Chip key={p.id} p={p} onPick={onPick} />)}</div>
            <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="mt-px size-3.5 shrink-0" />From the Starter launch project only. Nothing from anyone&apos;s own mail or calendar.</p>
          </>
        )}
        <Composer value={w.channelText} label="Message the project" onText={onText} onSend={onSend} />
      </div>
    </Card>
  );
}

/** Settings panel: show them, how personal they are, and follow-ups. */
export function PromptsSettings({ w, onOn, onPersonal, onFollowups }: { w: World; onOn: (v: boolean) => void; onPersonal: (v: boolean) => void; onFollowups: (v: boolean) => void }) {
  const uid = useId();
  const row = (id: string, key: string, label: string, note: string, checked: boolean, on: (v: boolean) => void, first?: boolean, disabled?: boolean) => (
    <div className={`flex items-start justify-between gap-3 ${first ? "" : "border-t pt-3"}`}>
      <label htmlFor={`${uid}-${id}`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">{label}</span><span className="text-xs leading-4 text-muted-foreground">{note}</span></label>
      <Switch id={`${uid}-${id}`} data-setting={key} checked={checked} disabled={disabled} onCheckedChange={on} />
    </div>
  );
  return (
    <Card size="sm" data-pattern="suggested-prompts" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Suggested prompts</p>
      {row("on", "on", "Show suggested prompts", "On a new chat. Picking one fills the box; nothing is sent until you press Send.", w.on, onOn, true)}
      {row("p", "personal", "Use my calendar, mail and recent asks", "Only you see suggestions based on these. Off: general ideas only.", w.personal, onPersonal, false, !w.on)}
      {row("f", "followups", "Suggest follow-ups after answers", "Up to three, tied to the answer.", w.followups, onFollowups, false, !w.on)}
    </Card>
  );
}
