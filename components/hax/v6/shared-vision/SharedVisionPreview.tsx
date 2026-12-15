"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SharedVisionChat, SharedVisionSettings, SharedVisionShared, type Acts } from "./SharedVision";
import { FIRST, ON_SELECTION, PART, SHARE, START, TITLE, changeLabel, editSelection, editWhole, restore, type Version, type World } from "./model";

// Shared Vision's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for the Northwind renewal email;
// the chat stays a readable column on the left and the email opens in a canvas on the right, the larger
// pane, as Claude's artifacts, ChatGPT's canvas and Codex's diff panel keep both on screen. Selecting
// text in the canvas shows Ask Atlas; the selection goes into the prompt box as a quote and the next
// message changes only that part. Each edit is a version: the canvas shows removed and added text, and
// the reply that made it carries a card that opens it; a version picker (v2 ▾) and arrows step back,
// Restore adds a version, Preview / Code switches to the Markdown (or the diff), and a shortcuts menu
// edits the whole email. The canvas closes to the cards in the chat and opens again from them. Shared
// UI: #deals, where Maya shared the canvas but not her chat. Settings panel: when the canvas opens, its
// width, and highlighting edits. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Side by side", "Text selected", "Edit shown", "Earlier version", "Canvas closed"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.open ? "Canvas closed" : w.viewing < w.versions.length ? "Earlier version" : w.selection ? "Text selected" : w.versions.length > 1 && w.changes ? "Edit shown" : "Side by side";

