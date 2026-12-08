// Randomize's data: pure, with no React. Rebuilt on 8 Dec from how products offer a random start:
//   · DALL·E's “Surprise me” filled the prompt box with a random prompt to change or run, rather than
//     running it.
//   · Music apps shuffle within what you chose (a playlist), not the whole catalogue; Wikipedia's random
//     article is one click, and the back button returns to the last one.
//   · Brainstorming tools put a random prompt in front of the whole group at once.
//   So: a random start drawn from a stated scope, built from parts the person can see; any part can be
//   kept while the rest are rerolled; earlier picks are one step back; a pick only fills the box and
//   never runs or sends; used picks don't come back; and in a shared space everyone sees the same pick
//   and who rolled it.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const SLOTS = [
  { key: "angle", label: "Angle", options: ["A customer story", "The problem it solves", "Behind the scenes", "A surprising number", "A before-and-after"] },
  { key: "format", label: "Format", options: ["a 3-post thread", "a 60-second video script", "a short email", "a one-image post with a caption"] },
  { key: "audience", label: "For", options: ["small-business owners", "finance teams", "first-time founders", "existing customers"] },
] as const;
export const ANY = ["A myth to bust", "A day in the life", "A question people ask"];

export type Pick = [number, number, number];
export const FIRST: Pick = [0, 0, 0];

/** The next pick: unkept parts move to a new option; used combinations are skipped when asked. */
export const roll = (from: Pick, keep: boolean[], n: number, avoid: Pick[], wide: boolean): Pick => {
  const size = (i: number) => SLOTS[i].options.length + (i === 0 && wide ? ANY.length : 0);
  let p = from;
  for (let tries = 0; tries < 12; tries++) {
    p = p.map((v, i) => (keep[i] ? v : (v + 1 + ((n + tries) * (i + 2)) % (size(i) - 1)) % size(i))) as Pick;
    if (!avoid.some((a) => a.every((v, i) => v === p[i]))) break;
  }
  return p;
};
export const part = (p: Pick, i: number) => (i === 0 && p[0] >= SLOTS[0].options.length ? ANY[p[0] - SLOTS[0].options.length] : SLOTS[i].options[p[i]]);
export const line = (p: Pick) => `${part(p, 0)} · ${part(p, 1)} · for ${part(p, 2)}`;
export const prompt = (p: Pick) => `Draft ${part(p, 1)} for ${part(p, 2)} about the Starter launch: ${part(p, 0).toLowerCase()}.`;

export type World = { history: Pick[]; pos: number; keep: boolean[]; used: Pick[]; text: string; sent: string | null; wide: boolean; noRepeat: boolean; rolledBy: "Maya Chen" | "Jordan Lee" };
export const START: World = { history: [FIRST], pos: 0, keep: [false, false, false], used: [], text: "", sent: null, wide: false, noRepeat: true, rolledBy: "Maya Chen" };
