// Name's data: pure, with no React. Rebuilt on 8 Dec from how agent tools name their agents:
//   · ChatGPT and Claude use one product name everywhere: the header, "ChatGPT can make mistakes",
//     and the answer to "who are you?" ("I'm Claude, an AI assistant made by Anthropic"). The model
//     underneath has its own name, shown in the model picker, not in place of the product's.
//   · Custom GPTs and Claude Code subagents are named by whoever builds them; a GPT shows
//     "By <builder>" under its name.
//   · Outside the chat, agents act under their own account name: Claude and Codex comment on GitHub
//     pull requests as bot accounts marked "bot"; Slack marks apps "APP".
//   · Voice assistants show the limits of renaming: Alexa lets you swap the wake word for one of a
//     short list, and Siri lets you change only how you call it.
//   · So an agent needs one name used in every place it speaks or acts, a plain answer to "who am I
//     talking to?" that says it's AI, who runs it and what it runs on, and, if people can rename it,
//     checks that the new name doesn't belong to a teammate, another agent or another company's
//     assistant, and a rename that reaches every place at once and says so.
// The agent, the company and the conversation are invented for the example. Everything is simulated.

export const AGENT = { role: "AI assistant", company: "Acme", runBy: "Acme IT", model: "Claude, made by Anthropic", actsFor: "Maya Chen" };
export const PERSON = { name: "Maya Chen", first: "Maya", initials: "MC" };
export const TEAM = ["Maya Chen", "Ava Patel", "Jordan Lee"];
export const OTHER_AGENTS = ["Scout"];
export const PRODUCTS = ["Claude", "ChatGPT", "Codex", "Gemini", "Copilot", "Siri", "Alexa"];
export const MAX = 20;

export const REQUEST = "Find a time next week for the offsite planning call with Ava and Jordan.";
export const ASK = "Who am I talking to?";

export type Step = "everywhere" | "asked" | "choosing" | "renamed";
export type World = { step: Step; name: string; was: string | null; draft: string };
export const START: World = { step: "everywhere", name: "Atlas", was: null, draft: "Atlas" };

export const doing = (n: string) => `${n} checked 3 calendars`;
export const byLine = (n: string) => `Scheduled by ${n} (AI) for ${AGENT.actsFor}`;
export const intro = (n: string) => `I'm ${n}, ${AGENT.company}'s ${AGENT.role}. ${AGENT.runBy} set me up to work for you, ${PERSON.first}. I run on ${AGENT.model}. I'm not a person.`;

export type Rule = { id: "length" | "team" | "agent" | "product"; label: string; ok: boolean };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Checks a proposed name; the first failing rule is the problem to show. */
export function check(raw: string, current: string) {
  const v = raw.trim();
  const first = v.split(/\s+/)[0] ?? "";
  const mate = TEAM.find((p) => same(p, v) || same(p.split(" ")[0], first));
  const agent = OTHER_AGENTS.find((a) => same(a, v));
  const product = PRODUCTS.find((p) => same(p, v));
  const rules: Rule[] = [
    { id: "length", label: `1 to ${MAX} letters`, ok: v.length > 0 && v.length <= MAX && /^[A-Za-z][A-Za-z -]*$/.test(v) },
    { id: "team", label: "Not someone on your team", ok: !mate },
    { id: "agent", label: "Not another agent here", ok: !agent },
    { id: "product", label: "Not another company's assistant", ok: !product },
  ];
  let problem: string | null = null;
  if (!v) problem = "Give it a name.";
  else if (!rules[0].ok) problem = v.length > MAX ? `Keep it to ${MAX} letters or fewer.` : "Use letters only.";
  else if (mate) problem = `${mate} is on your team. People could think a message from “${v}” came from ${mate}, not the agent.`;
  else if (agent) problem = `${agent} is already an agent here. Two agents with one name can't be told apart.`;
  else if (product) problem = `${product} is another company's assistant. People could think they're talking to it directly.`;
  return { ok: !problem, changed: !same(v, current), problem, rules, value: v };
}
