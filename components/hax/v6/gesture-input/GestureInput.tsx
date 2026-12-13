"use client";
import { useId, useRef, useState, type FormEvent, type PointerEvent as RPointerEvent } from "react";
import { Copy, Hand, Lock, Quote, RotateCcw, SendHorizontal, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ANSWER, LINES, SUGGEST, type World } from "./model";

// Gesture Input (shadcn/ui): pointing with a gesture. ChatGPT turns selected text into “Ask ChatGPT” and a
// chip above the box; Claude's desktop app offers “Reply” on a selection; Android's Circle to Search
// picks what to ask about by circling or tapping. Here: select part of Atlas's answer (or press the quote
// button beside it) to ask about it, and it shows as a quote above the box; swipe a message right to
// quote it, or a suggestion left to hide it, with Undo; a swipe never sends or deletes; every gesture
// has a button that does the same; and in a shared channel a gesture changes only your own view.
// Research and spec on the HAX Components board (8 Dec).

export type Acts = {
  onSelect: (t: string | null) => void; onAsk: () => void; onCopy: () => void; onQuote: (t: string) => void; onUnquote: () => void;
  onText: (t: string) => void; onSend: () => void; onDismiss: () => void; onUndo: () => void; onHint: () => void;
};

/** A horizontal swipe by touch or pen; calls back past 64px, and springs back otherwise. */
function useSwipe(dir: "left" | "right", on: () => void, enabled: boolean) {
  const start = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
  // touch and pen only: with a mouse, dragging selects text, and the buttons do the same job
  const down = (e: RPointerEvent) => { if (!enabled || e.pointerType === "mouse") return; start.current = e.clientX; };
  const move = (e: RPointerEvent) => { if (start.current === null) return; const d = e.clientX - start.current; setDx(dir === "right" ? Math.max(0, Math.min(90, d)) : Math.min(0, Math.max(-90, d))); };
  const up = () => { if (start.current === null) return; start.current = null; if (Math.abs(dx) > 64) on(); setDx(0); };
  return { dx, handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onPointerLeave: up } };
}

/** Atlas's answer: select a part to ask about it, press the quote button beside a line, or swipe right. */
function Answer({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const swipe = useSwipe("right", () => a.onQuote(LINES.join(" ")), w.swipeReply);
  const read = () => {
    if (!w.selectAsk) return;
    const s = window.getSelection();
    const t = s && box.current && s.rangeCount && box.current.contains(s.anchorNode) ? s.toString().trim() : "";
    a.onSelect(t || null);
  };
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-y-0 left-0 flex items-center text-muted-foreground" style={{ opacity: Math.min(1, swipe.dx / 64) }}><Quote className="size-4" /></div>
      <div ref={box} data-answer onMouseUp={read} onKeyUp={read} {...swipe.handlers} className="relative flex touch-pan-y flex-col gap-1.5 rounded-lg bg-background transition-transform motion-reduce:transition-none" style={{ transform: `translateX(${swipe.dx}px)` }}>
        <ul className="flex flex-col gap-1">
          {LINES.map((l) => (
            <li key={l} className="group flex items-start justify-between gap-2">
              <span data-line className={`text-sm leading-5 ${w.sel && l.includes(w.sel) ? "rounded-sm bg-muted" : ""}`}>{l}</span>
              <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0 opacity-60 group-hover:opacity-100 focus-visible:opacity-100" aria-label={`Quote: ${l}`} data-quote-line onClick={() => a.onQuote(l)}><Quote aria-hidden /></Button>
            </li>
          ))}
        </ul>
      </div>
      {w.sel && (
        <div data-toolbar role="toolbar" aria-label="Selected text" className="mt-1.5 flex flex-wrap items-center gap-1 rounded-lg border bg-background p-1 shadow-sm">
          <span className="max-w-[16rem] truncate px-1.5 text-xs leading-4 text-muted-foreground">“{w.sel}”</span>
          <Button type="button" size="sm" className="h-7 px-2 text-xs" data-action="ask" onClick={a.onAsk}><Quote aria-hidden />Ask about this</Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="copy" onClick={a.onCopy}><Copy aria-hidden />Copy</Button>
          <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Clear selection" data-action="unselect" onClick={() => a.onSelect(null)}><X aria-hidden /></Button>
        </div>
      )}
    </div>
  );
}

/** A suggestion Atlas offers: swipe left (or press Hide) to hide it; Undo brings it back. */
function Suggestion({ w, a }: { w: World; a: Acts }) {
  const swipe = useSwipe("left", a.onDismiss, true);
  if (w.dismissed) {
    return (
      <p data-undo-row className="flex flex-wrap items-center gap-2 text-xs leading-4 text-muted-foreground">
        Suggestion hidden.
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
      </p>
    );
  }
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground" style={{ opacity: Math.min(1, -swipe.dx / 64) }}>Hide</div>
      <div data-suggestion {...swipe.handlers} className="relative flex touch-pan-y flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 transition-transform motion-reduce:transition-none" style={{ transform: `translateX(${swipe.dx}px)` }}>
        <span className="text-sm leading-5">{SUGGEST}</span>
        <span className="flex gap-1">
          <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs">Draft it</Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="hide" onClick={a.onDismiss}>Hide</Button>
        </span>
      </div>
    </div>
  );
}

