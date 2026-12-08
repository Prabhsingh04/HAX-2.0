// Visual Input's data: pure, with no React. Rebuilt on 8 Dec from how agent products take images:
//   · ChatGPT adds images from +, by dragging into the box or by pasting; it takes PNG, JPEG and still GIF
//     up to 20 MB, doesn't read file names or metadata, resizes images first, and suggests marking up the
//     part that matters before uploading. Live camera and screen sharing are part of Voice, not uploads.
//   · Claude takes up to 20 files in a chat, and images up to 8000 × 8000 pixels.
//   · Codex CLI attaches a screenshot with -i or a paste into the composer; the Codex app's Appshots
//     attach a whole app window, screenshot and text, with one shortcut, and may only get what's visible.
//   So: images go in by attach, paste or drop, or a window capture that shows exactly what it took; the
//   part that matters can be marked; personal details the agent spots are offered for blurring before
//   anything is sent; the agent says what it read, so a misreading is caught before it acts; and a file
//   it can't take says why and what to do instead.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "Why does checkout fail here?";
export const SHOT = { name: "checkout-error.png", size: "1.2 MB", alt: "Screenshot of the checkout page: a card form, an order summary of €49, and a red error under the form." };
export const AREAS = ["The error message", "The card form", "The order summary"] as const;
export type Area = (typeof AREAS)[number];
export const SPOTTED = ["an email address (maya.chen@…)", "the last 4 card digits"] as const;
export const READ = "A red error under the card form: “Payment failed: 3-D Secure check timed out.” The order is €49 on an EU card.";
export const ANSWER = "That error comes from the bank's 3-D Secure step timing out, not from your card. It matches the EU payments issue Priya is fixing (due Tuesday). Until then, retrying usually works within a minute.";
export const BIG = { name: "checkout-recording.mov", size: "34 MB", limit: "20 MB" };

export type Step = "attached" | "sent" | "toobig";
export type World = {
  step: Step;
  text: string;
  attached: boolean;
  blur: "ask" | "blurred" | "kept";
  area: Area | null;
  marking: boolean;
  readOk: "ask" | "yes" | "fix";
  fix: string;
  captured: boolean; // a window was captured instead of a file
  offerBlur: boolean;
  keepImages: boolean;
  posted: boolean; // shared: Maya's screenshot is in #support
  asked: boolean; // shared: someone asked Atlas about it
};
export const START: World = { step: "attached", text: ASK, attached: true, blur: "ask", area: null, marking: false, readOk: "ask", fix: "", captured: false, offerBlur: true, keepImages: true, posted: true, asked: false };
