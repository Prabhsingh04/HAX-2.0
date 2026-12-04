"use client";
import { useEffect, useReducer, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { PresenceBoundary } from "@/components/hax/v7/presence/PresenceBoundary";
import { current, done, initialWorld, LABEL, phase, reduce, signal, situation, STATES, type AgentId, type StateLabel, type World } from "@/components/hax/v7/presence/model";

// Presence Boundary's live preview (shadcn/ui), built from the pattern's v6 description: a person
// follows an agent's work between chat turns, sees whether it stays inside the scope they set, and
// steps in. One model (model.ts) drives all three places, so a stop in Chat is the same stop in
// Shared UI and in the State signal. The side panel jumps to each state; it follows the live run.
// The incident (INC-4821, checkout-api) is the one the other v6 previews use. The data is simulated.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const AGENTS: AgentId[] = ["checkout", "metrics", "release"];
const TICK_MS = 1000;

const ANSWER: Record<string, string> = {
  done: "Fixed. 2.18.5 cut the payment timeout from 5s to 2s, so slow card checks failed. I set it back to 5s and restarted checkout-api. Errors are down from 4.1% to 0.3%.",
  "the timeout change": "I left checkout-api as it was. The cause: 2.18.5 cut the payment timeout from 5s to 2s, so slow card checks fail. To fix it, set payment_timeout back to 5s and restart checkout-api.",
  "the restart": "I set payment_timeout back to 5s but didn't restart checkout-api, so the old 2s timeout is still live. Restart it when you're ready and errors should drop.",
};

// announce what the person needs to hear (a wait, a stop, a finish, a change of mode), not every step
function useAnnouncement(w: World) {
  const [msg, setMsg] = useState("");
  const was = useRef<string>("");
  useEffect(() => {
    const a = w.agents.checkout;
    const p = phase(a);
    const key = `${p}|${a.mode}|${a.changes.length}`;
    if (key === was.current) return;
    const first = !was.current;
    was.current = key;
    if (first) return;
    setMsg(
      p === "waiting" ? `${a.name} is waiting for you: ${current(a)?.ask ?? ""}`
      : p === "stopped" ? `${a.name} stopped. Nothing new will start.`
      : p === "idle" ? `${a.name} is done.`
      : a.changes[0] && w.sec - a.changes[0].at < 2 ? `${a.name}: ${a.changes[0].by} ${a.changes[0].text}. It now ${a.mode === "read" ? "only looks" : a.mode === "ask" ? "asks before each change" : "acts without asking"}.`
      : "",
    );
  }, [w]);
  return msg;
}

export function PresenceBoundaryPreview({ name }: { name: string }) {
  const [w, dispatch] = useReducer(reduce, undefined, initialWorld);
  const [place, setPlace] = useState<Place>("Chat");
  useEffect(() => {
    const t = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(t);
  }, []);
  const announce = useAnnouncement(w);
  const a = w.agents.checkout;

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: LABEL[phase(a)], onChange: (v) => dispatch({ type: "load", world: situation(v as StateLabel) }) }}
      width={place === "Shared UI" ? 640 : 560}
    >
      {place === "Chat" && (
        <>
          <UserTurn>Checkout errors jumped after the 2.18.5 release. Find out why and fix it.</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-6">I&apos;ll check what changed in 2.18.5, then the logs, the metrics and the checkout page.</p>
            <PresenceBoundary agent={a} sec={w.sec} dispatch={dispatch} />
            {done(a) && <p className="text-sm leading-6">{ANSWER[a.denied ?? "done"]}</p>}
          </AgentTurn>
        </>
      )}
      {place === "Shared UI" && (
        // the incident's workspace: one strip per agent, each with its own Stop and mode (L3), and
        // who stopped or changed it (L4)
        <section aria-label="Agents on INC-4821" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="text-sm font-semibold leading-5">INC-4821 · Checkout error rate elevated</h3>
            <p className="text-xs leading-4 text-muted-foreground">{AGENTS.length} agents</p>
          </div>
          {AGENTS.map((id) => <PresenceBoundary key={id} agent={w.agents[id]} sec={w.sec} dispatch={dispatch} named />)}
        </section>
      )}
      {place === "State signal" && (
        <pre aria-label={`State signal for ${a.name}`} className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(a, w.sec), null, 2)}</pre>
      )}
    </LiveStage>
  );
}
