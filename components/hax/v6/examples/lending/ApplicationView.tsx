"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, SendHorizontal } from "lucide-react";
import { CircleCheck, Lightbulb } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { RecordLine } from "../../activity/ActivityRecord";
import { CitedAnswer, SourcesList } from "../../attribution/SourceAttribution";
import type { Part } from "../../attribution/model";
import type { AuthorityArea } from "../../authority-gradient/AuthorityGradient";
import { RunLines } from "../../certainty-boundary/CertaintyBoundary";
import { DecisionRecord, type DecisionEntry, type DecisionPhase } from "./DecisionRecordParts";
import { DecisionList } from "../../deferred-detail/DeferredDetail";
import { FindingList } from "../../finding/StructuredFinding";
import { Ask, type Answer } from "../../handshake/PreActionHandshake";
import { InlineRationale } from "../../rationale/InlineRationale";
import { AssumptionCheck, SPLIT_START, type SplitWorld } from "./AssumptionCheck";
import { money, type AppFile, type Application, type Status } from "./model";
import { AgentWork, Card, Pattern, StatusBadge, UserBubble } from "./shared";

// An application's detail page: the agents' underwriting beside the application and its timeline.
// The underwriting is the patterns in the order a credit officer meets them: the agents' live work,
// what they did, their cited answer, why, what they found, the decisions so far, where two agents
// disagree (settled by the officer), the credit decision to commit, and what ran after it. What the
// agents may do on their own follows the levels set in Agent settings (Authority Gradient).

const LEVEL_LINE: Record<AuthorityArea["level"], string> = {
  suggest: "Suggest",
  ask: "Ask first",
  review: "Act + review",
  alone: "Act alone",
};