function Composer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex flex-col gap-2 rounded-xl border p-2">
      {w.quote && (
        <div data-quote className="flex items-start gap-2 rounded-lg bg-muted/50 px-2 py-1.5">
          <Quote aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 text-xs leading-4"><span className="sr-only">Quoting: </span>{w.quote}</span>
          <Button type="button" size="icon" variant="ghost" className="size-6 shrink-0" aria-label="Remove quote" data-action="unquote" onClick={a.onUnquote}><X aria-hidden /></Button>
        </div>
      )}
      <label htmlFor={`${uid}-c`} className="sr-only">{w.quote ? "Ask about the quote" : "Message Atlas"}</label>
      <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} placeholder={w.quote ? "Ask about the quote" : "Message Atlas"} className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
      <div className="flex justify-end">
        <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
      </div>
    </form>
  );
}

/** Chat: point at part of an answer to ask about it; swipe to quote or hide; a button for each. */
export function GestureChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="gesture-input" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.hint && w.hints && (
        <div data-hint className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2">
          <Hand aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="flex-1 text-xs leading-4">Select part of an answer to ask about it, or swipe a message right to quote it. Each has a button too.</p>
          <Button type="button" size="icon" variant="ghost" className="size-6 shrink-0" aria-label="Dismiss tip" data-action="hint" onClick={a.onHint}><X aria-hidden /></Button>
        </div>
      )}
      <Answer w={w} a={a} />
      <Suggestion w={w} a={a} />
      {w.sent && (
        <>
          <div data-sent tabIndex={-1} className="flex max-w-[85%] flex-col gap-1 self-end rounded-2xl bg-muted px-4 py-2.5 outline-offset-2">
            {w.sent.quote && <span className="border-l-2 pl-2 text-xs leading-4 text-muted-foreground">{w.sent.quote}</span>}
            <span className="text-sm leading-5">{w.sent.text}</span>
          </div>
          <p className="text-sm leading-5">{ANSWER}</p>
        </>
      )}
      <Composer w={w} a={a} />
    </div>
  );
}

/** Shared UI: in #launch, hiding Atlas's suggestion with a swipe hides it for you only. */
export function GestureShared({ w, onHide, onShow }: { w: World; onHide: () => void; onShow: () => void }) {
  const uid = useId();
  const swipe = useSwipe("left", onHide, !w.sharedHidden);
  return (
    <Card size="sm" data-pattern="gesture-input" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 members</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-sm leading-5"><span className="font-medium">Jordan Lee</span> · Is the EU fix still on for Tuesday?</p>
        <div data-shared-row tabIndex={-1} className="outline-offset-2">
          {w.sharedHidden ? (
            <p className="flex flex-wrap items-center gap-2 text-xs leading-4 text-muted-foreground">
              Atlas&apos;s reply is hidden for you only. Everyone else still sees it.
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="show" onClick={onShow}><RotateCcw aria-hidden />Show it</Button>
            </p>
          ) : (
            <div {...swipe.handlers} className="flex touch-pan-y flex-col gap-1 rounded-lg bg-muted/40 p-2 transition-transform motion-reduce:transition-none" style={{ transform: `translateX(${swipe.dx}px)` }}>
              <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><AgentMark agent={AGENTS.atlas} />Atlas<Badge variant="secondary">AI</Badge></p>
              <p className="text-sm leading-5">Yes. Priya&apos;s fix is due Tuesday, and the tests passed last night.</p>
              <Button type="button" size="sm" variant="ghost" className="h-7 self-start px-2 text-xs" data-action="hide-shared" onClick={onHide}>Hide for me</Button>
            </div>
          )}
        </div>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">In a channel, a swipe or tap changes only what you see. Nothing is deleted for others, and nothing is sent.</p>
    </Card>
  );
}

/** Settings panel: which gestures are on, hints, and what a gesture can never do. */
export function GestureSettings({ w, onSwipe, onSelect, onHints }: { w: World; onSwipe: (v: boolean) => void; onSelect: (v: boolean) => void; onHints: (v: boolean) => void }) {
  const uid = useId();
  const row = (id: string, label: string, help: string, on: boolean, set: (v: boolean) => void, key: string, first = false) => (
    <div className={`flex items-start justify-between gap-3 ${first ? "" : "border-t pt-3"}`}>
      <label htmlFor={`${uid}-${id}`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">{label}</span><span className="text-xs leading-4 text-muted-foreground">{help}</span></label>
      <Switch id={`${uid}-${id}`} data-setting={key} checked={on} onCheckedChange={set} />
    </div>
  );
  return (
    <Card size="sm" data-pattern="gesture-input" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Gestures</p>
      {row("s", "Swipe a message to quote it", "Swipe right on any message. The quote button does the same.", w.swipeReply, onSwipe, "swipe", true)}
      {row("t", "Select text to ask about it", "Shows Ask about this and Copy on a selection.", w.selectAsk, onSelect, "select")}
      {row("h", "Show gesture tips", "One short tip, once, where a gesture works.", w.hints, onHints, "hints")}
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Gestures never send or delete</span><span className="text-xs leading-4 text-muted-foreground">A swipe only quotes or hides, and hiding can be undone.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
