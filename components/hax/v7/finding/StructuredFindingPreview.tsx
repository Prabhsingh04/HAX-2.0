"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ShieldAlert } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { counts, FindingList } from "@/components/hax/v7/finding/StructuredFinding";
import { DISMISS_REASONS, FIX_PR, REVIEW, REVIEW_OUTCOMES, REVIEW_PROMPT, REVIEW_SCOPE, SCAN, SECURITY, type DismissReason, type Status } from "@/components/hax/v7/finding/model";

// Structured Finding's live preview on v6 (shadcn/ui). Chat: /code-review on a branch, its findings
// listed under the answer, then fixed and reported again with each outcome (Claude Code). Shared UI:
// the repository's security findings, each fixed through a draft PR or dismissed with a reason and
// reopened (Claude Security, Codex Security). The side panel jumps to each state and follows clicks
// inside the pattern. Simulated data; nothing runs.

const PLACES = ["Chat", "Shared UI"] as const;
type Place = (typeof PLACES)[number];
const STATES = {
  Chat: ["Findings", "Finding open", "Fixing", "Fixed", "No findings"],
  "Shared UI": ["Findings", "Finding open", "Dismissing", "Dismissed", "Fix in review", "No findings"],
} as const;
type Fixing = "none" | "running" | "done";
const FIX_MS = 1600;

