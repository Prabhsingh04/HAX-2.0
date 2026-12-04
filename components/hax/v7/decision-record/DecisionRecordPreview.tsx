"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Hand, Settings, ShieldCheck } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/hax/v7/vendor/components/ui/select";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { DecisionRequest, RecordLine, SealedRecord, VerdictBadge } from "@/components/hax/v7/decision-record/DecisionRecord";
import { APPROVED_AT, CORRECTION, DECIDER_LABEL, DESK, MAIN, OTHERS, RESULT_APPROVED, RESULT_DECLINED, type Correction, type Decider, type Decision, type Verdict } from "@/components/hax/v7/decision-record/model";

// Decision Record's live preview on v6 (shadcn/ui). Chat: the refund agent asks for a decision over
// its limit; approve (a note is optional) or decline (a reason is needed), and the reply carries one
// line that opens to the sealed record, where a correction can be added. Shared UI: the desk's
// decisions today, decided by a person, a standing rule or a reviewer agent, filtered by who
// decided, each opening to its record. State signal: the same as data. Simulated.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Waiting for you", "Approved", "Declined", "Corrected"] as const;
type World = { verdict: Verdict; note: string; corrections: Record<string, Correction[]> };
const START: World = { verdict: "waiting", note: "", corrections: {} };
const APPROVE_NOTE = "Duplicate confirmed in the processor log.";
const DECLINE_NOTE = "Acme's contract bills each of their two sites separately. Check with their finance team before refunding.";
const ICON: Record<Decider, typeof Hand> = { person: Hand, rule: Settings, reviewer: ShieldCheck };
const now = () => "Today 11:05";
const records = (n: number) => `${n} sealed ${n === 1 ? "record" : "records"}`;

