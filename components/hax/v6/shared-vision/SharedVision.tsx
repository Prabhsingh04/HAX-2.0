"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import {
  AppWindow, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, FileDiff, FileText, Lock, Pencil, Quote, RotateCcw, Sparkle, Users, X,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ORDER, PART, SHARE, SHORTCUTS, TITLE, changeLabel, lineOf, replyOf, words,
  type Doc, type ParaId, type Shortcut, type Version, type World,
} from "./model";

// Shared Vision (shadcn/ui): the conversation and the working canvas on screen together, as Claude's
// artifacts, ChatGPT's canvas and Codex's diff panel do it. The chat is a readable column on the left;
// the canvas, the larger pane, is on the right.
//   · Select text in the canvas and Ask Atlas: the selection goes into the prompt box as a quote, and
//     the next message changes only that part.
//   · Every edit is a version: the canvas shows it (removed and added text, Show changes), and the reply
//     that made it carries a card that opens that version. A version picker and arrows step back; an
//     old version can be restored, which adds a version.
//   · Preview / Code, like Claude's artifacts (Code shows the Markdown, or the diff with Show changes).
//   · A shortcuts menu in the canvas's corner, like ChatGPT's, edits the whole piece.
//   · The canvas closes to the cards in the chat and opens again from any of them.

export type Acts = {
  onSelect: (id: ParaId | null) => void;
  onAttach: () => void;
  onDetach: () => void;
  onDraft: (v: string) => void;
  onSend: () => void;
  onShortcut: (s: Shortcut) => void;
  onView: (v: World["view"]) => void;
  onChanges: (v: boolean) => void;
  onVersion: (n: number, from: "picker" | "arrows" | "chat" | "back") => void;
  onRestore: () => void;
  onOpen: (v: boolean) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const User = ({ children }: { children: ReactNode }) => <div className="flex max-w-[90%] flex-col gap-1 self-end rounded-2xl bg-muted px-3.5 py-2 text-sm leading-5">{children}</div>;

/** Whether the frame has room for the two panes side by side (else the canvas sits above the chat). */
function useWide(ref: RefObject<HTMLElement | null>, min = 640) {
  const [wide, setWide] = useState(true);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= min));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref, min]);
  return wide;
}

/** The card a reply carries: the version it made; it opens that version in the canvas (Claude's artifact card). */
function VersionCard({ v, w, a, latest }: { v: Version; w: World; a: Acts; latest: boolean }) {
  const showing = w.open && w.viewing === v.n;
  return (
    <button type="button" data-version-link={v.n} aria-pressed={showing} onClick={() => a.onVersion(v.n, "chat")}
      aria-label={`${TITLE}, v${v.n}: ${changeLabel(v)}. ${showing ? "Showing in the canvas" : "Open in the canvas"}`}
      className="flex w-full items-center gap-2.5 rounded-xl border bg-background px-3 py-2 text-left hover:bg-muted/60 aria-pressed:border-foreground/40">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted"><FileText aria-hidden className="size-4" /></span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium leading-5">{TITLE}</span>
        <span className={cn(quiet, "truncate")}>v{v.n} · {changeLabel(v)}{latest ? "" : " · earlier"}</span>
      </span>
      <span className={cn(quiet, "ml-auto shrink-0")}>{showing ? "Showing" : "Open"}</span>
    </button>
  );
}

