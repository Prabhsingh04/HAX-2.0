"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import {
  AppWindow, ArrowDown, ArrowUp, Check, ChevronDown, FileCode, FileDiff, Hand, Lock, Palette, PencilLine, Redo2, RotateCcw,
  SlidersHorizontal, Sparkle, Users, X,
} from "@/components/hax/v6/ds/icons";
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
  ASK, ATLAS, COLOURS, OPTIONS, PAGE_NAME, REPLY, SECTIONS, TEXTS, changedLines, changes, codeLines, colourOf, editedEls,
  isSection, labelOf, type Colour, type Doc, type ElId, type SectionId, type TextId, type World,
} from "./model";

// Visual Editing (shadcn/ui): change a page Atlas built by hand, as in Claude's artifacts and design
// tools' visual edit modes (v0's Design Mode, Lovable's Visual Edits) and ChatGPT's canvas:
//   · Edit turns the page into something you can point at: click an element to select it, click it
//     again (or press Enter) to change its text in place.
//   · A small bar for the selection: Size or Spacing on a slider, the button's Colour, Move up / Move
//     down for a section (or drag its handle; Alt+Arrow keys from the keyboard).
//   · Every direct edit shows at once and never asks Atlas. "Ask Atlas" attaches only the selected
//     element to the prompt box, so Atlas changes that element and nothing else.
//   · What changed: a mark on each edited element, a list of changes, Undo / Redo, Reset to Atlas's
//     version, and the code (Preview / Code) kept in step, with changed lines highlighted.

