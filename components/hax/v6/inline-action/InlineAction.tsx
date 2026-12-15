"use client";
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import {
  ArrowUp, Check, ChevronDown, FileText, Lightbulb, Lock, MoreHorizontal, Palette, PencilLine, Quote, RefreshCw, Shrink, Sparkle, Square, Users, X,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ACTIONS, ASK_EMAIL, EXPLAIN, EXPLAIN_FROM, INTRO, PARAS, PINS, SEGS, SHARED, SUBJECT, actionLabel, paraOf, words,
  type Action, type Pin, type Seg, type World,
} from "./model";

// Inline Action (shadcn/ui): AI actions right at the text they act on, as ChatGPT's canvas, Claude's
// artifacts and Codex's Cmd/Ctrl+K do it, not in a separate chat turn.
//   · Select text in the draft: a small bar appears above the selection (Improve, Shorten, Explain,
//     Ask Atlas…, and More). Only the selected sentences can change.
//   · Cmd/Ctrl+K at the cursor opens a small prompt right there, for an ask in the person's own words.
//   · The result shows in place as removed and added text, with Accept (Enter), Discard (Esc) and
//     Try again. Accept keeps it, with Undo (Cmd/Ctrl+Z). Explain answers beside the text and changes nothing.
//   · Quote in chat hands the selection to the prompt box, for a longer question.
// Keyboard: Up and Down move the cursor by sentence, Shift with them selects, Tab reaches the bar,
// Esc closes whatever is open.

