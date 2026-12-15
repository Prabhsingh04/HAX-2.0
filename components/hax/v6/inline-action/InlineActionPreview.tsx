"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { InlineActionChat, InlineActionSettings, InlineActionShared, type Acts } from "./InlineAction";
import {
  CURSOR_ASK, EXPLAIN, SEGS, SHARED, START, actionLabel, doneLabel, paraOf, resultOf, words,
  type Action, type Seg, type World,
} from "./model";

// Inline Action's live preview on v6 (shadcn/ui). Chat: Atlas has drafted Maya's renewal email to Dana
// in its reply. Selecting text shows a small bar right above it (Improve, Shorten, Explain, Ask Atlas…,
// More), as ChatGPT's canvas and Claude's artifacts do; Cmd/Ctrl+K at the cursor opens a one-line
// prompt there, as Codex and IDE agents do. The result shows in place as removed and added text with
// Accept (Enter), Discard (Esc) and Try again; Accept keeps it with Undo (Cmd/Ctrl+Z). Explain answers
// beside the text and changes nothing; Quote in chat hands the selection to the prompt box.
// Shared UI: #deals, where Jordan explains a line of Maya's posted draft for himself, or suggests a
// shorter one that Maya decides on. Settings panel: the bar on selection, which actions it shows, and
// whether changes wait to be accepted. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Draft", "Text selected", "Ask at cursor", "Change shown", "Explained", "Accepted"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  if (w.ui === "bar") return "Text selected";
  if (w.ui === "ask") return "Ask at cursor";
  if (w.ui === "working") return w.pending?.action === "ask" ? "Ask at cursor" : "Text selected";
  if (w.ui === "diff") return "Change shown";
  if (w.ui === "explain") return "Explained";
  return w.note === "accepted" && w.last ? "Accepted" : "Draft";
};
const n = (from: Seg, to: Seg) => (to - from + 1 === 1 ? "1 sentence" : `${to - from + 1} sentences`);
const WAIT = 900;

