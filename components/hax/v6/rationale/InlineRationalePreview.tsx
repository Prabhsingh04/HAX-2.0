"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { InlineRationale, type InlineRationaleProps } from "./InlineRationale";

// Inline Rationale's live preview on v6 (shadcn/ui). Where it appears, what it explains and its
// state are switched from the side panel; the panel follows clicks inside the pattern.
// The incident is the draft's (payments-svc); the data is simulated.

const PLACES = ["Chat", "Shared UI"] as const;
const SUBJECTS = ["Why this output", "Why the system changed"] as const;
const STATES = ["Closed", "Open", "Acknowledged", "No trace"] as const;
type Place = (typeof PLACES)[number];
type Subject = (typeof SUBJECTS)[number];
type State = (typeof STATES)[number];
type TraceEvent = { at: string; actor: string; text: string };

const ACK = { by: "you", at: "03:43" };

const CONTENT: Record<Subject, Pick<InlineRationaleProps, "title" | "reason" | "lines" | "confidence"> & { trace: TraceEvent[] }> = {
  "Why this output": {
    title: "Why restart payments-svc",
    reason: "The 5xx spike matches a retry storm, and a restart clears the stuck retry queue without a deploy.",
    lines: [
      { label: "Signal", value: "5xx up 4× in three minutes" },
      { label: "Likely cause", value: "Checkout retry loop" },
      { label: "Reversible", value: "Yes, restart only" },
    ],
    confidence: { value: 68, level: "medium" },
    trace: [
      { at: "03:08", actor: "Monitor", text: "5xx on payments-svc rose 4× in three minutes" },
      { at: "03:11", actor: "Triage", text: "Checkout's retry queue kept growing" },
      { at: "03:12", actor: "Triage", text: "Error shape matched a retry storm (68%)" },
      { at: "03:13", actor: "Triage", text: "Recommended a restart, with no deploy" },
    ],
  },
  "Why the system changed": {
    title: "Why replicas changed",
    reason: "Deploy raised the replica count at 03:40 after the retry theory was revised to a capacity shortfall.",
    lines: [
      { label: "Trigger", value: "Sustained 5xx after the retry fix" },
      { label: "Approved by", value: "On-call engineer" },
      { label: "Reverted", value: "No" },
    ],
    trace: [
      { at: "03:31", actor: "Deploy", text: "Released the retry fix" },
      { at: "03:36", actor: "Monitor", text: "5xx stayed above target" },
      { at: "03:38", actor: "Triage", text: "Revised the cause to a capacity shortfall" },
      { at: "03:39", actor: "On-call engineer", text: "Approved scaling to 6 replicas" },
      { at: "03:40", actor: "Deploy", text: "Raised payments-svc from 3 to 6 replicas" },
    ],
  },
};

// the fuller trace, outside the pattern (Activity Record shows it in a product); a native dialog,
// so it stays inside the shadcn stage's styles, as Activity Record's evidence dialog does
function TraceDialog({ title, events, open, onClose }: { title: string; events: TraceEvent[]; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} className="m-auto w-[min(92vw,440px)] rounded-xl border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-black/40">
      <div className="flex flex-col gap-4 p-4">
        <div>
          <p id={titleId} className="text-sm font-semibold leading-5">Trace</p>
          <p className="text-xs leading-4 text-muted-foreground">{title} · times in UTC</p>
        </div>
        <ol className="flex flex-col">
          {events.map((e) => (
            <li key={e.at + e.text} className="flex gap-3 border-l py-1 pl-3 text-sm leading-5">
              <span className="w-11 shrink-0 tabular-nums text-muted-foreground">{e.at}</span>
              <span className="min-w-0"><span className="font-medium">{e.actor}</span> <span className="text-muted-foreground">{e.text}</span></span>
            </li>
          ))}
        </ol>
        <div className="flex justify-end"><Button type="button" size="sm" variant="outline" onClick={onClose}>Close</Button></div>
      </div>
    </dialog>
  );
}

export function InlineRationalePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [subject, setSubject] = useState<Subject>("Why this output");
  const [open, setOpen] = useState(false);
  const [ack, setAck] = useState<typeof ACK | null>(null);
  const [traceKept, setTraceKept] = useState(true);
  const [traceOpen, setTraceOpen] = useState(false);
  const [announce, setAnnounce] = useState("");

  const state: State = !traceKept ? "No trace" : ack ? "Acknowledged" : open ? "Open" : "Closed";
  const setState = (s: State) => {
    setOpen(s !== "Closed");
    setAck(s === "Acknowledged" ? ACK : null);
    setTraceKept(s !== "No trace");
  };

  const c = CONTENT[subject];
  const rationale = (
    <InlineRationale
      title={c.title}
      reason={c.reason}
      lines={c.lines}
      confidence={c.confidence}
      open={open}
      onOpenChange={setOpen}
      acknowledged={ack}
      onAcknowledge={() => { setAck(ACK); setAnnounce("Rationale acknowledged."); }}
      onOpenTrace={traceKept ? () => setTraceOpen(true) : undefined}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      variant={{ label: "What is being explained", options: SUBJECTS, value: subject, onChange: (v) => setSubject(v as Subject) }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      {place === "Chat" && subject === "Why this output" && (
        <>
          <UserTurn>payments-svc is throwing 5xx. What should we do?</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">Restart payments-svc now.</p>
            {rationale}
          </AgentTurn>
        </>
      )}
      {place === "Chat" && subject === "Why the system changed" && (
        <AgentTurn>
          <p className="text-sm leading-5">Scaled payments-svc from 3 to 6 replicas.</p>
          {rationale}
        </AgentTurn>
      )}
      {place === "Shared UI" && (
        <section aria-label="payments-svc" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-5">payments-svc</p>
              <p className="text-xs leading-4 text-muted-foreground">Checkout · production</p>
            </div>
            <Badge variant="outline" className="border-transparent bg-warning-soft text-warning">Degraded</Badge>
          </div>
          <div className="flex flex-col gap-2 px-4 py-4">
            <p className="text-xs leading-4 text-muted-foreground">{subject === "Why this output" ? "Next step from Triage" : "Replicas · changed 03:40"}</p>
            <p className="text-sm font-medium leading-5">{subject === "Why this output" ? "Restart payments-svc" : "6, was 3"}</p>
            {rationale}
          </div>
        </section>
      )}
      <TraceDialog title={c.title} events={c.trace} open={traceOpen} onClose={() => setTraceOpen(false)} />
    </LiveStage>
  );
}
