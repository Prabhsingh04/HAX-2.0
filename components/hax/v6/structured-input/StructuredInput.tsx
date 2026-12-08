"use client";
import { useId, type FormEvent, type ReactNode } from "react";
import { CircleAlert, Lock, Pencil, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, AUDIENCES, DATES, INCLUDES, OTHER, missing, value, type Answers, type World } from "./model";

// Structured Input (shadcn/ui): asking for the details a request is missing. Claude Code's
// AskUserQuestion shows each question with choices, one or several, and “Other” for your own words;
// Codex asks structured questions in Plan mode; ChatGPT's deep research may ask clarifying questions and
// shows a plan to edit before it starts. Here: Atlas asks only what's missing, as labeled choices with
// Other and a way to answer in words instead; what it knows is filled in and says where from; a missing
// answer is pointed out beside its question; answers are shown back before anything starts; and in a
// shared channel each detail goes to the person who owns it. Research and spec on the HAX Components
// board (8 Dec).

export type Acts = {
  onAnswer: (p: Partial<Answers>) => void; onContinue: () => void; onBack: () => void; onEdit: () => void; onStart: () => void;
  onWordsMode: () => void; onWords: (t: string) => void; onSendWords: () => void;
};

type Q = "audience" | "date" | "include";
const QS: Q[] = ["audience", "date", "include"];

/** One question: a fieldset with its legend, hint, choices and, if missing, what's wrong. */
function Question({ id, legend, hint, error, children }: { id: string; legend: string; hint?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <fieldset data-q={id} aria-describedby={error ? `${id}-err` : undefined} className="flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <legend className="mb-2 text-sm font-medium leading-5">{legend}</legend>
      {hint && <p className="-mt-1 text-xs leading-4 text-muted-foreground">{hint}</p>}
      {children}
      {error && <p id={`${id}-err`} data-error className="flex items-center gap-1.5 text-xs leading-4 text-destructive"><CircleAlert aria-hidden className="size-3.5" />{error}</p>}
    </fieldset>
  );
}

/** Choices with Other: picking Other opens a field for your own words. */
function Choices({ name, options, picked, other, onPick, onOther, otherLabel }: { name: string; options: readonly string[]; picked: string | null; other: string; onPick: (v: string) => void; onOther: (t: string) => void; otherLabel: string }) {
  const uid = useId();
  return (
    <RadioGroup value={picked ?? ""} onValueChange={onPick} aria-label={name} className="gap-2">
      {[...options, OTHER].map((o) => (
        <label key={o} htmlFor={`${uid}-${o}`} className="flex cursor-pointer items-center gap-2.5">
          <RadioGroupItem id={`${uid}-${o}`} value={o} data-choice={o} />
          <span className="text-sm leading-5">{o === OTHER ? "Other…" : o}</span>
        </label>
      ))}
      {picked === OTHER && (
        <span className="pl-6">
          <label htmlFor={`${uid}-other`} className="sr-only">{otherLabel}</label>
          <Input id={`${uid}-other`} data-other={name} value={other} onChange={(e) => onOther(e.target.value)} placeholder={otherLabel} className="h-8" />
        </span>
      )}
    </RadioGroup>
  );
}

