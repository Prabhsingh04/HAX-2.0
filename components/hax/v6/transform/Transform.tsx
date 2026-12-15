"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import {
  AppWindow, AudioLines, Check, ChevronDown, CircleAlert, FileCode, FileText, LayoutDashboard, Link2, ListTodo, LoaderCircle,
  Lock, Mail, Pause, Play, RotateCcw, Sparkle, Trash2, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK_CODE, ASK_NOTES, AUDIO, EMAIL, INTRO_CODE, INTRO_NOTES, JS, NOTES, PY, PY_NAME, SHARED, SLIDES, TABLE, TS,
  clock, formatsFor, info, sourceName, sourceTitle, stepsOf, type Format, type Icon, type World,
} from "./model";

// Transform (shadcn/ui): something Atlas already wrote, turned into another form, as Claude, ChatGPT,
// NotebookLM and Codex do it. "Turn into" on the original offers the formats (ChatGPT's "Turn into a
// table", canvas's "Port to a language", Claude's artifacts, NotebookLM's audio overview). The result
// opens as a new tab beside the original, says where it came from and what didn't carry over, and
// streams in part by part with Stop in the prompt box. The original is never changed: the person can
// switch back to it, try another format, keep both, or discard the new one. A code port shows as a
// diff against the original, as Codex does.

