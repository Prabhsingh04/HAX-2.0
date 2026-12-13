"use client";
import { useId, type FormEvent, type KeyboardEvent } from "react";
import { CircleCheck, EyeOff, Lock, PencilLine, RotateCcw, SendHorizontal, Users, X, Zap } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ANSWER_LEAD, ASK, GHOST, ISSUE, OFFER_LINE, POINTS, left, type Suggestion, type World } from "./model";

// Suggestions (shadcn/ui): next steps offered beside an answer and in the box. Claude Code shows a guessed
// next prompt as grey text that Tab puts in the box; ChatGPT ends answers with “Want me to…?” and shows
// follow-up suggestions; the Codex app offers the next step as a button after a task. Here: a few next
// steps tied to this answer and set apart from it; a prompt fills the box and is never sent on its own; an
// action says what it does and who it reaches, and asks first; used ones go away; the grey suggestion takes
// Tab or Use, never Enter; and in a shared channel only the person who asked sees them. Research and spec
// on the HAX Components board (8 Dec).

export type Acts = {
  onPick: (s: Suggestion) => void; onCreate: () => void; onCancel: () => void; onUndo: () => void;
  onHide: () => void; onShow: () => void; onText: (t: string) => void; onUseGhost: () => void; onSend: () => void;
};

/** The next steps under an answer: prompts fill the box, actions ask first. */
function Row({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const items = left(w);
  if (!items.length) return null;
  return (
    <section data-row aria-labelledby={`${uid}-h`} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h4 id={`${uid}-h`} className="text-xs font-medium leading-4 text-muted-foreground">Next steps from this answer</h4>
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="hide" onClick={a.onHide}><X aria-hidden />Hide</Button>
      </div>
      <ul className="flex flex-col gap-1.5">
        {items.map((s) => (
          <li key={s.id}>
            <Button type="button" variant="outline" data-suggestion={s.id} onClick={() => a.onPick(s)} className="h-auto min-h-9 w-full justify-start gap-2 whitespace-normal py-1.5 text-left">
              {s.kind === "prompt" ? <PencilLine aria-hidden /> : <Zap aria-hidden />}
              <span className="flex-1 text-sm leading-5">{s.label}</span>
              <span className="sr-only">, </span><span className="shrink-0 text-xs font-normal leading-4 text-muted-foreground">{s.kind === "prompt" ? "Fills the box" : "Asks first"}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Before an action runs: what it will do, and who it reaches. */
function Confirm({ a }: { a: Acts }) {
  const uid = useId();
  const rows: [string, string][] = [["Title", ISSUE.title], ["Board", ISSUE.board], ["Assign to", ISSUE.who]];
  return (
    <section data-confirm tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3 outline-offset-2">
      <h4 id={`${uid}-h`} className="text-sm font-medium leading-5">Create this issue?</h4>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([k, v]) => <div key={k} className="flex flex-wrap gap-x-3"><dt className="w-20 shrink-0 text-xs leading-5 text-muted-foreground">{k}</dt><dd className="min-w-0 text-sm leading-5">{v}</dd></div>)}
      </dl>
      <p className="text-xs leading-4 text-muted-foreground">Jordan Lee gets a notification. You can undo it right after.</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="create" onClick={a.onCreate}>Create issue</Button>
        <Button type="button" size="sm" variant="ghost" data-action="cancel" onClick={a.onCancel}>Cancel</Button>
      </div>
    </section>
  );
}

/** The box, with the grey suggestion: Tab or Use puts it in; it's never sent on its own. */
function Composer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const ghost = w.ghost && !w.text && !w.sent && w.step !== "confirm";
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab" && !e.shiftKey && ghost) { e.preventDefault(); a.onUseGhost(); }
    else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (w.text.trim()) a.onSend(); }
  };
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2 rounded-xl border p-2">
        <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
        <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} onKeyDown={key} aria-describedby={ghost ? `${uid}-g` : undefined} placeholder={ghost ? GHOST : "Message Atlas"} rows={1} className="max-h-40 min-h-9 flex-1 resize-none border-0 px-1 py-1.5 shadow-none focus-visible:ring-0" />
        <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
      </div>
      {ghost && (
        <p id={`${uid}-g`} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-xs leading-4 text-muted-foreground">
          <span>Suggested: “{GHOST}” Press Tab or</span>
          <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs" data-action="use-ghost" onClick={a.onUseGhost}>Use it</Button>
          <span>to put it in the box.</span>
        </p>
      )}
    </form>
  );
}

