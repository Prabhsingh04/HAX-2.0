"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Bot, CircleCheck, GitPullRequest, ShieldAlert } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Textarea } from "@/components/ui/textarea";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { InlineRationale, type Feedback } from "@/components/hax/v7/rationale/InlineRationale";
import {
  BLOCKED, BLOCKED_PROMPT, BLOCKED_REASON, CORRECTED_ANSWER, CORRECTED_REASON, CORRECTION, DIFF, FINDING, FINDING_REASON,
  OUTPUT_ANSWER, OUTPUT_PROMPT, OUTPUT_REASON, PR, RECENTLY_BLOCKED, REPLY, REVIEW_ANSWER,
} from "@/components/hax/v7/rationale/model";

// Inline Rationale's live preview on v6 (shadcn/ui). What is being explained is switched from the
// variant: a result (in chat, the agent's answer; in shared UI, a review finding on a pull request,
// as on the board's Claude Code Review screenshot) or a blocked action (in chat, the turn that hit
// the block; in shared UI, the "Recently blocked" list). The side panel jumps to each state and
// follows clicks inside the pattern. Simulated data; nothing runs.

const PLACES = ["Chat", "Shared UI"] as const;
const SUBJECTS = ["Why this output", "Why it was blocked"] as const;
type Place = (typeof PLACES)[number];
type Subject = (typeof SUBJECTS)[number];
type Phase = "idle" | "writing" | "sent" | "resolved";

const STATES = {
  chat: ["Closed", "Open", "Correcting", "Corrected", "No reasoning recorded"],
  review: ["Closed", "Open", "Replying", "Agent replied", "Resolved", "No reasoning recorded"],
  blocked: ["Closed", "Open", "Allowed once", "No reason given"],
} as const;

// the person's correction or reply, written under the reason it answers
function Reply({ id, label, value, onChange, onCancel, onSend, send }: { id: string; label: string; value: string; onChange: (v: string) => void; onCancel: () => void; onSend: () => void; send: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const labelId = useId();
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <form id={id} aria-labelledby={labelId} onSubmit={(e) => { e.preventDefault(); if (value.trim()) onSend(); }} className="ml-[7px] flex flex-col gap-2 border-l-2 pl-4">
      <label id={labelId} htmlFor={`${id}-text`} className="text-xs font-medium leading-4 text-muted-foreground">{label}</label>
      <Textarea ref={ref} id={`${id}-text`} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }} rows={2} className="min-h-0 text-sm" />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" size="sm" disabled={!value.trim()}>{send}</Button>
      </div>
    </form>
  );
}

function Quote({ children }: { children: ReactNode }) {
  return <span className="mb-1 block border-l-2 border-foreground/20 pl-2 text-xs leading-4 text-muted-foreground">{children}</span>;
}

