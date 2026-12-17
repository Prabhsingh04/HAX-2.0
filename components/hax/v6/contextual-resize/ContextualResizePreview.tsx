"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ContextualResizeChat, ContextualResizeSettings, ContextualResizeShared, type Acts } from "./ContextualResize";
import { META, OFFER, REASON, SHARE, START, TITLE, sizeLabel, type World } from "./model";

// Contextual Resize's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for the Northwind renewal
// proposal; as it turns into a long document, Atlas offers to open it side by side and says why (it's
// long, and she opened her last 3 that way), as ChatGPT opens canvas and Claude opens an artifact
// beside the chat. Opened, the panel carries a one-line reason with Undo and Always do this; if she
// chose Always, Atlas opens it itself, with the reason, Undo and Ask me next time. The divider drags
// (snapping to 1/3, 1/2, 2/3) and takes arrow keys, Home, End and Enter; a width menu in the panel's
// header does the same and has Full width; Collapse folds the panel into a card in the chat that opens
// again at the remembered width. On a narrow window the panel is full screen, with Back. Shared UI:
// Jordan opens the proposal Maya shared in #deals in his own layout. Settings panel: what happens with
// long documents, and the remembered width. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Offered", "Side by side", "Opened for you", "Full width", "Collapsed", "Narrow window"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.narrow ? "Narrow window" : w.layout === "inline" ? "Offered" : w.layout === "chip" ? "Collapsed" : w.layout === "full" ? "Full width" : w.by === "atlas" ? "Opened for you" : "Side by side";

