// Open Input's data: pure, with no React. Rebuilt on 8 Dec from how agent products handle the composer:
//   · ChatGPT and Claude grow the field as you type; Enter sends and Shift+Enter adds a line.
//   · Claude turns a long paste into an attachment you can open or remove, so the field stays readable.
//   · While a reply is being written, ChatGPT and Claude turn Send into Stop; Claude Code lets you keep
//     typing while it works, and reads what you send at its next step.
//   · ChatGPT and Claude let you edit a sent message and resend it, and keep the earlier answer to go
//     back to (“1 / 2”).
//   · In Slack-style shared channels, an assistant answers only when it's mentioned.
//   So: a field that grows, with the send keys said; long pastes kept apart; typing never blocked while
//   the agent works, with Stop beside Send and a queued note that can be cancelled; edit and resend,
//   keeping the earlier answer; and in a channel, a clear sign of who a message goes to.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const DRAFT = "Draft the weekly status for the Starter launch. Keep it under 150 words.";
export const PASTE_ASK = "Group this feedback by theme and pick the top three.";
export const PASTE = { lines: 84, from: "Customer feedback, Nov", preview: ["“Checkout failed twice on mobile before it worked.”", "“Love the new invoice view, but exports are slow.”", "“EU card payments keep timing out.”"] };
export const FOLLOW = "Also call out the EU payments blocker.";
export const ANSWERS = [
  "Your status is ready in Docs: 4 shipped, 1 blocked (EU payments), 3 next. 148 words.",
  "Your status is ready in Docs: 4 shipped, 3 next, and EU payments called out as the one blocker, with Priya as owner. 142 words.",
];
export const CHANNEL_DRAFT = "Can someone check the EU payments blocker?";

export type Step = "typing" | "paste" | "working" | "edit";
export type World = {
  step: Step;
  text: string;
  sent: string;
  attached: boolean;
  queued: string | null;
  editing: boolean;
  editText: string;
  versions: string[];
  shown: number;
  channelText: string;
  posted: string | null;
  enterSends: boolean;
  pasteAsFile: boolean;
  drafts: boolean;
};
export const START: World = { step: "typing", text: DRAFT, sent: "", attached: false, queued: null, editing: false, editText: "", versions: [DRAFT], shown: 0, channelText: CHANNEL_DRAFT, posted: null, enterSends: true, pasteAsFile: true, drafts: true };
export const mentions = (t: string) => /(^|\s)@Atlas\b/.test(t);
export const sendKeys = (enterSends: boolean) => (enterSends ? "Enter to send, Shift+Enter for a new line" : "Ctrl+Enter or ⌘+Enter to send, Enter for a new line");
