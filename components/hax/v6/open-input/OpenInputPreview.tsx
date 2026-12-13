"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { InputChannel, InputChat, InputSettings } from "./OpenInput";
import { DRAFT, FOLLOW, PASTE, PASTE_ASK, START, mentions, sendKeys, type World } from "./model";

// Open Input's live preview on v6 (shadcn/ui). Chat: Maya types a request in a field that grows, with
// the send keys said under it; a long paste becomes an attachment she can open or remove; while Atlas
// works she can keep typing, queue a note for its next step (and cancel it), or stop it and get her
// request back to change; a sent message can be edited and resent, keeping the earlier answer. Shared
// UI: in a channel, a message goes to people unless she mentions @Atlas. Settings panel: the send keys,
// long pastes, and drafts. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Typing", "Long paste", "While Atlas works", "Edit and resend"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "typing" ? "Typing" : w.step === "paste" ? "Long paste" : w.step === "working" ? "While Atlas works" : "Edit and resend");
const ATTACHED = `\n[Pasted text · ${PASTE.lines} lines]`;
const INLINE = `${PASTE_ASK}\n\n${PASTE.preview.join("\n")}\n…`;

export function OpenInputPreview({ name }: { name: string }) {
  const [place, setPlaceRaw] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [view, setView] = useState(false);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));
  // unsent text is kept when leaving the chat, unless the person turned drafts off
  const setPlace = (p: Place) => { if (place === "Chat" && p !== "Chat" && !w.drafts) set({ text: "" }); setPlaceRaw(p); };

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place, view]);

  const chip = (s: State) => {
    const keep = { enterSends: w.enterSends, pasteAsFile: w.pasteAsFile, drafts: w.drafts, channelText: w.channelText, posted: w.posted };
    setView(false);
    if (s === "Typing") setW({ ...START, ...keep });
    else if (s === "Long paste") setW({ ...START, ...keep, step: "paste", attached: w.pasteAsFile, text: w.pasteAsFile ? PASTE_ASK : INLINE });
    else if (s === "While Atlas works") setW({ ...START, ...keep, step: "working", sent: DRAFT, text: FOLLOW });
    else setW({ ...START, ...keep, step: "edit", text: "" });
  };

  const onSend = () => {
    if (w.step === "working") { want.current = "[data-queued]"; set({ queued: w.text.trim(), text: "" }); setAnnounce("Queued. Atlas reads it at its next step."); return; }
    want.current = "[data-composer]";
    set({ step: "working", sent: w.text.trim() + (w.step === "paste" && w.attached ? ATTACHED : ""), text: "", attached: false, queued: null });
    setAnnounce("Sent. Atlas is working on it.");
  };

  const signal = {
    type: "open-input",
    field: { text: w.text || null, grows: true, max_lines_before_scroll: 8, send_keys: sendKeys(w.enterSends) },
    attachment: w.step === "paste" && w.attached ? { kind: "pasted text", lines: PASTE.lines, from: PASTE.from, removable: true } : null,
    working: w.step === "working" ? { request: w.sent, can_type: true, stop: true, queued: w.queued } : null,
    edit: w.step === "edit" ? { editing: w.editing, versions: w.versions.length, shown: w.shown + 1, earlier_answers_kept: true } : null,
    channel: { draft: w.channelText || null, goes_to: mentions(w.channelText) ? "Atlas, in the channel" : "12 people in #starter-launch", posted: w.posted },
    settings: { enter_sends: w.enterSends, long_pastes_as_attachments: w.pasteAsFile, keep_drafts: w.drafts },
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
        {place === "Chat" && (
          <InputChat
            w={w}
            view={view}
            onText={(t) => set({ text: t })}
            onSend={onSend}
            onStop={() => { want.current = "[data-composer]"; set({ step: "typing", text: w.sent.replace(ATTACHED, "") + (w.queued ? `\n${w.queued}` : ""), queued: null }); setAnnounce("Stopped. Your request is back in the box to change."); }}
            onUnqueue={() => { want.current = "[data-composer]"; set({ text: w.queued ?? "", queued: null }); setAnnounce("Queued note cancelled. It's back in the box."); }}
            onView={() => setView((v) => !v)}
            onRemove={() => { want.current = "[data-composer]"; set({ attached: false }); setView(false); setAnnounce("Pasted text removed."); }}
            onEdit={() => { want.current = "[data-edit]"; set({ editing: true, editText: w.versions[w.shown] }); }}
            onEditText={(t) => set({ editText: t })}
            onResend={() => { const v = [...w.versions, w.editText.trim()]; want.current = "[data-answer]"; set({ versions: v, shown: v.length - 1, editing: false }); setAnnounce(`Resent. New answer, ${v.length} of ${v.length}. The earlier one is kept.`); }}
            onCancelEdit={() => { want.current = '[data-action="edit"]'; set({ editing: false }); }}
            onShow={(i) => { want.current = "[data-version]"; set({ shown: i }); }}
          />
        )}
        {place === "Shared UI" && (
          <InputChannel
            w={w}
            onText={(t) => set({ channelText: t })}
            onMention={() => { want.current = "[data-composer]"; set({ channelText: `@Atlas ${w.channelText}` }); }}
            onSend={() => { want.current = "[data-posted]"; set({ posted: w.channelText.trim(), channelText: "" }); setAnnounce(mentions(w.channelText) ? "Posted. Atlas is answering in the channel." : "Posted to #starter-launch."); }}
          />
        )}
        {place === "Settings panel" && (
          <InputSettings
            w={w}
            onEnter={(v) => { set({ enterSends: v }); setAnnounce(`${sendKeys(v)}.`); }}
            onPaste={(v) => set({ pasteAsFile: v })}
            onDrafts={(v) => set({ drafts: v })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="open-input" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
