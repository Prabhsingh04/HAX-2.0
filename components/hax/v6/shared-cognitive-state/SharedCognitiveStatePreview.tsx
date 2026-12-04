"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { AgentVersions, ConflictCard, SharedBoard, entriesFor, version, type Phase } from "./SharedCognitiveState";
import { AGENTS, CHOICES, CONFLICT, EFFORT, LEADS, YOU, type Choice } from "./model";

// Shared Cognitive State's live preview on v6 (shadcn/ui). Shared UI: the checkout migration's
// shared state (version 7) for Payments, Platform and Support, each item with its owner, the teams
// that agreed and the agents that use it, and which version each agent works from. The Release
// agent raises a conflict: Payments' Friday release falls inside Platform's change freeze. Ana
// (Payments) proposes a change; it lands as version 8 when Dev agrees for Platform, and the agents
// catch up one by one. Chat: the Release agent's message in the team channel. State signal: the
// same as data. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Conflict raised", "Waiting for Platform", "Catching up", "In sync"] as const;
type World = { phase: Phase; choice: Choice | null };
const OF: Record<(typeof STATES)[number], World> = {
  "Conflict raised": { phase: "conflict", choice: null },
  "Waiting for Platform": { phase: "waiting", choice: "wednesday" },
  "Catching up": { phase: "catching", choice: "wednesday" },
  "In sync": { phase: "synced", choice: "wednesday" },
};

export function SharedCognitiveStatePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>(OF["Conflict raised"]);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const focusAfter = useRef<string | null>(null);
  const stop = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => stop, []);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });

  const choose = (c: Choice) => {
    stop();
    focusAfter.current = "[data-proposal]";
    setW({ phase: "waiting", choice: c });
    setAnnounce(`Proposed: ${CHOICES.find((x) => x.id === c)!.label}. Waiting for ${LEADS.Platform}, Platform.`);
    timers.current.push(window.setTimeout(() => {
      setW({ phase: "catching", choice: c });
      setAnnounce(`${LEADS.Platform} agreed for Platform. Version ${EFFORT.version + 1}. The agents are catching up.`);
    }, 1600));
    timers.current.push(window.setTimeout(() => {
      setW({ phase: "synced", choice: c });
      setAnnounce(`All agents work from version ${EFFORT.version + 1}.`);
    }, 3400));
  };
  const withdraw = () => {
    stop();
    focusAfter.current = '[data-choose="wednesday"]';
    setW(OF["Conflict raised"]);
    setAnnounce("Proposal withdrawn. Both decisions stay as they are.");
  };

  const state = STATES.find((s) => OF[s].phase === w.phase)!;
  const setState = (s: string) => { stop(); setW(OF[s as (typeof STATES)[number]]); };
  const c = CHOICES.find((x) => x.id === w.choice);

  const signal = {
    type: "shared-cognitive-state",
    effort: EFFORT.name,
    version: version(w.phase),
    entries: entriesFor(w.phase, w.choice).map((e) => ({ id: e.id, kind: e.kind, text: e.text, owner: e.owner, agreed_by: e.agreed, used_by: e.usedBy, since_version: e.since })),
    conflict: w.phase === "synced" ? null : {
      raised_by: CONFLICT.by,
      between: CONFLICT.between,
      status: w.phase === "conflict" ? "open" : w.phase === "waiting" ? "proposed" : "agreed",
      ...(c ? { proposal: { by: `${YOU.name} (${YOU.team})`, change: c.changes, to: c.text, agreed_by: w.phase === "waiting" ? [YOU.team] : c.needs } } : {}),
    },
    agents: AGENTS.map((a) => ({ agent: a.name, team: a.team, working_from: w.phase === "synced" || (w.phase === "catching" && (a.name === "Release agent" || a.name === "Migration agent")) ? EFFORT.version + 1 : EFFORT.version })),
    expects: w.phase === "conflict" ? ["propose_a_change"] : w.phase === "waiting" ? ["other_team_agrees", "withdraw"] : [],
  };

  const conflict = <ConflictCard phase={w.phase} choice={w.choice} onChoose={choose} onWithdraw={withdraw} />;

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
            <SharedBoard phase={w.phase} choice={w.choice} conflict={conflict} />
            <AgentVersions phase={w.phase} choice={w.choice} />
          </div>
        )}

        {place === "Chat" && (
          <AgentTurn>
            <p className="text-xs leading-4 text-muted-foreground">{CONFLICT.by} · {EFFORT.channel}</p>
            <p className="text-sm leading-5">
              {w.phase === "conflict"
                ? `Before I schedule the release: two decisions in the shared state conflict. I've paused on the date until Payments and Platform agree.`
                : w.phase === "waiting"
                  ? `${YOU.name.split(" ")[0]} proposed a change for Payments. It lands when ${LEADS.Platform} agrees for Platform.`
                  : w.phase === "catching"
                    ? `Agreed, and now version ${EFFORT.version + 1} of the shared state. I've picked it up; the Support and Docs agents pick it up at their next step.`
                    : `Every agent works from version ${EFFORT.version + 1}. The release is ${w.choice === "exception" ? "Friday, under Platform's exception" : "Wednesday 26 Nov at 10:00"}.`}
            </p>
            {conflict}
            {w.phase !== "conflict" && w.phase !== "waiting" && <AgentVersions phase={w.phase} choice={w.choice} />}
          </AgentTurn>
        )}

        {place === "State signal" && (
          <pre data-pattern="shared-cognitive-state" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
