// Autocomplete's data: pure, with no React. Rebuilt on 8 Dec from how products complete text as you type:
//   · Gmail's Smart Compose and GitHub Copilot show the rest of a sentence as grey text after the caret;
//     Tab takes it, Esc or typing something else drops it. Copilot can take it a word at a time.
//   · Claude Code and chat apps open a list when you type @, for files or people, picked with the keys.
//   · Gmail lets people turn Smart Compose off, and separately stop it learning from their own writing.
//   · A completion can state a fact (a date, a number) the person didn't type; they need to see where it
//     came from before they take it.
//   So: grey text only at the end of what's typed, never selected for you; Tab takes all, Ctrl/⌘+→ one
//   word, Esc drops it, and typing something else drops it too; a fact says where it's from; @ opens a
//   list worked with the keys; in shared places only the writer sees suggestions; and both suggestions
//   and personal sources can be turned off.
// The company and the people are invented for the example. Everything is simulated.

export const BASE = "Hi Priya, thanks for the staging logs. ";
export const GHOST = "The launch is now on 12 Dec, so the EU payments fix can ship first.";
export const SOURCE = "12 Dec is from the Starter launch plan, updated 5 Dec.";
export const GENERAL = "I'll take a look and get back to you today.";
export const MENTION_AT = " Looping in @";
export const PEOPLE = [
  { id: "jordan", name: "Jordan Lee", note: "Payments" },
  { id: "priya", name: "Priya Shah", note: "Payments" },
  { id: "plan", name: "Starter launch plan", note: "Doc" },
];

export type World = { text: string; dismissed: boolean; active: number; closed: boolean; sent: string | null; on: boolean; personal: boolean };
export const START: World = { text: BASE, dismissed: false, active: 0, closed: false, sent: null, on: true, personal: true };

/** The completion still to show: only while what's typed follows it exactly, at the end. */
export const ghostOf = (w: World): string | null => {
  if (!w.on || w.dismissed || !w.text.startsWith(BASE)) return null;
  const s = w.personal ? GHOST : GENERAL;
  const typed = w.text.slice(BASE.length);
  return s.startsWith(typed) && typed.length < s.length ? s.slice(typed.length) : null;
};
/** The open @ list: the word after the last @ at the end, if any. */
export const mentionOf = (text: string): string | null => {
  const m = /(?:^|\s)@([\w ]{0,20})$/.exec(text);
  return m ? m[1] : null;
};
export const matches = (q: string) => PEOPLE.filter((p) => p.name.toLowerCase().startsWith(q.toLowerCase().trimStart()));
export const nextWord = (g: string) => (/^\s*\S+\s?/.exec(g)?.[0] ?? g);
