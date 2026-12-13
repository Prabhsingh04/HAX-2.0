// Disclaimer's data: pure, with no React. Rebuilt on 8 Dec from how agent products state their limits:
//   · ChatGPT and Claude keep one line under the composer (“ChatGPT can make mistakes. Check important
//     info.”, “Claude can make mistakes. Please double-check responses.”), the same for every answer.
//   · Claude Code asks, the first time it opens a folder, whether you trust the files there, and says
//     what it may read and run; Codex asks you to choose how much it may do on its own.
//   · Both name their knowledge cutoff when asked, and say when they searched the web for newer facts.
//   · A list of limits read once and forgotten doesn't help when a limit is hit. So: a short card on
//     first run (what it can reach, what it asks first, what it can't do, where it's likely wrong, how
//     current it is, who runs it); the full list one click away; the limit said in the moment someone
//     runs into it, with who can help; changes to the limits announced once; and in shared work, a
//     clear answer to people the agent doesn't work for.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const FOOTER = "Atlas can make mistakes. Check important details.";
export const FIRST: string[] = [
  "Atlas can read your mail, calendar and Drive, and draft for you. It sends nothing without your OK.",
  "It can't see HR or payroll, and it can't buy anything.",
  "It can be wrong, most often with numbers and dates. Check before you send.",
  "It knows the world up to early 2026. For anything newer it searches the web and says so.",
];

export type Row = { text: string; isNew?: boolean };
export const LIMITS: { title: string; rows: Row[] }[] = [
  { title: "Can do", rows: [{ text: "Read your mail, calendar and Drive" }, { text: "Read Salesforce (read only)", isNew: true }, { text: "Search the web, and say when it did" }, { text: "Draft emails, docs and replies" }] },
  { title: "Asks you first", rows: [{ text: "Sending email or posting anywhere" }, { text: "Changing or deleting files" }, { text: "Accepting meeting invites" }] },
  { title: "Can't do", rows: [{ text: "See HR, payroll or salaries" }, { text: "Buy anything or move money" }, { text: "Act for anyone but you" }] },
  { title: "Where it's likely wrong", rows: [{ text: "Numbers, dates and totals it works out" }, { text: "Anything after early 2026 it didn't search for" }] },
  { title: "Your data", rows: [{ text: "Run by Acme IT under Acme's contract with Anthropic" }, { text: "Your chats aren't used to train models" }] },
];

export const LIMIT_ASK = "What's Jordan's salary?";
export const LIMIT_REPLY = "I can't see salaries: Acme IT hasn't given me access to HR or payroll. HR can help (hr@acme.example), or check your team's page in Workday if you manage Jordan.";
export const CHANGE = "New on 8 Dec: Atlas can read Salesforce (read only). Set by Acme IT.";

export type Step = "first" | "limit" | "other" | "changed";
export const OTHER_ASK = "@Atlas can you send the Q3 numbers to the client?";
export const OTHER_REPLY = "I work for Maya Chen and can only act for her, so I can't send this for you, Jordan. Maya can ask me to draft it.";
export const WHY = "Acme IT chose what Atlas can reach. To change it, ask IT. Atlas can't give itself more access.";

export type World = { step: Step; ack: boolean; why: boolean; seenChange: boolean; remind: boolean };
export const START: World = { step: "first", ack: false, why: false, seenChange: false, remind: true };
