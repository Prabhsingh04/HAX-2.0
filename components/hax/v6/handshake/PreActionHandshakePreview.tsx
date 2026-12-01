"use client";
import { useEffect, useState, type ReactNode } from "react";
import { CircleCheck, Hand } from "@/components/hax/v6/ds/icons";
import { Spinner } from "@/components/ui/spinner";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { ActionChoice, PermissionRequest, PlanApproval, type ActionOption, type ChoiceDecision, type PermissionAnswer, type PlanDecision, type PlanStep } from "./PreActionHandshake";

// Pre-Action Handshake's live preview (shadcn/ui). The version switch picks what the agent asks
// about: one action, a plan, or a choice of actions; the side panel jumps to each answer and
// follows clicks inside the pattern. The incident (INC-4821, checkout-api, release 2.18.5) is the
// one the other v6 previews use. The data is simulated and nothing runs.

const VERSIONS = ["One action", "A plan", "A choice of actions"] as const;
type Version = (typeof VERSIONS)[number];

const STATES: Record<Version, readonly string[]> = {
  "One action": ["Waiting", "Allowed once", "Allowed for this task", "Denied", "Denied, with a note"],
  "A plan": ["Waiting", "Editing the plan", "Changes sent", "Accepted", "Cancelled"],
  "A choice of actions": ["Waiting", "Action picked", "Authorized", "Declined", "Asked later"],
};

const REQUEST = "kubectl rollout restart deployment/checkout-api -n prod";
const FOLLOW_UP = "kubectl rollout status deployment/checkout-api -n prod";
const NOTE = "Restart only the EU pods first.";

const STEPS: PlanStep[] = [
  { title: "Set the payment timeout back to 5s", detail: "Edit payment_timeout in the checkout-api config (1 file)." },
  { title: "Restart checkout-api", detail: "Checkout pauses for about 20 seconds." },
  { title: "Watch the error rate for 10 minutes", detail: "Roll back to 2.18.4 if it stays above 1%." },
];
const CHANGES = "Watch for 20 minutes, not 10, before deciding on a rollback.";

const OPTIONS: ActionOption[] = [
  { value: "rollback", title: "Roll back to 2.18.4", impact: "Affects all checkout traffic. Undo by redeploying 2.18.5." },
  { value: "restart", title: "Restart checkout-api", impact: "Checkout pauses for about 20 seconds; keeps the current release." },
  { value: "monitor", title: "Keep watching", impact: "Changes nothing. Errors may continue while it watches." },
];

function Line({ icon, text, sub }: { icon: ReactNode; text: string; sub?: string }) {
  return (
    <p className="flex items-start gap-2.5 text-sm leading-5">
      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground">{icon}</span>
      <span className="flex min-w-0 flex-col gap-0.5"><span>{text}</span>{sub && <span className="text-xs leading-4 text-muted-foreground">{sub}</span>}</span>
    </p>
  );
}

