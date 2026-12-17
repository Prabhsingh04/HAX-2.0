// Personalization's data: pure, with no React. Built on 17 Dec from how the tools learn a preference
// from use and ask before they keep it:
//   · ChatGPT's memory: "Memory updated" under the reply, Manage memories in Settings, each memory
//     readable and deletable, and switches to stop saving or using them.
//   · Claude's memory: it suggests what to remember, and the person reviews and edits it in Settings.
//   · Codex: after the same correction twice, it offers a rule for AGENTS.md as a one-line diff.
//   So: after Maya asks for a table three times, Atlas offers once, in the chat, to make tables the
//   default. It says why (the three chats, linked), shows the rule it would add, and waits for Yes,
//   Not now or Don't suggest this. Yes shows "Preference saved" with Undo and Manage. Settings lists
//   every learned preference with where it came from, and edit, turn off and delete, plus a switch
//   to stop suggestions. Nothing is applied without a yes.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Decision = null | "yes" | "later" | "never";

export type Pref = { id: string; text: string; from: string; on: boolean };

export type World = {
  /** "offer": the third table request and Atlas's offer; "next": the next question, after it */
  scene: "offer" | "next";
  decision: Decision;
  /** the Why? panel on the offer is open */
  why: boolean;
  /** the next answer was shown as text, just this once */
  oneOff: boolean;
  /** what Maya typed as her next question */
  nextAsk: string;
  prefs: Pref[];
  settings: { suggest: boolean; use: boolean };
  shared: { decision: null | "yes" | "later" };
};

// The three times Maya asked for a table: the reason for the offer, each a link to its chat.
export const EVIDENCE = [
  { chat: "Northwind renewal", when: "15 Dec", said: "Can you put the numbers in a table?" },
  { chat: "Kestrel seat count", when: "16 Dec", said: "Table please" },
  { chat: "Q4 renewals", when: "Today", said: "Put the numbers in a table" },
];

export const TABLES: Pref = {
  id: "tables",
  text: "Show numbers as a table when a reply has three or more",
  from: "Suggested after 3 chats · 15 to 17 Dec",
  on: true,
};

export const EARLIER: Pref[] = [
  { id: "spelling", text: "Use British spelling", from: "Saved 2 Dec after 4 chats", on: true },
  { id: "dates", text: "Write dates as 14 Feb, not 2/14", from: "Saved 9 Dec after 2 corrections", on: true },
];

export const START: World = {
  scene: "offer", decision: null, why: false, oneOff: false, nextAsk: "",
  prefs: EARLIER,
  settings: { suggest: true, use: true },
  shared: { decision: null },
};

// The chat: Maya asks about Q4, gets prose, then asks for a table for the third time.
export const ASK = "How did Q4 renewals go?";
export const PROSE = "Q4 closed with 18 renewals worth €1.42M. 3 accounts churned (€210k), and Northwind and Kestrel are still open (€388k).";
export const ASK_TABLE = "Put the numbers in a table";
export const Q4 = [
  { label: "Renewed", n: "18", value: "€1.42M" },
  { label: "Churned", n: "3", value: "€210k" },
  { label: "Still open", n: "2", value: "€388k" },
];

export const OFFER = {
  title: "Show numbers as a table by default?",
  why: "You've asked for a table 3 times this week.",
  change: "Replies with three or more numbers will show them as a table, like the one above. Everything else stays as it is.",
};

// The next question, answered after the offer.
export const NEXT_ASK = "How about January so far?";
export const JAN = [
  { label: "Renewed", n: "4", value: "€312k" },
  { label: "Due this month", n: "9", value: "€760k" },
  { label: "At risk", n: "2", value: "€158k" },
];
export const JAN_PROSE = "January so far: 4 renewals worth €312k, 9 more due this month (€760k), and 2 at risk (€158k), Northwind among them.";

// Shared UI: #renewals, where the channel keeps asking for tables. Only its owner can set a channel default.
export const CHANNEL = {
  name: "#renewals",
  people: 7,
  viewer: "Priya Shah",
  asks: [
    { who: "Jordan Lee", when: "3 Dec" },
    { who: "Maya Chen", when: "10 Dec" },
    { who: "Jordan Lee", when: "12 Dec" },
    { who: "Priya Shah", when: "16 Dec" },
  ],
};