/** The questions Atlas needs answered, all together or one at a time. */
function Ask({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const m = missing(w.a);
  const err = (q: Q) => (w.tried && m[q] ? { audience: "Pick who gets the email.", date: "Pick a send date.", include: "Pick at least one thing to include." }[q] : null);
  const shown = w.most === "one" ? [QS[w.qi]] : QS;
  const toggle = (i: string, on: boolean) => a.onAnswer({ include: on ? [...w.a.include, i] : w.a.include.filter((x) => x !== i) });
  return (
    <form data-ask onSubmit={(e: FormEvent) => { e.preventDefault(); a.onContinue(); }} noValidate aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 id={`${uid}-h`} className="text-sm font-medium leading-5">A few details for the launch email</h4>
        <span className="text-xs leading-4 text-muted-foreground">{w.most === "one" ? `Question ${w.qi + 1} of 3` : `3 questions${w.prefill ? " · 1 filled in" : ""}`}</span>
      </div>
      {shown.includes("audience") && (
        <Question id={`${uid}-aud`} legend="Who gets it?" error={err("audience")}>
          <Choices name="Who gets it?" options={AUDIENCES} picked={w.a.audience} other={w.a.audienceOther} onPick={(v) => a.onAnswer({ audience: v })} onOther={(t) => a.onAnswer({ audienceOther: t })} otherLabel="Who, in your words" />
        </Question>
      )}
      {shown.includes("date") && (
        <Question id={`${uid}-date`} legend="When does it go out?" hint={w.prefill && w.a.date === DATES[0] ? "Filled in from the launch plan: the Starter launch is Thu 10 Dec." : undefined} error={err("date")}>
          <Choices name="When does it go out?" options={DATES} picked={w.a.date} other={w.a.dateOther} onPick={(v) => a.onAnswer({ date: v })} onOther={(t) => a.onAnswer({ dateOther: t })} otherLabel="Date, like Mon 14 Dec" />
        </Question>
      )}
      {shown.includes("include") && (
        <Question id={`${uid}-inc`} legend="What should it include?" hint="Pick any." error={err("include")}>
          <div role="group" aria-label="What should it include?" className="flex flex-col gap-2">
            {INCLUDES.map((i) => (
              <label key={i} className="flex cursor-pointer items-center gap-2.5 text-sm leading-5">
                <Checkbox data-include={i} checked={w.a.include.includes(i)} onCheckedChange={(v) => toggle(i, v === true)} />{i}
              </label>
            ))}
          </div>
        </Question>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <Button type="button" size="sm" variant="ghost" data-action="words" onClick={a.onWordsMode}>Answer in words instead</Button>
        <span className="flex gap-1.5">
          {w.most === "one" && w.qi > 0 && <Button type="button" size="sm" variant="outline" data-action="back" onClick={a.onBack}>Back</Button>}
          <Button type="submit" size="sm" data-action="continue">{w.most === "one" && w.qi < 2 ? "Next" : "Continue"}</Button>
        </span>
      </div>
    </form>
  );
}

/** The answers, shown back before anything starts. */
function Review({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const rows: [string, string][] = [["Who gets it", value(w.a.audience, w.a.audienceOther) ?? ""], ["When", value(w.a.date, w.a.dateOther) ?? ""], ["Includes", w.a.include.join(", ")]];
  return (
    <section data-review tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3 outline-offset-2">
      <h4 id={`${uid}-h`} className="text-sm font-medium leading-5">Here&apos;s what I&apos;ll do</h4>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([k, v]) => <div key={k} className="flex flex-wrap gap-x-3"><dt className="w-24 shrink-0 text-xs leading-5 text-muted-foreground">{k}</dt><dd className="text-sm leading-5">{v}</dd></div>)}
      </dl>
      <p className="text-xs leading-4 text-muted-foreground">I&apos;ll draft it for you to read. Nothing is sent to customers.</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="start" onClick={a.onStart}>Start drafting</Button>
        <Button type="button" size="sm" variant="ghost" data-action="edit" onClick={a.onEdit}><Pencil aria-hidden />Change answers</Button>
      </div>
    </section>
  );
}

/** Answering in words: the same questions, as text. */
function Words({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.words.trim()) a.onSendWords(); }} className="flex flex-col gap-2 rounded-xl border p-2">
      <p id={`${uid}-q`} className="px-1 text-sm leading-5">Who gets it, when does it go out, and what should it include?</p>
      <label htmlFor={`${uid}-c`} className="sr-only">Answer in your own words</label>
      <Textarea id={`${uid}-c`} data-composer value={w.words} onChange={(e) => a.onWords(e.target.value)} aria-describedby={`${uid}-q`} placeholder="Answer in your own words" className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
      <div className="flex justify-end"><Button type="submit" size="icon" aria-label="Send" data-action="send-words" disabled={!w.words.trim()}><SendHorizontal aria-hidden /></Button></div>
    </form>
  );
}

