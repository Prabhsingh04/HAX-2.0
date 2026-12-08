"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { Proposal, SessionCard, answers, readiness, type Phase } from "./WorkshopCard";
import { AGENDA, CHOICES, PEOPLE, SESSION, type Choice } from "./model";

// Workshop Card's live preview on v6 (shadcn/ui). The Retro agent scheduled the INC-2231 retro for
// Priya. The card ties each agenda item to the person it needs and says whether the session can
// run as replies come in. Sofia, whom item 2 needs, can't make Tuesday; the agent brings Priya two
// times when everyone needed is free, or the option to keep Tuesday without item 2, and tells
// everyone what changed. Chat: the agent and Priya. Shared UI: the card in #inc-2231, as everyone
// invited sees it. State signal: the same as data. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Waiting on a reply", "At risk", "Moved", "Kept, without item 2"] as const;
type World = { phase: Phase; choice: Choice | null };
const OF: Record<(typeof STATES)[number], World> = {
  "Waiting on a reply": { phase: "waiting", choice: null },
  "At risk": { phase: "risk", choice: null },
  Moved: { phase: "settled", choice: "wed" },
  "Kept, without item 2": { phase: "settled", choice: "without" },
};

export function WorkshopCardPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(OF["At risk"]);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });

  const choose = (c: Choice) => {
    focusAfter.current = "[data-done]";
    setW({ phase: "settled", choice: c });
    const o = CHOICES.find((x) => x.id === c)!;
    setAnnounce(o.when ? `Moved to ${o.when}. Everyone was told why.` : `Kept ${SESSION.when}, without item 2.`);
  };
  const undo = () => {
    focusAfter.current = '[data-choose="wed"]';
    setW(OF["At risk"]);
    setAnnounce(`Back to ${SESSION.when}. Everyone was told.`);
  };

  const state = (Object.keys(OF) as (typeof STATES)[number][]).find((s) => OF[s].phase === w.phase && (w.phase !== "settled" || OF[s].choice === (w.choice === "thu" ? "wed" : w.choice)))!;
  const a = answers(w.phase, w.choice);
  const c = CHOICES.find((x) => x.id === w.choice);

  const signal = {
    type: "workshop-card",
    session: SESSION.title,
    when: w.phase === "settled" && c?.when ? c.when : SESSION.when,
    ...(w.phase === "settled" && c?.when ? { moved_from: SESSION.when } : {}),
    readiness: readiness(w.phase, w.choice).label.toLowerCase(),
    agenda: AGENDA.map((it) => ({ item: it.text, needs: PEOPLE.find((p) => p.id === it.needs)!.name.replace(" (you)", ""), covered: w.phase === "settled" && w.choice === "without" && it.n === 2 ? "reviewed_separately" : a[it.needs] === "going" })),
    invited: PEOPLE.map((p) => ({ name: p.name.replace(" (you)", ""), needed: p.required, answer: a[p.id], ...(p.agent ? { agent: true } : {}) })),
    ...(w.phase === "risk" ? { proposal_to_organiser: CHOICES.map((o) => o.label) } : {}),
    ...(w.phase === "settled" ? { organiser_chose: c?.label, everyone_told: true } : {}),
    expects: w.phase === "risk" ? ["choose_a_time", "keep_without_item"] : w.phase === "waiting" ? ["replies"] : ["undo"],
  };

  const proposal = <Proposal phase={w.phase} choice={w.choice} onChoose={choose} onUndo={undo} />;

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as (typeof STATES)[number]]) }}
    >
      <div ref={root} className="contents">
        {place === "Chat" && (
          <>
            <UserTurn>Set up the retro for INC-2231 this week. We need Omar for the timeline and Sofia for the fix.</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">
                {w.phase === "waiting"
                  ? `Invites are out for ${SESSION.when}. Omar is going; Sofia hasn't replied yet, and item 2 needs her. I'll tell you if anything puts the retro at risk.`
                  : w.phase === "risk"
                    ? "The retro is at risk: Sofia can't make Tuesday. Here's what I'd do."
                    : w.choice === "without"
                      ? "Done. The retro stays on Tuesday, without item 2."
                      : `Done. The retro is now ${c?.when}.`}
              </p>
              {proposal}
              <SessionCard phase={w.phase} choice={w.choice} />
            </AgentTurn>
          </>
        )}

        {place === "Shared UI" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-4 text-muted-foreground">{SESSION.channel} · pinned by the {SESSION.agent.toLowerCase()}</p>
            {w.phase === "risk" && <p className="text-xs leading-4 text-muted-foreground">Only you see the options below: you organised the retro.</p>}
            {proposal}
            <SessionCard phase={w.phase} choice={w.choice} />
          </div>
        )}

        {place === "State signal" && (
          <pre data-pattern="workshop-card" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
