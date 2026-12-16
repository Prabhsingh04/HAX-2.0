"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, CircleHelp, Copy, Eye, FileText, ImageIcon, Lock, RotateCcw, Scan, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ALT, ASK_CHART, ASK_FILE, CHART, CHART_PARTS, COLUMNS, CSV_LINES, DESTS, FILE, FILE_PARTS, FILE_TEXT, FILE_UNCLEAR, IMAGE, MODES,
  TARGET, TREND_GUESS, UNREADABLE, VALUES, WEEKS, lc, modeLabel, partOf, partsOf, type Dest, type Mode, type World,
} from "./model";

// Describe (shadcn/ui): the person asks for a plain-language description of something they already
// have, as they do in Claude, ChatGPT and Codex: a chart attached with "What's in this chart?", or a
// file with "Explain this file". How it's described is picked in the prompt box (Short for alt text,
// Detailed, For a screen reader, Explain the trend). The description says what it's sure of and lists
// what it couldn't read (the cropped y-axis label, a note too small to read); a guess is labelled.
// The person can point at one part of the chart (click it, or pick it from Ask about a part) and get
// an answer about only that part, and can copy the alt text or insert it where the chart is used.

export type Acts = {
  onMode: (m: Mode) => void;
  onSend: () => void;
  onPart: (id: string) => void;
  onReply: (text: string) => void;
  onCopy: () => void;
  onInsert: (d: Dest) => void;
  onUndoInsert: () => void;
  onData: (v: boolean) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

// the chart's geometry, in its 520 × 260 box
const xOf = (i: number) => 56 + i * 37;
const yOf = (v: number) => 205 - (v - 3.8) * (165 / 2.7);
const PATH = VALUES.map((v, i) => `${i ? "L" : "M"}${xOf(i)} ${yOf(v).toFixed(1)}`).join(" ");

/** The attached screenshot: drawn, never loaded. Its y-axis label is cropped and its note is tiny. */
function ChartSvg({ className, hot }: { className?: string; hot?: string | null }) {
  const region = hot ? CHART_PARTS.find((p) => p.id === hot)?.region : undefined;
  return (
    <svg viewBox="0 0 520 260" aria-hidden className={cn("block h-auto w-full", className)} style={{ background: "var(--background)" }}>
      <text x="0" y="0" transform="translate(3 120) rotate(-90)" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">Users (thousands)</text>
      <text x="48" y="20" fontSize="13" fontWeight="600" fill="var(--foreground)">{IMAGE.title}</text>
      {[4, 5, 6].map((v) => (
        <g key={v}>
          <line x1="48" x2="508" y1={yOf(v)} y2={yOf(v)} style={{ stroke: "var(--border)", strokeWidth: 1 }} />
          <text x="34" y={yOf(v) + 4} fontSize="10" fill="var(--muted-foreground)">{v}</text>
        </g>
      ))}
      <line x1="48" x2="508" y1={yOf(TARGET)} y2={yOf(TARGET)} style={{ stroke: "var(--muted-foreground)", strokeWidth: 1.25, strokeDasharray: "5 4" }} />
      <text x="470" y={yOf(TARGET) - 5} fontSize="10" fill="var(--muted-foreground)">Target</text>
      <path d={PATH} style={{ fill: "none", stroke: "var(--primary)", strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" }} />
      {VALUES.map((v, i) => <circle key={i} cx={xOf(i)} cy={yOf(v)} r="2.5" fill="var(--primary)" />)}
      {WEEKS.map((wk, i) => i % 2 === 0 && <text key={wk} x={xOf(i)} y="224" fontSize="10" textAnchor="middle" fill="var(--muted-foreground)">{wk}</text>)}
      <text x="48" y="250" fontSize="4.2" fill="var(--muted-foreground)" opacity="0.7">Source: product analytics. Excludes trial seats and staff accounts.</text>
      {region && <rect x={region[0] + 1} y={region[1] + 1} width={region[2] - 2} height={region[3] - 2} rx="6" style={{ fill: "var(--primary)", fillOpacity: 0.08, stroke: "var(--primary)", strokeWidth: 2 }} />}
    </svg>
  );
}

/** The chart in the person's message. Each part can be clicked to ask about just that part. */
function ChartImage({ w, a }: { w: World; a: Acts }) {
  return (
    <figure className="flex w-[340px] max-w-full flex-col gap-1.5 self-end">
      <div className="relative overflow-hidden rounded-xl border">
        <ChartSvg hot={w.part} />
        {CHART_PARTS.map((p) => {
          const [x, y, wd, h] = p.region!;
          return (
            <button key={p.id} type="button" data-region={p.id} aria-label={`Ask about ${lc(p.label)}`} aria-pressed={w.part === p.id}
              onClick={() => a.onPart(p.id)}
              className="absolute cursor-crosshair rounded-md border-2 border-dashed border-transparent hover:border-[color:var(--primary)] focus-visible:border-[color:var(--primary)]"
              style={{ left: `${(x / 520) * 100}%`, top: `${(y / 260) * 100}%`, width: `${(wd / 520) * 100}%`, height: `${(h / 260) * 100}%` }} />
          );
        })}
      </div>
      <figcaption className={cn(quiet, "flex items-center gap-1 self-end")}><ImageIcon aria-hidden className="size-3.5" />{IMAGE.name} · click a part to ask about it</figcaption>
    </figure>
  );
}

/** The CSV in the person's message: its first lines, with each column name a button. */
function FilePreview({ w, a }: { w: World; a: Acts }) {
  return (
    <div className="flex w-[340px] max-w-full flex-col overflow-hidden rounded-xl border self-end">
      <div className="flex items-center gap-1.5 border-b px-3 py-1.5 text-xs leading-4 text-muted-foreground"><FileText aria-hidden className="size-3.5" />{FILE.name} · {FILE.size}</div>
      <div className="flex flex-col bg-muted/40 px-3 py-2 font-mono text-[11px] leading-5">
        <span role="group" aria-label="Columns: click one to ask about it" className="flex flex-wrap items-center">
          {COLUMNS.map((c, i) => (
            <span key={c} className="flex items-center">
              <button type="button" data-region={c} aria-label={`Ask about the ${c} column`} aria-pressed={w.part === c} onClick={() => a.onPart(c)}
                className={cn("rounded px-0.5 font-semibold underline decoration-dotted underline-offset-2 hover:bg-[var(--accent)]", w.part === c && "bg-[var(--accent)] text-[color:var(--primary)]")}>{c}</button>
              {i < COLUMNS.length - 1 && ","}
            </span>
          ))}
        </span>
        {CSV_LINES.slice(1).map((l, i) => <span key={i} className="whitespace-pre text-muted-foreground">{l}</span>)}
      </div>
    </div>
  );
}

/** The thumbnail on the prompt box before sending. */
function Attachment({ w }: { w: World }) {
  return (
    <span data-attachment className="flex items-center gap-2 rounded-lg border bg-background py-1 pl-1 pr-2.5">
      {w.subject === "chart"
        ? <span className="w-16 overflow-hidden rounded border"><ChartSvg /></span>
        : <span className="flex size-8 items-center justify-center rounded bg-muted"><FileText aria-hidden className="size-4" /></span>}
      <span className="flex flex-col">
        <span className="text-xs font-medium leading-4">{w.subject === "chart" ? IMAGE.name : FILE.name}</span>
        <span className={quiet}>{w.subject === "chart" ? `Image · ${IMAGE.size}` : `CSV · ${FILE.size}`}</span>
      </span>
    </span>
  );
}

/** Describe as: how the description is written, in the prompt box. */
function DescribeMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const file = w.subject === "file";
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={320} label="Describe as"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="describe-as" className={toolClass}><Eye aria-hidden />{modeLabel(w.mode)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Describe as</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.mode} onValueChange={(v) => a.onMode(v as Mode)}>
        {MODES.map((m) => {
          const off = file && m.id === "reader";
          return (
            <DropdownMenuRadioItem key={m.id} value={m.id} data-mode={m.id} disabled={off} className="items-start py-1.5">
              <span className="flex flex-col gap-0.5"><span>{m.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{off ? "For images. A file is already text." : file && m.file ? m.file : m.note}</span></span>
            </DropdownMenuRadioItem>
          );
        })}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** Ask about a part: the same parts that can be clicked on the chart or the file. */
function PartMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Ask about a part" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="ask-part" className={toolClass}><Scan aria-hidden />Ask about a part<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>{w.subject === "chart" ? "Part of the chart" : "Column of the file"}</DropdownMenuLabel>
      {partsOf(w.subject).map((p) => (
        <DropdownMenuItem key={p.id} data-part={p.id} onSelect={() => a.onPart(p.id)}>{p.label}</DropdownMenuItem>
      ))}
    </FlyoutMenu>
  );
}

/** Insert as alt text: where the chart is already used. */
function InsertMenu({ a }: { a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={300} label="Insert as alt text" returnFocus={false}
      trigger={<Button type="button" size="xs" variant="outline" data-action="insert"><ImageIcon aria-hidden />Insert as alt text<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Where this chart is used</DropdownMenuLabel>
      {DESTS.map((d) => (
        <DropdownMenuItem key={d.id} data-dest={d.id} className="items-start py-1.5" onSelect={() => a.onInsert(d.id)}>
          <span className="flex flex-col gap-0.5"><span>{d.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{d.note}</span></span>
        </DropdownMenuItem>
      ))}
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** What it couldn't read or can't tell: always listed, never filled with a guess. */
function Unreadable({ w, a }: { w: World; a: Acts }) {
  const items = w.subject === "chart" ? UNREADABLE : FILE_UNCLEAR;
  return (
    <div data-unreadable className="flex flex-col gap-1.5 rounded-lg border border-dashed px-3 py-2">
      <p className="text-xs font-medium leading-4">{w.subject === "chart" ? "What I couldn't read" : "What the file doesn't say"}</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((u) => (
          <li key={u.part} className="flex items-start gap-1.5 text-sm leading-5">
            <CircleHelp aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>{u.text} <button type="button" data-ask-unreadable={u.part} onClick={() => a.onPart(u.part)} className="text-xs leading-4 text-muted-foreground underline underline-offset-2 hover:text-foreground">Ask about it</button></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The screen-reader description's data, as a table a screen reader can step through. */
function DataTable({ w, a }: { w: World; a: Acts }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" aria-expanded={w.data} aria-controls={id} data-action="data" onClick={() => a.onData(!w.data)}
        className="flex w-fit items-center gap-0.5 text-xs leading-4 text-muted-foreground underline-offset-2 hover:underline">
        Data, {VALUES.length} weeks<ChevronDown aria-hidden className={cn("size-3 transition-transform", w.data && "rotate-180")} />
      </button>
      {w.data && (
        <table id={id} className="w-fit text-xs leading-5">
          <caption className="sr-only">{IMAGE.title}, by week</caption>
          <thead><tr><th scope="col" className="pr-6 text-left font-medium">Week of</th><th scope="col" className="text-right font-medium">Value, read off the chart</th></tr></thead>
          <tbody>{WEEKS.map((wk, i) => <tr key={wk}><th scope="row" className="pr-6 text-left font-normal">{wk}</th><td className="text-right tabular-nums">{VALUES[i].toFixed(1)}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

/** Copy the alt text, or insert it where the chart is used; then what was done, with Undo. */
function AltActions({ w, a }: { w: World; a: Acts }) {
  if (w.subject === "file") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="xs" variant="ghost" data-action="copy" className={toolClass} onClick={a.onCopy}>{w.copied ? <><Check aria-hidden />Copied</> : <><Copy aria-hidden />Copy</>}</Button>
      </div>
    );
  }
  if (!w.settings.alt && w.mode !== "short") return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="xs" variant="outline" data-action="copy" onClick={a.onCopy}>{w.copied ? <><Check aria-hidden />Alt text copied</> : <><Copy aria-hidden />Copy alt text</>}</Button>
        {!w.inserted && <InsertMenu a={a} />}
        {w.mode !== "short" && <span className={quiet}>{ALT.length} characters</span>}
      </div>
      {w.inserted && (
        <p data-inserted tabIndex={-1} className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-4 outline-offset-2">
          <Check aria-hidden className="size-3.5" />Added as alt text on {DESTS.find((d) => d.id === w.inserted)!.label}.
          <Button type="button" size="xs" variant="ghost" data-action="undo-insert" className={toolClass} onClick={a.onUndoInsert}><RotateCcw aria-hidden />Undo</Button>
        </p>
      )}
    </div>
  );
}

/** Atlas's description, in the mode picked. */
function Description({ w, a }: { w: World; a: Acts }) {
  const chart = w.subject === "chart";
  const mode: Mode = !chart && w.mode === "reader" ? "detailed" : w.mode;
  const lines = chart ? CHART[mode] : FILE_TEXT[mode as Exclude<Mode, "reader">];
  return (
    <section data-answer tabIndex={-1} aria-label={`Atlas's description: ${modeLabel(mode)}`} className="flex flex-col gap-2.5 text-sm leading-6 outline-offset-2">
      <span className={cn(quiet, "flex items-center gap-1")}><Eye aria-hidden className="size-3.5" />{chart ? "Described" : "Explained"} · {modeLabel(mode)}</span>
      {mode === "short" ? (
        <blockquote data-alt className="flex flex-col gap-1 rounded-lg border-l-2 border-[color:var(--primary)] bg-muted/40 px-3 py-2">
          <span>{lines[0]}</span>
          <span className={quiet}>{chart ? `Alt text · ${ALT.length} characters` : "One line"}</span>
        </blockquote>
      ) : lines.map((l, i) => <p key={i}>{l}</p>)}
      {mode === "trend" && chart && (
        <p data-guess className="flex items-start gap-1.5"><Badge variant="outline" className="mt-0.5 shrink-0">Guess</Badge><span>{TREND_GUESS}</span></p>
      )}
      {mode === "reader" && w.settings.readerData && <DataTable w={w} a={a} />}
      {mode !== "short" && <Unreadable w={w} a={a} />}
      {mode === "short" && <p className={quiet}>{chart ? "The y-axis label is cut off, so the unit is my reading of the ticks." : "The flag codes aren't explained in the file."}</p>}
      <AltActions w={w} a={a} />
    </section>
  );
}

/** A follow-up about one part: the person's question, and an answer about that part only. */
function PartTurn({ w }: { w: World }) {
  const p = partOf(w.subject, w.part);
  if (!p) return null;
  return (
    <>
      <User><span className={cn(quiet, "flex items-center gap-1 pb-0.5")}><Scan aria-hidden className="size-3.5" />{p.label}</span>{p.ask}</User>
      <section data-part-answer tabIndex={-1} aria-label={`About ${lc(p.label)}`} className="flex flex-col gap-1.5 text-sm leading-6 outline-offset-2">
        <p>{p.answer}</p>
        <p className={cn(quiet, "flex items-center gap-1")}><Scan aria-hidden className="size-3.5" />About {lc(p.label)} only</p>
      </section>
    </>
  );
}

/** Chat: the attachment and the question; the description; follow-ups about one part. */
export function DescribeChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const chart = w.subject === "chart";
  const [text, setText] = useState(chart ? ASK_CHART : ASK_FILE);
  const [reply, setReply] = useState("");
  return (
    <div data-pattern="describe" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={330}
        composer={w.sent
          ? <Composer box={box} value={reply} onChange={setReply} onSend={() => { a.onReply(reply); setReply(""); }}
              placeholder={chart ? "Ask about this chart" : "Ask about this file"}
              tools={<><DescribeMenu w={w} a={a} box={box} /><PartMenu w={w} a={a} box={box} /></>} />
          : <Composer box={box} value={text} onChange={setText} onSend={a.onSend} top={<Attachment w={w} />}
              tools={<DescribeMenu w={w} a={a} box={box} />} />}>
        {!w.sent ? (
          <p className="text-sm leading-5 text-muted-foreground">Attach an image, chart or file and ask Atlas to describe it.</p>
        ) : (
          <>
            {chart ? <ChartImage w={w} a={a} /> : <FilePreview w={w} a={a} />}
            <User>{chart ? ASK_CHART : ASK_FILE}</User>
            <Description w={w} a={a} />
            <PartTurn w={w} />
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #q4-review, where Maya posted the chart; anyone can ask Atlas to describe it for them. */
export function DescribeShared({ w, onDescribe, onAsk }: { w: World; onDescribe: () => void; onAsk: () => void }) {
  const uid = useId();
  const alt = w.inserted === "post";
  return (
    <Card size="sm" data-pattern="describe" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#q4-review</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Priya Shah</p>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm leading-5"><span className="font-medium">Maya Chen</span> <span className={quiet}>9:14 AM</span><br />Q4 usage for Thursday&apos;s review.</p>
        <div role="img" aria-label={alt ? ALT : `Image: ${IMAGE.name}, no alt text`} className="w-[300px] max-w-full overflow-hidden rounded-xl border"><ChartSvg /></div>
        <p data-shared-alt className={cn(quiet, "flex items-start gap-1")}>
          <ImageIcon aria-hidden className="mt-px size-3.5 shrink-0" />
          {alt ? <span>Alt text, added by Maya with Atlas: &ldquo;{ALT}&rdquo;</span> : <span>No alt text.</span>}
        </p>
      </div>
      {w.shared.described ? (
        <div data-shared-described tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-offset-2">
          <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><AgentMark agent={AGENTS.atlas} />Atlas <span className={cn(quiet, "font-normal")}>· only visible to you</span></p>
          <p className="text-sm leading-6">{CHART.detailed[1]}</p>
          <p className="flex items-start gap-1.5 text-sm leading-5"><CircleHelp aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{UNREADABLE[0].text}</p>
          {w.shared.asked ? (
            <p data-shared-asked tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya in the thread for the uncropped chart.</p>
          ) : (
            <Button type="button" size="sm" variant="outline" className="w-fit" data-action="shared-ask" onClick={onAsk}>Ask Maya for the uncropped chart</Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className={quiet}>Atlas answers only you; the post doesn&apos;t change.</span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-describe" onClick={onDescribe}><Eye aria-hidden />Describe this image</Button>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: how images are described by default, alt text, and the screen-reader data. */
export function DescribeSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const opts = MODES.filter((m) => m.id !== "trend");
  return (
    <Card size="sm" data-pattern="describe" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Descriptions</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-m`} className="text-sm leading-5">Describe images as</p>
        <RadioGroup value={w.settings.mode} onValueChange={(v) => onSet({ mode: v as World["settings"]["mode"] })} aria-labelledby={`${uid}-m`} className="gap-2">
          {opts.map((m) => (
            <label key={m.id} htmlFor={`${uid}-${m.id}`} className="flex cursor-pointer items-start gap-2.5">
              <RadioGroupItem id={`${uid}-${m.id}`} value={m.id} data-setting={`mode-${m.id}`} className="mt-0.5" />
              <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{m.label}</span><span className={quiet}>{m.note}</span></span>
            </label>
          ))}
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-a`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Offer alt text with every description</span><span className={quiet}>Copy alt text and Insert as alt text under each image&apos;s description.</span></span>
        <Switch id={`${uid}-a`} data-setting="alt" checked={w.settings.alt} onCheckedChange={(v) => onSet({ alt: v })} />
      </label>
      <label htmlFor={`${uid}-d`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Include the data for screen readers</span><span className={quiet}>A chart&apos;s values as a table under its screen-reader description.</span></span>
        <Switch id={`${uid}-d`} data-setting="reader-data" checked={w.settings.readerData} onCheckedChange={(v) => onSet({ readerData: v })} />
      </label>
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say what can&apos;t be read, and label guesses</span><span className={quiet}>A cropped label or tiny text is named, never filled in.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