/** Chat: the request, the questions, the answers shown back, and the draft starting. */
export function StructuredChat({ w, a }: { w: World; a: Acts }) {
  const drafting = w.step === "drafting";
  return (
    <div data-pattern="structured-input" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
      {!drafting && <p className="text-sm leading-5">I can do that. {w.step === "words" || !w.choices ? "I need three details first." : "I need three details first; pick what fits, or answer in words."}</p>}
      {w.step === "asking" && w.choices && <Ask w={w} a={a} />}
      {(w.step === "words" || (w.step === "asking" && !w.choices)) && <Words w={w} a={a} />}
      {w.step === "review" && <Review w={w} a={a} />}
      {drafting && (
        <p data-drafting tabIndex={-1} className="text-sm leading-5 outline-offset-2">
          {w.words ? <>Got it: “{w.words}”. </> : null}Drafting the launch email{w.words ? "" : ` for ${(value(w.a.audience, w.a.audienceOther) ?? "").toLowerCase()}, going out ${value(w.a.date, w.a.dateOther)}, with ${w.a.include.join(" and ").toLowerCase()}`}. You&apos;ll see it before anything is sent…
        </p>
      )}
    </div>
  );
}

/** Shared UI: in #launch, each detail goes to the person who owns it. */
export function StructuredShared({ w, onRemind }: { w: World; onRemind: () => void }) {
  const uid = useId();
  const rows = [
    { k: "Send date", who: "Maya Chen", v: "Thu 10 Dec" },
    { k: "Audience", who: "Jordan Lee", v: null },
    { k: "Discount code", who: "Priya Shah", v: null },
  ];
  return (
    <Card size="sm" data-pattern="structured-input" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch · launch email details</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Asked by Atlas, for Maya Chen</p>
      </div>
      <ul className="flex flex-col gap-2 border-t pt-3">
        {rows.map((r) => (
          <li key={r.k} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
            <span className="flex flex-col"><span className="text-sm leading-5">{r.k}</span><span className="text-xs leading-4 text-muted-foreground">Only {r.who.split(" ")[0]} can answer</span></span>
            {r.v ? <span className="text-sm font-medium leading-5">{r.v}</span> : <Badge variant="outline">Waiting for {r.who.split(" ")[0]}</Badge>}
          </li>
        ))}
      </ul>
      <div data-remind tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-offset-2">
        <p className="text-sm leading-5">1 of 3 answered. I&apos;ll start once all three are in, and I won&apos;t guess the others.</p>
        {w.reminded ? <p className="text-xs leading-4 text-muted-foreground">Reminder sent to Jordan and Priya at 10:40.</p> : <Button type="button" size="sm" variant="outline" className="self-start" data-action="remind" onClick={onRemind}>Remind Jordan and Priya</Button>}
      </div>
    </Card>
  );
}

/** Settings panel: how Atlas asks, how many at once, filling in, and what never happens without review. */
export function StructuredSettings({ w, onChoices, onMost, onPrefill }: { w: World; onChoices: (v: boolean) => void; onMost: (v: World["most"]) => void; onPrefill: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="structured-input" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Questions from Atlas</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-c`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Ask with choices when it can</span><span className="text-xs leading-4 text-muted-foreground">{w.choices ? "Questions come with options and Other." : "Questions come as text to answer in words."}</span></label>
        <Switch id={`${uid}-c`} data-setting="choices" checked={w.choices} onCheckedChange={onChoices} />
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p id={`${uid}-m`} className="text-xs font-medium leading-4">Ask questions</p>
        <ToggleGroup type="single" data-field="most" value={w.most} onValueChange={(v) => v && onMost(v as World["most"])} aria-labelledby={`${uid}-m`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="all" className="px-3">All together</ToggleGroupItem>
          <ToggleGroupItem value="one" className="px-3">One at a time</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-p`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Fill in what Atlas already knows</span><span className="text-xs leading-4 text-muted-foreground">Each filled answer says where it came from, and you can change it.</span></label>
        <Switch id={`${uid}-p`} data-setting="prefill" checked={w.prefill} onCheckedChange={onPrefill} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show the answers before starting</span><span className="text-xs leading-4 text-muted-foreground">Atlas says what it will do, and waits for you.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
