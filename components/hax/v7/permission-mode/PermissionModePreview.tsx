"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { Composer } from "@/components/hax/v7/permission-mode/PermissionMode";
import { MODES, MODE_ORDER, next, signal, STATES, type ModeId, type StateLabel } from "@/components/hax/v7/permission-mode/model";

// Permission Mode's live preview, on the Presence Boundary page. A short chat, then the prompt box at
// the bottom with the mode in it; the menu floats over the chat, above the mode button, as in Claude,
// and moves nothing. The side panel jumps to each mode or the open menu. Simulated.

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
          {/* a chat window: the conversation, then the prompt box at the bottom, with room above it for
              the menu to open over the conversation */}
          <div className="flex min-h-[460px] flex-col gap-4">
            <UserTurn>The payment tests fail since 2.18.5. Fix the timeout and check they pass.</UserTurn>
            <AgentTurn><p className="text-sm leading-6">The timeout dropped from 5s to 2s in 2.18.5. I&apos;ll put it back and run the payment tests.</p></AgentTurn>
            <div className="mt-auto pt-6">
              <Composer mode={mode} open={open} onOpenChange={setOpen} onPick={pick} onCycle={() => pick(next(mode))} />
            </div>
          </div>
        </>
      ) : (
        <pre aria-label="State signal for the checkout agent" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(mode, changedBy), null, 2)}</pre>
      )}
    </LiveStage>
  );
}