/** The chat column: each ask, Atlas's reply and the card for the version it made; the prompt box at the bottom. */
function ChatColumn({ w, a, box, wide }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null>; wide: boolean }) {
  const thread = useRef<HTMLDivElement>(null);
  const n = w.versions.length;
  useEffect(() => { if (thread.current) thread.current.scrollTop = thread.current.scrollHeight; }, [n]);
  const scoped = w.selection?.attached ? w.selection.id : null;
  const cur = w.versions[n - 1];
  return (
    <ChatShell minHeight={wide && w.open ? 520 : 0}
      composer={
        <Composer box={box} value={w.draft} onChange={a.onDraft} onSend={a.onSend}
          label={scoped ? `Ask Atlas about the selected ${PART[scoped]}` : "Message Atlas"}
          placeholder={scoped ? "Ask about the selection" : "Reply to Atlas"}
          top={scoped ? (
            <span data-scope className="flex max-w-full items-center gap-1.5 rounded-lg border bg-muted/50 py-0.5 pl-2 pr-0.5 text-xs leading-4">
              <Quote aria-hidden className="size-3 shrink-0" />
              <span className="truncate"><span className="sr-only">Selected: </span>{cur.doc[scoped]}</span>
              <Button type="button" size="icon-xs" variant="ghost" aria-label="Remove the selection" data-action="detach" onClick={a.onDetach}><X aria-hidden /></Button>
            </span>
          ) : undefined}
          note={scoped ? `Only the ${PART[scoped]} changes.` : undefined} />
      }>
      <div ref={thread} aria-label="Conversation" role="log" className={cn("flex flex-col gap-3", wide && w.open && "-m-1 max-h-[380px] overflow-y-auto p-1")}>
        {w.versions.map((v, i) => {
          const last = i === n - 1;
          return (
            <div key={v.n} className="flex flex-col gap-2">
              {v.kind === "restore" ? (
                <p className={cn(quiet, "flex items-center gap-1.5 self-center")}><RotateCcw aria-hidden className="size-3.5" />You restored v{v.ask.replace(/\D/g, "")} as v{v.n}</p>
              ) : (
                <User>
                  {v.scope && <span className={cn(quiet, "flex items-start gap-1")}><Quote aria-hidden className="mt-px size-3 shrink-0" /><span className="line-clamp-2">{w.versions[i - 1].doc[v.scope]}</span></span>}
                  {v.kind === "shortcut" && <span className={cn(quiet, "flex items-center gap-1")}><Pencil aria-hidden className="size-3" />Canvas shortcut</span>}
                  <span>{v.ask}</span>
                </User>
              )}
              <section data-reply={v.n} data-reply-latest={last ? "" : undefined} tabIndex={-1} aria-label={`Atlas's reply, v${v.n}`} className="flex flex-col gap-2 outline-offset-2">
                {v.kind !== "restore" && <p className="text-sm leading-6">{replyOf(v)}</p>}
                <VersionCard v={v} w={w} a={a} latest={last} />
              </section>
            </div>
          );
        })}
      </div>
    </ChatShell>
  );
}

