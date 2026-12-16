"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { AutoFillChat, AutoFillSettings, AutoFillShared, type Acts } from "./AutoFill";
import { CLOSE_EMAIL, FIELDS, SAVED_AT, START, TYPED_AMOUNT, field, fill, pending, ready, type Cell, type FieldId, type World } from "./model";

// Auto-fill's live preview on v6 (shadcn/ui). Chat: Maya has Salesforce's "New opportunity: Renewal"
// open and asks Atlas to fill it for Northwind from this week's call, as she would ask ChatGPT agent or
// Claude in Chrome. Atlas puts each value in greyed and marked as its suggestion, with the source on
// hover or focus; she accepts all, accepts or edits one, or clears one. Close date stays empty with a
// short question (14 Feb or end of quarter?); payment details and the signature are never filled; a
// field she typed first is kept, with the call's value offered beside it; nothing is saved until she
// presses Save. The prompt box's "Fill from" menu adds Dana's emails, which settle the close date.
// Shared UI: the saved record as Jordan Lee sees it, with who entered what. Settings panel: what Atlas
// does when unsure, how sources show, and what it never fills or saves. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Suggested", "Typed by you", "Reviewing", "Ready to save", "Saved"] as const;
type State = (typeof STATES)[number];

const reviewed = (w: World) => FIELDS.some((f) => ["accepted", "edited", "cleared"].includes(w.cells[f.id].status)) || (w.cells.close.status === "typed" && !!w.cells.close.value);
const stateOf = (w: World): State =>
  w.saved ? "Saved" : !w.sent ? "Asking" : ready(w) ? "Ready to save" : reviewed(w) ? "Reviewing" : w.reply?.kept.length ? "Typed by you" : "Suggested";

const accept = (c: Cell): Cell => (c.status === "suggested" ? { ...c, status: "accepted" } : c);
const clear = (c: Cell): Cell => (c.status === "suggested" ? { ...c, value: "", status: "cleared" } : c);

