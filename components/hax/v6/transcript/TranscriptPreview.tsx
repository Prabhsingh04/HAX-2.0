"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { TranscriptChat, TranscriptSettings, TranscriptShared, type Acts } from "./Transcript";
import { CALL, LINES, REMOVED, START, UNSURE, lineOf, matches, notes, speaker, textOf, word, type World } from "./model";

// Transcript's live preview on v6 (shadcn/ui). Chat: notes from the recorded Northwind renewal call, as
// ChatGPT's record mode keeps them, each with the time of the lines it came from, which open over the
// conversation; the transcript is one row away, searchable, with matches counted and stepped through;
// Speaker 2 is named Dana Ito from the menu on the name, everywhere at once; “fifteen” is marked unsure,
// with what it could be and a fix; and Maya asks what Northwind agreed to, answered with times. Shared
// UI: the transcript in #deals says who recorded it and shows the two lines Maya removed. Settings panel:
// telling everyone (always), labelling by name, and how long transcripts are kept. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Notes", "Transcript open", "Searching", "Speaker named", "Unsure word", "Answered"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.asked ? "Answered" : w.wordOpen ? "Unsure word" : w.open && w.query.trim() ? "Searching" : w.named ? "Speaker named" : w.open ? "Transcript open" : "Notes";

export function TranscriptPreview({ name }: { name: string }) {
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
    const base: World = { ...START, byName: w.byName, days: w.days, shared: w.shared };
    if (s === "Notes") setW(base);
    else if (s === "Transcript open") setW({ ...base, open: true });
    else if (s === "Searching") setW({ ...base, open: true, query: "EU" });
    else if (s === "Speaker named") setW({ ...base, open: true, named: true });
    else if (s === "Unsure word") setW({ ...base, open: true, wordOpen: true });
    else setW({ ...base, asked: true });
  };

  const a: Acts = {
    onOpen: (v) => { set({ open: v, at: null, wordOpen: false }); setAnnounce(v ? `Transcript open: ${LINES.length} lines.` : "Transcript closed."); },
    onQuery: (q) => {
      const n = matches({ ...w, query: q }).length;
      set({ query: q, hit: 0, at: null });
      setAnnounce(q.trim() ? (n ? `${n} ${n === 1 ? "match" : "matches"}.` : "No matches.") : "");
    },
    onHit: (i) => {
      const m = matches(w)[i];
      set({ hit: i });
      if (m) setAnnounce(`Match ${i + 1} of ${matches(w).length}, at ${lineOf(m.line).t}, ${speaker(w, lineOf(m.line).who)}.`);
    },
    onName: (v) => { set({ named: v }); setAnnounce(v ? "Speaker 2 is now Dana Ito in every line, the notes and answers." : "Back to Speaker 2 everywhere."); },
    onWord: (open) => set({ wordOpen: open }),
    onFix: (k) => {
      want.current = `[data-line="${UNSURE.line}"]`;
      set({ word: k, wordOpen: false });
      setAnnounce(k === "kept" ? "Kept “fifteen”. The notes no longer mark it unsure." : "Changed to “fifty”. The notes now say 50% off.");
    },
    onJump: (line) => {
      want.current = `[data-line="${line}"]`;
      set({ open: true, at: line, query: "" });
      setAnnounce(`Transcript at ${lineOf(line).t}, ${speaker(w, lineOf(line).who)}.`);
    },
    onUnsure: () => {
      want.current = "[data-word]";
      set({ open: true, at: UNSURE.line, query: "", wordOpen: true });
      setAnnounce(`At ${lineOf(UNSURE.line).t}: heard as “${UNSURE.heard}”; could be “${UNSURE.alt}”.`);
    },
    onAsk: () => { want.current = "[data-answer]"; set({ asked: true, wordOpen: false }); setAnnounce("Answered from this call, with the time of each line it used."); },
    onExport: (k) => setAnnounce(k === "copy" ? `Copied the transcript: ${LINES.length} lines, with speakers and times.` : `Downloaded ${CALL.toLowerCase()}.txt.`),
  };

  const ms = matches(w);
  const signal = {
    type: "transcript",
    call: { name: CALL, recorded_by: "Maya Chen", everyone_told: true, lines: LINES.length },
    speakers: { "Speaker 2": w.named ? "Dana Ito (named by Maya)" : "not named yet", by_name_when_known: w.byName },
    notes: notes(w).map((n) => ({ note: n.text, from: n.lines.map((i) => lineOf(i).t), unsure: !!n.unsure })),
    transcript_open: w.open,
    search: w.query.trim() ? { query: w.query, matches: ms.length, current: ms.length ? Math.min(w.hit, ms.length - 1) + 1 : 0 } : null,
    unsure_words: [{ at: lineOf(UNSURE.line).t, heard: UNSURE.heard, could_be: UNSURE.alt, status: w.word, now: word(w) }],
    answer: w.asked ? { question: "What did Northwind agree to?", cites: ["01:02", "01:45", "02:33"] } : null,
    settings: { tell_everyone_when_recording: "always", keep_days: w.days, label_by_name: w.byName },
    shared: { channel: "#deals", recorded_by: "Maya Chen", removed_lines: REMOVED.map((i) => ({ at: lineOf(i).t, removed_by: "Maya Chen" })), removed_lines_requested: w.shared === "asked" },
    lines: w.open ? LINES.map((l) => ({ at: l.t, speaker: speaker(w, l.who), text: textOf(w, l) })) : undefined,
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
        {place === "Chat" && <TranscriptChat w={w} a={a} />}
        {place === "Shared UI" && <TranscriptShared w={w} onAsk={() => { want.current = "[data-asked-maya]"; set({ shared: "asked" }); setAnnounce("Asked Maya for the 2 removed lines."); }} />}
        {place === "Settings panel" && <TranscriptSettings w={w} onDays={(d) => { set({ days: d }); setAnnounce(`Transcripts are kept for ${d} days.`); }} onByName={(v) => set({ byName: v })} />}
        {place === "State signal" && (
          <pre data-pattern="transcript" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
