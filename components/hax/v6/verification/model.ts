// Verification's data: pure, with no React. Built on 14 Dec from how Claude, ChatGPT and Codex stop
// at the one step that can't be taken back and ask, in the thread, before they take it:
//   · ChatGPT's agent pauses on a card before it sends or buys ("Confirm before I send"), showing
//     exactly what will happen: the recipient, the subject, the text, the amount.
//   · Claude's tool-permission prompt names the tool and its request, with Allow once, Always allow
//     for this chat, and Deny.
//   · Claude Code and Codex ask "Run this command?" with the exact command, which can be approved,
//     edited first, or rejected with a word on what to do instead.
//   · After it's done, the result is recorded where the card was, with an undo window where one
//     exists ("Sent · Undo"), and a plain "can't be undone" where it doesn't.
//   So the card shows the whole payload, lets the person change it, and only then confirms or cancels;
//   a message typed meanwhile cancels the step; Settings says which actions always ask.
// Unlike Pre-Action Handshake (agreeing a plan before work starts) or Permission Mode (what the agent
// may do in general), this is the one card at the moment of one irreversible step.
// The agent, the companies and the people are invented for the example. Everything is simulated.

export type Scene = "email" | "seats" | "command";
export type Step = "ask" | "edit" | "done" | "cancelled" | "undone";

export type Ask = "always" | "once";
export type UndoSecs = 5 | 10 | 20 | 30;
export type Allowed = "stripe" | "release";

export type Email = { to: string; cc: string; subject: string; body: string };

export type World = {
  scene: Scene;
  step: Step;
  /** seconds left to undo a sent email (0 once the window has closed) */
  undoLeft: number;
  email: Email;
  cmd: string;
  /** how a tool call or command was allowed */
  how: "once" | "always" | null;
  /** what the person typed instead of confirming (cancels the step) */
  note: string | null;
  settings: { email: Ask; billing: Ask; commands: "always" | "allowed"; undoSecs: UndoSecs; allowed: Allowed[] };
  shared: { reminded: boolean };
};

// Sending the renewal email (ChatGPT agent's "Confirm before I send"): undoable for a few seconds.
export const FROM = "Maya Chen · Gmail";
export const EMAIL: Email = {
  to: "Dana Ortiz <dana.ortiz@northwind.com>",
  cc: "Jordan Lee",
  subject: "Northwind's renewal: two options before 14 Feb",
  body: [
    "Hi Dana,",
    "",
    "Thanks for the call last week. Ahead of your renewal on 14 Feb, here are two ways we could set up next year:",
    "1. Renew all 120 seats for a year at this year's price.",
    "2. Move to 90 seats on a two-year term, at 12% off.",
    "",
    "Happy to walk through either on Thursday.",
    "",
    "Best, Maya",
  ].join("\n"),
};
export const ATTACHMENT = "Northwind-renewal-options.pdf";
export const ASK_EMAIL = "Send Dana the renewal email with both options.";
export const SENT_AT = "14:06";

// Removing seats in Stripe (Claude's tool-permission prompt): can't be undone.
export const ASK_SEATS = "Dana picked option 2. Drop Northwind to 90 seats in Stripe.";
export const TOOL = { app: "Stripe", name: "update_subscription" };
export const SEATS_ROWS: { k: string; v: string }[] = [
  { k: "Customer", v: "Northwind Ltd" },
  { k: "Seats", v: "120 → 90" },
  { k: "Term", v: "1 year → 2 years, 12% off" },
  { k: "Next invoice", v: "€158,400 on 14 Feb" },
];
export const SEATS_WARN = "This can't be undone. The 30 people removed lose access today, and seats added back later are billed at 2027 prices.";
export const SEATS_REQUEST = {
  customer: "cus_N8w21",
  subscription: "sub_1Qk7Fz",
  quantity: 90,
  previous_quantity: 120,
  term_months: 24,
  coupon: "RENEW12",
  proration_behavior: "none",
  effective: "now",
};
export const SEATS_DONE = "Done. Northwind is on 90 seats for two years at 12% off. The next invoice is €158,400 on 14 Feb.";
export const SEATS_AT = "14:07";

// Releasing the new price list (Claude Code / Codex "Run this command?"): no undo, only a new release.
export const ASK_CMD = "Release the 2027 price list with Northwind's deal.";
export const REPO = "acme/pricing";
export const CMD = "npm run release -- --env production";
export const CMD_RULE = "npm run release";
export const CMD_STEPS = ["Ran npm test · 14 passed", "Built price list v2027.2"];
export const CMD_WARN = "No undo: customers see the new prices as soon as it runs. To go back, release v2027.1 again.";
export const envOf = (cmd: string) => (/staging/.test(cmd) ? "staging" : /production|prod\b/.test(cmd) ? "production" : "the default environment");
export const cmdLog = (cmd: string) => [`$ ${cmd}`, "✓ Built price list v2027.2", envOf(cmd) === "staging" ? "✓ Published to staging.acme.com/pricing" : "✓ Published to acme.com/pricing"];

export const SCENE_ASK: Record<Scene, string> = { email: ASK_EMAIL, seats: ASK_SEATS, command: ASK_CMD };

/** What each step is, said plainly: for the record, the shared channel and the signal. */
export const ACTION: Record<Scene, { what: string; undo: string }> = {
  email: { what: "Send the renewal email to Dana Ortiz", undo: "undo window after sending" },
  seats: { what: "Remove 30 seats from Northwind's subscription in Stripe", undo: "can't be undone" },
  command: { what: `Run ${CMD_RULE} in ${REPO}`, undo: "can't be undone; release the old version to go back" },
};

export const ALLOWED_LABEL: Record<Allowed, { label: string; scope: string }> = {
  stripe: { label: `${TOOL.app} · ${TOOL.name}`, scope: "This chat" },
  release: { label: CMD_RULE, scope: REPO },
};

export const UNDO_OPTIONS: UndoSecs[] = [5, 10, 20, 30];

export const START: World = {
  scene: "email", step: "ask", undoLeft: 0, email: EMAIL, cmd: CMD, how: null, note: null,
  settings: { email: "always", billing: "always", commands: "always", undoSecs: 10, allowed: [] },
  shared: { reminded: false },
};

// Shared UI: #deals, where the team sees what Atlas did for Maya, and what it's waiting on her for.
export const CHANNEL = "#deals";
