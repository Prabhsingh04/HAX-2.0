"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

// Memory Commitment Review (shadcn/ui): at the end of a session the agent lists what it learned and
// asks before any of it becomes long-term memory. Each belief shows its confidence, the passage it
// came from and where it was seen, with a scope (Personal, Project, Team) and how long to keep it
// (Permanent, Expires 30d, Session). The person commits, edits, sets an expiry, keeps it private
// or rejects each one, can take a choice back, and seals the reviewed ones with one button.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/memory-commitment-review/0-*):
// the digest header and its three stages, the four beliefs, and the footer with the four counts.

export type BeliefScope = "personal" | "project" | "team";
export type BeliefKeep = "permanent" | "expires" | "session";
export type BeliefStatus = "pending" | "committed" | "rejected";
export type Belief = {
  id: string;
  text: string;
  confidence: "High" | "Medium";
  quote: string;
  /** Where it was seen, shown in bold. */
  observedIn: string;
  details: string[];
  scope: BeliefScope;
  keep: BeliefKeep;
  conflict?: boolean;
  status: BeliefStatus;
};

const SCOPES: { id: BeliefScope; label: string }[] = [{ id: "personal", label: "Personal" }, { id: "project", label: "Project" }, { id: "team", label: "Team" }];
const KEEPS: { id: BeliefKeep; label: string }[] = [{ id: "permanent", label: "Permanent" }, { id: "expires", label: "Expires 30d" }, { id: "session", label: "Session" }];
const STAGES = ["Agent saw it", "Proposed to you", "System believes it"];
const label = "text-xs font-medium leading-4 text-muted-foreground";

export type MemoryCommitmentReviewProps = {
  beliefs: Belief[];
  onChange: (id: string, patch: Partial<Belief>) => void;
  sealed: boolean;
  onSeal: () => void;
  /** An extra line under the intro, e.g. where the review writes to. */
  note?: string;
  className?: string;
};

