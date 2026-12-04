"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LoaderCircle } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { ChallengeLog, Convergence, FindingsDoc, Teammates } from "@/components/hax/v7/convergence-point/ConvergencePoint";
import { AGENTS, AGREED, CHALLENGES, DEBATE_TIMES, PROMPT, ROUND_TWO, RULED_OUT, SPLIT, agent, backersAfter, type AgentId, type Decision, type Outcome, type SideId } from "@/components/hax/v7/convergence-point/model";

// Convergence Point's live preview on v6 (shadcn/ui). Chat: the lead's reply to "spawn 3 teammates
// to test different theories and try to disprove each other's" (Claude Code's agent-team example):
// the teammates and their challenges arrive live, then where they landed: agreed, ruled out, and
// still split, with Adopt, another round, or leave it open. Shared record: the findings doc the lead
// keeps. State signal: the same as data. Every place follows the same state. Simulated; nothing runs.

const PLACES = ["Chat", "Shared record", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES: Record<Place, readonly string[]> = {
  Chat: ["Debating", "Split", "Another round", "Adopted", "Left open"],
  "Shared record": ["Split", "Another round", "Adopted", "Left open"],
  "State signal": ["Split", "Another round", "Adopted", "Left open"],
};
const TICK = 1300;
const DECIDED_AT = "14:12";

export function ConvergencePointPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [shown, setShown] = useState(0); // challenges shown so far while debating
  const [debating, setDebating] = useState(true);
  const [round2, setRound2] = useState(false);
  const [roundRunning, setRoundRunning] = useState(false);
  const [decision, setDecision] = useState<Decision>(null);
  const [openAgent, setOpenAgent] = useState<AgentId | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const splitRef = useRef<HTMLHeadingElement>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const roundTimer = useRef<number | null>(null);

  // the debate plays one challenge at a time, then the lead reports where they landed
  useEffect(() => {
    if (!debating) return;
    if (shown < CHALLENGES.length) {
      const t = window.setTimeout(() => setShown((n) => n + 1), TICK);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => { setDebating(false); setAnnounce(`The debate ended. ${AGREED.length} points agreed, 1 theory ruled out, and ${SPLIT.question.toLowerCase()} is still split.`); }, TICK);
    return () => window.clearTimeout(t);
  }, [debating, shown]);
  useEffect(() => () => { if (roundTimer.current) window.clearTimeout(roundTimer.current); }, []);

  const challenges = debating ? CHALLENGES.slice(0, shown) : round2 ? [...CHALLENGES, ROUND_TWO] : CHALLENGES;
  const outcomes = Object.fromEntries(AGENTS.map((a) => {
    const met = challenges.filter((c) => c.to === a.id).at(-1);
    return [a.id, debating ? (met ? met.result : "Investigating") : a.outcome];
  })) as Record<AgentId, Outcome>;

  const state = debating ? "Debating" : decision?.kind === "adopted" ? "Adopted" : decision?.kind === "open" ? "Left open" : round2 ? "Another round" : "Split";

  const focus = (el: { current: HTMLElement | null }) => window.requestAnimationFrame(() => el.current?.focus());
  const stopRound = () => { if (roundTimer.current) window.clearTimeout(roundTimer.current); roundTimer.current = null; setRoundRunning(false); };

  const setState = (s: string) => {
    stopRound();
    setOpenAgent(null);
    if (s === "Debating") { setShown(0); setDebating(true); setRound2(false); setDecision(null); setLogOpen(false); return; }
    setDebating(false);
    setRound2(s === "Another round");
    setDecision(s === "Adopted" ? { kind: "adopted", side: SPLIT.recommend, at: DECIDED_AT } : s === "Left open" ? { kind: "open", at: DECIDED_AT } : null);
  };

  const adopt = (side: SideId) => {
    setDecision({ kind: "adopted", side, at: DECIDED_AT });
    const sd = SPLIT.sides.find((x) => x.id === side)!;
    setAnnounce(`Adopted: ${sd.title}. The lead gave the fix to ${agent(sd.owner).name}.`);
    focus(reopenRef);
  };
  const leaveOpen = () => { setDecision({ kind: "open", at: DECIDED_AT }); setAnnounce("Left open. Both answers are recorded in the findings doc."); focus(reopenRef); };
  const reopen = () => { setDecision(null); setAnnounce(`Reopened: ${SPLIT.question.toLowerCase()}.`); focus(splitRef); };
  const another = () => {
    setRoundRunning(true);
    setAnnounce("Another round started. The lead asked gateway whether reusing the key is enough on its own.");
    roundTimer.current = window.setTimeout(() => {
      roundTimer.current = null;
      setRoundRunning(false); setRound2(true);
      setAnnounce("Round 2 ended. All 3 teammates now back reusing the key first. It's your call to go ahead.");
      focus(splitRef);
    }, 1600);
  };

  const status = decision?.kind === "adopted" ? "adopted" : decision?.kind === "open" ? "left_open" : round2 ? "agreed_after_round_2" : "split";
  const signal = {
    type: "convergence-point",
    question: "Why were 7 customers charged twice on 30 Nov?",
    record: "findings.md",
    teammates: AGENTS.map((a) => ({ name: a.name, theory: a.theory, outcome: outcomes[a.id].toLowerCase().replace(" ", "_") })),
    challenges: challenges.map((c) => ({ at: c.at, round: c.round, from: c.from === "lead" ? "lead" : agent(c.from).name, to: agent(c.to).name, result: c.result.toLowerCase().replace(" ", "_") })),
    agreed: AGREED.map((a) => ({ text: a.text, backers: a.backers.map((b) => agent(b).name), evidence: a.evidence.label })),
    ruled_out: [{ theory: RULED_OUT.text, disproved_by: agent(RULED_OUT.by).name, withdrawn_by: agent(RULED_OUT.withdrawnBy).name }],
    open_question: {
      question: SPLIT.question,
      status,
      sides: SPLIT.sides.map((s) => ({ id: s.id, answer: s.title, backers: backersAfter(round2, s).map((b) => agent(b).name), risk: s.risk })),
      lead_recommends: SPLIT.recommend,
      ...(decision ? { decision: decision.kind === "adopted" ? { adopted: decision.side, by: "operator", at: decision.at } : { left_open: true, by: "operator", at: decision.at } } : {}),
    },
    expects: decision ? ["reopen"] : ["adopt", ...(round2 ? [] : ["another_round"]), "leave_open"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { const p = v as Place; setPlace(p); if (p !== "Chat" && debating) setState("Split"); } }}
      state={{ label: "State", options: STATES[place], value: state, onChange: setState }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>{PROMPT}</UserTurn>
          <AgentTurn>
            {debating ? (
              <p className="flex items-center gap-2 text-sm leading-5">
                <LoaderCircle aria-hidden className="size-4 shrink-0 text-muted-foreground motion-safe:animate-spin" />
                Spawned {AGENTS.length} teammates at {DEBATE_TIMES.start}. They&apos;re testing their theories against each other.
              </p>
            ) : (
              <p className="text-sm leading-5">{AGENTS.length} teammates debated from {DEBATE_TIMES.start} to {DEBATE_TIMES.end}{round2 ? ", plus one more round at 14:11" : ""}. Here&apos;s where they landed.</p>
            )}
            <Teammates outcomes={outcomes} challenges={challenges} openId={openAgent} onOpenChange={setOpenAgent} />
            {debating ? (
              challenges.length > 0 && <ChallengeLog challenges={challenges} />
            ) : (
              <div className="flex flex-col gap-2">
                <Button type="button" variant="ghost" size="sm" aria-expanded={logOpen} aria-controls="cp-log" onClick={() => setLogOpen(!logOpen)} className="-mx-2 self-start font-normal text-muted-foreground">
                  <ChevronDown aria-hidden className={cn("size-4 transition-transform motion-reduce:transition-none", !logOpen && "-rotate-90")} />
                  {challenges.length} challenges between teammates
                </Button>
                {logOpen && <div id="cp-log"><ChallengeLog challenges={challenges} /></div>}
              </div>
            )}
            {!debating && (
              <Convergence ref={splitRef} reopenRef={reopenRef} round2={round2} roundRunning={roundRunning} decision={decision}
                onAdopt={adopt} onRound={another} onLeaveOpen={leaveOpen} onReopen={reopen} />
            )}
          </AgentTurn>
        </>
      )}

      {place === "Shared record" && <FindingsDoc round2={round2} decision={decision} challenges={challenges} />}

      {place === "State signal" && (
        <pre data-pattern="convergence-point" aria-label="State signal" tabIndex={0} className="max-h-[520px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