export function ContextualResizePreview({ name }: { name: string }) {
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

  const opensAt = (x: World) => (x.settings.rememberSize ? x.size : 50);

  const chip = (s: State) => {
    const base: World = { ...START, size: w.size, settings: { ...w.settings, longDocs: w.settings.longDocs === "always" ? "ask" : w.settings.longDocs }, shared: w.shared };
    const open: World = { ...base, layout: "split", offer: false, by: "person", reason: true, size: opensAt(w) };
    if (s === "Offered") setW({ ...base, settings: { ...base.settings, longDocs: "ask" } });
    else if (s === "Side by side") setW(open);
    else if (s === "Opened for you") setW({ ...open, by: "atlas", settings: { ...base.settings, longDocs: "always" } });
    else if (s === "Full width") setW({ ...open, layout: "full", reason: false });
    else if (s === "Collapsed") setW({ ...open, layout: "chip", reason: false });
    else setW({ ...open, narrow: true });
  };

  const a: Acts = {
    onOpen: () => {
      const fromOffer = w.layout === "inline" && w.offer;
      want.current = "[data-panel-title]";
      set({ layout: "split", offer: false, by: "person", reason: fromOffer || w.narrow, size: opensAt(w), remembered: false });
      setAnnounce(w.narrow ? `Opened ${TITLE} full screen. Back returns to the chat.` : `Opened ${TITLE} beside the chat, at ${sizeLabel(opensAt(w))} of the window. Drag the divider, or use the arrow keys on it, to resize.`);
    },
    onKeep: () => {
      want.current = "[data-action=open-inline]";
      set({ offer: false });
      setAnnounce("Kept in the chat. Atlas won't ask again here.");
    },
    onUndo: () => {
      want.current = "[data-inline-doc]";
      set({ layout: "inline", offer: false, by: null, reason: false, remembered: false });
      setAnnounce("Undone. The proposal is back in the reply.");
    },
    onAlways: () => {
      want.current = "[data-remembered]";
      set({ remembered: true, settings: { ...w.settings, longDocs: "always" } });
      setAnnounce("Long documents will open side by side from now on.");
    },
    onAskMe: () => {
      want.current = "[data-panel-title]";
      set({ reason: false, settings: { ...w.settings, longDocs: "ask" } });
      setAnnounce("Atlas will ask before opening long documents side by side.");
    },
    onSize: (n, _how, done) => {
      set({ size: n });
      if (done) setAnnounce(`Panel ${sizeLabel(n)} of the window.`);
    },
    onFull: (v) => {
      want.current = "[data-action=full]";
      set({ layout: v ? "full" : "split", reason: false });
      setAnnounce(v ? "Full width. The chat is hidden; exit full width to see it again." : `Back to side by side, at ${sizeLabel(w.size)}.`);
    },
    onCollapse: () => {
      want.current = "[data-action=reopen]";
      set({ layout: "chip", reason: false, remembered: false });
      setAnnounce(`Collapsed into a card in the chat. Open brings it back at ${sizeLabel(opensAt(w))}.`);
    },
    onBack: () => {
      want.current = "[data-action=reopen]";
      set({ layout: "chip", reason: false });
      setAnnounce("Back to the chat. The proposal is a card in the reply.");
    },
    onSettings: () => { want.current = "[data-setting=long-always]"; setPlace("Settings panel"); setAnnounce("Settings panel: layout."); },
    onSend: () => setAnnounce("Sent."),
  };

  const panelOpen = w.layout === "split" || w.layout === "full";
  const signal = {
    type: "contextual-resize",
    state: stateOf(w),
    window: w.narrow ? "narrow (360 px)" : "wide",
    trigger: { reply: TITLE, became: META, usage: "opened the last 3 long documents side by side" },
    layout: w.narrow
      ? { document: panelOpen ? "full screen, with Back" : w.layout === "chip" ? "card in the chat" : "in the reply" }
      : { document: w.layout === "inline" ? "in the reply" : w.layout === "chip" ? "card in the chat" : w.layout === "full" ? "full width; chat hidden" : `panel, ${sizeLabel(w.size)} of the window`, chat: w.layout === "split" ? `${sizeLabel(100 - w.size)} of the window` : w.layout === "full" ? "hidden" : "full width" },
    offer: w.layout === "inline" && w.offer ? { text: w.narrow ? "Open the proposal full screen?" : OFFER.title, why: OFFER.why, answers: ["open", "keep_in_chat"] } : null,
    changed_by: panelOpen ? (w.by === "atlas" ? "atlas (as the person chose)" : "the person") : null,
    reason_shown: panelOpen && w.reason ? (w.remembered ? "remembered: long documents open side by side" : w.narrow ? REASON.narrow : w.by === "atlas" ? REASON.atlas : REASON.person) : null,
    undo: panelOpen && w.reason && !w.remembered,
    resize: w.narrow || w.layout !== "split" ? null : { divider: "drag, ← → 5%, Home 1/3, End 2/3, Enter next size, double-click 1/2", presets: ["1/3", "1/2", "2/3"], now: sizeLabel(w.size) },
    remembered: { long_documents: { ask: "ask me", always: "open side by side", never: "keep in the chat" }[w.settings.longDocs], panel_width: w.settings.rememberSize ? sizeLabel(w.size) : "not remembered (1/2)" },
    shared: { channel: SHARE.channel, viewer: "Jordan Lee", opened: w.shared.opened, layout: "Jordan's own; Maya's setting isn't shared" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={place === "Chat" && !w.narrow ? 880 : 600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ContextualResizeChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ContextualResizeShared w={w} onOpen={(v) => {
            want.current = v ? "[data-shared-view]" : "[data-action=shared-open]";
            set({ shared: { opened: v } });
            setAnnounce(v === "beside" ? `Opened ${TITLE} beside ${SHARE.channel}.` : v === "full" ? `Opened ${TITLE} full screen. Back returns to ${SHARE.channel}.` : `Closed. Back to ${SHARE.channel}.`);
          }} />
        )}
        {place === "Settings panel" && (
          <ContextualResizeSettings w={w}
            onSet={(p) => {
              set({ settings: { ...w.settings, ...p } });
              if (p.longDocs) setAnnounce(p.longDocs === "ask" ? "Atlas will ask before changing the layout." : p.longDocs === "always" ? "Long documents open side by side, with a reason and Undo." : "Long documents stay in the chat.");
              if (p.rememberSize !== undefined) setAnnounce(p.rememberSize ? `Panels open at ${sizeLabel(w.size)}.` : "Panels open at 1/2.");
            }}
            onReset={() => { want.current = "[data-setting=remember-size]"; set({ size: 50 }); setAnnounce("Panel width reset to 1/2."); }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="contextual-resize" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
