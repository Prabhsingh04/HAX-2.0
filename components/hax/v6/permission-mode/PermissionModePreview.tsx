"use client";
import { useEffect, useReducer, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { Composer, FullAccessGuard, ModeControl, Run } from "./PermissionMode";
import { finished, initialWorld, MODES, reduce, signal, situation, STATES, waitingOn, type StateLabel, type World } from "./model";

// Permission Mode's live preview (shadcn/ui), shown on the Presence Boundary page: the user narrowed
// Presence Boundary to the permission mode alone (30 Nov); its live activity line moved to Stream
// of Thought and its permission ask to Pre-Action Handshake. One run plays under the current mode:
// switch modes from the prompt box at any point and the next step follows the new one. The side
// panel jumps to each mode, the open menu and the Full access guard. The data is simulated.

const PLACES = ["Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const TICK_MS = 1200;

function label(w: World, menuOpen: boolean): StateLabel {
  if (w.confirmFull) return "Turning on full access";
  if (menuOpen) return "Choosing a mode";
  return MODES[w.mode].label as StateLabel;
}

// announce a change of mode or a new wait, not every step
function useAnnouncement(w: World) {
  const [msg, setMsg] = useState("");
  const was = useRef("");
  useEffect(() => {
    const wait = waitingOn(w);
    const key = `${w.mode}|${wait?.step.id ?? ""}|${w.denied ?? ""}|${finished(w)}`;
    if (key === was.current) return;
    const first = !was.current;
    was.current = key;
    if (first) return;
    setMsg(
      wait?.policy === "asks" ? `Waiting for your OK: ${wait.step.ask}.`
      : wait?.policy === "plans" ? "Plan ready. Nothing has changed yet."
      : finished(w) ? "Done."
      : `Mode: ${MODES[w.mode].label}. ${MODES[w.mode].menu}`,
    );
  }, [w]);
  return msg;
}

export function PermissionModePreview({ name }: { name: string }) {
  const [w, dispatch] = useReducer(reduce, undefined, () => situation("Ask first"));
  const [place, setPlace] = useState<Place>("Chat");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const t = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(t);
  }, []);
  const announce = useAnnouncement(w);

  const setState = (s: StateLabel) => {
    dispatch({ type: "load", world: situation(s) });
    setMenuOpen(s === "Choosing a mode");
    setPlace("Chat");
  };

  const control = (
    <ModeControl
      mode={w.mode}
      onPick={(m) => dispatch({ type: "pick", mode: m })}
      fullAllowed={w.fullAllowed}
      onAllowFull={() => dispatch({ type: "askFull" })}
      open={menuOpen}
      onOpenChange={setMenuOpen}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: label(w, menuOpen), onChange: (v) => setState(v as StateLabel) }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn>The payment tests fail since 2.18.5. Fix the timeout and check they pass.</UserTurn>
          <AgentTurn>
            <Run
              mode={w.mode}
              done={w.done}
              running={w.running}
              denied={w.denied}
              waiting={waitingOn(w)}
              keepPlanning={w.keepPlanning}
              switches={w.switches}
              onAllow={(step) => dispatch({ type: "allow", step })}
              onDeny={(step) => dispatch({ type: "deny", step })}
              onApprovePlan={(mode) => dispatch({ type: "pick", mode, via: "plan" })}
              onKeepPlanning={() => dispatch({ type: "keepPlanning" })}
            />
            {finished(w) && <p className="text-sm leading-6">Done. payment_timeout is back to 5s, and all 48 payment tests pass.</p>}
          </AgentTurn>
          {/* the menu opens upward, so the run needs room above the prompt box */}
          <div className="mt-4 flex flex-col gap-3 pt-2">
            {w.confirmFull && <FullAccessGuard onConfirm={() => dispatch({ type: "confirmFull" })} onCancel={() => dispatch({ type: "cancelFull" })} />}
            <Composer control={control} />
          </div>
        </>
      ) : (
        <pre aria-label="State signal for the checkout agent" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(w), null, 2)}</pre>
      )}
    </LiveStage>
  );
}
