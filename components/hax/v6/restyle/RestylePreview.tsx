"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { RestyleChat, RestyleSettings, RestyleShared, type Acts } from "./Restyle";
import {
  CHANNEL, COMMITMENTS, ORIGINAL, ORIGINAL_LEVEL, SOFTEN, START, TONES,
  keptCommitments, keptFacts, levelLabel, levelOf, softens, textOf, toneFromText, versionLabel,
  type Tone, type Version, type World,
} from "./model";

// Restyle's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to soften her blunt note to Dana's
// team about the price rise. The note carries Change tone (Warmer, More formal, More direct, Simpler
// words) and Reading level (five steps, as ChatGPT's canvas has); asking in the prompt box works too.
// A new tone shows next to the note as it is now, paragraph by paragraph, with the facts marked and a
// Kept line (Dana, 14 Feb, 12%, 120 seats, 90 seats, two-year term, Friday 7 Feb, Wednesday); Accept,
// Undo, or Try another tone. Warmer would soften a promise ("the 12% would likely apply"), so Atlas
// keeps the firm line and says so, and the person can choose. Shared UI: the Slack Connect channel
// Dana's team reads, with what was accepted, and Dana's reply. Settings panel: what never changes,
// side by side, softened promises, and a label on posted messages. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Original", "More formal", "Softens a promise", "More direct", "Reading level", "Accepted"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  const v = w.pending;
  if (!v) return w.accepted ? "Accepted" : "Original";
  return v === "formal" ? "More formal" : v === "warmer" ? "Softens a promise" : v === "direct" ? "More direct" : "Reading level";
};
const TONE_VERSION: Record<Tone, Version> = { formal: "formal", warmer: "warmer", direct: "direct", simpler: "high" };

