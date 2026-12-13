// Gesture Input's data: pure, with no React. Rebuilt on 8 Dec from how products use gestures to point:
//   · In ChatGPT on the web, selecting text in a reply brings up “Ask ChatGPT”, and the selection becomes
//     a reference chip above the message box. Claude's desktop app shows a small bar with “Reply” on a
//     selection, which quotes it into the box. Swipe-to-reply on a message is a common request for both,
//     not a shipped feature.
//   · Android's Circle to Search starts from a held gesture, then circling, highlighting or tapping picks
//     what to ask about; it doesn't run in banking and other confidential apps.
//   · Accessibility asks that any path or swipe gesture also has a single tap or button way to do it.
//   So: point at part of an answer to ask about it, and the part shows as a quote above the box; a swipe
//   only ever quotes or hides, never sends or deletes, and hiding can be undone; every gesture has a
//   button that does the same; hints say once which gestures exist; and in a shared space a gesture
//   changes only your own view.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const LINES = [
  "The Starter launch is on track for Thursday.",
  "The EU payments fix is due Tuesday, owned by Priya.",
  "The pricing page copy still needs Jordan's review.",
] as const;
export const SUGGEST = "Draft a reminder to Priya about the EU payments fix?";
export const ASK = "What happens to Thursday if this slips?";
export const ANSWER = "If the fix slips past Wednesday, EU customers can't pay at launch. I'd keep Thursday for the US and UK and turn EU checkout on once Priya's fix is out.";

export type World = {
  sel: string | null; // text selected in the reply
  quote: string | null; // quoted above the box
  text: string;
  dismissed: boolean; // the suggestion, swiped away
  sent: { quote: string | null; text: string } | null;
  hint: boolean;
  swipeReply: boolean;
  selectAsk: boolean;
  hints: boolean;
  sharedHidden: boolean;
};
export const START: World = { sel: null, quote: null, text: "", dismissed: false, sent: null, hint: true, swipeReply: true, selectAsk: true, hints: true, sharedHidden: false };
