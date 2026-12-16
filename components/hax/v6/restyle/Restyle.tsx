"use client";
import { Fragment, useId, useRef, useState, type ReactElement, type RefObject } from "react";
import { Check, ChevronDown, Lock, Palette, RotateCcw, SlidersHorizontal, TriangleAlert, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK, CHANNEL, COMMITMENTS, FACTS, INTRO, LEVELS, ORIGINAL, ORIGINAL_LEVEL, SHARED, SOFTEN, TONES,
  keptCommitments, keptFacts, levelLabel, levelOf, softens, textOf, toneOf, versionLabel,
  type Level, type Tone, type Version, type World,
} from "./model";

// Restyle (shadcn/ui): the same note in another tone, as ChatGPT's canvas (Reading level), Claude
// ("make this warmer", Formal / Concise) and Gmail (Polish, Formalise) do it. The tone menu and the
// reading level sit on the note itself. The new version keeps every paragraph in its place, so each
// one is shown next to the one it replaces; the facts (numbers, dates, names) and the promises are
// kept word for word and listed; Accept, Undo, or try another tone. When a tone would make a promise
// sound softer than it is, Atlas keeps the firm wording and says so, and the person can choose.

export type Acts = {
  onTone: (t: Tone) => void;
  onLevel: (l: Level) => void;
  onAccept: () => void;
  onUndo: () => void;
  onSoft: (soft: boolean) => void;
  onSend: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const FACT_RE = new RegExp(`(${[...FACTS, SOFTEN.soft.replace("the 12% ", "")].map((f) => f.replace(/[.*+?^${}()|[\]\\%]/g, "\\$&")).join("|")})`, "g");

/** A paragraph with its facts marked, so the same fact can be found on both sides. */
function Marked({ text }: { text: string }) {
  return (
    <>
      {text.split(FACT_RE).map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        if (!(FACTS as readonly string[]).includes(part)) return <mark key={i} data-softened className="-mx-px rounded-sm bg-destructive/10 px-px text-destructive underline decoration-dotted underline-offset-2">{part}</mark>;
        return <span key={i} data-fact className="-mx-px rounded-sm bg-muted px-px font-medium">{part}</span>;
      })}
    </>
  );
}

