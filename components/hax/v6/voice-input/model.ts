// Voice Input's data: pure, with no React. Rebuilt on 8 Dec from how agent products take speech:
//   · Claude, ChatGPT and Codex keep two things apart: dictation turns speech into text in the message
//     box to read and change before sending, and voice mode is a spoken conversation that talks back.
//   · ChatGPT's dictation shows the words as you speak; Claude Code's /voice holds a key to talk and
//     puts the words in the input, which you send with Enter.
//   · Claude's voice mode isn't offered everywhere (not in Cowork or Code), and its non-English
//     dictation is in beta; ChatGPT keeps dictation audio for as long as the chat stays in history, and
//     Claude asks before keeping recordings to improve dictation.
//   So: a mic that fills the box, never sends; the words shown as they're heard, with a word it's unsure
//   of marked to check; Stop keeps the text, Cancel throws it away; a separate Talk mode that says it
//   speaks back; a plain way out when the microphone is blocked; and in a shared space, everyone sees
//   when Atlas is listening and anyone can stop it.
// The agent, the company and the people are invented for the example. Everything is simulated.

/** What Maya says, word by word; the index of the word the transcriber is unsure of. */
export const SPOKEN = ["Move", "the", "Starter", "launch", "review", "to", "Thursday", "and", "loop", "in", "Dana", "from", "finance."];
export const UNSURE = 10;
export const UNSURE_ALT = ["Dana", "Donna"] as const;

/** The voice conversation, line by line. */
export const TALK = [
  { who: "Maya Chen", text: "What's still open before the Starter launch?" },
  { who: "Atlas", text: "Two things: the EU payments fix, owned by Priya, and the pricing page copy, due Wednesday." },
  { who: "Maya Chen", text: "Remind Priya about the fix tomorrow morning." },
  { who: "Atlas", text: "I'll ask before sending anything. Want me to draft the reminder in the chat?" },
] as const;

export const LANGS = ["English", "Español (beta)", "हिन्दी (beta)"] as const;
export const VOICES = ["Calm", "Bright"] as const;

export type Mode = "ready" | "dictating" | "review" | "talking" | "blocked";
export type World = {
  mode: Mode;
  heard: number; // words heard so far
  text: string; // what's in the box
  base: string; // what was in the box before dictating
  pick: (typeof UNSURE_ALT)[number] | null; // the unsure word, once checked
  talked: number; // lines of the voice conversation so far
  muted: boolean;
  sent: string | null;
  transcript: boolean; // the finished voice conversation, kept in the chat
  lang: (typeof LANGS)[number];
  keepAudio: boolean;
  voice: (typeof VOICES)[number];
  huddle: "listening" | "stopped";
  stoppedBy: string | null;
};
export const START: World = { mode: "ready", heard: 0, text: "", base: "", pick: null, talked: 0, muted: false, sent: null, transcript: false, lang: "English", keepAudio: false, voice: "Calm", huddle: "listening", stoppedBy: null };

/** The words heard so far, as text in the box. */
export const heardText = (n: number, pick: string | null = null, base = "") => [base.trim(), SPOKEN.slice(0, n).map((w, i) => (i === UNSURE && pick ? pick : w)).join(" ")].filter(Boolean).join(" ");
export const clock = (n: number) => `0:${String(Math.min(59, Math.round(n * 0.4))).padStart(2, "0")}`;