export function AutoFillPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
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

  // a state as it first appears: the sources, settings and shared view carry over
  const sent = (cells: World["cells"]): World => {
    const r = fill(cells, w.sources.email);
    return { ...START, sources: w.sources, settings: w.settings, shared: w.shared, sent: true, cells: r.cells, reply: { filled: r.filled, kept: r.kept, asked: r.asked } };
  };
  const chip = (s: State) => {
    const base = START.cells;
    if (s === "Asking") { setW({ ...START, sources: w.sources, settings: w.settings, shared: w.shared }); return; }
    if (s === "Suggested") { setW(sent(base)); return; }
    if (s === "Typed by you") { setW(sent({ ...base, amount: { value: TYPED_AMOUNT, status: "typed" } })); return; }
    const x = sent(base);
    const c = { ...x.cells };
    if (s === "Reviewing") {
      c.name = accept(c.name); c.stage = accept(c.stage);
      c.seats = { ...c.seats, value: "100", status: "edited" };
      c.next = clear(c.next);
      setW({ ...x, cells: c });
      return;
    }
    for (const f of FIELDS) c[f.id] = accept(c[f.id]);
    if (!c.close.value) c.close = { value: "14 Feb 2027", status: "typed" };
    setW({ ...x, cells: c, saved: s === "Saved" });
  };

  const cell = (id: FieldId, c: Cell) => setW((x) => ({ ...x, cells: { ...x.cells, [id]: c } }));
  const left = (cells: World["cells"]) => FIELDS.filter((f) => cells[f.id].status === "suggested").length;

  const a: Acts = {
    onSend: () => {
      const n = sent(w.cells);
      want.current = "[data-fill-bar]";
      setW(n);
      const kept = n.reply!.kept.map((id) => field(id).label);
      setAnnounce(`Atlas suggested ${n.reply!.filled} values, greyed until you accept them.${kept.length ? ` It left ${kept.join(" and ")} as you typed.` : ""}${n.reply!.asked ? (w.settings.ask ? " Close date is empty, with a question." : " Close date is empty.") : ""} Nothing is saved.`);
    },
    onEmail: (v) => {
      const c = w.cells.close;
      if (v && w.sent && !w.saved && c.status === "empty") {
        set({ sources: { email: v }, cells: { ...w.cells, close: { value: CLOSE_EMAIL.value, status: "suggested", suggested: CLOSE_EMAIL.value, source: CLOSE_EMAIL.source } } });
        setAnnounce(`Atlas read Dana's emails and suggested ${CLOSE_EMAIL.value} for Close date.`);
        return;
      }
      set({ sources: { email: v } });
      setAnnounce(v ? "Atlas can also read your emails with Dana." : "Atlas fills from the call only.");
    },
    onType: (id, v) => {
      const c = w.cells[id];
      if (w.saved) return;
      const from = c.status === "suggested" || c.status === "accepted" || c.status === "edited";
      cell(id, from ? { ...c, value: v, status: "edited" } : { value: v, status: v || w.sent ? "typed" : "empty" });
    },
    onAccept: (id) => {
      want.current = `[data-field=${id}] input`;
      const cells = { ...w.cells, [id]: accept(w.cells[id]) };
      set({ cells });
      setAnnounce(`Accepted ${field(id).label}: ${w.cells[id].value}. ${left(cells) ? `${left(cells)} suggestions left.` : "No suggestions left."}`);
    },
    onClear: (id) => {
      want.current = `[data-field=${id}] input`;
      const cells = { ...w.cells, [id]: clear(w.cells[id]) };
      set({ cells });
      setAnnounce(`Cleared Atlas's suggestion for ${field(id).label}. The field is empty.`);
    },
    onAcceptAll: () => {
      const cells = { ...w.cells };
      const n = left(cells);
      for (const f of FIELDS) cells[f.id] = accept(cells[f.id]);
      want.current = cells.close.value ? "[data-action=save]" : "[data-field=close] input";
      set({ cells });
      setAnnounce(`Accepted ${n} suggestions.${cells.close.value ? " Ready to save." : " Close date still needs a date."}`);
    },
    onClearAll: () => {
      const cells = { ...w.cells };
      const n = left(cells);
      for (const f of FIELDS) cells[f.id] = clear(cells[f.id]);
      want.current = "[data-fill-bar]";
      set({ cells });
      setAnnounce(`Cleared ${n} suggestions. Fields you typed are unchanged.`);
    },
    onAnswer: (v) => {
      want.current = "[data-field=close] input";
      cell("close", { value: v, status: "typed" });
      setAnnounce(`Close date: ${v}.`);
    },
    onUseCall: (id) => {
      want.current = `[data-field=${id}] input`;
      const f = field(id);
      if (f.kind !== "suggest") return;
      cell(id, { value: f.suggest, status: "accepted", suggested: f.suggest, source: f.source });
      setAnnounce(`${f.label} changed to ${f.suggest}, from the 3 Dec call.`);
    },
    onSave: () => {
      want.current = "[data-saved]";
      set({ saved: true });
      setAnnounce(`Saved by you at ${SAVED_AT}. Payment details and signature are still empty.`);
    },
  };

  const signal = {
    type: "auto-fill",
    state: stateOf(w),
    form: { app: "Salesforce", title: "New opportunity: Renewal", account: "Northwind Traders" },
    request: { sent: w.sent, sources: ["3 Dec call (Gong)", "Northwind in Salesforce", ...(w.sources.email ? ["emails with Dana (Gmail)"] : [])] },
    fields: FIELDS.map((f) => {
      const c = w.cells[f.id];
      return {
        field: f.label, value: c.value || null, status: f.kind === "sensitive" && !c.value ? "never_filled" : c.status,
        by: c.status === "suggested" ? "atlas (not accepted)" : c.status === "accepted" ? "you, from atlas" : c.status === "edited" ? "you, edited from atlas" : c.value ? "you" : null,
        source: c.source ?? null,
        ...(f.kind === "ask" && w.sent && !c.value && w.reply?.asked && w.settings.ask ? { question: f.question, options: f.options } : {}),
      };
    }),
    pending: pending(w).map((id) => field(id).label),
    typed_by_you_kept: w.reply?.kept.map((id) => field(id).label) ?? [],
    never_filled: FIELDS.filter((f) => f.kind === "sensitive").map((f) => f.label),
    save: { ready: ready(w), saved: w.saved, by: w.saved ? "you" : null, auto_submit: false },
    settings: { when_unsure: w.settings.ask ? "leave empty and ask" : "leave empty", show_source: w.settings.showSource === "always" ? "always" : "on hover or focus", typed_fields: "never overwritten", payment_and_signatures: "never filled" },
    shared: { app: "Salesforce", viewer: "Jordan Lee", visible: w.saved, showing_who_entered_what: w.shared.history },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <AutoFillChat key={w.sent ? "sent" : "asking"} w={w} a={a} />}
        {place === "Shared UI" && (
          <AutoFillShared w={w} onHistory={(v) => { set({ shared: { history: v } }); setAnnounce(v ? "Showing who entered each value." : "Hiding who entered each value."); }} />
        )}
        {place === "Settings panel" && (
          <AutoFillSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.ask !== undefined) setAnnounce(p.ask ? "When unsure, Atlas leaves the field empty and asks." : "When unsure, Atlas leaves the field empty.");
            if (p.showSource) setAnnounce(p.showSource === "always" ? "Sources show under each field." : "Sources show on hover or focus.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="auto-fill" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
