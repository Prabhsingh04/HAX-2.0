"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AppWindow, Check, ChevronDown, ChevronLeft, FileText, Lock, Settings, Shrink, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ASK, DOC, INTRO, MAX, META, MIN, OFFER, PRESETS, REASON, SHARE, TITLE, clamp, sizeLabel, snap, type LongDocs, type World } from "./model";

// Contextual Resize (shadcn/ui): the layout changes to fit what the reply became, and the person stays
// in charge of it. As ChatGPT opens canvas and Claude opens an artifact beside the chat when a reply
// turns into a long document, Atlas offers "Open the proposal side by side?" with why (or opens it,
// if Maya chose that, with a one-line reason and Undo). The divider drags, takes ← → Home End and
// Enter (presets 1/3, 1/2, 2/3), and a width menu in the panel's header does the same; the panel can go
// full width or fold back into a card in the chat, as Claude's artifact card does, and opens again at
// the width Maya left it. On a narrow window it's a full-screen view with Back. This pattern is about
// the layout change and its controls; working on the document beside the chat is Shared Vision.

export type Acts = {
  onOpen: () => void;
  onKeep: () => void;
  onUndo: () => void;
  onAlways: () => void;
  onAskMe: () => void;
  onSize: (n: number, how: "drag" | "key" | "menu", done: boolean) => void;
  onFull: (v: boolean) => void;
  onCollapse: () => void;
  onBack: () => void;
  onSettings: () => void;
  onSend: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

function Header() {
  return (
    <div className="flex items-center gap-2 border-b pb-3">
      <AgentMark agent={AGENTS.atlas} />
      <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      <span className={cn(quiet, "truncate")}>· Northwind renewal</span>
    </div>
  );
}

/** The proposal as it first arrives: in the reply, the start of it, with Open side by side on it. */
function InlineDoc({ w, a }: { w: World; a: Acts }) {
  return (
    <section data-inline-doc tabIndex={-1} aria-label={TITLE} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <FileText aria-hidden className="size-4 shrink-0" />
        <span className="flex min-w-0 flex-col"><span className="truncate text-sm font-medium leading-5">{TITLE}</span><span className={cn(quiet, "truncate")}>{META}</span></span>
        <Button type="button" size="xs" variant="ghost" data-action="open-inline" className={cn(toolClass, "ml-auto shrink-0")} onClick={a.onOpen}>
          {w.narrow ? "Open" : "Open side by side"}
        </Button>
      </div>
      <div className="relative flex max-h-40 flex-col gap-1.5 overflow-hidden px-3 py-2.5 text-sm leading-6">
        {DOC.slice(0, 3).map((s) => <p key={s.h}><span className="font-medium">{s.h}.</span> {s.p}</p>)}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[var(--background)] to-transparent" />
      </div>
    </section>
  );
}

/** The offer under the reply: what would change, why, and two answers. Nothing moves until picked. */
function Offer({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-offer role="group" aria-label={w.narrow ? "Open the proposal full screen?" : OFFER.title} className="flex flex-col gap-2 rounded-xl border bg-muted/50 px-3 py-2.5">
      <p className="flex items-start gap-1.5 text-sm leading-5">
        <AppWindow aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span><span className="font-medium">{w.narrow ? "Open the proposal full screen?" : OFFER.title}</span> {w.narrow ? "It's long, and this window is narrow." : OFFER.why}</span>
      </p>
      <div className="flex flex-wrap gap-2 pl-[22px]">
        <Button type="button" size="xs" variant="outline" data-action="open" onClick={a.onOpen}>{w.narrow ? "Open full screen" : "Open side by side"}</Button>
        <Button type="button" size="xs" variant="ghost" data-action="keep" onClick={a.onKeep}>Keep in chat</Button>
      </div>
    </div>
  );
}

/** The card the proposal folds into, as Claude's artifact card does; it opens again at the last width. */
function DocCard({ w, a, showing }: { w: World; a: Acts; showing?: boolean }) {
  return (
    <div data-doc-card aria-current={showing || undefined} className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-2", showing && "bg-muted/50")}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted"><FileText aria-hidden className="size-4" /></span>
      <span className="flex min-w-0 flex-col"><span className="truncate text-sm font-medium leading-5">{TITLE}</span><span className={cn(quiet, "truncate")}>{showing ? "Open beside the chat" : META}</span></span>
      {!showing && (
        <Button type="button" size="xs" variant="outline" className="ml-auto shrink-0" data-action="reopen" onClick={a.onOpen}>
          {w.narrow ? "Open" : `Open · ${sizeLabel(w.settings.rememberSize ? w.size : 50)}`}
        </Button>
      )}
    </div>
  );
}

/** The one line that says why the layout changed, with Undo, and a way to make it the habit (or stop). */
function Reason({ w, a }: { w: World; a: Acts }) {
  if (!w.reason) return null;
  if (w.remembered) {
    return (
      <div data-remembered tabIndex={-1} className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b bg-muted/40 px-3 py-1.5 text-xs leading-4 outline-offset-2">
        <Check aria-hidden className="size-3.5 shrink-0" /><span>Long documents will open side by side from now on.</span>
        <Button type="button" size="xs" variant="ghost" className={toolClass} data-action="to-settings" onClick={a.onSettings}><Settings aria-hidden />Change</Button>
      </div>
    );
  }
  const text = w.narrow ? REASON.narrow : w.by === "atlas" ? REASON.atlas : REASON.person;
  return (
    <div data-reason className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b bg-muted/40 px-3 py-1.5 text-xs leading-4">
      <span className="min-w-0">{text}</span>
      <span className="ml-auto flex shrink-0 items-center gap-0.5">
        <Button type="button" size="xs" variant="ghost" className={toolClass} data-action="undo" onClick={a.onUndo}>Undo</Button>
        {!w.narrow && w.by === "person" && w.settings.longDocs !== "always" && (
          <Button type="button" size="xs" variant="ghost" className={toolClass} data-action="always" onClick={a.onAlways}>Always do this</Button>
        )}
        {!w.narrow && w.by === "atlas" && (
          <Button type="button" size="xs" variant="ghost" className={toolClass} data-action="ask-me" onClick={a.onAskMe}>Ask me next time</Button>
        )}
      </span>
    </div>
  );
}

/** The panel's width menu: the three presets, full width, and how else to resize. */
function WidthMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const preset = PRESETS.find((p) => sizeLabel(w.size) === p.label);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={250} label="Panel width"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="width" aria-label={`Panel width, ${sizeLabel(w.size)}`} className={toolClass}>{sizeLabel(w.size)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Width</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={preset ? String(preset.size) : ""} onValueChange={(v) => a.onSize(Number(v), "menu", true)}>
        {PRESETS.map((p) => (
          <DropdownMenuRadioItem key={p.size} value={String(p.size)} data-width={p.label} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{p.label} of the window</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{p.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-width="full" onSelect={() => a.onFull(true)}><AppWindow aria-hidden />Full width</DropdownMenuItem>
      <p className="px-2 pb-1.5 pt-1 text-xs leading-4 text-muted-foreground">Or drag the divider. On it, ← → resize and Enter steps through the sizes.</p>
    </FlyoutMenu>
  );
}

/** The divider: drag it, or focus it and use ← → (5%), Home / End (1/3, 2/3) or Enter (next size). */
function Divider({ w, a, area, panel }: { w: World; a: Acts; area: RefObject<HTMLDivElement | null>; panel: string }) {
  const drag = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const at = (x: number) => {
    const r = area.current!.getBoundingClientRect();
    return snap(((r.right - x) / r.width) * 100);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = w.size;
    const next = e.key === "ArrowLeft" ? clamp(s + 5) : e.key === "ArrowRight" ? clamp(s - 5) : e.key === "Home" ? MIN : e.key === "End" ? MAX
      : e.key === "Enter" ? (PRESETS.find((p) => p.size > s + 1)?.size ?? PRESETS[0].size) : null;
    if (next === null) return;
    e.preventDefault();
    a.onSize(next, "key", true);
  };
  return (
    <div role="separator" aria-orientation="vertical" aria-label="Resize the document panel" aria-controls={panel}
      aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={w.size} aria-valuetext={`Document ${sizeLabel(w.size)} of the window`}
      tabIndex={0} data-divider
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = w.size; setDragging(true); }}
      onPointerMove={(e) => { if (drag.current === null) return; const n = at(e.clientX); if (n !== drag.current) { drag.current = n; a.onSize(n, "drag", false); } }}
      onPointerUp={() => { if (drag.current === null) return; const n = drag.current; drag.current = null; setDragging(false); a.onSize(n, "drag", true); }}
      onPointerCancel={() => { drag.current = null; setDragging(false); }}
      onDoubleClick={() => a.onSize(50, "key", true)}
      onKeyDown={onKey}
      className="group relative flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center rounded-md outline-offset-0">
      <span aria-hidden className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border" />
      <span aria-hidden className={cn("relative h-10 w-1.5 rounded-full bg-muted-foreground/35 group-hover:bg-muted-foreground/60 group-focus-visible:bg-foreground", dragging && "bg-foreground")} />
      {dragging && <span aria-hidden className="absolute top-2 z-10 rounded-md bg-foreground px-1.5 py-0.5 text-[11px] font-medium leading-4 text-background">{sizeLabel(w.size)}</span>}
    </div>
  );
}

/** The document panel: its header with the width menu, Full width and Collapse; the reason; the text. */
function Panel({ w, a, id, full }: { w: World; a: Acts; id: string; full: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <section ref={box} id={id} aria-labelledby={`${id}-t`} data-panel className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-background">
      <div className="flex items-center gap-1.5 border-b px-3 py-1.5">
        {full && <Button type="button" size="xs" variant="ghost" data-action="show-chat" className={cn(toolClass, "-ml-1.5")} onClick={() => a.onFull(false)}><ChevronLeft aria-hidden />Chat</Button>}
        <FileText aria-hidden className="size-4 shrink-0" />
        <h3 id={`${id}-t`} data-panel-title tabIndex={-1} className="min-w-0 truncate text-sm font-medium leading-5 outline-offset-2">{TITLE}</h3>
        <span className="ml-auto flex shrink-0 items-center gap-0.5">
          {!full && <WidthMenu w={w} a={a} box={box} />}
          <Button type="button" size="icon-sm" variant="ghost" data-action="full" aria-pressed={full} aria-label={full ? "Exit full width" : "Full width"} title={full ? "Exit full width" : "Full width"}
            className="aria-pressed:bg-[var(--accent)]" onClick={() => a.onFull(!full)}><AppWindow aria-hidden /></Button>
          <Button type="button" size="icon-sm" variant="ghost" data-action="collapse" aria-label="Collapse into the chat" title="Collapse into the chat" onClick={a.onCollapse}><Shrink aria-hidden /></Button>
        </span>
      </div>
      <Reason w={w} a={a} />
      <Body />
    </section>
  );
}

function Body() {
  return (
    <div tabIndex={0} aria-label={`${TITLE}, text`} className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-4 py-3">
      <p className={quiet}>{META}</p>
      {DOC.map((s) => (
        <div key={s.h} className="flex flex-col gap-0.5">
          <h4 className="text-sm font-medium leading-5">{s.h}</h4>
          <p className="text-sm leading-6">{s.p}</p>
        </div>
      ))}
    </div>
  );
}

function Talk({ w, a }: { w: World; a: Acts }) {
  return (
    <>
      <User>{ASK}</User>
      <p className="text-sm leading-6">{INTRO}</p>
      {w.layout === "inline" && <InlineDoc w={w} a={a} />}
      {w.layout === "inline" && w.offer && <Offer w={w} a={a} />}
      {w.layout === "inline" && !w.offer && w.by === null && w.settings.longDocs === "ask" && (
        <p data-kept className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />Kept in the chat. Atlas won&apos;t ask again here.</p>
      )}
      {w.layout === "chip" && <DocCard w={w} a={a} />}
      {w.layout === "split" && <DocCard w={w} a={a} showing />}
    </>
  );
}

function Box({ a }: { a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  return <Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(); setText(""); }} placeholder="Reply to Atlas" />;
}

/** A narrow window, such as a phone: the chat, or the proposal full screen with Back. */
function Narrow({ w, a }: { w: World; a: Acts }) {
  const id = useId();
  const open = w.layout === "split" || w.layout === "full";
  return (
    <div data-narrow className="mx-auto flex h-[600px] w-full max-w-[360px] flex-col overflow-hidden rounded-[28px] border">
      {open ? (
        <section aria-labelledby={`${id}-t`} data-panel className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-1 border-b px-2 py-2">
            <Button type="button" size="sm" variant="ghost" data-action="back" className={toolClass} onClick={a.onBack}><ChevronLeft aria-hidden />Chat</Button>
            <h3 id={`${id}-t`} data-panel-title tabIndex={-1} className="min-w-0 truncate text-sm font-medium leading-5 outline-offset-2">{TITLE}</h3>
          </div>
          <Reason w={w} a={a} />
          <Body />
        </section>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
          <Header />
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto">
            <Talk w={w} a={a} />
          </div>
          <Box a={a} />
        </div>
      )}
    </div>
  );
}

/** Chat: the reply in the chat with the offer; the chat and the panel side by side; or the panel alone. */
export function ContextualResizeChat({ w, a }: { w: World; a: Acts }) {
  const area = useRef<HTMLDivElement>(null);
  const id = useId();
  if (w.narrow) return <div data-pattern="contextual-resize"><Narrow w={w} a={a} /></div>;
  const side = w.layout === "split" || w.layout === "full";
  return (
    <div data-pattern="contextual-resize" className="flex flex-col gap-4">
      <Header />
      {side ? (
        <div ref={area} data-layout={w.layout} className="flex h-[540px] min-w-0">
          {w.layout === "split" && (
            <>
              <div className="flex min-w-0 flex-col gap-3 pr-2" style={{ width: `${100 - w.size}%` }}>
                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto"><Talk w={w} a={a} /></div>
                <Box a={a} />
              </div>
              <Divider w={w} a={a} area={area} panel={`${id}-p`} />
            </>
          )}
          <div className={cn("min-w-0", w.layout === "split" && "pl-2")} style={{ width: w.layout === "split" ? `${w.size}%` : "100%" }}>
            <Panel w={w} a={a} id={`${id}-p`} full={w.layout === "full"} />
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-[600px]">
          <ChatShell minHeight={420} composer={<Box a={a} />}>
            <Talk w={w} a={a} />
          </ChatShell>
        </div>
      )}
    </div>
  );
}

/** Shared UI: #deals, where Maya shared the proposal; Jordan opens it in his own layout. */
export function ContextualResizeShared({ w, onOpen }: { w: World; onOpen: (v: "beside" | "full" | null) => void }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const o = w.shared.opened;
  const doc = (n: number) => (
    <div className="flex flex-col gap-2 px-3 py-2.5">
      {DOC.slice(0, n).map((s) => <p key={s.h} className="text-xs leading-5"><span className="font-medium">{s.h}.</span> {s.p}</p>)}
    </div>
  );
  return (
    <Card ref={box} size="sm" data-pattern="contextual-resize" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARE.channel} · Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <p className="text-sm leading-5">{SHARE.message}</p>
      <div className="flex items-center gap-2.5 rounded-xl border px-3 py-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted"><FileText aria-hidden className="size-4" /></span>
        <span className="flex min-w-0 flex-col"><span className="truncate text-sm font-medium leading-5">{TITLE}</span><span className={cn(quiet, "truncate")}>{META}</span></span>
        <span className="ml-auto shrink-0">
          <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={260} label="Open the proposal"
            trigger={<Button type="button" size="sm" variant="outline" data-action="shared-open">Open<ChevronDown aria-hidden /></Button>}>
            <DropdownMenuItem data-open="beside" className="items-start py-1.5" onSelect={() => onOpen("beside")}>
              <span className="flex flex-col gap-0.5"><span>Beside the channel</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Keeps #deals readable on the left.</span></span>
            </DropdownMenuItem>
            <DropdownMenuItem data-open="full" className="items-start py-1.5" onSelect={() => onOpen("full")}>
              <span className="flex flex-col gap-0.5"><span>Full screen</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Back returns to #deals.</span></span>
            </DropdownMenuItem>
          </FlyoutMenu>
        </span>
      </div>
      {o && (
        <div data-shared-view tabIndex={-1} aria-label={`${TITLE}, opened ${o === "beside" ? "beside the channel" : "full screen"}`} className="flex h-56 overflow-hidden rounded-xl border outline-offset-2">
          {o === "beside" && (
            <div className="flex w-[38%] shrink-0 flex-col gap-2 border-r bg-muted/30 px-3 py-2.5">
              <p className="text-xs font-medium leading-4">{SHARE.channel}</p>
              <p className={quiet}>Maya: {SHARE.message}</p>
              <p className={quiet}>Priya: Looks good. Option 2 for me.</p>
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-1 border-b px-2 py-1">
              {o === "full" && <Button type="button" size="xs" variant="ghost" className={toolClass} data-action="shared-back" onClick={() => onOpen(null)}><ChevronLeft aria-hidden />{SHARE.channel}</Button>}
              <span className="min-w-0 truncate px-1 text-xs font-medium leading-4">{TITLE}</span>
              {o === "beside" && <Button type="button" size="icon-xs" variant="ghost" className="ml-auto" aria-label="Close the proposal" data-action="shared-close" onClick={() => onOpen(null)}><X aria-hidden /></Button>}
            </div>
            <div className="min-h-0 flex-1 overflow-auto">{doc(o === "full" ? 6 : 4)}</div>
          </div>
        </div>
      )}
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Layouts are personal. Maya&apos;s side-by-side setting doesn&apos;t change how it opens for you.</p>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: what happens when a reply becomes a long document, and the remembered width. */
export function ContextualResizeSettings({ w, onSet, onReset }: { w: World; onSet: SetS; onReset: () => void }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const opts: { v: LongDocs; label: string; note: string }[] = [
    { v: "ask", label: "Ask me", note: "Atlas offers to open it side by side, and says why." },
    { v: "always", label: "Open it side by side", note: "With a one-line reason and Undo." },
    { v: "never", label: "Keep it in the chat", note: "Open it yourself from the reply." },
  ];
  return (
    <Card size="sm" data-pattern="contextual-resize" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Layout</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-l`} className="text-sm leading-5">When a reply turns into a long document</p>
        <RadioGroup value={w.settings.longDocs} onValueChange={(v) => onSet({ longDocs: v as LongDocs })} aria-labelledby={`${uid}-l`} className="gap-2">
          {opts.map((o) => (
            <label key={o.v} htmlFor={`${uid}-${o.v}`} className="flex cursor-pointer items-start gap-2.5">
              <RadioGroupItem id={`${uid}-${o.v}`} value={o.v} data-setting={`long-${o.v}`} className="mt-0.5" />
              <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{o.label}</span><span className={quiet}>{o.note}</span></span>
            </label>
          ))}
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-r`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Remember the panel width</span><span className={quiet}>{w.settings.rememberSize ? `Now ${sizeLabel(w.size)} of the window. Panels open at this width.` : "Panels always open at 1/2."}</span></span>
        <Switch id={`${uid}-r`} data-setting="remember-size" checked={w.settings.rememberSize} onCheckedChange={(v) => onSet({ rememberSize: v })} />
      </label>
      {w.settings.rememberSize && w.size !== 50 && (
        <div className="-mt-1"><Button type="button" size="xs" variant="outline" data-action="reset-width" onClick={onReset}>Reset to 1/2</Button></div>
      )}
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">On a narrow window</span><span className={quiet}>The panel opens full screen, with Back to the chat.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Atlas always says why the layout changed, with Undo.</p>
    </Card>
  );
}
