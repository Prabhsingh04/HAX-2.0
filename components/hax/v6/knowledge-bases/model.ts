// Knowledge Bases' data: pure, with no React. Rebuilt on 10 Dec from how products give an assistant a
// maintained set of documents to answer from:
//   · Claude Projects keep Instructions and Files beside the chat (“Files · 6 files”), private unless
//     shared, and every chat in the project draws on them.
//   · ChatGPT's + menu has Add from library (browse and search your files) and Work in a project.
//   · The catalog's own brief: let people choose which collections are on, link answers to specific
//     documents and sections, and show when the evidence is limited.
//   So: the collections an answer draws on are shown and can be switched; each claim cites its document,
//   section and when it was last updated, with older ones marked; when the collections don't cover the
//   question it says so rather than filling in from general knowledge; anyone can flag a source as out of
//   date to its owner; and in a channel only collections everyone there can open are used.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type KbId = "policies" | "product" | "legal" | "notes";
export type Kb = { id: KbId; name: string; owner: string; docs: number; updated: string; stale?: boolean; personal?: boolean };
export const KBS: Kb[] = [
  { id: "policies", name: "Support policies", owner: "Support Ops", docs: 42, updated: "2 Dec" },
  { id: "product", name: "Product docs", owner: "Product", docs: 118, updated: "today" },
  { id: "legal", name: "Legal templates", owner: "Legal", docs: 15, updated: "3 Sep", stale: true },
  { id: "notes", name: "My notes", owner: "you", docs: 9, updated: "yesterday", personal: true },
];
export const kbOf = (id: KbId) => KBS.find((k) => k.id === id)!;

export const ASK = "Can we refund a Starter customer after 45 days?";
export type Claim = { kb: KbId; text: string; doc: string; section: string; updated: string };
export const CLAIMS: Claim[] = [
  { kb: "policies", text: "Annual plans can be refunded up to 60 days after purchase.", doc: "Refund policy", section: "§2.1", updated: "2 Dec" },
  { kb: "policies", text: "Monthly plans can be refunded only within 30 days.", doc: "Refund policy", section: "§2.2", updated: "2 Dec" },
  { kb: "product", text: "Starter is sold monthly only, so the 30-day limit would apply.", doc: "Starter plan", section: "Billing", updated: "today" },
  { kb: "legal", text: "Refund terms must match the customer agreement in force when they bought.", doc: "Customer agreement template", section: "Clause 7", updated: "3 Sep" },
];
export const LEAD = "Probably not. Starter is sold monthly, and monthly plans can be refunded only within 30 days.";
export const GAP = "Nothing in these collections says whether Starter has its own refund rule.";
export const GAP_STOP = "I haven't filled that in from general knowledge.";

export type World = {
  on: KbId[]; // collections the next answer draws on
  asked: boolean;
  used: KbId[]; // collections the answer drew on, fixed when it was given
  general: "stop" | "label"; // settings: when collections don't cover it
  flagged: boolean; // the shared answer's source flagged as out of date
  gapSent: boolean;
  menu: boolean; // the collections flyout is open
};
export const START: World = { on: ["policies", "product"], asked: false, used: [], general: "stop", flagged: false, gapSent: false, menu: false };
