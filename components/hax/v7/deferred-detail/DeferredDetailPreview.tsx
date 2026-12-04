"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { DecisionList, DecisionRow, PlanSteps, Question } from "@/components/hax/v7/deferred-detail/DeferredDetail";
import { answered, ASSUMED, GROUPS, KEY, OTHER_DECISIONS, PROMPT, QUESTION, REFUND_YOURS, RETRY_DECIDED, RETRY_DEFERRED, STEPS, type Decision, type OpenDecision, type Step, type StepStatus } from "@/components/hax/v7/deferred-detail/model";

// Deferred Detail's live preview on v6 (shadcn/ui). Chat: a plan whose decisions are split into
// decided, deferred until the load test, and the person's call; approved, then settled by evidence,
// then the person's call asked when the work reaches it, answered or left for later (Claude Code's
// plan mode and AskUserQuestion; Codex goals pause for a decision). Shared UI: open decisions across
// sessions, grouped by what each waits on (Claude Code's agent view). The side panel jumps to each
// state and follows clicks inside the pattern. Simulated data; nothing runs.

const PLACES = ["Chat", "Shared UI"] as const;
type Place = (typeof PLACES)[number];
type Phase = "plan" | "working" | "settled" | "answered" | "later";
const PHASE_STATE: Record<Phase, string> = { plan: "Plan to approve", working: "Working", settled: "Your call asked", answered: "Answered", later: "Left for later" };
const STATES = { Chat: Object.values(PHASE_STATE), "Shared UI": ["Open decisions", "Answering", "Answered"] } as const;
const WORK_MS = 2000;

const DONE_BY: Record<Phase, number> = { plan: 0, working: 2, settled: 5, answered: 6, later: 5 };
const OUTCOME: Record<string, string> = {
  "List them for finance": "Sent finance a CSV of the 37 charges. Nothing was refunded.",
  "Refund all 37 now": "Refunded the 37 charges, €2,914 in all.",
  "Leave them": "Left the 37 charges as they are.",
};

function stepsFor(phase: Phase, choice: string): Step[] {
  return STEPS.map((s, i) => {
    const status: StepStatus = i < DONE_BY[phase] ? "done" : i === DONE_BY[phase] && phase === "working" ? "running" : "todo";
    return s.id === "s6" && status === "done" ? { ...s, status, result: OUTCOME[choice] ?? choice } : { ...s, status };
  });
}

function decisionsFor(phase: Phase, choice: string): Decision[] {
  const retry = phase === "plan" || phase === "working" ? RETRY_DEFERRED : RETRY_DECIDED;
  const refund = phase === "answered" ? answered(choice) : phase === "later" ? ASSUMED : REFUND_YOURS;
  return [KEY, retry, refund];
}

