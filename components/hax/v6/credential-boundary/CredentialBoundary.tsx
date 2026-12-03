"use client";
import { useId, useState } from "react";
import { ArrowRight, Ban, ChevronDown, Clock, Eye, KeyRound, LoaderCircle, Lock, MessageSquare, ShieldCheck, UserRound } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AGENTS, APPROVER, BROKER, CASE, converged, GRANT, other, POLICY, QUESTION, record, type Agent, type Entry, type World } from "./model";

// Credential Boundary (shadcn/ui): a task split across agents so no one agent holds every source or
// credential, as Claude Code gives each subagent its own tools and servers and returns only its
// result, its sandbox keeps credentials from commands, and Codex removes secrets before the agent
// runs. Each agent shows what it reads, what it never sees, and that the broker holds its
// credentials. Only conclusions cross, with what was withheld named; a reach outside a scope is
// blocked and becomes a question. A conflict is settled without pooling: ask across the boundary,
// grant one narrow approved piece of access that expires, or send the case to a person who may see
// both. Research on the HAX Components board.

export type BoundaryActions = {
  onAsk: () => void;
  onRequest: () => void;
  onCancelRequest: () => void;
  onRevoke: () => void;
  onReview: (on: boolean) => void;
};

const finding = (a: Agent, w: World) =>
  a.id === "credit" && converged(w)
    ? { verdict: "Approval withdrawn", tone: "risk" as const, reason: "The cash deposits aren't explained by any declared income." }
    : a.finding;

function Verdict({ v, tone }: { v: string; tone: "risk" | "ok" }) {
  return <span className={cn("inline-flex shrink-0 items-center rounded-md border px-1.5 py-px text-xs font-medium leading-4", tone === "risk" ? "border-destructive/40 text-destructive" : "border-success/40 text-success")}>{v}</span>;
}

export function AgentScope({ a, w }: { a: Agent; w: World }) {
  const f = finding(a, w);
  const granted = a.id === "credit" && w.access === "granted";
  return (
    <section aria-label={a.name} className="flex flex-col gap-2.5 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold leading-5">{a.name}</h4>
        <Verdict v={f.verdict} tone={f.tone} />
      </div>
      <p className="text-sm leading-5">{f.reason}</p>
      <div className="flex flex-col gap-1 text-xs leading-4">
        <p className="font-medium text-muted-foreground">Reads</p>
        <ul className="flex flex-col gap-1">{a.reads.map((r) => <li key={r} className="flex items-center gap-1.5"><Eye aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />{r}</li>)}</ul>
        {granted && <p className="flex items-center gap-1.5 text-warning"><Clock aria-hidden className="size-3.5 shrink-0" />{GRANT.what}, until {GRANT.until}</p>}
      </div>
      <div className="flex flex-col gap-1 text-xs leading-4">
        <p className="font-medium text-muted-foreground">Never sees</p>
        <ul className="flex flex-col gap-1">{a.never.map((r) => <li key={r} className="flex items-start gap-1.5 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" /><span>{r} · held by the {AGENTS[other(a.id)].name.toLowerCase()}</span></li>)}</ul>
      </div>
      <p className="flex items-center gap-1.5 border-t pt-2 text-xs leading-4 text-muted-foreground"><KeyRound aria-hidden className="size-3.5 shrink-0" />Credentials held by the {BROKER}; the agent never sees them</p>
    </section>
  );
}

const KIND_ICON: Record<Entry["kind"], typeof ArrowRight> = { crossed: ArrowRight, blocked: Ban, asked: MessageSquare, requested: KeyRound, granted: ShieldCheck, expired: Clock, revoked: Ban, review: UserRound };
const KIND_LABEL: Record<Entry["kind"], string> = { crossed: "Crossed", blocked: "Blocked", asked: "Asked", requested: "Access requested", granted: "Access granted", expired: "Access expired", revoked: "Access revoked", review: "Manual review" };

