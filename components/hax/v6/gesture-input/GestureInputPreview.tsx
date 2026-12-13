"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { GestureChat, GestureSettings, GestureShared, type Acts } from "./GestureInput";
import { ASK, LINES, START, type World } from "./model";

// Gesture Input's live preview on v6 (shadcn/ui). Chat: select part of Atlas's answer (or press the quote
// button beside a line) and “Ask about this” puts it above the box as a quote; on touch, swipe the answer
// right to quote it, or the suggestion left to hide it, with Undo. Shared UI: in #launch, hiding Atlas's
// reply hides it for you only. Settings panel: which gestures are on, tips, and that gestures never send
// or delete. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Ready", "Text selected", "Quoting", "Hidden, with Undo"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.dismissed ? "Hidden, with Undo" : w.quote ? "Quoting" : w.sel ? "Text selected" : "Ready");

export function GestureInputPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);

  const keep = () => ({ swipeReply: w.swipeReply, selectAsk: w.selectAsk, hints: w.hints, hint: w.hint, sharedHidden: w.sharedHidden });
  const chip = (s: State) => {
    window.getSelection()?.removeAllRanges();
    if (s === "Ready") setW({ ...START, ...keep() });
    else if (s === "Text selected") setW({ ...START, ...keep(), sel: "due Tuesday, owned by Priya" });
    else if (s === "Quoting") setW({ ...START, ...keep(), quote: LINES[1], text: ASK });
    else setW({ ...START, ...keep(), dismissed: true });
  };

  const quote = (t: string) => { window.getSelection()?.removeAllRanges(); want.current = "[data-composer]"; set({ quote: t, sel: null }); setAnnounce(`Quoting: ${t} Ask about it in the box.`); };
  const a: Acts = {
    onSelect: (t) => { set({ sel: t }); if (t) setAnnounce("Text selected. Ask about this, or Copy."); },
    onAsk: () => w.sel && quote(w.sel),
    onCopy: () => { void navigator.clipboard?.writeText(w.sel ?? "").catch(() => {}); setAnnounce("Copied."); },
    onQuote: quote,
    onUnquote: () => { want.current = "[data-composer]"; set({ quote: null }); setAnnounce("Quote removed."); },
    onText: (t) => set({ text: t }),
    onSend: () => { want.current = "[data-sent]"; set({ sent: { quote: w.quote, text: w.text.trim() }, quote: null, text: "" }); setAnnounce("Sent."); },
    onDismiss: () => { want.current = "[data-action=undo]"; set({ dismissed: true }); setAnnounce("Suggestion hidden. Undo is next to it."); },
    onUndo: () => { want.current = "[data-action=hide]"; set({ dismissed: false }); setAnnounce("Suggestion back."); },
    onHint: () => { want.current = "[data-composer]"; set({ hint: false }); },
  };

  const signal = {
    type: "gesture_input",
    selection: w.sel,
    quote: w.quote,
    suggestion: w.dismissed ? "hidden_with_undo" : "shown",
    gestures: { swipe_to_quote: w.swipeReply, select_to_ask: w.selectAsk, tips: w.hints },
    button_for_every_gesture: true,
    gestures_can_send_or_delete: false,
    shared: { channel: "#launch", hidden_for: w.sharedHidden ? ["Maya Chen"] : [], others_unaffected: true },
    sent: w.sent,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <GestureChat w={w} a={a} />}
        {place === "Shared UI" && (
          <GestureShared
            w={w}
            onHide={() => { want.current = "[data-action=show]"; set({ sharedHidden: true }); setAnnounce("Hidden for you only. Everyone else still sees it."); }}
            onShow={() => { want.current = "[data-action=hide-shared]"; set({ sharedHidden: false }); setAnnounce("Shown again."); }}
          />
        )}
        {place === "Settings panel" && <GestureSettings w={w} onSwipe={(v) => set({ swipeReply: v })} onSelect={(v) => set({ selectAsk: v, sel: null })} onHints={(v) => set({ hints: v, hint: v })} />}
        {place === "State signal" && (
          <pre data-pattern="gesture-input" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}

