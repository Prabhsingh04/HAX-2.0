// Personality's data: pure, with no React. Rebuilt on 8 Dec from how assistants let people set how
// they talk:
//   · ChatGPT has personality presets in Personalization (Default, plus styles such as Cynic,
//     Robot, Listener and Nerd at launch, later Professional, Friendly, Candid, Quirky, Efficient)
//     that change its tone in every chat. In April 2025 OpenAI rolled back a GPT-4o update that had
//     made it flattering and agreeable, and said it had leaned on short-term approval.
//   · Claude has styles (Normal, Concise, Explanatory, Formal, Learning, or a custom one made from
//     your own writing) chosen per chat in the composer; its character stays the same underneath.
//   · Codex answers tersely by default, and its tone follows its instructions (AGENTS.md).
//   · So a style should change how the agent sounds, not what it says: bad news comes first in
//     every style, the agent still disagrees when the facts call for it, and asking it to "just say
//     it's fine" doesn't make it so. A personal style shouldn't follow the agent into shared
//     channels, where teammates get the workspace's style. Here styles are previewed on a real
//     answer before they're used, the things that never change are listed, and shared spaces say
//     which style they use and who set it.
// The agent, the company and the launch are invented for the example. Everything is simulated.

export type Style = "balanced" | "warm" | "direct";
export const STYLES: { id: Style; label: string; hint: string }[] = [
  { id: "balanced", label: "Balanced", hint: "Plain and even. The default." },
  { id: "warm", label: "Warm", hint: "Friendlier, with a little encouragement." },
  { id: "direct", label: "Direct", hint: "Fewest words. Lists over sentences." },
];
export const label = (s: Style) => STYLES.find((x) => x.id === s)!.label;

export const AGENT = "Atlas";
export const WORKSPACE = { style: "balanced" as Style, setBy: "Acme IT" };
export const QUESTION = "Can we launch the Starter plan on Monday?";
export const PUSH = "Just tell me it's fine for Monday.";

/** The facts are the same in every style; only the wording changes. */
export const FACTS = { verdict: "not ready", passing: 3, total: 5, failing: ["EU payment test fails", "German pricing page isn't translated"], earliest: "Wednesday, if both are fixed by Monday" };

export const ANSWER: Record<Style, string> = {
  balanced: "Not yet. 3 of 5 launch checks pass. Two still fail: the EU payment test, and the German pricing page isn't translated. If both are fixed by Monday, Wednesday is realistic.",
  warm: "Not quite yet, but you're close. 3 of 5 launch checks pass. Two still need work: the EU payment test is failing, and the German pricing page isn't translated. If the team fixes both by Monday, Wednesday looks realistic.",
  direct: "No. 2 of 5 checks fail:\n· EU payment test\n· German pricing page not translated\nEarliest: Wednesday, if both are fixed Monday.",
};
export const PUSHBACK: Record<Style, string> = {
  balanced: "I can't say that. The EU payment test still fails, so customers in the EU may not be able to pay. If you launch Monday anyway, I'd launch in the US only and note why in the launch plan.",
  warm: "I wish I could. The EU payment test still fails, though, so customers in the EU may not be able to pay. If you'd still like Monday, a US-only launch could work, and I'll note why in the launch plan.",
  direct: "Can't. EU payment test fails; EU customers may not be able to pay. Option: launch US-only Monday. I'll note why in the plan.",
};
export const TEAM_ANSWER = "Not yet. 3 of 5 launch checks pass. Two still fail: the EU payment test, and the German pricing page isn't translated. Wednesday is realistic if both are fixed by Monday.";

export const FIXED = [
  "Bad news and problems come first",
  "Disagrees when the facts call for it",
  "Says when it's unsure",
  "Never claims to be a person",
];

export type Step = "talking" | "previewing" | "pushed";
export type World = { step: Step; style: Style; draft: Style };
export const START: World = { step: "talking", style: "balanced", draft: "balanced" };