// dismissing a finding: why, and a note, as Claude Security asks
function DismissForm({ reason, note, onReason, onNote, onCancel, onDismiss }: { reason: DismissReason; note: string; onReason: (r: DismissReason) => void; onNote: (n: string) => void; onCancel: () => void; onDismiss: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const legend = useId();
  const noteId = useId();
  useEffect(() => { (ref.current?.querySelector('[role="radio"][data-state="checked"]') as HTMLElement | null)?.focus(); }, []);
  return (
    <Card asChild size="sm" className="gap-3 px-3"><form ref={ref} aria-labelledby={legend} onSubmit={(e) => { e.preventDefault(); onDismiss(); }} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}>
      <p id={legend} className="text-sm font-medium leading-5">Why dismiss it?</p>
      <RadioGroup value={reason} onValueChange={(v) => onReason(v as DismissReason)} aria-labelledby={legend} className="gap-2">
        {DISMISS_REASONS.map((r) => (
          <label key={r} className="flex items-center gap-2 text-sm leading-5"><RadioGroupItem value={r} className="border-muted-foreground" />{r}</label>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={noteId} className="text-xs font-medium leading-4 text-muted-foreground">Note for whoever reads it next</label>
        <Textarea id={noteId} value={note} onChange={(e) => onNote(e.target.value)} rows={2} className="min-h-0 text-sm" />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" size="sm">Dismiss finding</Button>
      </div>
    </form></Card>
  );
}

export function StructuredFindingPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [empty, setEmpty] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [fixing, setFixing] = useState<Fixing>("none");
  const [reportOpen, setReportOpen] = useState<string | null>(null);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [dismissing, setDismissing] = useState<string | null>(null);
  const [reason, setReason] = useState<DismissReason>("False positive");
  const [note, setNote] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const fixTurn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (fixing !== "running") return;
    const t = window.setTimeout(() => { setFixing("done"); setAnnounce("Fixed 2 findings and skipped 1 that predates this branch."); }, FIX_MS);
    return () => window.clearTimeout(t);
  }, [fixing]);
  useEffect(() => { if (focusId) setFocusId(null); }, [focusId]);

  const dismissed = Object.values(status).some((s) => s.dismissed);
  const fixed = Object.values(status).some((s) => s.fix);
  const state: string =
    empty ? "No findings"
    : place === "Chat" ? (fixing === "done" ? "Fixed" : fixing === "running" ? "Fixing" : openId ? "Finding open" : "Findings")
    : dismissing ? "Dismissing" : dismissed ? "Dismissed" : fixed ? "Fix in review" : openId ? "Finding open" : "Findings";

  const reset = () => { setEmpty(false); setOpenId(null); setFixing("none"); setReportOpen(null); setStatus({}); setDismissing(null); setReason("False positive"); setNote(""); };
  const setState = (s: string) => {
    reset();
    if (s === "No findings") return setEmpty(true);
    if (place === "Chat") {
      if (s === "Finding open") setOpenId("double");
      if (s === "Fixing") setFixing("running");
      if (s === "Fixed") setFixing("done");
      return;
    }
    if (s === "Finding open") setOpenId("amount");
    if (s === "Dismissing") { setOpenId("key"); setDismissing("key"); setReason("Accepted risk"); setNote("Production logs redact objects. Tracked in SEC-114."); }
    if (s === "Dismissed") { setOpenId("key"); setStatus({ key: { dismissed: { reason: "Accepted risk", note: "Production logs redact objects. Tracked in SEC-114." } } }); }
    if (s === "Fix in review") { setOpenId("amount"); setStatus({ amount: { fix: FIX_PR } }); }
  };

  const startDismiss = (id: string) => { setDismissing(id); setReason("False positive"); setNote(""); };
  const cancelDismiss = () => { const id = dismissing; setDismissing(null); setFocusId(id); };
  const dismiss = () => {
    const id = dismissing!;
    setStatus((s) => ({ ...s, [id]: { dismissed: { reason, note } } }));
    setDismissing(null); setFocusId(id);
    setAnnounce(`Finding dismissed: ${reason}.`);
  };
  const reopen = (id: string) => { setStatus((s) => ({ ...s, [id]: {} })); setFocusId(id); setAnnounce("Finding reopened."); };
  const fix = (id: string) => { setStatus((s) => ({ ...s, [id]: { fix: FIX_PR } })); setFocusId(id); setAnnounce(`Draft pull request ${FIX_PR} opened with the fix.`); };

  const open = SECURITY.filter((f) => !status[f.id]?.dismissed);

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); reset(); } }}
      state={{ label: "State", options: STATES[place], value: state, onChange: setState }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn><code className="font-mono text-sm">{REVIEW_PROMPT}</code></UserTurn>
          <AgentTurn>
            {empty ? (
              <p className="text-sm leading-5">Reviewed {REVIEW_SCOPE}. No issues found.</p>
            ) : (
              <>
                <p className="text-sm leading-5">Reviewed {REVIEW_SCOPE}. Found {REVIEW.length} issues: {counts(REVIEW)}.</p>
                <FindingList label="Review findings" findings={REVIEW} openId={openId} onOpenChange={setOpenId} />
                {fixing === "none" && (
                  <div className="flex justify-end">
                    <Button type="button" size="sm" onClick={() => { setFixing("running"); setAnnounce("Fixing the findings."); window.requestAnimationFrame(() => fixTurn.current?.focus()); }}>Fix these</Button>
                  </div>
                )}
              </>
            )}
          </AgentTurn>
          {fixing !== "none" && !empty && (
            <>
              <UserTurn>Fix these findings.</UserTurn>
              {/* "Fix these" goes away when clicked; focus moves here and stays as the reply changes */}
              <div ref={fixTurn} tabIndex={-1} className="flex flex-col outline-none">
              <AgentTurn>
                {fixing === "running" ? (
                  <p className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-4" />Fixing payments/capture.ts…</p>
                ) : (
                  <>
                    <p className="text-sm leading-5">Fixed 2 findings and skipped 1. The 12 capture tests pass.</p>
                    <FindingList label="Findings after the fix" findings={REVIEW} openId={reportOpen} onOpenChange={setReportOpen} outcomes={REVIEW_OUTCOMES} />
                  </>
                )}
              </AgentTurn>
              </div>
            </>
          )}
        </>
      ) : (
        <Card asChild className="gap-0 py-0"><section aria-labelledby="sf-h">
          <div className="flex items-start gap-2 border-b px-4 py-3">
            <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p id="sf-h" className="text-sm font-semibold leading-5">Security findings</p>
              <p className="text-xs leading-4 text-muted-foreground">{SCAN.repo} · {SCAN.branch} @ {SCAN.commit} · scanned {SCAN.at}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 px-4 py-3">
            {empty ? (
              <p className="py-2 text-sm leading-5 text-muted-foreground">No open findings on {SCAN.branch}. The last scan finished at {SCAN.at}.</p>
            ) : (
              <>
                <p className="text-xs leading-4 text-muted-foreground">{open.length} open{open.length ? `: ${counts(open)}` : ""}{open.length < SECURITY.length ? ` · ${SECURITY.length - open.length} dismissed` : ""}</p>
                <FindingList
                  label="Security findings"
                  findings={SECURITY}
                  openId={openId}
                  onOpenChange={(id) => { setOpenId(id); if (dismissing && id !== dismissing) setDismissing(null); }}
                  item={(f) => {
                    const s = status[f.id] ?? {};
                    return {
                      focus: focusId === f.id,
                      muted: !!s.dismissed,
                      status: s.dismissed ? `Dismissed · ${s.dismissed.reason}` : s.fix ? `Fix in review · PR ${s.fix}` : undefined,
                      actions: s.dismissed ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                          <p className="text-xs leading-4 text-muted-foreground">Dismissed by you as {s.dismissed.reason.toLowerCase()}{s.dismissed.note ? `: ${s.dismissed.note}` : "."}</p>
                          <Button type="button" size="sm" variant="outline" onClick={() => reopen(f.id)}>Reopen</Button>
                        </div>
                      ) : s.fix ? (
                        <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Draft PR {s.fix} has the fix. A patch alone doesn&apos;t close it: the next scan rechecks it after merge.</p>
                      ) : dismissing === f.id ? (
                        <DismissForm reason={reason} note={note} onReason={setReason} onNote={setNote} onCancel={cancelDismiss} onDismiss={dismiss} />
                      ) : (
                        <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                          <Button type="button" size="sm" variant="ghost" onClick={() => startDismiss(f.id)}>Dismiss</Button>
                          <Button type="button" size="sm" onClick={() => fix(f.id)}>Fix</Button>
                        </div>
                      ),
                    };
                  }}
                />
              </>
            )}
          </div>
        </section></Card>
      )}
    </LiveStage>
  );
}