export type Acts = {
  onEdit: (on: boolean) => void;
  onTab: (t: World["tab"]) => void;
  onSelect: (id: ElId | null) => void;
  onText: (id: TextId, v: string) => void;
  onSize: (id: TextId, px: number) => void;
  onColour: (c: Colour) => void;
  onSpace: (s: SectionId, px: number) => void;
  onMove: (s: SectionId, to: number, how: "drag" | "button" | "key") => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onAsk: (id: TextId) => void;
  onClearAsk: () => void;
  onSend: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const sel = "ring-2 ring-primary ring-offset-2 ring-offset-white";

/** The page as Atlas built it (or as edited). Read-only unless `edit` is given. */
export function PageView({ doc, edit }: {
  doc: Doc;
  edit?: {
    w: World; a: Acts; editing: TextId | null; onStartText: (id: TextId) => void; onEndText: (id: TextId, v: string | null) => void;
    drag: { over: number | null; dragging: SectionId | null; down: (e: PointerEvent, s: SectionId) => void; moveTo: (e: PointerEvent) => void; up: (e: PointerEvent) => void; wasDrag: () => boolean };
  };
}) {
  const marks = edit ? editedEls(doc) : new Set<ElId>();
  const text = (id: TextId, cls: string, style?: CSSProperties): ReactNode => {
    const st = { fontSize: doc.size[id], ...style };
    if (!edit) return <span className={cn("block", cls)} style={st}>{doc.text[id]}</span>;
    const { w, a } = edit;
    if (edit.editing === id) return <InlineText id={id} value={doc.text[id]} cls={cls} style={st} onEnd={(v) => edit.onEndText(id, v)} />;
    const on = w.sel === id;
    return (
      <button type="button" data-el={id} aria-pressed={on} aria-label={`${TEXTS[id].label}: ${doc.text[id]}${marks.has(id) ? doc.atlas.includes(id) ? " (changed by Atlas)" : " (edited)" : ""}`}
        onClick={() => (on ? edit.onStartText(id) : a.onSelect(id))}
        onDoubleClick={() => edit.onStartText(id)}
        onKeyDown={(e) => { if (e.key === "Escape" && on) { e.stopPropagation(); a.onSelect(null); } }}
        className={cn("relative block w-full rounded-[3px] text-left outline-offset-4", cls, on && sel, !on && w.settings.outlines && "hover:ring-1 hover:ring-primary/50 hover:ring-offset-2 hover:ring-offset-white")}
        style={st}>
        {doc.text[id]}
        {on && <span aria-hidden className="pointer-events-none absolute -top-[22px] right-3 rounded-sm bg-primary px-1.5 py-px text-[11px] font-normal leading-4 text-primary-foreground" style={{ fontSize: 11 }}>{TEXTS[id].label}</span>}
        {marks.has(id) && <Mark atlas={doc.atlas.includes(id)} />}
      </button>
    );
  };
  const cta = colourOf(doc.colour).hex;
  const body: Record<SectionId, ReactNode> = {
    hero: (
      <div className="flex flex-col items-start gap-2.5">
        {text("headline", "font-semibold leading-tight tracking-tight text-[#0f172a]")}
        {text("sub", "leading-relaxed text-[#475569]")}
        <span className="mt-1 inline-block">
          {edit ? text("cta", "w-auto rounded-full px-4 py-2 font-medium text-white", { background: cta }) : <span className="block rounded-full px-4 py-2 font-medium text-white" style={{ background: cta, fontSize: doc.size.cta }}>{doc.text.cta}</span>}
        </span>
      </div>
    ),
    options: (
      <div className="flex flex-col gap-2.5">
        {text("optionsTitle", "font-semibold text-[#0f172a]")}
        <div className="grid grid-cols-2 gap-2">
          {OPTIONS.map((o) => (
            <div key={o.title} className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5">
              <p className="text-[13px] font-semibold leading-5 text-[#0f172a]">{o.title}</p>
              <p className="text-xs leading-4 text-[#64748b]">{o.note}</p>
            </div>
          ))}
        </div>
      </div>
    ),
    next: <div>{text("nextText", "leading-relaxed text-[#334155]")}</div>,
  };
  return (
    <div data-page className="flex flex-col bg-[#f8fafc] px-5 py-3 font-sans">
      {doc.order.map((s, i) => (
        <div key={s} className="relative">
          {edit?.drag.over === i && <span aria-hidden data-drop className="absolute -top-px left-0 right-0 h-0.5 rounded-full bg-primary" />}
          <section data-section={s} aria-label={SECTIONS[s].label} className={cn("relative", i > 0 && "border-t border-[#e2e8f0]", edit?.drag.dragging === s && "opacity-50", edit && edit.w.sel === s && "rounded-md ring-2 ring-primary ring-offset-[6px] ring-offset-[#f8fafc]")} style={{ paddingTop: doc.space[s], paddingBottom: doc.space[s] }}>
            {edit && <SectionHandle s={s} i={i} n={doc.order.length} edit={edit} marked={marks.has(s)} />}
            {body[s]}
          </section>
          {edit?.drag.over === doc.order.length && i === doc.order.length - 1 && <span aria-hidden data-drop className="absolute -bottom-px left-0 right-0 h-0.5 rounded-full bg-primary" />}
        </div>
      ))}
    </div>
  );
}

/** A small mark on an edited element: by you (a dot) or rewritten by Atlas (a sparkle). */
function Mark({ atlas }: { atlas: boolean }) {
  return atlas
    ? <span aria-hidden data-mark="atlas" className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-white text-primary shadow-sm"><Sparkle className="size-3" /></span>
    : <span aria-hidden data-mark="you" className="absolute -right-1 -top-1 size-2 rounded-full bg-primary ring-2 ring-white" />;
}

/** A section's handle: select it, drag it to reorder, or Alt+Up / Alt+Down from the keyboard. */
function SectionHandle({ s, i, n, edit, marked }: { s: SectionId; i: number; n: number; edit: NonNullable<Parameters<typeof PageView>[0]["edit"]>; marked: boolean }) {
  const { w, a, drag } = edit;
  const on = w.sel === s;
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const to = i + (e.key === "ArrowUp" ? -1 : 1);
      if (to >= 0 && to < n) a.onMove(s, to, "key");
    } else if (e.key === "Escape" && on) { e.stopPropagation(); a.onSelect(null); }
  };
  return (
    <div className="-mt-1 mb-2 flex items-center gap-1.5">
      <button type="button" data-handle={s} aria-pressed={on} aria-label={`${SECTIONS[s].label}${marked ? " (edited)" : ""}`} aria-describedby={`move-hint`}
        onPointerDown={(e) => drag.down(e, s)} onPointerMove={drag.moveTo} onPointerUp={drag.up}
        onClick={() => { if (!drag.wasDrag()) a.onSelect(on ? null : s); }} onKeyDown={onKey}
        className={cn("flex cursor-grab touch-none items-center gap-1 rounded-sm border border-dashed border-[#cbd5e1] bg-white px-1.5 py-px text-[11px] leading-4 text-[#64748b] active:cursor-grabbing", on && "border-solid border-primary bg-primary text-primary-foreground")}>
        <Hand aria-hidden className="size-3" />{SECTIONS[s].label}
      </button>
      {marked && <span aria-hidden className="size-2 rounded-full bg-primary" />}
    </div>
  );
}

