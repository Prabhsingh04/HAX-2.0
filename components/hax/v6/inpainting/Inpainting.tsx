"use client";
import { useId, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Download, Eye, Lock, Pencil, PencilLine, Redo2, RotateCcw, Scan,
  SlidersHorizontal, Split, Users, X,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  AREAS, ASK, FILE, H, HINT, INSTEAD, SHARED, SHOWN, SIZES, SIZE_MAX, SIZE_MIN, SIZE_PX, W, areaLabel, areasOf, chain, isEmpty, selectionLabel,
  type Area, type Dab, type Look, type Selection, type Version, type World,
} from "./model";

// Inpainting (shadcn/ui): change one part of an image and keep the rest, as ChatGPT's image editor does.
//   · Open the image, pick Select and paint over the part to change; Size sets the brush, Clear
//     selection starts again. Select an area picks the same parts by name, from the keyboard.
//   · The prompt box then says what's selected and asks what to change there.
//   · While it works, only the selected area shimmers; Stop leaves the image as it was.
//   · The edit is a new version: page between versions, compare with the one before, Undo and Redo.
//   · An edit Atlas won't make is refused in plain words, the image unchanged, with what it can do.

export type Acts = {
  onOpen: () => void;
  onClose: () => void;
  onBrush: () => void;
  onSize: (r: number) => void;
  onArea: (a: Area, on: boolean) => void;
  onPaint: (d: Dab) => void;
  onClear: () => void;
  onPrompt: (v: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onPage: (i: number) => void;
  onCompare: () => void;
  onDownload: () => void;
  onChat: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

// ── The image: one harbour scene at dusk. Each area has its looks; an edit draws the whole scene with the
// new look and shows it only inside its selection, so everything outside stays exactly as it was. ──

const C = { top: "#1d3557", bottom: "#f2a65a", sea: "#21406a", hi: "#f6c27a", land: "#0f2236", sun: "#ffd08a", tower: "#f1ece2", stripe: "#c4492d", green: "#2f7d5b", lamp: "#ffe6a8", sail: "#c4492d" };
const HZ = 111;
const BX = 262, BY = 102, TH = 62, TW = 14, TT = 9;
const wAt = (y: number) => TW - (TW - TT) * ((BY - y) / TH);
const band = (y1: number, y2: number) => `${BX - wAt(y1) / 2},${y1} ${BX + wAt(y1) / 2},${y1} ${BX + wAt(y2) / 2},${y2} ${BX - wAt(y2) / 2},${y2}`;
const LAMP = BY - TH - TH * 0.13;
const STARS = [[24, 18], [52, 40], [96, 14], [128, 52], [196, 20], [214, 50], [300, 14], [176, 64]];

function Scene({ look }: { look: Look }) {
  const gid = "ip" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g>
      <defs>
        <linearGradient id={`${gid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.top} /><stop offset="1" stopColor={C.bottom} /></linearGradient>
        <radialGradient id={`${gid}g`}><stop offset="0" stopColor={C.lamp} stopOpacity="0.95" /><stop offset="1" stopColor={C.lamp} stopOpacity="0" /></radialGradient>
      </defs>
      {/* sky, sun and sea */}
      <rect width={W} height={HZ + 1} fill={`url(#${gid}s)`} />
      {look.sky === "moon" && (
        <>
          {STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.8 : 1.2} fill="#fff" opacity="0.9" />)}
          <path d="M 160 24 A 10 10 0 1 0 160 44 A 7.5 7.5 0 1 1 160 24 Z" fill="#f8ecc8" />
        </>
      )}
      {look.sky === "gulls" && [[28, 40, 1], [44, 30, 1.1], [66, 22, 0.8], [108, 46, 0.9], [130, 28, 1], [150, 40, 1], [176, 30, 0.7], [204, 58, 0.8], [222, 36, 0.9]].map(([x, y, k], i) => (
        <path key={i} d={`M ${x - 7 * k} ${y} q ${3.5 * k} ${-5 * k} ${7 * k} 0 q ${3.5 * k} ${-5 * k} ${7 * k} 0`} stroke={C.land} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      ))}
      <circle cx={64} cy={84} r={13} fill={C.sun} opacity="0.92" />
      <rect y={HZ} width={W} height={H - HZ} fill={C.sea} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={64 - (18 - i * 3)} y={HZ + 3 + i * 5} width={36 - i * 6} height={1.3} rx={0.6} fill={C.hi} opacity={0.7 - i * 0.1} />)}
      {[0.25, 0.55, 0.85].map((f, i) => <path key={i} d={`M ${20 + i * 60} ${HZ + (H - HZ) * f} q 5 -2 10 0 t 10 0`} stroke={C.hi} strokeOpacity="0.3" strokeWidth="0.8" fill="none" />)}
      {look.sea === "waves" && [[14, 132], [44, 150], [128, 128], [150, 160], [24, 170], [170, 142], [80, 168]].map(([x, y], i) => (
        <path key={i} d={`M ${x} ${y} q 4 -3.5 8 0 t 8 0 t 8 0`} stroke="#e8f0fb" strokeOpacity="0.75" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      ))}
      {/* the cliff and the lighthouse */}
      <path d={`M 184 ${H} L 198 ${HZ} Q 210 100 238 100 L ${W} 104 L ${W} ${H} Z`} fill={C.land} />
      {look.lighthouse === "beam" && <circle cx={BX} cy={LAMP + 4} r={16} fill={`url(#${gid}g)`} />}
      <polygon points={band(BY, BY - TH)} fill={C.tower} />
      <polygon points={band(BY - TH * 0.28, BY - TH * 0.42)} fill={look.lighthouse === "green" ? C.green : C.stripe} />
      <polygon points={band(BY - TH * 0.62, BY - TH * 0.76)} fill={look.lighthouse === "green" ? C.green : C.stripe} />
      <rect x={BX - TT * 0.6} y={BY - TH - 1} width={TT * 1.2} height={TH * 0.04 + 1} fill={C.land} />
      <rect x={BX - TT / 2} y={LAMP} width={TT} height={TH * 0.13} fill={look.lighthouse === "beam" ? "#fff7d6" : C.lamp} />
      <polygon points={`${BX - TT * 0.62},${LAMP} ${BX + TT * 0.62},${LAMP} ${BX},${LAMP - 6}`} fill={C.land} />
      {/* the boat */}
      {look.boat !== "gone" && <path d="M 84 142 L 126 142 L 120 152 L 90 152 Z" fill={C.land} />}
      {(look.boat === "fishing" || look.boat === "sailor") && (
        <>
          <rect x={96} y={134} width={13} height={8} fill={C.tower} />
          <line x1={114} y1={142} x2={114} y2={122} stroke={C.land} strokeWidth="1.4" />
          <path d="M 114 123 L 121 126 L 114 129 Z" fill={C.stripe} />
        </>
      )}
      {look.boat === "sailor" && (
        <>
          <rect x={118} y={133} width={3.4} height={9} rx={1.2} fill={C.tower} />
          <circle cx={119.7} cy={131} r={2.2} fill={C.hi} />
        </>
      )}
      {look.boat === "sailboat" && (
        <>
          <line x1={104} y1={142} x2={104} y2={116} stroke={C.land} strokeWidth="1.4" />
          <path d="M 105.5 117 L 105.5 140 L 128 140 Z" fill={C.sail} />
          <path d="M 102.5 121 L 102.5 140 L 86 140 Z" fill={C.tower} />
        </>
      )}
      {look.boat === "gone" && <path d="M 92 147 q 5 -2 10 0 t 10 0 t 10 0" stroke={C.hi} strokeOpacity="0.3" strokeWidth="0.8" fill="none" />}
    </g>
  );
}