export function PreActionHandshakePreview({ name }: { name: string }) {
  const [version, setVersion] = useState<Version>("One action");
  // one action
  const [answer, setAnswer] = useState<PermissionAnswer>("pending");
  const [after, setAfter] = useState(0);
  const [note, setNote] = useState("");
  const [noteSent, setNoteSent] = useState(false);
  // a plan
  const [plan, setPlan] = useState<PlanDecision>("pending");
  const [changes, setChanges] = useState("");
  const [progress, setProgress] = useState(0);
  // a choice
  const [choice, setChoice] = useState<ChoiceDecision>("pending");
  const [selected, setSelected] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  // after an allow, the work carries on: the restart, then the follow-up command
  useEffect(() => {
    if ((answer !== "once" && answer !== "task") || after >= 2) return;
    const t = window.setTimeout(() => setAfter((n) => n + 1), 1600);
    return () => window.clearTimeout(t);
  }, [answer, after]);
  // an accepted plan works through its steps
  useEffect(() => {
    if (plan !== "accepted" || progress >= STEPS.length) return;
    const t = window.setTimeout(() => setProgress((n) => n + 1), 2000);
    return () => window.clearTimeout(t);
  }, [plan, progress]);

  const reset = () => { setAnswer("pending"); setAfter(0); setNote(""); setNoteSent(false); setPlan("pending"); setChanges(""); setProgress(0); setChoice("pending"); setSelected(null); };

  const value =
    version === "One action" ? (answer === "pending" ? "Waiting" : answer === "once" ? "Allowed once" : answer === "task" ? "Allowed for this task" : noteSent ? "Denied, with a note" : "Denied")
    : version === "A plan" ? ({ pending: "Waiting", editing: "Editing the plan", edited: "Changes sent", accepted: "Accepted", cancelled: "Cancelled" } as const)[plan]
    : choice === "pending" ? (selected ? "Action picked" : "Waiting") : ({ authorized: "Authorized", declined: "Declined", deferred: "Asked later" } as const)[choice];

  const setState = (s: string) => {
    reset();
    if (version === "One action") {
      if (s === "Allowed once") { setAnswer("once"); setAfter(2); }
      if (s === "Allowed for this task") { setAnswer("task"); setAfter(2); }
      if (s === "Denied") setAnswer("denied");
      if (s === "Denied, with a note") { setAnswer("denied"); setNote(NOTE); setNoteSent(true); }
    } else if (version === "A plan") {
      if (s === "Editing the plan") setPlan("editing");
      if (s === "Changes sent") { setPlan("edited"); setChanges(CHANGES); }
      if (s === "Accepted") { setPlan("accepted"); setProgress(1); }
      if (s === "Cancelled") setPlan("cancelled");
    } else {
      if (s !== "Waiting") setSelected("rollback");
      if (s === "Authorized") setChoice("authorized");
      if (s === "Declined") setChoice("declined");
      if (s === "Asked later") setChoice("deferred");
    }
  };

  const choiceTitle = OPTIONS.find((o) => o.value === selected)?.title;
  const choiceStatus: Record<ChoiceDecision, string> = {
    pending: selected ? `Picked: ${choiceTitle}. Nothing runs until you authorize it.` : "Pick an action, then authorize it. Picking alone runs nothing.",
    authorized: `Authorized by you at 03:46. It will ${choiceTitle?.toLowerCase() ?? "run the picked action"}.`,
    declined: "Declined. It won't run any of these.",
    deferred: "It will hold off and ask again in 15 minutes. Nothing has run.",
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      variant={{ label: "What it asks about", options: VERSIONS, value: version, onChange: (v) => { setVersion(v as Version); reset(); } }}
      state={{ label: "State", options: STATES[version], value, onChange: setState }}
      width={600}
    >
      {version === "One action" && (
        <>
          <UserTurn>Checkout errors are up after 2.18.5. Load the 5s timeout and get them down.</UserTurn>
          <AgentTurn>
            <Line icon={<CircleCheck aria-hidden className="size-4 text-success" />} text="Set payment_timeout back to 5s in the checkout-api config" />
            <PermissionRequest
              agent="Checkout agent"
              action="run a command on checkout-api"
              description="Restart checkout-api so it loads the new 5s payment timeout."
              request={REQUEST}
              consequence="Checkout pauses for about 20 seconds while the pods restart."
              answer={answer}
              onAnswer={(a) => { setAnswer(a); setAfter(0); setAnnounce(a === "denied" ? "Denied. It won't run this command." : a === "task" ? "Allowed for this task." : "Allowed once."); }}
              note={note}
              onNoteChange={setNote}
              noteSent={noteSent}
              onSendNote={() => { setNoteSent(true); setAnnounce("Note sent."); }}
              after={
                <>
                  {after === 0
                    ? <Line icon={<Spinner aria-hidden role="presentation" className="size-4" />} text="Restarting checkout-api…" />
                    : <Line icon={<CircleCheck aria-hidden className="size-4 text-success" />} text="Restarted checkout-api" sub="Error rate 4.1% → 0.3%" />}
                  {after >= 2 && (answer === "task"
                    ? <Line icon={<CircleCheck aria-hidden className="size-4 text-success" />} text={`Ran ${FOLLOW_UP}`} sub="Didn't ask: you allowed commands like this for the task" />
                    : <Line icon={<Hand aria-hidden className="size-4 text-warning" />} text={`Wants to run ${FOLLOW_UP}`} sub="Asks again: you allowed the last command once" />)}
                </>
              }
            />
          </AgentTurn>
        </>
      )}

      {version === "A plan" && (
        <>
          <UserTurn>Plan how to fix the checkout errors from 2.18.5. Don&apos;t change anything yet.</UserTurn>
          <AgentTurn>
            <PlanApproval
              title="Implementation plan"
              subtitle="Review what the agent will do before it changes anything."
              badge="Plan mode"
              objective="Bring checkout errors back under 0.5% without a full rollback."
              steps={STEPS}
              scope="1 file to edit · 1 restart · 10 minutes of watching"
              note="Accepting starts the work and turns these steps into a progress list."
              decision={plan}
              onDecision={(d) => { setPlan(d); if (d === "accepted") setProgress(0); setAnnounce(d === "accepted" ? "Plan accepted." : d === "edited" ? "Changes sent." : d === "cancelled" ? "Plan cancelled." : ""); }}
              changes={changes}
              onChangesChange={setChanges}
              progress={progress}
            />
          </AgentTurn>
        </>
      )}

      {version === "A choice of actions" && (
        <>
          <p className="text-xs leading-4 text-muted-foreground">INC-4821 · Checkout error rate elevated</p>
          <AgentTurn>
            <ActionChoice
              title="How should I respond to the checkout errors?"
              context="Errors rose from 0.4% to 4.1% right after release 2.18.5."
              options={OPTIONS}
              selected={selected}
              onSelect={setSelected}
              decision={choice}
              onDecision={(d) => { setChoice(d); setAnnounce(choiceStatus[d]); }}
              status={choiceStatus[choice]}
            />
          </AgentTurn>
        </>
      )}
    </LiveStage>
  );
}
