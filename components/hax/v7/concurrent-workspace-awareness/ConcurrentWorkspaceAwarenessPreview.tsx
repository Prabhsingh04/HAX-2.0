"use client";
import { useEffect, useRef, useState } from "react";
import { Pause } from "@/components/hax/v7/ds/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { ChangeCard, Runbook, type Phase } from "@/components/hax/v7/concurrent-workspace-awareness/ConcurrentWorkspaceAwareness";
import { CHANGES, DOC, type Reading } from "@/components/hax/v7/concurrent-workspace-awareness/model";

// Concurrent Workspace Awareness's live preview on v6 (shadcn/ui). Shared UI: the deploy agent is
// writing a rollback runbook while Maya and Dev edit it. Before it writes again it lists the four
// changes since it last read, with who made each and how it reads it (Maya's step 4: her call; the
// formatter and Dev's Contacts edit: unrelated) and asks about the step Maya removed. Change how a
// change is read (make step 4 feedback, and step 7 follows), answer, and resume. Chat: the agent's
// message about the same changes. State signal: the same as data. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Drafting", "Changes noticed", "Corrected", "Done"] as const;
type World = { phase: Phase; readings: Record<string, Reading>; answer: string | null };
const READINGS = (): Record<string, Reading> => Object.fromEntries(CHANGES.map((c) => [c.id, c.reading]));
const START: World = { phase: "drafting", readings: READINGS(), answer: null };

export function ConcurrentWorkspaceAwarenessPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>({ ...START, phase: "paused" });
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });
  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };

  const feedback = w.readings.c1 === "feedback";
  const asked = CHANGES.find((c) => c.ask)!;
  const setReading = (id: string, r: Reading) => {
    setW((x) => ({ ...x, readings: { ...x.readings, [id]: r } }));
    const c = CHANGES.find((x) => x.id === id)!;
    setAnnounce(`${c.who}'s change to ${c.where}: ${r === "override" ? "kept here only" : r === "feedback" ? "applied elsewhere too" : "left alone"}.`);
  };
  const answer = (id: string | null) => {
    focusAfter.current = id ? '[data-action="resume"]' : '[data-answer]';
    setW((x) => ({ ...x, answer: id }));
    setAnnounce(id ? asked.ask!.options.find((o) => o.id === id)!.result : "Answer undone.");
  };
  const resume = () => {
    setW((x) => ({ ...x, phase: "writing" }));
    setAnnounce("Writing again from the runbook as it is now.");
    timer.current = window.setTimeout(() => { timer.current = null; setW((x) => ({ ...x, phase: "done" })); setAnnounce(`Done. Step 7 waits ${feedback ? "5" : "10"} minutes; your edits are kept.`); }, 1600);
  };

  const state = w.phase === "drafting" ? "Drafting" : w.phase === "done" || w.phase === "writing" ? "Done" : w.answer && feedback ? "Corrected" : "Changes noticed";
  const setState = (s: string) => {
    stop();
    setW(s === "Drafting" ? START
      : s === "Corrected" ? { phase: "paused", readings: { ...READINGS(), c1: "feedback" }, answer: "move" }
      : s === "Done" ? { phase: "done", readings: { ...READINGS(), c1: "feedback" }, answer: "drop" }
      : { ...START, phase: "paused" });
  };

  const changes = w.phase !== "drafting" && (
    <ol aria-label={`Changes since ${DOC.lastRead}`} className="flex flex-col gap-2">
      {CHANGES.map((c) => <ChangeCard key={c.id} c={c} reading={w.readings[c.id]} onReading={(r) => setReading(c.id, r)} answer={c.ask ? w.answer : null} onAnswer={answer} locked={w.phase === "writing" || w.phase === "done"} />)}
    </ol>
  );
  const banner = w.phase === "paused" && (
    <Alert variant="warning" role="status" className="border-warning/40">
      <Pause aria-hidden />
      <AlertTitle>I stopped before writing step 7</AlertTitle>
      <AlertDescription className="text-foreground">The runbook changed {CHANGES.length} times since I read it at {DOC.lastRead}. Here&apos;s how I&apos;m reading each change. Change any you read differently.</AlertDescription>
    </Alert>
  );
  const resumeBar = w.phase === "paused" && (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <p className="text-xs leading-4 text-muted-foreground">{w.answer ? "Ready to write the last steps from the runbook as it is now." : "One question first: step 6."}</p>
      <Button type="button" size="sm" data-action="resume" disabled={!w.answer} onClick={resume}>Resume writing</Button>
    </div>
  );

  const signal = {
    type: "concurrent-workspace-awareness",
    document: DOC.title,
    agent: DOC.agent,
    status: w.phase,
    last_read: DOC.lastRead,
    changes_since: w.phase === "drafting" ? [] : CHANGES.map((c) => ({ id: c.id, by: c.who, kind: c.kind, where: c.where, reading: c.ask ? (w.answer ? "answered" : "asking") : w.readings[c.id], ...(c.ask && w.answer ? { answer: w.answer } : {}), ...(c.ask ? {} : { agent_read_it_as: c.reading }) })),
    expects: w.phase === "paused" ? (w.answer ? ["resume", "change_a_reading"] : ["answer_question", "change_a_reading"]) : ["keep_editing"],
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
        {place === "Shared UI" && (
          <div className="flex flex-col gap-4">
            <Card className="gap-4 has-[>[data-slot=card-footer]]:pb-0">
              <CardHeader>
                <CardTitle>{DOC.title}</CardTitle>
                <CardDescription>Shared runbook · Maya, Dev and the {DOC.agent.toLowerCase()} are editing · {w.phase === "drafting" ? `read ${DOC.lastRead}` : `changed since ${DOC.lastRead}`}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {banner}
                <Runbook phase={w.phase} feedback={feedback} answer={w.answer} />
              </CardContent>
              {resumeBar && <CardFooter>{resumeBar}</CardFooter>}
            </Card>
            {changes && (
              <section aria-label="What changed while the agent was writing" className="flex flex-col gap-2">
                <h3 className="text-xs font-medium leading-4 text-muted-foreground">What changed since {DOC.lastRead} · how the {DOC.agent.toLowerCase()} reads it</h3>
                {changes}
              </section>
            )}
          </div>
        )}

        {place === "Chat" && (
          <>
            <UserTurn>Finish the rollback steps in the runbook. I&apos;m tidying it up at the same time.</UserTurn>
            <AgentTurn>
              {w.phase === "drafting" ? (
                <p className="text-sm leading-5">Writing step 7 now.</p>
              ) : w.phase === "paused" ? (
                <>
                  <p className="text-sm leading-5">Before I write step 7: the runbook changed {CHANGES.length} times since I read it at {DOC.lastRead}. Here&apos;s how I&apos;m reading each one. Tell me if I&apos;ve read one wrong.</p>
                  {changes}
                  {resumeBar}
                </>
              ) : (
                <p className="text-sm leading-5">{w.phase === "writing" ? "Writing the last steps from the runbook as it is now…" : `Done. I kept your step 4${feedback ? ", made step 7 wait 5 minutes too," : ""} ${w.answer === "move" ? "left the notification to you in Contacts" : "dropped the notification step"}, and left Dev's Contacts edit and the formatting alone.`}</p>
              )}
            </AgentTurn>
          </>
        )}

        {place === "State signal" && (
          <pre data-pattern="concurrent-workspace-awareness" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
