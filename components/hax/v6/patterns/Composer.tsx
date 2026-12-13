"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { ArrowUp, Square } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// The prompt box and its flyouts, shared by the v6 live patterns, drawn the way Claude, ChatGPT and
// Codex draw theirs: one rounded box with the text, a row of controls under it (the + menu on the
// left; the model, mode or effort on the right, next to Send), and every choice in a flyout that opens
// from its button and floats over the conversation. Opening a flyout moves nothing on the page; a pick
// closes it and puts focus back on its button. The conversation fills the space above the box, so a
// flyout always has room to open upwards over it.

/** The conversation, with the prompt box kept at the bottom, as in a chat app. */
export function ChatShell({ children, composer, minHeight = 460 }: { children: ReactNode; composer: ReactNode; minHeight?: number }) {
  return (
    <div className="flex flex-col gap-4" style={{ minHeight }}>
      {children}
      <div className="mt-auto pt-2">{composer}</div>
    </div>
  );
}

/** The prompt box: chips above the text (files, sources, filters), the text, then the controls row. When
 *  the text has focus the whole box is outlined, as in a chat app, not the text inside it.
 *  While the agent works (`busy`), Send becomes Stop, as in Claude, ChatGPT and Codex; text typed
 *  meanwhile can still be sent (queued or steering, as Codex and Claude Code allow), with its own button. */
export function Composer({ box, value, onChange, onSend, label = "Message Atlas", placeholder = "Message Atlas", sendLabel = "Send", sendAction = "send", canSend, top, tools, end, note, busy, onStop, stopLabel = "Stop" }: {
  box: RefObject<HTMLDivElement | null>; value: string; onChange: (v: string) => void; onSend: () => void;
  label?: string; placeholder?: string; sendLabel?: string; sendAction?: string; canSend?: boolean;
  top?: ReactNode; tools?: ReactNode; end?: ReactNode; note?: ReactNode;
  busy?: boolean; onStop?: () => void; stopLabel?: string;
}) {
  const id = useId();
  const ok = canSend ?? !!value.trim();
  const submit = (e: FormEvent) => { e.preventDefault(); if (ok) onSend(); };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (ok) onSend(); }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div ref={box} data-composer-box className="relative flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-xs [&:has([data-composer]:focus-visible)]:outline-2 [&:has([data-composer]:focus-visible)]:outline-offset-2 [&:has([data-composer]:focus-visible)]:outline-[color:var(--foreground)] [&:has([data-composer]:focus-visible)]:outline">
        {top && <div className="flex flex-wrap gap-1.5 px-1 pt-1">{top}</div>}
        <label htmlFor={id} className="sr-only">{label}</label>
        <textarea id={id} data-composer rows={1} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} placeholder={placeholder}
          className="max-h-40 min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none [field-sizing:content] placeholder:text-muted-foreground focus-visible:!outline-none" />
        <div className="flex items-center gap-1">
          {tools}
          <span className="ml-auto flex items-center gap-1">
            {end}
            {(!busy || ok) && <Button type="submit" size="icon-sm" className="rounded-full" aria-label={sendLabel} data-action={sendAction} disabled={!ok}><ArrowUp aria-hidden /></Button>}
            {busy && <Button type="button" size="icon-sm" className="rounded-full" aria-label={stopLabel} data-action="stop" onClick={onStop}><Square aria-hidden className="fill-current" /></Button>}
          </span>
        </div>
      </div>
      {note && <p className="px-2 text-xs leading-4 text-muted-foreground">{note}</p>}
    </form>
  );
}

/** A quiet control in the box's row: the + button, or the current mode / model with a chevron. */
export const toolClass = "gap-1 px-2 font-normal text-muted-foreground hover:text-foreground aria-expanded:bg-[var(--accent)] aria-expanded:text-[var(--foreground)]";

// Where a flyout opens: lined up with its button, as wide as asked but never wider than the box, and
// never past the box's edges (so on a narrow screen it sits inside the box's width).
function usePlace(open: boolean, trigger: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null> | undefined, width: number) {
  const [place, setPlace] = useState({ shift: 0, width });
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const measure = () => {
      const t = trigger.current!.getBoundingClientRect();
      const b = box?.current?.getBoundingClientRect();
      if (!b) { setPlace({ shift: 0, width }); return; }
      const w = Math.min(width, b.width);
      const left = Math.max(0, Math.min(t.left - b.left, b.width - w));
      setPlace({ shift: left - (t.left - b.left), width: w });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box?.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [open, width, trigger, box]);
  return place;
}


