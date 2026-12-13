// Handwriting Input's data: pure, with no React. Rebuilt on 8 Dec from how products take handwriting:
//   · Claude, ChatGPT and Codex don't take pen strokes themselves; they read handwriting from a photo or
//     scan. Anthropic's cookbook shows Claude transcribing handwritten notes and forms; it's best with
//     clear, printed writing, and the result is worth checking against the original.
//   · On iPad, Scribble turns Apple Pencil writing into typed text in any text field, so a pen can write
//     into these apps' message boxes; Notes and Freeform keep handwriting and drawings as ink.
//   So: write with a pen where you'd type; the agent turns it into text when you pause, keeps the ink
//   beside it to compare, and asks about anything it can't read for sure (like a date that could be
//   either way round); a drawing stays a drawing unless the person asks; and on a shared board, a
//   transcription says it's the agent's reading and anyone can correct it.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const INK = ["Plan", "the", "launch", "email", "for", "Dana,", "ship", "by", "1/12"];
export const UNSURE = 8;
export const OPTIONS = ["1 December", "12 January"] as const;
export type Pick = (typeof OPTIONS)[number];
export const SKETCH = { boxes: ["Cart", "Checkout", "Receipt"], read: "Three steps: Cart, then Checkout, then Receipt, with an arrow from Checkout back to Cart." };
export const NOTE = { by: "Jordan Lee", ink: "Retro Thurs 3pm?", read: "Retro Thursday 3 pm?" };

export type Step = "writing" | "converted" | "sketch" | "sent";
export type World = {
  step: Step;
  inked: number; // words written so far
  text: string;
  pick: Pick | null;
  showInk: boolean;
  sentKind: "text" | "sketch" | null;
  autoConvert: boolean;
  keepInk: boolean;
  lang: "English" | "Español";
  noteText: string;
  noteFixed: boolean;
  noteEditing: boolean;
};
export const START: World = { step: "writing", inked: 0, text: "", pick: null, showInk: false, sentKind: null, autoConvert: true, keepInk: true, lang: "English", noteText: NOTE.read, noteFixed: false, noteEditing: false };

export const inkText = (n: number) => INK.slice(0, n).join(" ");
/** The converted text, with the unsure date written out once chosen. */
export const converted = (pick: Pick | null) => INK.map((w, i) => (i === UNSURE && pick ? pick : w)).join(" ") + ".";
export const HAND = "'Bradley Hand', 'Segoe Print', 'Comic Sans MS', cursive";