/** A selection's shapes, in white, for a mask or the on-screen highlight. */
function Shapes({ s }: { s: Selection }) {
  return (
    <>
      {s.areas.map((a) => { const b = AREAS.find((x) => x.id === a)!.box; return <rect key={a} x={b.x} y={b.y} width={b.w} height={b.h} rx={3} />; })}
      {s.dabs.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
    </>
  );
}

function MaskDef({ id, s, soft }: { id: string; s: Selection; soft: boolean }) {
  return (
    <>
      {soft && <filter id={`${id}f`} filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><feGaussianBlur stdDeviation="2.2" /></filter>}
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
        <rect width={W} height={H} fill="black" />
        <g fill="white" filter={soft ? `url(#${id}f)` : undefined}><Shapes s={s} /></g>
      </mask>
    </>
  );
}

/** The image at one version: the original, then each edit in its chain, each shown only inside its selection. */
export function Picture({ vs, at, label, selection, busy, progress = 0, paint, size = 14, className }: {
  vs: Version[]; at: number; label: string; selection?: Selection; busy?: boolean; progress?: number;
  paint?: (d: Dab) => void; size?: number; className?: string;
}) {
  const gid = "pic" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const ks = chain(vs, at);
  const svg = useRef<SVGSVGElement>(null);
  const down = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const at2 = (e: RPointerEvent<SVGSVGElement>) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const dab = (p: { x: number; y: number }) => {
    const l = last.current;
    if (l && Math.hypot(p.x - l.x, p.y - l.y) < size * 0.45) return;
    last.current = p;
    paint?.({ x: Math.round(p.x), y: Math.round(p.y), r: size });
  };
  const sel = selection && !isEmpty(selection) ? selection : null;
  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={cn("block h-auto w-full touch-none select-none", paint && "cursor-none", className)}
      onPointerDown={paint ? (e) => { e.preventDefault(); svg.current?.setPointerCapture(e.pointerId); down.current = true; last.current = null; dab(at2(e)); } : undefined}
      onPointerMove={paint ? (e) => { const p = at2(e); setHover(p); if (down.current) dab(p); } : undefined}
      onPointerUp={paint ? () => { down.current = false; } : undefined}
      onPointerLeave={paint ? () => { setHover(null); } : undefined}>
      <defs>
        {ks.slice(1).map((k) => <MaskDef key={k} id={`${gid}m${k}`} s={vs[k].selection} soft={vs[k].soft} />)}
        {sel && <MaskDef id={`${gid}sel`} s={sel} soft={false} />}
        {busy && <filter id={`${gid}blur`} filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><feGaussianBlur stdDeviation="3" /></filter>}
      </defs>
      <Scene look={vs[ks[0]].look} />
      {ks.slice(1).map((k) => <g key={k} mask={`url(#${gid}m${k})`}><Scene look={vs[k].look} /></g>)}
      {sel && busy && (
        <g mask={`url(#${gid}sel)`}>
          <g filter={`url(#${gid}blur)`}><Scene look={vs[at].look} /></g>
          <rect width={W} height={H} fill="#fff" className="animate-pulse" opacity="0.35" />
          <rect width={W} height={H * (progress / 100)} fill="#fff" opacity="0.18" />
        </g>
      )}
      {sel && !busy && (
        <g data-selection>
          <g fill="#fff" opacity="0.42"><Shapes s={sel} /></g>
          {sel.areas.map((a) => { const b = AREAS.find((x) => x.id === a)!.box; return <rect key={a} x={b.x + 0.5} y={b.y + 0.5} width={b.w - 1} height={b.h - 1} rx={3} fill="none" stroke="#fff" strokeWidth="1" strokeDasharray="3 2" />; })}
        </g>
      )}
      {paint && hover && <circle cx={hover.x} cy={hover.y} r={size} fill="none" stroke="#fff" strokeWidth="1" pointerEvents="none" />}
    </svg>
  );
}

