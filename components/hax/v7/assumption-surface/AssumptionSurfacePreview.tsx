"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { AssumptionSurface, Conclusions, Settle } from "@/components/hax/v7/assumption-surface/AssumptionSurface";
import { AGENTS, ANSWERS, CASE, CLARIFY, CONCLUSIONS, CUSTOMER_MESSAGE, QUESTIONS, START, wrongAgent, type Answer, type World } from "@/components/hax/v7/assumption-surface/model";

// Assumption Surface's live preview on v6 (shadcn/ui). Shared UI: the draft's dispute BIL-7734, its
// two agents' assumptions lined up by question with where each came from, the one that splits them,
// and their conclusions. Settle it or ask the customer; the conclusion built on the wrong assumption
// turns stale and re-runs on request. Chat: the same, answering "why do they disagree?". State
// signal: the same as data. The situations are page chips. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Disagree", "Asking the customer", "Stale", "Re-run"] as const;
const AT = "10:42";

export function AssumptionSurfacePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number | null>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (sel === "heading" ? heading.current : (root.current?.querySelector(sel) as HTMLElement | null))?.focus();
  }, [w]);
  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };

  const staleName = (ans: Answer) => AGENTS[wrongAgent(ans)].name;
  const a = {
    onSettle: (ans: Answer) => {
      focusAfter.current = '[data-action="rerun"]';
      setW({ settled: { answer: ans, by: "you", at: AT }, asked: false, rerun: false });
      setAnnounce(`Settled: ${ANSWERS[ans].label}. The ${staleName(ans).toLowerCase()}'s conclusion is now stale.`);
    },
    onAsk: () => {
      setW({ ...START, asked: true });
      setAnnounce(`Asked ${CASE.customer} which charge to refund. Waiting for the reply.`);
      focusAfter.current = "heading";
      timer.current = window.setTimeout(() => {
        timer.current = null;
        focusAfter.current = '[data-action="rerun"]';
        setW({ settled: { answer: "august", by: "customer", at: "10:51" }, asked: true, rerun: false });
        setAnnounce(`${CASE.customer} replied: the August renewal. The ${staleName("august").toLowerCase()}'s conclusion is now stale.`);
      }, 1800);
    },
    onRerun: () => {
      focusAfter.current = '[data-action="reset"]';
      setW((x) => ({ ...x, rerun: true }));
      setAnnounce(`Re-ran the ${w.settled ? staleName(w.settled.answer).toLowerCase() : "agent"} with the answer. Both agents now agree.`);
    },
    onReset: () => { stop(); focusAfter.current = "heading"; setW(START); setAnnounce("Back to both answers."); },
  };

  const state = w.settled ? (w.rerun ? "Re-run" : "Stale") : w.asked ? "Asking the customer" : "Disagree";
  const setState = (s: string) => {
    stop();
    setW(s === "Asking the customer" ? { ...START, asked: true } : s === "Stale" ? { settled: { answer: "august", by: "you", at: AT }, asked: false, rerun: false } : s === "Re-run" ? { settled: { answer: "august", by: "you", at: AT }, asked: false, rerun: true } : START);
  };

  const signal = {
    type: "assumption-surface",
    case: CASE.id,
    agents: (["refund", "subs"] as const).map((id) => {
      const stale = !!w.settled && wrongAgent(w.settled.answer) === id && !w.rerun;
      const rerun = !!w.settled && wrongAgent(w.settled.answer) === id && w.rerun;
      return { agent: AGENTS[id].name, conclusion: rerun ? CONCLUSIONS[id].after[w.settled!.answer] : CONCLUSIONS[id].before, stale, rests_on: CONCLUSIONS[id].restsOn };
    }),
    assumptions: QUESTIONS.map((q) => ({ question: q.id, splits: q.splits, refund: { ...q.cells.refund, basis: q.cells.refund.basis.kind }, subscriptions: { ...q.cells.subs, basis: q.cells.subs.basis.kind } })),
    ...(w.asked && !w.settled ? { clarifying_question: { to: "customer", text: CLARIFY.question, status: "waiting" } } : {}),
    ...(w.settled ? { settled: { question: "which", answer: w.settled.answer, by: w.settled.by, at: w.settled.at } } : {}),
    expects: w.settled ? (w.rerun ? ["adopt", "undo"] : ["rerun", "undo"]) : w.asked ? ["wait_for_reply"] : ["settle", "ask_customer"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      <div ref={root} className="contents">
        {place === "Shared UI" && <AssumptionSurface w={w} a={a} headingRef={heading} />}

        {place === "Chat" && (
          <>
            <UserTurn>Why do the two agents disagree on {CASE.id}?</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">
                They differ on one assumption: which charge is disputed. The refund agent took the customer&apos;s words, &ldquo;{CUSTOMER_MESSAGE}&rdquo;, to mean the 14 July charge. The subscriptions agent couldn&apos;t see that message; it inferred the 2 August renewal, because the plan was cancelled on 20 July. Everything else they assumed matches.
              </p>
              <div data-pattern="assumption-surface" className="flex flex-col gap-3">
                <Settle w={w} a={a} headingRef={heading} />
                <Conclusions w={w} a={a} />
              </div>
            </AgentTurn>
          </>
        )}

        {place === "State signal" && (
          <pre data-pattern="assumption-surface" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
