"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, Lock, Palette, Paperclip, Plus, RefreshCw, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, REF, REF_LEFT, REF_TOOK, STYLES, styleOf, type StyleId, type World } from "./model";

// Preset Styles (shadcn/ui): reusable visual styles for what the agent makes. ChatGPT's Images page opens on
// Templates, each a picture of its look; Claude's + menu has Design system. Here: each style shows what it
// looks like before anything is made; a reference image gives its style only, and says what it took and
// what it left; every result says which style made it; another style makes a new version and keeps the
// first; and a project can lock a style, saying who did. As in ChatGPT, the style is a button in the
// prompt box that opens a panel of pictures; a reference image is an attachment in the box; Restyle is a
// menu on the result.

export type Acts = { onPick: (s: StyleId) => void; onRef: (v: boolean) => void; onMake: () => void; onAgain: (s: StyleId) => void; onPanel: (v: boolean) => void };

const LOOK: Record<StyleId, { bg: string; a: string; b: string; ink: string; font: string; edge?: string }> = {
  brand: { bg: "#eef2ff", a: "#1d4ed8", b: "#f97316", ink: "#1e3a8a", font: "font-semibold" },
  flat: { bg: "#fde68a", a: "#059669", b: "#dc2626", ink: "#1c1917", font: "font-bold" },
  photo: { bg: "linear-gradient(135deg,#64748b,#e2e8f0 55%,#94a3b8)", a: "rgba(255,255,255,.55)", b: "rgba(15,23,42,.25)", ink: "#0f172a", font: "font-medium" },
  sketch: { bg: "#fafaf9", a: "transparent", b: "transparent", ink: "#44403c", font: "font-serif italic", edge: "2px dashed #78716c" },
  ref: { bg: "radial-gradient(#0000000d 1px,transparent 1px) 0 0/6px 6px,#f5f0e1", a: "#65a30d99", b: "#3f622033", ink: "#365314", font: "font-medium" },
};

/** A picture of the style: what an image made in it looks like. */
export function Art({ style, size = "sm", title = "Starter is here" }: { style: StyleId; size?: "sm" | "lg"; title?: string }) {
  const l = LOOK[style];
  const big = size === "lg";
  return (
    <div role="img" aria-label={`${styleOf(style).name}: ${styleOf(style).what}`} className={`relative overflow-hidden rounded-lg ${big ? "h-40" : "h-16"}`} style={{ background: l.bg }}>
      <span aria-hidden className="absolute rounded-full" style={{ background: l.a, border: l.edge, width: big ? 120 : 44, height: big ? 120 : 44, right: big ? 24 : 8, top: big ? 12 : 6 }} />
      <span aria-hidden className={`absolute ${style === "flat" ? "rotate-12" : "rounded-xl"}`} style={{ background: l.b, border: l.edge, width: big ? 90 : 30, height: big ? 60 : 20, right: big ? 120 : 40, bottom: big ? 14 : 6 }} />
      <span aria-hidden className={`absolute left-3 ${big ? "bottom-4 text-2xl" : "bottom-2 text-[11px]"} ${l.font}`} style={{ color: l.ink }}>{title}</span>
    </div>
  );
}

/** The style button in the box, and its panel: each style as a picture of its look, plus a reference image. */
function StylePanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const all = w.refAdded ? [...STYLES, REF] : STYLES;
  const cur = styleOf(w.style);
  return (
    <FlyoutPanel open={w.panel} onOpenChange={a.onPanel} box={box} width={380} label="Style"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="style" aria-label={`Style: ${cur.name}. Change`} className={toolClass}><Palette aria-hidden />{cur.name}<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2.5">
        <p id={`${uid}-h`} className="text-xs font-medium leading-4 text-muted-foreground">Style for the next image</p>
        <div role="radiogroup" aria-labelledby={`${uid}-h`} className="grid grid-cols-2 gap-2">
          {all.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={w.style === s.id} data-style={s.id} onClick={() => a.onPick(s.id)}
              className={`flex flex-col gap-1.5 rounded-xl border p-1.5 text-left outline-offset-2 ${w.style === s.id ? "border-foreground ring-1 ring-foreground" : "hover:bg-muted/60"}`}>
              <Art style={s.id} />
              <span className="flex items-center gap-1 px-1 text-sm leading-5">{w.style === s.id && <Check aria-hidden className="size-3.5" />}{s.name}</span>
              <span className="px-1 pb-0.5 text-xs leading-4 text-muted-foreground">{s.what}</span>
            </button>
          ))}
        </div>
        {!w.refAdded && (
          <Button type="button" size="sm" variant="ghost" className="self-start" data-action="ref" onClick={() => a.onRef(true)}><Paperclip aria-hidden />Use a reference image</Button>
        )}
      </div>
    </FlyoutPanel>
  );
}

