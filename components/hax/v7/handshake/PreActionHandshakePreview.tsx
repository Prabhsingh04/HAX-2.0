"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { Ask, Command, type Answer, type Option } from "@/components/hax/v7/handshake/PreActionHandshake";

// Pre-Action Handshake's live preview. The version switch picks what the agent asks about: one
// action, a plan, or a question with choices. Simulated; nothing runs.

const VERSIONS = ["One action", "A plan", "A question"] as const;
type Version = (typeof VERSIONS)[number];

const ACTION: Option[] = [
  { label: "Yes" },
  { label: "Yes, and don't ask again for kubectl rollout in this project" },
  { label: "No, and tell it what to do differently", typed: true },
];
const PLAN: Option[] = [
  { label: "Yes, and accept edits" },
  { label: "Yes, and ask before each edit" },
  { label: "No, keep planning", typed: true },
];
const QUESTION: Option[] = [
  { label: "Roll back to 2.18.4", detail: "All checkout traffic; undo by redeploying 2.18.5" },
  { label: "Restart checkout-api", detail: "Checkout pauses for about 20 seconds" },
  { label: "Keep watching", detail: "Changes nothing for now" },
  { label: "Type something else", typed: true },
];

const STATES: Record<Version, readonly string[]> = {
  "One action": ["Waiting", "Allowed", "Always allowed", "Denied with a note"],
  "A plan": ["Waiting", "Accepted", "Keep planning"],
  "A question": ["Waiting", "Answered", "Own answer"],
};
// each state as an answer
const AS: Record<Version, Record<string, Answer | null>> = {
  "One action": { Waiting: null, Allowed: { index: 0 }, "Always allowed": { index: 1 }, "Denied with a note": { index: 2, text: "Restart only the EU pods first" } },
  "A plan": { Waiting: null, Accepted: { index: 0 }, "Keep planning": { index: 2, text: "Watch for 20 minutes, not 10" } },
  "A question": { Waiting: null, Answered: { index: 1 }, "Own answer": { index: 3, text: "Restart the EU pods only" } },
};

const Done = ({ children }: { children: React.ReactNode }) => <p className="text-sm leading-5 text-muted-foreground">{children}</p>;

export function PreActionHandshakePreview({ name }: { name: string }) {
  const [version, setVersion] = useState<Version>("One action");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const state = Object.entries(AS[version]).find(([, a]) => (a?.index ?? -1) === (answer?.index ?? -1))?.[0] ?? "Waiting";

  return (
    <LiveStage
      name={name}
      announce={answer ? "Answered." : ""}
      variant={{ label: "What it asks about", options: VERSIONS, value: version, onChange: (v) => { setVersion(v as Version); setAnswer(null); } }}
      state={{ label: "State", options: STATES[version], value: state, onChange: (s) => setAnswer(AS[version][s]) }}
    >
      {version === "One action" && (
        <>
          <UserTurn>Checkout errors are up after 2.18.5. Load the 5s timeout and get them down.</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-6">I set payment_timeout back to 5s. checkout-api needs a restart to load it.</p>
            <Ask key={version} kind="Run command" question="Do you want to proceed?" options={ACTION} answer={answer} onAnswer={setAnswer}
              summary={(a) => a.index === 2 ? <>Denied · “{a.text}”</> : <>Ran kubectl rollout restart deployment/checkout-api{a.index === 1 ? " · won't ask again for kubectl rollout" : ""}</>}>
              <Command code="kubectl rollout restart deployment/checkout-api -n prod" description="Restart checkout-api so it loads the 5s timeout" />
            </Ask>
            {answer && answer.index < 2 && <p className="text-sm leading-6">Restarted. The error rate is down from 4.1% to 0.3%.</p>}
            {answer?.index === 2 && <p className="text-sm leading-6">Got it. I'll restart the EU pods first and check the error rate before the rest.</p>}
          </AgentTurn>
        </>
      )}

      {version === "A plan" && (
        <>
          <UserTurn>Plan how to fix the checkout errors from 2.18.5. Don&apos;t change anything yet.</UserTurn>
          <AgentTurn>
            <Ask key={version} kind="Plan" question="Would you like to proceed?" options={PLAN} answer={answer} onAnswer={setAnswer}
              summary={(a) => a.index === 2 ? <>Kept planning · “{a.text}”</> : <>Plan approved · {a.index === 0 ? "accepting edits" : "asking before each edit"}</>}>
              <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm leading-5">
                <li>Set payment_timeout back to 5s in the checkout-api config</li>
                <li>Restart checkout-api (checkout pauses about 20 seconds)</li>
                <li>Watch the error rate for 10 minutes; roll back to 2.18.4 if it stays above 1%</li>
              </ol>
            </Ask>
            {answer && answer.index < 2 && <Done>Editing services/checkout-api/config.yaml…</Done>}
            {answer?.index === 2 && <p className="text-sm leading-6">Updated: I'll watch for 20 minutes before deciding on a rollback.</p>}
          </AgentTurn>
        </>
      )}

      {version === "A question" && (
        <>
          <UserTurn>Checkout errors jumped after the release. What should we do?</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-6">Errors rose from 0.4% to 4.1% right after 2.18.5.</p>
            <Ask key={version} kind="Question" question="How should I respond?" options={QUESTION} answer={answer} onAnswer={setAnswer}
              summary={(a) => <>You chose · {a.text ? `“${a.text}”` : QUESTION[a.index].label}</>} />
          </AgentTurn>
        </>
      )}
    </LiveStage>
  );
}
