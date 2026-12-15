"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { VisualEditingChat, VisualEditingSettings, VisualEditingShared, type Acts } from "./VisualEditing";
import {
  ASKED, ASKED_TEXT, ATLAS, EDITED, PAGE_NAME, REWRITE, SECTIONS, START, TEXTS, changes, colourOf, isSection, labelOf, move,
  type Doc, type World,
} from "./model";

// Visual Editing's live preview on v6 (shadcn/ui). Chat: Maya asked Atlas for a one-page Northwind
// renewal page; it opens in the chat with Preview / Code and Edit, as Claude's artifacts and design
// tools' visual edit modes do. In Edit, a click selects an element (a second click edits its text in
// place); a bar offers Size or Spacing on a slider, the button's Colour, Move up / Move down for a
// section (or drag its handle, or Alt+Arrow keys), and Ask Atlas, which attaches only that element to
// the prompt box. Every direct edit shows at once with no AI round-trip; edited elements are marked,
// the changes are listed with Undo, Redo and Reset to Atlas's version, and the code follows every edit.
// Shared UI: the page as #northwind-renewal sees it, with Maya's and Atlas's versions to compare.
// Settings panel: hover outlines, what Ask Atlas sends, and whether Atlas is told about the edits. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Generated", "Edit mode", "Selected", "Edited", "Asked Atlas", "Code"] as const;
type State = (typeof STATES)[number];

const stateOf = (w: World): State => {
  if (w.tab === "code") return "Code";
  if (w.asked?.el && w.doc.atlas.length) return "Asked Atlas";
  if (changes(w.doc).length) return "Edited";
  if (w.sel) return "Selected";
  return w.edit ? "Edit mode" : "Generated";
};

