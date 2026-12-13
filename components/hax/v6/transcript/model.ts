// Transcript's data: pure, with no React. Built on 10 Dec from how products keep a record of what was said:
//   · ChatGPT's record mode turns a recorded meeting into notes, with the full transcript kept beside
//     them; voice conversations in ChatGPT and Claude leave a written transcript in the chat.
//   · Meeting tools label each line with its speaker and time, let people search it, and mark words the
//     recogniser wasn't sure of.
//   · The catalog's own brief: a time-ordered, speaker-labelled record people can scan and revisit.
//   So: notes point back to the lines they came from, with the time; the full transcript is a step away,
//   searchable, with matches counted; an unknown voice shows as Speaker 2 until someone names it, and the
//   name changes everywhere; an unsure word says what it was heard as and what it could be; everyone is
//   told when recording starts; and a shared transcript shows which lines were removed and by whom.
// The company, the agent and the people are invented for the example. Everything is simulated.

export type SpeakerId = "maya" | "jordan" | "s2";
export type Line = { id: number; t: string; who: SpeakerId; text: string };

export const LINES: Line[] = [
  { id: 1, t: "00:04", who: "maya", text: "Thanks for making time. We want to settle the renewal before the end of the quarter." },
  { id: 2, t: "00:19", who: "s2", text: "Sure. Our board would like a two-year term if the price works." },
  { id: 3, t: "00:41", who: "jordan", text: "Two years is long for us while the EU region is still unsure." },
  { id: 4, t: "01:02", who: "s2", text: "Then we could do one year, with an option to extend." },
  { id: 5, t: "01:27", who: "maya", text: "What discount would come with one year?" },
  { id: 6, t: "01:45", who: "s2", text: "We can offer {word} percent off for the one-year term." },
  { id: 7, t: "02:10", who: "jordan", text: "And the EU region? We need that settled before we sign." },
  { id: 8, t: "02:33", who: "s2", text: "I'll confirm the EU timeline in writing by Friday." },
  { id: 9, t: "02:58", who: "maya", text: "Great. I'll send the updated order form on Monday." },
  { id: 10, t: "03:12", who: "s2", text: "Sounds good. Talk then." },
];
export const lineOf = (id: number) => LINES.find((l) => l.id === id)!;
export const LENGTH = "3 min 20 s";
export const CALL = "Northwind renewal call";
export const WHEN = "Thu 4 Dec, 14:00";

/** The one word the recogniser wasn't sure of, on line 6. */
export const UNSURE = { line: 6, heard: "fifteen", alt: "fifty" };

export const ASK = "What did Northwind agree to?";

export type World = {
  open: boolean; // the transcript is open under the notes
  query: string; // search in the transcript
  hit: number; // which match is current
  named: boolean; // Speaker 2 has been named Dana Ito
  word: "unsure" | "kept" | "changed"; // the unsure word
  wordOpen: boolean; // its popover is open
  at: number | null; // the line just jumped to from a note
  asked: boolean;
  byName: boolean; // settings: label speakers by name when Atlas knows their voice
  days: 7 | 30 | 90; // settings: keep transcripts for
  shared: "shown" | "asked"; // shared UI: someone asked for the removed lines
};
export const START: World = { open: false, query: "", hit: 0, named: false, word: "unsure", wordOpen: false, at: null, asked: false, byName: true, days: 30, shared: "shown" };

/** The speaker's label as shown: by name when known (and labelling by name is on), else Speaker N. */
export function speaker(w: World, who: SpeakerId): string {
  if (who === "s2") return w.named ? "Dana Ito" : "Speaker 2";
  if (!w.byName) return who === "maya" ? "Speaker 1" : "Speaker 3";
  return who === "maya" ? "Maya Chen" : "Jordan Lee";
}
export const initials = (name: string) => (name.startsWith("Speaker") ? `S${name.slice(-1)}` : name.split(" ").map((x) => x[0]).join(""));

export const word = (w: World) => (w.word === "changed" ? UNSURE.alt : UNSURE.heard);
export const pct = (w: World) => (w.word === "changed" ? "50%" : "15%");
/** The line's text with the unsure word filled in. */
export const textOf = (w: World, l: Line) => l.text.replace("{word}", word(w));

/** The notes, each pointing to the lines it came from. */
export function notes(w: World): { text: string; lines: number[]; unsure?: boolean }[] {
  const s2 = speaker(w, "s2");
  return [
    { text: "Northwind would rather sign for one year, with an option to extend, than for two.", lines: [2, 4] },
    { text: `They offered ${pct(w)} off for the one-year term.`, lines: [6], unsure: w.word === "unsure" },
    { text: `${s2} will confirm the EU timeline in writing by Friday.`, lines: [8] },
    { text: `${speaker(w, "maya")} sends the updated order form on Monday.`, lines: [9] },
  ];
}

/** Matches of the search, in order: which line, and where in its text. */
export function matches(w: World): { line: number; at: number }[] {
  const q = w.query.trim().toLowerCase();
  if (!q) return [];
  const out: { line: number; at: number }[] = [];
  for (const l of LINES) {
    const t = textOf(w, l).toLowerCase();
    let i = t.indexOf(q);
    while (i >= 0) { out.push({ line: l.id, at: i }); i = t.indexOf(q, i + q.length); }
  }
  return out;
}

/** In the shared copy, the lines Maya removed before sharing. */
export const REMOVED = [3, 7];