/** The version picker (Claude's "v3 ▾"): every version, what changed, and which is on show. */
function VersionMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={260} side="top" label="Versions"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="versions" className={toolClass}>v{w.viewing}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Versions</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={String(w.viewing)} onValueChange={(v) => a.onVersion(Number(v), "picker")}>
        {[...w.versions].reverse().map((v) => (
          <DropdownMenuRadioItem key={v.n} value={String(v.n)} data-version={v.n} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>v{v.n}{v.n === w.versions.length ? " · latest" : ""}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{changeLabel(v)}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** The canvas's corner menu (ChatGPT's shortcuts): edits to the whole piece. */
function ShortcutsMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const cur = w.versions[w.versions.length - 1].doc;
  const old = w.viewing !== w.versions.length;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={260} side="top" label="Canvas shortcuts" returnFocus={false}
      trigger={<Button type="button" size="xs" variant="ghost" data-action="shortcuts" disabled={old} className={toolClass}><Sparkle aria-hidden />Shortcuts<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Edit the whole email</DropdownMenuLabel>
      {SHORTCUTS.map((s) => {
        const done = Object.entries(s.edit).every(([k, t]) => cur[k as ParaId] === t);
        return (
          <DropdownMenuItem key={s.id} data-shortcut={s.id} disabled={done} className="items-start py-1.5" onSelect={() => a.onShortcut(s.id)}>
            <span className="flex flex-col gap-0.5"><span>{s.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{done ? "Already done in this version." : s.note}</span></span>
          </DropdownMenuItem>
        );
      })}
    </FlyoutMenu>
  );
}

/** One part of the email in Preview: plain, or removed and added text against the version before. */
function Para({ id, doc, prev, diff, selected, selectable, hint, onKey }: {
  id: ParaId; doc: Doc; prev: Doc | null; diff: boolean; selected: boolean; selectable: boolean; hint: string; onKey: (e: KeyboardEvent, id: ParaId) => void;
}) {
  const changed = diff && prev && prev[id] !== doc[id];
  const subject = id === "subject";
  return (
    <div data-para={id} tabIndex={selectable ? 0 : undefined} onKeyDown={(e) => onKey(e, id)}
      aria-describedby={selectable ? hint : undefined} data-selected={selected || undefined}
      className={cn("rounded-md px-1.5 py-0.5 text-sm leading-6 outline-offset-1 selection:bg-primary/20", subject && "flex items-baseline gap-1 border-b pb-2 font-medium", selected && "bg-primary/10 ring-1 ring-primary/40")}>
      {subject && <span className="shrink-0 font-normal text-muted-foreground">Subject:</span>}
      {changed ? (
        <span data-changed className="flex flex-col gap-0.5">
          <del className="text-muted-foreground decoration-destructive/70"><span className="sr-only">Removed: </span>{prev![id]}</del>
          <ins className="rounded-sm bg-success/10 no-underline"><span className="sr-only">Added: </span>{doc[id]}</ins>
        </span>
      ) : doc[id]}
      {selected && <span className="sr-only"> (selected)</span>}
    </div>
  );
}

/** The canvas: the email at the version on show, in Preview or Code, with its versions and shortcuts. */
function Canvas({ w, a, frame, wide }: { w: World; a: Acts; frame: RefObject<HTMLElement | null>; wide: boolean }) {
  const uid = useId();
  const doc = useRef<HTMLDivElement>(null);
  const [bubble, setBubble] = useState<number | null>(null);
  const ask = useRef<HTMLButtonElement>(null);
  const byKey = useRef(false);
  // chosen from the keyboard: focus goes to Ask Atlas, the next step (by mouse it stays on the selection)
  useEffect(() => { if (bubble !== null && byKey.current) { byKey.current = false; ask.current?.focus(); } }, [bubble]);
  const total = w.versions.length;
  const v = w.versions[w.viewing - 1];
  const prev = w.viewing > 1 ? w.versions[w.viewing - 2].doc : null;
  const latest = w.viewing === total;
  const diff = w.changes && !!prev;
  const sel = latest ? w.selection : null;

  // where Ask Atlas floats: just above the selected part
  useLayoutEffect(() => {
    if (!sel || sel.attached || !doc.current) { setBubble(null); return; }
    const p = doc.current.querySelector(`[data-para="${sel.id}"]`) as HTMLElement | null;
    setBubble(p ? p.offsetTop : null);
  }, [sel, w.view, w.viewing]);

  const fromSelection = () => {
    const s = window.getSelection();
    if (!latest || !s) return;
    if (s.isCollapsed || !s.anchorNode || !s.focusNode) { if (sel && !sel.attached) a.onSelect(null); return; }
    const el = (n: Node) => (n instanceof Element ? n : n.parentElement)?.closest("[data-para]") as HTMLElement | null;
    const p = el(s.anchorNode);
    if (p && p === el(s.focusNode) && doc.current?.contains(p)) a.onSelect(p.dataset.para as ParaId);
  };
  const onKey = (e: KeyboardEvent, id: ParaId) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); byKey.current = true; a.onSelect(id); }
    if (e.key === "Escape" && sel) { e.preventDefault(); a.onSelect(null); }
  };

  return (
    <section data-canvas aria-labelledby={`${uid}-t`} className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl border bg-background", wide && "min-h-[520px]")}>
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <FileText aria-hidden className="size-4 shrink-0" />
        <h3 id={`${uid}-t`} data-canvas-title tabIndex={-1} className="truncate text-sm font-medium leading-5 outline-offset-2">{TITLE}</h3>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <ToggleGroup type="single" value={w.view} onValueChange={(x) => x && a.onView(x as World["view"])} aria-label="Show as" className="p-[2px]">
            <ToggleGroupItem value="preview" data-view="preview" className="h-6 px-2 text-xs">Preview</ToggleGroupItem>
            <ToggleGroupItem value="code" data-view="code" className="h-6 px-2 text-xs">Code</ToggleGroupItem>
          </ToggleGroup>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Close the canvas" data-action="close-canvas" onClick={() => a.onOpen(false)}><X aria-hidden /></Button>
        </span>
      </div>

      {!latest && (
        <div data-old role="group" aria-label={`Viewing v${w.viewing}`} className="flex flex-wrap items-center gap-2 border-b bg-muted/50 px-3 py-2">
          <span className="text-xs leading-4">Viewing v{w.viewing} of {total}. Edits and selection work on the latest.</span>
          <span className="ml-auto flex gap-1.5">
            <Button type="button" size="xs" variant="outline" data-action="restore" onClick={a.onRestore}><RotateCcw aria-hidden />Restore v{w.viewing}</Button>
            <Button type="button" size="xs" variant="ghost" data-action="latest" onClick={() => a.onVersion(total, "back")}>Back to v{total}</Button>
          </span>
        </div>
      )}

      <div className="relative flex-1 overflow-auto">
        {w.view === "preview" ? (
          <div ref={doc} data-doc aria-label={`${TITLE}, v${w.viewing}`} role="document" onMouseUp={fromSelection}
            className="relative mx-auto flex max-w-[520px] flex-col gap-2 px-5 py-5">
            <span id={`${uid}-hint`} className="sr-only">Press Enter to select this part and ask Atlas about it.</span>
            {ORDER.map((id) => <Para key={id} id={id} doc={v.doc} prev={prev} diff={diff} selected={sel?.id === id} selectable={latest} hint={`${uid}-hint`} onKey={onKey} />)}
            {bubble !== null && (
              <span className="absolute right-5 z-10 -translate-y-full" style={{ top: bubble - 4 }}>
                <Button ref={ask} type="button" size="xs" data-action="ask-selection" className="shadow-md" onMouseDown={(e) => e.preventDefault()} onClick={() => { window.getSelection()?.removeAllRanges(); a.onAttach(); }}>
                  <Sparkle aria-hidden />Ask Atlas
                </Button>
              </span>
            )}
          </div>
        ) : (
          <pre aria-label={`${TITLE}, v${w.viewing}, as Markdown${diff ? ", with changes" : ""}`} tabIndex={0} className="whitespace-pre-wrap px-4 py-4 font-mono text-xs leading-5">
            {ORDER.map((id) => {
              const now = lineOf(v.doc, id);
              const before = prev ? lineOf(prev, id) : now;
              if (!diff || before === now) return <span key={id} className="block text-muted-foreground">{"  "}{now}{"\n"}</span>;
              return (
                <span key={id} data-changed className="block">
                  <span className="block bg-destructive/10"><span aria-hidden>- </span><span className="sr-only">Removed: </span>{before}</span>
                  <span className="block bg-success/10"><span aria-hidden>+ </span><span className="sr-only">Added: </span>{now}</span>
                </span>
              );
            })}
          </pre>
        )}
      </div>

      <div className="flex items-center gap-1 border-t px-2 py-1.5">
        <Button type="button" size="icon-xs" variant="ghost" aria-label="Previous version" data-action="prev" disabled={w.viewing <= 1} onClick={() => a.onVersion(w.viewing - 1, "arrows")}><ChevronLeft aria-hidden /></Button>
        <VersionMenu w={w} a={a} box={frame} />
        <Button type="button" size="icon-xs" variant="ghost" aria-label="Next version" data-action="next" disabled={latest} onClick={() => a.onVersion(w.viewing + 1, "arrows")}><ChevronRight aria-hidden /></Button>
        <span className={cn(quiet, "ml-1 min-w-0 flex-1 truncate")}>{changeLabel(v)} · {words(v.doc)} words</span>
        <span className="flex shrink-0 items-center gap-0.5">
          <Button type="button" size="xs" variant="ghost" data-action="changes" aria-pressed={diff} disabled={!prev} onClick={() => a.onChanges(!w.changes)}
            className={cn(toolClass, "aria-pressed:bg-[var(--accent)] aria-pressed:text-[var(--foreground)]")}><FileDiff aria-hidden />Show changes</Button>
          <ShortcutsMenu w={w} a={a} box={frame} />
        </span>
      </div>
    </section>
  );
}

