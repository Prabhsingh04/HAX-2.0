"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, CircleCheck, Download, Eye, ImageIcon, LoaderCircle, Lock, SlidersHorizontal, Split, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ASK, BALANCE, COST, DRAFTS, INTRO, LIGHTS, MODES, RATIOS, SHARED, SUGGESTED_CHANGE, draftName, lightLabel, modeLabel, ratioOf,
  type Light, type Mode, type Ratio, type World,
} from "./model";

// Preview Output (shadcn/ui): a cheap, fast render of the same output before the expensive full one, as
// ChatGPT and Sora do with a quick low-res draft or a row of thumbnails, Claude with a quick preview of
// an artifact, and Codex with the diff before it's applied.
//   · The prompt box's menu says whether this message previews first (about 5 s, 1 credit) or goes
//     straight to the full image (about 40 s, 8 credits).
//   · Previews are labelled Preview and drawn low-res; the person picks one and changes it by message
//     or from the Adjust menu, each change a new round at the preview's cost.
//   · Generate full says its size, time and cost; the render sharpens over the picked preview, can be
//     stopped without charge, and the full image keeps the preview's composition, light and framing.

export type Acts = {
  onMode: (m: Mode) => void;
  onSend: (text: string) => void;
  onPick: (i: number) => void;
  onAdjust: (p: { light?: Light; ratio?: Ratio }) => void;
  onGenerate: () => void;
  onStop: () => void;
  onCompare: () => void;
  onDownload: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

// ── The image itself: one scene, drawn from the picked composition, the light and the shape. The preview
// draws it without the fine detail and blurred; the full image adds the detail on the same layout. ──

const PALETTE: Record<Light, Record<string, string>> = {
  dusk: { top: "#1d3557", bottom: "#f2a65a", sea: "#21406a", hi: "#f6c27a", land: "#0f2236", sun: "#ffd08a", tower: "#f1ece2", stripe: "#c4492d", lamp: "#ffe6a8", ink: "#0f2236" },
  golden: { top: "#e9875a", bottom: "#ffe3a3", sea: "#c8734d", hi: "#fff1c9", land: "#5b3a2b", sun: "#fff5d1", tower: "#fff8ec", stripe: "#b5402a", lamp: "#fff3c4", ink: "#5b3a2b" },
  night: { top: "#081129", bottom: "#2c4a7c", sea: "#0d1d38", hi: "#9db4dd", land: "#050b18", sun: "#e9eefb", tower: "#c9cfdc", stripe: "#8a3a2e", lamp: "#fff2b0", ink: "#c9cfdc" },
};
const LAYOUT = [
  { hz: 0.62, lx: 0.78, size: 1, sun: [0.3, 0.42] },
  { hz: 0.6, lx: 0.22, size: 1, sun: [0.76, 0.4] },
  { hz: 0.64, lx: 0.56, size: 0.42, sun: [0.26, 0.3] },
  { hz: 0.7, lx: 0.72, size: 1.3, sun: [0.28, 0.4] },
];
const STARS = [[0.08, 0.1], [0.18, 0.24], [0.34, 0.08], [0.46, 0.2], [0.6, 0.06], [0.7, 0.18], [0.88, 0.1], [0.94, 0.28], [0.52, 0.32], [0.12, 0.4]];

export function Art({ draft, light, ratio, detail, label, className }: { draft: number; light: Light; ratio: Ratio; detail: boolean; label?: string; className?: string }) {
  const gid = "po" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const { w: W, h: H } = ratioOf(ratio);
  const c = PALETTE[light];
  const L = LAYOUT[draft];
  const s = Math.min(W, H);
  const hz = H * L.hz;
  const cliffY = draft === 2 ? hz - s * 0.01 : hz - s * (draft === 3 ? 0.04 : 0.1);
  const bx = W * L.lx;
  const th = s * 0.4 * L.size, tw = th * 0.24, tt = tw * 0.66;
  const by = cliffY + 1;
  const wAt = (y: number) => tw - (tw - tt) * ((by - y) / th);
  const band = (y1: number, y2: number) => `${bx - wAt(y1) / 2},${y1} ${bx + wAt(y1) / 2},${y1} ${bx + wAt(y2) / 2},${y2} ${bx - wAt(y2) / 2},${y2}`;
  const lampY = by - th - th * 0.13;
  const dir = draft === 1 ? 1 : -1;
  const [sx, sy] = [W * L.sun[0], H * L.sun[1] * (light === "night" ? 0.7 : 1)];
  const land =
    draft === 0 ? `M ${W * 0.56} ${H} L ${W * 0.62} ${cliffY + s * 0.05} Q ${W * 0.68} ${cliffY} ${W * 0.8} ${cliffY} L ${W} ${cliffY + s * 0.02} L ${W} ${H} Z`
    : draft === 1 ? `M 0 ${cliffY + s * 0.02} L ${W * 0.3} ${cliffY} Q ${W * 0.38} ${cliffY} ${W * 0.42} ${cliffY + s * 0.06} L ${W * 0.48} ${H} L 0 ${H} Z`
    : draft === 2 ? `M ${bx - W * 0.09} ${hz + 1} Q ${bx} ${cliffY - s * 0.03} ${bx + W * 0.09} ${hz + 1} Z M 0 ${H} L 0 ${H - s * 0.16} Q ${W * 0.1} ${H - s * 0.24} ${W * 0.2} ${H - s * 0.12} Q ${W * 0.3} ${H - s * 0.18} ${W * 0.38} ${H} Z`
    : `M ${W * 0.5} ${H} L ${W * 0.56} ${cliffY + s * 0.06} Q ${W * 0.62} ${cliffY} ${W * 0.76} ${cliffY} L ${W} ${cliffY - s * 0.02} L ${W} ${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={cn("block h-auto w-full", className)} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${gid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.top} /><stop offset="1" stopColor={c.bottom} /></linearGradient>
        <linearGradient id={`${gid}b`} x1={dir > 0 ? "0" : "1"} y1="0" x2={dir > 0 ? "1" : "0"} y2="0"><stop offset="0" stopColor={c.lamp} stopOpacity="0.55" /><stop offset="1" stopColor={c.lamp} stopOpacity="0" /></linearGradient>
      </defs>
      <rect width={W} height={hz + 1} fill={`url(#${gid}s)`} />
      {detail && light === "night" && STARS.map(([x, y], i) => y * H < hz - 6 && <circle key={i} cx={x * W} cy={y * H} r={i % 3 ? 0.7 : 1.1} fill="#fff" opacity="0.85" />)}
      <circle cx={sx} cy={sy} r={s * (light === "night" ? 0.05 : 0.08)} fill={c.sun} opacity={light === "golden" ? 0.95 : 0.9} />
      <rect y={hz} width={W} height={H - hz} fill={c.sea} />
      {detail && [0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={sx - s * (0.1 - i * 0.015)} y={hz + 3 + i * s * 0.035} width={s * (0.2 - i * 0.03)} height={1.2} rx={0.6} fill={c.hi} opacity={0.7 - i * 0.1} />
      ))}
      {detail && [0.2, 0.45, 0.7, 0.9].map((f, i) => (
        <path key={i} d={`M ${W * (0.05 + i * 0.22)} ${hz + (H - hz) * f} q ${s * 0.03} -2 ${s * 0.06} 0 t ${s * 0.06} 0`} stroke={c.hi} strokeOpacity="0.35" strokeWidth="0.8" fill="none" />
      ))}
      {detail && light !== "golden" && <polygon points={`${bx},${lampY + th * 0.06} ${bx + dir * W},${lampY - s * 0.14} ${bx + dir * W},${lampY + s * 0.1}`} fill={`url(#${gid}b)`} />}
      <path d={land} fill={c.land} />
      <polygon points={band(by, by - th)} fill={c.tower} />
      {detail && <polygon points={band(by - th * 0.28, by - th * 0.42)} fill={c.stripe} />}
      {detail && <polygon points={band(by - th * 0.62, by - th * 0.76)} fill={c.stripe} />}
      {detail && <rect x={bx - tt * 0.12} y={by - th * 0.55} width={tt * 0.24} height={th * 0.06} fill={c.land} opacity="0.7" />}
      <rect x={bx - tt * 0.6} y={by - th - 1} width={tt * 1.2} height={th * 0.04 + 1} fill={c.land} />
      <rect x={bx - tt / 2} y={lampY} width={tt} height={th * 0.13} fill={c.lamp} />
      <polygon points={`${bx - tt * 0.62},${lampY} ${bx + tt * 0.62},${lampY} ${bx},${lampY - th * 0.1}`} fill={c.land} />
      {draft === 0 && (
        <g transform={`translate(${W * 0.28} ${hz + (H - hz) * 0.45})`}>
          <path d={`M ${-s * 0.06} 0 L ${s * 0.06} 0 L ${s * 0.045} ${s * 0.025} L ${-s * 0.045} ${s * 0.025} Z`} fill={c.land} />
          <path d={`M 0 -1 L 0 ${-s * 0.11} L ${s * 0.05} -1 Z`} fill={c.tower} opacity="0.9" />
        </g>
      )}
      {draft === 3 && [[0.12, 0.2, 1], [0.2, 0.14, 0.8], [0.3, 0.24, 0.9]].map(([x, y, k], i) => (
        <path key={i} d={`M ${W * x - s * 0.03 * k} ${H * y} q ${s * 0.015 * k} ${-s * 0.02 * k} ${s * 0.03 * k} 0 q ${s * 0.015 * k} ${-s * 0.02 * k} ${s * 0.03 * k} 0`} stroke={c.ink} strokeWidth={detail ? 1.2 : 2} fill="none" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/** A preview as it's shown: the same scene without its detail, low-res, and labelled Preview on the image. */
export function Thumb({ draft, light, ratio, badge = true, label }: { draft: number; light: Light; ratio: Ratio; badge?: boolean; label?: string }) {
  return (
    <span data-thumb className="relative block overflow-hidden rounded-lg bg-muted">
      <Art draft={draft} light={light} ratio={ratio} detail={false} label={label} className="scale-[1.06] [filter:blur(1.6px)_saturate(0.85)]" />
      <span aria-hidden className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,rgb(255_255_255/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:6px_6px]" />
      {badge && <span aria-hidden className="absolute left-1.5 top-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium leading-3 text-white">Preview · low-res</span>}
    </span>
  );
}

const fullWidth = (r: Ratio) => (r === "16:9" ? "max-w-full" : r === "1:1" ? "max-w-[300px]" : "max-w-[220px]");

/** The prompt box's menu: preview first, or the full image right away, each with its time and cost. */
function ModeMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Before generating"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="mode" className={toolClass}><ImageIcon aria-hidden />{modeLabel(w.mode)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Image</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.mode} onValueChange={(v) => a.onMode(v as Mode)}>
        {MODES.map((m) => (
          <DropdownMenuRadioItem key={m.id} value={m.id} data-mode={m.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{m.label}</span><span data-menu-note className={quiet}>{m.id === "preview" && w.settings.drafts === 1 ? "1 low-res draft in about 5 s · 1 credit" : m.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <p className={cn(quiet, "px-2 py-1.5")}>{BALANCE - w.credits} credits left this month</p>
    </FlyoutMenu>
  );
}

/** Adjust, on the previews: shape and light. Each change makes a new round of previews, at the preview's cost. */
function AdjustMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={290} label="Adjust the previews"
      trigger={<Button type="button" size="sm" variant="outline" data-action="adjust"><SlidersHorizontal aria-hidden />Adjust<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Shape</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.ratio} onValueChange={(v) => a.onAdjust({ ratio: v as Ratio })}>
        {RATIOS.map((r) => (
          <DropdownMenuRadioItem key={r.id} value={r.id} data-ratio={r.id} className="py-1.5">
            <span className="flex w-full items-baseline gap-2"><span>{r.label}</span><span className={cn(quiet, "ml-auto")}>{r.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Light</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.light} onValueChange={(v) => a.onAdjust({ light: v as Light })}>
        {LIGHTS.map((l) => (
          <DropdownMenuRadioItem key={l.id} value={l.id} data-light={l.id} className="py-1.5">{l.label}</DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <p className={cn(quiet, "px-2 py-1.5")}>Each change makes new previews · {COST.preview.credits} credit</p>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The previews: labelled as previews, low-res, one picked; Adjust, and Generate full with its size, time and cost. */
function Previews({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const n = w.settings.drafts;
  const r = ratioOf(w.ratio);
  const cols = n === 1 ? cn("grid-cols-1", w.ratio === "16:9" ? "max-w-[320px]" : w.ratio === "1:1" ? "max-w-[240px]" : "max-w-[180px]") : w.ratio === "16:9" ? "grid-cols-2" : "grid-cols-4";
  return (
    <div data-previews tabIndex={-1} role="group" aria-label={`Previews, round ${w.revision}`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex items-center gap-1.5 border-b px-3 py-1.5 text-xs leading-4 text-muted-foreground">
        <Eye aria-hidden className="size-3.5" />Preview · low-res {n === 1 ? "draft" : "drafts"}, not the final image
        <Badge variant="outline" className="ml-auto font-normal">Round {w.revision}</Badge>
      </div>
      <div className="flex flex-col gap-3 p-3">
        <div role="group" aria-label="Pick a preview" className={cn("grid gap-2", cols)}>
          {DRAFTS.slice(0, n).map((d) => {
            const on = w.picked === d.id;
            return (
              <button key={d.id} type="button" data-pick={d.id} aria-pressed={on} aria-label={`${draftName(d.id)}: ${d.label}`} onClick={() => a.onPick(d.id)}
                className={cn("relative rounded-[10px] p-0.5 text-left outline-offset-2 transition-shadow", on ? "ring-2 ring-foreground" : "ring-1 ring-transparent hover:ring-border")}>
                <Thumb draft={d.id} light={w.light} ratio={w.ratio} badge={false} />
                <span aria-hidden className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium leading-3 text-white">
                  {on && <Check className="size-2.5" />}{draftName(d.id)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdjustMenu w={w} a={a} box={box} />
          <span className="ml-auto flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
            <span data-full-cost className={quiet}>{r.full} · about {COST.full.seconds} s · {COST.full.credits} credits</span>
            <Button type="button" size="sm" data-action="generate" onClick={a.onGenerate}>Generate full{n > 1 ? `: ${draftName(w.picked)}` : ""}</Button>
          </span>
        </div>
      </div>
      <p className={cn(quiet, "border-t px-3 py-1.5")}>
        {w.stopped !== null ? `Stopped the full image at ${w.stopped}%. You weren't charged for it. ` : ""}
        This round took {COST.preview.seconds} s and {COST.preview.credits} credit · {lightLabel(w.light)} · {r.label}
      </p>
    </div>
  );
}

/** The full image: it sharpens over the picked preview while it renders, then keeps the preview's layout at full detail. */
function Result({ w, a }: { w: World; a: Acts }) {
  const r = ratioOf(w.ratio);
  const done = w.stage === "done";
  const left = Math.max(1, Math.round(COST.full.seconds * (1 - w.progress / 100)));
  const from = w.skipped ? "no preview" : `from ${draftName(w.picked)}, round ${w.revision}`;
  return (
    <section data-result tabIndex={-1} aria-label="Full image" aria-busy={!done} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex items-center gap-1.5 border-b px-3 py-1.5 text-xs leading-4 text-muted-foreground">
        {done ? <CircleCheck aria-hidden className="size-3.5" /> : <LoaderCircle aria-hidden className="size-3.5 animate-spin" />}
        <span className={done ? "font-medium text-foreground" : undefined}>{done ? `Full image · ${r.full}` : "Generating the full image"}</span>
        <span>· {from}</span>
        <span className="ml-auto tabular-nums">{done ? <Badge variant="secondary">Final</Badge> : `${w.progress}%`}</span>
      </div>
      <div className="flex flex-col gap-3 p-3">
        <div className={cn("relative w-full overflow-hidden rounded-lg", fullWidth(w.ratio))}>
          {w.skipped
            ? <div aria-hidden className={cn("w-full bg-muted", !done && "animate-pulse")} style={{ aspectRatio: `${r.w} / ${r.h}` }} />
            : <Thumb draft={w.picked} light={w.light} ratio={w.ratio} badge={false} />}
          <div className="absolute inset-0" style={done ? undefined : { clipPath: `inset(0 0 ${100 - w.progress}% 0)` }}>
            <Art draft={w.picked} light={w.light} ratio={w.ratio} detail label={done ? `Full image: ${DRAFTS[w.picked].label}, ${lightLabel(w.light).toLowerCase()} light` : undefined} />
          </div>
        </div>
        {!done ? (
          <div className="flex flex-col gap-1.5">
            <Progress value={w.progress} aria-label="Full image progress" />
            <p className={quiet}>About {left} s left · {COST.full.credits} credits when it finishes. Stopping costs nothing.</p>
          </div>
        ) : (
          <>
            <p data-match className="flex items-start gap-1.5 text-xs leading-4">
              <Check aria-hidden className="mt-px size-3.5 shrink-0" />
              {w.skipped ? `Generated in full without a preview · ${COST.full.seconds} s · ${COST.full.credits} credits.` : `Matches ${draftName(w.picked)}: the same composition, light and framing, at full detail · ${COST.full.seconds} s · ${COST.full.credits} credits.`}
            </p>
            {w.compare && !w.skipped && (
              <div data-compare className="grid max-w-[440px] grid-cols-2 gap-2">
                <span className="flex flex-col gap-1"><Thumb draft={w.picked} light={w.light} ratio={w.ratio} label={`${draftName(w.picked)}, the low-res preview`} /><span className={quiet}>{draftName(w.picked)} (preview)</span></span>
                <span className="flex flex-col gap-1"><span className="block overflow-hidden rounded-lg"><Art draft={w.picked} light={w.light} ratio={w.ratio} detail label="The full image" /></span><span className={quiet}>Full image</span></span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" data-action="download" onClick={a.onDownload}>{w.downloaded ? <><Check aria-hidden />Downloaded</> : <><Download aria-hidden />Download PNG</>}</Button>
              {!w.skipped && <Button type="button" size="sm" variant="ghost" data-action="compare" aria-pressed={w.compare} onClick={a.onCompare}><Split aria-hidden />Compare with preview</Button>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Chat: the ask with the preview-first menu, the previews to pick and change, and the full image. */
export function PreviewOutputChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState(ASK);
  const [reply, setReply] = useState("");
  const n = w.settings.drafts;
  const intro = w.stage === "previews"
    ? (w.revision > 1 && w.change ? `New previews with ${w.change.text ? `the ${w.change.text.toLowerCase()}` : "your change"}: the same composition${n > 1 ? "s" : ""}, at the preview's cost.` : INTRO(n))
    : w.skipped ? `Generating the full image right away, as you chose: ${ratioOf(w.ratio).full}.` : `${w.stage === "done" ? "Here's" : "Rendering"} ${draftName(w.picked)} in full: the same composition and light, at ${ratioOf(w.ratio).full}.`;
  return (
    <div ref={frame} data-pattern="preview-output" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={w.stage === "ask" ? 300 : 200}
        composer={
          w.stage === "ask" ? (
            <Composer box={box} value={ask} onChange={setAsk} onSend={() => a.onSend(ask)} tools={<ModeMenu w={w} a={a} box={box} />}
              note={w.mode === "preview" ? `Atlas shows low-res previews first (${COST.preview.credits} credit). The full image is ${COST.full.credits} credits.` : `The full image right away: about ${COST.full.seconds} s, ${COST.full.credits} credits.`} />
          ) : (
            <Composer box={box} value={reply} onChange={setReply} onSend={() => { a.onSend(reply); setReply(""); }}
              busy={w.stage === "generating"} onStop={a.onStop} stopLabel="Stop the full image"
              placeholder={w.stage === "previews" ? `Describe a change, e.g. "${SUGGESTED_CHANGE.toLowerCase()}"` : "Reply to Atlas"} />
          )
        }>
        {w.stage === "ask" ? (
          <p className="text-sm leading-5 text-muted-foreground">What should I make?</p>
        ) : (
          <>
            <User>{ASK}</User>
            {w.change?.said && w.stage === "previews" && <User>{w.change.said}</User>}
            <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-3 outline-offset-2">
              <p className="text-sm leading-6">{intro}</p>
              {w.stage === "previews" ? <Previews w={w} a={a} box={frame} /> : <Result w={w} a={a} />}
            </section>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #brand, where the preview is posted for the team to approve before the full render. */
export function PreviewOutputShared({ w, onApprove, onChange }: { w: World; onApprove: () => void; onChange: (c: string) => void }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const r = ratioOf(w.ratio);
  const done = w.stage === "done";
  return (
    <Card ref={box} size="sm" data-pattern="preview-output" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · Atlas, for Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{SHARED.people}</p>
      </div>
      <p className="text-sm leading-5">
        {done ? "The cover for the Northwind renewal deck, rendered in full from the preview you saw." : "A cover for the Northwind renewal deck. This is a preview, not the final image. OK to render it in full?"}
      </p>
      <div className={cn("w-full", fullWidth(w.ratio), w.ratio === "16:9" && "max-w-[340px]")}>
        {done
          ? <span className="block overflow-hidden rounded-lg"><Art draft={w.picked} light={w.light} ratio={w.ratio} detail label="The full image" /></span>
          : <Thumb draft={w.picked} light={w.light} ratio={w.ratio} label={`${draftName(w.picked)}, a low-res preview`} />}
      </div>
      <p className={quiet}>{done ? `Full image · ${r.full} · matches ${draftName(w.picked)}` : `${draftName(w.picked)} · ${lightLabel(w.light)} · full image: ${r.full}, about ${COST.full.seconds} s, ${COST.full.credits} credits from the team plan`}</p>
      {done ? (
        <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Posted in full. It replaced the preview in this thread.</p>
      ) : w.shared.approved ? (
        <p data-shared-done tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />You approved the full render. Maya starts it; {COST.full.credits} credits come from the team plan.</p>
      ) : w.shared.change ? (
        <p data-shared-done tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />You asked for: {w.shared.change.toLowerCase()}. Atlas makes a new preview ({COST.preview.credits} credit) first; nothing renders in full yet.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Eye aria-hidden className="size-3.5" />Nothing renders in full until someone approves.</span>
          <span className="ml-auto flex gap-1.5">
            <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={260} label="Ask for a change" returnFocus={false}
              trigger={<Button type="button" size="sm" variant="ghost" data-action="shared-change">Ask for a change<ChevronDown aria-hidden /></Button>}>
              <DropdownMenuLabel>Ask Maya for</DropdownMenuLabel>
              {SHARED.changes.map((c) => <DropdownMenuItem key={c} data-shared-change={c} onSelect={() => onChange(c)}>{c}</DropdownMenuItem>)}
            </FlyoutMenu>
            <Button type="button" size="sm" variant="outline" data-action="shared-approve" onClick={onApprove}>Approve full render</Button>
          </span>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: when Atlas previews first, how many drafts, and what's always shown. */
export function PreviewOutputSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const opts: { id: World["settings"]["when"]; label: string; note: string }[] = [
    { id: "costly", label: "When it takes over 20 s or costs over 2 credits", note: "Images, video, long documents. Quick replies go straight through." },
    { id: "always", label: "Always", note: "Every image and file starts as a preview." },
    { id: "never", label: "Never", note: "Generate in full right away. The prompt box can still preview one." },
  ];
  return (
    <Card size="sm" data-pattern="preview-output" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Preview before a full generation</p>
      <RadioGroup value={w.settings.when} onValueChange={(v) => onSet({ when: v as World["settings"]["when"] })} aria-labelledby={`${uid}-h`} className="gap-2.5">
        {opts.map((o) => (
          <label key={o.id} htmlFor={`${uid}-${o.id}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${o.id}`} value={o.id} data-setting={`when-${o.id}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{o.label}</span><span className={quiet}>{o.note}</span></span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-d`} className="text-sm leading-5">Drafts in a preview</p>
        <RadioGroup value={String(w.settings.drafts)} onValueChange={(v) => onSet({ drafts: Number(v) as 1 | 4 })} aria-labelledby={`${uid}-d`} className="flex flex-wrap gap-4">
          <label htmlFor={`${uid}-d4`} className="flex cursor-pointer items-center gap-2"><RadioGroupItem id={`${uid}-d4`} value="4" data-setting="drafts-4" /><span className="text-sm leading-5">4, to compare</span></label>
          <label htmlFor={`${uid}-d1`} className="flex cursor-pointer items-center gap-2"><RadioGroupItem id={`${uid}-d1`} value="1" data-setting="drafts-1" /><span className="text-sm leading-5">1, to check it</span></label>
        </RadioGroup>
        <p className={quiet}>Either way a preview round is {COST.preview.credits} credit.</p>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Time and cost on Generate full</span><span className={quiet}>The size, about how long, and the credits, before it starts.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Previews labelled as previews</span><span className={quiet}>Low-res and marked Preview, so a draft is never taken for the final image.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