export type Acts = {
  onTurn: (f: Format) => void;
  onStop: () => void;
  onContinue: () => void;
  onDiscard: () => void;
  onKeep: () => void;
  onView: (v: World["view"]) => void;
  onShowSource: () => void;
  onCodeView: (v: World["codeView"]) => void;
  onPlay: () => void;
  onTranscript: () => void;
  onSend: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const ICONS: Record<Icon, typeof FileText> = { table: LayoutDashboard, slides: AppWindow, email: Mail, checklist: ListTodo, audio: AudioLines, code: FileCode };
const iconOf = (f: Format) => ICONS[info(f).icon];
const converting = (w: World) => w.phase === "converting" && !w.stopped;

/** The tabs in view: the original, every kept conversion, and the latest one if it isn't kept yet. */
export const tabsOf = (w: World): World["view"][] => ["source", ...w.kept, ...(w.current && !w.kept.includes(w.current) ? [w.current] : [])];

/** Turn into: the formats this original can become. The original never changes. */
function TurnInto({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const fresh = w.current && !w.kept.includes(w.current) && w.phase !== "idle" ? info(w.current) : null;
  const code = w.scene === "code";
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={330} label="Turn into" returnFocus={false}
      trigger={<Button type="button" size="xs" variant="ghost" data-action="turn-into" disabled={converting(w)} className={toolClass}><Sparkle aria-hidden />{code ? "Port to" : "Turn into"}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>{code ? "Port to a language" : "Turn the call notes into"}</DropdownMenuLabel>
      {formatsFor(w.scene).map((f) => {
        const I = ICONS[f.icon];
        const kept = w.kept.includes(f.id);
        return (
          <DropdownMenuItem key={f.id} data-format={f.id} className="items-start py-1.5" onSelect={() => a.onTurn(f.id)}>
            <I aria-hidden className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span>{f.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{kept ? "Kept. Opens its tab." : f.note}</span></span>
            {kept && <Check aria-hidden className="ml-auto mt-0.5" />}
          </DropdownMenuItem>
        );
      })}
      <DropdownMenuSeparator />
      <p className="px-2 py-1.5 text-xs leading-4 text-muted-foreground">
        {fresh ? `Replaces the ${fresh.tab.toLowerCase()} you haven't kept. ` : ""}{code ? `${PY_NAME} stays as it is.` : "The call notes stay as they are."}
      </p>
    </FlyoutMenu>
  );
}

/** The original and its conversions, as tabs in one card (Claude's artifact, ChatGPT's canvas). */
function Tabs({ w, a }: { w: World; a: Acts }) {
  const tabs = tabsOf(w);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = tabs.length;
    const k = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i + n - 1) % n : -1;
    if (k < 0) return;
    e.preventDefault();
    a.onView(tabs[k]);
    refs.current[k]?.focus();
  };
  return (
    <div role="tablist" aria-label="The original and its conversions" className="flex min-w-0 flex-wrap items-center gap-1">
      {tabs.map((t, i) => {
        const on = w.view === t;
        const fmt = t === "source" ? null : info(t);
        const I = t === "source" ? (w.scene === "code" ? FileCode : FileText) : iconOf(t);
        const busy = t === w.current && converting(w);
        const isNew = t === w.current && !w.kept.includes(t) && w.phase === "done";
        return (
          <button key={t} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1} data-tab={t}
            onClick={() => a.onView(t)} onKeyDown={(e) => onKey(e, i)}
            className={cn("flex h-7 items-center gap-1.5 rounded-md px-2 text-xs leading-4", on ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {busy ? <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> : <I aria-hidden className="size-3.5" />}
            {t === "source" ? sourceName(w.scene) : fmt!.tab}
            {isNew && <span className="rounded bg-foreground/10 px-1 text-[10px] leading-4">New</span>}
          </button>
        );
      })}
    </div>
  );
}

function NotesView() {
  return (
    <div className="flex flex-col gap-3 text-sm leading-5">
      <div className="flex flex-col gap-0.5"><p className="font-medium">{NOTES.title}</p><p className={quiet}>{NOTES.meta}</p></div>
      <ul className="flex flex-col gap-1.5">
        {NOTES.discussed.map((d) => <li key={d.topic}><span className="font-medium">{d.topic}:</span> {d.text}</li>)}
        <li className="flex items-start gap-1.5"><Lock aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" /><span><span className="font-medium">Internal.</span> {NOTES.internal}</span></li>
      </ul>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-4">Next steps</p>
        <ul className="flex flex-col gap-1">{NOTES.next.map((n) => <li key={n.text}>{n.text} · {n.who}{n.by ? `, by ${n.by}` : ""}</li>)}</ul>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-4">Side comments</p>
        <ul className="flex flex-col gap-1 text-muted-foreground">{NOTES.asides.map((s) => <li key={s}>{s}</li>)}</ul>
      </div>
    </div>
  );
}

const Code = ({ lines, label }: { lines: string[]; label: string }) => (
  <pre aria-label={label} tabIndex={0} className="overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px] leading-5">{lines.join("\n")}</pre>
);

const ADDED = "var(--success, #15803d)";
const ADDED_BG = "color-mix(in srgb, var(--success, #15803d) 12%, transparent)";

/** Codex's diff: the original's lines removed, the new ones added. */
function Diff({ to, k }: { to: string[]; k: number }) {
  const name = to === TS ? "seatPrice.ts" : "seatPrice.js";
  return (
    <div aria-label={`Diff: ${PY_NAME} to ${name}`} role="group" tabIndex={0} className="overflow-auto rounded-md border font-mono text-[11px] leading-5">
      <p className="border-b bg-muted/50 px-3 py-1 text-muted-foreground">{PY_NAME} → {name} · <span className="text-destructive">−{PY.filter(Boolean).length}</span> <span style={{ color: ADDED }}>+{Math.min(k, to.length)}</span></p>
      <div className="flex flex-col py-1">
        {PY.filter(Boolean).map((l, i) => <span key={`-${i}`} className="whitespace-pre bg-destructive/10 px-3"><span aria-hidden>- </span><span className="sr-only">Removed: </span>{l}</span>)}
        {to.slice(0, k).map((l, i) => <span key={`+${i}`} className="whitespace-pre px-3" style={{ background: ADDED_BG }}><span aria-hidden>+ </span><span className="sr-only">Added: </span>{l}</span>)}
      </div>
    </div>
  );
}

function Checklist({ k }: { k: number }) {
  return (
    <ul aria-label="Next steps" className="flex flex-col gap-2">
      {NOTES.next.slice(0, k).map((n, i) => (
        <li key={n.text} className="flex items-start gap-2.5 text-sm leading-5">
          <Checkbox id={`tf-check-${i}`} className="mt-0.5" />
          <label htmlFor={`tf-check-${i}`} className="flex flex-col"><span>{n.text}</span><span className={quiet}>{n.who}{n.by ? ` · by ${n.by}` : ""}</span></label>
        </li>
      ))}
    </ul>
  );
}

function AudioPlayer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const two = w.settings.voices === "two";
  const lines = two ? AUDIO.lines : AUDIO.lines.map((l) => ({ ...l, who: "Ava" }));
  const pct = Math.round((w.audio.at / AUDIO.length) * 100);
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3 rounded-xl border px-3 py-2.5">
        <Button type="button" size="icon-sm" className="rounded-full" data-action="play" aria-label={w.audio.playing ? "Pause" : "Play the audio summary"} onClick={a.onPlay}>
          {w.audio.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </Button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm leading-5">{info("audio").title}</span>
          <div role="progressbar" aria-label="Played" aria-valuemin={0} aria-valuemax={AUDIO.length} aria-valuenow={w.audio.at} aria-valuetext={`${clock(w.audio.at)} of ${clock(AUDIO.length)}`} className="h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-foreground transition-[width]" style={{ width: `${pct}%` }} />
          </div>
          <span className={quiet}>{clock(w.audio.at)} / {clock(AUDIO.length)} · {two ? "Two voices: Ava and Sam" : "One voice: Ava"}</span>
        </div>
      </div>
      <Button type="button" size="xs" variant="ghost" data-action="transcript" aria-expanded={w.audio.transcript} aria-controls={`${uid}-tr`} className={cn(toolClass, "w-fit")} onClick={a.onTranscript}>
        Transcript<ChevronDown aria-hidden className={cn("transition-transform", w.audio.transcript && "rotate-180")} />
      </Button>
      {w.audio.transcript && (
        <ol id={`${uid}-tr`} className="flex flex-col gap-1.5 text-sm leading-5">
          {lines.map((l, i) => <li key={i}><span className="font-medium">{l.who}:</span> {l.text}</li>)}
        </ol>
      )}
    </div>
  );
}

/** The new version, as far as it has got. */
function ResultBody({ w, f, a }: { w: World; f: Format; a: Acts }) {
  const done = f !== w.current || w.phase === "done";
  const k = done ? stepsOf(f) : w.k;
  if (f === "table") {
    return (
      <div className="overflow-hidden rounded-lg border">
        <Table aria-label={info(f).title}>
          <TableHeader><TableRow>{TABLE.head.map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{TABLE.rows.slice(0, k).map((r) => <TableRow key={r[0]}>{r.map((c, i) => <TableCell key={i} className={cn("whitespace-normal align-top", i === 0 && "font-medium")}>{c}</TableCell>)}</TableRow>)}</TableBody>
        </Table>
      </div>
    );
  }
  if (f === "slides") {
    return (
      <ol aria-label="Slides" className="grid grid-cols-2 gap-2">
        {SLIDES.slice(0, k).map((s, i) => (
          <li key={s.title} className="flex aspect-video flex-col gap-1 rounded-lg border bg-muted/30 p-2.5">
            <span className="text-[10px] leading-3 text-muted-foreground">{i + 1}</span>
            <span className="text-xs font-medium leading-4">{s.title}</span>
            <ul className="flex flex-col gap-0.5 text-[11px] leading-4 text-muted-foreground">{s.points.map((p) => <li key={p}>· {p}</li>)}</ul>
          </li>
        ))}
        {!done && Array.from({ length: SLIDES.length - k }).map((_, i) => <li key={`e${i}`} aria-hidden className="aspect-video rounded-lg border border-dashed" />)}
      </ol>
    );
  }
  if (f === "email") {
    return (
      <div className="flex flex-col gap-2 rounded-lg border px-3 py-2.5 text-sm leading-5">
        {EMAIL.slice(0, k).map((l, i) => <p key={i} className={i === 0 ? "border-b pb-2 font-medium" : undefined}>{l}</p>)}
      </div>
    );
  }
  if (f === "checklist") return <Checklist k={k} />;
  if (f === "audio") {
    if (done) return <AudioPlayer w={w} a={a} />;
    return (
      <ol aria-label="Making the audio" className="flex flex-col gap-1.5 text-sm leading-5">
        {AUDIO.parts.map((p, i) => (
          <li key={p} className={cn("flex items-center gap-2", i > k && "text-muted-foreground")}>
            {i < k ? <Check aria-hidden className="size-3.5" /> : i === k && !w.stopped ? <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> : <span aria-hidden className="size-3.5" />}{p}
          </li>
        ))}
      </ol>
    );
  }
  const to = f === "ts" ? TS : JS;
  return (
    <div className="flex flex-col gap-2">
      {done && (
        <div role="group" aria-label="Show as" className="flex gap-1">
          {(["diff", "code"] as const).map((v) => (
            <Button key={v} type="button" size="xs" variant={w.codeView === v ? "secondary" : "ghost"} aria-pressed={w.codeView === v} data-code-view={v} onClick={() => a.onCodeView(v)}>{v === "diff" ? "Diff" : "Code"}</Button>
          ))}
        </div>
      )}
      {w.codeView === "diff" || !done ? <Diff to={to} k={k} /> : <Code lines={to} label={info(f).title} />}
    </div>
  );
}

/** What didn't carry over: one line under the result, and the list in a panel. */
function LeftOut({ f, box }: { f: Format; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const x = info(f);
  return (
    <div data-left-out className="flex flex-wrap items-start gap-x-2 gap-y-1 text-xs leading-4">
      <span className="flex items-start gap-1.5"><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{x.leftOut.short}</span>
      <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={320} label="What didn't carry over"
        trigger={<Button type="button" size="xs" variant="link" data-action="left-out" className="h-auto p-0 text-xs">See what</Button>}>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium leading-5">What didn&apos;t carry over</p>
          <ul className="flex list-disc flex-col gap-1 pl-4 text-sm leading-5">{x.leftOut.items.map((i) => <li key={i} className={x.scene === "code" ? "font-mono text-xs" : undefined}>{i}</li>)}</ul>
          <p className={quiet}>{x.leftOut.why}</p>
          {x.changed && (
            <>
              <p className="border-t pt-2 text-sm font-medium leading-5">What changed</p>
              <ul className="flex list-disc flex-col gap-1 pl-4 font-mono text-xs leading-5">{x.changed.map((c) => <li key={c}>{c}</li>)}</ul>
            </>
          )}
          <p className={cn(quiet, "border-t pt-2")}>Ask Atlas to add anything back.</p>
        </div>
      </FlyoutPanel>
    </div>
  );
}

function Result({ w, f, a, box }: { w: World; f: Format; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const x = info(f);
  const live = f === w.current;
  const done = !live || w.phase === "done";
  const kept = w.kept.includes(f);
  const n = stepsOf(f);
  return (
    <section data-result tabIndex={-1} aria-label={x.title} aria-busy={live && converting(w)} className="flex flex-col gap-3 outline-offset-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-medium leading-5">{x.title}</span>
        <Button type="button" size="xs" variant="outline" data-action="from-source" onClick={a.onShowSource} className="font-normal">
          <Link2 aria-hidden />From: {sourceName(w.scene)}
        </Button>
      </div>
      <ResultBody w={w} f={f} a={a} />
      {!done && !w.stopped && f !== "audio" && (
        <p data-progress className={cn(quiet, "flex items-center gap-1.5")}>
          <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
          {`Turning the ${w.scene === "code" ? "Python" : "call notes"} into ${x.label === "Email to Dana" ? "an email" : x.label.toLowerCase()} · ${w.k} of ${n} ${x.part[1]}`}
        </p>
      )}
      {!done && w.stopped && (
        <div data-stopped className="flex flex-col gap-2 rounded-lg border bg-muted/40 px-3 py-2.5">
          <p className="text-sm leading-5">Stopped after {w.k} of {n} {x.part[1]}. What&apos;s made is kept, and {w.scene === "code" ? PY_NAME : "the call notes"} {w.scene === "code" ? "is" : "are"} unchanged.</p>
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="xs" variant="outline" data-action="continue" onClick={a.onContinue}><RotateCcw aria-hidden />Continue</Button>
            <Button type="button" size="xs" variant="ghost" data-action="discard" onClick={a.onDiscard}><Trash2 aria-hidden />Discard</Button>
          </div>
        </div>
      )}
      {done && (
        <>
          <LeftOut f={f} box={box} />
          {kept ? (
            <p data-kept-line tabIndex={-1} className={cn(quiet, "flex items-start gap-1.5 outline-offset-2")}>
              <Check aria-hidden className="mt-px size-3.5 shrink-0" />
              {w.settings.keep === "auto" && live ? "Kept automatically, as set in Settings. " : "Kept. "}Both are saved, each linked to the other.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
              <Button type="button" size="sm" data-action="keep" onClick={a.onKeep}><Check aria-hidden />Keep both</Button>
              <Button type="button" size="sm" variant="ghost" data-action="discard" onClick={a.onDiscard}><Trash2 aria-hidden />Discard</Button>
              <span className={cn(quiet, "ml-auto")}>Or turn the original into something else.</span>
            </div>
          )}
        </>
      )}
    </section>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Chat: the original Atlas wrote, Turn into on it, and its conversions as tabs beside it. */
export function TransformChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const code = w.scene === "code";
  const has = tabsOf(w).length > 1;
  return (
    <div ref={frame} data-pattern="transform" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={460}
        composer={
          <Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(text); setText(""); }}
            placeholder={code ? "Reply to Atlas, or ask for another language" : "Reply to Atlas, or say what to turn it into"}
            busy={converting(w)} onStop={a.onStop} />
        }>
        <User>{code ? ASK_CODE : ASK_NOTES}</User>
        <p className="text-sm leading-6">{code ? INTRO_CODE : INTRO_NOTES}</p>
        <section data-artifact aria-label={sourceTitle(w.scene)} className="flex flex-col overflow-hidden rounded-xl border">
          <div className="flex items-center gap-2 border-b px-2 py-1.5">
            <Tabs w={w} a={a} />
            <span className="ml-auto shrink-0"><TurnInto w={w} a={a} box={frame} /></span>
          </div>
          <div className="p-3" role="tabpanel" aria-label={w.view === "source" ? sourceName(w.scene) : info(w.view).tab}>
            {w.view === "source" ? (
              <div data-source tabIndex={-1} className="flex flex-col gap-3 outline-offset-2">
                {code ? <Code lines={PY} label={PY_NAME} /> : <NotesView />}
                {has && <p data-unchanged className={cn(quiet, "flex items-center gap-1.5 border-t pt-2")}><Lock aria-hidden className="size-3.5" />The original. Turning it into something else never changes it.</p>}
              </div>
            ) : <Result w={w} f={w.view} a={a} box={frame} />}
          </div>
        </section>
      </ChatShell>
    </div>
  );
}

/** Shared UI: the table Maya posted in #deals; Jordan turns it into his own copy, and hers stays as it is. */
export function TransformShared({ w, onMine }: { w: World; onMine: (f: "checklist" | "audio") => void }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div ref={box}>
      <Card size="sm" data-pattern="transform" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · Maya Chen</p>
          <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 people · you&apos;re {SHARED.viewer}</p>
        </div>
        <p className="text-sm leading-5">Where we are with Northwind, from today&apos;s call.</p>
        <div className="flex flex-col gap-2 rounded-lg border px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <LayoutDashboard aria-hidden className="size-4" />
            <span className="text-sm font-medium leading-5">{info("table").title}</span>
            <span className={cn(quiet, "flex items-center gap-1")}><Link2 aria-hidden className="size-3.5" />From: {NOTES.title} (Maya)</span>
          </div>
          <ul className="flex flex-col gap-1 text-xs leading-4">
            {TABLE.rows.map((r) => <li key={r[0]} className="flex gap-2"><span className="w-16 shrink-0 font-medium">{r[0]}</span><span>{r[2]} · {r[3]}</span></li>)}
          </ul>
          <p className={cn(quiet, "flex items-center gap-1.5")}><CircleAlert aria-hidden className="size-3.5" />{info("table").leftOut.short}</p>
        </div>
        {w.shared.mine ? (
          <div data-shared-mine tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-offset-2">
            <p className="flex items-center gap-1.5 text-sm font-medium leading-5">
              {w.shared.mine === "checklist" ? <ListTodo aria-hidden className="size-4" /> : <AudioLines aria-hidden className="size-4" />}
              Your {w.shared.mine === "checklist" ? "checklist" : "audio summary"}
              <Badge variant="outline" className="font-normal">Only you</Badge>
            </p>
            {w.shared.mine === "checklist" ? (
              <ul className="flex flex-col gap-1 text-xs leading-4">
                {NOTES.next.map((n) => <li key={n.text} className={n.who === "Jordan" ? "font-medium" : "text-muted-foreground"}>{n.who === "Jordan" ? "→ " : ""}{n.text} · {n.who === "Jordan" ? "you" : n.who}</li>)}
              </ul>
            ) : <p className={quiet}>{clock(AUDIO.length)} · {w.settings.voices === "two" ? "Ava and Sam" : "Ava"} · from Maya&apos;s table</p>}
            <p className={cn(quiet, "flex items-center gap-1.5")}><Lock aria-hidden className="size-3.5" />Maya&apos;s table and notes are unchanged.</p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <span className={quiet}>Turn it into your own copy. Maya&apos;s stays as it is.</span>
            <span className="ml-auto">
              <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="top" width={280} label="Turn into, for me" returnFocus={false}
                trigger={<Button type="button" size="sm" variant="outline" data-action="shared-turn"><Sparkle aria-hidden />Turn into<ChevronDown aria-hidden /></Button>}>
                {SHARED.mine.map((m) => (
                  <DropdownMenuItem key={m.id} data-mine={m.id} className="items-start py-1.5" onSelect={() => onMine(m.id)}>
                    {m.id === "checklist" ? <ListTodo aria-hidden className="mt-0.5" /> : <AudioLines aria-hidden className="mt-0.5" />}
                    <span className="flex flex-col gap-0.5"><span>{m.label}</span><span className="text-xs leading-4 text-muted-foreground">{m.note}</span></span>
                  </DropdownMenuItem>
                ))}
              </FlyoutMenu>
            </span>
          </div>
        )}
      </Card>
    </div>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: keeping conversions, audio voices, how code ports show, and what never changes. */
export function TransformSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const radio = (name: string, value: string, set: (v: string) => void, opts: { id: string; label: string; note?: string }[]) => (
    <div className="flex flex-col gap-2 border-t pt-3">
      <p id={`${uid}-${name}`} className="text-sm leading-5">{name === "keep" ? "When a conversion finishes" : name === "voices" ? "Audio summaries" : "Code ports open as"}</p>
      <RadioGroup value={value} onValueChange={set} aria-labelledby={`${uid}-${name}`} className="gap-2">
        {opts.map((o) => (
          <label key={o.id} htmlFor={`${uid}-${name}-${o.id}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${name}-${o.id}`} value={o.id} data-setting={`${name}-${o.id}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{o.label}</span>{o.note && <span className={quiet}>{o.note}</span>}</span>
          </label>
        ))}
      </RadioGroup>
    </div>
  );
  return (
    <Card size="sm" data-pattern="transform" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Turning things into other formats</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">The original is never changed</span><span className={quiet}>Each conversion is a new version, linked to what it came from.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say what didn&apos;t carry over</span><span className={quiet}>A line under each result, with the full list.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      {radio("keep", w.settings.keep, (v) => onSet({ keep: v as World["settings"]["keep"] }), [
        { id: "ask", label: "Ask: Keep both or Discard" },
        { id: "auto", label: "Keep both automatically", note: "Discard is still there afterwards." },
      ])}
      {radio("voices", w.settings.voices, (v) => onSet({ voices: v as World["settings"]["voices"] }), [
        { id: "two", label: "Two voices, talking it through" },
        { id: "one", label: "One voice, read straight through" },
      ])}
      {radio("code", w.settings.code, (v) => onSet({ code: v as World["settings"]["code"] }), [
        { id: "diff", label: "A diff against the original" },
        { id: "code", label: "The new code only" },
      ])}
    </Card>
  );
}
