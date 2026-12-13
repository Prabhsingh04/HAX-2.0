// Modes' data: pure, with no React. Rebuilt on 10 Dec from how products let people choose how an
// assistant responds:
//   · Claude puts Effort under the model menu: Low, Medium (marked Recommended), High, Extra and Max,
//     with one line on the trade-off (“more thorough responses, but takes longer and uses your limits
//     faster”), and Max flagged as 4× or more usage.
//   · ChatGPT has a Chat / Work switch above the box (“Get tasks done with your files and apps”) and a
//     Thinking effort slider beside it, from light to Extra High.
//   · Codex sets reasoning effort for the App, CLI and IDE alike, and keeps a separate Plan mode.
//   So: a few modes named for what you get, each with what it costs in time and usage; the current mode
//   on the box; a change applies to the next message, not to answers already given; every answer says
//   which mode gave it; Auto says what it picked and why; any answer can be asked again in another mode,
//   keeping the first; and in a shared channel each person's mode is their own.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type ModeId = "quick" | "balanced" | "thorough";
export type Mode = { id: ModeId; name: string; what: string; time: string; usage: string; recommended?: boolean };
export const MODES: Mode[] = [
  { id: "quick", name: "Quick", what: "A short answer from what Atlas already knows.", time: "A few seconds", usage: "Uses the least" },
  { id: "balanced", name: "Balanced", what: "Checks the three contracts, then answers.", time: "About 20 seconds", usage: "Standard usage", recommended: true },
  { id: "thorough", name: "Thorough", what: "Reads every contract and ticket, compares them, and shows its working.", time: "1 to 2 minutes", usage: "About 3× more of your plan" },
];
export const modeOf = (id: ModeId) => MODES.find((m) => m.id === id)!;

export const QUESTION = "Which of our three vendors should we renew?";
export const AUTO_PICK: ModeId = "thorough";
export const AUTO_WHY = "it compares three contracts";

export const ANSWERS: Record<ModeId, { text: string; took: string; sources: number }> = {
  quick: { text: "Renew Northwind. It's the cheapest of the three and its contract ends first.", took: "4 s", sources: 0 },
  balanced: { text: "Renew Northwind and Fabrikam. Northwind is cheapest; Fabrikam covers the EU region the others don't. Contoso can lapse: its renewal goes up 18%.", took: "21 s", sources: 3 },
  thorough: {
    text: "Renew Northwind and Fabrikam, and let Contoso lapse. Northwind is cheapest and had 2 support tickets this year. Fabrikam is the only one covering the EU region. Contoso's renewal goes up 18% and it had 11 tickets, 4 of them outages. One risk: Northwind's notice period is 60 days, so decide by 20 Jan.",
    took: "1 min 32 s",
    sources: 9,
  },
};

export type Answer = { mode: ModeId; auto: boolean; again?: boolean };
export type World = {
  mode: ModeId; // the mode on the box, for the next message
  auto: boolean; // Atlas picks each time, and says which
  open: boolean; // the mode menu is open
  text: string; // the box
  asked: string | null; // the question sent
  answers: Answer[]; // in order; asking again adds one and keeps the first
  fallback: ModeId; // settings: the mode a new conversation starts in
  shared: "draft" | "posted";
};
export const START: World = { mode: "balanced", auto: false, open: false, text: QUESTION, asked: null, answers: [], fallback: "balanced", shared: "draft" };

// The shared channel: Jordan asked in Quick; Maya's own mode is Thorough and changes nothing for Jordan.
export const CHANNEL_Q_JORDAN = "@Atlas is Contoso's support any good?";
export const CHANNEL_A_JORDAN = "Mixed. 11 tickets this year, 4 of them outages.";
export const CHANNEL_Q_MAYA = "@Atlas compare all three vendors for the renewal call";
export const CHANNEL_A_MAYA = "Northwind: cheapest, 2 tickets. Fabrikam: only EU coverage, 3 tickets. Contoso: up 18%, 11 tickets, 4 outages. Suggest renewing Northwind and Fabrikam.";
