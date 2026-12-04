"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, ChevronDown, Plus } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/hax/v7/vendor/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { MODE_ORDER, MODES, type ModeId } from "@/components/hax/v7/permission-mode/model";

// Permission Mode (shadcn/ui), as Claude and Codex show it: the mode sits in the prompt box, and its
// menu is the kit's Dropdown Menu (Figma Vujkx0XpFRgwipLu8vt1qy, page "Dropdown Menu"): a radio list,
// each mode with a one-line description, a check on the current one and its number key. Full access
// is red, like Codex's. Shift+Tab in the box cycles modes, as in Claude Code.
// As in Claude, the menu floats over the conversation, just above the prompt box and lined up with
// the mode button: opening it moves nothing. Radix handles the menu's keys (arrows, Home / End,
// Escape back to the button) and closes it on a click outside; 1–5 pick a mode.

export function Composer({ mode, open, onOpenChange, onPick, onCycle }: {
  mode: ModeId; open: boolean; onOpenChange: (open: boolean) => void; onPick: (m: ModeId) => void; onCycle: () => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const openedByUser = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ above: 8, shift: 0, width: 340 });

  // sit 8 px above the prompt box (not the button), lined up with the button, as wide as fits and
  // never past the box's right edge on a narrow screen
  useLayoutEffect(() => {
    if (!open || !trigger.current || !box.current) return;
    const t = trigger.current, b = box.current;
    const measure = () => {
      const width = Math.min(340, b.clientWidth);
      const left = Math.max(0, Math.min(t.offsetLeft, b.clientWidth - width));
      setPlace({ above: t.offsetTop + 8, shift: left - t.offsetLeft, width });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    return () => ro.disconnect();
  }, [open, mode]);

  // Radix moves focus into the menu when it opens. Opened from the button, focus the current mode, as
  // a menu does; opened by the page (the state list), put focus back where it was. The layout effect
  // notes where focus was before Radix's own effect moves it.
  const before = useRef<Element | null>(null);
  useLayoutEffect(() => { if (open) before.current = document.activeElement; }, [open]);
  useEffect(() => {
    if (!open) return;
    // after Radix's focus scope has mounted and moved focus (it mounts a render later)
    const t = window.setTimeout(() => {
      if (openedByUser.current) (menu.current?.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus();
      else if (before.current instanceof HTMLElement && before.current !== document.body) before.current.focus({ preventScroll: true });
      else if (menu.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  const setOpen = (o: boolean, byUser = false) => { openedByUser.current = byUser && o; onOpenChange(o); };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Tab" && e.shiftKey) { e.preventDefault(); onCycle(); } };
  const onMenuKey = (e: KeyboardEvent) => {
    const n = Number(e.key);
    if (n >= 1 && n <= MODE_ORDER.length) { e.preventDefault(); onPick(MODE_ORDER[n - 1]); setOpen(false); trigger.current?.focus(); }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div ref={box} data-pattern="permission-mode" className="relative flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-xs">
        <label htmlFor={id} className="sr-only">Message</label>
        <textarea id={id} rows={1} onKeyDown={onKey} placeholder="Reply…" className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Add files"><Plus aria-hidden /></Button>
          <DropdownMenu open={open} onOpenChange={(o) => setOpen(o, true)} modal={false}>
            <DropdownMenuTrigger asChild>
              <Button ref={trigger} type="button" variant="ghost" size="sm"
                onKeyDown={(e) => { if (e.key === "ArrowUp" && !open) { e.preventDefault(); setOpen(true, true); } }}
                className={cn("gap-1 px-2 font-normal text-muted-foreground", mode === "full" && "text-destructive hover:text-destructive")}>
                {MODES[mode].label}
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent ref={menu} side="top" align="start" sideOffset={place.above} alignOffset={place.shift} avoidCollisions={false}
              style={{ width: place.width }} onKeyDown={onMenuKey}
              // stays open while focus is elsewhere (opened by the page); a click outside still closes it
              onFocusOutside={(e) => e.preventDefault()}>
              <DropdownMenuLabel>Mode</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={mode} onValueChange={(v) => onPick(v as ModeId)}>
                {MODE_ORDER.map((m, i) => (
                  <DropdownMenuRadioItem key={m} value={m} className={cn("gap-3", m === "full" && "text-destructive focus:text-destructive")}>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm leading-5">{MODES[m].label}</span>
                      <span className={cn("text-xs leading-4 text-muted-foreground", m === "full" && "text-destructive/80")}>{MODES[m].menu}</span>
                    </span>
                    <DropdownMenuShortcut aria-hidden className="w-3 text-right tracking-normal">{i + 1}</DropdownMenuShortcut>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="button" size="icon-sm" className="ml-auto rounded-full" aria-label="Send" disabled><ArrowUp aria-hidden /></Button>
        </div>
      </div>
      <p className="px-2 text-xs text-muted-foreground">shift+tab to switch mode</p>
    </div>
  );
}
