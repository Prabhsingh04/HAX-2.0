"use client";
import { useId, useRef, useState } from "react";
import { AudioLines, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Download, ImageIcon, LoaderCircle, Lock, Pause, Pencil, Play, RotateCcw, Scan, Square, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, AUDIO_LEN, CHART_ALT, CHART_SOURCE, IMAGE_ALT, IMG_TICKS, MONTHS, SAYING, SPEEDS, TEXT, VOICES, fmt, type Speed, type Voice, type World } from "./model";

// Multi-modal Output (shadcn/ui): one answer in text, a chart, an image and sound. As in ChatGPT the
// image sharpens as it renders, then Edit selects an area and makes a second version (the first is
// kept) and Download saves it; as in Claude's artifacts the chart switches between the drawing and its
// data; as in both, Read aloud sits under the answer, with the voice and speed in a menu beside it.
// Every non-text part says it was generated and has a text version: the chart its data, the image its
// description, the audio the text it reads.

export type Acts = {
  onSend: () => void; onStopImage: () => void; onRetryImage: () => void; onView: (v: World["view"]) => void;
  onEditOpen: (v: boolean) => void; onArea: (v: boolean) => void; onEditText: (t: string) => void; onApplyEdit: () => void;
  onShow: (v: 1 | 2) => void; onDownload: () => void; onCopy: () => void;
  onRead: () => void; onStopRead: () => void; onVoice: (v: Voice) => void; onSpeed: (s: Speed) => void;
};

const voiceLabel = (v: Voice) => VOICES.find((x) => x.id === v)!.label;

/** The generated image, drawn: an office with the Aero desk. Version 2 has a walnut top. */
function DeskImage({ version, blur, area }: { version: 1 | 2; blur: number; area: boolean }) {
  const top = version === 2 ? "#6b4a33" : "#c9a27a";
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={IMAGE_ALT[version - 1]} className="block h-auto w-full" style={{ filter: blur ? `blur(${blur}px)` : undefined }}>
      <rect width="320" height="180" fill="#eef1f4" />
      <rect y="142" width="320" height="38" fill="#d9d3c9" />
      <rect x="22" y="18" width="92" height="72" rx="2" fill="#d6e7f6" stroke="#ffffff" strokeWidth="4" />
      <line x1="68" y1="18" x2="68" y2="90" stroke="#ffffff" strokeWidth="3" />
      <polygon points="30,92 110,92 170,142 60,142" fill="#fff6dc" opacity="0.7" />
      <rect x="172" y="56" width="66" height="38" rx="3" fill="#2b2f36" />
      <rect x="178" y="61" width="54" height="28" rx="1" fill="#5b7fa6" />
      <rect x="202" y="94" width="6" height="4" fill="#2b2f36" />
      <rect x="122" y="98" width="144" height="8" rx="2" fill={top} />
      <rect x="134" y="106" width="6" height="40" fill="#9aa0a6" />
      <rect x="248" y="106" width="6" height="40" fill="#9aa0a6" />
      <rect x="278" y="122" width="22" height="22" rx="2" fill="#c9785a" />
      <ellipse cx="282" cy="112" rx="8" ry="14" fill="#5f9e6e" />
      <ellipse cx="296" cy="110" rx="7" ry="16" fill="#4f8a5e" />
      <ellipse cx="289" cy="104" rx="6" ry="15" fill="#6fae7c" />
      {area && <rect data-area x="116" y="92" width="156" height="20" rx="3" fill="#ffffff" fillOpacity="0.25" stroke="#111827" strokeWidth="1.5" strokeDasharray="5 3" />}
    </svg>
  );
}

/** The chart, drawn from the data; its text version is the table. */
function BarChart() {
  const max = 2400;
  return (
    <svg viewBox="0 0 300 150" role="img" aria-label={CHART_ALT} className="block h-auto w-full text-foreground">
      {[0, 1000, 2000].map((g) => <g key={g}><line x1="36" x2="290" y1={126 - (g / max) * 110} y2={126 - (g / max) * 110} stroke="currentColor" strokeOpacity="0.12" /><text x="30" y={129 - (g / max) * 110} textAnchor="end" fontSize="9" fill="currentColor" fillOpacity="0.6">{g ? `${g / 1000}k` : "0"}</text></g>)}
      {MONTHS.map((d, i) => {
        const h = (d.v / max) * 110, x = 62 + i * 80;
        return (
          <g key={d.m}>
            <rect x={x} y={126 - h} width="44" height={h} rx="3" style={{ fill: "var(--primary)" }} />
            <text x={x + 22} y={120 - h} textAnchor="middle" fontSize="10" fill="currentColor">{d.v.toLocaleString("en")}</text>
            <text x={x + 22} y="140" textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.7">{d.m}</text>
          </g>
        );
      })}
    </svg>
  );
}