export function DecisionRecordPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(MAIN.id);
  const [filter, setFilter] = useState<"all" | Decider>("all");
  const [exported, setExported] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const recordBtn = useRef<HTMLButtonElement>(null);
  const recordHead = useRef<HTMLHeadingElement>(null);
  const requestHead = useRef<HTMLDivElement>(null);
  const lastCorrection = useRef<HTMLLIElement>(null);
  const focusAfter = useRef<"record" | "correction" | "request" | null>(null);

  useEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    const el = f === "correction" ? lastCorrection.current : f === "request" ? requestHead.current : place === "Chat" ? recordBtn.current : recordHead.current;
    el?.focus();
  });

  const main: Decision = {
    ...MAIN,
    verdict: w.verdict,
    decidedAt: w.verdict === "waiting" ? undefined : APPROVED_AT,
    deciderReason: w.note || undefined,
    result: w.verdict === "approved" ? RESULT_APPROVED : w.verdict === "declined" ? RESULT_DECLINED : undefined,
    corrections: w.corrections[MAIN.id] ?? [],
  };
  const all = [main, ...OTHERS.map((d) => ({ ...d, corrections: w.corrections[d.id] ?? [] }))];
  const shown = all.filter((d) => filter === "all" || d.decider === filter);
  const current = all.find((d) => d.id === selected) ?? main;

  const approve = (note: string) => { focusAfter.current = "record"; setW((x) => ({ ...x, verdict: "approved", note })); setAnnounce(`Approved. ${RESULT_APPROVED}. Decision recorded and sealed.`); };
  const decline = (note: string) => { focusAfter.current = "record"; setW((x) => ({ ...x, verdict: "declined", note })); setAnnounce("Declined. Your reason is kept in the sealed record."); };
  const correct = (id: string) => (text: string) => {
    focusAfter.current = "correction";
    setW((x) => ({ ...x, corrections: { ...x.corrections, [id]: [...(x.corrections[id] ?? []), { by: DESK.you, at: now(), text }] } }));
    setAnnounce("Correction added under the sealed record.");
  };

  const state = (w.corrections[MAIN.id]?.length ? "Corrected" : w.verdict === "waiting" ? "Waiting for you" : w.verdict === "approved" ? "Approved" : "Declined");
  const setState = (s: string) => {
    setExported(null);
    setW(s === "Approved" ? { verdict: "approved", note: APPROVE_NOTE, corrections: {} }
      : s === "Declined" ? { verdict: "declined", note: DECLINE_NOTE, corrections: {} }
      : s === "Corrected" ? { verdict: "approved", note: APPROVE_NOTE, corrections: { [MAIN.id]: [CORRECTION] } }
      : START);
    setOpen(s === "Corrected");
    setSelected(MAIN.id);
  };

  const signal = {
    type: "decision-record",
    decision: {
      id: main.id, action: main.action, subject: main.subject, gate: main.gate,
      proposed: { by: main.proposedBy, at: main.proposedAt, reason: main.agentReason, considered: main.considered, rests_on: main.restsOn },
      decided: main.verdict === "waiting" ? null : { verdict: main.verdict, by: { kind: main.decider, name: main.decidedBy }, at: main.decidedAt, reason: main.deciderReason ?? null },
      result: main.result ?? null,
      sealed: main.verdict !== "waiting",
      corrections: main.corrections,
    },
    expects: main.verdict === "waiting" ? ["approve", "decline_with_reason"] : ["read", "add_correction", "export"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); setExported(null); } }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>Acme Corp says they were charged twice for INV-4471. Sort it out.</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">They were: two $2,400.00 charges, two minutes apart, for one order. Refunding one is over the $1,000 I can refund on my own, so it needs you.</p>
            {main.verdict === "waiting" ? (
              <DecisionRequest d={main} onApprove={approve} onDecline={decline} headingRef={requestHead} />
            ) : (
              <>
                <p className="text-sm leading-5">
                  {main.verdict === "approved"
                    ? "Refunded $2,400.00 to card •••• 4412. I've told Acme Corp it takes 5 to 10 business days to reach them."
                    : "I haven't refunded it. I've passed your reason on to Acme Corp's finance team and left the case open."}
                </p>
                <RecordLine d={main} open={open} onOpenChange={setOpen} buttonRef={recordBtn}>
                  <SealedRecord d={main} onCorrect={correct(main.id)} correctionRef={lastCorrection} />
                </RecordLine>
              </>
            )}
          </AgentTurn>
        </>
      )}

      {place === "Shared UI" && (
        <div className="flex flex-col gap-4">
          <Card className="gap-3">
            <CardHeader>
              <CardTitle>Decisions</CardTitle>
              <CardDescription>{DESK.name} · today · each record sealed once decided</CardDescription>
              <CardAction>
                <Button type="button" size="sm" variant="outline" data-action="export" onClick={() => { const n = shown.filter((d) => d.verdict !== "waiting").length; setExported(n); setAnnounce(`Exported ${records(n)}.`); }}><Download aria-hidden />Export</Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs leading-4 text-muted-foreground">{shown.length} of {all.length} decisions</span>
                <Select value={filter} onValueChange={(v) => {
                  const f = v as typeof filter;
                  const next = all.filter((d) => f === "all" || d.decider === f);
                  setFilter(f); setExported(null);
                  if (next.length && !next.some((d) => d.id === selected)) setSelected(next[0].id);
                }}>
                  <SelectTrigger size="sm" aria-label="Who decided" className="w-[11rem]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Anyone decided</SelectItem>
                    {(Object.keys(DECIDER_LABEL) as Decider[]).map((k) => <SelectItem key={k} value={k}>{DECIDER_LABEL[k]} decided</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {exported !== null && <p role="status" className="text-xs leading-4 text-muted-foreground">Exported {records(exported)}, with their corrections, as decisions-3-dec.json.</p>}
              <ul aria-label="Decisions" className="flex flex-col gap-1">
                {shown.map((d) => {
                  const I = ICON[d.decider];
                  return (
                    <li key={d.id}>
                      <Item asChild size="sm" variant={selected === d.id ? "muted" : "default"} className="w-full flex-nowrap items-start gap-3 text-left hover:bg-muted">
                        <button type="button" aria-pressed={selected === d.id} onClick={() => setSelected(d.id)}>
                          <ItemMedia className="mt-0.5"><I aria-hidden className="text-muted-foreground" /></ItemMedia>
                          <ItemContent className="gap-0.5">
                            <ItemTitle className="w-auto">{d.action}</ItemTitle>
                            <ItemDescription className="text-xs leading-4">{d.subject} · {d.verdict === "waiting" ? `asked ${d.proposedAt}` : `${d.decidedBy} at ${d.decidedAt}`}{d.corrections.length ? " · corrected" : ""}</ItemDescription>
                          </ItemContent>
                          <ItemActions><VerdictBadge d={d} /></ItemActions>
                        </button>
                      </Item>
                    </li>
                  );
                })}
              </ul>
              {shown.length === 0 && <p className="text-sm leading-5 text-muted-foreground">No decisions by {DECIDER_LABEL[filter as Decider].toLowerCase()} today.</p>}
            </CardContent>
          </Card>
          {!shown.length ? null : current.verdict === "waiting" ? (
            <DecisionRequest d={current} onApprove={approve} onDecline={decline} headingRef={requestHead} />
          ) : (
            <Card size="sm" className="px-3"><SealedRecord key={current.id} d={current} onCorrect={correct(current.id)} correctionRef={lastCorrection} headingRef={recordHead} /></Card>
          )}
        </div>
      )}

      {place === "State signal" && (
        <pre data-pattern="decision-record" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
