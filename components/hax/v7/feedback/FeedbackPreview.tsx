"use client";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { ResponseFeedback, type FeedbackDialog, type FeedbackRating } from "@/components/hax/v7/feedback/ResponseFeedback";

// the output being rated, as still skeleton lines, so the eye goes to the feedback row; screen
// readers still get the text
function Output({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="sr-only">{text}</p>
      <Skeleton aria-hidden className="h-3 w-full animate-none" />
      <Skeleton aria-hidden className="h-3 w-[92%] animate-none" />
      <Skeleton aria-hidden className="h-3 w-[64%] animate-none" />
    </div>
  );
}

// Collecting Feedback's live preview (shadcn/ui), in the v7 frame: where it appears as tabs, what is
// being rated as a dropdown, the states in the side panel, which follows clicks inside the pattern.
// The incident is payments-svc, as in the other previews; the data is simulated.

const PLACES = ["Chat", "Shared UI", "Agent message"] as const;
const SUBJECTS = ["A reply", "A finished task"] as const;
const STATES = ["Not rated", "Thumbs up", "Thumbs down", "Feedback sent", "More menu", "Reporting", "Reported"] as const;
const MESSAGE_STATES = ["Thumbs up", "Thumbs down, with reasons", "Reported"] as const;
type Place = (typeof PLACES)[number];
type Subject = (typeof SUBJECTS)[number];
type State = (typeof STATES)[number] | (typeof MESSAGE_STATES)[number];

const REPORT_REASONS = ["Harmful or unsafe", "Shares private information", "Offensive or abusive", "Breaks a policy", "Something else"] as const;

const CONTENT: Record<Subject, { ask?: string; output: string; label: string; meta: string; noun: string; ref: string; agent: string; reasons: { up: readonly string[]; down: readonly string[] }; sample: { reasons: string[]; note: string } }> = {
  "A reply": {
    ask: "Summarise Tuesday's incident for the weekly update.",
    output: "Checkout errors rose for 42 minutes on Tuesday after a retry storm in payments-svc. A restart cleared it, and no payments were lost.",
    label: "Incident summary",
    meta: "payments-svc · written by Triage at 03:42",
    noun: "response",
    ref: "reply:incident-summary",
    agent: "agent:triage",
    reasons: { up: ["Accurate", "Clear", "Followed my request", "Saved me time"], down: ["Not accurate", "Didn't follow my request", "Too long", "Hard to read", "Something else"] },
    sample: { reasons: ["Too long"], note: "One line is enough for the weekly update." },
  },
  "A finished task": {
    output: "Restarted payments-svc and confirmed that checkout is healthy again.",
    label: "Restart payments-svc",
    meta: "payments-svc · done by Remediation at 03:44",
    noun: "task",
    ref: "task:restart-payments-svc",
    agent: "agent:remediation",
    reasons: { up: ["Right action", "Did only what I asked", "Fast", "Clear summary"], down: ["Wrong action", "Did more than I asked", "Missed a step", "Took too long", "Something else"] },
    sample: { reasons: ["Missed a step"], note: "Drain the retry queue before restarting." },
  },
};

// what the agent that produced the output receives
function feedbackMessage(c: (typeof CONTENT)[Subject], kind: "up" | "down" | "report") {
  const base = { output: c.ref, from: "operator", to: c.agent, at: "2026-11-27T03:46:00Z" };
  if (kind === "report") return { type: "report", ...base, reason: "Shares private information", note: "It quotes a customer's card number from the logs." };
  return { type: "feedback", ...base, rating: kind === "up" ? "good" : "bad", reasons: kind === "up" ? [] : c.sample.reasons, note: kind === "up" ? null : c.sample.note };
}

export function FeedbackPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [subject, setSubject] = useState<Subject>("A reply");
  const [rating, setRating] = useState<FeedbackRating>(null);
  const [dialog, setDialog] = useState<FeedbackDialog>(null);
  const [menu, setMenu] = useState(false);
  const [sent, setSent] = useState(false);
  const [reported, setReported] = useState(false);
  const [message, setMessage] = useState<"up" | "down" | "report">("down");
  const [announce, setAnnounce] = useState("");

  const inMessage = place === "Agent message";
  const state: State = inMessage
    ? message === "up" ? "Thumbs up" : message === "down" ? "Thumbs down, with reasons" : "Reported"
    : dialog === "report" ? "Reporting" : menu ? "More menu" : dialog === "up" ? "Thumbs up" : dialog === "down" ? "Thumbs down" : reported ? "Reported" : rating ? "Feedback sent" : "Not rated";

  const setState = (s: State) => {
    if (inMessage) { setMessage(s === "Thumbs up" ? "up" : s === "Reported" ? "report" : "down"); return; }
    setMenu(s === "More menu");
    setDialog(s === "Thumbs up" ? "up" : s === "Thumbs down" ? "down" : s === "Reporting" ? "report" : null);
    setRating(s === "Thumbs up" ? "up" : s === "Thumbs down" || s === "Feedback sent" ? "down" : s === "Not rated" ? null : rating);
    setSent(s === "Feedback sent");
    setReported(s === "Reported");
  };

  const c = CONTENT[subject];
  const feedback = (
    <ResponseFeedback
      noun={c.noun}
      rating={rating}
      onRatingChange={(r) => { setRating(r); setSent(false); setAnnounce(r === "up" ? "Rated good." : r === "down" ? "Rated bad." : "Rating removed."); }}
      dialog={dialog}
      onDialogChange={setDialog}
      menuOpen={menu}
      onMenuOpenChange={setMenu}
      reasons={c.reasons}
      reportReasons={REPORT_REASONS}
      sent={sent}
      reported={reported}
      onSubmit={() => { setSent(true); setDialog(null); setAnnounce("Feedback sent."); }}
      onReport={() => { setReported(true); setDialog(null); setAnnounce("Reported."); }}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); setDialog(null); setMenu(false); } }}
      variant={{ label: "What is rated", options: SUBJECTS, value: subject, onChange: (v) => setSubject(v as Subject) }}
      state={{ label: "State", options: inMessage ? MESSAGE_STATES : STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      {place === "Chat" && (
        <>
          {c.ask && <UserTurn>{c.ask}</UserTurn>}
          <AgentTurn>
            <Output text={c.output} />
            {feedback}
          </AgentTurn>
        </>
      )}
      {place === "Shared UI" && (
        <section aria-label={c.label} className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">{c.label}</p>
            <p className="text-xs leading-4 text-muted-foreground">{c.meta}</p>
          </div>
          <div className="flex flex-col gap-3 px-4 py-4">
            <Output text={c.output} />
            {feedback}
          </div>
        </section>
      )}
      {inMessage && (
        <pre aria-label="Feedback message to the agent" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">
          {JSON.stringify(feedbackMessage(c, message), null, 2)}
        </pre>
      )}
    </LiveStage>
  );
}
