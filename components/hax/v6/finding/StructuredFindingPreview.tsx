"use client";
import { useEffect, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { StructuredDecision, StructuredFinding, type Finding, type FindingStatus } from "./StructuredFinding";

// Structured Finding's live preview on v6 (shadcn/ui). How much certainty is shown and the state
// are switched from the side panel; the panel follows clicks inside the pattern. The findings and
// the decision are the draft's (payments-svc); the data is simulated.

const SHOWS = ["Findings with sources", "Findings with confidence", "Decision with criteria"] as const;
const STATES = ["Default", "Finding open", "Dismissed", "Acted on", "No findings"] as const;
const DECISION_STATES = ["Default", "Dismissed", "Acted on"] as const;
type Show = (typeof SHOWS)[number];
type State = (typeof STATES)[number];
const ACT_MS = 1200;

const FINDINGS: Finding[] = [
  {
    id: "retry",
    severity: "critical",
    title: "Retry loop, not capacity",
    detail: "The checkout retry config in deploy 4f2a amplified a transient error into a storm.",
    confidence: { value: 68, level: "medium", basis: "Inferred from the shape of the errors, not measured." },
    sources: [
      { id: "diff", title: "deploy 4f2a diff", short: "deploy 4f2a", kind: "Diff", where: "checkout", shows: "Changes checkout's retry settings." },
      { id: "retries", title: "retry logs", short: "retry logs", kind: "Logs", where: "03:08–03:12 UTC", shows: "Retries per request climbed through the spike." },
    ],
    action: { label: "Pause the retry job", done: "Retry job paused" },
  },
  {
    id: "scaling",
    severity: "warning",
    title: "Scaling masked it for two hours",
    detail: "More replicas absorbed the load, so the real cause stayed hidden until 03:40.",
    confidence: { value: 90, level: "high", basis: "Measured: p99 stayed above target until replicas went from 3 to 6." },
    sources: [{ id: "timeline", title: "replica timeline", short: "replica timeline", kind: "Dashboard", where: "payments-svc", shows: "Replicas went from 3 to 6 at 03:40." }],
    action: { label: "Keep 6 replicas until traffic falls", done: "Holding 6 replicas until traffic falls" },
  },
];

const DECISION = {
  title: "Pause the retry job before touching replicas",
  reason: "The retry loop is the cheapest thing to stop and the most likely cause. Scaling can wait for the result.",
  criteria: [
    { label: "Confidence", value: "68%, medium", note: "Inferred from the shape of the errors, not measured" },
    { label: "Reversibility", value: "Fully reversible" },
    { label: "Cost", value: "No added spend" },
  ],
  action: { label: "Pause the retry job", done: "Retry job paused" },
};

export function StructuredFindingPreview({ name }: { name: string }) {
  const [show, setShow] = useState<Show>("Findings with sources");
  const [empty, setEmpty] = useState(false);
  const [status, setStatus] = useState<Record<string, FindingStatus>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [decision, setDecision] = useState<FindingStatus>({});
  const [announce, setAnnounce] = useState("");
  const isDecision = show === "Decision with criteria";

  // acting takes a moment, then confirms
  const working = Object.keys(status).filter((id) => status[id].acted === "working").join();
  useEffect(() => {
    if (!working) return;
    const t = window.setTimeout(() => {
      setStatus((s) => Object.fromEntries(Object.entries(s).map(([id, v]) => [id, v.acted === "working" ? { ...v, acted: "done" } : v])));
      setAnnounce(FINDINGS.filter((f) => working.split(",").includes(f.id)).map((f) => f.action?.done).join(". ") + ".");
    }, ACT_MS);
    return () => window.clearTimeout(t);
  }, [working]);
  useEffect(() => {
    if (decision.acted !== "working") return;
    const t = window.setTimeout(() => { setDecision({ acted: "done" }); setAnnounce(`${DECISION.action.done}.`); }, ACT_MS);
    return () => window.clearTimeout(t);
  }, [decision.acted]);

  const findingState: State = empty ? "No findings"
    : Object.values(status).some((s) => s.dismissed) ? "Dismissed"
    : Object.values(status).some((s) => s.acted) ? "Acted on"
    : openId ? "Finding open" : "Default";
  const decisionState: State = decision.dismissed ? "Dismissed" : decision.acted ? "Acted on" : "Default";

  const setState = (s: State) => {
    if (isDecision) {
      setDecision(s === "Dismissed" ? { dismissed: "I accept the risk" } : s === "Acted on" ? { acted: "done" } : {});
      return;
    }
    setEmpty(s === "No findings");
    setStatus(s === "Dismissed" ? { scaling: { dismissed: "I accept the risk" } } : s === "Acted on" ? { retry: { acted: "done" } } : {});
    setOpenId(s === "Finding open" || s === "Acted on" ? "retry" : null);
  };

  const intro = isDecision
    ? "Here's what I'd do first, and how I decided."
    : empty ? "I reviewed the payments-svc spike. Nothing needs action." : "I reviewed the payments-svc spike. Here's what I found and the evidence behind it.";

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: ["Chat"], value: "Chat", onChange: () => {} }}
      variant={{ label: "How much certainty is shown", options: SHOWS, value: show, onChange: (v) => setShow(v as Show) }}
      state={{ label: "State", options: isDecision ? DECISION_STATES : STATES, value: isDecision ? decisionState : findingState, onChange: (v) => setState(v as State) }}
    >
      <UserTurn>What did you find on the payments-svc spike?</UserTurn>
      <AgentTurn>
        <p className="text-sm leading-5">{intro}</p>
        {isDecision ? (
          <StructuredDecision
            {...DECISION}
            status={decision}
            onAct={() => setDecision({ acted: "working" })}
            onDismiss={(r) => { setDecision({ dismissed: r }); setAnnounce(`Decision dismissed: ${r}.`); }}
            onRestore={() => { setDecision({}); setAnnounce("Decision restored."); }}
          />
        ) : (
          <StructuredFinding
            findings={empty ? [] : FINDINGS}
            show={show === "Findings with confidence" ? "confidence" : "sources"}
            status={status}
            openId={openId}
            onOpenChange={setOpenId}
            onAct={(id) => setStatus((s) => ({ ...s, [id]: { acted: "working" } }))}
            onDismiss={(id, r) => { setStatus((s) => ({ ...s, [id]: { dismissed: r } })); setOpenId(null); setAnnounce(`Finding dismissed: ${r}.`); }}
            onRestore={(id) => { setStatus((s) => { const next = { ...s }; delete next[id]; return next; }); setAnnounce("Finding restored."); }}
            checked="I checked the error logs, the retry config and the replica timeline."
          />
        )}
      </AgentTurn>
    </LiveStage>
  );
}
