"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { StreamOfThought, type StreamPhase } from "./StreamOfThought";

// Stream of Thought's live preview (shadcn/ui): the draft's one channel, chat. The steps are a
// checkout investigation; the states switch from the side panel, which follows clicks inside the
// pattern. Data is simulated and nothing runs.

const PLACES = ["Chat"] as const;
const STATES = ["Streaming", "Paused", "Redirecting", "Redirected"] as const;
type State = (typeof STATES)[number];

const TO_STATE: Record<Exclude<StreamPhase, "complete">, State> = { streaming: "Streaming", paused: "Paused", redirecting: "Redirecting", redirected: "Redirected" };
const TO_PHASE = Object.fromEntries(Object.entries(TO_STATE).map(([p, s]) => [s, p])) as Record<State, Exclude<StreamPhase, "complete">>;

const SAMPLE = "Skip the release check and start from the retry queue.";
const SO_FAR = ["Read the checkout error rate: 5xx rose from 0.4% to 4.1%.", "Compared the rise with release 2.18.5: it started 3 minutes after deploy."];

export function StreamOfThoughtPreview({ name }: { name: string }) {
  const [phase, setPhase] = useState<Exclude<StreamPhase, "complete">>("streaming");
  const [redirect, setRedirect] = useState("");
  const [announce, setAnnounce] = useState("");

  const set = (p: StreamPhase) => {
    if (p === "complete") return;
    setPhase(p);
    if (p === "streaming" || p === "paused") setRedirect("");
    if (p === "redirecting") setRedirect((r) => r);
    setAnnounce(p === "paused" ? "Paused." : p === "redirected" ? "Redirect sent." : "");
  };
  const setState = (s: State) => { const p = TO_PHASE[s]; setPhase(p); setRedirect(p === "redirected" ? SAMPLE : p === "redirecting" ? redirect : ""); };

  const steps = phase === "redirected" ? [...SO_FAR, "Redirected: starting from the retry queue, not the release."] : SO_FAR;
  const current = phase === "streaming" || phase === "paused" ? "Checking the retry queue in payments-svc" : undefined;
  const status: Record<typeof phase, string> = {
    streaming: "Working. You can interrupt or redirect at any point.",
    paused: "Paused at your request. Nothing further has run.",
    redirecting: "Paused while you redirect. Nothing runs until you send it.",
    redirected: "Redirect received. Continuing from the retry queue.",
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Chat", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: TO_STATE[phase], onChange: (v) => setState(v as State) }}
    >
      <UserTurn>Find out why checkout errors rose after the last release.</UserTurn>
      <AgentTurn>
        <StreamOfThought
          title="Here is what I'm doing"
          steps={steps}
          current={current}
          phase={phase}
          onPhaseChange={set}
          redirect={redirect}
          onRedirectChange={setRedirect}
          status={status[phase]}
        />
      </AgentTurn>
    </LiveStage>
  );
}
