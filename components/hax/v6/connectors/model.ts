// Connectors' data: pure, with no React. Rebuilt on 10 Dec from how products connect services so the
// assistant can read current information:
//   · Claude lists connectors (Gmail, Google Drive, Google Sheets, Figma, custom ones) under Plugins. Each
//     page says what it can do, which host it can send data to, whether sign-in is required, and splits
//     its tools into read-only and write/delete, each set to Always allow or Needs approval.
//   · ChatGPT's + menu offers connected apps such as Gmail beside Add from library and Web search.
//   · The catalog's own brief: show each connection's status, and let people set its scope, including
//     which folders or channels it can reach.
//   So: each answer says where it looked; a source that couldn't be searched (an expired sign-in) is
//   named, with Reconnect, rather than silently skipped; each connection reaches only the folders, labels
//   and channels picked, and says what it can't see; and in a shared channel, an answer that sits in one
//   person's private source asks that person before sharing it.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type SourceId = "gmail" | "slack" | "drive";
export type Source = { id: SourceId; name: string; scope: string };
export const SOURCES: Source[] = [
  { id: "gmail", name: "Gmail", scope: "the Vendors label" },
  { id: "slack", name: "Slack", scope: "#vendors and #legal" },
  { id: "drive", name: "Google Drive", scope: "Vendors and Contracts folders" },
];
export const sourceOf = (id: SourceId) => SOURCES.find((s) => s.id === id)!;

export const FOLDERS = ["Vendors", "Contracts", "HR", "Finance"] as const;
export type Folder = (typeof FOLDERS)[number];

export const ASK = "What's the latest on the Northwind renewal?";
export const FINDINGS: { src: SourceId; text: string; where: string; folder?: Folder }[] = [
  { src: "gmail", text: "Dana at Northwind offered 5% off for a two-year term.", where: "Email from Dana Ito, 3 Dec" },
  { src: "slack", text: "Jordan thinks two years is too long while the EU region is unsure.", where: "#vendors, 4 Dec" },
  { src: "drive", text: "The new draft already has the two-year option, at $21 a seat.", where: "Contracts / Northwind-2026-draft, p. 4", folder: "Contracts" },
];

export type Status = "connected" | "expired" | "off";
export type World = {
  status: Record<SourceId, Status>;
  folders: Folder[]; // Drive folders Atlas can reach
  asked: boolean;
  searched: SourceId[]; // sources actually searched for the answer
  reached: Folder[]; // Drive folders searched then: changing them later doesn't rewrite the answer
  shared: "asked" | "shared" | "kept";
  menu: boolean; // the + menu, with the connectors, is open
};
export const START: World = {
  status: { gmail: "connected", slack: "connected", drive: "expired" },
  folders: ["Vendors", "Contracts"],
  asked: false,
  searched: [],
  reached: [],
  shared: "asked",
  menu: false,
};
