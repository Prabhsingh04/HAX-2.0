"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { CompleteChat, CompleteSettings, CompleteShared, type FieldActs } from "./Autocomplete";
import { BASE, GENERAL, GHOST, MENTION_AT, SOURCE, START, ghostOf, matches, mentionOf, nextWord, type World } from "./model";

// Autocomplete's live preview on v6 (shadcn/ui). Chat: Maya replies to Priya; after what she's typed,
// the rest of a sentence shows in grey, with the launch date's source under it. Tab takes it all,
// Ctrl/⌘+→ one word, Esc drops it, and typing something else drops it too; Accept, Next word and
// Dismiss buttons do the same on touch. Typing @ opens a list of people and docs worked with the arrow
// keys. Shared UI: in a channel thread only Maya sees suggestions. Settings panel: turn suggestions off,
// or stop them using her own mail, calendar and docs. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Suggestion showing", "Took a word", "@ mention", "Dismissed"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.dismissed ? "Dismissed" : mentionOf(w.text) !== null && !w.closed && matches(mentionOf(w.text)!).length > 0 ? "@ mention" : w.text.length > BASE.length ? "Took a word" : "Suggestion showing";

export function AutocompletePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip);
  // in the field, the caret goes to the end
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = root.current?.querySelector(want.current) as HTMLElement | null;
    el?.focus();
    if (el instanceof HTMLTextAreaElement) el.setSelectionRange(el.value.length, el.value.length);
    want.current = null;
  }, [w, place]);

  const full = w.personal ? GHOST : GENERAL;
  const chip = (s: State) => {
    const keep = { on: w.on, personal: w.personal };
    if (s === "Suggestion showing") setW({ ...START, ...keep });
    else if (s === "Took a word") { const one = nextWord(full); setW({ ...START, ...keep, text: BASE + one + nextWord(full.slice(one.length)) }); }
    else if (s === "@ mention") setW({ ...START, ...keep, text: BASE + full + MENTION_AT });
    else setW({ ...START, ...keep, dismissed: true });
  };
  const ghost = ghostOf(w);
  const a: FieldActs = {
    onText: (t) => set({ text: t, closed: false, active: 0 }),
    onAccept: () => { if (!ghost) return; want.current = "[data-field]"; set({ text: w.text + ghost }); setAnnounce("Suggestion accepted."); },
    onWord: () => { if (!ghost) return; want.current = "[data-field]"; set({ text: w.text + nextWord(ghost) }); },
    onDismiss: () => { want.current = "[data-field]"; set({ dismissed: true }); setAnnounce("Suggestion dismissed."); },
    onPick: (n) => { want.current = "[data-field]"; set({ text: w.text.replace(/@([\w ]{0,20})$/, `@${n} `), active: 0 }); setAnnounce(`Mentioned ${n}.`); },
    onActive: (i) => set({ active: i }),
    onClose: () => set({ closed: true }),
    onSend: () => { want.current = "[data-sent]"; set({ sent: w.text.trim(), text: "" }); setAnnounce("Sent."); },
  };

  const q = mentionOf(w.text);
  const signal = {
    type: "autocomplete",
    typed: w.text,
    suggestion: ghost ? { text: ghost, ...(w.personal && GHOST.endsWith(ghost) ? { source: SOURCE } : {}), keys: { accept: "Tab", one_word: "Ctrl/⌘+Right", dismiss: "Esc" }, touch: ["Accept", "Next word", "Dismiss"] } : null,
    dismissed: w.dismissed,
    mention: q !== null && !w.closed ? { query: q, options: matches(q).map((p) => p.name), active: matches(q)[w.active]?.name ?? null } : null,
    visible_to: place === "Shared UI" ? "the writer only" : "Maya",
    settings: { suggestions: w.on, uses_personal_sources: w.personal },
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
        {place === "Chat" && <CompleteChat w={w} a={a} />}
        {place === "Shared UI" && <CompleteShared w={w} a={a} />}
        {place === "Settings panel" && (
          <CompleteSettings
            w={w}
            onOn={(v) => { set({ on: v }); setAnnounce(v ? "Suggestions on." : "Suggestions off."); }}
            onPersonal={(v) => { set({ personal: v }); setAnnounce(v ? "Suggestions can use your mail, calendar and docs." : "General wording only."); }}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="autocomplete" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
