"use client";
import { useId, type FormEvent, type ReactNode } from "react";
import { CircleAlert, Lock, Pencil, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { BLANKS, FROM_CONTEXT, empty, hintOf, sentence, type Blank, type World } from "./model";

// Madlibs (shadcn/ui): a request as one sentence with blanks. Claude Code's commands take $ARGUMENTS with
// an argument-hint; Codex's custom prompts fill $1–$9 and named placeholders; ChatGPT has no prompts with
// blanks, and extensions ask for each {{variable}} on insert. Here: up to three blanks, each saying what it
// takes, with choices and your own words; a blank filled from context says where from; the whole request
// shows before sending, with any empty blank pointed out; Edit as text is always there; and a shared
// sentence doesn't change for others. Research and spec on the HAX Components board (8 Dec).

export type Acts = {
  onOpen: (b: Blank) => void; onPick: (b: Blank, v: string) => void; onDone: () => void;
  onSend: () => void; onTextMode: () => void; onBlanksMode: () => void; onText: (t: string) => void;
};

/** One blank in the sentence: shows its value, or what it takes. */
function BlankButton({ w, b, a, panel }: { w: World; b: Blank; a: Acts; panel: string }) {
  const v = w.v[b];
  const missing = w.tried && !v?.trim();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-blank={b}
      aria-expanded={w.open === b}
      aria-controls={w.open === b ? panel : undefined}
      aria-label={`${hintOf(b)}: ${v?.trim() || "empty"}`}
      onClick={() => a.onOpen(b)}
      className={`mx-0.5 h-auto min-h-7 whitespace-normal border-dashed aria-expanded:border-solid aria-expanded:border-foreground px-2 py-0.5 align-baseline text-sm font-medium leading-5 ${v ? "" : "italic text-muted-foreground"} ${missing ? "border-destructive" : ""}`}
    >
      {v?.trim() || hintOf(b)}
    </Button>
  );
}

/** Choosing a blank: its choices, and your own words. */
function Panel({ w, b, a, id }: { w: World; b: Blank; a: Acts; id: string }) {
  const uid = useId();
  const def = BLANKS.find((x) => x.id === b)!;
  const v = w.v[b] ?? "";
  const own = v && !def.options.includes(v);
  return (
    <fieldset id={id} data-panel={b} className="flex flex-col gap-2 rounded-xl border p-3">
      <legend className="sr-only">{def.hint}</legend>
      <p aria-hidden className="text-sm font-medium leading-5 first-letter:uppercase">{def.hint}</p>
      <RadioGroup value={own ? "__own" : v} onValueChange={(x) => x !== "__own" && a.onPick(b, x)} aria-label={def.hint} className="gap-2">
        {def.options.map((o) => (
          <label key={o} htmlFor={`${uid}-${o}`} className="flex cursor-pointer items-center gap-2.5 text-sm leading-5">
            <RadioGroupItem id={`${uid}-${o}`} value={o} data-option={o} />{o}
          </label>
        ))}
      </RadioGroup>
      <label htmlFor={`${uid}-own`} className="flex flex-col gap-1 pt-1">
        <span className="text-xs leading-4 text-muted-foreground">Or in your own words</span>
        <Input id={`${uid}-own`} data-own={b} value={own ? v : ""} onChange={(e) => a.onPick(b, e.target.value)} placeholder={b === "aud" ? "e.g. the EU sales team" : b === "tone" ? "e.g. upbeat" : "e.g. the pricing change"} className="h-8" />
      </label>
      {b === FROM_CONTEXT.blank && w.fromContext && <p className="text-xs leading-4 text-muted-foreground">{FROM_CONTEXT.source}. Change it if it&apos;s wrong.</p>}
      <Button type="button" size="sm" className="self-start" data-action="done" onClick={a.onDone}>Done</Button>
    </fieldset>
  );
}