/** The reference image, as an attachment in the box, saying it gives its style only. */
function RefChip({ a }: { a: Acts }) {
  return (
    <span data-ref tabIndex={-1} className="flex items-center gap-2 rounded-lg border bg-muted/40 py-1 pl-1 pr-1.5 outline-offset-2">
      <span className="w-14 shrink-0"><Art style="ref" title="" /></span>
      <span className="flex flex-col"><span className="text-xs font-medium leading-4">cafe-poster.jpg</span><span className="text-xs leading-4 text-muted-foreground">For its style only</span></span>
      <Button type="button" size="icon" variant="ghost" className="size-6" aria-label="Remove reference image" data-action="ref-remove" onClick={() => a.onRef(false)}><X aria-hidden /></Button>
    </span>
  );
}

/** Chat: each version says its style, Restyle makes another and keeps the rest; the box holds the style. */
export function StylesChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [plus, setPlus] = useState(false);
  const [again, setAgain] = useState(false);
  return (
    <div data-pattern="preset-styles" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={460}
        composer={
          <Composer box={box} value={w.asked ? "" : text} onChange={setText} onSend={a.onMake} sendAction="make" sendLabel={`Make it, in ${styleOf(w.style).name}`}
            canSend={!w.asked && !!text.trim()} placeholder={w.asked ? "Describe changes, or ask for another image" : "Describe an image"}
            top={!w.asked && w.refAdded ? <RefChip a={a} /> : undefined}
            tools={!w.asked && (
              <>
                <FlyoutMenu open={plus} onOpenChange={setPlus} box={box} width={280} label="Add"
                  trigger={<Button type="button" size="icon-sm" variant="ghost" data-action="plus" aria-label="Add" className={toolClass}><Plus aria-hidden /></Button>}>
                  <DropdownMenuItem data-action="ref-plus" disabled={w.refAdded} className="items-start py-1.5" onSelect={() => a.onRef(true)}>
                    <Paperclip aria-hidden className="mt-0.5" />
                    <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Add a reference image</span><span className="text-xs leading-4 text-muted-foreground">Atlas takes its style, not what's in it</span></span>
                  </DropdownMenuItem>
                </FlyoutMenu>
                <StylePanel w={w} a={a} box={box} />
              </>
            )}
            note={!w.asked && w.refAdded
              ? `Takes ${REF_TOOK.join(", ")}. Leaves out ${REF_LEFT.join(" and ")}. ${w.keepRefs ? "Saved as a preset, as set in Settings." : "For this request only."}`
              : undefined} />
        }>
        {w.asked && <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>}
        {w.versions.map((s, i) => {
          const last = i === w.versions.length - 1;
          const st = styleOf(s);
          return (
            <article key={i} data-version={s} tabIndex={-1} aria-label={`Version ${i + 1}, ${st.name}`} className="flex flex-col gap-2 outline-offset-2">
              <Art style={s} size="lg" />
              <span data-version-style className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">{st.name}</Badge>Version {i + 1} · {st.note}</span>
              {last && w.versions.length > 1 && <p className="text-xs leading-4 text-muted-foreground">The earlier {w.versions.length === 2 ? "version is" : "versions are"} kept above.</p>}
              {last && (
                <div className="flex">
                  <FlyoutMenu open={again} onOpenChange={setAgain} side="bottom" width={280} label="Make another in" returnFocus={false}
                    trigger={<Button type="button" size="sm" variant="ghost" data-action="restyle" className={toolClass}><RefreshCw aria-hidden />Restyle<ChevronDown aria-hidden /></Button>}>
                    <DropdownMenuLabel>Make another in</DropdownMenuLabel>
                    {[...STYLES, ...(w.refAdded ? [REF] : [])].filter((x) => x.id !== s).map((x) => (
                      <DropdownMenuItem key={x.id} data-again={x.id} className="gap-2.5 py-1.5" onSelect={() => a.onAgain(x.id)}>
                        <span className="w-16 shrink-0"><Art style={x.id} title="" /></span>
                        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{x.name}</span><span className="text-xs leading-4 text-muted-foreground">{x.what}</span></span>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <p className="px-2 py-1 text-xs leading-4 text-muted-foreground">Makes a new version. This one is kept.</p>
                  </FlyoutMenu>
                </div>
              )}
            </article>
          );
        })}
        {!w.asked && <p className="text-sm leading-5 text-muted-foreground">What should I make?</p>}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the Starter launch board, locked to Brand by Priya; anything added comes in Brand. */
export function StylesShared({ w, mine, onAdd, onBrand }: { w: World; mine: StyleId; onAdd: () => void; onBrand: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="preset-styles" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-t`} className="text-sm font-medium leading-5">Starter launch · images</p>
          <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />5 people</p>
        </div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Brand, locked by Priya Shah</span>
      </div>
      <ul className="grid grid-cols-2 gap-2 border-t pt-3">
        <li className="flex flex-col gap-1"><Art style="brand" title="Pricing" /><span className="text-xs leading-4 text-muted-foreground">Jordan Lee · Brand</span></li>
        <li className="flex flex-col gap-1"><Art style="brand" title="Starter vs Pro" /><span className="text-xs leading-4 text-muted-foreground">Priya Shah · Brand</span></li>
        {w.shared === "added" && (
          <li data-added tabIndex={-1} className="flex flex-col gap-1 outline-offset-2"><Art style="brand" /><span className="text-xs leading-4 text-muted-foreground">Maya Chen · Brand{mine !== "brand" && `, made from her ${styleOf(mine).name} version`}</span></li>
        )}
      </ul>
      {w.shared !== "added" && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <div className="flex items-center gap-2.5">
            <div className="w-28 shrink-0"><Art style={mine} /></div>
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Maya's banner</span><span className="text-xs leading-4 text-muted-foreground">{styleOf(mine).name}</span></span>
          </div>
          {w.shared === "offer" ? (
            <div data-offer tabIndex={-1} className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5 outline-offset-2">
              <p className="text-xs leading-4">This board is locked to Brand by Priya Shah, so a {styleOf(mine).name} image can't go here.</p>
              <p className="text-xs leading-4 text-muted-foreground">Atlas can make a Brand version to add. Your {styleOf(mine).name} one stays in your chat.</p>
              <div className="flex flex-wrap gap-1.5"><Button type="button" size="sm" data-action="brand" onClick={onBrand}>Make a Brand version and add it</Button></div>
            </div>
          ) : (
            <div className="flex justify-end"><Button type="button" size="sm" data-action="add" onClick={onAdd}>Add to board</Button></div>
          )}
        </div>
      )}
    </Card>
  );
}

/** Settings panel: the style new images start in, each with its picture, and what reference images keep. */
export function StylesSettings({ w, onFallback, onKeep }: { w: World; onFallback: (s: Exclude<StyleId, "ref">) => void; onKeep: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="preset-styles" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Start new images in</p>
      <RadioGroup value={w.fallback} onValueChange={(v) => onFallback(v as Exclude<StyleId, "ref">)} aria-labelledby={`${uid}-h`} className="grid grid-cols-2 gap-2">
        {STYLES.map((s) => (
          <label key={s.id} htmlFor={`${uid}-${s.id}`} className="flex cursor-pointer flex-col gap-1.5 rounded-xl border p-1.5">
            <Art style={s.id} />
            <span className="flex items-start gap-2 px-1 pb-0.5">
              <RadioGroupItem id={`${uid}-${s.id}`} value={s.id} data-setting={`style-${s.id}`} className="mt-0.5" />
              <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{s.name}</span><span className="text-xs leading-4 text-muted-foreground">{s.note}</span></span>
            </span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-k`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Save styles from my reference images</span><span className="text-xs leading-4 text-muted-foreground">{w.keepRefs ? "A reference image's style is saved as a preset you can reuse." : "Off: a reference image is used for that request only."}</span></label>
        <Switch id={`${uid}-k`} data-setting="keep-refs" checked={w.keepRefs} onCheckedChange={onKeep} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Take only the style from a reference</span><span className="text-xs leading-4 text-muted-foreground">Never the people, logos or text in it.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
