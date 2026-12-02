// Convergence Point's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 2 Dec from how Claude Code agent teams debate competing hypotheses, and how Codex and
// ChatGPT put several answers side by side for a person to pick):
//   · Claude Code's example: "Spawn 5 agent teammates to investigate different hypotheses. Have them
//     talk to each other to try to disprove each other's theories, like a scientific debate. Update
//     the findings doc with whatever consensus emerges." The lead "synthesizes findings", and the
//     person can open any teammate's transcript.
//   · Codex runs up to 4 attempts and the person picks one; ChatGPT asks "Which response do you
//     prefer?". In both, the person decides between answers that differ.
// So the pattern keeps three things apart: what the agents agreed on, what they ruled out, and what
// is still split (each side with its backers, evidence and risk, and the lead's recommendation). The
// person adopts a side, sends another round, or leaves it open. The double-charge bug is the one the
// fintech example's Bluebird terminal shows. Everything is simulated.

export type AgentId = "retry" | "gateway" | "webhooks";
export type Outcome = "Investigating" | "Held up" | "Withdrawn";
export type Evidence = { label: string; text: string };

export type Agent = { id: AgentId; name: string; theory: string; evidence: Evidence[]; outcome: Outcome; ruledOutBy?: AgentId };

export const PROMPT = "Why were 7 customers charged twice on 30 Nov? Spawn 3 teammates to test different theories and try to disprove each other's.";

export const AGENTS: Agent[] = [
  {
    id: "retry", name: "retry-worker", outcome: "Held up",
    theory: "The retry job makes a new idempotency key on every attempt, so the gateway treats each retry as a new charge.",
    evidence: [
      { label: "src/retry/worker.ts:42", text: "newKey() is called inside the retry loop" },
      { label: "Charges table", text: "all 7 second charges have source retry-worker" },
    ],
  },
  {
    id: "gateway", name: "gateway", outcome: "Held up",
    theory: "The client gives up after 5 s, but the gateway took 5.2 to 7.9 s to confirm these charges, so the first charge had gone through when the retry ran.",
    evidence: [
      { label: "Gateway log, 30 Nov", text: "7 charges confirmed 5.2 to 7.9 s after the request" },
      { label: "src/config/payments.ts:8", text: "timeoutMs: 5000" },
    ],
  },
  {
    id: "webhooks", name: "webhooks", outcome: "Withdrawn", ruledOutBy: "retry",
    theory: "Duplicate charge.succeeded webhooks created the second charges.",
    evidence: [{ label: "Gateway dashboard", text: "2 webhook retries on 30 Nov" }],
  },
];

export const agent = (id: AgentId) => AGENTS.find((a) => a.id === id)!;

// the debate: each challenge, the reply, and what it did to the theory it tested
export type Challenge = { id: string; at: string; from: AgentId | "lead"; to: AgentId; text: string; reply: string; result: Outcome; round: 1 | 2 };

export const CHALLENGES: Challenge[] = [
  { id: "c1", at: "14:04", round: 1, from: "retry", to: "webhooks", result: "Withdrawn",
    text: "The webhook handler only updates a charge's status. It never creates one (handlers/charge.ts), and the events table has no duplicate event ids on 30 Nov.",
    reply: "Confirmed. I'm withdrawing my theory." },
  { id: "c2", at: "14:05", round: 1, from: "webhooks", to: "gateway", result: "Held up",
    text: "A slow gateway alone shouldn't charge twice. Doesn't the idempotency key stop it?",
    reply: "It would if the retry sent the same key. It sends a new one: see retry-worker's theory." },
  { id: "c3", at: "14:06", round: 1, from: "gateway", to: "retry", result: "Held up",
    text: "A new key per attempt is only wrong if the first charge went through. Did it?",
    reply: "Yes. All 7 first charges succeeded, 5.2 to 7.9 s after the request." },
];

// sent when the person asks for another round on the split
export const ROUND_TWO: Challenge = {
  id: "c4", at: "14:11", round: 2, from: "lead", to: "gateway", result: "Held up",
  text: "Does reusing the key stop the duplicate on its own, even with a 5 s timeout?",
  reply: "Yes. The gateway ignores a repeated key. I'll back reusing it first; the longer timeout can follow to cut the extra requests.",
};

export type Agreed = { id: string; text: string; backers: AgentId[]; evidence: Evidence };

export const AGREED: Agreed[] = [
  { id: "a1", text: "The second charges came from the retry job.", backers: ["retry", "gateway", "webhooks"], evidence: { label: "Charges table", text: "all 7 second charges have source retry-worker" } },
  { id: "a2", text: "The first charges had gone through. The client gave up too early.", backers: ["retry", "gateway", "webhooks"], evidence: { label: "Gateway log, 30 Nov", text: "confirmed 5.2 to 7.9 s after the request; the client waits 5 s" } },
];

export const RULED_OUT = {
  text: "Duplicate webhooks", by: "retry" as AgentId, withdrawnBy: "webhooks" as AgentId,
  evidence: { label: "handlers/charge.ts", text: "never creates a charge; no duplicate event ids on 30 Nov" },
};

export type SideId = "key" | "timeout";
export type Side = { id: SideId; title: string; backers: AgentId[]; why: string; risk: string; evidence: Evidence; owner: AgentId };

export const SPLIT = {
  question: "Which fix ships first",
  sides: [
    { id: "key", title: "Reuse one idempotency key across retries", backers: ["retry", "webhooks"],
      why: "The gateway ignores a repeated key, so a retry can't charge twice however slow the confirmation.",
      risk: "Retries still fire after 5 s, so the gateway gets extra requests.",
      evidence: { label: "src/retry/worker.ts:42", text: "a one-line change, with a test" }, owner: "retry" },
    { id: "timeout", title: "Raise the timeout to 10 s and check the charge before retrying", backers: ["gateway"],
      why: "This week's slowest confirmation took 7.9 s, so 10 s covers it and cuts most retries.",
      risk: "A confirmation slower than 10 s could still charge twice.",
      evidence: { label: "Gateway log, this week", text: "slowest confirmation 7.9 s" }, owner: "gateway" },
  ] as Side[],
  recommend: "key" as SideId,
  because: "it removes the duplicate outright, while a longer timeout only makes it rarer. Raise the timeout after, as a follow-up.",
};

// what the person decided; an adopted side can be reopened, and so can an open question
export type Decision = { kind: "adopted"; side: SideId; at: string } | { kind: "open"; at: string } | null;

// after another round, the side everyone now backs
export const backersAfter = (round2: boolean, side: Side): AgentId[] =>
  round2 ? (side.id === "key" ? ["retry", "webhooks", "gateway"] : []) : side.backers;

export const DEBATE_TIMES = { start: "14:02", end: "14:08" };