export type Acts = {
  onSelect: (from: Seg, to: Seg) => void;
  onCursor: (s: Seg) => void;
  onAction: (action: Action, ask?: string) => void;
  onOpenAsk: () => void;
  onAskText: (v: string) => void;
  onExplain: () => void;
  onAccept: () => void;
  onDiscard: () => void;
  onRetry: () => void;
  onUndo: () => void;
  onClose: () => void;
  onQuote: () => void;
  onUnquote: () => void;
  onSendChat: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const PIN_ICON: Record<Pin, typeof Sparkle> = { improve: Sparkle, shorten: Shrink, explain: Lightbulb, warmer: Palette };

/** ⌘ on a Mac, Ctrl elsewhere (read after mount, so the server and the page agree). */
function useMod() {
  const [mac, setMac] = useState(true);
  useEffect(() => { setMac(/Mac|iPhone|iPad/.test(navigator.platform)); }, []);
  return mac ? "⌘" : "Ctrl ";
}

/** The bar above the selection: the pinned actions, Ask Atlas…, and More. */
function ActionBar({ w, a, body, mod }: { w: World; a: Acts; body: RefObject<HTMLDivElement | null>; mod: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [more, setMore] = useState(false);
  const sel = w.sel!;
  useLayoutEffect(() => {
    const measure = () => {
      const seg = body.current?.querySelector(`[data-seg="${sel.from}"]`) as HTMLElement | null;
      const r = seg?.getClientRects()[0];
      if (!r || !body.current || !bar.current) return;
      const c = body.current.getBoundingClientRect();
      const h = bar.current.offsetHeight;
      const top = r.top - c.top - h - 6 >= -12 ? r.top - c.top - h - 6 : r.bottom - c.top + 6;
      setPos({ top, left: Math.max(0, Math.min(r.left - c.left, c.width - bar.current.offsetWidth)) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (body.current) ro.observe(body.current);
    return () => ro.disconnect();
  }, [sel.from, sel.to, body]);
  // arrow keys move along the bar, as in a toolbar
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const items = [...(bar.current?.querySelectorAll<HTMLElement>("[data-bar-item]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    items[(i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length]?.focus();
  };
  const pinned = PINS.filter((p) => w.settings.pins[p.id]);
  const rest = ACTIONS.filter((x) => x.id !== "fix" && !w.settings.pins[x.id as Pin]);
  return (
    <div ref={bar} data-bar role="toolbar" aria-label="Atlas actions for the selected text" onKeyDown={onKey}
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? "visible" : "hidden" }}
      className="absolute z-10 flex items-center gap-0.5 rounded-xl border bg-background p-1 shadow-lg">
      {pinned.map((p) => {
        const Icon = PIN_ICON[p.id];
        return (
          <Button key={p.id} type="button" size="xs" variant="ghost" data-bar-item data-action={p.id} className="h-7 px-2"
            onClick={() => (p.id === "explain" ? a.onExplain() : a.onAction(p.id as Action))}>
            <Icon aria-hidden />{p.id === "warmer" ? "Warmer" : p.label}
          </Button>
        );
      })}
      <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
      <Button type="button" size="xs" variant="ghost" data-bar-item data-action="ask" className="h-7 px-2" aria-keyshortcuts="Meta+K Control+K" onClick={a.onOpenAsk}>
        <PencilLine aria-hidden />Ask Atlas<Kbd className="ml-0.5 h-4 bg-transparent px-0.5">{mod}K</Kbd>
      </Button>
      <FlyoutMenu open={more} onOpenChange={setMore} box={body} side="bottom" width={240} label="More actions" returnFocus={false}
        trigger={<Button type="button" size="icon-xs" variant="ghost" data-bar-item data-action="more" aria-label="More actions" className="size-7"><MoreHorizontal aria-hidden /></Button>}>
        {rest.map((x) => { const Icon = PIN_ICON[x.id as Pin]; return <DropdownMenuItem key={x.id} data-more={x.id} onSelect={() => a.onAction(x.id)}><Icon aria-hidden />{x.label}</DropdownMenuItem>; })}
        {!w.settings.pins.explain && <DropdownMenuItem data-more="explain" onSelect={a.onExplain}><Lightbulb aria-hidden />Explain</DropdownMenuItem>}
        <DropdownMenuItem data-more="fix" onSelect={() => a.onAction("fix")}><Check aria-hidden />Fix spelling and grammar</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem data-more="quote" className="items-start py-1.5" onSelect={a.onQuote}>
          <Quote aria-hidden className="mt-0.5" /><span className="flex flex-col gap-0.5"><span>Quote in chat</span><span data-menu-note className={quiet}>Ask about it in the prompt box instead.</span></span>
        </DropdownMenuItem>
      </FlyoutMenu>
    </div>
  );
}

/** The small prompt at the cursor (Cmd/Ctrl+K): an ask in the person's own words, for these sentences only. */
function AskBox({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const n = w.sel ? w.sel.to - w.sel.from + 1 : 1;
  return (
    <form data-ask onSubmit={(e) => { e.preventDefault(); if (w.ask.trim()) a.onAction("ask", w.ask); }} className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5 rounded-xl border bg-background py-1 pl-2.5 pr-1 shadow-sm [&:has(input:focus-visible)]:outline [&:has(input:focus-visible)]:outline-2 [&:has(input:focus-visible)]:outline-offset-2 [&:has(input:focus-visible)]:outline-[color:var(--foreground)]">
        <PencilLine aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <label htmlFor={`${uid}-q`} className="sr-only">{`Ask Atlas to edit the ${n === 1 ? "highlighted sentence" : `${n} highlighted sentences`}`}</label>
        <input id={`${uid}-q`} data-ask-input value={w.ask} onChange={(e) => a.onAskText(e.target.value)} placeholder="Ask Atlas to edit this…" autoComplete="off"
          className="h-7 min-w-0 flex-1 bg-transparent text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:!outline-none" />
        <Button type="submit" size="icon-xs" className="size-7 rounded-full" aria-label="Ask" data-action="ask-send" disabled={!w.ask.trim()}><ArrowUp aria-hidden /></Button>
      </div>
      <p className={cn(quiet, "flex items-center gap-1 pl-1")}><Kbd>Enter</Kbd> to ask · <Kbd>Esc</Kbd> to close · only the highlighted text changes</p>
    </form>
  );
}

/** Under the change: what it is, and Accept / Discard / Try again. */
function ChangeBar({ w, a }: { w: World; a: Acts }) {
  const p = w.proposal!;
  if (p.unchanged) {
    return (
      <div data-change tabIndex={-1} role="group" aria-label="Nothing to fix" className="flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 outline-offset-2">
        <span className="flex items-center gap-1.5 text-xs leading-4"><Check aria-hidden className="size-3.5" />No spelling or grammar issues here. Nothing changed.</span>
        <Button type="button" size="xs" variant="ghost" className="ml-auto" data-action="discard" onClick={a.onDiscard}>Close</Button>
      </div>
    );
  }
  const before = p.before.join(" ");
  const after = p.after.join(" ");
  const label = `${actionLabel(p.action, p.ask)}: ${words(before)} → ${words(after)} words`;
  return (
    <div data-change tabIndex={-1} role="group" aria-label={`Atlas's change, ${label}. Enter accepts, Escape discards.`}
      onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) { e.preventDefault(); a.onAccept(); } }}
      className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border bg-background px-2.5 py-1.5 shadow-sm outline-offset-2">
      <span className={cn(quiet, "flex min-w-0 items-center gap-1.5")}><Sparkle aria-hidden className="size-3.5 shrink-0" /><span className="truncate">{label}</span>{p.attempt > 0 && <span>· try {p.attempt + 1}</span>}</span>
      <span className="ml-auto flex items-center gap-1">
        <Button type="button" size="xs" data-action="accept" onClick={a.onAccept}>Accept<Kbd className="h-4 bg-primary-foreground/20 px-1 text-primary-foreground">↵</Kbd></Button>
        <Button type="button" size="xs" variant="outline" data-action="discard" onClick={a.onDiscard}>Discard<Kbd className="h-4 px-1">Esc</Kbd></Button>
        <Button type="button" size="xs" variant="ghost" data-action="retry" onClick={a.onRetry}><RefreshCw aria-hidden />Try again</Button>
      </span>
    </div>
  );
}

/** Explain: an answer beside the text, from the account; nothing in the draft changes. */
function ExplainCard({ w, a }: { w: World; a: Acts }) {
  const sel = w.sel!;
  const lines = Array.from({ length: sel.to - sel.from + 1 }, (_, i) => EXPLAIN[sel.from + i]);
  return (
    <div data-explain tabIndex={-1} role="group" aria-label="Atlas explains the highlighted text" className="flex flex-col gap-1.5 rounded-xl border bg-muted/40 px-3 py-2.5 outline-offset-2">
      {lines.map((l) => <p key={l} className="flex items-start gap-1.5 text-sm leading-5"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" /><span>{l}</span></p>)}
      <div className="flex flex-wrap items-center gap-2 pl-[22px]">
        <span className={quiet}>{EXPLAIN_FROM}. The draft is unchanged.</span>
        <Button type="button" size="xs" variant="ghost" className="ml-auto" data-action="close-explain" onClick={a.onClose}>Close<Kbd className="h-4 px-1">Esc</Kbd></Button>
      </div>
    </div>
  );
}

function Working({ a }: { a: Acts }) {
  return (
    <div data-working role="status" className="flex items-center gap-2 px-1 text-xs leading-4 text-muted-foreground">
      <Sparkle aria-hidden className="size-3.5 animate-pulse" />Atlas is editing the highlighted text…
      <Button type="button" size="xs" variant="ghost" className="ml-auto" data-action="stop" onClick={a.onClose}><Square aria-hidden className="fill-current" />Stop<Kbd className="h-4 px-1">Esc</Kbd></Button>
    </div>
  );
}

/** The draft: sentences Atlas can act on, the cursor, the change in place, and the bar. */
function Draft({ w, a }: { w: World; a: Acts }) {
  const body = useRef<HTMLDivElement>(null);
  const uid = useId();
  const mod = useMod();
  const [focused, setFocused] = useState(false);
  const p = w.ui === "diff" ? w.proposal : null;
  const busy = w.ui === "working" || w.ui === "diff";
  const target = p ? paraOf(p.from) : w.sel ? paraOf(w.sel.from) : -1;
  const total = words(w.text.join(" ")) + 4;

  const onMouseUp = () => {
    const s = window.getSelection();
    if (!s || !s.rangeCount) return;
    const segOf = (n: Node | null) => (n instanceof Element ? n : n?.parentElement)?.closest<HTMLElement>("[data-seg]") ?? null;
    const A = segOf(s.anchorNode), F = segOf(s.focusNode);
    if (!A && !F) return;
    if (s.isCollapsed) { a.onCursor(Number(A!.dataset.seg)); return; }
    const x = Number((A ?? F)!.dataset.seg), y = Number((F ?? A)!.dataset.seg);
    s.removeAllRanges();
    a.onSelect(Math.min(x, y), Math.max(x, y));
  };
  // Up/Down move the cursor by sentence; Shift with them selects (only on the draft itself)
  const onDraftKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const down = e.key === "ArrowDown";
    if (e.shiftKey) {
      const c = w.cursor ?? 0;
      const sel = w.sel ?? { from: c, to: c };
      if (!w.sel) a.onSelect(c, c);
      else if (down) a.onSelect(sel.from, Math.min(sel.to + 1, SEGS.length - 1));
      else a.onSelect(sel.from, Math.max(sel.from, sel.to - 1));
      return;
    }
    a.onCursor(w.cursor === null ? 0 : Math.max(0, Math.min(SEGS.length - 1, w.cursor + (down ? 1 : -1))));
  };
  // keys for the whole draft card (not for menus, which sit outside it)
  const onCardKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.currentTarget as HTMLElement).contains(e.target as Node)) return;
    const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === "k") { e.preventDefault(); a.onOpenAsk(); return; }
    if ((e.metaKey || e.ctrlKey) && k === "z" && w.last && w.note === "accepted" && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); a.onUndo(); return; }
    if (e.key === "Escape" && w.ui !== "none") { e.preventDefault(); a.onClose(); return; }
    if (e.key === "Enter" && w.ui === "diff" && (e.target as HTMLElement).matches("[data-draft]")) { e.preventDefault(); a.onAccept(); }
  };

  const seg = (s: Seg) => {
    if (p && s >= p.from && s <= p.to && !p.unchanged) {
      const i = s - p.from;
      return (
        <span data-seg={s}>
          <del className="rounded-sm bg-destructive/10 text-muted-foreground decoration-destructive/70"><span className="sr-only">Removed: </span>{p.before[i]}</del>{" "}
          <ins data-added className="rounded-sm bg-success/10 no-underline"><span className="sr-only">Added: </span>{p.after[i]}</ins>
        </span>
      );
    }
    const selected = !!w.sel && s >= w.sel.from && s <= w.sel.to && w.ui !== "none";
    const fresh = w.note === "accepted" && !!w.last && s >= w.last.from && s <= w.last.to && w.ui === "none";
    const caret = focused && w.cursor === s && w.ui === "none" && !w.sel;
    return (
      <>
        <span data-seg={s} data-selected={selected || undefined}
          className={cn("rounded-sm transition-colors", selected && "bg-primary/15", selected && w.ui === "working" && "animate-pulse", fresh && "bg-success/10")}>
          {selected && <span className="sr-only">Highlighted: </span>}{w.text[s]}
        </span>
        {caret && (
          <>
            <span aria-hidden className="ml-0.5 inline-block h-4 w-px translate-y-[3px] animate-pulse bg-foreground" />
            <button type="button" tabIndex={-1} data-action="cursor-ask" onMouseDown={(e) => e.preventDefault()} onClick={a.onOpenAsk}
              className="ml-1.5 inline-flex translate-y-[-1px] items-center gap-1 rounded-md px-1 text-xs leading-4 text-muted-foreground hover:bg-muted">
              <Kbd className="h-4 px-1">{mod}K</Kbd>Ask Atlas
            </button>
          </>
        )}
      </>
    );
  };

  const block = (pi: number) => {
    if (pi !== target) return null;
    if (w.ui === "ask") return <AskBox w={w} a={a} />;
    if (w.ui === "working") return <Working a={a} />;
    if (w.ui === "diff" && w.proposal) return <ChangeBar w={w} a={a} />;
    if (w.ui === "explain") return <ExplainCard w={w} a={a} />;
    return null;
  };

  return (
    <section data-draft-card aria-labelledby={`${uid}-t`} onKeyDown={onCardKey} className="flex flex-col overflow-hidden rounded-xl border">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <FileText aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">Email to Dana</h3>
        <Badge variant="outline" className="font-normal">Draft</Badge>
        <span className={cn(quiet, "ml-auto tabular-nums")}>{total} words</span>
      </div>
      <div ref={body} className="relative px-4 pb-3 pt-3">
        <div data-draft tabIndex={0} role="group" aria-label="Email draft" aria-describedby={`${uid}-h`} aria-busy={w.ui === "working"}
          onMouseUp={busy ? undefined : onMouseUp} onKeyDown={onDraftKey} onFocus={(e) => { if (e.target === e.currentTarget) setFocused(true); }} onBlur={(e) => { if (e.target === e.currentTarget) setFocused(false); }}
          className="-m-1.5 flex flex-col gap-3 rounded-md p-1.5 text-sm leading-6">
          <p className="font-medium">Subject: {SUBJECT}</p>
          <p>Hi Dana,</p>
          {PARAS.map((para, pi) => (
            <Fragment key={pi}>
              {pi === 1
                ? <ol className="list-decimal pl-5">{para.map((s) => <li key={s}>{seg(s)}</li>)}</ol>
                : <p>{para.map((s, i) => <Fragment key={s}>{i > 0 && " "}{seg(s)}</Fragment>)}</p>}
              {block(pi)}
            </Fragment>
          ))}
          <p>Best,<br />Maya</p>
        </div>
        <p id={`${uid}-h`} className="sr-only">Up and Down move the cursor by sentence. Shift with Up or Down selects. Tab then reaches Atlas&apos;s actions. {mod.trim()}+K asks Atlas at the cursor.</p>
        {w.ui === "bar" && w.sel && w.settings.bar && <ActionBar w={w} a={a} body={body} mod={mod} />}
      </div>
      {w.note && w.ui === "none" && (
        <div data-note className="flex flex-wrap items-center gap-2 border-t px-3 py-2 text-xs leading-4">
          {w.note === "accepted" && w.last && (
            <>
              <span className="flex items-center gap-1.5"><Check aria-hidden className="size-3.5" />{w.last.label}: {w.last.to - w.last.from + 1 === 1 ? "1 sentence" : `${w.last.to - w.last.from + 1} sentences`} changed. The rest of the draft is as it was.</span>
              <Button type="button" size="xs" variant="ghost" className="ml-auto" data-action="undo" onClick={a.onUndo}>Undo<Kbd className="h-4 px-1">{mod}Z</Kbd></Button>
            </>
          )}
          {w.note === "undone" && <span className="text-muted-foreground">Undone. The sentence is back as it was.</span>}
          {w.note === "discarded" && <span className="text-muted-foreground">Discarded. Nothing in the draft changed.</span>}
          {w.note === "stopped" && <span className="text-muted-foreground">Stopped. Nothing in the draft changed.</span>}
          {w.note === "unchanged" && <span className="text-muted-foreground">No spelling or grammar issues found. Nothing changed.</span>}
        </div>
      )}
    </section>
  );
}