export function MemoryCommitmentReview({ beliefs, onChange, sealed, onSeal, note, className }: MemoryCommitmentReviewProps) {
  const uid = useId();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const editBtns = useRef<Record<string, HTMLButtonElement | null>>({});
  const returnTo = useRef<string | null>(null);

  useEffect(() => {
    if (!editing && returnTo.current) { editBtns.current[returnTo.current]?.focus(); returnTo.current = null; }
  }, [editing]);
  const finishEdit = (id: string, save: boolean) => { returnTo.current = id; if (save && draft.trim()) onChange(id, { text: draft.trim() }); setEditing(null); };

  const n = (f: (b: Belief) => boolean) => beliefs.filter(f).length;
  const committed = n((b) => b.status === "committed" && b.keep !== "expires");
  const expiring = n((b) => b.status === "committed" && b.keep === "expires");
  const rejected = n((b) => b.status === "rejected");
  const pending = n((b) => b.status === "pending");
  const stage = sealed ? 2 : 1;

  return (
    <section data-pattern="memory-commitment-review" aria-labelledby={`${uid}-title`} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 id={`${uid}-title`} className="text-base font-semibold leading-6">Memory Commitment Review</h3>
          <span className="text-xs leading-4 text-muted-foreground">Agent · session digest</span>
        </div>
        <p className="text-sm leading-5">The agent observed <strong className="font-semibold">{beliefs.length} things</strong> worth remembering this week. Nothing is stored until you commit it.</p>
        {note && <p className="text-xs leading-4 text-muted-foreground">{note}</p>}
        <ol aria-label="Where each belief stands" className="flex flex-wrap gap-x-4 gap-y-1">
          {STAGES.map((s, i) => (
            <li key={s} aria-current={i === stage ? "step" : undefined} className={cn("text-xs leading-4", i === stage ? "font-medium text-foreground" : "text-muted-foreground")}>{s}</li>
          ))}
        </ol>
      </header>

      <ul className="flex flex-col gap-3">
        {beliefs.map((b) => {
          const locked = sealed || b.status === "rejected";
          const decided = b.status !== "pending";
          return (
            <li key={b.id}>
              <article aria-label={b.text} className={cn("flex flex-col gap-3 rounded-lg border p-3", b.status === "rejected" && "opacity-70")}>
                <div className="flex flex-col gap-1">
                  {editing === b.id ? (
                    <div className="flex flex-col gap-2">
                      <Input aria-label="Edit the belief" value={draft} onChange={(e) => setDraft(e.target.value)} />
                      <div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="ghost" onClick={() => finishEdit(b.id, false)}>Cancel</Button>
                        <Button type="button" size="sm" variant="outline" disabled={!draft.trim()} onClick={() => finishEdit(b.id, true)}>Save</Button>
                      </div>
                    </div>
                  ) : (
                    <p className={cn("text-sm font-medium leading-5", b.status === "rejected" && "line-through")}>{b.text}</p>
                  )}
                  <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
                    {b.confidence} confidence
                    {b.conflict && <Badge variant="outline" className="text-warning">Possible conflict</Badge>}
                  </span>
                </div>
                <blockquote className="border-l pl-3 text-sm leading-5 text-muted-foreground">{b.quote}</blockquote>
                <p className="text-xs leading-4 text-muted-foreground">Observed in <strong className="font-medium text-foreground">{b.observedIn}</strong>{b.details.map((d) => ` · ${d}`)}</p>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
                  <div role="group" aria-label={`Scope for: ${b.text}`} className="flex flex-col gap-1">
                    <span className={label}>Scope</span>
                    <div className="flex gap-1">
                      {SCOPES.map((s) => <Toggle key={s.id} variant="outline" size="sm" className="px-2.5 text-xs" disabled={locked} pressed={b.scope === s.id} onPressedChange={(on) => { if (on) onChange(b.id, { scope: s.id }); }}>{s.label}</Toggle>)}
                    </div>
                  </div>
                  <div role="group" aria-label={`Keep for: ${b.text}`} className="flex flex-col gap-1">
                    <span className={label}>Keep</span>
                    <div className="flex gap-1">
                      {KEEPS.map((k) => <Toggle key={k.id} variant="outline" size="sm" className="px-2.5 text-xs" disabled={locked} pressed={b.keep === k.id} onPressedChange={(on) => { if (on) onChange(b.id, { keep: k.id }); }}>{k.label}</Toggle>)}
                    </div>
                  </div>
                </div>

                {decided ? (
                  <div className="flex items-center justify-between gap-2">
                    <span role="status" className={cn("flex items-center gap-1.5 text-xs leading-4", b.status === "committed" ? "text-success" : "text-muted-foreground")}>
                      {b.status === "committed" && <Check aria-hidden className="size-3.5" />}
                      {b.status === "committed" ? (sealed ? "Sealed in long-term memory" : b.keep === "expires" ? "Committed, expires in 30 days" : "Committed to memory") : "Rejected. It will not be stored."}
                    </span>
                    {!sealed && <Button type="button" size="sm" variant="ghost" onClick={() => onChange(b.id, { status: "pending" })}>Undo</Button>}
                  </div>
                ) : (
                  <div role="group" aria-label={`Decide: ${b.text}`} className="flex flex-wrap gap-1.5">
                    <Button type="button" size="sm" variant="outline" disabled={sealed} onClick={() => onChange(b.id, { status: "committed" })}>Commit to memory</Button>
                    <Button ref={(el) => { editBtns.current[b.id] = el; }} type="button" size="sm" variant="ghost" disabled={sealed || !!editing} onClick={() => { setDraft(b.text); setEditing(b.id); }}>Edit</Button>
                    <Button type="button" size="sm" variant="ghost" disabled={sealed} onClick={() => onChange(b.id, { keep: "expires" })}>Set expiry</Button>
                    <Button type="button" size="sm" variant="ghost" disabled={sealed} onClick={() => onChange(b.id, { scope: "personal" })}>Keep private</Button>
                    <Button type="button" size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={sealed} onClick={() => onChange(b.id, { status: "rejected" })}>Reject</Button>
                  </div>
                )}
              </article>
            </li>
          );
        })}
      </ul>

      <footer className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
        <dl aria-live="polite" className="flex gap-5">
          {([["Committed", committed], ["Expiring", expiring], ["Rejected", rejected], ["Pending", pending]] as const).map(([k, v]) => (
            <div key={k} className="flex flex-col"><dd className="text-sm font-semibold leading-5">{v}</dd><dt className="text-xs leading-4 text-muted-foreground">{k}</dt></div>
          ))}
        </dl>
        <Button type="button" size="sm" disabled={sealed || committed + expiring === 0} onClick={onSeal}>{sealed ? "Sealed" : "Commit all approved"}</Button>
      </footer>
      <p role="status" aria-live="polite" className="text-xs leading-4 text-muted-foreground empty:hidden">
        {sealed ? `${committed + expiring} beliefs are now long-term memory. ${pending + rejected > 0 ? `${pending} left pending and ${rejected} rejected stay out.` : ""}` : ""}
      </p>
    </section>
  );
}
