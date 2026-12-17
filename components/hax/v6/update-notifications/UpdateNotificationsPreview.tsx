"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { UpdateNotificationsChat, UpdateNotificationsSettings, UpdateNotificationsShared, type Acts } from "./UpdateNotifications";
import { ANSWER, ENTRIES, NOTICE, POST, RETIRES, SINCE, START, URGENT, modelLabel, type World } from "./model";

// Update Notifications' live preview on v6 (shadcn/ui). Chat: Atlas's default model changed to Atlas Pro
// 2. The first time it matters, Maya's first message after the change, a short notice sits at the top
// of the chat with What changed, Keep Atlas Pro 1 until 31 Jan and Dismiss; it waits while the answer is
// being written. The first Pro 2 answer is labelled once. A change that needs action (Atlas Notes
// closing) looks different and has no Dismiss until it's done. What's new in the header keeps every
// notice with its date. Shared UI: one summary post in #sales-team. Settings panel: What's new and how
// notices reach Maya. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Held mid-answer", "Notice shown", "What changed", "Dismissed", "Kept Pro 1", "Urgent notice"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.streaming ? "Held mid-answer"
    : w.urgent === "shown" || w.urgent === "later" || w.urgent === "moved" ? "Urgent notice"
    : w.model === "pro1" ? "Kept Pro 1"
    : w.notice === "shown" ? (w.open ? "What changed" : "Notice shown")
    : "Dismissed";

export function UpdateNotificationsPreview({ name }: { name: string }) {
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

  // the answer is written a line at a time; the notice waits until it's done
  useEffect(() => {
    if (!w.streaming) return;
    const id = window.setTimeout(() => {
      if (w.lines < ANSWER.length) { set({ lines: w.lines + 1 }); return; }
      set({ streaming: false, notice: w.notice === "held" ? "shown" : w.notice });
      setAnnounce(`Atlas finished answering.${w.notice === "held" && w.settings.chatNotices ? ` Update at the top of the chat: ${NOTICE.title}.` : ""}`);
    }, 800);
    return () => window.clearTimeout(id);
  }, [w.streaming, w.lines, w.notice, w.settings.chatNotices]);

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    if (s === "Held mid-answer") { setW({ ...base, streaming: true, lines: 1, notice: "held" }); setAnnounce("Atlas is answering. The update waits until it's done."); }
    else if (s === "Notice shown") setW(base);
    else if (s === "What changed") setW({ ...base, open: true });
    else if (s === "Dismissed") setW({ ...base, notice: "dismissed" });
    else if (s === "Kept Pro 1") setW({ ...base, notice: "dismissed", model: "pro1" });
    else setW({ ...base, notice: "dismissed", urgent: "shown" });
  };

  const a: Acts = {
    onSend: (text) => {
      want.current = "[data-followup]";
      set({ followed: text });
      setAnnounce(`${modelLabel(w.model)} answered.`);
    },
    onStop: () => {
      want.current = "[data-composer]";
      set({ streaming: false, notice: w.notice === "held" ? "shown" : w.notice });
      setAnnounce(`Stopped.${w.notice === "held" && w.settings.chatNotices ? ` Update at the top of the chat: ${NOTICE.title}.` : ""}`);
    },
    onToggle: () => { set({ open: !w.open }); setAnnounce(w.open ? "What changed hidden." : `What changed: ${NOTICE.changes.length} points.`); },
    onDismiss: () => { want.current = "[data-action=whats-new]"; set({ notice: "dismissed", open: false }); setAnnounce("Update dismissed. It's kept in What's new."); },
    onKeep: () => { want.current = "[data-kept]"; set({ notice: "dismissed", open: false, model: "pro1" }); setAnnounce(NOTICE.kept); },
    onModel: (m) => {
      set({ model: m, ...(m === "pro1" ? { notice: "dismissed" as const, open: false } : {}) });
      setAnnounce(m === "pro1" ? NOTICE.kept : "Model: Atlas Pro 2, the default.");
    },
    onSeen: () => set({ seen: true }),
    onMove: () => { want.current = "[data-urgent]"; set({ urgent: "moved" }); setAnnounce(URGENT.done); },
    onLater: () => { want.current = "[data-urgent]"; set({ urgent: "later" }); setAnnounce(`${URGENT.slim} It stays as one line until then.`); },
    onReview: () => { want.current = "[data-urgent]"; set({ urgent: "shown" }); setAnnounce(URGENT.title); },
    onClear: () => { want.current = "[data-action=whats-new]"; set({ urgent: "cleared" }); setAnnounce("Dismissed. It's kept in What's new, marked done."); },
  };

  const minorStatus = w.notice === "held" ? "held until the answer is done" : w.notice === "shown" ? (w.settings.chatNotices ? "shown" : "in What's new only (setting off)") : "dismissed";
  const signal = {
    type: "update-notifications",
    state: stateOf(w),
    model: { default: "Atlas Pro 2", since: SINCE, in_use: modelLabel(w.model), previous: { name: "Atlas Pro 1", retires: RETIRES } },
    answering: w.streaming,
    notice: {
      id: "pro2", kind: "minor", title: NOTICE.title, status: minorStatus, what_changed_open: w.open, dismissible: true,
      actions: ["what_changed", "keep_atlas_pro_1", "dismiss"],
    },
    urgent: w.urgent === "none" ? null : {
      id: "notes", kind: "action_needed", title: URGENT.title, status: w.urgent, dismissible: w.urgent === "moved" || w.urgent === "cleared", emailed: true,
    },
    answer_label: w.settings.labelAnswers ? { text: "Atlas Pro 2 · New model", on: "first answer only", later_answers_labelled: false } : null,
    whats_new: { entries: ENTRIES.length, unread: !w.seen },
    never_during_answer: true,
    settings: { show_in_chat: w.settings.chatNotices, label_new_model_answers: w.settings.labelAnswers, action_needed: "always (locked)", monthly_email: w.settings.digest },
    shared: { channel: POST.channel, posts: 1, set_by: "Priya Shah (admin)", viewer: "Jordan Lee", seen_by: POST.seen + (w.shared.seen ? 1 : 0), members: POST.members },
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
        {place === "Chat" && <UpdateNotificationsChat w={w} a={a} />}
        {place === "Shared UI" && (
          <UpdateNotificationsShared w={w} onSeen={() => { want.current = "[data-shared-seen]"; set({ shared: { seen: true } }); setAnnounce(`Marked as seen. ${POST.seen + 1} of ${POST.members} have seen it.`); }} />
        )}
        {place === "Settings panel" && (
          <UpdateNotificationsSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.chatNotices !== undefined) setAnnounce(p.chatNotices ? "Changes show in the chat." : "Changes go to What's new only. Changes that need action still show.");
            if (p.labelAnswers !== undefined) setAnnounce(p.labelAnswers ? "The first answer from a new model is labelled." : "Answers aren't labelled.");
            if (p.digest !== undefined) setAnnounce(p.digest ? "Monthly email on." : "Monthly email off.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="update-notifications" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
