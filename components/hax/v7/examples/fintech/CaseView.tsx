"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, SendHorizontal } from "lucide-react";
import { CircleCheck, Lock } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { RecordLine } from "@/components/hax/v7/activity/ActivityRecord";
import { CitedAnswer, SourcesList } from "@/components/hax/v7/attribution/SourceAttribution";
import { RunLines } from "@/components/hax/v7/certainty-boundary/CertaintyBoundary";
import { DecisionList, Question } from "@/components/hax/v7/deferred-detail/DeferredDetail";
import { FindingList } from "@/components/hax/v7/finding/StructuredFinding";
import { Ask, type Answer } from "@/components/hax/v7/handshake/PreActionHandshake";
import { InlineRationale } from "@/components/hax/v7/rationale/InlineRationale";
import { money, type CaseFile, type Dispute, type ModeId, type Status } from "@/components/hax/v7/examples/fintech/model";
import { AgentWork, Card, Pattern, StatusBadge, UserBubble } from "@/components/hax/v7/examples/fintech/shared";
import type { Part } from "@/components/hax/v7/attribution/model";

// A dispute's detail page: the payment and its timeline beside the agent's investigation. The
// investigation is the patterns in the order a lead meets them: the agent's live work, what remains
// of it, its cited answer, why, what it found, the decisions, and the action it asks to take. What
// the agent may do on its own follows the mode set on the dashboard or in Agent settings.