// Closing a flyout puts focus back on its button, unless the page has already moved focus somewhere
// on purpose (to a new answer, a new attachment) or the caller asked it not to.
const keepFocus = (content: HTMLElement | null, returnFocus: boolean) => (e: Event) => {
  const a = document.activeElement;
  if (!returnFocus || (a && a !== document.body && !content?.contains(a))) e.preventDefault();
};

type FlyoutProps = {
  open: boolean; onOpenChange: (open: boolean) => void; trigger: ReactElement; children: ReactNode;
  box?: RefObject<HTMLElement | null>; width?: number; side?: "top" | "bottom"; flip?: boolean; label: string; className?: string;
  /** false when a pick replaces the button (Ask again adds an answer): the page then moves focus itself */
  returnFocus?: boolean;
};

/**
 * A menu that opens from a button (the kit's Dropdown Menu): a list of choices, arrow keys to move,
 * Escape back to the button. Opened from the keyboard, focus goes to the current choice (by mouse, to
 * the menu itself, as Radix does); opened by the page (a state in the list on the right), focus stays where it was.
 */
export function FlyoutMenu({ open, onOpenChange, trigger, children, box, width = 320, side = "top", flip = true, label, className, returnFocus = true }: FlyoutProps) {
  const t = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const byUser = useRef(false);
  const byPointer = useRef(false);
  const before = useRef<Element | null>(null);
  const place = usePlace(open, t, box, width);
  useLayoutEffect(() => { if (open) before.current = document.activeElement; }, [open]);
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      if (byUser.current && byPointer.current) menu.current?.focus({ preventScroll: true }); // a click: the menu, no item ringed
      else if (byUser.current) ((menu.current?.querySelector('[aria-checked="true"]') ?? menu.current?.querySelector('[role^="menuitem"]')) as HTMLElement | null)?.focus();
      else if (before.current instanceof HTMLElement && before.current !== document.body) before.current.focus({ preventScroll: true });
      else if (menu.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    }, 0);
    return () => window.clearTimeout(id);
  }, [open]);
  return (
    <DropdownMenu open={open} onOpenChange={(o) => { byUser.current = o; onOpenChange(o); }} modal={false}>
      <DropdownMenuTrigger asChild ref={t} onPointerDown={() => { byPointer.current = true; }} onKeyDown={() => { byPointer.current = false; }}>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent ref={menu} aria-label={label} side={side} avoidCollisions={flip} align="start" sideOffset={6} alignOffset={place.shift}
        style={{ width: place.width }} onFocusOutside={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => keepFocus(menu.current, returnFocus)(e)}
        className={cn("max-h-[min(460px,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto shadow-lg", className)}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * A panel that opens from a button (the kit's Popover), for choices that aren't a plain list: a grid
 * of styles, switches, segmented settings. Opened by the person, focus goes to its first control;
 * opened by the page, focus stays where it was.
 */
export function FlyoutPanel({ open, onOpenChange, trigger, children, box, width = 340, side = "top", label, className, returnFocus = true }: FlyoutProps) {
  const t = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const byUser = useRef(false);
  const place = usePlace(open, t, box, width);
  return (
    <Popover open={open} onOpenChange={(o) => { byUser.current = o; onOpenChange(o); }}>
      <PopoverTrigger asChild ref={t}>{trigger}</PopoverTrigger>
      <PopoverContent ref={panel} role="dialog" aria-label={label} side={side} align="start" sideOffset={6} alignOffset={place.shift} style={{ width: place.width }}
        onOpenAutoFocus={(e) => { if (!byUser.current) e.preventDefault(); }}
        onFocusOutside={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => keepFocus(panel.current, returnFocus)(e)}
        className={cn("max-h-[min(480px,var(--radix-popover-content-available-height))] overflow-y-auto p-3 shadow-lg", className)}>
        {children}
      </PopoverContent>
    </Popover>
  );
}
