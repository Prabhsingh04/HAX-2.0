// Structured Output's data: pure, with no React. Built on 13 Dec from how Claude, ChatGPT and Codex
// hand back results meant to be reused rather than read:
//   · Tables are drawn in the answer, with Copy and Download (CSV) on the table itself, so they paste
//     into Sheets or Docs as rows and columns.
//   · Code and JSON come in a block labelled with its language, with Copy on the block; a long one
//     opens in a panel beside the chat (Claude's artifacts, ChatGPT's canvas).
//   · Structured outputs (the OpenAI API's json_schema, Codex's --output-schema): the result is checked
//     against a schema the person chose, and a field the source doesn't have is left empty (null) and
//     named, never made up.
//   So: the format (Table, JSON, or both) and the schema are chosen in the prompt box; the answer says
//   where the data came from; the table and the JSON each carry their format and their Copy and
//   Download; a missing value is shown as Missing, says why, and can be filled in by a person; the
//   check against the schema is one line under the result; and a long result opens in a panel.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Format = "table" | "json" | "both";
export const FORMATS: { id: Format; label: string; note: string }[] = [
  { id: "table", label: "Table", note: "Rows and columns in the answer. Copies into Sheets or Docs." },
  { id: "json", label: "JSON", note: "Records for another tool, checked against a schema." },
  { id: "both", label: "Table and JSON", note: "The table to read, the JSON to paste into the tracker." },
];
export const formatLabel = (f: Format) => FORMATS.find((x) => x.id === f)!.label;

export const SOURCE = "crm-export-dec.csv";
export const SCHEMA = { name: "renewals-tracker", version: "v2", fields: ["account", "arr_eur", "renews_on", "owner", "risk"] as const };
export const SCHEMA_LABEL = `${SCHEMA.name} ${SCHEMA.version}`;

export type Risk = "high" | "medium" | "low";
export type Row = { account: string; arr: number; renews: string; renewsLabel: string; owner: string | null; risk: Risk };
export const ROWS: Row[] = [
  { account: "Alder & Co", arr: 64000, renews: "2027-01-09", renewsLabel: "9 Jan", owner: "Priya Shah", risk: "low" },
  { account: "Northwind", arr: 180000, renews: "2027-01-14", renewsLabel: "14 Jan", owner: "Maya Chen", risk: "high" },
  { account: "Bluefin", arr: 140000, renews: "2027-01-21", renewsLabel: "21 Jan", owner: "Jordan Lee", risk: "medium" },
  { account: "Kestrel", arr: 90000, renews: "2027-01-28", renewsLabel: "28 Jan", owner: null, risk: "high" },
  { account: "Halcyon", arr: 38000, renews: "2027-01-30", renewsLabel: "30 Jan", owner: "Priya Shah", risk: "low" },
];
/** The one value the export doesn't have; Atlas leaves it empty instead of guessing. */
export const MISSING = { account: "Kestrel", field: "owner", why: `Kestrel has no owner in ${SOURCE}, so Atlas left it empty instead of guessing.` };
export const FILL = "Jordan Lee";

export const ASK = "Put the January renewals from the CRM export in a table for the board deck, and give me the JSON for the renewals tracker";
export const INTRO = `Here are the 5 accounts renewing in January, from ${SOURCE}, earliest first.`;
export const eur = (n: number) => `€${Math.round(n / 1000)}k`;
export const TOTAL = ROWS.reduce((s, r) => s + r.arr, 0);

export type World = {
  sent: boolean;
  format: Format;
  schema: boolean; // check the result against renewals-tracker v2
  filled: string | null; // the owner a person filled in for Kestrel
  copied: null | "table" | "markdown" | "json";
  exported: boolean; // CSV saved
  panel: boolean; // the JSON open in the panel
  settings: { format: Format | "ask"; copyAs: "table" | "markdown" };
  shared: { filled: boolean; downloaded: boolean };
};
export const START: World = {
  sent: false, format: "both", schema: true, filled: null, copied: null, exported: false, panel: false,
  settings: { format: "table", copyAs: "table" }, shared: { filled: false, downloaded: false },
};

export const ownerOf = (r: Row, filled: string | null) => r.owner ?? filled;
export const missingCount = (filled: string | null) => ROWS.filter((r) => !ownerOf(r, filled)).length;

/** The records as the tracker takes them (renewals-tracker v2): a missing value is null, never a guess. */
export const records = (filled: string | null) =>
  ROWS.map((r) => ({ account: r.account, arr_eur: r.arr, renews_on: r.renews, owner: ownerOf(r, filled), risk: r.risk }));
export const jsonText = (filled: string | null, n?: number) => {
  const all = records(filled);
  return JSON.stringify(n ? all.slice(0, n) : all, null, 2);
};

export const CSV_NAME = "renewals-jan.csv";
export const JSON_NAME = "renewals-jan.json";
