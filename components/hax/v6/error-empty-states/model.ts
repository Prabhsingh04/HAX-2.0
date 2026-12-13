// Error & Empty States' data: pure, with no React. Built on 13 Dec from how Claude, ChatGPT and Codex
// show what went wrong, or that there's nothing to show, inside the conversation rather than in a
// dialog:
//   · A reply cut off by a dropped connection keeps the text it had, with a red line under it
//     ("Network error", "Something went wrong while generating the response", Claude's "response was
//     interrupted") and Retry; Claude also offers Continue when a reply stops at its maximum length.
//   · A usage limit says when it resets ("You've reached your limit… resets at 3:00 PM"), keeps what
//     the person typed, and offers another model or waiting.
//   · A tool or connector that fails shows on its own step ("Couldn't reach Google Drive"), with
//     Reconnect, and the answer says what it's missing instead of filling the gap.
//   · Codex: a task that fails shows the command and the log line ("npm: command not found"), with
//     Retry and the environment's settings; a task can also finish with nothing to change.
//   · Empty: a new chat greets and suggests; a search of past chats with no match says so with Clear
//     search; a search that found nothing says what it searched and how to widen it.
//   So every state says what happened in plain words, what was kept, and one next step; the code
//   behind an error is under Details, never shown alone.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Scene = "new" | "cutoff" | "tool" | "limit" | "nothing" | "task";

export const SCENES: { id: Scene; chip: string }[] = [
  { id: "new", chip: "New chat" },
  { id: "cutoff", chip: "Cut off" },
  { id: "tool", chip: "Tool failed" },
  { id: "limit", chip: "Limit reached" },
  { id: "nothing", chip: "Nothing found" },
  { id: "task", chip: "Task failed" },
];

export type Model = "pro" | "lite";
export const MODELS: { id: Model; label: string; note: string }[] = [
  { id: "pro", label: "Atlas Pro", note: "Best for long drafts and analysis." },
  { id: "lite", label: "Atlas Lite", note: "Faster, for short replies. Separate limit." },
];
export const modelLabel = (m: Model) => MODELS.find((x) => x.id === m)!.label;
export const RESETS = "3:00 PM";

export type World = {
  scene: Scene;
  /** the next step was taken: retried, reconnected, switched model, widened the search, tests ran */
  fixed: boolean;
  /** how the cut-off reply was recovered */
  how: "retry" | "continue" | null;
  /** Codex: retries that failed the same way before the environment was fixed */
  attempts: number;
  model: Model;
  notify: boolean;
  /** the person's draft kept in the box (the limit scene) */
  draft: string;
  settings: { details: boolean; suggestions: boolean; onLimit: "ask" | "lite"; node: boolean };
  shared: { asked: boolean };
};

export const DRAFT = "Now a shorter version for Slack, three lines at most";

export const START: World = {
  scene: "new", fixed: false, how: null, attempts: 0, model: "pro", notify: false, draft: DRAFT,
  settings: { details: false, suggestions: true, onLimit: "ask", node: false },
  shared: { asked: false },
};

// New chat: a greeting and a few starting points, as ChatGPT's and Claude's new chats show.
export const GREETING = "Good afternoon, Maya. What should we work on?";
export const SUGGESTIONS = [
  "Draft the Northwind renewal email to Dana",
  "Is Northwind likely to renew?",
  "Find my notes from the Northwnd call",
];

// Cut off: the email stops partway; what came through is kept.
export const ASK_EMAIL = "Draft the renewal email to Dana at Northwind: two options before 14 Feb";
export const EMAIL_PARTIAL = [
  "Subject: Northwind's renewal: two options before 14 Feb",
  "Hi Dana,",
  "Thanks for the call last week. Ahead of your renewal on 14 Feb, here are two ways we could",
];
export const EMAIL_REST = [
  "Thanks for the call last week. Ahead of your renewal on 14 Feb, here are two ways we could set up next year:",
  "1. Renew all 120 seats for a year at this year's price.",
  "2. Move to 90 seats on a two-year term, at 12% off.",
  "Happy to walk through either on Thursday.",
  "Best, Maya",
];
export const CUTOFF = {
  title: "Network error",
  text: "The reply stopped partway because the connection dropped. What came through is kept above.",
  code: "ERR_NETWORK_CHANGED · request req_8f2c41 · 14:02",
};

// Tool failed: Drive's sign-in expired, so the pricing sheet couldn't be read.
export const ASK_RENEW = "Is Northwind likely to renew, and what should I offer?";
export const TOOL = {
  ok: { label: "Read Salesforce", detail: "Northwind account and its 6 open tickets" },
  failed: { label: "Couldn't reach Google Drive", detail: "pricing-2027.xlsx", why: "Your Google Drive sign-in expired on 12 Dec, so Atlas couldn't open pricing-2027.xlsx.", code: "drive.auth · 401 token_expired" },
  fixed: { label: "Read Google Drive", detail: "pricing-2027.xlsx" },
};
export const RENEW_PARTIAL = "Likely to renew, but at fewer seats: active seats are down 38% since March, and two of the six open tickets are P1s.";
export const RENEW_GAP = "I couldn't open the pricing sheet in Drive, so I can't suggest a discount yet. I've left the offer out rather than guess one.";
export const RENEW_FULL = "Offer 90 seats on a two-year term at 12% off, the most the 2027 pricing sheet allows without approval. It keeps the account at €158k a year.";

// Limit reached: the person's next message is kept in the box.
export const LIMIT = {
  title: `You've reached your Atlas Pro limit`,
  text: `It resets at ${RESETS}. Your message is kept in the box.`,
};
export const SLACK_REPLY = "Northwind renews 14 Feb. Two options: 120 seats for a year at today's price, or 90 seats for two years at 12% off. Walking Dana through both Thursday.";

// Nothing found: a misspelt name; say what was searched and how to widen it.
export const ASK_NOTES = "Find my notes from the Northwnd call";
export const SEARCHED = ["Google Drive", "Notion"];
export const WIDEN = [
  { id: "spelling", label: `Search "Northwind" instead` },
  { id: "everywhere", label: "Include archived notes" },
];
export const FOUND = [
  { title: "Northwind QBR notes", where: "Notion · 3 Dec" },
  { title: "Call with Dana (Northwind)", where: "Google Drive · 28 Nov" },
];

// Task failed (Codex): the tests can't run because the environment has no npm.
export const ASK_TESTS = "Run the pricing tests before I send the offer";
export const TASK = {
  title: "Run pricing tests",
  repo: "acme/pricing",
  failed: "Couldn't run the tests: npm isn't installed in this environment. Nothing in the repo was changed.",
  log: ["$ npm test", "bash: npm: command not found"],
  passed: "Ran 14 tests in 9s. All passed.",
  nothing: "No changes made: nothing needed fixing.",
};

// Search chats: the history list, and what it says when nothing matches.
export const CHATS = [
  { title: "Northwind renewal email", when: "Today" },
  { title: "Q1 pricing questions", when: "Yesterday" },
  { title: "Kestrel owner handover", when: "9 Dec" },
];

// Shared UI: a scheduled digest in #deals that couldn't post; only its owner can reconnect.
export const DIGEST = {
  channel: "#deals",
  title: "Monday renewal digest",
  failed: "Couldn't post this week's renewal digest: the Salesforce connection it uses (Maya Chen's) needs signing in again.",
  kept: "Last week's digest is still pinned. Nothing was posted with missing data.",
  code: "salesforce · 401 session_expired · 9:00 AM",
};