// what crossed the boundary, and what didn't
export function Crossings({ entries, label = "What crossed the boundary" }: { entries: Entry[]; label?: string }) {
  return (
    <ol aria-label={label} className="flex flex-col gap-2">
      {entries.map((e, i) => {
        const I = KIND_ICON[e.kind];
        return (
          <li key={i} className="flex gap-2.5 text-sm leading-5">
            <span className="w-10 shrink-0 pt-px text-xs tabular-nums leading-5 text-muted-foreground">{e.at}</span>
            <I aria-hidden className={cn("mt-0.5 size-4 shrink-0", e.kind === "blocked" || e.kind === "revoked" ? "text-destructive" : "text-muted-foreground")} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p><span className="font-medium">{KIND_LABEL[e.kind]}</span> <span className="text-muted-foreground">· {e.by}</span></p>
              <p>{e.text}</p>
              {e.withheld && <p className="text-xs leading-4 text-muted-foreground">Withheld: {e.withheld.join(", ")}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// the conflict, and the ways to settle it that never pool access
export function Resolve({ w, a, pending, focusRef }: { w: World; a: BoundaryActions; pending: boolean; focusRef?: React.Ref<HTMLHeadingElement> }) {
  const id = useId();
  const [requesting, setRequesting] = useState(false);
  const agreed = converged(w);

  if (w.review) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2.5">
        <p className="min-w-0 flex-1 text-sm leading-5"><span className="font-medium">Sent to manual review.</span> A compliance analyst, who may see both sides, decides. Neither agent&apos;s access changed.</p>
        <Button type="button" size="sm" variant="ghost" data-action="undo-review" onClick={() => a.onReview(false)}>Undo</Button>
      </div>
    );
  }

  return (
    <section aria-labelledby={`${id}-h`} className={cn("flex flex-col gap-3 rounded-lg border p-3", !agreed && "border-warning/50")}>
      <h4 id={`${id}-h`} ref={focusRef} tabIndex={-1} className="text-sm font-semibold leading-5 outline-none">
        {agreed ? "They agree now: refer to manual review" : "The agents disagree, and neither can see why"}
      </h4>
      <p className="text-sm leading-5 text-muted-foreground">
        {agreed
          ? w.asked
            ? "Asked across the boundary: the credit agent checked its own records, found no declared cash income, and withdrew its approval. No records were shared."
            : "With one field of temporary access, the credit agent found the deposits are 4½ times monthly income and withdrew its approval."
          : `The financial-crime agent says risk is high; the credit agent approves. Each sees only its own sources. Settle it without giving either agent the other's data.`}
      </p>

      {w.access === "granted" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2">
          <p className="min-w-0 flex-1 text-xs leading-4"><span className="font-medium">Temporary access:</span> credit agent reads {GRANT.what.toLowerCase()} until {GRANT.until}. Approved by {APPROVER}.</p>
          <Button type="button" size="sm" variant="outline" data-action="revoke" onClick={a.onRevoke}>Revoke</Button>
        </div>
      )}

      {pending && (
        <p role="status" className="flex items-center gap-2 text-sm leading-5"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Waiting for {APPROVER} to approve the access…</p>
      )}

      {!agreed && !pending && requesting && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-2.5">
          <p className="text-xs font-medium leading-4 text-muted-foreground">You&apos;re asking compliance for</p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm leading-5">
            <dt className="text-muted-foreground">Who</dt><dd>Credit agent only</dd>
            <dt className="text-muted-foreground">What</dt><dd>{GRANT.what}</dd>
            <dt className="text-muted-foreground">Limits</dt><dd>{GRANT.scope}</dd>
            <dt className="text-muted-foreground">For</dt><dd>{GRANT.minutes} minutes, then it expires</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" data-action="send-request" autoFocus onClick={() => { setRequesting(false); a.onRequest(); }}>Send to compliance</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setRequesting(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t pt-3">
        {!agreed && !pending && !w.asked && (
          <Button type="button" size="sm" variant="outline" data-action="ask" onClick={a.onAsk} className="h-auto min-h-8 max-w-full shrink whitespace-normal py-1.5 text-left">Ask both: &ldquo;{QUESTION}&rdquo;</Button>
        )}
        {!agreed && !pending && !requesting && w.access === "none" && (
          <Button type="button" size="sm" variant="outline" data-action="request" onClick={() => setRequesting(true)}>Request one-time access</Button>
        )}
        {pending && <Button type="button" size="sm" variant="ghost" data-action="cancel-request" onClick={a.onCancelRequest}>Cancel request</Button>}
        <Button type="button" size="sm" variant={agreed ? "default" : "outline"} data-action="review" onClick={() => a.onReview(true)}>Send to manual review</Button>
      </div>
    </section>
  );
}

// the shared UI: the case, both scopes, the broker, what crossed, and the decision
export function CredentialBoundary({ w, a, pending, focusRef }: { w: World; a: BoundaryActions; pending: boolean; focusRef?: React.Ref<HTMLHeadingElement> }) {
  const id = useId();
  const [policy, setPolicy] = useState(false);
  return (
    <article data-pattern="credential-boundary" aria-labelledby={`${id}-t`} className="flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs">
      <header className="flex flex-col gap-0.5">
        <h3 id={`${id}-t`} className="text-base font-semibold leading-6">Loan review {CASE.id}</h3>
        <p className="text-xs leading-4 text-muted-foreground">{CASE.product} · {CASE.amount} · {CASE.applicant} · split across two agents</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <AgentScope a={AGENTS.crime} w={w} />
        <AgentScope a={AGENTS.credit} w={w} />
      </div>

      <div className="flex flex-col gap-1.5 rounded-lg bg-muted px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm leading-5"><ShieldCheck aria-hidden className="size-4 shrink-0 text-muted-foreground" />Only conclusions cross, through the {BROKER}</p>
          <button type="button" aria-expanded={policy} aria-controls={`${id}-p`} onClick={() => setPolicy(!policy)} className="flex items-center gap-1 text-xs leading-4 text-muted-foreground hover:text-foreground">
            Boundary policy<ChevronDown aria-hidden className={cn("size-3.5 transition-transform motion-reduce:transition-none", policy && "rotate-180")} />
          </button>
        </div>
        {policy && <p id={`${id}-p`} className="text-xs leading-4 text-muted-foreground">{POLICY}</p>}
      </div>

      <section aria-labelledby={`${id}-c`} className="flex flex-col gap-2">
        <h4 id={`${id}-c`} className="text-xs font-medium leading-4 text-muted-foreground">What crossed the boundary</h4>
        <Crossings entries={record(w).filter((e) => e.kind !== "review")} />
      </section>

      <Resolve w={w} a={a} pending={pending} focusRef={focusRef} />
    </article>
  );
}
