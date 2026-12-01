"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { Composer, ModeMenu } from "./PermissionMode";
import { MODES, MODE_ORDER, next, signal, STATES, type ModeId, type StateLabel } from "./model";

// Permission Mode's live preview, on the Presence Boundary page. A short chat, then the prompt box
// with the mode in it; the menu opens above the box. The side panel jumps to each mode or the open
// menu. Simulated.

const PLACES = ["Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];

export function PermissionModePreview({ name }: { name: string }) {
  const [mode, setMode] = useState<ModeId>("ask");
  const [open, setOpen] = useState(true);
  const [changedBy, setChangedBy] = useState<string | null>(null);
  const [place, setPlace] = useState<Place>("Chat");
  const pick = (m: ModeId) => { setMode(m); setOpen(false); setChangedBy("You"); };
  const state: StateLabel = open ? "Choosing a mode" : (MODES[mode].label as StateLabel);
  const setState = (s: StateLabel) => {
    setPlace("Chat");
    if (s === "Choosing a mode") return setOpen(true);
    setOpen(false);
    setMode(MODE_ORDER.find((m) => MODES[m].label === s)!);
  };

  return (
    <LiveStage
      name={name}
      announce={`Mode: ${MODES[mode].label}`}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as StateLabel) }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn>The payment tests fail since 2.18.5. Fix the timeout and check they pass.</UserTurn>
          <AgentTurn><p className="text-sm leading-6">The timeout dropped from 5s to 2s in 2.18.5. I'll put it back and run the payment tests.</p></AgentTurn>
          <div className="mt-6 flex flex-col gap-2">
            {open && <ModeMenu mode={mode} onPick={pick} />}
            <Composer mode={mode} open={open} onToggle={() => setOpen((o) => !o)} onCycle={() => pick(next(mode))} />
          </div>
        </>
      ) : (
        <pre aria-label="State signal for the checkout agent" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(mode, changedBy), null, 2)}</pre>
      )}
    </LiveStage>
  );
}