export function VisualEditingPreview({ name }: { name: string }) {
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

  // one undo step per edit; a slider's drag (same element, same property) is one step, not fifty
  const lastKey = useRef<string | null>(null);
  const commit = (doc: Doc, key: string, extra: Partial<World> = {}) => {
    const same = lastKey.current === key;
    lastKey.current = key;
    setW((x) => ({ ...x, ...extra, doc, past: same ? x.past : [...x.past, x.doc], future: [] }));
  };

  const chip = (s: string) => {
    lastKey.current = null;
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    const edited = { doc: EDITED.doc, past: EDITED.past };
    const next: Record<State, World> = {
      Generated: base,
      "Edit mode": { ...base, edit: true },
      Selected: { ...base, edit: true, sel: "headline" },
      Edited: { ...base, edit: true, ...edited },
      "Asked Atlas": { ...base, edit: true, sel: "sub", doc: ASKED, past: [...EDITED.past, EDITED.doc], asked: { el: "sub", text: ASKED_TEXT, kept: changes(EDITED.doc).length } },
      Code: { ...base, edit: true, tab: "code", sel: "headline", ...edited },
    };
    setW(next[s as State]);
  };

  const a: Acts = {
    onEdit: (on) => {
      lastKey.current = null;
      set({ edit: on, sel: on ? w.sel : null });
      setAnnounce(on ? "Edit is on. Select an element on the page to change it." : "Edit is off.");
    },
    onTab: (t) => {
      set({ tab: t });
      setAnnounce(t === "code" ? `Code. ${changes(w.doc).length ? "Changed lines are marked." : "Same as Atlas's version."}` : "Preview.");
    },
    onSelect: (id) => {
      lastKey.current = null;
      set({ sel: id });
      setAnnounce(id ? `${labelOf(id)} selected.${isSection(id) ? " Drag it, or press Alt with an arrow key, to move it." : " Press Enter again to change its text."}` : "Nothing selected.");
    },
    onText: (id, v) => {
      commit({ ...w.doc, text: { ...w.doc.text, [id]: v }, atlas: w.doc.atlas.filter((x) => x !== id) }, `${id}-text-${Date.now()}`);
      setAnnounce(`${TEXTS[id].label} changed. No AI was used.`);
    },
    onSize: (id, px) => { commit({ ...w.doc, size: { ...w.doc.size, [id]: px } }, `${id}-size`); setAnnounce(`${TEXTS[id].label}: ${px} px.`); },
    onColour: (c) => { commit({ ...w.doc, colour: c }, `colour-${Date.now()}`); setAnnounce(`Button colour: ${colourOf(c).label}.`); },
    onSpace: (s, px) => { commit({ ...w.doc, space: { ...w.doc.space, [s]: px } }, `${s}-space`); setAnnounce(`${SECTIONS[s].label} spacing: ${px} px.`); },
    onMove: (s, to, how) => {
      const doc = move(w.doc, s, to);
      commit(doc, `move-${Date.now()}`, { sel: s });
      if (how === "button") want.current = to === 0 ? "[data-action=move-down]" : to === doc.order.length - 1 ? "[data-action=move-up]" : null;
      else want.current = `[data-handle=${s}]`;
      setAnnounce(`${SECTIONS[s].label} moved to position ${to + 1} of ${doc.order.length}.`);
    },
    onUndo: () => {
      lastKey.current = null;
      const prev = w.past[w.past.length - 1];
      if (!prev) return;
      if (w.past.length === 1) want.current = "[data-action=redo]";
      setW((x) => ({ ...x, doc: prev, past: x.past.slice(0, -1), future: [x.doc, ...x.future] }));
      setAnnounce(`Undone. ${changes(prev).length} changes to Atlas's version.`);
    },
    onRedo: () => {
      lastKey.current = null;
      const next = w.future[0];
      if (!next) return;
      if (w.future.length === 1) want.current = "[data-action=undo]";
      setW((x) => ({ ...x, doc: next, past: [...x.past, x.doc], future: x.future.slice(1) }));
      setAnnounce(`Redone. ${changes(next).length} changes to Atlas's version.`);
    },
    onReset: () => {
      const n = changes(w.doc).length;
      want.current = "[data-action=undo]";
      commit(ATLAS, `reset-${Date.now()}`);
      setAnnounce(`Reset to Atlas's version. Undo brings back your ${n} ${n === 1 ? "change" : "changes"}.`);
    },
    onAsk: (id) => {
      want.current = "[data-composer]";
      set({ ask: id });
      setAnnounce(`${TEXTS[id].label} attached to your message. ${w.settings.scope === "element" ? "Only this element is sent." : "The whole page is sent with it marked."}`);
    },
    onClearAsk: () => { want.current = "[data-composer]"; set({ ask: null }); setAnnounce("Removed from your message."); },
    onSend: (text) => {
      want.current = "[data-answer]";
      lastKey.current = null;
      const el = w.ask;
      if (!el) { set({ asked: { el: null, text, kept: 0 } }); setAnnounce("Atlas asked which part to change."); return; }
      const kept = changes(w.doc).filter((c) => c.by === "you" && c.el !== el).length;
      const doc: Doc = { ...w.doc, text: { ...w.doc.text, [el]: REWRITE[el] }, atlas: [...w.doc.atlas.filter((x) => x !== el), el] };
      setW((x) => ({ ...x, doc, past: [...x.past, x.doc], future: [], ask: null, sel: el, asked: { el, text: text || ASKED_TEXT, kept } }));
      setAnnounce(`Atlas changed only the ${TEXTS[el].label.toLowerCase()}: ${REWRITE[el]}`);
    },
  };

  const list = changes(w.doc);
  const signal = {
    type: "visual-editing",
    state: stateOf(w),
    artifact: PAGE_NAME,
    view: w.tab,
    edit_mode: w.edit,
    selected: w.sel ? { element: w.sel, label: labelOf(w.sel), kind: isSection(w.sel) ? "section" : w.sel === "cta" ? "button" : "text" } : null,
    direct_edits: { apply: "instantly, on the page and in the code", ai_round_trip: false },
    changes: list.map((c) => ({ element: c.el, change: c.text, by: c.by === "you" ? "Maya (direct edit)" : "Atlas (asked about this element)" })),
    history: { undo_steps: w.past.length, redo_steps: w.future.length, can_reset_to_atlas: list.length > 0 },
    prompt_attachment: w.ask ? { element: w.ask, sends: w.settings.scope === "element" ? "this element only" : "whole page, element marked" } : null,
    last_ask: w.asked?.el ? { element: w.asked.el, message: w.asked.text, atlas_changed: [w.asked.el], edits_kept: w.asked.kept } : null,
    page: { order: w.doc.order, button_colour: colourOf(w.doc.colour).label, sizes_px: w.doc.size, spacing_px: w.doc.space },
    settings: { outline_on_hover: w.settings.outlines, ask_sends: w.settings.scope === "element" ? "only that element" : "whole page", tell_atlas_about_edits: w.settings.tellAtlas },
    shared: { channel: "#northwind-renewal", viewer: "Jordan Lee", can_edit: false, showing: w.shared.show === "maya" ? "Maya's version" : "Atlas's version" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={620}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <VisualEditingChat w={w} a={a} />}
        {place === "Shared UI" && (
          <VisualEditingShared w={w} onShow={(v) => { set({ shared: { show: v } }); setAnnounce(v === "atlas" ? "Showing Atlas's version." : "Showing Maya's version."); }} />
        )}
        {place === "Settings panel" && (
          <VisualEditingSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.outlines !== undefined) setAnnounce(p.outlines ? "Elements are outlined on hover." : "No outlines on hover.");
            if (p.scope) setAnnounce(p.scope === "element" ? "Ask Atlas sends only the selected element." : "Ask Atlas sends the whole page, with the element marked.");
            if (p.tellAtlas !== undefined) setAnnounce(p.tellAtlas ? "Atlas is told about your edits." : "Atlas isn't told about your edits.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="visual-editing" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
