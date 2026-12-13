"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { PromptsChat, PromptsSettings, PromptsShared } from "./SuggestedPrompts";
import { ANSWER, CATS, FOLLOW, FOR_YOU, GENERAL, SHARED, START, type World } from "./model";

// Suggested Prompts' live preview on v6 (shadcn/ui). Chat: before her first message Maya sees three
// prompts built from her calendar, mail and recent asks, each saying where it comes from, and Write,
// Plan and Find for more. Picking one fills the box to change; nothing is sent until she presses Send.
// After an answer come follow-ups tied to it; one that posts says Atlas asks first. Shared UI: in a
// project chat, suggestions come from the project only. Settings panel: hide them, make them general,
// or turn off follow-ups. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Starting out", "Category open", "Picked one", "Follow-ups"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "start" ? "Starting out" : w.step === "category" ? "Category open" : w.step === "picked" ? "Picked one" : "Follow-ups");

export function SuggestedPromptsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip);
  // in a filled box, the caret goes to the end so they can keep typing
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = root.current?.querySelector(want.current) as HTMLElement | null;
    el?.focus();
    if (el instanceof HTMLInputElement) el.setSelectionRange(el.value.length, el.value.length);
    want.current = null;
  }, [w, place]);

  const starter = () => (w.personal ? FOR_YOU[1] : GENERAL[0]);
  const chip = (s: State) => {
    const keep = { on: w.on, personal: w.personal, followups: w.followups, channelText: w.channelText, posted: w.posted };
    if (s === "Starting out") setW({ ...START, ...keep });
    else if (s === "Category open") setW({ ...START, ...keep, step: "category", cat: "plan" });
    else if (s === "Picked one") setW({ ...START, ...keep, step: "picked", text: starter().fill });
    else setW({ ...START, ...keep, step: "follow", sent: FOR_YOU[1].fill });
  };

  const shown = w.step === "follow" ? (w.on && w.followups ? FOLLOW : []) : !w.on ? [] : w.step === "category" ? CATS.find((c) => c.id === w.cat)!.prompts : w.personal ? FOR_YOU : GENERAL;
  const signal = {
    type: "suggested-prompts",
    where: w.step === "follow" ? "under the answer" : "new chat",
    category: w.step === "category" ? w.cat : null,
    shown: shown.map((p) => ({ text: p.text, ...(p.why ? { from: p.why } : {}), ...(p.asks ? { asks_first: true } : {}) })),
    pick_fills_box: true,
    sends_on_pick: false,
    box: w.text || null,
    answer: w.step === "follow" ? ANSWER : null,
    personal_sources: w.personal ? ["calendar", "mail", "recent asks"] : [],
    shared_chat: { sources: "Starter launch project only", suggestions: w.on && !w.posted ? SHARED.map((p) => p.text) : [] },
    settings: { show: w.on, personal: w.personal, follow_ups: w.followups },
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
          <PromptsChat
            w={w}
            onText={(t) => set({ text: t })}
            onSend={() => { want.current = "[data-composer]"; set({ step: "follow", sent: w.text.trim(), text: "" }); setAnnounce("Sent. Atlas answered; follow-ups are under the answer."); }}
            onPick={(p) => { want.current = "[data-composer]"; set({ text: p.fill, step: w.step === "follow" ? "follow" : "picked" }); setAnnounce(`Filled in: ${p.text}. Change it or press Send.`); }}
            onCat={(c) => set(c ? { step: "category", cat: c } : { step: "start" })}
            onHide={() => { want.current = "[data-composer]"; set({ on: false }); setAnnounce("Suggestions hidden. Turn them back on in Settings."); }}
          />
        )}
        {place === "Shared UI" && (
          <PromptsShared
            w={w}
            onPick={(p) => { want.current = "[data-composer]"; set({ channelText: p.fill }); setAnnounce(`Filled in: ${p.text}.`); }}
            onText={(t) => set({ channelText: t })}
            onSend={() => { want.current = "[data-posted]"; set({ posted: w.channelText.trim(), channelText: "" }); setAnnounce("Posted to the project chat."); }}
          />
        )}
        {place === "Settings panel" && (
          <PromptsSettings
            w={w}
            onOn={(v) => set({ on: v })}
            onPersonal={(v) => { set({ personal: v }); setAnnounce(v ? "Suggestions can use your calendar, mail and recent asks." : "General suggestions only."); }}
            onFollowups={(v) => set({ followups: v })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="suggested-prompts" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