export function InlineRationalePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [subject, setSubject] = useState<Subject>("Why this output");
  const [open, setOpen] = useState(false);
  const [recorded, setRecorded] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [draft, setDraft] = useState("");
  const [secondOpen, setSecondOpen] = useState(false);
  const [allowed, setAllowed] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  const replyId = useId();
  const root = useRef<HTMLDivElement>(null);

  const kind = subject === "Why it was blocked" ? "blocked" : place === "Chat" ? "chat" : "review";
  const states = STATES[kind];
  const state: string =
    kind === "blocked"
      ? !recorded ? "No reason given" : allowed.includes("push") ? "Allowed once" : open ? "Open" : "Closed"
      : !recorded ? "No reasoning recorded"
      : phase === "resolved" ? "Resolved"
      : phase === "sent" ? (kind === "chat" ? "Corrected" : "Agent replied")
      : phase === "writing" ? (kind === "chat" ? "Correcting" : "Replying")
      : open ? "Open" : "Closed";

  const reset = () => { setOpen(false); setRecorded(true); setFeedback(null); setPhase("idle"); setDraft(""); setSecondOpen(false); setAllowed([]); };
  const setState = (s: string) => {
    reset();
    if (s === "No reasoning recorded" || s === "No reason given") { setRecorded(false); return; }
    if (s !== "Closed") setOpen(true);
    if (s === "Correcting" || s === "Replying") { setPhase("writing"); setDraft(kind === "chat" ? CORRECTION : REPLY); }
    if (s === "Corrected" || s === "Agent replied") { setPhase("sent"); setDraft(kind === "chat" ? CORRECTION : REPLY); }
    if (s === "Resolved") setPhase("resolved");
    if (s === "Allowed once") setAllowed(["push"]);
  };

  // the control that was clicked goes away; focus moves to what replaced it
  const focusLater = (sel: string) => window.requestAnimationFrame(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus());
  const onFeedback = (f: Feedback) => { setFeedback(f); setAnnounce(f === "useful" ? "Marked the reason useful." : f === "not-useful" ? "Marked the reason not useful. You can correct it." : "Feedback cleared."); };
  const startReply = () => { setPhase("writing"); if (!draft) setDraft(kind === "chat" ? CORRECTION : REPLY); };
  const cancelReply = () => { setPhase("idle"); setDraft(""); focusLater("[data-reply-trigger]"); };
  const send = () => { setPhase("sent"); focusLater("[data-after-reply]"); setAnnounce(kind === "chat" ? "Correction sent. The agent changed the key to payment.id and updated its reason." : "Reply posted. The review agent checked again and kept the finding open."); };
  const allow = (id: string) => { setAllowed((a) => [...a, id]); focusLater(`[data-allowed="${id}"]`); setAnnounce(place === "Chat" ? "Allowed once. The agent force-pushed main." : "Allowed once. The agent can retry it."); };

  const writing = phase === "writing";
  const correct = { label: kind === "chat" ? "Correct this" : "Reply", onClick: writing ? cancelReply : startReply, expanded: writing, controls: replyId };

  let body: ReactNode;
  if (kind === "chat") {
    body = (
      <>
        <UserTurn>{OUTPUT_PROMPT}</UserTurn>
        <AgentTurn>
          <p className="text-sm leading-5">{OUTPUT_ANSWER}</p>
          <InlineRationale reason={recorded ? OUTPUT_REASON : null} noneText="No reasoning was recorded for this answer." open={open} onOpenChange={setOpen} feedback={feedback} onFeedback={recorded ? onFeedback : undefined} correct={phase === "sent" || !recorded ? undefined : correct} />
          {writing && <Reply id={replyId} label="Correct this reason" value={draft} onChange={setDraft} onCancel={cancelReply} onSend={send} send="Send" />}
        </AgentTurn>
        {phase === "sent" && (
          <>
            <div data-after-reply="" tabIndex={-1} className="flex flex-col outline-none"><UserTurn><Quote>{OUTPUT_REASON.title}</Quote>{draft}</UserTurn></div>
            <AgentTurn>
              <p className="text-sm leading-5">{CORRECTED_ANSWER}</p>
              <InlineRationale reason={CORRECTED_REASON} open={secondOpen} onOpenChange={setSecondOpen} note="Updated after your correction" />
            </AgentTurn>
          </>
        )}
      </>
    );
  } else if (kind === "review") {
    body = (
      <Card role="region" aria-label={`Pull request ${PR.n}`} className="gap-0 py-0">
        <div className="flex items-start gap-2 border-b px-4 py-3">
          <GitPullRequest aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-5">{PR.title} <span className="font-normal text-muted-foreground">{PR.n}</span></p>
            <p className="text-xs leading-4 text-muted-foreground">{PR.repo} · Open</p>
          </div>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <div className="overflow-hidden rounded-lg border">
            <p className="border-b bg-muted/40 px-3 py-1.5 font-mono text-xs leading-4 text-muted-foreground">{PR.file}</p>
            <pre className="overflow-x-auto py-1 font-mono text-xs leading-5">
              {DIFF.map((d) => (
                <span key={d.n} className="flex bg-success-soft text-success">
                  <span className="w-9 shrink-0 select-none pr-2 text-right opacity-70">{d.n}</span>
                  <span className="sr-only">Added: </span>
                  <span className="pr-3">+ {d.text}</span>
                </span>
              ))}
            </pre>
          </div>
          {phase === "resolved" ? (
            <Item variant="outline" size="sm" className="justify-between">
              <ItemContent><p className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"><CircleCheck aria-hidden className="size-4 shrink-0 text-success" />You resolved this finding.</p></ItemContent>
              <ItemActions><Button type="button" size="sm" variant="ghost" data-reopen="" onClick={() => { setPhase("idle"); focusLater("[data-reply-trigger]"); setAnnounce("Finding reopened."); }}>Reopen</Button></ItemActions>
            </Item>
          ) : (
            <Card size="sm" role="article" aria-label={`Review finding on line ${FINDING.line}`} className="gap-2 px-3">
              <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
                <Bot aria-hidden className="size-4 shrink-0" />
                <span><span className="font-medium text-foreground">Review agent</span> · on line {FINDING.line}</span>
              </p>
              <p className="text-sm leading-5">
                <Badge variant="destructive" className="mr-1.5 align-text-bottom">{FINDING.severity}</Badge>
                {FINDING.text}
              </p>
              <InlineRationale reason={recorded ? FINDING_REASON : null} noneText="No reasoning was recorded for this finding." open={open} onOpenChange={setOpen} feedback={feedback} onFeedback={recorded ? onFeedback : undefined} />
              {phase === "sent" && (
                <ol aria-label="Replies" data-after-reply="" tabIndex={-1} className="flex flex-col gap-3 border-t pt-3">
                  <li className="text-sm leading-5"><span className="block text-xs font-medium leading-4">You</span>{draft}</li>
                  <li className="text-sm leading-5"><span className="block text-xs leading-4 text-muted-foreground"><span className="font-medium text-foreground">Review agent</span> · next review</span>{REVIEW_ANSWER}</li>
                </ol>
              )}
              {writing ? (
                <Reply id={replyId} label="Reply to the review agent" value={draft} onChange={setDraft} onCancel={cancelReply} onSend={send} send="Reply" />
              ) : (
                <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                  {phase !== "sent" && <Button type="button" size="sm" variant="ghost" data-reply-trigger="" aria-expanded={false} aria-controls={replyId} onClick={startReply}>Reply</Button>}
                  <Button type="button" size="sm" variant="outline" onClick={() => { setPhase("resolved"); focusLater("[data-reopen]"); setAnnounce("Finding resolved."); }}>Resolve</Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </Card>
    );
  } else if (place === "Chat") {
    const done = allowed.includes("push");
    body = (
      <>
        <UserTurn>{BLOCKED_PROMPT}</UserTurn>
        <AgentTurn>
          <Item variant="outline" size="sm" className="flex-col items-stretch">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex min-w-0 items-start gap-2 text-sm leading-5">
                <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
                <span className="min-w-0"><span className="font-medium">{done ? "Allowed once" : "Blocked"}</span> <code className="break-all font-mono text-xs">{BLOCKED.command}</code></span>
              </p>
              {done ? <span data-allowed="push" tabIndex={-1} className="text-xs leading-4 text-muted-foreground">by you · 10:53</span> : <Button type="button" size="sm" variant="outline" onClick={() => allow("push")}>Allow once</Button>}
            </div>
            <InlineRationale reason={recorded ? BLOCKED_REASON : null} noneText="No reason was given for this block." open={open} onOpenChange={setOpen} />
          </Item>
          <p className="text-sm leading-5">{done ? BLOCKED.allowed : BLOCKED.after}</p>
        </AgentTurn>
      </>
    );
  } else {
    body = (
      <Card role="region" aria-labelledby={`${replyId}-h`} className="gap-0 py-0">
        <div className="border-b px-4 py-3">
          <p id={`${replyId}-h`} className="text-sm font-semibold leading-5">Recently blocked</p>
          <p className="text-xs leading-4 text-muted-foreground">Actions auto mode stopped. Allow one to let the agent retry it once.</p>
        </div>
        <ul className="flex flex-col divide-y">
          {RECENTLY_BLOCKED.map((b) => {
            const done = allowed.includes(b.id);
            const first = b.id === "push";
            return (
              <li key={b.id} className="flex flex-col gap-2 px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <code className="break-all font-mono text-xs leading-5">{b.command}</code>
                    <p className="text-xs leading-4 text-muted-foreground">{b.session} · {b.at}</p>
                  </div>
                  {done ? <span data-allowed={b.id} tabIndex={-1} className="flex items-center gap-1 text-xs leading-5 text-muted-foreground"><CircleCheck aria-hidden className="size-3.5 text-success" />Allowed once</span> : <Button type="button" size="sm" variant="outline" aria-label={`Allow once: ${b.command}`} onClick={() => allow(b.id)}>Allow once</Button>}
                </div>
                <InlineRationale
                  reason={first && !recorded ? null : b.reason}
                  noneText="No reason was given for this block."
                  open={first ? open : secondOpen}
                  onOpenChange={first ? setOpen : setSecondOpen}
                />
              </li>
            );
          })}
        </ul>
      </Card>
    );
  }

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); reset(); } }}
      variant={{ label: "What is being explained", options: SUBJECTS, value: subject, onChange: (v) => { setSubject(v as Subject); reset(); } }}
      state={{ label: "State", options: states, value: state, onChange: setState }}
    >
      <div ref={root} className="flex flex-col gap-4">{body}</div>
    </LiveStage>
  );
}