function DataTable() {
  return (
    <Table data-chart-table aria-label="Q1 sign-ups by month">
      <TableHeader><TableRow><TableHead>Month</TableHead><TableHead className="text-right">Sign-ups</TableHead><TableHead className="text-right">Change</TableHead></TableRow></TableHeader>
      <TableBody>{MONTHS.map((d, i) => <TableRow key={d.m}><TableCell>{d.m} 2026</TableCell><TableCell className="text-right tabular-nums">{d.v.toLocaleString("en")}</TableCell><TableCell className="text-right tabular-nums text-muted-foreground">{i ? `+${Math.round((d.v / MONTHS[i - 1].v - 1) * 100)}%` : "–"}</TableCell></TableRow>)}</TableBody>
    </Table>
  );
}

const Generated = ({ what }: { what: string }) => <Badge variant="outline" className="gap-1 font-normal"><span aria-hidden className="size-1.5 rounded-full bg-[var(--primary)]" />{what}</Badge>;

/** The chart part: as in Claude's artifacts, the drawing or the data behind it, one click apart. */
function ChartPart({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <figure data-part="chart" aria-labelledby={`${uid}-c`} className="flex flex-col gap-2 rounded-xl border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Generated what="Generated chart" />from {CHART_SOURCE}</span>
        <ToggleGroup type="single" value={w.view} onValueChange={(v) => v && a.onView(v as World["view"])} aria-label="Show the chart or its data">
          <ToggleGroupItem value="chart" data-view="chart" className="h-6 px-2.5 text-xs">Chart</ToggleGroupItem>
          <ToggleGroupItem value="data" data-view="data" className="h-6 px-2.5 text-xs">Data</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {w.view === "chart" ? <div className="px-1"><BarChart /></div> : <DataTable />}
      {w.view === "chart" && w.dataUnder && <DataTable />}
      <figcaption id={`${uid}-c`} className="text-xs leading-4 text-muted-foreground">Q1 sign-ups by month. {w.view === "chart" ? "The data is one click away, under Data." : "The same numbers the chart draws."}</figcaption>
    </figure>
  );
}

