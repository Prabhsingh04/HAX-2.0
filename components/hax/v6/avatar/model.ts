// Avatar's data: pure, with no React. Rebuilt on 8 Dec from how agent tools show who is speaking:
//   · Claude and ChatGPT dropped the avatar beside each reply: with one assistant, the product's mark
//     sits in the header and the composer, and Claude's spark animates while it writes. ChatGPT's
//     voice mode shows an animated orb that changes as it listens and speaks.
//   · Custom GPTs carry their own picture and name, with "By <creator>".
//   · Outside the chat, agents act under their own account: Codex comments on GitHub pull requests
//     as a bot account with a "bot" label; Slack marks apps "APP".
//   · So a single assistant needs one mark, not one per message; the mark is the natural place to
//     show what the agent is doing; and once several agents (and people) share a thread or a
//     document, each needs a mark that tells it apart without relying on colour, a label that says
//     it's AI, and a way to find out who runs it. Here the agent's mark shows working and "needs
//     you", per-message avatars appear only when more than one agent speaks, agents get shapes and
//     people get initials, every mark opens a card (what it is, who runs it, what it can do), and
//     the settings keep marks distinct at every size and rule out photos of people.
// The agents, the company and the conversation are invented for the example. Everything is simulated.

export type Shape = "circle" | "squircle" | "hexagon" | "diamond";
export type AgentId = "atlas" | "scout";
export type Agent = { id: AgentId; name: string; role: string; shape: Shape; letter: string; tone: "primary" | "neutral"; runBy: string; actsFor: string; can: string };

export const AGENTS: Record<AgentId, Agent> = {
  atlas: { id: "atlas", name: "Atlas", role: "AI assistant", shape: "circle", letter: "A", tone: "primary", runBy: "Acme IT", actsFor: "Maya Chen", can: "Reads your mail and docs; drafts, and sends only with your OK." },
  scout: { id: "scout", name: "Scout", role: "Research agent", shape: "diamond", letter: "S", tone: "neutral", runBy: "Acme Research", actsFor: "Anyone at Acme", can: "Searches the web and Acme's wiki; can't send or edit." },
};
export const PERSON = { name: "Maya Chen", initials: "MC" };
export const SHAPES: { id: Shape; label: string }[] = [
  { id: "circle", label: "Circle" },
  { id: "squircle", label: "Rounded square" },
  { id: "hexagon", label: "Hexagon" },
  { id: "diamond", label: "Diamond" },
];

export const REQUEST = "Find what competitors charge for a Starter plan, and draft a note to the pricing team.";

export type Step = "working" | "joined" | "needs" | "done";
export type Status = "idle" | "working" | "needs";
export type World = { step: Step; kept: boolean; shape: Shape; letter: string; card: string | null };
export const START: World = { step: "working", kept: false, shape: "circle", letter: "A", card: null };

/** Atlas's status in each step, which its mark shows. */
export const atlasStatus = (s: Step): Status => (s === "needs" ? "needs" : s === "done" ? "idle" : "working");
export const STATUS_LABEL: Record<Status, string> = { idle: "", working: "working", needs: "needs you" };