export function ApplicationView({ app, file, areas, onStatus, onSeal, go }: {
  app: Application; file?: AppFile; areas: AuthorityArea[];
  onStatus: (id: string, s: Status, line: string) => void; onSeal: (e: DecisionEntry) => void; go: (view: string) => void;
}) {
  const [done, setDone] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordOutput, setRecordOutput] = useState<string | null>(null);
  const [cite, setCite] = useState<number | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [finding, setFinding] = useState<string | null>(null);
  const [split, setSplit] = useState<SplitWorld>(SPLIT_START);
  const [phase, setPhase] = useState<DecisionPhase>("proposed");
  const [altsOpen, setAltsOpen] = useState(false);
  const [sealed, setSealed] = useState<DecisionEntry | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [autoActed, setAutoActed] = useState<"alone" | "review" | null>(null);
  const [sent, setSent] = useState(false);
  const [asked, setAsked] = useState<{ q: string; a: Part[] }[]>([]);
  const [text, setText] = useState("");
  const after = useRef<HTMLDivElement>(null);

  // the credit decision (L-2207): proposed once the split is settled and both agents re-ran
  const agreed = !!split.settled && split.rerun;
  const proposal = agreed && file?.proposals ? file.proposals[split.settled!.answer] : null;
  const declined = sealed?.outcome === "declined";
  const letterLevel = areas.find((a) => a.id === "letters")?.level ?? "ask";
  const letterSent = sent || (!!sealed && letterLevel === "alone");

  // the document request (L-2211): what it may do follows its area's level, read when the work ends
  const req = file?.docRequest;
  const docLevel = areas.find((a) => a.id === req?.areaId)?.level ?? "ask";
  useEffect(() => { if (done && req && !autoActed && (docLevel === "alone" || docLevel === "review") && !answer) setAutoActed(docLevel); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const typedIndex = 2;
  const reqApproved = !!answer && answer.index !== typedIndex;
  const reqDeclined = answer?.index === typedIndex;
  const reqDone = !!autoActed || reqApproved;

  // keep the dashboard and the list in step with this application
  let status: Status = app.status;
  let line = app.agent;
  if (file) {
    if (!done) { status = "Agents working"; }
    else if (file.split) {
      if (sealed) { status = declined ? "Declined" : proposal!.status; line = declined ? `Declined by you${letterSent ? "; notice sent" : "; notice to review"}` : `${proposal!.doneText}${letterSent ? " Letter sent." : " Letter to review."}`; }
      else { status = "Waiting on you"; line = agreed ? "Decision proposed; waiting for you to commit" : "Agents disagree on which cash flow counts"; }
    } else if (req) {
      if (reqDone) { status = "Waiting on applicant"; line = answer?.index === 1 ? "Branch banker collecting 8 months of statements" : "Asked for 8 months of statements"; }
      else if (reqDeclined) { status = "Waiting on you"; line = "You declined the request; following your note"; }
      else { status = "Waiting on you"; line = docLevel === "suggest" ? "Suggests asking for 8 months of statements" : "Wants to ask for 8 months of statements"; }
    }
  }
  useEffect(() => { onStatus(app.id, status, line); }, [status, line]); // eslint-disable-line react-hooks/exhaustive-deps

  const decisions = file?.decisions.map((d) => {
    if (d.id === "size" && proposal) return { ...d, state: "decided" as const, by: "you" as const, value: declined ? "None: declined" : split.settled!.answer === "tax" ? "$200,000" : "$250,000", why: declined ? "You declined the application." : "Your answer on which cash flow counts.", unlock: undefined };
    if (d.id === "rate" && sealed) return declined
      ? { ...d, state: "decided" as const, by: "you" as const, value: "Released", why: "You declined the application.", unlock: undefined }
      : { ...d, state: "decided" as const, by: "you" as const, value: "9.4% locked", why: "Locked when you committed the decision.", unlock: undefined };
    return d;
  }) ?? [];

  const commit = (note: string) => {
    const e: DecisionEntry = { ...proposal!.entry, outcome: note ? "context" : "agent", operatorReason: note || undefined, sealed: "Sealed today 10:15" };
    setSealed(e); setPhase("sealed"); onSeal(e);
    window.requestAnimationFrame(() => after.current?.focus());
  };
  const decline = (reason: string) => {
    const e: DecisionEntry = { ...proposal!.entry, outcome: "declined", operatorReason: reason, sealed: "Sealed today 10:15" };
    setSealed(e); setPhase("sealed"); onSeal(e);
    window.requestAnimationFrame(() => after.current?.focus());
  };
  const askFollowUp = (q: string) => {
    const hit = file?.followUps.find((f) => f.q === q) ?? file?.followUps.find((f) => q.toLowerCase().split(/\W+/).filter((w) => w.length > 4).some((w) => f.q.toLowerCase().includes(w)));
    setAsked((x) => [...x, { q, a: hit ? hit.a : [{ text: "I can answer questions about this application's cash flow, credit and documents. Try one of the suggestions below." }] }]);
    setText("");
  };

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={() => go("applications")} className="flex w-fit items-center gap-1.5 text-sm leading-5 text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden className="size-4" />Applications</button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm leading-5 text-muted-foreground">{app.id} · submitted {app.submitted}</p>
          <h1 className="text-2xl font-semibold leading-8">{app.business} · {money(app.amount)}</h1>
          <p className="text-sm leading-5 text-muted-foreground">{app.product} · {app.owner} · {app.industry}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <Card title="Underwriting" className="order-1">
          {!file ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm leading-5">{app.agent}.</p>
              <p className="text-sm leading-5 text-muted-foreground">The agents update this application when something changes. Nothing needs you now.</p>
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
                      <p className="text-xs font-medium leading-4 text-muted-foreground">What the agents found · {file.findingsLine}</p>
                      <FindingList label="What the agents found" findings={file.findings} openId={finding} onOpenChange={setFinding} />
                    </div>
                  </Pattern>
                  <Pattern id="deferred-detail">
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-medium leading-4 text-muted-foreground">Decisions</p>
                      <DecisionList decisions={decisions} />
                    </div>
                  </Pattern>

                  {/* L-2207: two agents disagree; the officer settles it, then commits the decision */}
                  {file.split && <Pattern id="assumption-surface"><AssumptionCheck split={file.split} w={split} setW={setSplit} locked={!!sealed} applicant={app.owner} /></Pattern>}
                  {proposal && (
                    <Pattern id="decision-record">
                      <DecisionRecord entry={sealed ?? proposal.entry} phase={phase} onPhaseChange={setPhase} onCommit={commit} onDecline={decline} expanded={altsOpen} onExpandedChange={setAltsOpen} />
                    </Pattern>
                  )}

                  {/* L-2211: a document request, as the intake agent's level allows */}
                  {req && docLevel === "suggest" && !reqDone && (
                    <div className="flex flex-col gap-2 rounded-lg border p-3">
                      <p className="flex items-start gap-2 text-sm leading-5"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />Suggestion only: document requests are set to Suggest, so the agent won&apos;t send this. Copy it into the lending portal, or change the level in Agent settings.</p>
                      <p className="border-l-2 pl-3 text-sm leading-5 text-muted-foreground">{req.email}</p>
                    </div>
                  )}
                  {req && docLevel !== "suggest" && !autoActed && (
                    <Pattern id="pre-action-handshake">
                      <Ask kind="Document request" question={req.question}
                        options={[{ label: req.yes, detail: req.yesDetail }, { label: req.alt }, { label: "No, and tell the agent what to do instead", typed: true }]}
                        answer={answer}
                        onAnswer={(x) => { setAnswer(x); window.requestAnimationFrame(() => after.current?.focus()); }}
                        summary={(x) => x.index === typedIndex ? <>Declined · &ldquo;{x.text}&rdquo;</> : <>Approved by you · {x.index === 1 ? req.alt : req.summary}</>} />
                    </Pattern>
                  )}

                  <div ref={after} tabIndex={-1} className="flex flex-col gap-3 outline-none">
                    {/* what ran after the decision or the request: rules, the agent's own steps, and what it wrote */}
                    {sealed && proposal && (
                      <Pattern id="certainty-boundary">
                        <div className="flex flex-col gap-3">
                          <p className="text-sm leading-5">{declined ? "Declined. Your reason is in the decision log." : proposal.doneText}</p>
                          <RunLines lines={declined ? file.declined!.after : proposal.after} reviewLabel="Review before it's sent" />
                        </div>
                      </Pattern>
                    )}
                    {sealed && proposal && (
                      <div className="flex flex-col gap-2 rounded-lg border p-3">
                        <p className="text-xs font-medium leading-4 text-muted-foreground">{declined ? "Adverse action notice" : "Letter"} to {app.owner} · {letterSent ? "sent" : "draft"}</p>
                        <p className="text-sm leading-5">{declined ? file.declined!.letter : proposal.letter}</p>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs leading-4 text-muted-foreground">Sending letters: {LEVEL_LINE[letterLevel]}</p>
                          {letterSent ? <p className="flex items-center gap-1.5 text-xs leading-4 text-success"><CircleCheck aria-hidden className="size-3.5" />{letterLevel === "alone" && !sent ? "Sent by the agent" : "Sent"}</p>
                            : <Button type="button" size="sm" onClick={() => setSent(true)}>Send letter</Button>}
                        </div>
                      </div>
                    )}

                    {req && reqDone && (
                      <Pattern id="certainty-boundary">
                        <div className="flex flex-col gap-3">
                          {autoActed && <p className="text-sm leading-5">Sent on its own: document requests are set to {LEVEL_LINE[autoActed]}.{autoActed === "review" ? " Review it below." : ""}</p>}
                          {answer?.index === 1
                            ? <RunLines lines={[req.after[0], { id: "banker", kind: "agent", text: "Asked the Eastside branch banker to collect the 8 missing months" }]} />
                            : <RunLines lines={req.after} reviewLabel="Review what was sent" />}
                        </div>
                      </Pattern>
                    )}
                    {req && reqDone && answer?.index !== 1 && (
                      <div className="flex flex-col gap-2 rounded-lg border p-3">
                        <p className="text-xs font-medium leading-4 text-muted-foreground">Request to {req.to} · sent</p>
                        <p className="text-sm leading-5">{req.email}</p>
                      </div>
                    )}
                    {reqDeclined && <p className="text-sm leading-5">Understood. I won&apos;t send it. I&apos;ll follow your note: &ldquo;{answer?.text}&rdquo;.</p>}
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
                    <label htmlFor={`ask-${app.id}`} className="sr-only">Ask the agents about this application</label>
                    <input id={`ask-${app.id}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about this application…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                    <Button type="submit" size="icon-sm" className="rounded-full" aria-label="Send" disabled={!text.trim()}><SendHorizontal aria-hidden /></Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </Card>

        <div className="order-2 flex flex-col gap-5">
          <Card title="Application">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm leading-5">
              {(file?.facts ?? [{ label: "Requested", value: `${money(app.amount)} · ${app.product}` }]).map((f) => (
                <div key={f.label} className="contents"><dt className="text-muted-foreground">{f.label}</dt><dd>{f.value}</dd></div>
              ))}
              <dt className="text-muted-foreground">Owner</dt><dd>{app.owner}{file && <span className="block text-xs text-muted-foreground">{file.since}</span>}</dd>
            </dl>
            {file && <p className="border-l-2 pl-3 text-sm leading-5 text-muted-foreground">{file.purpose}</p>}
          </Card>
          <Card title="Timeline">
            <ol className="flex flex-col">
              {(file?.timeline ?? [{ at: app.submitted, text: `${app.owner} applied` }, { at: app.submitted, text: "Assigned to the underwriting agents" }]).map((t, i) => (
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
