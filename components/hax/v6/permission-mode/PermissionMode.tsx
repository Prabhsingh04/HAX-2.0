"use client";
import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUp, Check, ChevronDown, Plus } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MODE_ORDER, MODES, type ModeId } from "./model";

// Permission Mode (shadcn/ui), as Claude and Codex show it: the mode sits in the prompt box, and its
// menu is a plain list, each mode with a one-line description, a check on the current one and its
// number key. Full access is red, like Codex's. Shift+Tab in the box cycles modes, as in Claude Code.
// As in Claude, the menu floats over the conversation, just above the prompt box and lined up with
// the mode button: opening it moves nothing. Click outside or Escape closes it and returns focus to the button; arrow keys
// move through the modes and 1–5 pick one.

export const ModeMenu = forwardRef<HTMLDivElement, { mode: ModeId; onPick: (m: ModeId) => void; onClose?: () => void; onTabOut?: () => void; id?: string; className?: string; style?: CSSProperties }>(
  function ModeMenu({ mode, onPick, onClose, onTabOut, id, className, style }, ref) {
    const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
      const n = Number(e.key);
      if (n >= 1 && n <= MODE_ORDER.length) { e.preventDefault(); onPick(MODE_ORDER[n - 1]); return; }
      if (e.key === "Escape") { e.preventDefault(); onClose?.(); return; }
      if (e.key === "Tab") { onTabOut?.(); return; }
      const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const k = e.key === "ArrowDown" ? (i + 1) % items.length : e.key === "ArrowUp" ? (i - 1 + items.length) % items.length : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
      if (k < 0) return;
      e.preventDefault();
      items[k]?.focus();
    };
    return (
      <div ref={ref} id={id} role="menu" aria-label="Mode" onKeyDown={onKey} style={style}
        className={cn("w-[340px] rounded-xl border bg-popover p-1 text-popover-foreground shadow-md", className)}>
        <p className="px-2.5 pb-1 pt-1.5 text-xs text-muted-foreground">Mode</p>
        {MODE_ORDER.map((m, i) => (
          <button key={m} type="button" role="menuitemradio" aria-checked={mode === m} tabIndex={mode === m ? 0 : -1} onClick={() => onPick(m)}
            className="flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent focus-visible:bg-accent">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={cn("text-sm leading-5", m === "full" && "text-destructive")}>{MODES[m].label}</span>
              <span className={cn("text-xs leading-4 text-muted-foreground", m === "full" && "text-destructive/80")}>{MODES[m].menu}</span>
            </span>
            {mode === m && <Check aria-hidden className="size-4 text-primary" />}
            <span aria-hidden className="w-3 text-right text-xs text-muted-foreground">{i + 1}</span>
          </button>
        ))}
      </div>
    );
  },
);

export function Composer({ mode, open, onOpenChange, onPick, onCycle }: {
  mode: ModeId; open: boolean; onOpenChange: (open: boolean) => void; onPick: (m: ModeId) => void; onCycle: () => void;
}) {
  const id = useId();
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const openedByUser = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ left: 0, width: 340 });

  // line the menu up with the mode button (the box is the menu's positioning parent), as wide as
  // it fits, and never past the box's right edge on a narrow screen
  useLayoutEffect(() => {
    if (!open || !trigger.current || !box.current) return;
    const w = Math.min(340, box.current.clientWidth);
    setPlace({ width: w, left: Math.max(0, Math.min(trigger.current.offsetLeft, box.current.clientWidth - w)) });
  }, [open, mode]);

  // opened from the button: focus the current mode, as a menu does
  useEffect(() => {
    if (open && openedByUser.current) (menu.current?.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus();
    openedByUser.current = false;
  }, [open]);

  // a click anywhere outside the button and the menu closes it
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!trigger.current?.contains(t) && !menu.current?.contains(t)) onOpenChange(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, onOpenChange]);

  const close = () => { onOpenChange(false); trigger.current?.focus(); };
  const pick = (m: ModeId) => { onPick(m); trigger.current?.focus(); };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Tab" && e.shiftKey) { e.preventDefault(); onCycle(); } };

  return (
    <div className="flex flex-col gap-1.5">
      <div ref={box} data-pattern="permission-mode" className="relative flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-xs">
        {open && <ModeMenu ref={menu} id={menuId} mode={mode} onPick={pick} onClose={close} onTabOut={() => onOpenChange(false)} className="absolute bottom-full z-20 mb-2" style={place} />}
        <label htmlFor={id} className="sr-only">Message</label>
        <textarea id={id} rows={1} onKeyDown={onKey} placeholder="Reply…" className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Add files"><Plus aria-hidden /></Button>
          <Button ref={trigger} type="button" variant="ghost" size="sm" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
              onClick={() => { openedByUser.current = !open; onOpenChange(!open); }}
              onKeyDown={(e) => { if (e.key === "ArrowUp" && !open) { e.preventDefault(); openedByUser.current = true; onOpenChange(true); } }}
              className={cn("gap-1 px-2 font-normal text-muted-foreground", mode === "full" && "text-destructive hover:text-destructive")}>
              {MODES[mode].label}
              <ChevronDown aria-hidden />
            </Button>
          <Button type="button" size="icon-sm" className="ml-auto rounded-full" aria-label="Send" disabled><ArrowUp aria-hidden /></Button>
        </div>
      </div>
      <p className="px-2 text-xs text-muted-foreground">shift+tab to switch mode</p>
    </div>
  );
}
