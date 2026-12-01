"use client";
import { useId, type KeyboardEvent } from "react";
import { ArrowUp, Check, ChevronDown, Plus } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MODE_ORDER, MODES, type ModeId } from "./model";

// Permission Mode (shadcn/ui), as Claude and Codex show it: the mode sits in the prompt box, and its
// menu is a plain list, each mode with a one-line description, a check on the current one and its
// number key. Full access is red, like Codex's. Shift+Tab in the box cycles modes, as in Claude Code.

export function ModeMenu({ mode, onPick, id }: { mode: ModeId; onPick: (m: ModeId) => void; id?: string }) {
  return (
    <div id={id} role="menu" aria-label="Mode" className="w-full max-w-[340px] rounded-xl border bg-popover p-1 text-popover-foreground shadow-md"
      onKeyDown={(e) => { const n = Number(e.key); if (n >= 1 && n <= MODE_ORDER.length) onPick(MODE_ORDER[n - 1]); }}>
      <p className="px-2.5 pb-1 pt-1.5 text-xs text-muted-foreground">Mode</p>
      {MODE_ORDER.map((m, i) => (
        <button key={m} type="button" role="menuitemradio" aria-checked={mode === m} onClick={() => onPick(m)}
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
}

export function Composer({ mode, open, onToggle, onCycle }: { mode: ModeId; open: boolean; onToggle: () => void; onCycle: () => void }) {
  const id = useId();
  const onKey = (e: KeyboardEvent) => { if (e.key === "Tab" && e.shiftKey) { e.preventDefault(); onCycle(); } };
  return (
    <div className="flex flex-col gap-1.5">
      <div data-pattern="permission-mode" className="flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-xs">
        <label htmlFor={id} className="sr-only">Message</label>
        <textarea id={id} rows={1} onKeyDown={onKey} placeholder="Reply…" className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Add files"><Plus aria-hidden /></Button>
          <Button type="button" variant="ghost" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={onToggle}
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
