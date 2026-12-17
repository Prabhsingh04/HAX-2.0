"use client";
import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, CircleCheck, CircleDashed, Copy, Download, ImageIcon, Lock, LoaderCircle, Mail, Plus, ShieldCheck, Sparkle, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK, ASK_CHECK, ASK_EMAIL, CREDENTIALS, EMAIL, FILE, LABEL_TEXT, RESULT, SAMPLES, SHARED, SHOWN, SIZE_PX, TRAILER,
  type Open, type Scene, type World,
} from "./model";

// Watermark (shadcn/ui): what Atlas makes carries where it came from, in the file itself, as ChatGPT's
// images carry C2PA Content Credentials and an invisible watermark.
//   · The image has a small CR pin; it opens the credentials: made with Atlas, Maya's edit, the watermark.
//   · Download keeps the credentials by default, can add a visible "Made with AI" label, and says plainly
//     that removing the metadata doesn't remove the watermark.
//   · Check an image reads a file and says what it found, and never takes "nothing found" as proof a
//     person made it.
//   · Text gets a plain line: an email's optional "Drafted with Atlas".

export type Acts = {
  onOpen: (o: Open) => void;
  onKeep: (v: boolean) => void;
  onLabel: (v: boolean) => void;
  onDownload: () => void;
  onScene: (s: Scene) => void;
  onPick: (file: string) => void;
  onAgain: () => void;
  onFooter: () => void;
  onCopy: () => void;
  onSend: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

// ── The pictures: the Northwind cover (a lighthouse over a harbour at dusk, its sky recoloured by Maya)
// and, for the checker, a daylight harbour photo from somewhere else. Drawn at 320 × 180 and scaled. ──

const W = 320, H = 180, HZ = 112;

function Cover({ gid }: { gid: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${gid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b2a4e" /><stop offset="0.6" stopColor="#6d4a7a" /><stop offset="1" stopColor="#f2a65a" /></linearGradient>
        <radialGradient id={`${gid}g`}><stop offset="0" stopColor="#ffe6a8" stopOpacity="0.95" /><stop offset="1" stopColor="#ffe6a8" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={HZ + 1} fill={`url(#${gid}s)`} />
      {[[24, 18], [58, 36], [102, 14], [140, 46], [196, 22], [300, 16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 0.8 : 1.1} fill="#fff" opacity="0.85" />)}
      <circle cx={70} cy={86} r={13} fill="#ffd08a" opacity="0.92" />
      <rect y={HZ} width={W} height={H - HZ} fill="#21406a" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={70 - (18 - i * 3)} y={HZ + 3 + i * 5} width={36 - i * 6} height={1.3} rx={0.6} fill="#f6c27a" opacity={0.7 - i * 0.1} />)}
      <path d={`M 184 ${H} L 198 ${HZ} Q 210 100 238 100 L ${W} 104 L ${W} ${H} Z`} fill="#0f2236" />
      <circle cx={262} cy={36} r={15} fill={`url(#${gid}g)`} />
      <polygon points="255,102 269,102 266.5,40 257.5,40" fill="#f1ece2" />
      <polygon points="255.8,84 268.2,84 267.5,75 256.5,75" fill="#c4492d" />
      <polygon points="256.8,62 267.2,62 266.8,53 257.2,53" fill="#c4492d" />
      <rect x={257.5} y={32} width={9} height={8} fill="#fff7d6" />
      <polygon points="256.5,32 267.5,32 262,26" fill="#0f2236" />
      <path d="M 88 142 L 128 142 L 122 152 L 94 152 Z" fill="#0f2236" />
      <rect x={100} y={134} width={13} height={8} fill="#f1ece2" />
      <line x1={118} y1={142} x2={118} y2={122} stroke="#0f2236" strokeWidth="1.4" />
      <path d="M 118 123 L 125 126 L 118 129 Z" fill="#c4492d" />
    </g>
  );
}