export function InlineActionPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);
  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stop, []);

  // a state as it first appears: the settings, the chat and the shared thread carry over
  const chip = (s: string) => {
    stop();
    const b: World = { ...START, settings: w.settings, shared: w.shared, asked: w.asked };
    const short = resultOf("shorten", 1, 1, "", 0).after;
    if (s === "Draft") setW(b);
    else if (s === "Text selected") setW({ ...b, sel: { from: 1, to: 1 }, cursor: 1, ui: "bar" });
    else if (s === "Ask at cursor") setW({ ...b, sel: { from: 4, to: 4 }, cursor: 4, ui: "ask", ask: CURSOR_ASK });
    else if (s === "Change shown") setW({ ...b, sel: { from: 1, to: 1 }, cursor: 1, ui: "diff", proposal: { from: 1, to: 1, action: "shorten", ask: "", attempt: 0, before: [SEGS[1]], after: short, unchanged: false } });
    else if (s === "Explained") setW({ ...b, sel: { from: 3, to: 3 }, cursor: 3, ui: "explain" });
    else {
      const text = [...SEGS]; text[1] = short[0];
      setW({ ...b, text, cursor: 1, note: "accepted", last: { from: 1, to: 1, label: "Shortened", before: [SEGS[1]], after: short } });
    }
  };

  // run an action on the highlighted sentences: a short wait, then the change in place (or made, with Undo)
  const run = (action: Action, ask: string, attempt: number) => {
    const sel = w.sel ?? (w.cursor !== null ? { from: w.cursor, to: w.cursor } : null);
    if (!sel) return;
    stop();
    want.current = "[data-draft]";
    set({ sel, ui: "working", pending: { action, ask, attempt }, proposal: null, note: null });
    setAnnounce(`Atlas is editing ${n(sel.from, sel.to)}: ${actionLabel(action, ask)}. Press Escape to stop.`);
    const apply = w.settings.review === "apply";
    timer.current = window.setTimeout(() => {
      timer.current = null;
      const r = resultOf(action, sel.from, sel.to, ask, attempt);
      want.current = apply ? "[data-draft]" : "[data-change]";
      setW((x) => {
        const before = x.text.slice(sel.from, sel.to + 1);
        if (!apply) return { ...x, ui: "diff", pending: null, proposal: { from: sel.from, to: sel.to, action, ask, attempt, before, after: r.after, unchanged: r.unchanged } };
        if (r.unchanged) return { ...x, ui: "none", sel: null, pending: null, note: "unchanged" };
        const text = [...x.text]; r.after.forEach((t, i) => { text[sel.from + i] = t; });
        return { ...x, text, ui: "none", sel: null, pending: null, cursor: sel.to, note: "accepted", last: { from: sel.from, to: sel.to, label: doneLabel(action, ask), before, after: r.after } };
      });
      if (r.unchanged) setAnnounce("No spelling or grammar issues found. Nothing changed.");
      else if (apply) setAnnounce(`${doneLabel(action, ask)}: ${n(sel.from, sel.to)} changed. Now: ${r.after.join(" ")} Undo is under the draft, or press Control or Command Z.`);
      else setAnnounce(`Atlas suggests: ${r.after.join(" ")} ${words(r.after.join(" "))} words. Enter accepts, Escape discards.`);
    }, WAIT);
  };

  const a: Acts = {
    onSelect: (from, to) => {
      if (w.ui === "working" || w.ui === "diff") return;
      const end = SEGS.findIndex((_, s) => s > from && paraOf(s) !== paraOf(from));
      const last = Math.min(to, end < 0 ? SEGS.length - 1 : end - 1);
      set({ sel: { from, to: last }, cursor: last, ui: w.settings.bar ? "bar" : "none", note: null });
      setAnnounce(w.settings.bar
        ? `Highlighted ${n(from, last)}: ${w.text.slice(from, last + 1).join(" ")} Press Tab for Atlas's actions.`
        : `Highlighted ${n(from, last)}. Press Control or Command K to ask Atlas.`);
    },
    onCursor: (s) => {
      if (w.ui === "working" || w.ui === "diff") return;
      set({ cursor: s, sel: null, ui: "none", note: w.note === "accepted" ? w.note : null });
      setAnnounce(`Cursor at: ${w.text[s]}`);
    },
    onAction: (action, ask = "") => run(action, ask, 0),
    onOpenAsk: () => {
      if (w.ui === "working" || w.ui === "diff") return;
      const c = w.sel ?? { from: w.cursor ?? 0, to: w.cursor ?? 0 };
      want.current = "[data-ask-input]";
      set({ sel: c, cursor: c.to, ui: "ask", ask: "", note: null });
      setAnnounce(`Ask Atlas about ${n(c.from, c.to)}: ${w.text.slice(c.from, c.to + 1).join(" ")}`);
    },
    onAskText: (v) => set({ ask: v }),
    onExplain: () => {
      if (!w.sel) return;
      want.current = "[data-explain]";
      set({ ui: "explain" });
      setAnnounce(`Atlas explains: ${EXPLAIN.slice(w.sel.from, w.sel.to + 1).join(" ")} The draft is unchanged.`);
    },
    onAccept: () => {
      const p = w.proposal;
      if (!p) return;
      if (p.unchanged) { a.onDiscard(); return; }
      const text = [...w.text]; p.after.forEach((t, i) => { text[p.from + i] = t; });
      want.current = "[data-draft]";
      set({ text, ui: "none", sel: null, proposal: null, cursor: p.to, note: "accepted", last: { from: p.from, to: p.to, label: doneLabel(p.action, p.ask), before: p.before, after: p.after } });
      setAnnounce(`Accepted. ${doneLabel(p.action, p.ask)}: ${n(p.from, p.to)} changed. Undo is under the draft, or press Control or Command Z.`);
    },
    onDiscard: () => {
      want.current = "[data-draft]";
      set({ ui: "none", sel: null, proposal: null, note: w.proposal?.unchanged ? null : "discarded" });
      setAnnounce("Discarded. Nothing in the draft changed.");
    },
    onRetry: () => { const p = w.proposal; if (p) run(p.action, p.ask, p.attempt + 1); },
    onUndo: () => {
      const l = w.last;
      if (!l) return;
      const text = [...w.text]; l.before.forEach((t, i) => { text[l.from + i] = t; });
      want.current = "[data-draft]";
      set({ text, last: null, note: "undone", cursor: l.to });
      setAnnounce(`Undone. Back to: ${l.before.join(" ")}`);
    },
    onClose: () => {
      if (w.ui === "diff") { a.onDiscard(); return; }
      stop();
      want.current = "[data-draft]";
      if (w.ui === "working") {
        set({ ui: "none", sel: null, pending: null, note: "stopped" });
        setAnnounce("Stopped. Nothing in the draft changed.");
        return;
      }
      set({ ui: "none", sel: null });
      setAnnounce("Closed.");
    },
    onQuote: () => {
      if (!w.sel) return;
      want.current = "[data-composer]";
      set({ quote: w.sel.from, ui: "none", sel: null });
      setAnnounce(`Quoted in the prompt box: ${w.text[w.sel.from]}`);
    },
    onUnquote: () => { want.current = "[data-composer]"; set({ quote: null }); setAnnounce("Quote removed."); },
    onSendChat: (text) => {
      const q = w.quote;
      const answer = q !== null ? EXPLAIN[q] : "Select any part of the draft to change it in place, or tell me here what to change.";
      want.current = `[data-chat-answer="${w.asked.length}"]`;
      set({ quote: null, asked: [...w.asked, { quote: q !== null ? w.text[q] : "", question: text.trim() || "What's behind this?", answer }] });
      setAnnounce(`Atlas answered: ${answer}`);
    },
  };

  const shared = {
    onExplain: () => {
      if (!w.shared.explained) want.current = "[data-shared-explain]";
      set({ shared: { ...w.shared, explained: !w.shared.explained } });
      setAnnounce(w.shared.explained ? "Explanation closed." : `Only you can see this: ${SHARED.explain}`);
    },
    onSuggest: () => { want.current = "[data-shared-change]"; set({ shared: { ...w.shared, suggest: "shown" } }); setAnnounce(`Your suggestion, not sent yet: ${SHARED.shorter}`); },
    onSend: () => { want.current = "[data-shared-sent]"; set({ shared: { ...w.shared, suggest: "sent" } }); setAnnounce("Suggested to Maya. She accepts or discards it in her draft."); },
    onDiscard: () => { want.current = "[data-action=shared-suggest]"; set({ shared: { ...w.shared, suggest: "none" } }); setAnnounce("Discarded. Nothing was sent."); },
  };

  const p = w.proposal;
  const signal = {
    type: "inline-action",
    state: stateOf(w),
    draft: { title: "Email to Dana", words: words(w.text.join(" ")) + 4, sentences: w.text },
    highlighted: w.sel && w.ui !== "none" ? { sentences: [w.sel.from, w.sel.to], text: w.text.slice(w.sel.from, w.sel.to + 1).join(" ") } : null,
    cursor: w.cursor,
    open: { none: null, bar: "action bar above the selection", ask: "prompt at the cursor", working: "editing", diff: "change in place", explain: "explanation beside the text" }[w.ui],
    inline_prompt: w.ui === "ask" ? w.ask : w.pending?.action === "ask" ? w.pending.ask : null,
    change: w.ui === "diff" && p ? { action: p.action === "ask" ? p.ask : p.action, try: p.attempt + 1, removed: p.before, added: p.after, unchanged: p.unchanged, keys: { Enter: "accept", Escape: "discard" } } : null,
    last_change: w.last && w.note === "accepted" ? { label: w.last.label, sentences: [w.last.from, w.last.to], undo: "Cmd/Ctrl+Z" } : null,
    rest_of_draft: "unchanged",
    quoted_in_prompt_box: w.quote !== null ? w.text[w.quote] : null,
    settings: {
      bar_on_selection: w.settings.bar,
      bar_actions: Object.entries(w.settings.pins).filter(([, v]) => v).map(([k]) => k),
      changes: w.settings.review === "review" ? "show first, accept or discard" : "make it, with Undo",
      ask_at_cursor: "Cmd/Ctrl+K",
    },
    shared: {
      channel: SHARED.channel, viewer: "Jordan Lee", explained_privately: w.shared.explained,
      suggestion: w.shared.suggest === "none" ? null : w.shared.suggest === "shown" ? "drafted, only Jordan sees it" : "sent to Maya to accept or discard",
    },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <InlineActionChat w={w} a={a} />}
        {place === "Shared UI" && <InlineActionShared w={w} {...shared} />}
        {place === "Settings panel" && (
          <InlineActionSettings w={w} onSet={(q) => {
            set({ settings: { ...w.settings, ...q } });
            if (q.bar !== undefined) setAnnounce(q.bar ? "The bar shows when you select text." : "No bar on selection. Control or Command K still asks Atlas.");
            if (q.review) setAnnounce(q.review === "review" ? "Changes show first, to accept or discard." : "Changes are made straight away, with Undo.");
            if (q.pins) setAnnounce(`The bar shows ${Object.values(q.pins).filter(Boolean).length} actions.`);
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="inline-action" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