export function SharedVisionPreview({ name }: { name: string }) {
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

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    const v2 = editSelection(FIRST, "opt2", ON_SELECTION.opt2.ask);
    if (s === "Side by side") setW(base);
    else if (s === "Text selected") setW({ ...base, selection: { id: "opt2", attached: true }, draft: ON_SELECTION.opt2.ask });
    else if (s === "Edit shown") setW({ ...base, versions: [FIRST, v2], viewing: 2, changes: true });
    else if (s === "Earlier version") setW({ ...base, versions: [FIRST, v2], viewing: 1 });
    else setW({ ...base, versions: [FIRST, v2], viewing: 2, open: false });
  };

  const latest = w.versions[w.versions.length - 1];
  const opens = w.open || w.settings.openWhen === "long";

  // a new version: on show in the canvas (opened, if Settings says so), its changes highlighted, the reply focused
  const add = (v: Version, say: string) => {
    want.current = "[data-reply-latest]";
    setW((x) => ({
      ...x, versions: [...x.versions, v], viewing: v.n, selection: null, draft: "",
      changes: x.settings.highlight && v.changed.length > 0, open: x.open || x.settings.openWhen === "long",
    }));
    setAnnounce(`${say} v${v.n} ${opens ? "is in the canvas" : "is ready; open it from its card"}.`);
  };

  const a: Acts = {
    onSelect: (id) => {
      set({ selection: id ? { id, attached: false } : null });
      if (id) setAnnounce(`Selected the ${PART[id]}. Ask Atlas is above it.`);
    },
    onAttach: () => {
      if (!w.selection) return;
      want.current = "[data-composer]";
      set({ selection: { ...w.selection, attached: true }, draft: w.draft || ON_SELECTION[w.selection.id].ask });
      setAnnounce(`The selected ${PART[w.selection.id]} is in the prompt box. Your next message changes only that part.`);
    },
    onDetach: () => { want.current = "[data-composer]"; set({ selection: null }); setAnnounce("Selection removed. Your next message is about the whole email."); },
    onDraft: (v) => set({ draft: v }),
    onSend: () => {
      const ask = w.draft.trim();
      if (w.selection?.attached) { const id = w.selection.id; add(editSelection(latest, id, ask), `Atlas changed only the ${PART[id]}.`); return; }
      const shorter = editWhole(latest, "shorter");
      const v = shorter.changed.length ? editWhole(latest, "shorter", ask) : editWhole(latest, "polish", ask);
      add(v, v.changed.length ? `Atlas edited the email: ${changeLabel(v).toLowerCase()}.` : "Atlas found nothing to change.");
    },
    onShortcut: (s) => { const v = editWhole(latest, s); add(v, `${v.note}: Atlas ${changeLabel(v).toLowerCase()}.`); },
    onView: (v) => { set({ view: v }); setAnnounce(v === "code" ? "Showing the email as Markdown." : "Showing the preview."); },
    onChanges: (v) => { set({ changes: v }); setAnnounce(v ? `Showing what v${w.viewing} changed from v${w.viewing - 1}.` : "Changes hidden."); },
    onVersion: (n, from) => {
      if (from === "chat" || from === "back") want.current = "[data-canvas-title]";
      // an arrow that becomes disabled hands focus to the other one
      if (from === "arrows" && (n === 1 || n === w.versions.length)) want.current = n === 1 ? "[data-action=next]" : "[data-action=prev]";
      set({ viewing: n, open: true, selection: n === w.versions.length ? w.selection : null });
      const v = w.versions[n - 1];
      setAnnounce(`${from === "chat" && !w.open ? "Canvas opened. " : ""}Showing v${n} of ${w.versions.length}: ${changeLabel(v)}.`);
    },
    onRestore: () => {
      const from = w.versions[w.viewing - 1];
      want.current = "[data-canvas-title]";
      const v = restore(latest, from);
      setW((x) => ({ ...x, versions: [...x.versions, v], viewing: v.n, changes: x.settings.highlight && v.changed.length > 0, selection: null }));
      setAnnounce(`Restored v${from.n} as v${v.n}. The versions in between are kept.`);
    },
    onOpen: (v) => {
      want.current = v ? "[data-canvas-title]" : `[data-version-link="${w.viewing}"]`;
      set({ open: v });
      setAnnounce(v ? `Canvas open beside the chat, showing v${w.viewing}.` : "Canvas closed. Each reply's card opens it again.");
    },
  };

  const cur = w.versions[w.viewing - 1];
  const signal = {
    type: "shared-vision",
    state: stateOf(w),
    layout: { chat: "visible", canvas: w.open ? "open beside the chat" : "closed (each reply's card opens it)", split: w.settings.split === "wide" ? "canvas wider; chat a 300px column" : "even" },
    canvas: {
      title: TITLE, latest: latest.n, viewing: cur.n, view: w.view, show_changes: w.changes && cur.n > 1,
      changed_from_previous: cur.changed,
      selection: w.selection ? { part: w.selection.id, text: latest.doc[w.selection.id], scopes_next_message: w.selection.attached } : null,
    },
    versions: w.versions.map((v) => ({ v: v.n, made_by: v.kind === "restore" ? "you (restore)" : "Atlas", asked: v.ask, scope: v.scope, changed: v.changed, linked_from: `reply ${v.n} in the chat` })),
    next_message: w.selection?.attached ? { edits_only: w.selection.id } : { edits: "whole email" },
    settings: { open_canvas: w.settings.openWhen === "long" ? "when Atlas writes or edits" : "only when opened", width: w.settings.split, highlight_edits: w.settings.highlight, selection_edits_only_selection: true, versions_kept: true },
    shared: { channel: SHARE.channel, viewer: "Jordan Lee", sees: `canvas v${latest.n}, read only`, chat_shared: false, opened: w.shared.opened, copied: w.shared.copied },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={880}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <SharedVisionChat w={w} a={a} />}
        {place === "Shared UI" && (
          <div className="mx-auto w-full max-w-[600px]">
            <SharedVisionShared w={w}
              onOpen={() => { const o = !w.shared.opened; if (o) want.current = "[data-shared-canvas]"; set({ shared: { ...w.shared, opened: o } }); setAnnounce(o ? `Opened ${TITLE}, v${latest.n}, read only.` : "Canvas closed."); }}
              onCopy={() => { want.current = "[data-shared-copied]"; set({ shared: { ...w.shared, copied: true } }); setAnnounce("Copied to a new chat of yours. Maya's canvas is unchanged."); }} />
          </div>
        )}
        {place === "Settings panel" && (
          <div className="mx-auto w-full max-w-[600px]">
            <SharedVisionSettings w={w} onSet={(p) => {
              set({ settings: { ...w.settings, ...p } });
              if (p.openWhen) setAnnounce(p.openWhen === "long" ? "The canvas opens when Atlas writes or edits." : "The canvas opens only from the chat.");
              if (p.split) setAnnounce(p.split === "wide" ? "Canvas wider than the chat." : "Chat and canvas split evenly.");
              if (p.highlight !== undefined) setAnnounce(p.highlight ? "Atlas's edits are highlighted." : "Atlas's edits aren't highlighted; Show changes still shows them.");
            }} />
          </div>
        )}
        {place === "State signal" && (
          <pre data-pattern="shared-vision" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