function Photo() {
  return (
    <g>
      <rect width={W} height={HZ} fill="#9cc9ec" />
      {[[60, 34, 22], [84, 30, 16], [220, 26, 20], [244, 32, 14]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.45} fill="#fff" opacity="0.9" />)}
      <path d={`M 0 ${HZ} Q 60 70 130 ${HZ} Q 190 82 250 ${HZ} L 0 ${HZ} Z`} fill="#5f8f5a" />
      <path d={`M 150 ${HZ} Q 230 60 ${W} 96 L ${W} ${HZ} Z`} fill="#4b7a4a" />
      <rect y={HZ} width={W} height={H - HZ} fill="#3f7fae" />
      {[[30, 130], [120, 150], [210, 136], [270, 160]].map(([x, y], i) => <path key={i} d={`M ${x} ${y} q 5 -3 10 0 t 10 0`} stroke="#e8f0fb" strokeOpacity="0.7" strokeWidth="1.2" fill="none" />)}
      {[[40, 104], [52, 100], [64, 104], [190, 104], [202, 101]].map(([x, y], i) => <rect key={i} x={x} y={y} width={9} height={8} fill={i % 2 ? "#f1ece2" : "#d9826a"} />)}
    </g>
  );
}

/** An image, with an optional visible label burned into its corner. */
export function Picture({ kind = "cover", label, alt, className }: { kind?: "cover" | "photo"; label?: boolean; alt: string; className?: string }) {
  const gid = "wm" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label ? `${alt}. A "${LABEL_TEXT}" label is in its corner.` : alt} className={cn("block h-auto w-full", className)}>
      {kind === "cover" ? <Cover gid={gid} /> : <Photo />}
      {label && (
        <g data-visible-label>
          <rect x={8} y={H - 24} width={66} height={16} rx={8} fill="#000" opacity="0.6" />
          <text x={41} y={H - 13} textAnchor="middle" fontSize="8" fontFamily="system-ui, sans-serif" fontWeight="600" fill="#fff">{LABEL_TEXT}</text>
        </g>
      )}
    </svg>
  );
}

const COVER_ALT = "The Northwind cover: a lighthouse on a cliff over a calm harbour at dusk, a fishing boat in the water";

/** The credentials as rows: what made it, each edit, the watermark. */
function CredentialRows({ stripped }: { stripped?: boolean }) {
  const rows = stripped
    ? [{ label: "Made with Atlas", detail: "Found from the invisible watermark" }, { label: "Content Credentials", detail: "Removed from this copy, so the edits aren't known" }]
    : [CREDENTIALS.made, ...CREDENTIALS.edits, CREDENTIALS.mark];
  return (
    <ol className="flex flex-col gap-2">
      {rows.map((r, i) => (
        <li key={r.label} className="flex items-start gap-2">
          <span aria-hidden className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", stripped && i === 1 ? "bg-muted-foreground/40" : "bg-foreground")} />
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{r.label}</span><span className={quiet}>{r.detail}</span></span>
        </li>
      ))}
    </ol>
  );
}

/** True after the first paint: a flyout a state chip opens with the chat waits for it, so it can measure the frame it sits in. */
function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** The CR pin on the image: it opens the Content Credentials, as C2PA viewers do. */
function CredentialsPin({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLElement | null> }) {
  const ready = useMounted();
  return (
    <FlyoutPanel open={ready && w.open === "credentials"} onOpenChange={(o) => a.onOpen(o ? "credentials" : null)} box={box} side="bottom" width={300} label="Content Credentials"
      trigger={
        <button type="button" data-action="credentials" aria-label="Content Credentials"
          className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-white/90 px-1.5 text-[10px] font-semibold leading-none text-neutral-900 shadow-sm ring-1 ring-black/10 hover:bg-white">
          CR
        </button>
      }>
      <div data-credentials className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><ShieldCheck aria-hidden className="size-4" />Content Credentials</p>
          <p className={quiet}>{FILE} · attached to the file</p>
        </div>
        <CredentialRows />
        <p className={cn(quiet, "border-t pt-2.5")}>{CREDENTIALS.signed}. Anyone can check them with Atlas or another Content Credentials viewer.</p>
      </div>
    </FlyoutPanel>
  );
}

