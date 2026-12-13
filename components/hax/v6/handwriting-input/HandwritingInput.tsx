"use client";
import { useId, type FormEvent } from "react";
import { ImageIcon, Keyboard, Lock, PencilLine, RotateCcw, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { HAND, INK, NOTE, OPTIONS, SKETCH, UNSURE, inkText, type Pick, type World } from "./model";

// Handwriting Input (shadcn/ui): writing with a pen where you'd type. Claude, ChatGPT and Codex read
// handwriting from a photo rather than taking pen strokes; iPad's Scribble turns Pencil writing into
// typed text in any text field, and Notes keeps drawings as ink. Here: the pen writes in the message box;
// Atlas turns it into text when the person pauses, keeps the ink beside it to compare, and asks about
// anything it can't read for sure; a drawing stays a drawing unless the person asks; and on a shared
// board, a transcription says it's Atlas's reading and anyone can correct it. Research and spec on the
// HAX Components board (8 Dec).

export type Acts = {
  onWrite: () => void; onDraw: () => void; onConvert: () => void; onClear: () => void; onType: () => void; onText: (t: string) => void;
  onPick: (p: Pick) => void; onInk: () => void; onSend: () => void; onSendSketch: () => void; onUndoConvert: () => void;
};

/** Handwriting, shown as ink. */
const Ink = ({ text, className = "" }: { text: string; className?: string }) => <span aria-hidden className={`text-lg leading-7 ${className}`} style={{ fontFamily: HAND }}>{text}</span>;

/** The drawing: three boxes and arrows, kept as a picture. */
export function Sketch({ small }: { small?: boolean }) {
  return (
    <svg role="img" aria-label={`A hand drawing: ${SKETCH.read}`} viewBox="0 0 300 90" className={small ? "w-44" : "w-full max-w-[300px]"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      {SKETCH.boxes.map((b, i) => (
        <g key={b}>
          <rect x={6 + i * 104} y={20} width={84} height={34} rx={6} transform={`rotate(${[-1.5, 1, -0.5][i]} ${48 + i * 104} 37)`} />
          <text x={48 + i * 104} y={42} textAnchor="middle" fontSize="14" fill="currentColor" stroke="none" style={{ fontFamily: HAND }}>{b}</text>
        </g>
      ))}
      <path d="M92 36 L108 37 M103 32 L109 37 L103 41" />
      <path d="M196 37 L212 36 M206 32 L212 36 L206 40" />
      <path d="M154 56 C 140 82, 70 82, 52 58 M50 66 L52 57 L60 62" />
    </svg>
  );
}

/** The pen area: write here; convert when you pause, clear, or type instead. */
function Pad({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const drawing = w.step === "sketch";
  const done = w.inked >= INK.length;
  return (
    <section data-pad aria-labelledby={`${uid}-h`} className="flex flex-col gap-2 rounded-xl border p-2">
      <h4 id={`${uid}-h`} className="flex items-center gap-1.5 px-1 text-xs font-medium leading-4 text-muted-foreground"><PencilLine aria-hidden className="size-3.5" />{drawing ? "Drawing" : "Writing with your pen"}</h4>
      <div role="img" aria-label={drawing ? SKETCH.read : w.inked ? `Handwriting so far: ${inkText(w.inked)}` : "Empty writing area"} className="flex min-h-16 items-center rounded-lg border border-dashed px-3 py-2">
        {drawing ? <Sketch /> : w.inked ? <Ink text={inkText(w.inked)} /> : <span className="text-sm leading-5 text-muted-foreground">Write here with your pen</span>}
      </div>
      {drawing ? (
        <div data-sketch-ask role="group" aria-label="This looks like a drawing" className="flex flex-col gap-1.5 px-1">
          <p className="text-xs leading-4">This looks like a drawing, so it stays one. Atlas won&apos;t turn it into text unless you ask.</p>
          <span className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" data-action="send-sketch" onClick={a.onSendSketch}><ImageIcon aria-hidden />Send as a drawing</Button>
            <Button type="button" size="sm" variant="ghost" data-action="clear" onClick={a.onClear}><RotateCcw aria-hidden />Clear</Button>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs leading-4 text-muted-foreground">{done ? (w.autoConvert ? "Pause, and Atlas turns it into text." : "Tap Convert when you're done.") : "Atlas turns it into text when you pause."}</p>
          <span className="ml-auto flex flex-wrap gap-1.5">
            <Button type="button" size="sm" variant="ghost" data-action="type" onClick={a.onType}><Keyboard aria-hidden />Type instead</Button>
            {!w.inked && <Button type="button" size="sm" variant="outline" data-action="write" onClick={a.onWrite}><PencilLine aria-hidden />Write</Button>}
            {!w.inked && <Button type="button" size="sm" variant="outline" data-action="draw" onClick={a.onDraw}><ImageIcon aria-hidden />Draw</Button>}
            {w.inked > 0 && <Button type="button" size="sm" variant="ghost" data-action="clear" onClick={a.onClear}><RotateCcw aria-hidden />Clear</Button>}
            {w.inked > 0 && <Button type="button" size="sm" data-action="convert" disabled={!done} onClick={a.onConvert}>Convert</Button>}
          </span>
        </div>
      )}
    </section>
  );
}

/** The box after converting: the text to check, the unsure part, the ink beside it, and Send. */
function Converted({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const unsure = !w.pick;
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex flex-col gap-2 rounded-xl border p-2">
      <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
      <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} aria-describedby={`${uid}-h`} className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
      {unsure && (
        <div data-unsure role="group" aria-label={`Check a date: is ${INK[UNSURE]} ${OPTIONS.join(" or ")}?`} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-2 py-1.5">
          <span className="text-xs leading-4">I can&apos;t tell which way round <strong className="font-medium">“{INK[UNSURE]}”</strong> is. Did you mean:</span>
          {OPTIONS.map((o) => <Button key={o} type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-pick={o} onClick={() => a.onPick(o)}>{o}</Button>)}
        </div>
      )}
      {w.keepInk && (
        <div className="flex flex-col gap-1 px-1">
          <Button type="button" size="sm" variant="ghost" className="h-7 self-start px-2 text-xs" aria-expanded={w.showInk} aria-controls={`${uid}-ink`} data-action="ink" onClick={a.onInk}><PencilLine aria-hidden />{w.showInk ? "Hide your writing" : "Compare with your writing"}</Button>
          {w.showInk && <div id={`${uid}-ink`} data-ink className="rounded-md border border-dashed px-2 py-1"><span className="sr-only">Your handwriting: {inkText(INK.length)}</span><Ink text={inkText(INK.length)} /></div>}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="px-1 text-xs leading-4 text-muted-foreground">From your handwriting. Check it, then press Send.</p>
        <div className="ml-auto flex shrink-0 gap-1.5">
          <Button type="button" size="sm" variant="ghost" data-action="undo-convert" onClick={a.onUndoConvert}>Back to ink</Button>
          <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
        </div>
      </div>
    </form>
  );
}

/** Chat: write or draw, check the text, send. */
export function HandwritingChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="handwriting-input" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.step === "sent" ? (
        <>
          <div data-sent tabIndex={-1} className="flex max-w-[85%] flex-col items-end gap-2 self-end outline-offset-2">
            {w.sentKind === "sketch" ? <div className="rounded-2xl bg-muted px-3 py-2"><Sketch small /></div> : <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.text}</p>}
          </div>
          {w.sentKind === "sketch" ? (
            <p className="text-sm leading-5"><span className="text-muted-foreground">What I see in your drawing: </span>{SKETCH.read} Is that the checkout flow you want?</p>
          ) : (
            <p className="text-sm leading-5">Drafting the launch email for Dana, to ship by {w.pick ?? OPTIONS[0]}…</p>
          )}
        </>
      ) : (
        <>
          <p className="text-sm leading-5">Hi Maya. Write or draw with your pen. I&apos;ll turn writing into text for you to check; drawings stay drawings.</p>
          {w.step === "converted" ? <Converted w={w} a={a} /> : <Pad w={w} a={a} />}
        </>
      )}
    </div>
  );
}