/** Chat: the answer, the next steps under it, and the box. */
export function SuggestChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="suggestions" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
      <div className="flex flex-col gap-2 text-sm leading-5">
        <p>{ANSWER_LEAD}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">{POINTS.map((p) => <li key={p}>{p}</li>)}</ul>
        {w.offers && <p>{OFFER_LINE}</p>}
      </div>
      {w.next && !w.hidden && w.step !== "confirm" && <Row w={w} a={a} />}
      {w.next && w.hidden && (
        <p className="flex flex-wrap items-center gap-2 text-xs leading-4 text-muted-foreground">
          <EyeOff aria-hidden className="size-3.5" />Next steps hidden for this chat.
          <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-xs" data-action="show" onClick={a.onShow}>Show them</Button>
        </p>
      )}
      {w.step === "confirm" && <Confirm a={a} />}
      {w.step === "done" && (
        <div data-done tabIndex={-1} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border p-3 outline-offset-2">
          <p className="flex min-w-0 flex-1 items-start gap-2 text-sm leading-5"><CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" /><span>Created {ISSUE.key} “{ISSUE.title}”, assigned to {ISSUE.who}.</span></p>
          <Button type="button" size="sm" variant="outline" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
        </div>
      )}
      {w.sent && (
        <>
          <p data-sent tabIndex={-1} className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.sent}</p>
          <p className="text-sm leading-5 text-muted-foreground">Atlas is looking…</p>
        </>
      )}
      <Composer w={w} a={a} />
    </div>
  );
}

/** Shared UI: in #launch, the next steps are shown only to the person who asked. */
export function SuggestShared({ w, onAsk, onPost, onCancel }: { w: World; onAsk: () => void; onPost: () => void; onCancel: () => void }) {
  const uid = useId();
  const ask = "@Jordan can you share a fix date for the CSV export bug?";
  return (
    <Card size="sm" data-pattern="suggestions" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">@Atlas what did people say about the Starter launch?</span></li>
        <li className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-xs font-medium leading-4"><AgentMark agent={AGENTS.atlas} size={16} />Atlas<Badge variant="secondary">AI</Badge></span>
          <span className="text-sm leading-5">Setup is quick for most teams. The top issue is CSV export dropping rows past 5,000, with six reports.</span>
        </li>
        {w.shared === "posted" && <li data-posted tabIndex={-1} className="flex flex-col gap-0.5 outline-offset-2"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">{ask}</span></li>}
      </ul>
      {w.shared !== "posted" && (
        <div data-only-you className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
          <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />Only you see this, Maya</p>
          {w.shared === "shown" ? (
            <Button type="button" variant="outline" data-action="ask-jordan" onClick={onAsk} className="h-auto min-h-9 justify-start gap-2 whitespace-normal py-1.5 text-left">
              <Zap aria-hidden /><span className="flex-1 text-sm leading-5">Ask Jordan for a fix date</span><span className="sr-only">, </span><span className="shrink-0 text-xs font-normal leading-4 text-muted-foreground">Asks first</span>
            </Button>
          ) : (
            <div data-shared-confirm tabIndex={-1} className="flex flex-col gap-2 outline-offset-2">
              <p className="text-sm font-medium leading-5">Post this in #launch as you?</p>
              <p className="rounded-md bg-muted px-3 py-2 text-sm leading-5">{ask}</p>
              <p className="text-xs leading-4 text-muted-foreground">Everyone in #launch will see it.</p>
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" size="sm" data-action="post" onClick={onPost}>Post</Button>
                <Button type="button" size="sm" variant="ghost" data-action="cancel-shared" onClick={onCancel}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/** Settings panel: where suggestions show, the offer at the end of answers, and what never happens. */
export function SuggestSettings({ w, onNext, onGhost, onOffers }: { w: World; onNext: (v: boolean) => void; onGhost: (v: boolean) => void; onOffers: (v: boolean) => void }) {
  const uid = useId();
  const row = (id: string, label: string, help: string, on: boolean, set: (v: boolean) => void, first?: boolean) => (
    <div className={`flex items-start justify-between gap-3${first ? "" : " border-t pt-3"}`}>
      <label htmlFor={`${uid}-${id}`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">{label}</span><span className="text-xs leading-4 text-muted-foreground">{help}</span></label>
      <Switch id={`${uid}-${id}`} data-setting={id} checked={on} onCheckedChange={set} />
    </div>
  );
  return (
    <Card size="sm" data-pattern="suggestions" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Suggestions from Atlas</p>
      {row("next", "Suggest next steps under answers", "Up to three, from the answer they're under.", w.next, onNext, true)}
      {row("ghost", "Suggest your next message in the box", "Shown in grey. Tab or Use it puts it in the box to edit.", w.ghost, onGhost)}
      {row("offers", "End answers with an offer", w.offers ? "Answers can end with “Want me to…?”." : "Off: next steps sit under the answer instead.", w.offers, onOffers)}
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Suggestions never send or act on their own</span><span className="text-xs leading-4 text-muted-foreground">A prompt fills the box; an action asks first.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