/** Edit: select an area, describe the change; the edit becomes version 2 and version 1 is kept. */
function EditPanel({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <FlyoutPanel open={w.editing} onOpenChange={a.onEditOpen} side="bottom" width={320} label="Edit image" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" className={toolClass} data-action="edit"><Pencil aria-hidden />Edit</Button>}>
      <div data-edit-panel className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium leading-4">1. Choose what to change</span>
          <Button type="button" size="sm" variant={w.area ? "secondary" : "outline"} aria-pressed={w.area} data-action="select-area" className="self-start" onClick={() => a.onArea(!w.area)}>
            <Scan aria-hidden />{w.area ? "Selected: the desk top" : "Select an area"}
          </Button>
          <span className="text-xs leading-4 text-muted-foreground">{w.area ? "Only the selected area will change." : "With no area selected, the whole image may change."}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-e`} className="text-xs font-medium leading-4">2. Describe the change</label>
          <Input id={`${uid}-e`} data-edit-text value={w.edit} onChange={(e) => a.onEditText(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" data-action="apply-edit" disabled={!w.edit.trim()} onClick={a.onApplyEdit}>Edit image</Button>
          <span className="text-xs leading-4 text-muted-foreground">Makes version 2. Version 1 is kept.</span>
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** The image part: sharpens as it renders, then Edit and Download; versions side by side behind a pager. */
function ImagePart({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const rendering = w.img < IMG_TICKS && !w.imgStopped;
  const pct = Math.round((w.img / IMG_TICKS) * 100);
  const v = w.shown;
  const latest = v === w.versions;
  return (
    <figure data-part="image" data-image tabIndex={-1} aria-labelledby={`${uid}-c`} aria-busy={rendering} className="flex flex-col gap-2 outline-offset-2">
      <div className="relative overflow-hidden rounded-xl border bg-muted">
        {w.imgStopped && latest ? (
          <div data-image-stopped className="flex aspect-[16/9] flex-col items-center justify-center gap-2 p-4 text-center text-xs leading-4 text-muted-foreground">
            <Square aria-hidden className="size-3 fill-current" />Stopped at {pct}%. The image wasn't finished, so it isn't kept.
            <Button type="button" size="sm" variant="outline" data-action="retry-image" onClick={a.onRetryImage}><RotateCcw aria-hidden />Create it again</Button>
          </div>
        ) : (
          <DeskImage version={v} blur={latest && rendering ? (IMG_TICKS - w.img) * 2.5 + 1 : 0} area={w.area && w.editing} />
        )}
        {latest && rendering && (
          <span data-creating className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs leading-4 shadow-xs">
            <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" />{w.versions === 2 ? "Editing image" : "Creating image"} · {pct}%
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-auto flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Generated what="Generated image" />{w.versions === 2 ? `Version ${v} of 2` : "Aero desk cover"}</span>
        {w.versions === 2 && (
          <span className="flex items-center" role="group" aria-label="Versions">
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Version 1" data-action="prev-version" disabled={v === 1} onClick={() => a.onShow(1)}><ChevronLeft aria-hidden /></Button>
            <span className="text-xs tabular-nums text-muted-foreground">{v} / 2</span>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Version 2" data-action="next-version" disabled={v === 2} onClick={() => a.onShow(2)}><ChevronRight aria-hidden /></Button>
          </span>
        )}
        {!rendering && !(w.imgStopped && latest) && (
          <>
            <EditPanel w={w} a={a} />
            <Button type="button" size="sm" variant="ghost" className={toolClass} data-action="download" onClick={a.onDownload}><Download aria-hidden />Download</Button>
          </>
        )}
      </div>
      <figcaption id={`${uid}-c`} className="text-xs leading-4 text-muted-foreground">
        {v === 2 ? `Edited from version 1: “${w.edit}”, in the selected area only. ` : ""}{IMAGE_ALT[v - 1]}
      </figcaption>
    </figure>
  );
}

/** Voice and speed for Read aloud, in a menu beside it. */
function VoiceMenu({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={240} label="Read aloud voice and speed"
      trigger={<Button type="button" size="icon-sm" variant="ghost" aria-label={`Voice and speed: ${voiceLabel(w.voice)}, ${w.speed}×`} data-action="voice" className={toolClass}><ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Voice</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.voice} onValueChange={(v) => a.onVoice(v as Voice)}>
        {VOICES.map((x) => <DropdownMenuRadioItem key={x.id} value={x.id} data-voice={x.id}><span className="flex flex-col"><span>{x.label}</span><span className="text-xs text-muted-foreground">{x.note}</span></span></DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Speed</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={String(w.speed)} onValueChange={(v) => a.onSpeed(Number(v) as Speed)}>
        {SPEEDS.map((s) => <DropdownMenuRadioItem key={s} value={String(s)} data-speed={s}>{s}×</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** Under the answer: Copy, Read aloud (Pause while it plays) and its voice menu; the player while it's on. */
function AnswerActions({ w, a }: { w: World; a: Acts }) {
  const done = w.audio.t >= AUDIO_LEN;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-0.5">
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Copy" data-action="copy" className={toolClass} onClick={a.onCopy}><Copy aria-hidden /></Button>
        <Button type="button" size="sm" variant="ghost" data-action="read" aria-pressed={w.audio.playing} className={toolClass} onClick={a.onRead}>
          {w.audio.playing ? <><Pause aria-hidden />Pause</> : <><AudioLines aria-hidden />{w.audio.on && !done ? "Resume" : "Read aloud"}</>}
        </Button>
        <VoiceMenu w={w} a={a} />
      </div>
      {w.audio.on && (
        <div data-player role="group" aria-label="Read aloud" className="flex flex-col gap-1.5 rounded-xl border bg-muted/40 p-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs tabular-nums leading-4">{fmt(w.audio.t)} / {fmt(AUDIO_LEN)}</span>
            <div aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-foreground/70" style={{ width: `${(w.audio.t / AUDIO_LEN) * 100}%` }} /></div>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Stop reading" data-action="stop-read" onClick={a.onStopRead}><Square aria-hidden className="fill-current" /></Button>
          </div>
          <span className="text-xs leading-4 text-muted-foreground">
            {done ? "Finished." : w.audio.playing ? `Reading ${SAYING(w.audio.t, w.describe)}.` : "Paused."} {voiceLabel(w.voice)}, {w.speed}×. Generated speech, read from the text above{w.describe ? ", with what the chart and image show" : ""}.
          </span>
        </div>
      )}
    </div>
  );
}

/** Chat: one answer with text, a chart, an image and Read aloud; the prompt box at the bottom. */
export function MultimodalChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(ASK);
  const [reply, setReply] = useState("");
  const rendering = w.sent && w.img < IMG_TICKS && !w.imgStopped;
  return (
    <div data-pattern="multimodal-output" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={w.sent
          ? <Composer box={box} value={reply} onChange={setReply} onSend={() => setReply("")} placeholder="Reply to Atlas" busy={rendering} onStop={a.onStopImage} stopLabel="Stop creating the image"
              note={rendering ? "Atlas is creating the image. Stop keeps the text and the chart." : undefined} />
          : <Composer box={box} value={draft} onChange={setDraft} onSend={a.onSend} />}>
        {!w.sent && <p className="text-sm leading-5 text-muted-foreground">What should I make?</p>}
        {w.sent && (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-3 outline-offset-2">
              <p className="text-sm leading-6">{TEXT[0]}</p>
              <ChartPart w={w} a={a} />
              <p className="text-sm leading-6">{TEXT[1]}</p>
              <ImagePart w={w} a={a} />
              {!rendering && <AnswerActions w={w} a={a} />}
            </section>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the answer posted in #launch, each part labelled; anyone can switch it all to text. */
export function MultimodalShared({ w, onText }: { w: World; onText: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="multimodal-output" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch · Maya Chen shared Atlas's answer</p>
          <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />14 people · you're Jordan Lee</p>
        </div>
        <Button type="button" size="sm" variant="outline" aria-pressed={w.shared.text} data-action="as-text" onClick={() => onText(!w.shared.text)}>
          {w.shared.text ? <><ImageIcon aria-hidden />Show images and sound</> : "View as text"}
        </Button>
      </div>
      <p className="border-t pt-3 text-sm leading-6">{TEXT[0]}</p>
      {w.shared.text ? (
        <div data-textview tabIndex={-1} className="flex flex-col gap-3 outline-offset-2">
          <section aria-label="Chart, as text" className="flex flex-col gap-1.5"><span className="text-xs font-medium leading-4">Chart (generated from {CHART_SOURCE})</span><DataTable /></section>
          <section aria-label="Image, as text" className="flex flex-col gap-1"><span className="text-xs font-medium leading-4">Image (generated)</span><p className="text-xs leading-4">{IMAGE_ALT[w.versions - 1]}</p></section>
          <section aria-label="Audio, as text" className="flex flex-col gap-1"><span className="text-xs font-medium leading-4">Audio (generated speech, 0:31)</span><p className="text-xs leading-4">The audio reads the answer above{w.describe ? ", then what the chart and the image show" : ""}. Nothing else is in it.</p></section>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <figure className="flex flex-col gap-1.5 rounded-xl border p-2"><BarChart /><figcaption className="flex flex-col gap-1 text-xs leading-4 text-muted-foreground"><Generated what="Generated chart" />Q1 sign-ups by month</figcaption></figure>
            <figure className="flex flex-col gap-1.5 rounded-xl border p-2"><div className="overflow-hidden rounded-lg"><DeskImage version={w.versions} blur={0} area={false} /></div><figcaption className="flex flex-col gap-1 text-xs leading-4 text-muted-foreground"><Generated what="Generated image" />Aero desk cover{w.versions === 2 ? " (version 2)" : ""}</figcaption></figure>
          </div>
          <div className="flex items-center gap-2 rounded-xl border p-2.5">
            <Button type="button" size="icon-sm" variant="outline" aria-label="Play Atlas summary" data-action="shared-play"><Play aria-hidden /></Button>
            <span className="flex flex-col"><span className="text-xs font-medium leading-4">Atlas summary · 0:31</span><span className="text-xs leading-4 text-muted-foreground">Generated speech, read from the text</span></span>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: the voice, whether charts show their data, what Read aloud says, and the labels. */
export function MultimodalSettings({ w, onVoice, onDataUnder, onDescribe }: { w: World; onVoice: (v: Voice) => void; onDataUnder: (v: boolean) => void; onDescribe: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="multimodal-output" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Read aloud voice</p>
      <RadioGroup value={w.voice} onValueChange={(v) => onVoice(v as Voice)} aria-labelledby={`${uid}-h`} className="gap-2">
        {VOICES.map((x) => (
          <label key={x.id} htmlFor={`${uid}-${x.id}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${x.id}`} value={x.id} data-setting={`voice-${x.id}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{x.label}</span><span className="text-xs leading-4 text-muted-foreground">{x.note}</span></span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-d`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show each chart's data under it</span><span className="text-xs leading-4 text-muted-foreground">{w.dataUnder ? "On: the table sits under every chart." : "Off: the data is one click away, under Data."}</span></label>
        <Switch id={`${uid}-d`} data-setting="data-under" checked={w.dataUnder} onCheckedChange={onDataUnder} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Describe charts and images in Read aloud</span><span className="text-xs leading-4 text-muted-foreground">{w.describe ? "On: after the text, it says what each chart and image shows." : "Off: it reads the text only."}</span></label>
        <Switch id={`${uid}-r`} data-setting="describe" checked={w.describe} onCheckedChange={onDescribe} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Label generated images, charts and speech</span><span className="text-xs leading-4 text-muted-foreground">In the answer, in shared copies and in downloaded files.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Every image has a description and every chart its data, whatever you choose here.</p>
    </Card>
  );
}
