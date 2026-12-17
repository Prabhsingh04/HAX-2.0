// Incognito Mode's data: pure, with no React. Built on 17 Dec from how ChatGPT and Claude offer a chat
// that isn't kept:
//   · ChatGPT's Temporary Chat: a toggle at the top of a new chat. The chat won't appear in history,
//     won't use or create memories, isn't used to train models, and is kept up to 30 days for safety,
//     then deleted. In a workspace, the workspace's retention policy still applies.
//   · Claude's incognito chat: a ghost icon on a new chat; the chat is clearly marked the whole time,
//     isn't saved to history or memory, and is gone once you leave it.
//   · Neither lets an ongoing chat switch over: you start a new one. Connected apps don't reuse their
//     saved permissions, so they ask again.
//   So the toggle only shows on a new chat; once on, a marker sits on the header and the prompt box
//   with one line saying what's kept and for how long; leaving warns first, with Copy.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Phase = "new" | "chat" | "left";
export type TurnKind = "ask" | "drive" | "memory" | "other";
export type Turn = { kind: TurnKind; text: string };
export type Drive = "none" | "asking" | "allowed" | "declined" | "off";

export type World = {
  /** this chat is incognito (set only on a new chat) */
  incognito: boolean;
  /** the Acme workspace, where the admin's retention policy applies, instead of a personal account */
  workspace: boolean;
  phase: Phase;
  turns: Turn[];
  /** Google Drive in an incognito chat: its saved permission isn't used, so it asks again */
  drive: Drive;
  /** the "This chat won't be saved" panel is open */
  leaving: boolean;
  copied: boolean;
  settings: { warnLeave: boolean; apps: "ask" | "off"; memory: boolean };
  /** the Acme admin's controls (Shared UI) */
  admin: { allowed: boolean; retention: "90d" | "1y" };
};

export const START: World = {
  incognito: false, workspace: false, phase: "new", turns: [], drive: "none", leaving: false, copied: false,
  settings: { warnLeave: true, apps: "ask", memory: true },
  admin: { allowed: true, retention: "1y" },
};

export const SAFETY_DAYS = 30;
export const retentionLabel = (r: World["admin"]["retention"]) => (r === "1y" ? "1 year" : "90 days");

/** The one line that says what's kept and for how long; it stays under the prompt box the whole time. */
export const keptLine = (w: World) =>
  w.workspace
    ? `Not in your history and no memory. Acme's retention policy still applies: chats are kept ${retentionLabel(w.admin.retention)}.`
    : `Not in your history, no memory, not used for training. Kept ${SAFETY_DAYS} days for safety, then deleted.`;

export const GREETING = "What should we work on, Maya?";
export const ASK = "Help me write a short note to Priya asking for a raise before my review";
export const MEMORY_FACT = "Your review with Priya is on 3 March";

// The same ask, answered in a normal chat (memory used) and in an incognito one (no memory).
export const NOTE = [
  "Hi Priya,",
  "Before my review, I'd like to talk about my pay. This year I took on the Northwind and Kestrel renewals and led the move to two-year terms. I'd like to discuss a raise that reflects that.",
  "Could we set aside 15 minutes for it in the review?",
  "Thanks, Maya",
];
export const NORMAL_INTRO = "Here's a note for Priya, timed for your review on 3 March:";
export const NORMAL_USED = "Used 1 memory: your review with Priya is on 3 March.";
export const INCOGNITO_INTRO = "Here's a note for Priya. When is your review? I'll time it to that.";
export const INCOGNITO_USED = "Memory is off in this chat, so Atlas didn't use what it knows about you.";

// Follow-ups in the incognito chat.
export const FOLLOW_DRIVE = "Add my Q4 numbers from Drive";
export const FOLLOW_MEMORY = "Remember my review is on 3 March";
export const DRIVE = {
  file: "q4-sales.xlsx",
  ask: "Google Drive is connected, but incognito chats don't use your saved app permissions.",
  off: "Connected apps are off in incognito chats (your Settings). Paste the numbers here and I'll add them.",
  allowed: "Add this after the second sentence: \"I closed €1.2M in Q4, 118% of my target.\"",
  declined: "OK, I won't open Drive. Paste the numbers here if you'd like them in the note.",
};
export const MEMORY_REPLY = "I can't save that here: incognito chats don't create memories. Start a normal chat and ask again if you want me to remember it.";
export const OTHER_REPLY = "Done. Here's the note with that change.";

// History: the normal chat is saved; an incognito one never appears.
export const NORMAL_TITLE = "Note to Priya about a raise";
export const CHATS = [
  { title: "Northwind renewal email", when: "Today" },
  { title: "Q1 pricing questions", when: "Yesterday" },
  { title: "Kestrel owner handover", when: "9 Dec" },
];

export const NEVER = ["Not in your chat history", "Doesn't use or save memories", "Not used to train Atlas", "Connected apps ask again"];