const vLabel = (vs: Version[], i: number) => i === 0 ? "the original cover: a lighthouse on the right cliff and a fishing boat in the harbour at dusk" : `version ${i + 1}: ${vs[i].said}`;

/** Size: the brush's size, a slider in a panel, as ChatGPT's editor has. */
function BrushSize({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const uid = useId();
  const name = w.size <= 9 ? "Small" : w.size <= 18 ? "Medium" : "Large";
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={260} label="Brush size"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="size" className={toolClass} disabled={w.phase === "editing"}><SlidersHorizontal aria-hidden />Size<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2.5">
        <label htmlFor={`${uid}-r`} className="flex items-center justify-between text-sm leading-5"><span>Brush size</span><span className={quiet}>{name}</span></label>
        <input id={`${uid}-r`} type="range" data-setting="brush-size" min={SIZE_MIN} max={SIZE_MAX} step={2} value={w.size} aria-valuetext={`${name}, ${w.size * 12} pixels across`}
          onChange={(e) => a.onSize(Number(e.target.value))} className="w-full accent-[color:var(--foreground)]" />
        <div aria-hidden className="flex h-16 items-center justify-center rounded-lg bg-muted">
          <span className="rounded-full border border-foreground/40 bg-foreground/15" style={{ width: w.size * 1.6, height: w.size * 1.6 }} />
        </div>
        <p className={quiet}>Painting with a bigger brush selects more around what you touch.</p>
      </div>
    </FlyoutPanel>
  );
}