/** Download: keep the credentials (on by default), add a visible label, and what removing them does and doesn't do. */
function DownloadMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLElement | null> }) {
  const d = w.download;
  const ready = useMounted();
  return (
    <FlyoutMenu open={ready && w.open === "download"} onOpenChange={(o) => a.onOpen(o ? "download" : null)} box={box} side="top" width={320} label="Download"
      trigger={<Button type="button" size="sm" variant="outline" data-action="download">{w.downloaded ? <Check aria-hidden /> : <Download aria-hidden />}{w.downloaded ? "Downloaded" : "Download"}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Download {FILE}</DropdownMenuLabel>
      <DropdownMenuSwitchItem data-option="keep" checked={d.keep} onSelect={(e) => e.preventDefault()} onCheckedChange={a.onKeep} className="items-start py-1.5">
        <span className="flex flex-col gap-0.5"><span>Keep Content Credentials</span><span className={quiet}>{d.keep ? "Who made it, with what, and who edited it." : "Removed from this copy."}</span></span>
      </DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem data-option="label" checked={d.label} onSelect={(e) => e.preventDefault()} onCheckedChange={a.onLabel} className="items-start py-1.5">
        <span className="flex flex-col gap-0.5"><span>Add a visible &ldquo;{LABEL_TEXT}&rdquo; label</span><span className={quiet}>A small label in the image&apos;s corner.</span></span>
      </DropdownMenuSwitchItem>
      <p data-watermark-note className={cn(quiet, "flex items-start gap-1.5 px-2 py-1.5", !d.keep && "text-foreground")}>
        <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
        Removing the credentials doesn&apos;t remove the invisible watermark. Atlas can still tell it made this image.
      </p>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-action="download-confirm" onSelect={a.onDownload}><Download aria-hidden />Download PNG</DropdownMenuItem>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <div className="flex max-w-[85%] flex-col gap-1.5 self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</div>;

function Made({ w, a }: { w: World; a: Acts }) {
  const frame = useRef<HTMLDivElement>(null);
  const dl = w.downloaded;
  return (
    <>
      <User>{ASK}</User>
      <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-3 outline-offset-2">
        <p className="text-sm leading-6">{SHOWN}</p>
        <div ref={frame} className="flex max-w-[440px] flex-col gap-2">
          <div data-image className="relative overflow-hidden rounded-xl">
            <Picture alt={COVER_ALT} />
            <CredentialsPin w={w} a={a} box={frame} />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <DownloadMenu w={w} a={a} box={frame} />
            <span className={cn(quiet, "ml-auto")}>{FILE} · {SIZE_PX}</span>
          </div>
          {dl && (
            <p data-downloaded tabIndex={-1} className={cn(quiet, "flex items-start gap-1.5 outline-offset-2")}>
              <Check aria-hidden className="mt-px size-3.5 shrink-0" />
              <span>Downloaded {dl.keep ? "with its Content Credentials" : "without its Content Credentials. The invisible watermark is still in it"}{dl.label ? `, and a "${LABEL_TEXT}" label in the corner` : ""}.</span>
            </p>
          )}
        </div>
      </section>
    </>
  );
}

function Dropzone({ a }: { a: Acts }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) a.onPick(f.name); };
  return (
    <section data-answer data-dropzone tabIndex={-1} aria-label="Check an image" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}
      className={cn("flex flex-col items-start gap-3 rounded-xl border border-dashed px-4 py-4 outline-offset-2", over && "border-foreground bg-muted/50")}>
      <p className="flex items-start gap-2 text-sm leading-5"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">Check an image.</span> Drop one here, or choose a file. Atlas reads its Content Credentials and looks for its invisible watermark.</span></p>
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) a.onPick(f.name); e.target.value = ""; }} />
      <Button type="button" size="sm" variant="outline" data-action="choose" onClick={() => input.current?.click()}><ImageIcon aria-hidden />Choose image</Button>
      <div className="flex flex-col items-start gap-1.5">
        <span className={quiet}>Or try one:</span>
        {SAMPLES.map((s) => (
          <Button key={s.file} type="button" size="sm" variant="ghost" data-sample={s.found} className="h-auto py-1 font-normal" onClick={() => a.onPick(s.file)}>
            <ImageIcon aria-hidden />{s.file}<span className={quiet}>· {s.from}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}

function Checked({ w, a }: { w: World; a: Acts }) {
  const c = w.check!;
  const r = RESULT[c.found];
  const sample = SAMPLES.find((s) => s.file === c.file);
  const thumb = sample ? (sample.found === "none" ? <Picture kind="photo" alt="A harbour in daylight, with green hills and white houses" /> : <Picture alt={COVER_ALT} />) : null;
  return (
    <>
      <User>
        <span className="flex w-fit items-center gap-1 rounded-md border bg-background px-1.5 py-0.5 text-xs leading-4"><ImageIcon aria-hidden className="size-3" />{c.file}</span>
        <span>{ASK_CHECK}</span>
      </User>
      {c.reading ? (
        <p data-reading role="status" className={cn(quiet, "flex items-center gap-1.5")}><LoaderCircle aria-hidden className="size-3.5 animate-spin" />Reading its credentials and looking for the watermark…</p>
      ) : (
        <section data-answer data-result={c.found} tabIndex={-1} aria-label={r.title} className="flex flex-col gap-3 rounded-xl border px-3 py-3 outline-offset-2">
          <div className="flex items-start gap-3">
            <span className="block w-24 shrink-0 overflow-hidden rounded-md bg-muted">{thumb ?? <span className="flex aspect-video items-center justify-center"><ImageIcon aria-hidden className="size-5 text-muted-foreground" /></span>}</span>
            <p className="flex items-start gap-1.5 text-sm font-medium leading-5">
              {c.found === "none" ? <CircleDashed aria-hidden className="mt-0.5 size-4 shrink-0" /> : <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />}{r.title}
            </p>
          </div>
          <dl className="flex flex-col gap-1.5">
            {r.rows.map((x) => (
              <div key={x.label} className="flex items-baseline justify-between gap-3 border-t pt-1.5 text-sm leading-5">
                <dt className="text-muted-foreground">{x.label}</dt><dd className={cn("text-right", !x.ok && "text-muted-foreground")}>{x.value}</dd>
              </div>
            ))}
          </dl>
          <p data-result-note className="text-xs leading-4">{r.note}</p>
          <Button type="button" size="xs" variant="ghost" data-action="check-again" className="w-fit" onClick={a.onAgain}>Check another image</Button>
        </section>
      )}
    </>
  );
}

function Email({ w, a }: { w: World; a: Acts }) {
  return (
    <>
      <User>{ASK_EMAIL}</User>
      <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-3 outline-offset-2">
        <p className="text-sm leading-6">Here&apos;s a draft. The cover keeps its own credentials as an attachment.</p>
        <article data-email aria-label={`Email draft: ${EMAIL.subject}`} className="flex flex-col gap-2.5 rounded-xl border px-4 py-3">
          <div className="flex flex-col gap-0.5 border-b pb-2 text-sm leading-5">
            <p><span className="text-muted-foreground">To </span>{EMAIL.to}</p>
            <p><span className="text-muted-foreground">Subject </span>{EMAIL.subject}</p>
          </div>
          {EMAIL.body.map((l) => <p key={l} className="text-sm leading-6">{l}</p>)}
          <span className="flex w-fit items-center gap-1.5 rounded-md border px-2 py-1 text-xs leading-4">
            <ImageIcon aria-hidden className="size-3.5" />{FILE}
            <span className="rounded-full bg-muted px-1 text-[10px] font-semibold leading-4" aria-hidden>CR</span>
            <span className="text-muted-foreground">Content Credentials attached</span>
          </span>
          {w.footer && <p data-footer className="flex items-center gap-1.5 border-t pt-2 text-xs leading-4 text-muted-foreground"><Sparkle aria-hidden className="size-3.5" />{EMAIL.footer}</p>}
        </article>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" data-action="copy" onClick={a.onCopy}><Copy aria-hidden />Copy</Button>
          <Button type="button" size="sm" variant="ghost" data-action="footer" aria-pressed={w.footer} onClick={a.onFooter}>
            {w.footer ? <>Remove &ldquo;{EMAIL.footer}&rdquo;</> : <>Add &ldquo;{EMAIL.footer}&rdquo;</>}
          </Button>
          <span className={cn(quiet, "ml-auto")}>The line is optional. It&apos;s your email.</span>
        </div>
      </section>
    </>
  );
}

/** The + menu in the prompt box: make an image, check one, or draft an email. */
function PlusMenu({ a, box }: { a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const items: { s: Scene; label: string; note: string; icon: ReactNode }[] = [
    { s: "image", label: "Create image", note: "Images carry Content Credentials", icon: <ImageIcon aria-hidden /> },
    { s: "check", label: "Check an image", note: "See who made it, and how", icon: <ShieldCheck aria-hidden /> },
    { s: "email", label: "Draft an email", note: "With an optional “Drafted with Atlas” line", icon: <Mail aria-hidden /> },
  ];
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={290} label="Add" returnFocus={false}
      trigger={<Button type="button" size="icon-sm" variant="ghost" aria-label="Add" data-action="plus" className={toolClass}><Plus aria-hidden /></Button>}>
      {items.map((x) => (
        <DropdownMenuItem key={x.s} data-scene={x.s} onSelect={() => a.onScene(x.s)} className="items-start py-1.5">
          {x.icon}<span className="flex flex-col gap-0.5"><span>{x.label}</span><span className={quiet}>{x.note}</span></span>
        </DropdownMenuItem>
      ))}
    </FlyoutMenu>
  );
}

/** Chat: the conversation for the current scene, and the prompt box with its + menu. */
export function WatermarkChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  return (
    <div data-pattern="watermark" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={260}
        composer={
          <Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(text); setText(""); }}
            placeholder={w.scene === "check" ? "Ask about an image, or drop one above" : "Reply to Atlas"}
            tools={<PlusMenu a={a} box={box} />} />
        }>
        {w.scene === "image" && <Made w={w} a={a} />}
        {w.scene === "check" && (w.check ? <Checked w={w} a={a} /> : <Dropzone a={a} />)}
        {w.scene === "email" && <Email w={w} a={a} />}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #brand, where Maya posted the copy she downloaded; the channel reads its credentials and labels it. */
export function WatermarkShared({ w }: { w: World }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const copy = w.downloaded ?? { keep: w.settings.keep, label: w.settings.label };
  return (
    <Card ref={box} size="sm" data-pattern="watermark" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{SHARED.people}</p>
      </div>
      <p className="text-sm leading-5">{SHARED.text}</p>
      <span className="block max-w-[360px] overflow-hidden rounded-lg"><Picture alt={COVER_ALT} label={copy.label} /></span>
      <div className="flex flex-wrap items-center gap-2">
        <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="top" width={300} label="AI info"
          trigger={<Button type="button" size="xs" variant="outline" data-action="ai-info" className="rounded-full"><Sparkle aria-hidden />AI info</Button>}>
          <div data-ai-info className="flex flex-col gap-3">
            <p className="text-sm font-medium leading-5">Made with AI</p>
            <CredentialRows stripped={!copy.keep} />
            <p className={cn(quiet, "border-t pt-2.5")}>{SHARED.channel} adds this label from the file itself. Maya didn&apos;t add it, and can&apos;t hide it.</p>
          </div>
        </FlyoutPanel>
        <span className={quiet}>{FILE}{copy.keep ? " · Content Credentials" : " · watermark only"}</span>
      </div>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: what Atlas's work carries by default. The invisible watermark is always on. */
export function WatermarkSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex cursor-pointer items-start justify-between gap-3 border-t pt-3";
  const sw = (key: keyof World["settings"], title: string, note: string) => (
    <label htmlFor={`${uid}-${key}`} className={row}>
      <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{title}</span><span className={quiet}>{note}</span></span>
      <Switch id={`${uid}-${key}`} data-setting={key} checked={w.settings[key]} onCheckedChange={(v) => onSet({ [key]: v })} />
    </label>
  );
  return (
    <Card size="sm" data-pattern="watermark" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Labels and credentials</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Invisible watermark on images</span><span className={quiet}>Lets anyone check later that Atlas made an image, even from a screenshot.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      {sw("keep", "Keep Content Credentials when I download", "Who made it, with what, and who edited it, in the file.")}
      {sw("label", `Add a visible “${LABEL_TEXT}” label to downloads`, "A small label in the image's corner.")}
      {sw("footer", "Add “Drafted with Atlas” to emails", "One line at the end. Remove it from any draft.")}
      {sw("trailer", "Add a co-author line to commits", TRAILER)}
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Your edits are added to the credentials, so they show who changed what.</p>
    </Card>
  );
}
