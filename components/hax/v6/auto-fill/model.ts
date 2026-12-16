// Auto-fill's data: pure, with no React. Built on 16 Dec from how assistants fill forms today:
//   · ChatGPT agent and Claude in Chrome fill a web form in the person's open tab from what they know,
//     and stop before anything sensitive (payment details, passwords, signatures) or final (Submit,
//     Save), handing those back to the person.
//   · Codex fills a config file or a PR description from the repo, for the person to review.
//   · Browser autofill shows a suggested value greyed in the field until it's picked.
// So here: Maya asks Atlas to fill Salesforce's "Renewal opportunity" for Northwind from this week's
// call. Each value Atlas puts in is marked as its suggestion, greyed until accepted, with its source on
// hover or focus. A field Atlas isn't sure of stays empty with a short question; payment details and
// the signature are never filled; a field Maya typed is never overwritten; nothing is saved until she
// presses Save. The agent, the company and the people are invented for the example. Everything is simulated.

export type FieldId = "name" | "stage" | "seats" | "term" | "amount" | "close" | "next" | "payment" | "signature";

export type Field =
  | { id: FieldId; label: string; kind: "suggest"; suggest: string; source: string; wide?: boolean }
  | { id: FieldId; label: string; kind: "ask"; question: string; why: string; options: string[]; required: true; wide?: boolean }
  | { id: FieldId; label: string; kind: "sensitive"; never: string; placeholder: string; wide?: boolean };

export const FIELDS: Field[] = [
  { id: "name", label: "Opportunity name", kind: "suggest", suggest: "Northwind 2027 renewal", source: "From the Northwind account in Salesforce", wide: true },
  { id: "stage", label: "Stage", kind: "suggest", suggest: "Proposal", source: "From the 3 Dec call: Dana asked for both options in writing" },
  { id: "seats", label: "Seats", kind: "suggest", suggest: "90", source: "From the 3 Dec call: Dana plans to go from 120 to 90 seats" },
  { id: "term", label: "Term", kind: "suggest", suggest: "2 years", source: "From the 3 Dec call" },
  { id: "amount", label: "Amount per year", kind: "suggest", suggest: "€158,000", source: "From the 3 Dec call: 90 seats at 12% off" },
  { id: "close", label: "Close date", kind: "ask", question: "14 Feb or end of quarter?", why: "Dana mentioned both on the call.", options: ["14 Feb 2027", "31 Mar 2027"], required: true, wide: true },
  { id: "next", label: "Next step", kind: "suggest", suggest: "Walk Dana through both options on Thursday", source: "From the 3 Dec call", wide: true },
  { id: "payment", label: "Payment details", kind: "sensitive", never: "Atlas never fills payment details.", placeholder: "Add them yourself" },
  { id: "signature", label: "Customer signature", kind: "sensitive", never: "Atlas never signs. Dana signs in DocuSign.", placeholder: "Dana signs later" },
];
export const field = (id: FieldId) => FIELDS.find((f) => f.id === id)!;

// With Dana's emails as a source too, the close date is no longer unclear.
export const CLOSE_EMAIL = { value: "14 Feb 2027", source: "From Dana's email of 5 Dec: \"signed by 14 Feb\"" };

/** What a field holds and who put it there. */
export type Status = "empty" | "suggested" | "accepted" | "edited" | "typed" | "cleared";
export type Cell = { value: string; status: Status; suggested?: string; source?: string };

export type World = {
  sent: boolean;
  cells: Record<FieldId, Cell>;
  /** what Atlas did when it filled, for its reply */
  reply: { filled: number; kept: FieldId[]; asked: boolean } | null;
  saved: boolean;
  sources: { email: boolean };
  settings: { ask: boolean; showSource: "hover" | "always" };
  shared: { history: boolean };
};

const empty = (): Record<FieldId, Cell> =>
  Object.fromEntries(FIELDS.map((f) => [f.id, { value: "", status: "empty" as Status }])) as Record<FieldId, Cell>;

export const START: World = {
  sent: false, cells: empty(), reply: null, saved: false,
  sources: { email: false },
  settings: { ask: true, showSource: "hover" },
  shared: { history: false },
};

/** Atlas fills only empty fields; a field the person typed is never touched, sensitive ones never filled. */
export function fill(cells: Record<FieldId, Cell>, email: boolean) {
  const out = { ...cells };
  let filled = 0;
  const kept: FieldId[] = [];
  for (const f of FIELDS) {
    const c = cells[f.id];
    if (f.kind === "sensitive") continue;
    if (c.status !== "empty") { if (c.value) kept.push(f.id); continue; }
    if (f.kind === "suggest") { out[f.id] = { value: f.suggest, status: "suggested", suggested: f.suggest, source: f.source }; filled++; }
    if (f.kind === "ask" && email) { out[f.id] = { value: CLOSE_EMAIL.value, status: "suggested", suggested: CLOSE_EMAIL.value, source: CLOSE_EMAIL.source }; filled++; }
  }
  return { cells: out, filled, kept, asked: !email && cells.close.status === "empty" };
}

export const pending = (w: World) => FIELDS.filter((f) => w.cells[f.id].status === "suggested").map((f) => f.id);
export const ready = (w: World) => pending(w).length === 0 && !!w.cells.close.value.trim();

export const ASK = "Fill in the renewal opportunity for Northwind from this week's call with Dana";
export const TYPED_AMOUNT = "€150,000";
export const SAVED_AT = "14:12";
export const STEPS = {
  call: { label: "Read the 3 Dec call with Dana", detail: "Gong · 32 min" },
  crm: { label: "Read Northwind in Salesforce", detail: "account and 2026 contract" },
  email: { label: "Read 4 emails with Dana", detail: "Gmail · since 1 Dec" },
};
