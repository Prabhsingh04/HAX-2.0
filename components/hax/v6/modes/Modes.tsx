"use client";
import { useId, type FormEvent } from "react";
import { Check, ChevronDown, Clock, FileSearch, Lock, RotateCcw, SendHorizontal, Sparkle, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ANSWERS, AUTO_WHY, CHANNEL_A_JORDAN, CHANNEL_A_MAYA, CHANNEL_Q_JORDAN, CHANNEL_Q_MAYA, MODES, modeOf, type Answer, type ModeId, type World } from "./model";

// Modes (shadcn/ui): choosing how the assistant responds. Claude puts Effort (Low to Max) under the model
// menu with one line on the trade-off; ChatGPT has a Chat / Work switch and a Thinking effort slider;
// Codex sets reasoning effort everywhere and keeps a separate Plan mode. Here: three modes named for what
// you get, each with its time and usage; the current mode on the box; a change applies to the next message
// only; every answer says which mode gave it; Auto says what it picked and why; any answer can be asked
// again in another mode, keeping the first; and in a channel each person's mode is their own.

export type Acts = {
  onOpen: (v: boolean) => void; onPick: (m: ModeId | "auto") => void; onText: (t: string) => void;
  onSend: () => void; onAgain: (m: ModeId) => void;
};

/** The modes, each with what it does, how long it takes and what it uses. */
function ModeMenu({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <section data-mode-menu tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3 outline-offset-2">
      <div className="flex flex-col gap-0.5">
        <h4 id={`${uid}-h`} className="text-sm font-medium leading-5">How should Atlas answer?</h4>
        <p className="text-xs leading-4 text-muted-foreground">Applies to your next message. Answers already given keep their mode.</p>
      </div>
      <RadioGroup value={w.auto ? "auto" : w.mode} onValueChange={(v) => a.onPick(v as ModeId | "auto")} aria-labelledby={`${uid}-h`} className="gap-1">
        {MODES.map((m) => (
          <label key={m.id} htmlFor={`${uid}-${m.id}`} className="flex cursor-pointer items-start gap-2.5 rounded-lg p-2 hover:bg-muted/60">
            <RadioGroupItem id={`${uid}-${m.id}`} value={m.id} data-mode={m.id} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">{m.name}{m.recommended && <Badge variant="secondary">Recommended</Badge>}</span>
              <span className="text-xs leading-4 text-muted-foreground">{m.what}</span>
              <span className="text-xs leading-4 text-muted-foreground">{m.time} · {m.usage}</span>
            </span>
          </label>
        ))}
        <label htmlFor={`${uid}-auto`} className="flex cursor-pointer items-start gap-2.5 rounded-lg border-t p-2 pt-3 hover:bg-muted/60">
          <RadioGroupItem id={`${uid}-auto`} value="auto" data-mode="auto" className="mt-0.5" />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm leading-5">Auto</span>
            <span className="text-xs leading-4 text-muted-foreground">Atlas picks a mode for each message, and says which and why.</span>
          </span>
        </label>
      </RadioGroup>
      <div className="flex justify-end">
        <Button type="button" size="sm" data-action="done" onClick={() => a.onOpen(false)}>Done</Button>
      </div>
    </section>
  );
}

/** One answer, labelled with the mode that gave it, and a way to ask again in another. */
function Reply({ ans, i, last, a }: { ans: Answer; i: number; last: boolean; a: Acts }) {
  const m = modeOf(ans.mode);
  const r = ANSWERS[ans.mode];
  const deeper = MODES.find((x) => MODES.indexOf(x) > MODES.indexOf(m));
  return (
    <article data-answer={ans.mode} tabIndex={-1} aria-label={`${m.name} answer`} className="flex flex-col gap-2 outline-offset-2">
      {ans.again && <p className="text-xs leading-4 text-muted-foreground">Asked again in {m.name}. The first answer is kept above.</p>}
      <p className="text-sm leading-6">{r.text}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs leading-4 text-muted-foreground">
        <span data-answer-mode className="flex items-center gap-1"><Badge variant="outline">{m.name}</Badge>{ans.auto && <span>Picked by Auto: {AUTO_WHY}</span>}</span>
        <span className="flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{r.took}</span>
        <span className="flex items-center gap-1"><FileSearch aria-hidden className="size-3.5" />{r.sources ? `${r.sources} sources read` : "No sources read"}</span>
      </div>
      {last && (
        <div className="flex flex-wrap gap-1.5">
          {deeper && <Button type="button" size="sm" variant="outline" data-action="again" data-again={deeper.id} onClick={() => a.onAgain(deeper.id)}><RotateCcw aria-hidden />Ask again in {deeper.name}</Button>}
          {ans.auto && i === 0 && <Button type="button" size="sm" variant="ghost" data-action="again" data-again="balanced" onClick={() => a.onAgain("balanced")}>Use Balanced instead</Button>}
        </div>
      )}
    </article>
  );
}

