// Proactive Suggestions' data: pure, with no React. Rebuilt on 8 Dec from how products offer help unasked:
//   · Gmail nudges you about mail you haven't answered (“Received 3 days ago. Reply?”), from what's in
//     your inbox, and the nudges can be turned off.
//   · ChatGPT Pulse brings a short set of updates each morning from your chats and connected apps, and
//     asks for feedback on each so the next set fits better.
//   · Calendars flag clashes; operating systems hold notifications during focus time.
//   So: a suggestion comes from something real the agent noticed, and says what and why; it offers one
//   specific change, previewed, and does nothing until accepted; anything that reaches other people says
//   so before it happens, and can be undone; it waits during focus time unless it's urgent; “not useful”
//   teaches it, and the topic can be turned back on; and in shared places only the person it's for sees it.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const NOTICED = "Thursday's launch review now overlaps the EU payments sync, which Priya moved yesterday.";
export const WHY = "You organize the review, and Jordan and Priya are booked for both.";
export const OFFER = "Move the launch review to Friday 10:00? All 4 people are free.";
export const FROM = { when: "Thu 11 Dec, 14:00–14:45", to: "Fri 12 Dec, 10:00–10:45" };
export const ATTENDEES = ["Maya Chen", "Jordan Lee", "Priya Shah", "Sam Ortiz"];
export const FOCUS = "Focus time until 11:00";
export const REASONS = ["Not relevant to me", "Wrong time to ask", "I'd rather handle this myself"] as const;
export type Reason = (typeof REASONS)[number];

export type Step = "noticed" | "preview" | "done" | "undone" | "held" | "declined";
export type World = { step: Step; reason: Reason | null; askWhy: boolean; on: boolean; sources: { calendar: boolean; mail: boolean; jira: boolean }; focus: "hold" | "urgent"; clashesOff: boolean };
export const START: World = { step: "noticed", reason: null, askWhy: false, on: true, sources: { calendar: true, mail: true, jira: true }, focus: "hold", clashesOff: false };