/** Chat: the chat column and the canvas side by side; closed, the chat takes the width and keeps the cards. */
export function SharedVisionChat({ w, a }: { w: World; a: Acts }) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const wide = useWide(frame);
  const total = w.versions.length;
  return (
    <div ref={frame} data-pattern="shared-vision" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span className={cn(quiet, "truncate")}>· Northwind renewal</span>
        {!w.open && (
          <Button type="button" size="xs" variant="ghost" data-action="open-canvas" className={cn(toolClass, "ml-auto")} onClick={() => a.onOpen(true)}>
            <AppWindow aria-hidden />Open canvas · v{total}
          </Button>
        )}
      </div>
      {w.open ? (
        <div className={cn("grid gap-4", wide ? (w.settings.split === "even" ? "grid-cols-2" : "grid-cols-[minmax(0,300px)_minmax(0,1fr)]") : "grid-cols-1")}>
          <div className={cn("min-w-0", !wide && "order-2")}><ChatColumn w={w} a={a} box={box} wide={wide} /></div>
          <div className={cn("min-w-0", !wide && "order-1")}><Canvas w={w} a={a} frame={frame} wide={wide} /></div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-[560px]"><ChatColumn w={w} a={a} box={box} wide={wide} /></div>
      )}
    </div>
  );
}

