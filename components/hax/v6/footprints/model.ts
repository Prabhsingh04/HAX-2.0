// Footprints' data: pure, with no React. Built on 10 Dec from how agentic tools keep a record of what
// an assistant changed, as opposed to how it reasoned (that's Activity Record):
//   · ChatGPT's agent ends a task with “Worked for 4m 12s”, which opens to every action it took.
//   · Codex shows each task's changes as a diff, file by file, to keep or undo; Claude Code keeps a
//     checkpoint before each change, and /rewind puts the code back.
//   · Connectors in Claude and ChatGPT act in Gmail, Calendar, Drive and Slack, and some of those
//     actions (a sent email) can't be taken back.
//   · The catalog's own brief: a timestamped list with enough detail to reconstruct what happened,
//     exportable, with a recap at the end of the session.
//   So: the answer ends with one line, “Worked for 4 min · 5 changes”, that opens to each change in
//   time order: when, which tool, on what, before → after, and whether it can be undone; each change
//   undoes on its own, saying first what the undo will do; an undo is itself recorded; what can't be
//   undone says so; reads are hidden until asked for; History in the box holds the whole session and
//   exports it; and in a shared channel anyone can see who Atlas acted for, but only that person (or
//   an admin) can undo.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Tool = "Calendar" | "Gmail" | "Salesforce" | "Drive" | "Slack";
export type ChangeId = "move" | "email" | "stage" | "doc" | "post";
export type Change = {
  id: ChangeId; at: string; tool: Tool; verb: string; target: string;
  before?: string; after: string;
  /** What Undo will do, said before it runs; null when it can't be undone. */
  undo: string | null;
  /** Said after an undo, and recorded as its own footprint. */
  undone: string;
  why?: string; // why it can't be undone
};

export const CHANGES: Change[] = [
  { id: "move", at: "10:02", tool: "Calendar", verb: "Updated event", target: "Northwind renewal", before: "Thu 9 Jan, 10:00", after: "Tue 14 Jan, 10:00",
    undo: "Moves it back to Thu 9 Jan, 10:00 and sends Jordan and Dana an update.", undone: "Moved the call back to Thu 9 Jan, 10:00. Jordan and Dana got an update." },
  { id: "email", at: "10:03", tool: "Gmail", verb: "Sent email", target: "To Dana Ito: “Renewal call moved to 14 Jan”", after: "Sent from your address",
    undo: null, undone: "", why: "Sent emails can't be unsent. Ask Atlas to send a correction." },
  { id: "stage", at: "10:04", tool: "Salesforce", verb: "Updated record", target: "Northwind renewal · Stage", before: "Negotiation", after: "Proposal sent",
    undo: "Sets the stage back to Negotiation. The record's history keeps both.", undone: "Set the stage back to Negotiation." },
  { id: "doc", at: "10:05", tool: "Drive", verb: "Created doc", target: "Northwind renewal: review notes", after: "In Deals › Northwind, shared with Jordan",
    undo: "Moves the doc to Drive's trash, where it's kept for 30 days.", undone: "Moved the doc to Drive's trash (kept 30 days)." },
  { id: "post", at: "10:05", tool: "Slack", verb: "Posted message", target: "#deals: “Northwind call is now Tue 14 Jan”", after: "Posted as Atlas, for you",
    undo: "Deletes the message from #deals. People who saw it won't be told.", undone: "Deleted the message from #deals." },
];
export const changeOf = (id: ChangeId) => CHANGES.find((c) => c.id === id)!;

/** Reads change nothing, so they're hidden until asked for. 14 in all. */
export type Read = { at: string; tool: Tool; text: string; n: number };
export const READS: Read[] = [
  { at: "10:01", tool: "Calendar", text: "Read 2 events", n: 2 },
  { at: "10:01", tool: "Gmail", text: "Read 5 emails from Northwind", n: 5 },
  { at: "10:03", tool: "Salesforce", text: "Read 6 records", n: 6 },
  { at: "10:04", tool: "Drive", text: "Read the review template", n: 1 },
];
export const READ_COUNT = READS.reduce((s, r) => s + r.n, 0);

/** The earlier turn in the session: reads only. */
export const EARLIER = { at: "09:40", ask: "Summarize Northwind's open tickets", reads: 6 };

export const ASK = "Move the Northwind renewal call to 14 Jan, tell Dana, and get the deal ready for Thursday's review";
export const ANSWER = "Done. The call is on Tue 14 Jan at 10:00, Dana has the new time, and the deal is ready for Thursday's review.";
export const WORKED = "4 min";
export const UNDO_AT = "10:12";

export type World = {
  open: boolean; // the “Worked for” line opened
  reads: boolean; // reads shown in the list
  undone: ChangeId[];
  log: boolean; // History panel open
  exported: boolean;
  keep: 30 | 90 | 365; // settings: keep footprints for
  logReads: boolean; // settings: include reads in History and exports
  recap: boolean; // settings: a recap line at the end of each session
  shared: { asked: boolean; ownUndone: boolean };
};
export const START: World = { open: false, reads: false, undone: [], log: false, exported: false, keep: 90, logReads: true, recap: true, shared: { asked: false, ownUndone: false } };

/** “1 calendar event, 1 email sent, …” for the recap. */
export const RECAP = "1 calendar event, 1 email sent, 1 Salesforce record, 1 doc and 1 Slack message";