export function DeferredDetailPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [phase, setPhase] = useState<Phase>("plan");
  const [choice, setChoice] = useState(QUESTION.options[0].label);
  const [asking, setAsking] = useState(false);
  const [sharedAnswer, setSharedAnswer] = useState<string | null>(null);
  const [focusQ, setFocusQ] = useState(false);
  const [announce, setAnnounce] = useState("");
  const after = useRef<HTMLDivElement>(null);
  const answerBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (phase !== "working") return;
    const t = window.setTimeout(() => { setPhase("settled"); setFocusQ(true); setAnnounce("The load test settled attempts and timeout: 4 attempts, 3 seconds. The fix is released. One decision is yours."); }, WORK_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  const state = place === "Chat" ? PHASE_STATE[phase] : sharedAnswer ? "Answered" : asking ? "Answering" : "Open decisions";
  const reset = () => { setPhase("plan"); setChoice(QUESTION.options[0].label); setAsking(false); setSharedAnswer(null); setFocusQ(false); };
  const setState = (s: string) => {
    reset();
    if (place === "Chat") { const p = (Object.keys(PHASE_STATE) as Phase[]).find((k) => PHASE_STATE[k] === s); if (p) setPhase(p); return; }
    if (s === "Answering") setAsking(true);
    if (s === "Answered") setSharedAnswer(QUESTION.options[0].label);
  };
  const focusAfter = () => window.requestAnimationFrame(() => after.current?.focus());

  const decisions = decisionsFor(phase, choice);

  // shared: this session's decisions with the others', grouped by what each waits on
  const refund: OpenDecision = { ...(sharedAnswer ? answered(sharedAnswer) : REFUND_YOURS), session: "Fix payment retries" };
  const all: OpenDecision[] = [refund, OTHER_DECISIONS[0], { ...RETRY_DECIDED, session: "Fix payment retries" }, OTHER_DECISIONS[1], OTHER_DECISIONS[2]];

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); reset(); } }}
      state={{ label: "State", options: STATES[place], value: state, onChange: setState }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn>{PROMPT}</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">
              {phase === "plan" ? "Here's the plan. I've decided one thing, I'm leaving one until the load test measures the gateway, and one is your call." : "Working through the plan you approved."}
            </p>
            <Card asChild className="gap-3 px-4"><section aria-label="Plan: retry payment captures">
              <p className="text-sm font-semibold leading-5">Plan: retry payment captures</p>
              <PlanSteps steps={stepsFor(phase, choice)} />
              <div className="border-t pt-1">
                <p className="pt-2 text-xs font-medium leading-4 text-muted-foreground">Decisions</p>
                <DecisionList decisions={decisions} />
              </div>
              {phase === "plan" && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <p className="text-xs leading-4 text-muted-foreground">Or reply to keep planning.</p>
                  <Button type="button" size="sm" onClick={() => { setPhase("working"); setAnnounce("Plan approved. Load testing the gateway."); focusAfter(); }}>Approve plan</Button>
                </div>
              )}
            </section></Card>
          </AgentTurn>
          {phase !== "plan" && (
            <div ref={after} tabIndex={-1} className="flex flex-col gap-4 outline-none">
              {phase === "working" && <p className="text-sm leading-5 text-muted-foreground">Load testing the gateway to settle attempts and timeout…</p>}
              {phase === "settled" && (
                <AgentTurn>
                  <p className="text-sm leading-5">The load test settled attempts and timeout: 4 attempts, 3s. The fix is released. One call is yours before I close the task:</p>
                  <Question
                    text={QUESTION.text}
                    options={QUESTION.options}
                    autoFocus={focusQ}
                    onAnswer={(c) => { setChoice(c); setPhase("answered"); setAnnounce(`Answered: ${c}. ${OUTCOME[c] ?? ""}`); focusAfter(); }}
                    onLater={() => { setPhase("later"); setAnnounce("Left for later. The agent will ask again before it closes the task."); focusAfter(); }}
                  />
                </AgentTurn>
              )}
              {phase === "answered" && (
                <>
                  <UserTurn>{choice}</UserTurn>
                  <AgentTurn><p className="text-sm leading-5">{OUTCOME[choice] ?? `Done: ${choice}.`} All six steps are done.</p></AgentTurn>
                </>
              )}
              {phase === "later" && (
                <AgentTurn><p className="text-sm leading-5">I've left the double charges as they are and released the fix. I'll ask again before I close the task.</p></AgentTurn>
              )}
            </div>
          )}
        </>
      ) : (
        <Card asChild className="gap-0 py-0"><section aria-labelledby="dd-h">
          <div className="border-b px-4 py-3">
            <p id="dd-h" className="text-sm font-semibold leading-5">Open decisions</p>
            <p className="text-xs leading-4 text-muted-foreground">Across 4 sessions, grouped by what each waits on</p>
          </div>
          <div data-pattern="deferred-detail" className="flex flex-col gap-1 px-4 py-2">
            {GROUPS.map((g) => {
              const rows = all.filter((d) => g.state.includes(d.state));
              if (!rows.length) return null;
              return (
                <div key={g.label} className="flex flex-col">
                  <p className="pt-2 text-xs font-medium leading-4 text-muted-foreground">{g.label} · {rows.length}</p>
                  <ul aria-label={g.label} className="flex flex-col divide-y">
                    {rows.map((d) => (
                      <DecisionRow key={d.id} d={d} session={d.session}>
                        {d.id === "refund" && d.state === "yours" && (
                          asking ? (
                            <div className="pt-2">
                              <Question
                                text={QUESTION.text}
                                options={QUESTION.options}
                                autoFocus
                                onAnswer={(c) => { setSharedAnswer(c); setAsking(false); setAnnounce(`Answered: ${c}.`); window.requestAnimationFrame(() => (document.querySelector('[data-row="refund"]') as HTMLElement | null)?.focus()); }}
                                onLater={() => { setAsking(false); window.requestAnimationFrame(() => answerBtn.current?.focus()); }}
                              />
                            </div>
                          ) : (
                            <div className="flex justify-end pt-1"><Button ref={answerBtn} type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>Answer</Button></div>
                          )
                        )}
                      </DecisionRow>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section></Card>
      )}
    </LiveStage>
  );
}