export function CaseView({ dispute: d, file, mode, onStatus, onRefund, go }: {
  dispute: Dispute; file?: CaseFile; mode: ModeId;
  onStatus: (id: string, s: Status, line: string) => void; onRefund: (amount: number) => void; go: (view: string) => void;
}) {
  const [done, setDone] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordOutput, setRecordOutput] = useState<string | null>(null);
  const [cite, setCite] = useState<number | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [finding, setFinding] = useState<string | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [sent, setSent] = useState(false);
  const [asked, setAsked] = useState<{ q: string; a: Part[] }[]>([]);
  const [text, setText] = useState("");
  const after = useRef<HTMLDivElement>(null);
  const refunded = useRef(false);

  const a = file?.action;
  const auto = !!a && a.small && mode === "small";
  const hasAlt = !!a?.alt;
  const typedIndex = hasAlt ? 2 : 1;
  const acted = done && !!a && (auto || (mode !== "read" || !a.small ? (answer !== null && answer.index !== typedIndex) : false));
  const usedAlt = hasAlt && answer?.index === 1;
  const declined = done && answer?.index === typedIndex;

  // keep the dashboard and the list in step with this case
  const status: Status = !file ? d.status : !done ? "Agent working" : acted && sent ? "Resolved" : "Waiting on you";
  const line = !file ? d.agent : !done ? d.agent : acted ? (sent ? `${a!.doneText(usedAlt)} Reply sent.` : `${a!.doneText(usedAlt)} Reply to review.`) : declined ? "You declined; following your note" : `Recommends: ${a!.summary}`;
  useEffect(() => { onStatus(d.id, status, line); }, [status, line]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (acted && a?.kind === "Refund" && !refunded.current) { refunded.current = true; onRefund(d.amount); } }, [acted]); // eslint-disable-line react-hooks/exhaustive-deps

  const decisions = file?.decisions.map((x) => (x.state === "yours" && choice ? { ...x, state: "decided" as const, by: "you" as const, value: choice, why: "Your answer.", unlock: undefined } : x)) ?? [];
  const askFollowUp = (q: string) => {
    const hit = file?.followUps.find((f) => f.q === q) ?? file?.followUps.find((f) => q.toLowerCase().split(/\W+/).filter((w) => w.length > 4).some((w) => f.q.toLowerCase().includes(w)));
    setAsked((x) => [...x, { q, a: hit ? hit.a : [{ text: "I can answer questions about this case's charges, customer and merchant. Try one of the suggestions below." }] }]);
    setText("");
  };

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={() => go("disputes")} className="flex w-fit items-center gap-1.5 text-sm leading-5 text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden className="size-4" />Disputes</button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm leading-5 text-muted-foreground">{d.id} · opened {d.opened}</p>
          <h1 className="text-2xl font-semibold leading-8">{d.reason} · {money(d.amount)}</h1>
          <p className="text-sm leading-5 text-muted-foreground">{d.customer} · {d.merchant}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <Card title="Agent investigation" className="order-1">
          {!file ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm leading-5">{d.agent}.</p>
              <p className="text-sm leading-5 text-muted-foreground">The agent updates this case when something changes. Nothing needs you now.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <UserBubble>{file.ask}</UserBubble>
              {!done ? <AgentWork script={file.script} onDone={() => setDone(true)} /> : (
                <>
                  <Pattern id="activity-record"><RecordLine record={file.record} open={recordOpen} onOpenChange={(o) => { setRecordOpen(o); if (!o) setRecordOutput(null); }} output={recordOutput} onOutputChange={setRecordOutput} /></Pattern>
                  <Pattern id="source-attribution">
                    <div className="flex flex-col gap-2">
                      <CitedAnswer parts={file.answer} sources={file.sources} open={cite} onOpenChange={(i) => { setCite(i); if (i !== null) setPreview(null); }} />
                      <SourcesList sources={file.sources} open={sourcesOpen} onOpenChange={(o) => { setSourcesOpen(o); if (!o) setPreview(null); }} preview={preview} onPreviewChange={(id) => { setPreview(id); if (id) setCite(null); }} />
                    </div>
                  </Pattern>
                  <Pattern id="inline-rationale"><InlineRationale reason={file.why} open={whyOpen} onOpenChange={setWhyOpen} /></Pattern>
                  <Pattern id="structured-finding">
                    <div className="flex flex-col gap-1">
                      <p className="text-xs font-medium leading-4 text-muted-foreground">What I found · {file.findingsLine}</p>
                      <FindingList label="What the agent found" findings={file.findings} openId={finding} onOpenChange={setFinding} />
                    </div>
                  </Pattern>
                  <Pattern id="deferred-detail">
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-medium leading-4 text-muted-foreground">Decisions</p>
                      <DecisionList decisions={decisions} />
                      {file.question && !choice && <Question text={file.question.text} options={file.question.options} onAnswer={setChoice} onLater={() => undefined} />}
                    </div>
                  </Pattern>

                  {a && mode === "read" && a.small && (
                    <p className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm leading-5 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" />The agent is read only, so it can&apos;t move money. Switch its mode in Agent settings, or refund from the payments console.</p>
                  )}
                  {a && !auto && !(mode === "read" && a.small) && (
                    <Pattern id="pre-action-handshake">
                      <Ask kind={a.kind} question={a.question}
                        options={[{ label: a.yes, detail: a.yesDetail }, ...(a.alt ? [{ label: a.alt }] : []), { label: "No, and tell the agent what to do instead", typed: true }]}
                        answer={answer}
                        onAnswer={(x) => { setAnswer(x); window.requestAnimationFrame(() => after.current?.focus()); }}
                        summary={(x) => x.index === typedIndex ? <>Declined · &ldquo;{x.text}&rdquo;</> : <>Approved by you · {x.index === 1 && hasAlt ? a.alt : a.summary}</>} />
                    </Pattern>
                  )}

                  <div ref={after} tabIndex={-1} className="flex flex-col gap-3 outline-none">
                    {acted && (
                      <Pattern id="certainty-boundary">
                        <div className="flex flex-col gap-3">
                          {auto && <p className="text-sm leading-5">Done on its own: {money(d.amount)} is under your $100 limit.</p>}
                          <RunLines lines={a!.after(auto, usedAlt)} reviewLabel="Review before it's sent" />
                        </div>
                      </Pattern>
                    )}
                    {acted && (
                      <div className="flex flex-col gap-2 rounded-lg border p-3">
                        <p className="text-xs font-medium leading-4 text-muted-foreground">Reply to {a!.replyTo} · draft</p>
                        <p className="text-sm leading-5">{a!.reply}</p>
                        <div className="flex justify-end">
                          {sent ? <p className="flex items-center gap-1.5 text-xs leading-4 text-success"><CircleCheck aria-hidden className="size-3.5" />Sent · case resolved</p>
                            : <Button type="button" size="sm" onClick={() => setSent(true)}>Send reply</Button>}
                        </div>
                      </div>
                    )}
                    {declined && <p className="text-sm leading-5">Understood. I won&apos;t do that. I&apos;ll follow your note: &ldquo;{answer?.text}&rdquo;.</p>}
                  </div>

                  {asked.map((x, i) => (
                    <div key={i} className="flex flex-col gap-3">
                      <UserBubble>{x.q}</UserBubble>
                      <CitedAnswer parts={x.a} sources={file.sources} open={null} onOpenChange={() => undefined} />
                    </div>
                  ))}
                </>
              )}

              {done && (
                <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) askFollowUp(text.trim()); }} className="flex flex-col gap-2 border-t pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {file.followUps.filter((f) => !asked.some((x) => x.q === f.q)).map((f) => (
                      <button key={f.q} type="button" onClick={() => askFollowUp(f.q)} className="rounded-full border px-3 py-1 text-xs leading-4 text-muted-foreground hover:bg-muted hover:text-foreground">{f.q}</button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border bg-background p-1.5 pl-3">
                    <label htmlFor={`ask-${d.id}`} className="sr-only">Ask the agent about this case</label>
                    <input id={`ask-${d.id}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about this case…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                    <Button type="submit" size="icon-sm" className="rounded-full" aria-label="Send" disabled={!text.trim()}><SendHorizontal aria-hidden /></Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </Card>

        <div className="order-2 flex flex-col gap-5">
          <Card title="Payment">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm leading-5">
              <dt className="text-muted-foreground">Amount</dt><dd className="tabular-nums">{money(d.amount)}</dd>
              <dt className="text-muted-foreground">Card</dt><dd>{d.card}</dd>
              <dt className="text-muted-foreground">Merchant</dt><dd>{d.merchant}</dd>
              <dt className="text-muted-foreground">Customer</dt><dd>{d.customer}{file && <span className="block text-xs text-muted-foreground">{file.since}</span>}</dd>
            </dl>
            {file && <p className="border-l-2 pl-3 text-sm leading-5 text-muted-foreground">{file.note}</p>}
          </Card>
          <Card title="Timeline">
            <ol className="flex flex-col">
              {(file?.timeline ?? [{ at: d.opened, text: `${d.customer} opened the dispute` }, { at: d.opened, text: "Assigned to the disputes agent" }]).map((t, i) => (
                <li key={i} className="flex flex-col border-l py-1.5 pl-3 text-sm leading-5">
                  <span className="text-xs leading-4 text-muted-foreground">{t.at}</span>{t.text}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
