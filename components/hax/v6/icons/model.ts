// Icons' data: pure, with no React. Rebuilt on 8 Dec from how products show that AI is present and active:
//   · Zoom's AI Companion and Google Meet's note-taking show everyone in the meeting an icon while the AI
//     is on, not just the person who turned it on.
//   · Operating systems show a small dot while the microphone or camera is in use; people learn to read
//     “something is listening” from one familiar mark.
//   · Browser agents mark the tab they're working in, and collaborative docs show who is in a doc and
//     where their cursor is.
//   So: one familiar icon, the agent's own mark, wherever it's present; a small second icon for what it's
//   doing right now (reading, editing, paused), always with words; shown to everyone affected, not just
//   the person it works for; one click to see who it works for and to pause it; and motion only while
//   it's active, which people can turn off.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Act = "idle" | "reading" | "editing" | "paused";
export const ACTS: Record<Act, { word: string; line: string }> = {
  idle: { word: "Here", line: "Atlas can read this doc when Maya asks. It isn't doing anything now." },
  reading: { word: "Reading", line: "Atlas is reading this doc for Maya. It changes nothing." },
  editing: { word: "Editing", line: "Atlas is editing “Risks” for Maya. Its changes are marked." },
  paused: { word: "Paused", line: "Maya paused Atlas. It won't read or change this doc until she resumes it." },
};
export const DOC = "Starter launch plan";
export const PEOPLE = [
  { name: "Maya Chen", initials: "MC" },
  { name: "Jordan Lee", initials: "JL" },
  { name: "Priya Shah", initials: "PS" },
];

export type World = { act: Act; before: Act; open: boolean; animate: boolean; tabTitle: boolean };
export const START: World = { act: "idle", before: "idle", open: false, animate: true, tabTitle: true };
