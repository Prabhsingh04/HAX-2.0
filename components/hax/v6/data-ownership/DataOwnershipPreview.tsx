"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { DataOwnershipChat, DataOwnershipSettings, DataOwnershipShared, type Acts } from "./DataOwnership";
import { CHANNEL, CHAT_COUNT, CHOICE, CHOSEN_ON, EXPORT, POLICY, SCENES, START, TODAY, type Scene, type World } from "./model";

// Data Ownership's live preview on v6 (shadcn/ui). Maya Chen's chats with Atlas are hers to decide on,
// the way ChatGPT's Data controls and Claude's privacy settings work. Chat: a reply she can rate; a
// thumbs-down asks whether to include the conversation, No by default; a line under the prompt box
// says what happens to her chats, with Data controls. Shared UI: #deals, where her choice covers only
// her own messages and a rating can include only those. Settings panel: one switch in plain words
// (what each side means, how long data is kept, the date she chose), turning it off says what it
// can't undo; Export with progress and a link; Delete all chats. On Acme's Team plan the admin's
// policy shows as a locked row with who set it. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = SCENES.map((s) => s.chip);
const chipOf = (s: Scene) => SCENES.find((x) => x.id === s)!.chip;

const stateOf = (w: World): Scene => {
  if (w.plan === "team") return "policy";
  if (w.rating === "asking") return "rating";
  if (w.confirmOff) return "turning";
  if (w.exp.status === "ready") return "export";
  return w.improve ? "on" : "off";
};

// where a state can only be seen (the others show in every place)
const HOME: Partial<Record<Scene, Place>> = { turning: "Settings panel", export: "Settings panel", rating: "Chat" };

