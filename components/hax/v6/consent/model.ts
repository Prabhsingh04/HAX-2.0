// Consent's data: pure, with no React. Rebuilt on 8 Dec from how agent tools ask to use people's data:
//   · Claude (consumer terms, Aug 2025) asked in a pop-up whether chats and coding sessions may be
//     used to train models; the "help improve Claude" switch was on by default beside a large
//     Accept button, and allowing it also moved retention from 30 days to five years, with no
//     separate choice. Turning it off later stops new use but doesn't pull back data already used.
//   · ChatGPT's "Improve the model for everyone" switch sits in Data controls and also covers
//     Codex tasks on personal plans; Codex has its own setting for environments; OpenAI's help
//     pages have disagreed on whether a thumbs rating sends the conversation even after opting out.
//   · Business and enterprise plans aren't trained on by default.
//   · So the choice is made once, pre-set, bundled with retention, spread across settings, with
//     exceptions (ratings) and limits (no pulling back) said elsewhere or not at all. Here each use
//     is its own question with nothing pre-selected and equal buttons, each answer says what it
//     means (including how long data is kept), the person can decide later, a rating asks before it
//     sends a conversation, and turning a use off says what it can't undo. Every choice is dated.
// The assistant, the company and the dates are invented for the example. Everything is simulated.

export const AGENT = "Atlas";
export const TODAY = "8 Dec";

export type Answer = "unset" | "allow" | "deny";
export type UseId = "chats" | "code";
export const USES: { id: UseId; title: string; allow: string; deny: string }[] = [
  {
    id: "chats",
    title: "Use my chats to improve Atlas",
    allow: "New chats can be used to train future models. They're kept up to 2 years, with names and emails removed.",
    deny: "Chats aren't used for training. They're kept 30 days for safety checks, then deleted.",
  },
  {
    id: "code",
    title: "Use code from my connected repos",
    allow: "Files Atlas reads in your repos can be used to train future models.",
    deny: "Code is used only to answer you, and isn't kept after the task.",
  },
];
export const NEVER = "Never used: chats you delete, incognito chats, and anything in your company workspace.";
export const ALREADY_USED = 3;

export const REQUEST = "Summarize the Q3 churn notes in five bullets.";
export const REPLY = [
  "Churn rose from 2.1% to 2.8%, mostly in the Starter plan.",
  "Top reason given: price after the July increase (41% of exits).",
  "Accounts with no admin login in 30 days churned 3× more often.",
  "Annual plans held steady at 0.9%.",
  "Win-back emails recovered 12% of cancellations.",
];

export type Rating = "none" | "asking" | "rating-only" | "with-chat";
export type Phase = "asking" | "decided";
export type Event = { at: string; text: string };
export type World = {
  phase: Phase;
  answers: Record<UseId, Answer>;
  rating: Rating;
  thumb: "up" | "down" | null;
  confirmOff: UseId | null;
  history: Event[];
};
export const START: World = { phase: "asking", answers: { chats: "unset", code: "unset" }, rating: "none", thumb: null, confirmOff: null, history: [] };

export const ANSWER_LABEL: Record<Answer, string> = { unset: "Not decided", allow: "Allowed", deny: "Not allowed" };
export const useTitle = (id: UseId) => USES.find((u) => u.id === id)!.title;
