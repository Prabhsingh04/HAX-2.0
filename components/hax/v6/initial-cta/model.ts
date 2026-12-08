// Initial CTA's data: pure, with no React. Rebuilt on 8 Dec from how agent products open an empty chat:
//   · ChatGPT opens on one question (“What can I help with?”) over a single composer, which moves to the
//     bottom once the chat starts; Claude greets by name and time of day over the same composer.
//   · Codex puts the repo and branch it will work in right beside its composer, so the scope is chosen
//     before the first word; Claude's projects say whose files the chat can use.
//   · When a product can't take a request (a limit or an outage), it says so where the composer is and
//     when it will work again.
//   So: one place to start, with a question that says what the agent is for; where it will work and who
//   will see the chat, shown before sending; a way back to unfinished work for people who return; the
//   empty state gone once the chat starts; and if it can't start now, why, until when, and the draft kept.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "What should Atlas work on?";
export const EXAMPLE = "e.g. Draft the weekly status for the Starter launch";
export const SHARED_EXAMPLE = "e.g. What's blocking EU payments?";
export const REQUEST = "Draft the weekly status for the Starter launch.";
export const RESUME = { title: "Weekly status draft", when: "yesterday", text: "Pick up the weekly status draft from yesterday." };
export const DOWN = "Atlas is down for maintenance until 2:00 PM. You can type now: your text is kept.";

export type Scope = "personal" | "project";
export const SCOPES: Record<Scope, { label: string; detail: string }> = {
  personal: { label: "Personal", detail: "Uses your mail, calendar and Drive. Only you see this chat." },
  project: { label: "Starter launch", detail: "Uses the project's files. The 12 people in the project see this chat." },
};

export type Step = "empty" | "started" | "down";
export type World = { step: Step; returning: boolean; text: string; sent: string; byName: boolean; resume: boolean; scope: Scope };
export const START: World = { step: "empty", returning: false, text: "", sent: "", byName: true, resume: true, scope: "personal" };
