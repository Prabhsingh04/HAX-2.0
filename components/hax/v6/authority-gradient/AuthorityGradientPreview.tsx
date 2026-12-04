"use client";
import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/hax/v6/ds/icons";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { AuthoritySettings, BoundaryAsk, type AskPhase } from "./AuthorityGradient";
import { AREAS, ASK, DESK, LEVEL, RULE_AT, ruleName, type Area, type Level, type RuleCap } from "./model";

// Authority Gradient's live preview on v6 (shadcn/ui). Settings panel: the refunds desk's areas of
// work grouped by risk, each with its level and who set it; Finance policy's limits can't be
// loosened. Chat: the agents work through the billing queue, acting alone where they may, until the
// Billing agent reaches a refund set to Ask first; it asks, and offers a narrower rule from this
// week's approvals that Maya scopes before it's added. State signal: the same as data. Simulated.

const PLACES = ["Settings panel", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Levels set", "Asking first", "Approved once", "Rule added", "Not refunded"] as const;
type Phase = "working" | AskPhase;
type World = { phase: Phase; areas: Area[]; cap: RuleCap; fresh: string | null };
const RULE_ID = "rule-dup";
const START: World = { phase: "working", areas: AREAS, cap: "$200", fresh: null };
const REFUND = AREAS.find((a) => a.id === ASK.area)!;

const withRule = (areas: Area[], cap: RuleCap): Area[] => {
  const rest = areas.filter((a) => a.id !== RULE_ID);
  const i = rest.findIndex((a) => a.id === ASK.area);
  const rule: Area = { id: RULE_ID, name: ruleName(cap), agents: ASK.agent, risk: "high", level: "report", setBy: "rule", when: `today ${RULE_AT}` };
  return [...rest.slice(0, i + 1), rule, ...rest.slice(i + 1)];
};

// what the agents did on their own before the refund, and the level that let them
const DONE = [
  { text: "Replied to 4 customers about their invoices", who: "Support agent", level: "report" as Level },
  { text: "Added a $20 credit to Fabrikam for Tuesday's outage", who: "Billing agent", level: "report" as Level },
  { text: "Checked 6 payment failures against the bank's report", who: "Billing agent", level: "alone" as Level },
];

export function AuthorityGradientPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings panel");
  const [w, setW] = useState<World>({ ...START, phase: "asking" });
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });

  const state = w.phase === "working" ? "Levels set" : w.phase === "once" ? "Approved once" : w.phase === "added" ? "Rule added" : w.phase === "declined" ? "Not refunded" : "Asking first";
  const setState = (s: string) => setW(
    s === "Levels set" ? START
      : s === "Approved once" ? { ...START, phase: "once" }
      : s === "Rule added" ? { ...START, phase: "added", areas: withRule(AREAS, "$200"), fresh: RULE_ID }
      : s === "Not refunded" ? { ...START, phase: "declined" }
      : { ...START, phase: "asking" },
  );

  const setLevel = (id: string, level: Level) => {
    const a = w.areas.find((x) => x.id === id)!;
    if (a.level === level) return;
    setW((x) => ({ ...x, fresh: id, areas: x.areas.map((y) => (y.id === id ? { ...y, level, setBy: y.setBy === "rule" ? "rule" : "you", when: "just now" } : y)) }));
    setAnnounce(`${a.name}: ${LEVEL[level].label}. Applies from the agent's next action.`);
  };
  const removeRule = () => {
    if (place === "Settings panel") focusAfter.current = `[data-level="${ASK.area}"]`;
    setW((x) => ({ ...x, areas: x.areas.filter((a) => a.id !== RULE_ID), fresh: null, phase: x.phase === "added" ? "once" : x.phase }));
    setAnnounce(`Removed "${ruleName(w.cap)}". Refunds ask first again.`);
  };
  const onPhase = (p: AskPhase) => {
    setW((x) => ({ ...x, phase: p, ...(p === "added" ? { areas: withRule(x.areas, x.cap), fresh: RULE_ID } : {}) }));
    if (p === "once") setAnnounce(`Refunded ${ASK.amount} to ${ASK.customer}.`);
    if (p === "added") setAnnounce(`Refunded ${ASK.amount}, and added ${ruleName(w.cap)}: ${LEVEL.report.label}.`);
    if (p === "declined") setAnnounce("Not refunded.");
  };

  const waiting = w.phase === "asking" || w.phase === "rule";
  const notice = waiting ? (
    <Alert variant="warning" className="border-warning/40">
      <AlertTitle>The {ASK.agent.toLowerCase()} is waiting for you</AlertTitle>
      <AlertDescription className="text-foreground">Refund {ASK.amount} to {ASK.customer}. &ldquo;{REFUND.name}&rdquo; is set to {LEVEL.ask.label}.</AlertDescription>
      <AlertAction><Button type="button" size="sm" variant="outline" onClick={() => setPlace("Chat")}>Answer in chat</Button></AlertAction>
    </Alert>
  ) : null;

  const signal = {
    type: "authority-gradient",
    desk: DESK.name,
    precedence: "the narrower setting applies; a policy limit always applies",
    areas: w.areas.map((a) => ({ area: a.name, agents: a.agents, risk: a.risk, level: LEVEL[a.level].json, set_by: a.setBy === "policy" ? DESK.policy : a.setBy === "default" ? "default" : DESK.you, ...(a.setBy === "rule" ? { from: "agent_suggestion_at_approval" } : {}), ...(a.cap ? { loosest_allowed: LEVEL[a.cap.level].json } : {}) })),
    boundary: w.phase === "working" ? null : {
      agent: ASK.agent,
      action: `refund ${ASK.amount} to ${ASK.customer} (${ASK.invoice})`,
      area: REFUND.name,
      level: LEVEL.ask.json,
      status: waiting ? "waiting" : w.phase === "declined" ? "declined" : "approved",
      ...(w.phase === "rule" ? { proposed_rule: { area: ruleName(w.cap), level: LEVEL.report.json } } : {}),
      ...(w.phase === "added" ? { rule_added: { area: ruleName(w.cap), level: LEVEL.report.json } } : {}),
    },
    expects: waiting ? ["approve_once", "approve_and_add_rule", "decline", "change_a_level"] : ["change_a_level"],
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
      {place === "Settings panel" && (
        <AuthoritySettings
          areas={w.areas}
          onLevel={setLevel}
          fresh={w.fresh}
          onRemove={removeRule}
          notice={notice}
          footer={`When two settings cover the same action, the narrower one applies. ${DESK.policy} limits always apply and only an admin can change them.`}
        />
      )}

      {place === "Chat" && (
        <>
          <UserTurn>Work through today&apos;s billing queue.</UserTurn>
          <AgentTurn>
            <ul aria-label="Done without asking" className="flex flex-col gap-1.5">
              {DONE.map((d) => (
                <li key={d.text} className="flex gap-2 text-sm leading-5">
                  <Check aria-hidden className="mt-[3px] size-3.5 shrink-0 text-success" />
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{d.text}</span>
                    <Badge variant="outline" className="font-normal text-muted-foreground">{d.who} · {LEVEL[d.level].label}</Badge>
                  </span>
                </li>
              ))}
            </ul>
            {w.phase === "working"
              ? <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-3.5" />Working through the queue · 3 of 11</p>
              : <BoundaryAsk phase={w.phase} area={REFUND} cap={w.cap} onCap={(c) => setW((x) => ({ ...x, cap: c }))} onPhase={onPhase} onRemoveRule={removeRule} />}
            {(w.phase === "once" || w.phase === "added" || w.phase === "declined") && (
              <p className="text-sm leading-5">Queue done: 11 items, 1 needed you.{" "}
                <Button type="button" variant="link" size="xs" className="h-auto px-0 align-baseline" onClick={() => setPlace("Settings panel")}>See what the agents decide alone</Button>
              </p>
            )}
          </AgentTurn>
        </>
      )}

      {place === "State signal" && (
        <pre data-pattern="authority-gradient" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
      </div>
    </LiveStage>
  );
}