/** Select an area: the same parts the brush covers, by name, so it works from the keyboard. */
function AreaMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={280} label="Select an area"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="area-menu" className={toolClass} disabled={w.phase === "editing"}><Scan aria-hidden />Select an area<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Select by name</DropdownMenuLabel>
      {AREAS.map((x) => (
        <DropdownMenuSwitchItem key={x.id} data-area={x.id} checked={w.selection.areas.includes(x.id)} onSelect={(e) => e.preventDefault()}
          onCheckedChange={(on) => a.onArea(x.id, on)} className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>{x.label}</span><span className={quiet}>{x.note}</span></span>
        </DropdownMenuSwitchItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem data-action="area-clear" disabled={isEmpty(w.selection)} onSelect={a.onClear}><X aria-hidden />Clear selection</DropdownMenuItem>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The editor's thread: each edit asked for (with what was selected), and what Atlas did. */
function Thread({ w, a }: { w: World; a: Acts }) {
  if (!w.thread.length) return null;
  const lastAtlas = w.thread.map((l) => l.who).lastIndexOf("atlas");
  return (
    <div className="flex flex-col gap-3">
      {w.thread.map((l, i) => l.who === "you" ? (
        <div key={i} className="flex flex-col items-end gap-1">
          <span className={quiet}>Edit · {l.on}</span>
          <User>{l.text}</User>
        </div>
      ) : l.who === "note" ? (
        <p key={i} className={cn(quiet, "flex items-center gap-1.5")}><RotateCcw aria-hidden className="size-3.5" />{l.text}</p>
      ) : (
        <section key={i} {...(i === lastAtlas ? { "data-answer": "", tabIndex: -1 } : {})} aria-label="Atlas's reply" className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">
          {l.refused ? (
            <div data-refused className="flex flex-col gap-2 rounded-xl border px-3 py-2.5">
              <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /><span>{l.text}</span></p>
              {i === lastAtlas && w.phase === "refused" && (
                <div className="pl-[22px]"><Button type="button" size="xs" variant="outline" data-action="instead" onClick={() => a.onSend(INSTEAD)}>Add an unnamed sailor instead</Button></div>
              )}
            </div>
          ) : <p>{l.text}</p>}
        </section>
      ))}
    </div>
  );
}

/** The editor: the tools, the image with its selection, the versions, and the thread of edits. */
function Editor({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const busy = w.phase === "editing";
  const n = w.versions.length;
  const v = w.versions[w.at];
  const canUndo = !busy && v.base !== null;
  const canRedo = !busy && w.redo !== null;
  const hint = busy ? "Editing only the selected area. Stop leaves the image as it was."
    : w.compare && w.at > 0 ? "Before and after, side by side. Turn off Compare to select again."
    : isEmpty(w.selection) ? (w.brush ? "Paint over the part to change, or choose it from Select an area." : "Turn on Select to paint, or choose an area by name.")
    : `Selected: ${selectionLabel(w.selection)}. Describe the change in the box below.`;
  const hid = useId();
  return (
    <section data-editor aria-label={`Edit image: ${FILE}`} className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Close the editor" data-action="close" onClick={a.onClose} disabled={busy}><X aria-hidden /></Button>
        <span className="text-sm font-medium leading-5">Edit image</span>
        <span className={cn(quiet, "truncate")}>{FILE}</span>
        <span className="ml-auto flex items-center gap-0.5">
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Undo edit" data-action="undo" disabled={!canUndo} onClick={a.onUndo}><RotateCcw aria-hidden /></Button>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Redo edit" data-action="redo" disabled={!canRedo} onClick={a.onRedo}><Redo2 aria-hidden /></Button>
        </span>
      </div>
      <div role="group" aria-label="Selection tools" className="flex flex-wrap items-center gap-1">
        <Button type="button" size="sm" variant={w.brush ? "secondary" : "ghost"} aria-pressed={w.brush} data-action="brush" onClick={a.onBrush} disabled={busy}
          className={cn(!w.brush && toolClass)}><PencilLine aria-hidden />Select</Button>
        <BrushSize w={w} a={a} box={box} />
        <AreaMenu w={w} a={a} box={box} />
        <Button type="button" size="sm" variant="ghost" data-action="clear" className={toolClass} disabled={busy || isEmpty(w.selection)} onClick={a.onClear}><X aria-hidden />Clear selection</Button>
      </div>
      {w.compare && w.at > 0 ? (
        <div data-compare className="grid grid-cols-2 gap-2">
          {[v.base ?? 0, w.at].map((k, j) => (
            <span key={k} className="flex flex-col gap-1">
              <span className="block overflow-hidden rounded-lg"><Picture vs={w.versions} at={k} label={`${j ? "After" : "Before"}: ${vLabel(w.versions, k)}`} /></span>
              <span className={quiet}>{j ? "After" : "Before"} · version {k + 1}</span>
            </span>
          ))}
        </div>
      ) : (
        <div data-canvas aria-busy={busy} className="relative overflow-hidden rounded-xl">
          <Picture vs={w.versions} at={w.at} selection={w.selection} busy={busy} progress={w.progress} size={w.size}
            paint={w.brush && !busy ? a.onPaint : undefined}
            label={`${vLabel(w.versions, w.at)}${isEmpty(w.selection) ? "" : `. Selected: ${selectionLabel(w.selection)}`}`} />
          {busy && (
            <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium leading-4 text-white tabular-nums">Editing the selected area · {w.progress}%</span>
          )}
        </div>
      )}
      <p id={hid} data-hint className={quiet}>{hint}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <span role="group" aria-label="Versions" className="flex items-center gap-0.5">
          <Button type="button" size="icon-xs" variant="ghost" aria-label="Previous version" data-action="prev" disabled={busy || w.at === 0} onClick={() => a.onPage(w.at - 1)}><ChevronLeft aria-hidden /></Button>
          <span data-version className="min-w-[88px] text-center text-xs leading-4 tabular-nums">Version {w.at + 1} of {n}</span>
          <Button type="button" size="icon-xs" variant="ghost" aria-label="Next version" data-action="next" disabled={busy || w.at === n - 1} onClick={() => a.onPage(w.at + 1)}><ChevronRight aria-hidden /></Button>
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <Button type="button" size="xs" variant="ghost" data-action="compare" aria-pressed={w.compare && w.at > 0} disabled={busy || w.at === 0} onClick={a.onCompare}><Split aria-hidden />Compare</Button>
          <Button type="button" size="xs" variant="outline" data-action="download" disabled={busy} onClick={a.onDownload}>{w.downloaded ? <><Check aria-hidden />Downloaded</> : <><Download aria-hidden />Download</>}</Button>
        </span>
      </div>
      <Thread w={w} a={a} />
    </section>
  );
}

/** Chat: the cover in the conversation with Edit; Edit opens the editor in its place, with the prompt box for the edit. */
export function InpaintingChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const editing = w.phase !== "shown";
  const busy = w.phase === "editing";
  const areas = areasOf(w.selection);
  const empty = isEmpty(w.selection);
  return (
    <div ref={frame} data-pattern="inpainting" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={editing ? 200 : 300}
        composer={editing ? (
          <Composer box={box} value={w.prompt} onChange={a.onPrompt} onSend={() => a.onSend(w.prompt)}
            label="Describe the edit" canSend={!busy && !empty && !!w.prompt.trim()}
            busy={busy} onStop={a.onStop} stopLabel="Stop the edit" sendLabel="Edit the selected area" sendAction="send-edit"
            placeholder={empty ? "Select an area first, then describe the change" : `Describe the change, e.g. "${HINT[areas[0] ?? "boat"].toLowerCase()}"`}
            top={!empty ? (
              <span data-selection-chip className="flex items-center gap-1 rounded-md border bg-muted/60 py-0.5 pl-2 pr-0.5 text-xs leading-4">
                <Scan aria-hidden className="size-3" />Selected: {selectionLabel(w.selection)}
                <Button type="button" size="icon-xs" variant="ghost" aria-label="Clear selection" data-action="chip-clear" disabled={busy} onClick={a.onClear}><X aria-hidden /></Button>
              </span>
            ) : undefined}
            note={empty ? "Only the area you select changes." : "Only the selected area changes. The rest stays as it is."} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={() => { a.onChat(text); setText(""); }} placeholder="Reply to Atlas"
            note="To change one part of the image, use Edit and select it." />
        )}>
        {editing ? <Editor w={w} a={a} box={frame} /> : (
          <>
            <User>{ASK}</User>
            <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-3 outline-offset-2">
              <p className="text-sm leading-6">{w.versions.length > 1 ? `Here's the cover, edited: ${w.versions[w.at].said || "the original"}.` : SHOWN}</p>
              <div className="flex flex-col gap-2">
                <span className="block max-w-[440px] overflow-hidden rounded-xl"><Picture vs={w.versions} at={w.at} label={vLabel(w.versions, w.at)} /></span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button type="button" size="sm" variant="outline" data-action="edit" onClick={a.onOpen}><Pencil aria-hidden />Edit</Button>
                  <Button type="button" size="sm" variant="ghost" data-action="download-chat" onClick={a.onDownload}>{w.downloaded ? <><Check aria-hidden />Downloaded</> : <><Download aria-hidden />Download</>}</Button>
                  <span className={cn(quiet, "ml-auto")}>{FILE} · {SIZE_PX}{w.versions.length > 1 ? ` · version ${w.at + 1} of ${w.versions.length}` : ""}</span>
                </div>
              </div>
            </section>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #brand, where Maya posted the cover; it says which area was edited, and teammates can ask for an area to change. */
export function InpaintingShared({ w, onOriginal, onAsk }: { w: World; onOriginal: () => void; onAsk: (a: Area) => void }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const v = w.versions[w.at];
  const edited = w.at > 0;
  const areas = edited ? areasOf(v.selection).map((x) => areaLabel(x).toLowerCase()) : [];
  const both = w.settings.share === "both";
  const showOrig = edited && both && w.shared.original;
  return (
    <Card ref={box} size="sm" data-pattern="inpainting" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{SHARED.people}</p>
      </div>
      <p className="text-sm leading-5">{edited ? "The Northwind cover, with one change." : "The cover for the Northwind renewal deck."}</p>
      <span className="block max-w-[360px] overflow-hidden rounded-lg"><Picture vs={w.versions} at={showOrig ? 0 : w.at} label={showOrig ? `Original: ${vLabel(w.versions, 0)}` : vLabel(w.versions, w.at)} /></span>
      {edited && (
        <p data-edited className="flex items-start gap-1.5 text-xs leading-4">
          <PencilLine aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>Edited with Atlas: only the {areas.join(" and ") || "selected area"} changed. The rest is the original image.{both ? "" : " Maya shared only the latest version."}</span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        {edited && both && (
          <Button type="button" size="sm" variant="ghost" data-action="shared-original" aria-pressed={w.shared.original} onClick={onOriginal}><Eye aria-hidden />{w.shared.original ? "Showing the original" : "Show the original"}</Button>
        )}
        {w.shared.asked ? (
          <p data-shared-asked tabIndex={-1} className="ml-auto flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya to change the {areaLabel(w.shared.asked).toLowerCase()}. Only she can edit it.</p>
        ) : (
          <span className="ml-auto">
            <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={240} label="Ask for a change to" returnFocus={false}
              trigger={<Button type="button" size="sm" variant="outline" data-action="shared-ask">Ask for a change<ChevronDown aria-hidden /></Button>}>
              <DropdownMenuLabel>Ask Maya to change the</DropdownMenuLabel>
              {AREAS.map((x) => <DropdownMenuItem key={x.id} data-shared-area={x.id} onSelect={() => onAsk(x.id)}>{x.label}</DropdownMenuItem>)}
            </FlyoutMenu>
          </span>
        )}
      </div>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: the brush's starting size, soft edges, what's shared, and that versions are kept. */
export function InpaintingSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="inpainting" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Image editing</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-b`} className="text-sm leading-5">Brush size to start with</p>
        <RadioGroup value={w.settings.size} onValueChange={(v) => onSet({ size: v as World["settings"]["size"] })} aria-labelledby={`${uid}-b`} className="flex flex-wrap gap-4">
          {SIZES.map((s) => (
            <label key={s.id} htmlFor={`${uid}-${s.id}`} className="flex cursor-pointer items-center gap-2"><RadioGroupItem id={`${uid}-${s.id}`} value={s.id} data-setting={`size-${s.id}`} /><span className="text-sm leading-5">{s.label}</span></label>
          ))}
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-soft`} className="flex cursor-pointer items-start justify-between gap-3 border-t pt-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Soften the selection&apos;s edges</span><span className={quiet}>Blends an edit into what&apos;s around it. Off keeps a hard edge.</span></span>
        <Switch id={`${uid}-soft`} data-setting="soft" checked={w.settings.soft} onCheckedChange={(v) => onSet({ soft: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-s`} className="text-sm leading-5">When I share an edited image</p>
        <RadioGroup value={w.settings.share} onValueChange={(v) => onSet({ share: v as World["settings"]["share"] })} aria-labelledby={`${uid}-s`} className="gap-2">
          <label htmlFor={`${uid}-sb`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sb`} value="both" data-setting="share-both" /><span className="text-sm leading-5">Let people see the original too</span></label>
          <label htmlFor={`${uid}-sl`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sl`} value="latest" data-setting="share-latest" /><span className="text-sm leading-5">Share only the latest version</span></label>
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep every version</span><span className={quiet}>Undo and new edits never delete one. Page back to any of them.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Edits stay inside the selection</span><span className={quiet}>Nothing outside the area you select is redrawn.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
