"use client";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { Crossings, CredentialBoundary, Resolve } from "@/components/hax/v7/credential-boundary/CredentialBoundary";
import { AGENTS, APPROVER, BROKER, CASE, converged, GRANT, record, START, type World } from "@/components/hax/v7/credential-boundary/model";

// Credential Boundary's live preview on v6 (shadcn/ui). Shared UI: the draft's loan review, split
// between a financial-crime agent and a credit agent, each with what it reads and never sees, what
// crossed the boundary and what was withheld, and the ways to settle their conflict without pooling
// access. Chat: the same, as the answer to "why is it stuck?". Shared record: the audit trail the
// broker keeps. The situations are page chips. Simulated; nothing is granted.

const PLACES = ["Shared UI", "Chat", "Shared record"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Conflict", "Asked across", "Access requested", "Access granted", "Manual review"] as const;

export function CredentialBoundaryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number | null>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (sel === "heading" ? heading.current : (root.current?.querySelector(sel) as HTMLElement | null))?.focus();
  }, [w]);

  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };
  const pending = w.access === "requested";

  const a = {
    onAsk: () => {
      focusAfter.current = "heading";
      setW((x) => ({ ...x, asked: true }));
      setAnnounce("Asked both agents. The credit agent found no declared cash income and withdrew its approval. No records were shared.");
    },
    onRequest: () => {
      setW((x) => ({ ...x, access: "requested" }));
      setAnnounce(`Access requested from ${APPROVER}.`);
      focusAfter.current = '[data-action="cancel-request"]';
      timer.current = window.setTimeout(() => {
        timer.current = null;
        focusAfter.current = "heading";
        setW((x) => (x.access === "requested" ? { ...x, access: "granted" } : x));
        setAnnounce(`Approved by ${APPROVER} until ${GRANT.until}. The credit agent withdrew its approval.`);
      }, 1600);
    },
    onCancelRequest: () => { stop(); focusAfter.current = '[data-action="request"]'; setW((x) => ({ ...x, access: "none" })); setAnnounce("Access request cancelled."); },
    onRevoke: () => { focusAfter.current = "heading"; setW((x) => ({ ...x, access: "revoked" })); setAnnounce("Access revoked. The credit agent can no longer read the deposit totals."); },
    onReview: (on: boolean) => {
      stop();
      focusAfter.current = on ? '[data-action="undo-review"]' : "heading";
      setW((x) => ({ ...x, review: on, access: on && x.access === "requested" ? "none" : x.access }));
      setAnnounce(on ? "Sent to manual review. Neither agent's access changed." : "Back with the agents.");
    },
  };

  const state = w.review ? "Manual review" : w.access === "requested" ? "Access requested" : w.access === "granted" || w.access === "revoked" ? "Access granted" : w.asked ? "Asked across" : "Conflict";
  const setState = (s: string) => {
    stop();
    setW(s === "Asked across" ? { ...START, asked: true } : s === "Access requested" ? { ...START, access: "requested" } : s === "Access granted" ? { ...START, access: "granted" } : s === "Manual review" ? { ...START, review: true } : START);
  };

  const entries = record(w);

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={620}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      <div ref={root} className="contents">
        {place === "Shared UI" && <CredentialBoundary w={w} a={a} pending={pending} focusRef={heading} />}

        {place === "Chat" && (
          <>
            <UserTurn>Why is loan {CASE.id} stuck?</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">
                The two agents reviewing it disagree, and by design neither can see the other&apos;s data. The {AGENTS.crime.name.toLowerCase()} reads transactions but not credit; the {AGENTS.credit.name.toLowerCase()} reads credit and income but not transactions. Here&apos;s what crossed between them through the {BROKER}:
              </p>
              <div data-pattern="credential-boundary" className="flex flex-col gap-3">
                <Card size="sm"><CardContent><Crossings entries={entries.filter((e) => e.kind !== "review")} /></CardContent></Card>
                <Resolve w={w} a={a} pending={pending} focusRef={heading} />
              </div>
              {converged(w) && !w.review && <p className="text-sm leading-5">I recommend sending it to manual review with both conclusions attached; the analyst can see both sides.</p>}
            </AgentTurn>
          </>
        )}

        {place === "Shared record" && (
          <Card asChild className="gap-3 px-4"><section data-pattern="credential-boundary" aria-labelledby="cb-rec">
            <header className="flex flex-col gap-0.5 border-b pb-3">
              <h3 id="cb-rec" className="text-base font-semibold leading-6">Audit record · {CASE.id}</h3>
              <p className="text-xs leading-4 text-muted-foreground">Kept by the {BROKER}. Every crossing, withheld field, blocked reach and grant, with who did it.</p>
            </header>
            <Crossings entries={entries} label="Audit record" />
          </section></Card>
        )}
      </div>
    </LiveStage>
  );
}
