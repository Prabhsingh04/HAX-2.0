"use client";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { Dependents, SourceCard, depStatus, type Phase } from "./LineageView";
import { DECISIONS, DEPS, SOURCE, path, type Decision } from "./model";

// Lineage View's live preview on v6 (shadcn/ui). Shared UI: the impact review for SALE-104. The
// Inventory agent's 09:40 count of 120 Trail Bottles is disputed by a 10:15 recount of 12; the view
// shows where each figure came from and the four pieces of work that used the count, directly or
// through other work. The launch email is held while it's disputed. Use the recount, and the
// Fulfillment and Finance agents redo their work; the promotion is Priya's call, and the email
// follows it. Chat: the Inventory agent's message to the sales team. State signal: the same as data.
// Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Disputed", "Re-checking", "Waiting on you", "Settled"] as const;
type World = { phase: Phase; decision: Decision | null };
const PHASE_OF: Record<(typeof STATES)[number], World> = {
  Disputed: { phase: "disputed", decision: null },
  "Re-checking": { phase: "checking", decision: null },
  "Waiting on you": { phase: "waiting", decision: null },
  Settled: { phase: "settled", decision: "offer" },
};

export function LineageViewPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>(PHASE_OF.Disputed);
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

  const use = () => {
    focusAfter.current = "[data-corrected]";
    setW({ phase: "checking", decision: null });
    setAnnounce(`Using the recount of ${SOURCE.corrected}. Re-checking each item.`);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setW({ phase: "waiting", decision: null });
      setAnnounce("The reservation and the forecast are updated. The promotion needs you; the email stays held.");
    }, 1600);
  };
  const undo = () => {
    stop();
    focusAfter.current = '[data-action="use"]';
    setW(PHASE_OF.Disputed);
    setAnnounce(`Back to the disputed count of ${SOURCE.reported}.`);
  };
  const decide = (d: Decision | null) => {
    focusAfter.current = d ? '[data-status="promo"]' : '[data-decide="offer"]';
    setW({ phase: d ? "settled" : "waiting", decision: d });
    const o = DECISIONS.find((x) => x.id === d);
    setAnnounce(o ? `${o.result} The email: ${o.email}` : "Decision cleared. The promotion needs you.");
  };

  const state = STATES.find((s) => PHASE_OF[s].phase === w.phase)!;
  const setState = (s: string) => { stop(); setW(PHASE_OF[s as (typeof STATES)[number]]); };

  const signal = {
    type: "lineage-view",
    output: { what: `${SOURCE.item} stock count`, by: SOURCE.agent, at: SOURCE.reportedAt, value: SOURCE.reported, from: SOURCE.from },
    status: w.phase === "disputed" ? "disputed" : "corrected",
    ...(w.phase === "disputed" ? { disputed_by: { by: SOURCE.recount.by, at: SOURCE.recount.at, value: SOURCE.corrected } } : { corrected_to: SOURCE.corrected, previous_kept_as: "version 1" }),
    used_by: DEPS.map((d) => {
      const s = depStatus(d, w.phase, w.decision);
      return { item: d.title, kind: d.kind.toLowerCase(), agent: d.agent, path: path(d), reliance: d.via ? "indirect" : "direct", status: s.badge.toLowerCase().replace(/ /g, "_"), redo_by: d.redo === "agent" ? d.agent : d.redo === "person" ? SOURCE.person : "held_until_settled" };
    }),
    expects: w.phase === "disputed" ? ["use_the_recount", "inspect_dependents"] : w.phase === "waiting" ? ["decide_the_promotion"] : w.phase === "checking" ? [] : ["change_decision"],
  };

  const body = (
    <>
      <SourceCard phase={w.phase} onUse={use} onUndo={undo} />
      <Dependents phase={w.phase} decision={w.decision} onDecide={decide} />
    </>
  );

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
          <Card className="gap-4">
            <CardHeader>
              <CardTitle>Where this count is used</CardTitle>
              <CardDescription>{SOURCE.ticket} · impact review for the weekend sale · Sales, Fulfillment, Finance and Marketing</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">{body}</CardContent>
          </Card>
        )}

        {place === "Chat" && (
          <AgentTurn>
            <p className="text-xs leading-4 text-muted-foreground">{SOURCE.agent} · #weekend-sale</p>
            <p className="text-sm leading-5">
              {w.phase === "disputed"
                ? `My ${SOURCE.reportedAt} count of ${SOURCE.reported} ${SOURCE.item}s is disputed: the ${SOURCE.recount.at} recount found ${SOURCE.corrected} saleable. Four things used my count. I've held the launch email until this is settled.`
                : w.phase === "checking"
                  ? `Using the recount. The agents are redoing what used my count.`
                  : w.phase === "waiting"
                    ? `The reservation and the forecast are redone with ${SOURCE.corrected}. The promotion is yours to decide, ${SOURCE.person.split(" ")[0]}; the email waits for it.`
                    : `Everything that used my count is settled with ${SOURCE.corrected}.`}
            </p>
            {body}
          </AgentTurn>
        )}

        {place === "State signal" && (
          <pre data-pattern="lineage-view" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
