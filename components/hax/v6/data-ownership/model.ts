// Data Ownership's data: pure, with no React. Built on 17 Dec from how ChatGPT, Claude and Codex let
// people control what happens to their own chats:
//   · ChatGPT's Data controls: one "Improve the model for everyone" switch (it also covers Codex on
//     personal plans), Export data (a request; the file comes as a link that expires after 24 hours)
//     and Delete all chats. A thumbs rating can send that conversation for review even with the
//     switch off.
//   · Claude's privacy settings: one "Help improve Claude" choice that says how long data is kept
//     under each answer (on: up to 5 years; off: 30 days), applying to new and resumed chats, and
//     noting that data already used for training can't be pulled back. Feedback sends the chat.
//   · Team and Enterprise plans: chats aren't used for training by default, and the admin's policy
//     shows as a setting the person can see but not change.
//   So Settings shows the one switch in plain words, what each side means and how long data is kept,
//   with the choice dated; turning it off says what it can't undo; export and delete are there too.
//   A thumbs-down asks before it includes the chat, with No as the default. In a shared channel, one
//   person's choice covers only their own messages.
// Unlike Consent (asking before each use) and Incognito Mode (one chat with no history), this is the
// standing place where people see, take out, delete and set the use of everything they've shared.
// The assistant, the company and the dates are invented for the example. Everything is simulated.

export const TODAY = "17 Dec";
export const CHOSEN_ON = "3 Nov";
export const POLICY = { by: "Priya Shah", role: "admin", workspace: "Acme", since: "2 Dec" };

export type Scene = "on" | "turning" | "off" | "rating" | "export" | "policy";

export const SCENES: { id: Scene; chip: string }[] = [
  { id: "on", chip: "Sharing on" },
  { id: "turning", chip: "Turning off" },
  { id: "off", chip: "Sharing off" },
  { id: "rating", chip: "Rating asks" },
  { id: "export", chip: "Export ready" },
  { id: "policy", chip: "Workspace policy" },
];

export type Rating = "none" | "up" | "asking" | "sent";

export type World = {
  /** personal plan (the person decides) or Acme's team workspace (the admin decides) */
  plan: "personal" | "team";
  /** "Improve Atlas for everyone" */
  improve: boolean;
  since: string;
  /** the inline "what turning off can't undo" step is showing */
  confirmOff: boolean;
  exp: { status: "idle" | "preparing" | "ready"; pct: number };
  del: "idle" | "confirm" | "done";
  /** the thumbs rating in Chat, and whether the conversation went with it */
  rating: Rating;
  included: boolean;
  /** the rating in the shared channel, and whether the person's own messages went with it */
  shared: { rating: Rating; included: boolean };
};

export const START: World = {
  plan: "personal", improve: true, since: CHOSEN_ON, confirmOff: false,
  exp: { status: "idle", pct: 0 }, del: "idle",
  rating: "none", included: false,
  shared: { rating: "none", included: false },
};

// What each side of the switch means, and how long data is kept under it.
export const CHOICE = {
  title: "Improve Atlas for everyone",
  on: "New and resumed chats may be used to train future models, with names and emails removed. Kept up to 5 years.",
  off: "Chats aren't used for training. Deleted chats are erased within 30 days.",
  either: "Either way, your chats stay in your history until you delete them, and they're never sold.",
  cantUndo: "Chats already used to train a model can't be taken back out of it. From now on, nothing new is used.",
  turnedOn: "Applies to new and resumed chats from today. Older chats stay out.",
};

export const EXPORT = {
  file: "atlas-export-17-dec.zip",
  size: "18 MB",
  expires: "18 Dec, 2:40 PM",
  what: "Every chat, file and memory, as a .zip.",
};

export const CHAT_COUNT = 48;

// Chat: Maya asks for the renewal email; she rates the reply.
export const ASK = "Draft a short renewal email to Dana at Northwind";
export const REPLY = [
  "Subject: Northwind's renewal: two options before 14 Feb",
  "Hi Dana, ahead of your renewal on 14 Feb, here are two ways to set up next year: renew all 120 seats at this year's price, or move to 90 seats on a two-year term at 12% off. Happy to walk through either on Thursday.",
  "Best, Maya",
];
export const REASONS = ["Wrong facts", "Too long", "Wrong tone", "Other"];

export const FEEDBACK = {
  include: "Include this conversation",
  includeNote: "Sends this whole chat (2 messages) to the Atlas team for review. Kept up to 5 years, even with Improve Atlas off.",
  leaveOff: "Leave it off to send only your rating and note.",
  locked: `${POLICY.workspace}'s workspace doesn't allow sharing chats with feedback (set by ${POLICY.by}). Only your rating and note are sent.`,
};

// Shared UI: #deals, a channel with Atlas; the viewer is Maya. Her choice covers only her messages.
export const CHANNEL = {
  name: "#deals",
  people: 8,
  thread: [
    { who: "Jordan Lee", text: "@Atlas what did Dana say about seats on last week's call?" },
    { who: "Maya Chen", text: "And draft a reply we can send her today." },
  ],
  reply: "Dana said they'll likely drop to about 90 seats. I've drafted a reply offering 90 seats on a two-year term at 12% off.",
  others: "Jordan's and everyone else's messages follow their own choice. Your setting never covers them, and theirs never covers you.",
};
