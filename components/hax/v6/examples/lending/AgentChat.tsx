"use client";
import { useEffect, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { Lightbulb, ShieldCheck } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { RecordLine } from "../../activity/ActivityRecord";
import { CitedAnswer, SourcesList } from "../../attribution/SourceAttribution";
import type { AuthorityArea } from "../../authority-gradient/AuthorityGradient";
import { RunLines } from "../../certainty-boundary/CertaintyBoundary";
import { DecisionList, Question } from "../../deferred-detail/DeferredDetail";
import { FindingList } from "../../finding/StructuredFinding";
import { Ask, type Answer } from "../../handshake/PreActionHandshake";
import { InlineRationale } from "../../rationale/InlineRationale";
import { CHAT, CLARIFY, type ChatAnswer } from "./model";
import { AgentWork, Pattern, UserBubble } from "./shared";

// The Agent page: ask the underwriting agents about anything across the applications and the policy.
// Each answer is the same patterns as an application: live work, what they did, a cited answer,
// findings, decisions, and any action they propose, which follows the levels in Agent settings.
// What they may do sits under the message box (Presence Boundary). A question they can't place gets
// one clarifying question back (Follow Up).

type Msg = { id: number; q: string; answer?: ChatAnswer };

const match = (q: string): ChatAnswer | undefined => {
  const s = q.toLowerCase();
  if (/waiting|today|on me|my queue|need me/.test(s)) return CHAT[0];
  if (/limit|policy|close|appraisal|tidewater|loan-to-value|ltv/.test(s)) return CHAT[1];
  if (/2207|disagree|juniper|bistro|cash flow/.test(s)) return CHAT[2];
  return undefined;
};

function Turn({ msg, areas, go, onAsk }: { msg: Msg; areas: AuthorityArea[]; go: (v: string) => void; onAsk: (q: string) => void }) {
  const c = msg.answer;
  const [done, setDone] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordOutput, setRecordOutput] = useState<string | null>(null);
  const [cite, setCite] = useState<number | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [finding, setFinding] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  // ordering an appraisal follows its area's level, read when the answer arrives
  const [level, setLevel] = useState<AuthorityArea["level"] | null>(null);
  useEffect(() => { if (done) setLevel(areas.find((a) => a.id === "appraisal")?.level ?? "ask"); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) {
    return (
      <div className="flex flex-col gap-3">
        <UserBubble>{msg.q}</UserBubble>
        <Pattern id="follow-up">
          <Question text={CLARIFY.text} options={CLARIFY.options.map((o, i) => ({ label: o, note: i === 0 ? "Your queue" : i === 1 ? "The policy" : "An application", recommended: false }))} onAnswer={onAsk} onLater={() => undefined} />
        </Pattern>
      </div>
    );
  }

  const auto = level === "alone" || level === "review";
  const acted = !!c.action && (auto || answer?.index === 0);

  return (
    <div className="flex flex-col gap-4">
      <UserBubble>{msg.q}</UserBubble>
      {!done ? <AgentWork script={c.script} onDone={() => setDone(true)} /> : (
        <>
          <Pattern id="activity-record"><RecordLine record={c.record} open={recordOpen} onOpenChange={(o) => { setRecordOpen(o); if (!o) setRecordOutput(null); }} output={recordOutput} onOutputChange={setRecordOutput} /></Pattern>
          <Pattern id="source-attribution">
            <div className="flex flex-col gap-2">
              <CitedAnswer parts={c.answer} sources={c.sources} open={cite} onOpenChange={(i) => { setCite(i); if (i !== null) setPreview(null); }} />
              <SourcesList sources={c.sources} open={sourcesOpen} onOpenChange={(o) => { setSourcesOpen(o); if (!o) setPreview(null); }} preview={preview} onPreviewChange={(id) => { setPreview(id); if (id) setCite(null); }} />
            </div>
          </Pattern>
          {c.why && <Pattern id="inline-rationale"><InlineRationale reason={c.why} open={whyOpen} onOpenChange={setWhyOpen} /></Pattern>}
          {c.findings && (
            <Pattern id="structured-finding">
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium leading-4 text-muted-foreground">What the agents found · {c.findingsLine}</p>
                <FindingList label="What the agents found" findings={c.findings} openId={finding} onOpenChange={setFinding} />
              </div>
            </Pattern>
          )}
          {c.decisions && <Pattern id="deferred-detail"><DecisionList decisions={c.decisions} /></Pattern>}
          {c.links && (
            <div className="flex flex-wrap gap-2">
              {c.links.map((id) => <Button key={id} type="button" size="sm" variant="outline" onClick={() => go(id)}>Open {id}</Button>)}
            </div>
          )}
          {c.action && level === "suggest" && (
            <p className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm leading-5 text-muted-foreground"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" />Suggestion only: ordering appraisals is set to Suggest, so the agent won&apos;t order it. Change the level in Agent settings, or order it yourself.</p>
          )}
          {c.action && level === "ask" && (
            <Pattern id="pre-action-handshake">
              <Ask kind={c.action.kind} question={c.action.question}
                options={[{ label: c.action.yes, detail: c.action.yesDetail }, { label: "No, and tell the agent what to do instead", typed: true }]}
                answer={answer} onAnswer={setAnswer}
                summary={(x) => x.index === 0 ? <>Approved by you · {c.action!.summary}</> : <>Declined · &ldquo;{x.text}&rdquo;</>} />
            </Pattern>
          )}
          {acted && c.action && (
            <Pattern id="certainty-boundary">
              <div className="flex flex-col gap-2">
                <p className="text-sm leading-5">{auto ? `Done on its own: ordering appraisals is set to ${level === "alone" ? "Act alone" : "Act + review"}. ` : ""}{c.action.done}</p>
                <RunLines lines={auto ? c.action.after.filter((l) => l.id !== "rule") : c.action.after} reviewLabel="Review before it's sent" />
              </div>
            </Pattern>
          )}
          {answer?.index === 1 && <p className="text-sm leading-5">Understood. I&apos;ll follow your note: &ldquo;{answer.text}&rdquo;.</p>}
        </>
      )}
    </div>
  );
}

export function AgentChat({ areas, go, pending, clearPending }: {
  areas: AuthorityArea[]; go: (v: string) => void;
  /** A question another page asked to start with. */
  pending: string | null; clearPending: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const next = useRef(0);
  const ask = (q: string) => { setMsgs((m) => [...m, { id: next.current++, q, answer: match(q) }]); setText(""); };
  useEffect(() => { if (pending) { const c = CHAT.find((x) => x.id === pending); if (c) ask(c.q); clearPending(); } }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs.length]);

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold leading-8">Underwriting agents</h1>
        <p className="text-sm leading-5 text-muted-foreground">Ask about any application, borrower or the credit policy. The agents read the same files you can.</p>
      </div>

      <div className="flex min-h-[320px] flex-col gap-6 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-6">
        {msgs.length === 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-5 text-muted-foreground">Try one of these:</p>
            <div className="flex flex-col gap-2">
              {CHAT.map((c) => (
                <button key={c.id} type="button" onClick={() => ask(c.q)} className="rounded-lg border px-3 py-2 text-left text-sm leading-5 hover:bg-muted">{c.q}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m) => <Turn key={m.id} msg={m} areas={areas} go={go} onAsk={ask} />)}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text.trim()); }} className="sticky bottom-4 flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-md">
        <label htmlFor="agent-ask" className="sr-only">Message the underwriting agents</label>
        <textarea id="agent-ask" rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (text.trim()) ask(text.trim()); } }}
          placeholder="Ask about an application, borrower or the policy…" className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center gap-1">
          <Pattern id="presence-boundary">
            <button type="button" onClick={() => go("agent-settings")} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs leading-4 text-muted-foreground hover:bg-muted hover:text-foreground">
              <ShieldCheck aria-hidden className="size-3.5" />3 agents · read your files · never approve loans
            </button>
          </Pattern>
          <Button type="submit" size="icon-sm" className="ml-auto rounded-full" aria-label="Send" disabled={!text.trim()}><SendHorizontal aria-hidden /></Button>
        </div>
      </form>
    </div>
  );
}
