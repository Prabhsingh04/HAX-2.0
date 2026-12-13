// Attachments' data: pure, with no React. Rebuilt on 10 Dec from how products let people attach files:
//   · ChatGPT's + menu has Add photos & files (upload from the computer), Add from library (browse and
//     search your files) and Add browser tabs.
//   · Claude's + menu has Upload or add files (⌘U), and attached files sit above the box as chips.
//   · Codex brings files in by mentioning them from the workspace with @.
//   · The catalog's own brief: show each file by name with a way to remove it, and confirm what content
//     is used before using it.
//   So: each file shows by name, type and size, with Remove; each says what was read (all of it, part of
//   it, or nothing, and why), with a way to read the rest; answers say which file and page they came from;
//   removing a file means later answers don't use it; and posting a file in a channel says who can open it.
// The agent, the company, the files and the people are invented for the example. Everything is simulated.

export type FileId = "old" | "new" | "price" | "scan";
export type Read = "reading" | "all" | "part" | "none";
export type AFile = { id: FileId; name: string; kind: string; size: string; all: string; part?: string; none?: string; fix?: string };
export const FILES: AFile[] = [
  { id: "old", name: "Northwind-2025.pdf", kind: "PDF", size: "14 pages", all: "Read all 14 pages" },
  { id: "new", name: "Northwind-2026-draft.pdf", kind: "PDF", size: "16 pages", all: "Read all 16 pages" },
  { id: "price", name: "pricing.xlsx", kind: "Spreadsheet", size: "3 sheets", all: "Read all 3 sheets", part: "Read 1 of 3 sheets: Renewal. Archive and Notes weren't read.", fix: "Read all sheets" },
  { id: "scan", name: "signed-addendum.pdf", kind: "PDF", size: "2 pages", all: "Read both pages, as images", none: "Couldn't read: it's a scan with no text in it.", fix: "Read it as images" },
];
export const fileOf = (id: FileId) => FILES.find((f) => f.id === id)!;

export const ASK = "What changed between last year's Northwind contract and the new draft?";

export type Cite = { file: FileId; where: string };
export type Point = { text: string; cites: Cite[]; needs?: FileId };
export const POINTS: Point[] = [
  { text: "The price per seat goes from $18 to $21.", cites: [{ file: "new", where: "p. 4" }, { file: "price", where: "Renewal, row 12" }], needs: "price" },
  { text: "The notice period doubles, from 30 to 60 days.", cites: [{ file: "old", where: "p. 9" }, { file: "new", where: "p. 10" }] },
  { text: "Support response time drops from 8 to 4 hours.", cites: [{ file: "new", where: "p. 7" }] },
  { text: "The signed addendum caps next year's increase at 5%.", cites: [{ file: "scan", where: "p. 1" }], needs: "scan" },
];

export type World = {
  attached: FileId[]; // files on this message, in order
  read: Record<FileId, Read>;
  asked: boolean;
  used: FileId[]; // files read (all or part) when the question was sent
  removed: FileId[]; // removed after the answer: later answers don't use them
  keep: "conversation" | "project"; // settings
  ocr: boolean; // settings: read scanned pages as images
  shared: "draft" | "warn" | "posted" | "posted-nofile";
  files: boolean; // the conversation's files flyout is open
};
export const START: World = {
  attached: ["old", "new", "price", "scan"],
  read: { old: "all", new: "all", price: "part", scan: "none" },
  asked: false,
  used: [],
  removed: [],
  keep: "conversation",
  ocr: false,
  shared: "draft",
  files: false,
};