/** Chat: the box with the current mode, the menu, and answers labelled by mode. */
export function ModesChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const current = w.auto ? "Auto" : modeOf(w.mode).name;
  return (
    <div data-pattern="modes" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.asked ? (
        <>
          <p data-sent className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.asked}</p>
          {w.answers.map((ans, i) => <Reply key={i} ans={ans} i={i} last={i === w.answers.length - 1} a={a} />)}
        </>
      ) : (
        <p className="text-sm leading-5 text-muted-foreground">What should I look into?</p>
      )}
      {w.open && <ModeMenu w={w} a={a} />}
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex flex-col gap-2 rounded-xl border p-2">
        <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
        <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} placeholder="Message Atlas" className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" size="sm" variant="ghost" data-action="mode" aria-expanded={w.open} aria-label={`Mode: ${current}. Change`} onClick={() => a.onOpen(!w.open)}>
            {w.auto && <Sparkle aria-hidden />}{current}<ChevronDown aria-hidden />
          </Button>
          <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
        </div>
      </form>
    </div>
  );
}

/** Shared UI: in #vendors, each answer says whose mode gave it; Maya's mode is only hers. */
export function ModesShared({ w, onPost }: { w: World; onPost: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="modes" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#vendors</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">{CHANNEL_Q_JORDAN}</span></li>
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Atlas</span>
          <span className="text-sm leading-5">{CHANNEL_A_JORDAN}</span>
          <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Quick</Badge>Jordan's mode</span>
        </li>
        {w.shared === "posted" && (
          <>
            <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">{CHANNEL_Q_MAYA}</span></li>
            <li data-posted tabIndex={-1} className="flex flex-col gap-1 outline-offset-2">
              <span className="text-xs font-medium leading-4">Atlas</span>
              <span className="text-sm leading-5">{CHANNEL_A_MAYA}</span>
              <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Thorough</Badge>Maya's mode · 1 min 32 s · 9 sources read</span>
            </li>
          </>
        )}
      </ul>
      {w.shared !== "posted" && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="rounded-md border px-3 py-2 text-sm leading-5">{CHANNEL_Q_MAYA}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Thorough</Badge>Your mode, Maya. It doesn't change anyone else's.</span>
            <Button type="button" size="sm" data-action="post" onClick={onPost}>Post</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: the mode a conversation starts in, Auto, and what is always shown. */
export function ModesSettings({ w, onFallback, onAuto }: { w: World; onFallback: (m: ModeId) => void; onAuto: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="modes" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">How Atlas answers</p>
      <div className="flex flex-col gap-2">
        <span id={`${uid}-d`} className="text-sm leading-5">Start new conversations in</span>
        <RadioGroup value={w.fallback} onValueChange={(v) => onFallback(v as ModeId)} aria-labelledby={`${uid}-d`} className="gap-2">
          {MODES.map((m) => (
            <label key={m.id} htmlFor={`${uid}-${m.id}`} className="flex cursor-pointer items-start gap-2.5">
              <RadioGroupItem id={`${uid}-${m.id}`} value={m.id} data-setting={`start-${m.id}`} className="mt-0.5" />
              <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{m.name}</span><span className="text-xs leading-4 text-muted-foreground">{m.time} · {m.usage}</span></span>
            </label>
          ))}
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-a`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Let Atlas pick (Auto)</span><span className="text-xs leading-4 text-muted-foreground">{w.auto ? "Atlas picks for each message, and says which and why." : "Off: Atlas uses the mode you chose."}</span></label>
        <Switch id={`${uid}-a`} data-setting="auto" checked={w.auto} onCheckedChange={onAuto} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show which mode gave each answer</span><span className="text-xs leading-4 text-muted-foreground">With how long it took and what it read.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="flex items-center gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="size-3.5" />Changing a mode never changes answers already given.</p>
    </Card>
  );
}
