// Variations' data: pure, with no React. Rebuilt on 13 Dec from how Claude, ChatGPT and Codex offer more
// than one output for a request:
//   · Claude and ChatGPT put Retry under an answer, with a menu of ways to try again (again, shorter,
//     more detailed, another model). Each new answer is added, not swapped in: a “‹ 2 / 3 ›” pager under
//     the answer steps through them, and the conversation carries on from the one on screen.
//   · ChatGPT now and then shows two answers side by side, “Which response do you prefer?”, and keeps
//     the one picked.
//   · Editing a message you sent starts a branch: the message gets its own “‹ 2 / 2 ›” pager, and the
//     earlier branch, with everything after it, stays one click away.
//   · Codex can run a task several times at once (best of N) and shows the attempts as versions to
//     compare and pick from; image tools give several images to choose between.
//   So: every retry is labelled with how it was made and added to the pager; a retry option already
//   used shows its version rather than making a copy; a comparison keeps both answers and marks the
//   preferred one; an edit branches the conversation; the prompt box sets how many versions the next
//   message gets; and a picked image says the others are kept.
// The company, the agent and the people are invented for the example. Everything is simulated.

export const ASK = "Write a subject line and opening for the Northwind renewal email to Dana";
export const ASK_EDITED = "Write a subject line and opening for the Northwind renewal email to Dana. Lead with the one-year option.";
export const ASK_IMAGE = "Make a banner image for the email";

export type VersionId = "a1" | "a2" | "a3" | "a4" | "a5" | "a6" | "b1";
export type Version = { id: VersionId; how: string; subject: string; body: string };

export const VERSIONS: Record<VersionId, Version> = {
  a1: { id: "a1", how: "First answer", subject: "Northwind's renewal: two options before 14 Feb",
    body: "Hi Dana, your Northwind plan renews on 14 Feb. Before then, I'd like to walk you through two options: one year with room to extend, or two years at a lower rate." },
  a2: { id: "a2", how: "More concise", subject: "Northwind renewal: one year or two?",
    body: "Hi Dana, Northwind renews on 14 Feb. One year or two? I can send both prices today." },
  a3: { id: "a3", how: "More detailed", subject: "Northwind renewal on 14 Feb: one- and two-year options, priced",
    body: "Hi Dana, your Northwind plan renews on 14 Feb. Since your team moved 40 seats to the EU region, I've priced two options: one year at the current rate with an option to extend, or two years at 12% less. I can take you through both on a 20-minute call next week." },
  a4: { id: "a4", how: "Atlas Pro", subject: "Before 14 Feb: the right Northwind term for your EU rollout",
    body: "Hi Dana, while your EU rollout is still being planned, a one-year renewal keeps you flexible; once it's settled, two years saves 12%. Happy to go through the numbers with you on Tuesday." },
  a5: { id: "a5", how: "Tried again", subject: "A quick note on your Northwind renewal",
    body: "Hi Dana, it's nearly renewal time for Northwind (14 Feb). I've put together two term options and would love 20 minutes to talk them through." },
  a6: { id: "a6", how: "Tried again", subject: "Northwind renewal: which term suits you?",
    body: "Hi Dana, ahead of your 14 Feb renewal: would one year with an option to extend suit you better than two? I'll send prices for both." },
  b1: { id: "b1", how: "First answer", subject: "Northwind renewal: a one-year option, ready by 14 Feb",
    body: "Hi Dana, for your 14 Feb renewal we can offer one year with an option to extend, so your EU plans don't lock you in. Two years at a lower rate is there too." },
};
export const words = (v: Version) => `${v.subject} ${v.body}`.split(/\s+/).length;

/** The Retry menu: each way of trying again makes one version; picked again, it shows that version. */
export type RetryId = "again" | "concise" | "detailed" | "pro";
export const RETRIES: { id: RetryId; label: string; note: string; makes: VersionId }[] = [
  { id: "again", label: "Try again", note: "Same request, a fresh answer", makes: "a5" },
  { id: "concise", label: "More concise", note: "Shorter, same points", makes: "a2" },
  { id: "detailed", label: "More detailed", note: "Adds the EU seats and pricing", makes: "a3" },
  { id: "pro", label: "Atlas Pro", note: "Slower, more thorough model", makes: "a4" },
];

/** Banner images for the email, as many as the prompt box asked for (best of N). */
export const IMAGES = [
  { id: "i1", alt: "Two paths through a green field, joining at the horizon", from: "#0f766e", to: "#a7f3d0", mark: "Two paths" },
  { id: "i2", alt: "A calendar page for 14 February with a pen beside it", from: "#1d4ed8", to: "#bfdbfe", mark: "14 Feb" },
  { id: "i3", alt: "A bridge between two cliffs at sunrise", from: "#b45309", to: "#fde68a", mark: "Bridge" },
  { id: "i4", alt: "Two hands shaking, drawn in a single line", from: "#7c3aed", to: "#ddd6fe", mark: "Line art" },
] as const;

export type Count = 1 | 2 | 3 | 4;

export type World = {
  branch: 0 | 1; // which edit of the first message is on screen
  branches: 1 | 2;
  editing: boolean;
  a: VersionId[]; // versions of the answer on branch 1, in the order made
  viewA: number;
  b: VersionId[]; // versions on branch 2
  viewB: number;
  comparing: boolean; // two answers side by side, waiting for a pick
  preferred: VersionId | null;
  count: Count; // versions for the next message (prompt box)
  imageTurn: { n: Count; branch: 0 | 1 } | null;
  picked: number | null; // the image used in the email
  settings: { count: 1 | 2 | 4; compare: boolean };
  shared: { vote: 0 | 1 | null };
};

export const START: World = {
  branch: 0, branches: 1, editing: false, a: ["a1"], viewA: 0, b: [], viewB: 0,
  comparing: false, preferred: null, count: 1, imageTurn: null, picked: null,
  settings: { count: 1, compare: true }, shared: { vote: null },
};

/** The versions of the answer on the branch on screen, and which one is shown. */
export const current = (w: World) => (w.branch === 0 ? { list: w.a, view: w.viewA } : { list: w.b, view: w.viewB });

/** The shared thread in #renewals: two versions Maya posted for the team to weigh in on. */
export const SHARED = { channel: "#renewals", poster: "Maya Chen", viewer: "Jordan Lee", options: ["a3", "a4"] as VersionId[], votes: [2, 1] as [number, number] };
