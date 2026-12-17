// Model Management's data: pure, with no React. Built on 17 Dec from how teams manage models in
// today's agentic tools:
//   · ChatGPT Enterprise and Claude Team / Enterprise admin consoles: which models members may use,
//     the workspace default, usage per group this month, and spend caps that pause the costly models.
//   · Retirement notices with a date and the replacement ("Leaving on 23 Dec", "retires on…, moves
//     to…"), and a planned move that a test group tries first.
//   · Codex: a project's config.toml sets its model (model = "atlas-pro-1"), so a retirement plan
//     has to name the projects that pin the old model.
//   · Members only see what the admin allows: a model that's off says "Not enabled by your admin",
//     with a way to ask for it; a retiring model says when and what replaces it.
//   So: Priya Shah (admin) runs Atlas's models in workspace settings; Maya Chen (Sales) sees the result
//   in her model menu; and each admin change is posted to members in #atlas-updates.
// Different from Model Selection, where one person picks a model per message: here an admin decides
// what everyone can pick, the default, the budget, and when an old model goes.
// The models, the agent, the company and the people are invented for the example. Everything is simulated.

export type ModelId = "pro2" | "pro1" | "lite" | "research";
export type Team = "sales" | "support" | "eng";

export const MODELS: { id: ModelId; name: string; slug: string; what: string; cost: string; pro: boolean }[] = [
  { id: "pro2", name: "Atlas Pro 2", slug: "atlas-pro-2", what: "Best for long, hard work", cost: "High", pro: true },
  { id: "pro1", name: "Atlas Pro 1", slug: "atlas-pro-1", what: "The older Pro", cost: "High", pro: true },
  { id: "lite", name: "Atlas Lite", slug: "atlas-lite", what: "Fastest, uses the least", cost: "Low", pro: false },
  { id: "research", name: "Atlas Research", slug: "atlas-research", what: "Deep research, uses the most", cost: "Highest", pro: true },
];
export const modelOf = (id: ModelId) => MODELS.find((m) => m.id === id)!;

export const TEAMS: { id: Team; name: string; people: number }[] = [
  { id: "sales", name: "Sales", people: 14 },
  { id: "support", name: "Support", people: 12 },
  { id: "eng", name: "Engineering", people: 22 },
];
export const teamOf = (id: Team) => TEAMS.find((t) => t.id === id)!;
export const CAPS = [1000, 2000, 3000, 5000] as const;
export const money = (n: number) => `$${n.toLocaleString("en-US")}`;

export const RETIRES = "31 Jan";
export const TEST_DAY = "5 Jan";
export const MOVE_DAY = "15 Jan";
export const RESETS = "1 Jan";
export const ADMIN = "Priya Shah";
export const MEMBER = "Maya Chen";
export const PRO1_USERS = 31;
export const CODEX_PROJECTS = ["acme/pricing", "acme/web"];

export type Plan = "none" | "scheduled" | "done";

export type World = {
  allowed: Record<ModelId, boolean>;
  /** the workspace default for new chats */
  def: ModelId;
  /** the Pro 1 → Pro 2 move */
  plan: Plan;
  /** Sales tries Pro 2 first, from 5 Jan */
  testFirst: boolean;
  caps: Record<Team, number | null>;
  used: Record<Team, number>;
  /** Maya's pick in her model menu */
  pick: ModelId;
  /** Maya asked Priya to turn on Atlas Research */
  asked: boolean;
  /** Maya sent a new message, and the model that answered it */
  sent: { text: string; model: ModelId } | null;
  /** Jordan marked the post in #atlas-updates as seen */
  ack: boolean;
};

export const START: World = {
  allowed: { pro2: false, pro1: true, lite: true, research: false },
  def: "pro1",
  plan: "none",
  testFirst: true,
  caps: { sales: 2000, support: 1500, eng: 3000 },
  used: { sales: 1440, support: 610, eng: 2850 },
  pick: "pro1",
  asked: false,
  sent: null,
  ack: false,
};

export const capReached = (w: World, t: Team) => w.caps[t] !== null && w.used[t] >= (w.caps[t] as number);
/** can Maya (Sales) use this model right now? */
export const canUse = (w: World, id: ModelId) =>
  w.allowed[id] && !(id === "pro1" && w.plan === "done") && !(modelOf(id).pro && capReached(w, "sales"));
/** the model that actually answers Maya: her pick if she can use it, else the default, else Lite */
export const effective = (w: World): ModelId => (canUse(w, w.pick) ? w.pick : canUse(w, w.def) ? w.def : "lite");

// Chat: Maya's earlier question, answered by Atlas Pro 1.
export const ASK = "Summarize the Northwind call for Dana's renewal";
export const ANSWER = "Northwind wants to renew, but at fewer seats: active use is down 38% since March. Dana asked for two options before 14 Feb, and she's open to a two-year term.";
export const NEXT = "Now a three-line version for Slack";
export const REPLY = "Northwind renews 14 Feb, likely at fewer seats. Two options for Dana: 120 seats for a year, or 90 seats for two years at 12% off. Walking her through both Thursday.";
export const RESEARCH_ASK = "Could we turn on Atlas Research? I'd use it for the Q1 market review.";