/** Shared UI: a handwritten note on the team board, Atlas's reading beside it, and anyone can fix it. */
export function HandwritingShared({ w, onEdit, onText, onSave }: { w: World; onEdit: () => void; onText: (t: string) => void; onSave: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="handwriting-input" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch · board</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Everyone in #launch sees the board</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <div className="flex flex-col gap-1 self-start rounded-md border bg-muted/40 px-3 py-2">
          <span className="sr-only">Handwritten note by {NOTE.by}: {NOTE.ink}</span>
          <Ink text={NOTE.ink} />
          <span className="text-xs leading-4 text-muted-foreground">Note by {NOTE.by}</span>
        </div>
        <div data-note tabIndex={-1} className="flex flex-col gap-1.5 rounded-lg border p-2 outline-offset-2">
          <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><AgentMark agent={AGENTS.atlas} />{w.noteFixed ? "Atlas's reading, corrected by Maya Chen" : "Atlas's reading · check it against the note"}</p>
          {w.noteEditing ? (
            <form onSubmit={(e) => { e.preventDefault(); if (w.noteText.trim()) onSave(); }} className="flex flex-wrap items-center gap-1.5">
              <label htmlFor={`${uid}-n`} className="sr-only">Correct the text</label>
              <Input id={`${uid}-n`} data-note-input value={w.noteText} onChange={(e) => onText(e.target.value)} className="h-8 min-w-0 flex-1" />
              <Button type="submit" size="sm" data-action="save-note" disabled={!w.noteText.trim()}>Save</Button>
            </form>
          ) : (
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm leading-5">{w.noteText}</span>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="fix-note" onClick={onEdit}>Fix the text</Button>
            </span>
          )}
        </div>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">The handwriting stays on the board. Atlas&apos;s text sits beside it, never in its place, and anyone can correct it.</p>
    </Card>
  );
}

/** Settings panel: when to convert, the language, keeping the ink, and drawings. */
export function HandwritingSettings({ w, onAuto, onLang, onKeep }: { w: World; onAuto: (v: boolean) => void; onLang: (v: World["lang"]) => void; onKeep: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="handwriting-input" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Pen and handwriting</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-a`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Turn writing into text when I pause</span><span className="text-xs leading-4 text-muted-foreground">{w.autoConvert ? "Atlas converts a moment after you stop writing." : "Writing waits until you tap Convert."}</span></label>
        <Switch id={`${uid}-a`} data-setting="auto" checked={w.autoConvert} onCheckedChange={onAuto} />
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p id={`${uid}-l`} className="text-xs font-medium leading-4">Handwriting language</p>
        <ToggleGroup type="single" data-field="lang" value={w.lang} onValueChange={(v) => v && onLang(v as World["lang"])} aria-labelledby={`${uid}-l`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="English" className="px-3">English</ToggleGroupItem>
          <ToggleGroupItem value="Español" className="px-3">Español</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-k`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep my writing to compare</span><span className="text-xs leading-4 text-muted-foreground">Your ink stays beside the text until you send.</span></label>
        <Switch id={`${uid}-k`} data-setting="keep" checked={w.keepInk} onCheckedChange={onKeep} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Drawings stay drawings</span><span className="text-xs leading-4 text-muted-foreground">Atlas asks before turning anything you draw into text.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