/** Change tone: a menu on the note (and again under a new version, as Try another tone). */
function ToneMenu({ w, a, box, trigger, side = "bottom" }: { w: World; a: Acts; box: RefObject<HTMLElement | null>; trigger: ReactElement; side?: "top" | "bottom" }) {
  const [open, setOpen] = useState(false);
  const shown = w.pending ?? w.accepted?.v ?? null;
  const current = shown ? toneOf(shown) ?? "" : "";
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side={side} width={300} label="Change tone" returnFocus={false} trigger={trigger}>
      <DropdownMenuLabel>Change tone</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={current} onValueChange={(v) => a.onTone(v as Tone)}>
        {TONES.map((t) => (
          <DropdownMenuRadioItem key={t.id} value={t.id} data-tone={t.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{t.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{t.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** Reading level: five steps, as ChatGPT's canvas slider has; the note's own level is marked. */
function LevelPanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const uid = useId();
  const level = levelOf(w.pending ?? w.accepted?.v ?? null);
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={400} label="Reading level" returnFocus={false}
      trigger={<Button type="button" size="xs" variant="ghost" data-action="level" className={toolClass}><SlidersHorizontal aria-hidden />Reading level<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2.5">
        <p id={`${uid}-l`} className="text-sm font-medium leading-5">Reading level</p>
        <ToggleGroup type="single" value={level} aria-labelledby={`${uid}-l`} className="w-full"
          onValueChange={(v) => { if (!v) return; setOpen(false); a.onLevel(v as Level); }}>
          {LEVELS.map((l) => (
            <ToggleGroupItem key={l.id} value={l.id} data-level={l.id} aria-label={l.label} className="flex-1 px-1.5 text-xs">{l.short}</ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className={quiet}>Your note reads at {levelLabel(ORIGINAL_LEVEL)} level. Simpler levels use shorter sentences and everyday words; the facts stay as they are.</p>
      </div>
    </FlyoutPanel>
  );
}

/** Under a new version: what was kept word for word, and that nothing moved. */
function KeptLine({ v, soft }: { v: Version; soft: boolean }) {
  const kept = keptFacts(v, soft);
  const promises = keptCommitments(v, soft);
  const broken = COMMITMENTS.filter((c) => !promises.includes(c));
  return (
    <div data-kept className="flex flex-col gap-1 text-xs leading-4">
      <p className="flex items-start gap-1.5"><Lock aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium">Kept:</span> {kept.join(", ")}.</span></p>
      <p className="flex items-start gap-1.5 pl-5 text-muted-foreground">
        {broken.length ? `Promise softened by you: "${broken[0].label}".` : `Promises kept: "${COMMITMENTS.map((c) => c.label).join('", "')}".`} Same {ORIGINAL.length} paragraphs, same order.
      </p>
    </div>
  );
}

/** Warmer pulls against a promise: say so, keep the firm wording unless the person picks the softer one. */
function SoftenWarning({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-warning role="group" aria-label="This tone softens a promise" tabIndex={-1} className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
        {w.soft
          ? <span><span className="font-medium">Paragraph {SOFTEN.p + 1} now softens a promise.</span> It says &ldquo;{SOFTEN.soft}&rdquo;. {SOFTEN.why}</span>
          : <span><span className="font-medium">Warmer wording would soften a promise.</span> In paragraph {SOFTEN.p + 1} it would say &ldquo;{SOFTEN.soft}&rdquo;. {SOFTEN.why} I kept yours.</span>}
      </p>
      <div className="pl-[22px]">
        {w.soft
          ? <Button type="button" size="xs" variant="outline" data-action="keep-firm" onClick={() => a.onSoft(false)}><Lock aria-hidden />Keep it firm</Button>
          : <Button type="button" size="xs" variant="ghost" data-action="use-soft" onClick={() => a.onSoft(true)}>Use the softer line</Button>}
      </div>
    </div>
  );
}

/** The note: the current text, or the new version next to it, paragraph by paragraph. */
function Note({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const now = textOf(w.accepted?.v ?? null, w.accepted?.soft);
  const pending = w.pending;
  const next = pending ? textOf(pending, w.soft) : null;
  const status = w.accepted ? `${versionLabel(w.accepted.v)} · accepted` : "Your original";
  return (
    <section data-note aria-labelledby={`${uid}-t`} className="flex flex-col overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b px-3 py-2">
        <span className="flex min-w-0 flex-col">
          <span id={`${uid}-t`} className="text-sm font-medium leading-5">Note to {CHANNEL}</span>
          <span className={quiet}>{status}</span>
        </span>
        <span className="ml-auto flex items-center gap-0.5">
          <ToneMenu w={w} a={a} box={box}
            trigger={<Button type="button" size="xs" variant="ghost" data-action="tone" className={toolClass}><Palette aria-hidden />Change tone<ChevronDown aria-hidden /></Button>} />
          <LevelPanel w={w} a={a} box={box} />
        </span>
      </div>

      {next ? (
        <div data-compare tabIndex={-1} aria-label={`${versionLabel(pending!)}, next to the note as it is now`} className="flex flex-col gap-3 px-3 py-3 outline-offset-2">
          {w.settings.compare && (
            <div aria-hidden className="grid grid-cols-[20px_1fr] gap-x-2 sm:grid-cols-[20px_1fr_1fr]">
              <span />
              <span className="hidden text-xs font-medium leading-4 text-muted-foreground sm:block">Now</span>
              <span className="text-xs font-medium leading-4">{versionLabel(pending!)}</span>
            </div>
          )}
          <ol className="flex flex-col gap-3">
            {next.map((p, i) => {
              const same = p === now[i];
              return (
                <li key={i} aria-label={`Paragraph ${i + 1}${same ? ", unchanged" : ""}`} className={cn("grid grid-cols-[20px_1fr] gap-x-2 gap-y-1.5", w.settings.compare && "sm:grid-cols-[20px_1fr_1fr]")}>
                  <span aria-hidden className="pt-0.5 text-xs leading-5 tabular-nums text-muted-foreground">{i + 1}</span>
                  {w.settings.compare && <p data-before className="text-sm leading-6 text-muted-foreground"><span className="sr-only">Now: </span><Marked text={now[i]} /></p>}
                  <p data-after className={cn("text-sm leading-6", w.settings.compare && "col-start-2 sm:col-start-3")}>
                    <span className="sr-only">{versionLabel(pending!)}: </span><Marked text={p} />
                    {same && <span className={cn(quiet, "ml-1.5")}>Unchanged</span>}
                  </p>
                </li>
              );
            })}
          </ol>
          <KeptLine v={pending!} soft={w.soft} />
          {softens(pending) && <SoftenWarning w={w} a={a} />}
          <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
            <Button type="button" size="sm" data-action="accept" onClick={a.onAccept}><Check aria-hidden />Accept</Button>
            <Button type="button" size="sm" variant="ghost" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
            <ToneMenu w={w} a={a} box={box} side="top"
              trigger={<Button type="button" size="sm" variant="ghost" data-action="try-another" className="ml-auto">Try another tone<ChevronDown aria-hidden /></Button>} />
          </div>
        </div>
      ) : (
        <div data-note-body tabIndex={-1} aria-label={status} className="flex flex-col gap-3 px-3 py-3 outline-offset-2">
          {now.map((p, i) => <p key={i} className="text-sm leading-6"><Marked text={p} /></p>)}
          {w.accepted && (
            <div data-accepted tabIndex={-1} className="flex flex-wrap items-center gap-2 border-t pt-3 outline-offset-2">
              <p className="flex items-start gap-1.5 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" />{versionLabel(w.accepted.v)} accepted. Same {ORIGINAL.length} paragraphs, same facts{w.accepted.soft ? ", one promise softened by you" : ""}.</p>
              <Button type="button" size="xs" variant="ghost" data-action="undo-accept" className="ml-auto" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Chat: Maya's note, the tone menu and reading level on it, and the prompt box for asking in words. */
export function RestyleChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  return (
    <div ref={frame} data-pattern="restyle" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={200}
        composer={<Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(text); setText(""); }}
          placeholder="Ask for a tone, like “warmer” or “simpler”" note="A new tone keeps your paragraphs, numbers, dates, names and promises." />}>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        <p className="text-sm leading-6">{INTRO}</p>
        <Note w={w} a={a} box={frame} />
      </ChatShell>
    </div>
  );
}

/** Shared UI: the channel Dana's team reads. What's posted is what was accepted, facts and all. */
export function RestyleShared({ w, onPost }: { w: World; onPost: () => void }) {
  const uid = useId();
  const out = w.shared.posted ? w.shared.as : w.accepted;
  const text = textOf(out?.v ?? null, out?.soft);
  return (
    <Card size="sm" data-pattern="restyle" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL} · Slack Connect</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{SHARED.people} · you&apos;re Maya Chen</p>
      </div>
      {w.shared.posted ? (
        <>
          <article data-posted tabIndex={-1} aria-label="Your message" className="flex flex-col gap-1.5 outline-offset-2">
            <p className="flex items-baseline gap-2 text-sm leading-5"><span className="font-medium">Maya Chen</span><span className={quiet}>{SHARED.time}</span></p>
            {text.map((p, i) => <p key={i} className="text-sm leading-6">{p}</p>)}
            {w.settings.label && out && <p data-restyled-label className={quiet}>Tone adjusted with Atlas</p>}
          </article>
          <div className="flex flex-col gap-1 border-l-2 pl-3">
            <p className="flex items-baseline gap-2 text-sm leading-5"><span className="font-medium">Dana (Northwind)</span><span className={quiet}>10:51 · in thread</span></p>
            <p className="text-sm leading-6">{SHARED.reply}</p>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm leading-5">Ready to post. Dana&apos;s team sees exactly this{w.accepted ? `, in the ${versionLabel(w.accepted.v)} version you accepted` : ""}.</p>
          <div className="flex flex-col gap-1.5 rounded-lg border px-3 py-2.5">
            {text.map((p, i) => <p key={i} className="text-sm leading-6">{p}</p>)}
          </div>
          {w.pending && <p className={quiet}>{versionLabel(w.pending)} isn&apos;t accepted yet, so it isn&apos;t what gets posted.</p>}
          <div className="flex justify-end border-t pt-3">
            <Button type="button" size="sm" data-action="post" onClick={onPost}>Post to {CHANNEL}</Button>
          </div>
        </>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: what a restyle never changes, side by side, softened promises, and the label. */
export function RestyleSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const locked = (title: string, text: string) => (
    <div className={row}>
      <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">{title}</span><span className={quiet}>{text}</span></div>
      <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
    </div>
  );
  return (
    <Card size="sm" data-pattern="restyle" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Changing the tone of a draft</p>
      {locked("Numbers, dates, names and promises", "Kept word for word, and listed under each new version.")}
      {locked("Paragraphs and their order", "A new tone never adds, drops or moves a paragraph. To reorder, ask Atlas to restructure.")}
      <label htmlFor={`${uid}-c`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Compare side by side</span><span className={quiet}>Show each paragraph now next to its new version.</span></span>
        <Switch id={`${uid}-c`} data-setting="compare" checked={w.settings.compare} onCheckedChange={(v) => onSet({ compare: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-s`} className="text-sm leading-5">When a tone would soften a promise</p>
        <RadioGroup value={w.settings.onSoften} onValueChange={(v) => onSet({ onSoften: v as World["settings"]["onSoften"] })} aria-labelledby={`${uid}-s`} className="gap-2">
          <label htmlFor={`${uid}-sk`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sk`} value="keep" data-setting="soften-keep" /><span className="text-sm leading-5">Keep my wording and tell me</span></label>
          <label htmlFor={`${uid}-ss`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ss`} value="soften" data-setting="soften-use" /><span className="text-sm leading-5">Use the softer wording and warn me</span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-l`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say when a posted message was restyled</span><span className={quiet}>Adds &ldquo;Tone adjusted with Atlas&rdquo; under it in Slack.</span></span>
        <Switch id={`${uid}-l`} data-setting="label" checked={w.settings.label} onCheckedChange={(v) => onSet({ label: v })} />
      </label>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Each new tone starts from your original, so facts can&apos;t drift over several tries.</p>
    </Card>
  );
}