export function RestylePreview({ name }: { name: string }) {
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

  const softFirst = w.settings.onSoften === "soften";
  const base: World = { ...START, settings: w.settings, shared: w.shared };

  const chip = (s: State) => {
    if (s === "Original") setW(base);
    else if (s === "More formal") setW({ ...base, pending: "formal", tried: ["formal"] });
    else if (s === "Softens a promise") setW({ ...base, pending: "warmer", soft: softFirst, tried: ["warmer"] });
    else if (s === "More direct") setW({ ...base, pending: "direct", tried: ["direct"] });
    else if (s === "Reading level") setW({ ...base, pending: "middle", tried: ["middle"] });
    else setW({ ...base, accepted: { v: "formal", soft: false }, history: [null], tried: ["formal"] });
  };

  const pick = (v: Version | null) => {
    const current = w.accepted?.v ?? null;
    if (v === null || v === current) {
      want.current = "[data-note-body]";
      set({ pending: null, soft: false });
      setAnnounce(v === null ? `Reading level: ${levelLabel(ORIGINAL_LEVEL)}. That's how the note reads now; nothing changed.` : `${versionLabel(v)} is already the note's tone.`);
      return;
    }
    const soft = softens(v) && softFirst;
    want.current = "[data-compare]";
    setW((x) => ({ ...x, pending: v, soft, tried: [...x.tried, v] }));
    const kept = keptFacts(v, soft);
    setAnnounce(`${versionLabel(v)}: ${ORIGINAL.length} paragraphs, same order, next to the note as it is now. Kept: ${kept.join(", ")}.${softens(v) ? soft ? ` Warning: paragraph ${SOFTEN.p + 1} softens a promise.` : ` Warmer wording would soften a promise, so Atlas kept yours.` : ""}`);
  };

  const a: Acts = {
    onTone: (t) => pick(TONE_VERSION[t]),
    onLevel: (l) => pick(l === ORIGINAL_LEVEL ? null : (l as Version)),
    onAccept: () => {
      if (!w.pending) return;
      want.current = "[data-accepted]";
      setW((x) => ({ ...x, accepted: { v: x.pending!, soft: x.soft }, history: [...x.history, x.accepted], pending: null, soft: false }));
      setAnnounce(`${versionLabel(w.pending)} accepted. The note now reads this way.`);
    },
    onUndo: () => {
      want.current = "[data-note-body]";
      if (w.pending) { set({ pending: null, soft: false }); setAnnounce(`${versionLabel(w.pending)} discarded. The note is as it was.`); return; }
      const prev = w.history[w.history.length - 1] ?? null;
      set({ accepted: prev, history: w.history.slice(0, -1) });
      setAnnounce(prev ? `Back to ${versionLabel(prev.v)}.` : "Back to your original note.");
    },
    onSoft: (soft) => {
      want.current = "[data-warning]";
      set({ soft });
      setAnnounce(soft ? `Paragraph ${SOFTEN.p + 1} now says "${SOFTEN.soft}". It softens a promise.` : `Kept firm: "${SOFTEN.firm}".`);
    },
    onSend: (text) => {
      const t = toneFromText(text);
      if (!t) { setAnnounce("Atlas can make the note warmer, more formal, more direct or simpler. Nothing changed."); return; }
      pick(TONE_VERSION[t]);
    },
  };

  const v = w.pending;
  const nowText = textOf(w.accepted?.v ?? null, w.accepted?.soft);
  const prev = w.history[w.history.length - 1];
  const signal = {
    type: "restyle",
    state: stateOf(w),
    note: { channel: CHANNEL, paragraphs: ORIGINAL.length, reading_level: levelLabel(ORIGINAL_LEVEL), now: w.accepted ? versionLabel(w.accepted.v) : "original" },
    suggestion: v ? {
      style: versionLabel(v),
      reading_level: levelLabel(levelOf(v)),
      paragraphs: textOf(v, w.soft).length,
      same_order: true,
      unchanged_paragraphs: textOf(v, w.soft).flatMap((p, i) => (p === nowText[i] ? [i + 1] : [])),
      kept_word_for_word: keptFacts(v, w.soft),
      promises_kept: keptCommitments(v, w.soft).map((c) => c.label),
      warning: softens(v) ? { paragraph: SOFTEN.p + 1, would_say: SOFTEN.soft, instead_of: SOFTEN.firm, using: w.soft ? "softer line (chosen)" : "your wording (kept)" } : null,
    } : null,
    accepted: w.accepted ? { style: versionLabel(w.accepted.v), softened_promise: w.accepted.soft ? COMMITMENTS[0].label : null } : null,
    undo_to: v ? "the note as it is now" : w.accepted ? (prev ? versionLabel(prev.v) : "original") : null,
    tried: w.tried.map(versionLabel),
    tones: TONES.map((t) => t.label),
    starts_from: "the original each time",
    settings: { compare_side_by_side: w.settings.compare, when_a_tone_softens_a_promise: w.settings.onSoften === "keep" ? "keep my wording and tell me" : "use the softer wording and warn me", label_posted_messages: w.settings.label },
    shared: { channel: CHANNEL, posted: w.shared.posted, posted_version: w.shared.posted ? (w.shared.as ? versionLabel(w.shared.as.v) : "original") : null, viewer: "Maya Chen", audience: "Dana's team at Northwind" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <RestyleChat w={w} a={a} />}
        {place === "Shared UI" && (
          <RestyleShared w={w} onPost={() => { want.current = "[data-posted]"; set({ shared: { posted: true, as: w.accepted } }); setAnnounce(`Posted to ${CHANNEL}. Dana replied in the thread.`); }} />
        )}
        {place === "Settings panel" && (
          <RestyleSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.compare !== undefined) setAnnounce(p.compare ? "New versions show next to the note as it is now." : "New versions show on their own.");
            if (p.onSoften) setAnnounce(p.onSoften === "keep" ? "When a tone would soften a promise, Atlas keeps your wording and tells you." : "When a tone would soften a promise, Atlas uses the softer wording and warns you.");
            if (p.label !== undefined) setAnnounce(p.label ? "Posted messages say when their tone was adjusted with Atlas." : "Posted messages carry no label.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="restyle" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
