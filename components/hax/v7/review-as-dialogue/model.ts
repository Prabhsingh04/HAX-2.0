// Review as Dialogue's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 3 Dec from how agent tools take review feedback):
//   · Codex: inline comments on diff lines are "review guidance"; "@codex fix the P1 issue" on a pull
//     request starts a task that pushes the fix.
//   · ChatGPT canvas: Suggest edits leaves inline comments, each with Apply; Show changes compares
//     versions, and version history restores an earlier one.
//   · Claude Code GitHub Actions: "@claude" in a pull request comment makes the change and pushes it.
//   · In all three, each comment is an instruction the agent carries out. None lets the agent answer a
//     comment with a question, or say why it kept something, and none asks the reviewer to settle
//     each point before the next version. Here every comment is a thread: the agent revises, asks one
//     question, or pushes back with its reason, and the reviewer settles it. The next version is
//     built from the settled threads and shows what changed.
// The bank's fee notice is invented for the example. Everything is simulated.

export type ThreadId = "c1" | "c2" | "c3";
export type ReplyKind = "revised" | "asks" | "pushes-back";

export type Paragraph = { id: string; text: string; thread?: ThreadId };

export const DOC = { title: "Customer notice: wire transfer fees", agent: "Comms agent", you: "Maya Chen", sentAt: "14:20", repliedAt: "14:22" };

export const V1: Paragraph[] = [
  { id: "p1", text: "Subject: Changes to wire transfer fees" },
  { id: "p2", text: "Starting 1 January, wire transfers cost $30.", thread: "c1" },
  { id: "p3", text: "Premium customers are not affected.", thread: "c2" },
  { id: "p4", text: "The fee covers same-day processing through our partner bank." },
  { id: "p5", text: "We apologise for any inconvenience.", thread: "c3" },
];

export type Option = { id: string; label: string; after: string | null; note?: string };

export type Thread = {
  id: ThreadId;
  on: string;
  comment: string;
  kind: ReplyKind;
  reply: string;
  /** What the agent proposes, or null to cut the line. Revised threads only. */
  after?: string | null;
  rests?: string;
  /** How the reviewer settles it. The first is the agent's own proposal. */
  options: Option[];
};

export const THREADS: Thread[] = [
  {
    id: "c1", on: "p2",
    comment: "Say it's going up from $25. People will compare.",
    kind: "revised",
    reply: "Changed it to give the old and the new fee, and that it's outgoing wires only.",
    after: "Starting 1 January, outgoing wire transfers go up from $25 to $30.",
    options: [{ id: "resolve", label: "Resolve", after: "Starting 1 January, outgoing wire transfers go up from $25 to $30." }],
  },
  {
    id: "c2", on: "p3",
    comment: "Is that right for Business Premium too?",
    kind: "asks",
    reply: "Not quite. Premium stays free, but Business Premium goes from $15 to $20. Should the notice say so?",
    rests: "Pricing v7, wire fees by plan",
    options: [
      { id: "add", label: "Yes, add a line", after: "Premium customers still send wires free. Business Premium wires go up from $15 to $20." },
      { id: "own", label: "No, they get their own notice", after: "Premium customers still send wires free.", note: "Business Premium left for its own notice" },
    ],
  },
  {
    id: "c3", on: "p5",
    comment: "Cut this line.",
    kind: "pushes-back",
    reply: "A customer notice needs a line saying what to do next, so I replaced the apology with one instead of leaving none.",
    after: "Questions? Reply to this email or call 1-800-555-0142.",
    rests: "Notices policy §4",
    options: [
      { id: "keep", label: "Keep your line", after: "Questions? Reply to this email or call 1-800-555-0142." },
      { id: "cut", label: "Cut it anyway", after: null, note: "Cut by you, against Notices policy §4" },
    ],
  },
];

export type Answers = Partial<Record<ThreadId, string>>;

export const optionOf = (t: Thread, a: Answers) => t.options.find((o) => o.id === a[t.id]);
export const settled = (a: Answers) => THREADS.every((t) => !!a[t.id]);

// version 2, built from the settled threads
export function v2(a: Answers): Paragraph[] {
  return V1.flatMap((p) => {
    const t = THREADS.find((x) => x.on === p.id);
    const o = t && optionOf(t, a);
    if (!t || !o) return [p];
    return o.after === null ? [] : [{ ...p, text: o.after }];
  });
}

export const KIND_LABEL: Record<ReplyKind, string> = { revised: "Revised", asks: "Asks you", "pushes-back": "Kept a line" };