/** The sentence with its blanks, the whole request, and Send. */
function Sentence({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const panel = `${uid}-panel`;
  const left = empty(w.v);
  const bl = (b: Blank): ReactNode => <BlankButton w={w} b={b} a={a} panel={panel} />;
  return (
    <form data-madlib onSubmit={(e: FormEvent) => { e.preventDefault(); a.onSend(); }} noValidate aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3">
      <h4 id={`${uid}-h`} className="text-xs font-medium leading-4 text-muted-foreground">Weekly update · fill in the blanks</h4>
      <p className="text-base leading-8">Write a {bl("tone")} update for {bl("aud")} about {bl("topic")}.</p>
      {w.fromContext && w.prefill && !w.open && <p className="-mt-1 text-xs leading-4 text-muted-foreground">“{FROM_CONTEXT.value}” is filled in from #launch. Change it if it&apos;s wrong.</p>}
      {w.open && <Panel w={w} b={w.open} a={a} id={panel} />}
      <div className="flex flex-col gap-1 border-t pt-3">
        <p className="text-xs leading-4 text-muted-foreground">You&apos;ll send</p>
        <p data-preview className="text-sm leading-5">{sentence(w.v)}</p>
        {w.tried && left.length > 0 && (
          <p data-error className="flex items-center gap-1.5 text-xs leading-4 text-destructive"><CircleAlert aria-hidden className="size-3.5 shrink-0" />{left.length === 1 ? `1 blank left: ${hintOf(left[0])}.` : `${left.length} blanks left: ${left.map(hintOf).join(", ")}.`}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" size="sm" variant="ghost" data-action="text-mode" onClick={a.onTextMode}><Pencil aria-hidden />Edit as text</Button>
        <Button type="submit" size="sm" data-action="send"><SendHorizontal aria-hidden />Send</Button>
      </div>
    </form>
  );
}

/** The same request as plain text, to edit freely. */
function AsText({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex flex-col gap-2 rounded-xl border p-2">
      <label htmlFor={`${uid}-c`} className="sr-only">Your request, as text</label>
      <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} aria-describedby={`${uid}-n`} className="max-h-40 min-h-16 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-col">
          <Button type="button" size="sm" variant="ghost" className="self-start" data-action="blanks-mode" onClick={a.onBlanksMode}>Back to blanks</Button>
          <span id={`${uid}-n`} className="px-3 text-xs leading-4 text-muted-foreground">Text you change here doesn&apos;t go back into the blanks.</span>
        </span>
        <Button type="submit" size="icon" aria-label="Send" data-action="send-text" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
      </div>
    </form>
  );
}

/** Chat: the sentence to fill in, or its text, then what was sent. */
export function MadlibChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="madlibs" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.sent ? (
        <>
          <p data-sent tabIndex={-1} className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.sent}</p>
          <p className="text-sm leading-5 text-muted-foreground">Atlas is drafting the update…</p>
        </>
      ) : w.mode === "blanks" ? <Sentence w={w} a={a} /> : <AsText w={w} a={a} />}
    </div>
  );
}

/** Shared UI: the team's sentence in #launch; filling it in doesn't change it for others. */
export function MadlibShared({ w, onUse }: { w: World; onUse: () => void }) {
  const uid = useId();
  const blank = (t: string) => <span className="mx-0.5 rounded-md border border-dashed px-1.5 py-0.5 italic text-muted-foreground">{t}</span>;
  return (
    <Card size="sm" data-pattern="madlibs" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch · pinned request</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Made by Maya Chen · used by 5 people</p>
      </div>
      <p className="border-t pt-3 text-sm leading-7">Write a {blank("how it sounds")} update for {blank("who it's for")} about {blank("what it covers")}.</p>
      <div data-shared-status tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-offset-2">
        {w.shared === "used" ? (
          <p className="text-sm leading-5">In your chat with Atlas, Jordan. What you fill in stays with you; the pinned request doesn&apos;t change for anyone else.</p>
        ) : (
          <>
            <p className="text-xs leading-4 text-muted-foreground">Viewing as Jordan Lee. Your answers aren&apos;t saved to the pinned request.</p>
            <Button type="button" size="sm" variant="outline" className="self-start" data-action="use" onClick={onUse}>Use in my chat</Button>
          </>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: filling in from context, remembering answers, and what's always true. */
export function MadlibSettings({ w, onPrefill, onRemember }: { w: World; onPrefill: (v: boolean) => void; onRemember: (v: boolean) => void }) {
  const uid = useId();
  const always = (label: string, help: string) => (
    <div className="flex items-start justify-between gap-3 border-t pt-3">
      <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">{label}</span><span className="text-xs leading-4 text-muted-foreground">{help}</span></div>
      <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
    </div>
  );
  return (
    <Card size="sm" data-pattern="madlibs" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Fill-in requests</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-p`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Fill in blanks Atlas can tell from context</span><span className="text-xs leading-4 text-muted-foreground">Each one says where it came from.</span></label>
        <Switch id={`${uid}-p`} data-setting="prefill" checked={w.prefill} onCheckedChange={onPrefill} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Start with my last answers</span><span className="text-xs leading-4 text-muted-foreground">{w.remember ? "Next time, the blanks start with what you picked." : "Off: the blanks start empty each time."}</span></label>
        <Switch id={`${uid}-r`} data-setting="remember" checked={w.remember} onCheckedChange={onRemember} />
      </div>
      {always("Every blank takes your own words", "Choices are a shortcut, not a limit.")}
      {always("Show the whole request before sending", "With any empty blank pointed out.")}
    </Card>
  );
}
