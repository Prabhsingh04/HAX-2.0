"use client";
import { useEffect, useReducer, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { StreamComposer, StreamOfThought } from "@/components/hax/v7/stream-of-thought/StreamOfThought";
import { initialWorld, label, reduce, REDIRECT_NOTE, signal, situation, STATES, type StateLabel, type World } from "@/components/hax/v7/stream-of-thought/model";

// Stream of Thought's live preview (shadcn/ui). One run plays in the chat: thoughts and actions in
// one stream, the live line at the bottom with Stop, and the run folding into one line when it
// ends. The side panel jumps to each state through the same rules as clicks; State signal shows
// what a peer agent receives. The checkout investigation is the other v6 previews' incident. The
// data is simulated and nothing runs.

const PLACES = ["Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const TICK_MS = 1000;

const ANSWER = "Found it: release 2.18.5 cut payment_timeout from 5s to 2s, so slow card checks failed. I set it back to 5s, and all 48 payment tests pass.";
const EARLY = "Short answer for now: release 2.18.5 cut payment_timeout from 5s to 2s, which matches the failing card checks. I haven't changed anything yet.";

// announce stops, redirects and the end, not every step
function useAnnouncement(w: World) {
  const [msg, setMsg] = useState("");
  const was = useRef("");
  useEffect(() => {
    const key = `${w.phase}|${w.notes.length}|${w.background.length}`;
    if (key === was.current) return;
    const first = !was.current;
    was.current = key;
    if (first) return;
    setMsg(
      w.phase === "stopped" ? "Stopped. The work so far is kept."
      : w.phase === "done" ? (w.early ? "Answered early." : "Done.")
      : w.phase === "running" && w.notes.length ? "Redirect received. Continuing from it."
      : w.background.length ? "Command moved to the background."
      : "",
    );
  }, [w]);
  return msg;
}

export function StreamOfThoughtPreview({ name }: { name: string }) {
  const [w, dispatch] = useReducer(reduce, undefined, initialWorld);
  const [place, setPlace] = useState<Place>("Chat");
  const [redirect, setRedirect] = useState("");
  useEffect(() => {
    const t = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(t);
  }, []);
  const announce = useAnnouncement(w);

  const setState = (s: StateLabel) => {
    dispatch({ type: "load", world: situation(s) });
    setRedirect(s === "Redirecting" ? REDIRECT_NOTE : "");
    setPlace("Chat");
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: label(w), onChange: (v) => setState(v as StateLabel) }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn>Find out why checkout errors rose after the last release, and fix it.</UserTurn>
          <AgentTurn>
            <StreamOfThought
              world={w}
              onStop={() => dispatch({ type: "stop" })}
              onResume={() => dispatch({ type: "resume" })}
              onBackground={() => dispatch({ type: "background" })}
              onAnswerNow={() => dispatch({ type: "answerNow" })}
            />
            {w.phase === "done" && <p className="text-sm leading-6">{w.early ? EARLY : ANSWER}</p>}
          </AgentTurn>
          <div className="mt-6">
            <StreamComposer working={w.phase === "running"} value={redirect} onChange={setRedirect} onStop={() => dispatch({ type: "stop" })}
              onSend={(text) => { if (w.phase !== "done") { dispatch({ type: "redirect" }); dispatch({ type: "sendRedirect", text }); } setRedirect(""); }} />
          </div>
        </>
      ) : (
        <pre aria-label="State signal for the checkout agent" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(w), null, 2)}</pre>
      )}
    </LiveStage>
  );
}
