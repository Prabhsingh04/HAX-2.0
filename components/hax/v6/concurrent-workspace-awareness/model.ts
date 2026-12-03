// Concurrent Workspace Awareness's data: pure, with no React. From the pattern's spec on the HAX
// Components board (rewritten 3 Dec from how agent tools notice edits made while they work):
//   · Claude Code refuses to write a file that changed since it read it ("modified since read, either
//     by the user or by a linter") and reads it again. It can't tell a person's edit from a formatter
//     or an autosave, and users report it reverting to stale content.
//   · Codex runs each task in its own worktree, so it doesn't see the person's edits until merge.
//   · ChatGPT canvas: the person can type in the document; a selection gets a targeted edit, and with
//     none the model leans toward rewriting the whole piece.
//   · None says how it read a change. Here the agent stops before writing again, lists every change
//     since it last read, with who made it, and says how it is treating each: as the person's
//     override (kept, never reverted), as feedback (applied elsewhere too), or as unrelated (left
//     alone). The person can change that, and an ambiguous change is asked about.
// The runbook and its edits are invented for the example. Everything is simulated.

export type Reading = "override" | "feedback" | "unrelated";
export const READING: Record<Reading, { label: string; short: string }> = {
  override: { label: "Your call: keep it here", short: "Keep it here" },
  feedback: { label: "Feedback: apply it elsewhere too", short: "Apply elsewhere too" },
  unrelated: { label: "Not about my work: leave it", short: "Leave it" },
};

export const DOC = { title: "Runbook: roll back payments-api", agent: "Deploy agent", lastRead: "14:48", now: "14:52", you: "Maya Chen" };

export type Step = { id: string; n: number; text: string; part: "before" | "rollback"; by?: string };

export const STEPS: Step[] = [
  { id: "s1", n: 1, part: "before", text: "Confirm the alert: EU checkout error rate above 1%." },
  { id: "s2", n: 2, part: "before", text: "Open the deploy dashboard for payments-api." },
  { id: "s3", n: 3, part: "before", text: "Find the last good version in the deploy log." },
  { id: "s4", n: 4, part: "rollback", text: "Roll back one region at a time; wait 5 minutes between regions.", by: "Maya" },
  { id: "s5", n: 5, part: "rollback", text: "After each region, check its error rate on the dashboard." },
  { id: "s6", n: 6, part: "rollback", text: "Post the rollback in #payments-oncall." },
  { id: "s7", n: 7, part: "rollback", text: "If errors stay above 1% after 10 minutes, page the payments lead." },
];
export const S7_FEEDBACK = "If errors stay above 1% after 5 minutes, page the payments lead.";
export const S8 = { id: "s8", n: 8, part: "rollback" as const, text: "Record the rollback and its times in the incident." };
export const CONTACTS = { before: "Payments lead: Dev Patel, on call this week.", after: "Payments lead: Ana Ruiz from 8 Dec; Dev Patel until then.", by: "Dev Patel" };

export type Change = {
  id: string;
  who: string;
  /** A person, or a tool such as a formatter. */
  kind: "person" | "tool";
  where: string;
  before: string;
  after: string | null;
  reading: Reading;
  /** Why the agent read it that way. */
  why: string;
  /** What "feedback" would do, when it applies elsewhere. */
  elsewhere?: string;
  /** A change the agent can't read without asking. */
  ask?: { question: string; options: { id: string; label: string; result: string }[] };
};

export const CHANGES: Change[] = [
  {
    id: "c1", who: "Maya Chen", kind: "person", where: "Step 4, in my section",
    before: "…wait 10 minutes between regions.", after: "…wait 5 minutes between regions.",
    reading: "override",
    why: "You changed a step I wrote. I keep yours and won't put it back.",
    elsewhere: "Step 7 also waits 10 minutes. As feedback, I'd make that 5 too.",
  },
  {
    id: "c2", who: "Maya Chen", kind: "person", where: "Step 6, in my section",
    before: "Post the rollback in #payments-oncall.", after: null,
    reading: "override",
    why: "You removed a step I wrote, and I can't tell why.",
    ask: {
      question: "Drop the notification, or are you moving it?",
      options: [
        { id: "drop", label: "Drop it", result: "Step 6 is gone, and I won't add a notification step again." },
        { id: "move", label: "I'm moving it to Contacts", result: "I'll leave the notification to you in Contacts and won't add it back here." },
      ],
    },
  },
  {
    id: "c3", who: "Formatter (on save)", kind: "tool", where: "Steps 1–3",
    before: "Steps 1–3, one line each", after: "The same words, re-wrapped at 80 characters",
    reading: "unrelated",
    why: "Only line breaks changed, made by a tool. Not a signal about the content.",
  },
  {
    id: "c4", who: "Dev Patel", kind: "person", where: "Contacts, not my section",
    before: CONTACTS.before, after: CONTACTS.after,
    reading: "unrelated",
    why: "Someone else's edit outside my section. I leave it as it is, and I'll page whoever it names.",
  },
];