/** Text changed in place: the element becomes a field in the same type. Enter keeps it, Escape cancels. */
function InlineText({ id, value, cls, style, onEnd }: { id: TextId; value: string; cls: string; style: CSSProperties; onEnd: (v: string | null) => void }) {
  const [v, setV] = useState(value);
  const done = useRef(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  const end = (keep: boolean) => { if (done.current) return; done.current = true; onEnd(keep && v.trim() ? v.trim() : null); };
  return (
    <textarea ref={ref} data-inline={id} aria-label={`${TEXTS[id].label} text. Enter to keep, Escape to cancel.`} value={v} rows={1}
      onChange={(e) => setV(e.target.value)} onBlur={() => end(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); end(true); }
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); }
      }}
      className={cn("block w-full resize-none rounded-[3px] bg-white p-0 outline-none [field-sizing:content]", sel, cls)} style={style} />
  );
}

/** A slider in a panel, for size or spacing: the page changes as it moves. */
function SliderPanel({ label, what, value, min, max, step, base, onChange, box, action }: {
  label: string; what: string; value: number; min: number; max: number; step: number; base: number; onChange: (v: number) => void;
  box: RefObject<HTMLDivElement | null>; action: string;
}) {
  const [open, setOpen] = useState(false);
  const uid = useId();
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={260} label={`${label} ${what.toLowerCase()}`}
      trigger={<Button type="button" size="xs" variant="ghost" data-action={action} className={toolClass}><SlidersHorizontal aria-hidden />{what}<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2.5">
        <label htmlFor={`${uid}-r`} className="flex items-center justify-between text-sm leading-5"><span>{label}: {what.toLowerCase()}</span><output htmlFor={`${uid}-r`} className="tabular-nums text-muted-foreground">{value} px</output></label>
        <input id={`${uid}-r`} data-slider={action} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
          className="w-full cursor-pointer accent-[var(--primary)]" />
        <div className="flex items-center justify-between gap-2">
          <span className={quiet}>Atlas&apos;s version: {base} px</span>
          {value !== base && <Button type="button" size="xs" variant="ghost" data-action={`${action}-base`} onClick={() => onChange(base)}>Use {base} px</Button>}
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** The bar for the selection: what's selected and what can be done to it. */
function SelectionBar({ w, a, box, onStartText }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null>; onStartText: (id: TextId) => void }) {
  const [colour, setColour] = useState(false);
  const s = w.sel;
  if (!s) return <p data-bar className={cn(quiet, "border-b px-3 py-2")}>Click an element to select it. Click it again, or press Enter, to change its text.</p>;
  const i = isSection(s) ? w.doc.order.indexOf(s) : -1;
  return (
    <div data-bar role="toolbar" aria-label={`${labelOf(s)} selected`} className="flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5">
      <span className="mr-1 pl-1 text-xs font-medium leading-4">{labelOf(s)}</span>
      {!isSection(s) && (
        <>
          <Button type="button" size="xs" variant="ghost" data-action="edit-text" className={toolClass} onClick={() => onStartText(s)}><PencilLine aria-hidden />Edit text</Button>
          {s === "cta" ? (
            <FlyoutMenu open={colour} onOpenChange={setColour} box={box} side="bottom" width={248} label="Button colour"
              trigger={<Button type="button" size="xs" variant="ghost" data-action="colour" className={toolClass}><Palette aria-hidden />Colour<ChevronDown aria-hidden /></Button>}>
              <DropdownMenuLabel>Button colour</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={w.doc.colour} onValueChange={(v) => a.onColour(v as Colour)}>
                {COLOURS.map((c) => (
                  <DropdownMenuRadioItem key={c.id} value={c.id} data-colour={c.id}>
                    <span aria-hidden className="size-3.5 rounded-full" style={{ background: c.hex }} />{c.label}{c.id === ATLAS.colour && <span className="text-xs leading-4 text-muted-foreground">· Atlas&apos;s</span>}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </FlyoutMenu>
          ) : (
            <SliderPanel label={TEXTS[s].label} what="Size" value={w.doc.size[s]} min={TEXTS[s].min} max={TEXTS[s].max} step={1} base={ATLAS.size[s]} onChange={(v) => a.onSize(s, v)} box={box} action="size" />
          )}
          <Button type="button" size="xs" variant="ghost" data-action="ask" className={toolClass} aria-pressed={w.ask === s} onClick={() => a.onAsk(s)}><Sparkle aria-hidden />Ask Atlas</Button>
        </>
      )}
      {isSection(s) && (
        <>
          <SliderPanel label={SECTIONS[s].label} what="Spacing" value={w.doc.space[s]} min={8} max={40} step={4} base={ATLAS.space[s]} onChange={(v) => a.onSpace(s, v)} box={box} action="spacing" />
          <Button type="button" size="xs" variant="ghost" data-action="move-up" className={toolClass} disabled={i === 0} onClick={() => a.onMove(s, i - 1, "button")}><ArrowUp aria-hidden />Move up</Button>
          <Button type="button" size="xs" variant="ghost" data-action="move-down" className={toolClass} disabled={i === w.doc.order.length - 1} onClick={() => a.onMove(s, i + 1, "button")}><ArrowDown aria-hidden />Move down</Button>
        </>
      )}
      <Button type="button" size="icon-xs" variant="ghost" aria-label="Deselect" data-action="deselect" className="ml-auto" onClick={() => a.onSelect(null)}><X aria-hidden /></Button>
    </div>
  );
}

/** What changed from Atlas's version, with Undo, Redo and Reset. */
function ChangesBar({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const list = changes(w.doc);
  return (
    <div data-changes className="flex flex-wrap items-center gap-1 border-t px-2 py-1.5">
      {list.length ? (
        <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="top" width={320} label="Changes to Atlas's version"
          trigger={<Button type="button" size="xs" variant="ghost" data-action="changes" className={toolClass}><FileDiff aria-hidden />{list.length} {list.length === 1 ? "change" : "changes"}<ChevronDown aria-hidden /></Button>}>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium leading-5">Changes to Atlas&apos;s version</p>
            <ul className="flex flex-col gap-1.5">
              {list.map((c) => (
                <li key={c.id} data-change={c.id} className="flex items-start gap-2 text-xs leading-4">
                  {c.by === "atlas" ? <Sparkle aria-hidden className="mt-px size-3.5 shrink-0" /> : <span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-primary" />}
                  <span className="min-w-0">{c.text}</span><span className="ml-auto shrink-0 text-muted-foreground">{c.by === "atlas" ? "Atlas" : "You"}</span>
                </li>
              ))}
            </ul>
            <p className={quiet}>Your edits never asked Atlas. Changes marked Atlas came from Ask Atlas.</p>
          </div>
        </FlyoutPanel>
      ) : <span className={cn(quiet, "px-1.5")}>Atlas&apos;s version · no changes</span>}
      <span className="ml-auto flex items-center gap-0.5">
        <Button type="button" size="xs" variant="ghost" data-action="undo" className={toolClass} disabled={!w.past.length} onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
        <Button type="button" size="xs" variant="ghost" data-action="redo" className={toolClass} disabled={!w.future.length} onClick={a.onRedo}><Redo2 aria-hidden />Redo</Button>
        {list.length > 0 && <Button type="button" size="xs" variant="outline" data-action="reset" onClick={a.onReset}>Reset to Atlas&apos;s version</Button>}
      </span>
    </div>
  );
}

/** The code, kept in step with every edit: changed lines highlighted, the selection's line in bold. */
function CodeView({ w }: { w: World }) {
  const lines = codeLines(w.doc);
  const changed = changedLines(w.doc);
  return (
    <div data-code className="flex flex-col">
      <pre aria-label={`Code for ${PAGE_NAME}`} tabIndex={0} className="max-h-[360px] overflow-auto bg-muted/40 py-2 font-mono text-[11px] leading-5">
        {lines.map((l, i) => {
          const c = changed.has(l.key);
          const on = !!w.sel && l.el === w.sel;
          return (
            <div key={l.key} data-line={l.key} data-changed={c || undefined} className={cn("flex whitespace-pre pr-3", c && "bg-primary/10", on && "font-semibold")}>
              <span aria-hidden className="w-8 shrink-0 select-none pr-2 text-right text-muted-foreground">{i + 1}</span>
              <span aria-hidden className="w-3 shrink-0 select-none text-primary">{c ? "+" : ""}</span>
              <span>{l.text}{c && <span className="sr-only"> (changed)</span>}</span>
            </div>
          );
        })}
      </pre>
      <p data-code-note className={cn(quiet, "border-t px-3 py-1.5")}>{changed.size ? `${changed.size} ${changed.size === 1 ? "line differs" : "lines differ"} from Atlas's version (marked +). The code follows every edit.` : "Same as Atlas's version. The code follows every edit."}</p>
    </div>
  );
}

/** The page Atlas made, open in the chat: Preview / Code, Edit, the selection bar and the changes. */
function Artifact({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<TextId | null>(null);
  const live = editing && w.edit && w.tab === "preview" && w.sel === editing ? editing : null;
  const n = changes(w.doc).length;

  // drag a section by its handle (pointer); the line shows where it will land
  const dragRef = useRef<{ s: SectionId; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const [over, setOver] = useState<number | null>(null);
  const [dragging, setDragging] = useState<SectionId | null>(null);
  const drag = {
    over, dragging,
    down: (e: PointerEvent, s: SectionId) => {
      if (e.button !== 0) return;
      dragRef.current = { s, y: e.clientY, moved: false };
      dragged.current = false;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    },
    moveTo: (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.moved && Math.abs(e.clientY - d.y) < 5) return;
      d.moved = true;
      setDragging(d.s);
      const secs = Array.from(box.current?.querySelectorAll("[data-section]") ?? []) as HTMLElement[];
      let to = secs.length;
      for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { to = k; break; } }
      setOver(to);
    },
    up: () => {
      const d = dragRef.current;
      dragRef.current = null;
      if (d?.moved) {
        dragged.current = true;
        const from = w.doc.order.indexOf(d.s);
        if (over !== null) { const to = over > from ? over - 1 : over; if (to !== from) a.onMove(d.s, to, "drag"); }
      }
      setOver(null); setDragging(null);
    },
    wasDrag: () => { const v = dragged.current; dragged.current = false; return v; },
  };

  const focusEl = (id: ElId) => window.setTimeout(() => (box.current?.querySelector(`[data-el="${id}"]`) as HTMLElement | null)?.focus(), 0);
  const startText = (id: TextId) => { if (w.sel !== id) a.onSelect(id); setEditing(id); };
  const endText = (id: TextId, v: string | null) => { setEditing(null); if (v !== null && v !== w.doc.text[id]) a.onText(id, v); focusEl(id); };

  return (
    <section ref={box} data-artifact aria-label={PAGE_NAME} className="flex flex-col overflow-hidden rounded-xl border bg-background">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <AppWindow aria-hidden className="size-4" />
        <span className="text-sm font-medium leading-5">{PAGE_NAME}</span>
        {n > 0 && <Badge variant="secondary" data-edited-badge>Edited</Badge>}
        <span className="ml-auto flex items-center gap-1.5">
          <ToggleGroup type="single" value={w.tab} onValueChange={(v) => v && a.onTab(v as World["tab"])} aria-label="View" className="h-auto">
            <ToggleGroupItem value="preview" data-tab="preview" className="h-6 px-2 text-xs">Preview</ToggleGroupItem>
            <ToggleGroupItem value="code" data-tab="code" className="h-6 px-2 text-xs"><FileCode aria-hidden className="size-3.5" />Code</ToggleGroupItem>
          </ToggleGroup>
          <Button type="button" size="sm" variant={w.edit ? "default" : "outline"} data-action="edit" aria-pressed={w.edit} disabled={w.tab === "code"} onClick={() => a.onEdit(!w.edit)}><PencilLine aria-hidden />Edit</Button>
        </span>
      </div>
      {w.tab === "code" ? <CodeView w={w} /> : (
        <>
          {w.edit && <SelectionBar w={w} a={a} box={box} onStartText={startText} />}
          <div onKeyDown={(e) => { if (e.key === "Escape" && w.sel && !live) a.onSelect(null); }}>
            <PageView doc={w.doc} edit={w.edit ? { w, a, editing: live, onStartText: startText, onEndText: endText, drag } : undefined} />
          </div>
          {w.edit && <p id="move-hint" className="sr-only">Press Enter to select. Drag, or press Alt with the Up or Down arrow, to move the section.</p>}
        </>
      )}
      {(w.edit || n > 0 || w.past.length > 0) && <ChangesBar w={w} a={a} box={box} />}
      {w.edit && w.tab === "preview" && <p data-direct-note className={cn(quiet, "flex items-center gap-1.5 border-t px-3 py-1.5")}><Check aria-hidden className="size-3.5" />Direct edits show at once and never ask Atlas.</p>}
    </section>
  );
}

/** Chat: what Maya asked, the page Atlas built, and the prompt box with any element attached. */
export function VisualEditingChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const chip = w.ask && (
    <span data-ask-chip className="flex items-center gap-1 rounded-md border bg-muted/50 py-0.5 pl-1.5 pr-0.5 text-xs leading-4">
      <Sparkle aria-hidden className="size-3" />{TEXTS[w.ask].label}<span className="text-muted-foreground">· {w.settings.scope === "element" ? "only this element is sent" : "sent with the whole page"}</span>
      <Button type="button" size="icon-xs" variant="ghost" aria-label={`Remove ${TEXTS[w.ask].label} from the message`} data-action="clear-ask" onClick={a.onClearAsk}><X aria-hidden /></Button>
    </span>
  );
  const kept = w.asked ? w.asked.kept : 0;
  return (
    <div data-pattern="visual-editing" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={200}
        composer={<Composer box={box} value={text} onChange={setText} top={chip || undefined}
          onSend={() => { a.onSend(text.trim()); setText(""); }}
          placeholder={w.ask ? `Ask Atlas about the ${TEXTS[w.ask].label.toLowerCase()}` : "Reply to Atlas"}
          note={w.ask ? "Atlas changes only this element. Your other edits stay." : undefined} />}>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        <p className="text-sm leading-6">{REPLY}</p>
        <Artifact w={w} a={a} />
        {w.asked && (
          <>
            <div className="flex max-w-[85%] flex-col items-end gap-1 self-end">
              {w.asked.el && <span className={cn(quiet, "flex items-center gap-1")}><Sparkle aria-hidden className="size-3" />About the {TEXTS[w.asked.el].label.toLowerCase()}</span>}
              <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.asked.text}</p>
            </div>
            <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-1.5 text-sm leading-6 outline-offset-2">
              {w.asked.el ? (
                <>
                  <p>Done. I changed only the {TEXTS[w.asked.el].label.toLowerCase()}, and nothing else on the page.</p>
                  <p className={cn(quiet, "flex items-start gap-1.5")}><Check aria-hidden className="mt-px size-3.5 shrink-0" />
                    {w.settings.tellAtlas ? `Your ${kept} ${kept === 1 ? "edit is" : "edits are"} kept: I could see ${kept === 1 ? "it" : "them"} and built on ${kept === 1 ? "it" : "them"}.` : "Your other edits are untouched."} Undo brings back the old text.</p>
                </>
              ) : <p>Tell me which part to change: select it on the page and choose Ask Atlas, or change it yourself with Edit.</p>}
            </section>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #northwind-renewal, where Maya shared the page; Jordan can compare it with Atlas's version. */
export function VisualEditingShared({ w, onShow }: { w: World; onShow: (v: World["shared"]["show"]) => void }) {
  const uid = useId();
  const list = changes(w.doc);
  const mine = list.filter((c) => c.by === "you").length;
  const atlas = list.length - mine;
  return (
    <Card size="sm" data-pattern="visual-editing" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#northwind-renewal · Maya Chen shared a page</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />5 people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-sm leading-5"><AppWindow aria-hidden className="size-4" />{PAGE_NAME}</span>
        {list.length > 0 && (
          <ToggleGroup type="single" value={w.shared.show} onValueChange={(v) => v && onShow(v as World["shared"]["show"])} aria-label="Version" className="ml-auto h-auto">
            <ToggleGroupItem value="maya" data-show="maya" className="h-6 px-2 text-xs">Maya&apos;s version</ToggleGroupItem>
            <ToggleGroupItem value="atlas" data-show="atlas" className="h-6 px-2 text-xs">Atlas&apos;s version</ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>
      <div data-shared-page className="overflow-hidden rounded-lg border">
        <PageView doc={list.length && w.shared.show === "atlas" ? ATLAS : w.doc} />
      </div>
      <p data-shared-changes className="text-xs leading-4">
        {list.length
          ? `${mine ? `${mine} ${mine === 1 ? "change" : "changes"} by Maya` : ""}${mine && atlas ? ", " : ""}${atlas ? `${atlas} by Atlas when Maya asked` : ""}: ${list.map((c) => c.text.split(":")[0]).filter((x, i, arr) => arr.indexOf(x) === i).join(", ")}.`
          : "No changes since Atlas built it."}
      </p>
      <p className="flex items-center gap-1 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can edit this page. Reply in the thread to suggest a change.</p>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: hover outlines, what Ask Atlas sends, and whether Atlas is told about your edits. */
export function VisualEditingSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="visual-editing" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Visual editing</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Direct edits</span><span className={quiet}>Text, colour, size, spacing and order change at once, on the page and in the code. They never ask Atlas.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <label htmlFor={`${uid}-o`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Outline elements on hover</span><span className={quiet}>In Edit, shows what a click will select.</span></span>
        <Switch id={`${uid}-o`} data-setting="outlines" checked={w.settings.outlines} onCheckedChange={(v) => onSet({ outlines: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-s`} className="text-sm leading-5">When I ask Atlas about a selection, send</p>
        <RadioGroup value={w.settings.scope} onValueChange={(v) => onSet({ scope: v as World["settings"]["scope"] })} aria-labelledby={`${uid}-s`} className="gap-2">
          <label htmlFor={`${uid}-se`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-se`} value="element" data-setting="scope-element" /><span className="text-sm leading-5">Only that element</span></label>
          <label htmlFor={`${uid}-sp`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sp`} value="page" data-setting="scope-page" /><span className="text-sm leading-5">The whole page, with that element marked</span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-t`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Tell Atlas about my edits</span><span className={quiet}>Your edits go with your next message, so Atlas builds on them instead of undoing them.</span></span>
        <Switch id={`${uid}-t`} data-setting="tell-atlas" checked={w.settings.tellAtlas} onCheckedChange={(v) => onSet({ tellAtlas: v })} />
      </label>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Undo, Redo and Reset to Atlas&apos;s version are always on the page.</p>
    </Card>
  );
}
