"use client";
import "../../../v1/tokens.css";
import "@/components/hax/v1/library/kit/kit.css";
import "@/components/hax/v1/library/kit/ds-shadcn.css";
import "@/components/ui/shadcn.css";
import { createContext, useContext, useEffect, useId, useReducer, useRef, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { CircleCheck, Lock, RotateCcw, ShieldCheck } from "@/components/hax/v6/ds/icons";
import { DSContext, DSFonts } from "@/components/hax/v1/library/kit/ds";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { RecordLine } from "../../activity/ActivityRecord";
import { CitedAnswer, SourcesList } from "../../attribution/SourceAttribution";
import { RunLines } from "../../certainty-boundary/CertaintyBoundary";
import { DecisionList, Question } from "../../deferred-detail/DeferredDetail";
import { FindingList } from "../../finding/StructuredFinding";
import { Ask, type Answer } from "../../handshake/PreActionHandshake";
import { InlineRationale } from "../../rationale/InlineRationale";
import { StreamOfThought } from "../../stream-of-thought/StreamOfThought";
import { initialWorld, reduce, type World } from "../../stream-of-thought/model";
import {
  AFTER, ANSWER, ASK, CAN, CASE, COMPANY, DECISIONS, FEE_QUESTION, FINDINGS, GROUP_ORDER, MODES, PATTERNS, QUEUE, RECORD, REFUND, REPLY_DRAFT, SCRIPT, SOURCES, WHY,
  type CaseStatus, type ModeId,
} from "./model";

// Northwind Pay's disputes desk (2 Dec, review feedback: "show a fintech app built using HAX
// components"). A support lead hands a "charged twice" case to an AI agent. Every part of the screen
// is a HAX pattern's own component, the same ones on the pattern pages: the queue (Activity Record),
// the agent's permissions (Presence Boundary), its live work (Stream of Thought), what remains
// (Activity Record), the cited answer (Source Attribution), why (Inline Rationale), what it found
// (Structured Finding), decisions now and later (Deferred Detail), the refund approval (Pre-Action
// Handshake) and what ran after it (Certainty Boundary). "Show patterns" labels each part and links to
// its pattern page. Invented data; nothing runs and no money moves.

const TICK_MS = 650;

// ── "Show patterns": a dashed outline and a label linking to the pattern's page ──────────────────
const ShowCtx = createContext(false);
function Pattern({ id, children, className }: { id: keyof typeof PATTERNS | string; children: ReactNode; className?: string }) {
  const show = useContext(ShowCtx);
  return (
    <div className={cn("relative", show && "mt-7 rounded-xl outline-dashed outline-2 outline-offset-4 outline-[#7c3aed]", className)}>
      {show && (
        <a href={`/v6/interaction-patterns/${id}`} target="_blank" rel="noreferrer"
          className="absolute -top-[30px] left-0 z-10 rounded-full bg-[#5b21b6] px-2 py-0.5 text-[11px] font-semibold leading-4 text-white shadow-sm hover:bg-[#4c1d95]">
          {PATTERNS[id]} ↗
        </a>
      )}
      {children}
    </div>
  );
}

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <h2 id={id} className="text-xs font-semibold uppercase leading-4 tracking-wide text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

const STATUS_TONE: Record<CaseStatus, string> = {
  "Needs your approval": "bg-warning-soft text-warning",
  "Agent working": "bg-accent text-accent-foreground",
  "Waiting on merchant": "bg-muted text-muted-foreground",
  Resolved: "bg-success-soft text-success",
};

export function FintechApp() {
  const [show, setShow] = useState(false);
  const [selected, setSelected] = useState("D-1042");
  const [mode, setMode] = useState<ModeId>("ask");
  const [run, setRun] = useState(0); // a replay restarts everything below
  const [world, dispatch] = useReducer(reduce, undefined, () => ({ ...initialWorld(), script: SCRIPT }) as World);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordOutput, setRecordOutput] = useState<string | null>(null);
  const [cite, setCite] = useState<number | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [finding, setFinding] = useState<string | null>(null);
  const [fee, setFee] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [sent, setSent] = useState(false);
  const [announce, setAnnounce] = useState("");
  const after = useRef<HTMLDivElement>(null);

  // the agent works while the case is open
  useEffect(() => {
    if (world.phase !== "running") return;
    const t = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(t);
  }, [world.phase, run]);
  const done = world.phase === "done";
  useEffect(() => { if (done) setAnnounce("The agent finished: it recommends refunding $86.40."); }, [done]);

  const replay = () => {
    dispatch({ type: "load", world: { ...initialWorld(), script: SCRIPT } });
    setRun((r) => r + 1); setRecordOpen(false); setRecordOutput(null); setCite(null); setSourcesOpen(false); setPreview(null);
    setWhyOpen(false); setFinding(null); setFee(null); setAnswer(null); setSent(false); setSelected("D-1042");
    setAnnounce("Replaying the case from the start.");
  };

  // what happens with the refund depends on the agent's permissions
  const auto = mode === "small";
  const refunded = done && (auto || (mode === "ask" && answer?.index === 0));
  const declined = done && mode === "ask" && answer?.index === 1;
  const status: CaseStatus = !done ? "Agent working" : refunded && sent ? "Resolved" : "Needs your approval";
  const queue = QUEUE.map((c) => (c.id === "D-1042" ? { ...c, status, line: !done ? "Investigating a duplicate charge" : refunded ? (sent ? "Refunded $86.40 · reply sent" : "Refunded $86.40 · reply to review") : "Recommends refunding $86.40" } : c));
  const decisions = DECISIONS.map((d) => (d.id === "fee" && fee ? { ...d, state: "decided" as const, by: "you" as const, value: fee, why: "Your answer.", unlock: undefined } : d));

  return (
    <ShowCtx.Provider value={show}>
      <div className="hax-v1 min-h-screen">
        <DSContext.Provider value="shadcn">
          <div className="hk">
            <div data-ds="shadcn" className="flex min-h-screen flex-col bg-muted/40 text-foreground [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[color:var(--foreground)]">
              <DSFonts ds="shadcn" />

              {/* the example's own bar, outside the app */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-foreground px-4 py-2 text-background sm:px-6">
                <a href="/v6/patterns" className="flex items-center gap-1.5 text-xs leading-4 opacity-90 hover:opacity-100"><ArrowLeft aria-hidden className="size-3.5" />HAX patterns</a>
                <p className="text-xs leading-4 opacity-90">Example app built with HAX components · invented data</p>
                <div className="flex items-center gap-3">
                  <Button type="button" size="sm" variant="ghost" onClick={replay} className="h-7 gap-1 px-2 text-xs text-background hover:bg-background/15 hover:text-background"><RotateCcw aria-hidden className="size-3.5" />Replay</Button>
                  <label className="flex items-center gap-2 text-xs leading-4">
                    <Switch checked={show} onCheckedChange={(v) => { setShow(v); setAnnounce(v ? "Pattern labels shown." : "Pattern labels hidden."); }} aria-label="Show patterns" className="data-[state=checked]:bg-[#8b5cf6] data-[state=unchecked]:bg-background/30" />
                    Show patterns
                  </label>
                </div>
              </div>

              {/* the app */}
              <header className="flex items-center justify-between gap-3 border-b bg-background px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <span aria-hidden className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">N</span>
                  <p className="text-sm font-semibold leading-5">{COMPANY} <span className="font-normal text-muted-foreground">· Disputes</span></p>
                </div>
                <p className="text-xs leading-4 text-muted-foreground">Signed in as a support lead</p>
              </header>

              <main className="grid flex-1 gap-4 p-4 sm:p-6 lg:grid-cols-[250px_minmax(0,1fr)_300px] lg:items-start">
                {/* the queue (after the case on phones) */}
                <Pattern id="activity-record" className="order-2 lg:order-none">
                  <nav aria-label="Dispute queue" className="flex flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-xs">
                    <h2 className="px-1 text-xs font-semibold uppercase leading-4 tracking-wide text-muted-foreground">Disputes</h2>
                    {GROUP_ORDER.map((g) => {
                      const rows = queue.filter((c) => c.status === g);
                      if (!rows.length) return null;
                      return (
                        <div key={g} className="flex flex-col gap-1">
                          <p className="px-1 text-xs leading-4 text-muted-foreground">{g} · {rows.length}</p>
                          {rows.map((c) => (
                            <button key={c.id} type="button" aria-pressed={selected === c.id} onClick={() => setSelected(c.id)}
                              className="flex flex-col gap-0.5 rounded-lg px-2 py-2 text-left hover:bg-muted aria-[pressed=true]:bg-muted">
                              <span className="flex items-baseline justify-between gap-2 text-sm leading-5"><span className="font-medium">{c.customer}</span><span className="tabular-nums">{c.amount}</span></span>
                              <span className="text-xs leading-4 text-muted-foreground">{c.id} · {c.reason}</span>
                              <span className="text-xs leading-4 text-muted-foreground">{c.line}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </nav>
                </Pattern>

                {/* the case */}
                {selected !== "D-1042" ? (
                  <section aria-label="Case" className="order-1 flex flex-col gap-3 rounded-xl border bg-card p-5 text-card-foreground shadow-xs lg:order-none">
                    {(() => { const c = queue.find((x) => x.id === selected)!; return (<>
                      <p className="text-xs leading-4 text-muted-foreground">{c.id} · {c.reason}</p>
                      <p className="text-lg font-semibold leading-6">{c.customer} · {c.amount}</p>
                      <p className="text-sm leading-5">{c.line}</p>
                      <p className="text-sm leading-5 text-muted-foreground">This example walks through case D-1042. <button type="button" className="font-medium text-primary underline underline-offset-2" onClick={() => setSelected("D-1042")}>Open D-1042</button></p>
                    </>); })()}
                  </section>
                ) : (
                  <section aria-label={`Case ${CASE.id}`} className="order-1 flex min-w-0 flex-col gap-4 lg:order-none">
                    <div className="flex flex-col gap-3 rounded-xl border bg-card p-5 text-card-foreground shadow-xs">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs leading-4 text-muted-foreground">{CASE.id} · opened {CASE.opened}</p>
                          <h1 className="text-lg font-semibold leading-6">{CASE.reason}</h1>
                          <p className="text-sm leading-5 text-muted-foreground">{CASE.customer} · {CASE.since}</p>
                        </div>
                        <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium leading-4", STATUS_TONE[status])}>{status}</span>
                      </div>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm leading-5 sm:grid-cols-4">
                        <div><dt className="text-xs text-muted-foreground">Amount</dt><dd className="tabular-nums">{CASE.amount}</dd></div>
                        <div><dt className="text-xs text-muted-foreground">Card</dt><dd>{CASE.card}</dd></div>
                        <div className="col-span-2"><dt className="text-xs text-muted-foreground">Merchant</dt><dd>{CASE.merchant}</dd></div>
                      </dl>
                      <p className="border-l-2 pl-3 text-sm leading-5 text-muted-foreground">{CASE.note}</p>
                    </div>

                    {/* the conversation with the agent */}
                    <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 text-card-foreground shadow-xs">
                      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>

                      {!done ? (
                        <Pattern id="stream-of-thought">
                          <StreamOfThought world={world} onStop={() => dispatch({ type: "stop" })} onResume={() => dispatch({ type: "resume" })}
                            onBackground={() => dispatch({ type: "background" })} onAnswerNow={() => dispatch({ type: "answerNow" })} />
                        </Pattern>
                      ) : (
                        <>
                          <Pattern id="activity-record">
                            <RecordLine record={RECORD} open={recordOpen} onOpenChange={(o) => { setRecordOpen(o); if (!o) setRecordOutput(null); }} output={recordOutput} onOutputChange={setRecordOutput} />
                          </Pattern>
                          <Pattern id="source-attribution">
                            <div className="flex flex-col gap-2">
                              <CitedAnswer parts={ANSWER} sources={SOURCES} open={cite} onOpenChange={(i) => { setCite(i); if (i !== null) setPreview(null); }} />
                              <SourcesList sources={SOURCES} open={sourcesOpen} onOpenChange={(o) => { setSourcesOpen(o); if (!o) setPreview(null); }} preview={preview} onPreviewChange={(id) => { setPreview(id); if (id) setCite(null); }} />
                            </div>
                          </Pattern>
                          <Pattern id="inline-rationale">
                            <InlineRationale reason={WHY} open={whyOpen} onOpenChange={setWhyOpen} />
                          </Pattern>
                          <Pattern id="structured-finding">
                            <div className="flex flex-col gap-1">
                              <p className="text-xs font-medium leading-4 text-muted-foreground">What I found · 1 High · 1 Medium</p>
                              <FindingList label="What the agent found" findings={FINDINGS} openId={finding} onOpenChange={setFinding} />
                            </div>
                          </Pattern>
                          <Pattern id="deferred-detail">
                            <div className="flex flex-col gap-2">
                              <p className="text-xs font-medium leading-4 text-muted-foreground">Decisions</p>
                              <DecisionList decisions={decisions} />
                              {!fee && (
                                <Question text={FEE_QUESTION.text} options={FEE_QUESTION.options}
                                  onAnswer={(c) => { setFee(c); setAnnounce(`Fee decision: ${c}.`); }}
                                  onLater={() => setAnnounce("The fee stays open until the case closes.")} />
                              )}
                            </div>
                          </Pattern>

                          {mode === "ask" && (
                            <Pattern id="pre-action-handshake">
                              <Ask kind="Refund" question={`Refund ${REFUND.amount} to ${REFUND.to}?`}
                                options={[{ label: `Yes, refund ${REFUND.amount}`, detail: `Reverses charge ${REFUND.charge}. The customer sees it in 3 to 5 business days.` }, { label: "No, and tell the agent what to do instead", typed: true }]}
                                answer={answer}
                                onAnswer={(a) => { setAnswer(a); setAnnounce(a.index === 0 ? "Refund approved." : "Refund declined."); window.requestAnimationFrame(() => after.current?.focus()); }}
                                summary={(a) => a.index === 0 ? <>Refund approved by you · {REFUND.amount} to {REFUND.to}</> : <>Declined · &ldquo;{a.text}&rdquo;</>}>
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm leading-5">
                                  <span>Charge {REFUND.charge} · {CASE.merchant}</span><span className="font-medium tabular-nums">{REFUND.amount}</span>
                                </div>
                              </Ask>
                            </Pattern>
                          )}
                          {mode === "read" && (
                            <p className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm leading-5 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" />The agent is read only, so it can&apos;t issue the refund. A support lead can refund {REFUND.amount} from the payments console.</p>
                          )}

                          <div ref={after} tabIndex={-1} className="flex flex-col gap-3 outline-none">
                            {refunded && (
                              <Pattern id="certainty-boundary">
                                <div className="flex flex-col gap-3">
                                  {auto && <p className="text-sm leading-5">Refunded on its own: {REFUND.amount} is under your $100 limit.</p>}
                                  <RunLines lines={AFTER(auto)} reviewLabel="Review before it's sent" />
                                </div>
                              </Pattern>
                            )}
                            {refunded && (
                              <div className="flex flex-col gap-2 rounded-lg border p-3">
                                <p className="text-xs font-medium leading-4 text-muted-foreground">Reply to {CASE.customer} · draft</p>
                                <p className="text-sm leading-5">{REPLY_DRAFT}</p>
                                <div className="flex justify-end">
                                  {sent ? <p className="flex items-center gap-1.5 text-xs leading-4 text-success"><CircleCheck aria-hidden className="size-3.5" />Sent · case resolved</p>
                                    : <Button type="button" size="sm" onClick={() => { setSent(true); setAnnounce("Reply sent. Case D-1042 is resolved."); }}>Send reply</Button>}
                                </div>
                              </div>
                            )}
                            {declined && <p className="text-sm leading-5">Understood. I won&apos;t refund it. I&apos;ll follow your note: &ldquo;{answer?.text}&rdquo;.</p>}
                          </div>
                        </>
                      )}
                    </div>
                  </section>
                )}

                {/* the agent's permissions */}
                <aside aria-label="The agent" className="order-3 flex flex-col gap-4 lg:order-none">
                  <Pattern id="presence-boundary">
                    <Panel title="Disputes agent">
                      <p className="flex items-center gap-2 text-sm leading-5">
                        <span aria-hidden className={cn("size-2 rounded-full", done ? "bg-success" : "bg-warning motion-safe:animate-pulse")} />
                        {done ? "Idle · finished D-1042" : "Working on D-1042"}
                      </p>
                      <fieldset className="flex flex-col gap-1">
                        <legend className="mb-1 text-xs font-medium leading-4 text-muted-foreground">What it may do</legend>
                        {MODES.map((m) => (
                          <label key={m.id} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-muted has-[:checked]:bg-muted">
                            <input type="radio" name="agent-mode" value={m.id} checked={mode === m.id} disabled={!!answer}
                              onChange={() => { setMode(m.id); setAnnounce(`Agent mode: ${m.label}.`); }} className="mt-1 accent-[color:var(--primary)]" />
                            <span className="flex min-w-0 flex-col">
                              <span className="text-sm leading-5">{m.label}</span>
                              <span className="text-xs leading-4 text-muted-foreground">{m.line}</span>
                            </span>
                          </label>
                        ))}
                      </fieldset>
                      <div className="flex flex-col gap-1.5 border-t pt-3 text-xs leading-4">
                        {CAN.read.map((x) => <p key={x} className="flex items-start gap-1.5"><ShieldCheck aria-hidden className="size-3.5 shrink-0 text-success" />{x}</p>)}
                        {CAN.never.map((x) => <p key={x} className="flex items-start gap-1.5 text-muted-foreground"><Lock aria-hidden className="size-3.5 shrink-0" />Never: {x.toLowerCase()}</p>)}
                      </div>
                    </Panel>
                  </Pattern>
                </aside>
              </main>
              <p aria-live="polite" role="status" className="sr-only">{announce}</p>
            </div>
          </div>
        </DSContext.Provider>
      </div>
    </ShowCtx.Provider>
  );
}