export function DataOwnershipPreview({ name }: { name: string }) {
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

  // the export is prepared in steps, then the link is ready
  useEffect(() => {
    if (w.exp.status !== "preparing") return;
    const pct = Math.min(100, w.exp.pct + 25);
    const id = window.setTimeout(() => {
      // the person is still on the progress bar they started: carry focus on to Download, never off-page
      if (pct >= 100 && document.activeElement?.closest("[data-export-progress]")) want.current = "[data-action=download]";
      setW((x) => (x.exp.status !== "preparing" ? x : { ...x, exp: pct >= 100 ? { status: "ready", pct: 100 } : { status: "preparing", pct } }));
      if (pct >= 100) setAnnounce(`Export ready: ${EXPORT.file}, ${EXPORT.size}. The link works until ${EXPORT.expires}.`);
    }, 600);
    return () => window.clearTimeout(id);
  }, [w.exp]);

  const chip = (label: string) => {
    const s = SCENES.find((x) => x.chip === label)!.id;
    const base: World = START;
    const personal = w.plan === "team" ? { improve: true, since: CHOSEN_ON } : { improve: w.improve, since: w.since };
    const next: World =
      s === "on" ? base
      : s === "turning" ? { ...base, confirmOff: true }
      : s === "off" ? { ...base, improve: false, since: TODAY }
      : s === "rating" ? { ...base, ...personal, rating: "asking" }
      : s === "export" ? { ...base, ...personal, exp: { status: "ready", pct: 100 } }
      : { ...base, plan: "team", improve: false, since: POLICY.since };
    setW(next);
    if (HOME[s]) setPlace(HOME[s]!);
  };

  const a: Acts = {
    onSend: () => setAnnounce("Sent."),
    onDataControls: () => { want.current = w.plan === "team" ? "[data-policy]" : "[data-setting=improve]"; setPlace("Settings panel"); setAnnounce("Settings panel: Data controls."); },
    onRateUp: () => { set({ rating: w.rating === "up" ? "none" : "up" }); setAnnounce(w.rating === "up" ? "Rating removed." : "Rated good. Only your rating was sent."); },
    onAsk: (open) => {
      if (open) { set({ rating: "asking", included: false }); return; }
      want.current = "[data-action=rate-down]";
      set({ rating: "none" });
      setAnnounce("Feedback cancelled. Nothing was sent.");
    },
    onInclude: (v) => { set({ included: v }); setAnnounce(v ? "This conversation will be sent with your feedback." : "Only your rating and note will be sent."); },
    onSendFeedback: () => {
      want.current = "[data-feedback-sent]";
      const inc = w.plan === "team" ? false : w.included;
      set({ rating: "sent", included: inc });
      setAnnounce(inc ? "Feedback sent with this conversation." : "Feedback sent without the conversation.");
    },
    onSharedAsk: (open) => {
      if (open) { set({ shared: { rating: "asking", included: false } }); return; }
      want.current = "[data-action=rate-down]";
      set({ shared: { rating: "none", included: false } });
      setAnnounce("Feedback cancelled. Nothing was sent.");
    },
    onSharedInclude: (v) => { set({ shared: { ...w.shared, included: v } }); setAnnounce(v ? "Your message will be sent with your feedback. Jordan's won't." : "Only your rating and note will be sent."); },
    onSharedSend: () => {
      want.current = "[data-feedback-sent]";
      const inc = w.plan === "team" ? false : w.shared.included;
      set({ shared: { rating: "sent", included: inc } });
      setAnnounce(inc ? "Feedback sent with your message. Jordan's message was left out." : "Feedback sent without any messages.");
    },
    onSwitch: (v) => {
      if (v) {
        if (w.confirmOff) { want.current = "[data-setting=improve]"; set({ confirmOff: false }); setAnnounce("Kept on. Nothing changed."); return; }
        set({ improve: true, since: TODAY }); setAnnounce(`Improve Atlas is on from today. ${CHOICE.turnedOn}`); return;
      }
      want.current = "[data-confirm-off]";
      set({ confirmOff: true });
      setAnnounce(`Turn it off? ${CHOICE.cantUndo}`);
    },
    onConfirmOff: () => { want.current = "[data-setting=improve]"; set({ improve: false, since: TODAY, confirmOff: false }); setAnnounce(`Improve Atlas is off from ${TODAY}. ${CHOICE.off}`); },
    onKeepOn: () => { want.current = "[data-setting=improve]"; set({ confirmOff: false }); setAnnounce("Kept on. Nothing changed."); },
    onExport: () => { want.current = "[data-export-progress]"; set({ exp: { status: "preparing", pct: 0 } }); setAnnounce("Preparing your export."); },
    onDownload: () => setAnnounce(`Downloading ${EXPORT.file} (simulated).`),
    onDelete: () => { want.current = "[data-confirm-delete]"; set({ del: "confirm" }); setAnnounce(`Delete all ${CHAT_COUNT} chats? This can't be undone.`); },
    onConfirmDelete: () => { want.current = "[data-delete-done]"; set({ del: "done" }); setAnnounce(`${CHAT_COUNT} chats deleted. Erased from our systems within 30 days.`); },
    onCancelDelete: () => { want.current = "[data-action=delete]"; set({ del: "idle" }); setAnnounce("Nothing was deleted."); },
  };

  const team = w.plan === "team";
  const signal = {
    type: "data-ownership",
    state: chipOf(stateOf(w)),
    owner: "Maya Chen",
    plan: team ? `team (${POLICY.workspace})` : "personal",
    improve_model: {
      value: w.improve ? "on" : "off",
      since: w.since,
      set_by: team ? `${POLICY.by} (${POLICY.role})` : "you",
      locked: team,
      confirming_off: w.confirmOff,
      if_on: { used_for_training: "new and resumed chats", kept: "up to 5 years, names and emails removed" },
      if_off: { used_for_training: "nothing", kept: "in your history until you delete it; deleted chats erased within 30 days" },
      cannot_undo: "chats already used to train a model",
    },
    export: { status: w.exp.status, progress: w.exp.pct, file: w.exp.status === "ready" ? EXPORT.file : null, link_expires: w.exp.status === "ready" ? EXPORT.expires : null },
    delete_all_chats: { status: w.del, chats: CHAT_COUNT },
    feedback: {
      rating: w.rating,
      include_conversation: team ? "not allowed by workspace" : w.included,
      default_include: false,
    },
    shared_channel: {
      channel: CHANNEL.name,
      viewer: "Maya Chen",
      your_choice_covers: "only your own messages",
      others: "each person's own choice (not shown to you)",
      rating: w.shared.rating,
      include_my_messages: team ? "not allowed by workspace" : w.shared.included,
    },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={560}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: chipOf(stateOf(w)), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <DataOwnershipChat w={w} a={a} />}
        {place === "Shared UI" && <DataOwnershipShared w={w} a={a} />}
        {place === "Settings panel" && <DataOwnershipSettings w={w} a={a} />}
        {place === "State signal" && (
          <pre data-pattern="data-ownership" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
