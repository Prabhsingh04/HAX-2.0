"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { ChatFootnote, ClaimCaveat, ClaimSummary, ReportBody, SendReview } from "./Caveat";
import { AUDIENCE, CLAIMS, FOOTNOTE, REQUEST, START, claim, unchecked, type ClaimId, type World } from "./model";

// Caveat's live preview on v6 (shadcn/ui). Chat: Atlas drafts the board update on Q3 churn and
// marks the two lines it isn't sure of (a figure it worked out, and a projection); each opens why
// it may be wrong and how to check, and Atlas can check it: one matches the sheet, the other it
// corrects. The one quiet line stays under the chat. Shared UI: the update before it goes to the
// board, with what's still unchecked listed at the send; sending anyway keeps those lines marked.
// State signal: the same as data. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Fresh answer", "Checking", "One checked", "All checked", "Sent unchecked"] as const;
type State = (typeof STATES)[number];
const OF: Record<State, World> = {
  "Fresh answer": START,
  Checking: { ...START, status: { annual: "open", forecast: "checking" }, open: "forecast" },
  "One checked": { ...START, status: { annual: "open", forecast: "changed" }, open: "forecast" },
  "All checked": { ...START, status: { annual: "matched", forecast: "changed" } },
  "Sent unchecked": { ...START, status: { annual: "open", forecast: "changed" }, sent: true },
};

export function CaveatPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w]);
  const focus = (sel: string) => { want.current = sel; };

  const state: State = w.sent ? "Sent unchecked"
    : Object.values(w.status).includes("checking") ? "Checking"
    : unchecked(w).length === 0 ? "All checked"
    : Object.values(w.status).some((s) => s !== "open") ? "One checked" : "Fresh answer";

  const onOpen = (id: ClaimId) => {
    if (w.open === id) { focus(`[data-claim="${id}"]`); setW((x) => ({ ...x, open: null })); return; }
    focus("[data-caveat-head]");
    setW((x) => ({ ...x, open: id }));
  };
  const onVerify = () => {
    const id = w.open!;
    setW((x) => ({ ...x, status: { ...x.status, [id]: "checking" } }));
    setAnnounce("Checking…");
    timers.current.push(window.setTimeout(() => {
      const r = claim(id).result;
      focus("[data-result]");
      setW((x) => ({ ...x, status: { ...x.status, [id]: r.kind } }));
      setAnnounce(r.note);
    }, 1200));
  };
  const onMark = () => {
    const id = w.open!;
    focus("[data-result]");
    setW((x) => ({ ...x, status: { ...x.status, [id]: "marked" } }));
    setAnnounce("Marked as checked by you.");
  };
  const onSend = () => {
    const n = unchecked(w).length;
    focus("[data-sent]");
    setW((x) => ({ ...x, sent: true, open: null }));
    setAnnounce(`Sent to ${AUDIENCE.name}.${n ? ` ${n} unchecked ${n === 1 ? "line stays" : "lines stay"} marked.` : ""}`);
  };

  const caveat = w.open ? <ClaimCaveat key={w.open} w={w} id={w.open} onVerify={onVerify} onMark={onMark} /> : null;

  const signal = {
    type: "caveat",
    general: FOOTNOTE,
    claims: CLAIMS.map((c) => ({ text: c.text, why: c.why, how_to_check: c.how, status: w.status[c.id], ...(w.status[c.id] === "matched" || w.status[c.id] === "changed" ? { result: c.result.note } : {}) })),
    unchecked: unchecked(w).map((c) => c.text),
    action: { kind: "send", to: `${AUDIENCE.name} (${AUDIENCE.count})`, blocked: false, done: w.sent },
    expects: w.sent ? [] : ["open_claim", "check_for_me", "mark_checked", unchecked(w).length ? "send_anyway" : "send"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as State]) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && (
          <>
            <UserTurn>{REQUEST}</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">Here&apos;s a draft for {AUDIENCE.name}.</p>
              <ReportBody w={w} onOpen={onOpen} />
              <ClaimSummary w={w} />
              {caveat}
            </AgentTurn>
            <ChatFootnote />
          </>
        )}

        {place === "Shared UI" && <SendReview w={w} onOpen={onOpen} onSend={onSend}>{caveat}</SendReview>}

        {place === "State signal" && (
          <pre data-pattern="caveat" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