/** Shared UI: #deals, where Maya shared the canvas (not her chat); Jordan reads the latest and can make a copy. */
export function SharedVisionShared({ w, onOpen, onCopy }: { w: World; onOpen: () => void; onCopy: () => void }) {
  const uid = useId();
  const latest = w.versions[w.versions.length - 1];
  return (
    <Card size="sm" data-pattern="shared-vision" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARE.channel} · Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <p className="text-sm leading-5">{SHARE.message}</p>
      <div className="flex flex-col overflow-hidden rounded-xl border">
        <div className="flex flex-wrap items-center gap-2.5 px-3 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted"><FileText aria-hidden className="size-4" /></span>
          <span className="flex min-w-0 flex-col"><span className="truncate text-sm font-medium leading-5">{TITLE}</span><span className={quiet}>Canvas · v{latest.n} of {latest.n} · made with Atlas</span></span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-open" aria-expanded={w.shared.opened} onClick={onOpen}>{w.shared.opened ? "Close" : "Open"}</Button>
        </div>
        {w.shared.opened && (
          <div data-shared-canvas tabIndex={-1} role="document" aria-label={`${TITLE}, v${latest.n}, read only`} className="flex flex-col gap-1.5 border-t bg-muted/20 px-4 py-3 text-sm leading-6 outline-offset-2">
            {ORDER.map((id) => <p key={id} className={id === "subject" ? "border-b pb-1.5 font-medium" : undefined}>{id === "subject" && <span className="mr-1 font-normal text-muted-foreground">Subject:</span>}{latest.doc[id]}</p>)}
          </div>
        )}
      </div>
      <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5 shrink-0" />Only the canvas is shared. Maya&apos;s chat with Atlas stays private.</p>
      {w.shared.copied ? (
        <p data-shared-copied tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Copied to a new chat of yours as v1, beside its own canvas. Maya&apos;s canvas is unchanged.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className={quiet}>You can read it here. To change it, make your own copy.</span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-copy" onClick={onCopy}><Copy aria-hidden />Make a copy to edit</Button>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: when the canvas opens, how wide it is, and whether Atlas's edits are highlighted. */
export function SharedVisionSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const always = (title: string, text: string) => (
    <div className="flex items-start justify-between gap-3 border-t pt-3">
      <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">{title}</span><span className={quiet}>{text}</span></div>
      <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
    </div>
  );
  return (
    <Card size="sm" data-pattern="shared-vision" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Canvas beside the chat</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-o`} className="text-sm leading-5">Open the canvas</p>
        <RadioGroup value={w.settings.openWhen} onValueChange={(v) => onSet({ openWhen: v as World["settings"]["openWhen"] })} aria-labelledby={`${uid}-o`} className="gap-2">
          <label htmlFor={`${uid}-ol`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ol`} value="long" data-setting="open-long" /><span className="text-sm leading-5">When Atlas writes or edits something</span></label>
          <label htmlFor={`${uid}-oa`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-oa`} value="ask" data-setting="open-ask" /><span className="text-sm leading-5">Only when I open it from the chat</span></label>
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-w`} className="text-sm leading-5">Width</p>
        <RadioGroup value={w.settings.split} onValueChange={(v) => onSet({ split: v as World["settings"]["split"] })} aria-labelledby={`${uid}-w`} className="gap-2">
          <label htmlFor={`${uid}-ww`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ww`} value="wide" data-setting="split-wide" /><span className="text-sm leading-5">Canvas wider, chat as a column</span></label>
          <label htmlFor={`${uid}-we`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-we`} value="even" data-setting="split-even" /><span className="text-sm leading-5">Even split</span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-h2`} className="flex cursor-pointer items-start justify-between gap-3 border-t pt-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Highlight Atlas&apos;s edits</span><span className={quiet}>After each edit, show what was removed and added. Show changes turns it on or off any time.</span></span>
        <Switch id={`${uid}-h2`} data-setting="highlight" checked={w.settings.highlight} onCheckedChange={(v) => onSet({ highlight: v })} />
      </label>
      {always("Asking about a selection", "Atlas changes only the part you selected; the rest stays as it is.")}
      {always("Versions", "Every edit is a new version, linked from the reply that made it. Restoring adds a version; nothing is deleted.")}
    </Card>
  );
}
