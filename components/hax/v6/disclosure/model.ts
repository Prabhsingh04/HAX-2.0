// Disclosure's data: pure, with no React. Rebuilt on 8 Dec from how agent tools say what is AI:
//   · Claude and ChatGPT put one quiet line under the chat ("… can make mistakes"), and name the
//     assistant, rather than labelling every reply.
//   · Claude Code adds "Generated with Claude Code" and a Co-Authored-By trailer to commits and
//     pull requests; the person can change or clear that text (settings: attribution).
//   · ChatGPT, Codex and the OpenAI API put C2PA metadata and a SynthID watermark in the images
//     they make; anyone can check an image at openai.com/verify. Metadata is lost when a file is
//     converted, and neither signal is visible to the person who receives the file.
//   · The EU AI Act (Article 50, in force from 2 Aug 2026) asks that people are told when they
//     deal with an AI, and that AI-made content is marked.
//   · So the label is fixed text that says nothing about how much a person changed, the people who
//     receive the work often never see it, it can be cleared without anyone noticing, and nobody
//     is told when an agent writes to them for someone else. Here the agent says it's AI from the
//     first message, the label says how the work was made (and who edited it), travels with the
//     work in a visible line and a record, says who the agent writes for, and is always answered
//     truthfully when someone asks. Settings set the wording; a policy can lock it on.
// The people, the company and the order are invented for the example. Everything is simulated.

export const AGENT = { name: "Atlas", role: "AI assistant" };
export const PERSON = { name: "Maya Chen", first: "Maya", org: "Acme" };
export const RECIPIENT = { name: "Jordan Lee", first: "Jordan", org: "Northwind Supply" };

export const FIRST_CONTACT = `${AGENT.name} is an AI assistant. It can make mistakes, and it sends nothing without you.`;
export const REQUEST = "Reply to Northwind about the late order. Ask for a new ship date.";

export const SUBJECT = "Re: Order #4471 is delayed";
export const DRAFT_BODY = `Hi ${RECIPIENT.first},

Thanks for telling us order #4471 is delayed. Could you send a new ship date by Friday? If part of the order can ship sooner, we'll take that first.

Best,
${PERSON.first}`;
export const EDITED_BODY = `Hi ${RECIPIENT.first},

Thanks for telling us order #4471 is delayed. Could you send a new ship date by Friday? We need the 40 brackets by 14 Dec at the latest, so please ship those first if you can.

Best,
${PERSON.first}`;

export const CREATED_AT = "Tue 8 Dec, 14:02";
export const SENT_AT = "14:06";
export const QUESTION = "Quick question before I reply: am I talking to a bot?";
export const ANSWER = `Yes. I'm ${AGENT.name}, an AI assistant writing for ${PERSON.name}. ${PERSON.first} has seen this thread. If you'd rather talk to ${PERSON.first}, just say so.`;

export type Wording = "drafted" | "help" | "agent";
export const WORDING: Record<Wording, string> = {
  drafted: "Drafted with AI",
  help: "Written with help from AI",
  agent: `Sent by ${AGENT.name}, ${PERSON.first}'s AI assistant`,
};

export type Phase = "draft" | "sent" | "asked" | "handed";
export type World = {
  phase: Phase;
  edited: boolean;
  body: string;
  wording: Wording;
  sayEdited: boolean;
  record: boolean;
  internal: boolean;
};
export const START: World = { phase: "draft", edited: false, body: DRAFT_BODY, wording: "drafted", sayEdited: true, record: true, internal: true };

/** The visible label, as the recipient sees it. */
export const labelOf = (w: Pick<World, "wording" | "edited" | "sayEdited">) => WORDING[w.wording] + (w.edited && w.sayEdited ? ` · edited by ${PERSON.first}` : "");

/** The record that travels with the email (content credentials), field by field. */
export const recordOf = (w: Pick<World, "edited">) => [
  ["Made by", `${AGENT.name}, ${AGENT.role}`],
  ["Written for", `${PERSON.name}, ${PERSON.org}`],
  ["Edited by", w.edited ? PERSON.name : "No one yet"],
  ["Created", CREATED_AT],
] as const;