const User = ({ children }: { children: ReactNode }) => <div className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</div>;

/** Chat: Atlas's draft in the reply, with its actions at the text; the prompt box below for longer asks. */
export function InlineActionChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const quote = w.quote !== null ? w.text[w.quote] : null;
  return (
    <div data-pattern="inline-action" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={200}
        composer={
          <Composer box={box} value={text} onChange={setText} canSend={quote ? true : undefined}
            onSend={() => { a.onSendChat(text); setText(""); }}
            placeholder={quote ? "Ask about the quote" : "Reply to Atlas"}
            top={quote ? (
              <span data-quote className="flex min-w-0 max-w-full items-center gap-1.5 rounded-lg bg-muted py-0.5 pl-2 pr-0.5 text-xs leading-4">
                <Quote aria-hidden className="size-3.5 shrink-0" /><span className="truncate">{quote}</span>
                <Button type="button" size="icon-xs" variant="ghost" aria-label="Remove the quote" data-action="unquote" onClick={a.onUnquote}><X aria-hidden /></Button>
              </span>
            ) : undefined} />
        }>
        <User>{ASK_EMAIL}</User>
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-6">{INTRO}</p>
          <Draft w={w} a={a} />
        </div>
        {w.asked.map((q, i) => (
          <Fragment key={i}>
            <User>
              <span className="mb-1 flex items-start gap-1.5 border-l-2 pl-2 text-xs leading-4 text-muted-foreground">{q.quote}</span>
              {q.question}
            </User>
            <p data-chat-answer={i} tabIndex={-1} className="text-sm leading-6 outline-offset-2">{q.answer}</p>
          </Fragment>
        ))}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #deals, where Maya posted the draft. Jordan's actions on her text are his alone until he sends a suggestion. */
export function InlineActionShared({ w, onExplain, onSuggest, onSend, onDiscard }: { w: World; onExplain: () => void; onSuggest: () => void; onSend: () => void; onDiscard: () => void }) {
  const uid = useId();
  const s = w.shared;
  return (
    <Card size="sm" data-pattern="inline-action" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel}</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-sm leading-5"><span className="font-medium">Maya Chen</span> <span className={quiet}>10:42</span></p>
        <p className="text-sm leading-5">{SHARED.post}</p>
        <blockquote className="flex flex-col gap-1.5 border-l-2 pl-3 text-sm leading-5">
          <p>
            {SEGS[0]}{" "}
            {s.suggest === "shown" ? (
              <span><del className="rounded-sm bg-destructive/10 text-muted-foreground"><span className="sr-only">Removed: </span>{SHARED.line}</del>{" "}<ins className="rounded-sm bg-success/10 no-underline"><span className="sr-only">Added: </span>{SHARED.shorter}</ins></span>
            ) : <span className="rounded-sm bg-primary/15"><span className="sr-only">Your selection: </span>{SHARED.line}</span>}
          </p>
          <p className="text-muted-foreground">1. {SEGS[2]} 2. {SEGS[3]}</p>
        </blockquote>
        {s.suggest === "none" && (
          <div role="toolbar" aria-label="Atlas actions for your selection" className="flex w-fit items-center gap-0.5 rounded-xl border bg-background p-1 shadow-sm">
            <Button type="button" size="xs" variant="ghost" className="h-7 px-2" data-action="shared-explain" aria-pressed={s.explained} onClick={onExplain}><Lightbulb aria-hidden />Explain</Button>
            <Button type="button" size="xs" variant="ghost" className="h-7 px-2" data-action="shared-suggest" onClick={onSuggest}><Shrink aria-hidden />Suggest a shorter line</Button>
          </div>
        )}
        {s.explained && s.suggest === "none" && (
          <div data-shared-explain tabIndex={-1} className="flex flex-col gap-1 rounded-xl border bg-muted/40 px-3 py-2.5 outline-offset-2">
            <p className="flex items-start gap-1.5 text-sm leading-5"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" />{SHARED.explain}</p>
            <p className={cn(quiet, "flex items-center gap-1 pl-[22px]")}><Lock aria-hidden className="size-3" />Only you can see this. Maya&apos;s message is unchanged.</p>
          </div>
        )}
        {s.suggest === "shown" && (
          <div data-shared-change tabIndex={-1} role="group" aria-label="Your suggested change, not sent yet" className="flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 outline-offset-2">
            <span className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3" />Only you can see this until you send it.</span>
            <span className="ml-auto flex gap-1">
              <Button type="button" size="xs" data-action="shared-send" onClick={onSend}>Suggest to Maya</Button>
              <Button type="button" size="xs" variant="outline" data-action="shared-discard" onClick={onDiscard}>Discard</Button>
            </span>
          </div>
        )}
        {s.suggest === "sent" && (
          <p data-shared-sent tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Suggested to Maya. It shows in her draft as a change to accept or discard. Her text stays as it is until she does.</p>
        )}
      </div>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: the bar on selection, which actions it shows, and whether changes wait to be accepted. */
export function InlineActionSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const mod = useMod();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const count = PINS.filter((p) => w.settings.pins[p.id]).length;
  return (
    <Card ref={box} size="sm" data-pattern="inline-action" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Inline actions</p>
      <label htmlFor={`${uid}-b`} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show actions when I select text</span><span className={quiet}>A small bar above the selection. {mod.trim()}+K at the cursor works either way.</span></span>
        <Switch id={`${uid}-b`} data-setting="bar" checked={w.settings.bar} onCheckedChange={(v) => onSet({ bar: v })} />
      </label>
      <div className={row}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Actions in the bar</span><span className={quiet}>The rest are under More.</span></span>
        <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={240} label="Actions in the bar"
          trigger={<Button type="button" size="sm" variant="outline" data-action="pins" className="shrink-0 gap-1 font-normal">{count} of {PINS.length}<ChevronDown aria-hidden /></Button>}>
          <DropdownMenuLabel>Show in the bar</DropdownMenuLabel>
          {PINS.map((p) => (
            <DropdownMenuSwitchItem key={p.id} data-pin={p.id} checked={w.settings.pins[p.id]} disabled={w.settings.pins[p.id] && count === 1}
              onSelect={(e) => e.preventDefault()} onCheckedChange={(v) => onSet({ pins: { ...w.settings.pins, [p.id]: !!v } })}>
              {p.label}
            </DropdownMenuSwitchItem>
          ))}
        </FlyoutMenu>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-r`} className="text-sm leading-5">When Atlas changes text</p>
        <RadioGroup value={w.settings.review} onValueChange={(v) => onSet({ review: v as World["settings"]["review"] })} aria-labelledby={`${uid}-r`} className="gap-2">
          <label htmlFor={`${uid}-rr`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-rr`} value="review" data-setting="review" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show the change first</span><span className={quiet}>Removed and added text in place, to accept or discard.</span></span></label>
          <label htmlFor={`${uid}-ra`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-ra`} value="apply" data-setting="apply" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Make the change, with Undo</span><span className={quiet}>Quicker for small edits. Undo is under the draft.</span></span></label>
        </RadioGroup>
      </div>
      <div className={row}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Atlas only changes what&apos;s highlighted</span><span className={quiet}>The rest of the draft never moves.</span></span>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
