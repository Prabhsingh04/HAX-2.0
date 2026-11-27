"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Activity, ArrowRight, ChevronDown, CircleAlert, CircleCheck, CircleDashed, CircleHelp, CircleX, Clock, FileSearch, FileWarning, LoaderCircle, MessageSquareReply, PencilLine, ShieldCheck, WifiOff, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import {
  ACTORS, KIND_LABEL, agentMessage, byId, correctionOf, current, digest, hhmm, linkedFrom, openItems, openQuestion, span, stamp, statuses, valid,
  type Action, type Event, type Run, type Tone,
} from "./model";

// Activity Record in shadcn/ui, from the Figma kit (shadcn ui kit, "Timeline (HAX)" and
// "Source Attribution (HAX)"): Card - Nova → ui/card, Timeline Item → EventRow (status icon on
// a rail, chevron disclosure, bold title, muted meta, description), Badge → ui/badge,
// Button - Nova → ui/button, Input/Textarea → ui/input, ui/textarea, Alert - Nova → ui/alert.

export const MODES = ["Live progress", "Event timeline", "Return digest"] as const;
export type Mode = (typeof MODES)[number];
type Layout = "chat" | "page";

const Spin = ({ className }: { className?: string }) => <LoaderCircle aria-hidden className={cn("motion-safe:animate-spin", className)} />;
const TONE: Record<Tone, string> = { neutral: "bg-muted-foreground", ok: "bg-[color:var(--success)]", warn: "bg-[color:var(--warning)]", bad: "bg-destructive" };

function EventIcon({ e }: { e: Event }) {
  const c = "size-4";
  if (e.kind === "action") {
    if (e.status === "running") return <Spin className={c} />;
    if (e.status === "failed") return <CircleX aria-hidden className={cn(c, "text-destructive")} />;
    if (e.status === "planned") return <CircleDashed aria-hidden className={c} />;
    return <CircleCheck aria-hidden className={c} />;
  }
  if (e.kind === "signal") return <Activity aria-hidden className={c} />;
  if (e.kind === "assumption") return <CircleDashed aria-hidden className={c} />;
  if (e.kind === "result") return <CircleCheck aria-hidden className={c} />;
  if (e.kind === "question") return <CircleHelp aria-hidden className={cn(c, e.status === "open" && "text-[color:var(--warning)]")} />;
  if (e.kind === "answer") return <MessageSquareReply aria-hidden className={c} />;
  return <PencilLine aria-hidden className={c} />;
}

/** The label that keeps an assumption apart from an observation, an action from its result. */
function kindNote(e: Event, r: Run) {
  if (e.kind === "assumption") return correctionOf(r, e.id) ? "Assumption · corrected" : "Assumption · not confirmed";
  if (e.kind === "result") return "Result · measured";
  if (e.kind === "signal") return "Signal · observed";
  if (e.kind === "action") return `Action · ${e.status === "planned" ? "planned" : e.status === "running" ? "running" : e.status === "failed" ? "failed" : "completed"}`;
  if (e.kind === "question") return `Question · ${e.status === "open" ? "open" : "answered"}`;
  if (e.kind === "correction") return `Correction · ${e.impact?.toLowerCase()}`;
  return "Answer · recorded";
}
const kindTone = (e: Event, r: Run) =>
  e.kind === "action" && e.status === "failed" ? "text-destructive"
  : (e.kind === "question" && e.status === "open") || (e.kind === "assumption" && !correctionOf(r, e.id)) || e.needsReview ? "text-[color:var(--warning)]"
  : "text-muted-foreground";

export function StatusLine({ run }: { run: Run }) {
  const s = statuses(run);
  return (
    <ul aria-label="Status" className="flex flex-wrap gap-x-4 gap-y-1">
      {[s.service, s.execution, s.review].map(([label, tone]) => (
        <li key={label} className="flex items-center gap-1.5 text-xs font-medium leading-4">
          <span aria-hidden className={cn("size-2 shrink-0 rounded-full", TONE[tone])} />{label}
        </li>
      ))}
    </ul>
  );
}

export function AnswerForm({ run, dispatch, draft, setDraft }: { run: Run; dispatch: (a: Action) => void; draft: string; setDraft: (v: string) => void }) {
  const id = useId();
  const q = openQuestion(run);
  const sending = run.submit.state === "submitting";
  if (!q) return null;
  const send = () => dispatch({ type: "submitAnswer", value: draft });
  return (
    <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); send(); }} aria-busy={sending}>
      <label htmlFor={id} className="text-sm font-medium leading-5">{q.title}</label>
      <div className="flex flex-wrap gap-2">
        <Input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} readOnly={sending} placeholder="Team name, e.g. SRE platform team" className="h-8 min-w-[180px] flex-1 text-sm" aria-describedby={`${id}-hint`} />
        <Button type="submit" size="sm" disabled={!valid(draft) || sending}>{sending ? <><Spin />Sending…</> : run.submit.state === "failed" ? "Retry" : "Send answer"}</Button>
      </div>
      <p id={`${id}-hint`} className="text-xs leading-4 text-muted-foreground">Naming the owner doesn&apos;t sign off the postmortem; their sign-off stays open.</p>
      {run.submit.state === "failed" && (
        <Alert variant="destructive"><CircleAlert aria-hidden /><AlertTitle>Answer not saved</AlertTitle><AlertDescription>{run.submit.error}</AlertDescription></Alert>
      )}
    </form>
  );
}

function CorrectionForm({ e, dispatch, onDone }: { e: Event; dispatch: (a: Action) => void; onDone: () => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const [effect, setEffect] = useState<"changes-work" | "review-only">("changes-work");
  const ok = text.trim().length >= 5;
  return (
    <form className="flex flex-col gap-2 rounded-md border bg-background p-3" onSubmit={(ev) => { ev.preventDefault(); if (!ok) return; dispatch({ type: "correct", event: e.id, text, effect }); onDone(); }}>
      <label htmlFor={id} className="text-sm font-medium leading-5">What is actually the case?</label>
      <Textarea id={id} value={text} onChange={(ev) => setText(ev.target.value)} rows={2} placeholder="e.g. A configuration change on edge-router-7 caused the errors" className="min-h-16 text-sm" />
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-medium leading-4 text-muted-foreground">What should the correction do?</legend>
        {([["changes-work", "Change the agent's next steps"], ["review-only", "Record it and flag affected actions for review"]] as const).map(([v, l]) => (
          <label key={v} className="flex items-center gap-2 text-sm leading-5">
            <input type="radio" name={`${id}-effect`} value={v} checked={effect === v} onChange={() => setEffect(v)} className="size-4 accent-[var(--primary)]" />{l}
          </label>
        ))}
      </fieldset>
      <p className="text-xs leading-4 text-muted-foreground">The original assumption stays in the record; your correction is added and linked to it.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!ok}>Record correction</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function AnsweredNote({ run, e }: { run: Run; e: Event }) {
  const ans = linkedFrom(run, e.id).find((x) => x.kind === "answer");
  if (!ans) return null;
  return (
    <p className="flex items-start gap-1.5 rounded-md bg-muted px-3 py-2 text-sm leading-5 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0">
      <CircleCheck aria-hidden />
      <span>Answered by {ACTORS[ans.actor].name} at {stamp(ans.t)}: <strong className="font-semibold">{run.owner}</strong>. Their sign-off on the postmortem is still open.</span>
    </p>
  );
}

type Nav = { goTo: (id: number) => void; openEvidence: (id: string, from: HTMLElement) => void };
const REVERSE: Record<string, string> = { "result of": "result", corrects: "corrected by", answers: "answered by", "based on": "used by", "follows up": "followed up by" };

function EvidenceButtons({ e, run, nav }: { e: Event; run: Run; nav: Nav }) {
  if (!e.evidence?.length) return <p className="text-sm leading-5 text-muted-foreground">{e.status === "running" ? "Evidence is attached when the action finishes." : "No evidence attached to this event."}</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {e.evidence.map((id) => {
        const ev = run.evidence[id];
        return (
          <li key={id}>
            <Button type="button" variant="outline" size="sm" className="h-7 rounded-full px-2.5 text-xs" onClick={(x) => nav.openEvidence(id, x.currentTarget)}>
              {ev.unavailable ? <FileWarning aria-hidden /> : <FileSearch aria-hidden />}{ev.title}{ev.unavailable ? " (not available)" : ""}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function EventDetails({ e, prev, run, dispatch, nav, draft, setDraft }: { e: Event; prev?: Event; run: Run; dispatch: (a: Action) => void; nav: Nav; draft: string; setDraft: (v: string) => void }) {
  const [correcting, setCorrecting] = useState(false);
  const actor = ACTORS[e.actor];
  const correction = e.kind === "assumption" ? correctionOf(run, e.id) : undefined;
  // both directions: what this event points at, and what points back at it
  const related = [
    ...(e.links ?? []).map((l) => ({ rel: l.rel as string, ev: byId(run, l.to) })),
    ...linkedFrom(run, e.id).map((x) => ({ rel: REVERSE[x.links!.find((l) => l.to === e.id)!.rel], ev: x })),
  ].filter((x) => x.ev);
  const row = (k: string, v: ReactNode) => <div className="grid gap-x-3 sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-xs leading-5 text-muted-foreground">{k}</dt><dd className="text-sm leading-5">{v}</dd></div>;
  return (
    <div className="flex flex-col gap-3 pt-2">
      <p className="text-sm leading-5">{e.detail}</p>
      {e.needsReview && <p className="flex items-start gap-1.5 text-sm leading-5 text-[color:var(--warning)] [&>svg]:mt-0.5 [&>svg]:size-4"><CircleAlert aria-hidden />{e.needsReview} Flagged for review; the action itself is unchanged.</p>}
      <dl className="flex flex-col gap-1.5">
        {row("Actor", `${actor.name} (${actor.role})`)}
        {row("Time", stamp(e.t))}
        {prev && row("Since previous event", span(e.t - prev.t))}
        {row("Resource", e.resource)}
        {e.status && row("Execution", e.status === "open" ? "Open" : e.status[0].toUpperCase() + e.status.slice(1))}
        {e.auth && row("Authorization", <span className="inline-flex items-start gap-1.5 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0"><ShieldCheck aria-hidden />{e.auth}</span>)}
        {e.impact && row("Effect", e.impact)}
        {row("Evidence", <EvidenceButtons e={e} run={run} nav={nav} />)}
        {related.length > 0 && row("Related", (
          <ul className="flex flex-col gap-1">
            {related.map(({ rel, ev }) => (
              <li key={`${rel}-${ev!.id}`}>
                <button type="button" onClick={() => nav.goTo(ev!.id)} className="inline-flex items-start gap-1 text-left text-sm leading-5 underline underline-offset-4 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0">
                  <ArrowRight aria-hidden /><span>{rel[0].toUpperCase() + rel.slice(1)}: {KIND_LABEL[ev!.kind]} at {hhmm(ev!.t)}, {ev!.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
      </dl>
      {e.kind === "assumption" && !correction && (correcting
        ? <CorrectionForm e={e} dispatch={dispatch} onDone={() => setCorrecting(false)} />
        : <div><Button type="button" variant="outline" size="sm" onClick={() => setCorrecting(true)}><PencilLine aria-hidden />Correct this assumption</Button></div>)}
      {e.kind === "assumption" && correction && (
        <p className="text-sm leading-5 text-muted-foreground">Corrected by {ACTORS[correction.actor].name} at {stamp(correction.t)}. The text above is the assumption as originally recorded.</p>
      )}
      {e.kind === "question" && e.status === "open" && <AnswerForm run={run} dispatch={dispatch} draft={draft} setDraft={setDraft} />}
      {e.kind === "question" && e.status === "answered" && <AnsweredNote run={run} e={e} />}
    </div>
  );
}

function EventRow({ e, prev, last, run, dispatch, open, toggle, nav, layout, draft, setDraft, isNew }: {
  e: Event; prev?: Event; last: boolean; run: Run; dispatch: (a: Action) => void; open: boolean; toggle: () => void; nav: Nav; layout: Layout; draft: string; setDraft: (v: string) => void; isNew: boolean;
}) {
  const panel = `ar-ev-${e.id}-panel`;
  const actor = ACTORS[e.actor];
  return (
    <li className={cn("relative grid grid-cols-[16px_minmax(0,1fr)] gap-x-3 py-3", layout === "page" && "sm:grid-cols-[16px_132px_minmax(0,1fr)]")}>
      {!last && <span aria-hidden className="absolute left-[7.5px] top-[34px] bottom-[-10px] w-px bg-border" />}
      <span className="relative mt-0.5 flex size-4 items-center justify-center bg-card [&>svg]:shrink-0">{<EventIcon e={e} />}</span>
      {layout === "page" && (
        <p className="hidden pt-px text-xs font-medium leading-5 sm:block">{actor.name}<span className="block font-normal text-muted-foreground">{actor.role}</span></p>
      )}
      <div className="min-w-0">
        <button id={`ar-ev-${e.id}`} type="button" aria-expanded={open} aria-controls={panel} onClick={toggle} className="-ml-1 flex w-full items-start gap-1.5 rounded-md px-1 text-left">
          <ChevronDown aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")} />
          <span className="text-sm font-semibold leading-5">{e.title}</span>
        </button>
        <p className="pl-[22px] text-xs leading-5 text-muted-foreground">
          <span className={cn("font-medium", kindTone(e, run))}>{kindNote(e, run)}</span>
          {" · "}{layout === "page" ? <span className="sm:hidden">{actor.name} · </span> : <>{actor.name} · </>}{hhmm(e.t)} UTC
          {isNew && <> · <span className="font-medium text-foreground">New since your last visit</span></>}
          {e.needsReview && <> · <span className="font-medium text-[color:var(--warning)]">Needs re-review</span></>}
        </p>
        <div id={panel} hidden={!open} className="pl-[22px]">
          {open && <EventDetails e={e} prev={prev} run={run} dispatch={dispatch} nav={nav} draft={draft} setDraft={setDraft} />}
        </div>
      </div>
    </li>
  );
}

function EvidenceDialog({ run, id, onClose }: { run: Run; id: string | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (id && !d.open) d.showModal();
    if (!id && d.open) d.close();
  }, [id]);
  const ev = id ? run.evidence[id] : null;
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} onCancel={onClose} className="m-auto w-[min(92vw,460px)] rounded-xl border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-black/40">
      {ev && (
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium leading-4 text-muted-foreground">Evidence · {ev.source}</p>
              <h3 id={titleId} className="text-base font-semibold leading-6">{ev.title}</h3>
            </div>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Close evidence" onClick={onClose}><X aria-hidden /></Button>
          </div>
          <Badge variant="outline" className="w-fit">Demo evidence · simulated, not a production record</Badge>
          {ev.unavailable ? (
            <Alert><FileWarning aria-hidden /><AlertTitle>Not available</AlertTitle><AlertDescription>{ev.unavailable}</AlertDescription></Alert>
          ) : (
            <dl className="flex flex-col divide-y rounded-md border">
              {ev.rows!.map(([k, v]) => (
                <div key={k} className="grid gap-x-3 px-3 py-2 sm:grid-cols-[140px_minmax(0,1fr)]"><dt className="text-xs leading-5 text-muted-foreground">{k}</dt><dd className="text-sm leading-5">{v}</dd></div>
              ))}
            </dl>
          )}
          {ev.capturedAt !== undefined && <p className="text-xs leading-4 text-muted-foreground">Captured {stamp(ev.capturedAt)}</p>}
        </div>
      )}
    </dialog>
  );
}

export type ActivityRecordProps = { run: Run; dispatch: (a: Action) => void; mode: Mode; setMode: (m: Mode) => void; layout: Layout; title?: string };

export function ActivityRecord({ run, dispatch, mode, setMode, layout }: ActivityRecordProps) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [details, setDetails] = useState(false);
  const [evidence, setEvidence] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [focusTo, setFocusTo] = useState<number | null>(null);
  const evFrom = useRef<HTMLElement | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const detailsId = useId();
  const base = useId();
  const items = openItems(run);
  const d = digest(run);
  const lastEvent = run.events[run.events.length - 1];

  // after a successful answer, clear the field; on failure the text stays for a retry
  const answered = run.owner;
  useEffect(() => { if (answered) setDraft(""); }, [answered]);
  // move focus to an event only when the person asked to go there
  useEffect(() => {
    if (focusTo === null) return;
    const el = document.getElementById(`ar-ev-${focusTo}`);
    if (el) { el.focus(); el.scrollIntoView({ block: "nearest" }); setFocusTo(null); }
  }, [focusTo, mode, open]);

  const nav: Nav = {
    goTo: (id) => { setMode("Event timeline"); setOpen((s) => new Set(s).add(id)); setFocusTo(id); },
    openEvidence: (id, from) => { evFrom.current = from; setEvidence(id); },
  };
  const closeEvidence = () => { setEvidence(null); evFrom.current?.focus(); };
  const toggle = (id: number) => () => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? (i + 1) % 3 : e.key === "ArrowLeft" ? (i + 2) % 3 : e.key === "Home" ? 0 : e.key === "End" ? 2 : -1;
    if (n < 0) return;
    e.preventDefault(); setMode(MODES[n]); tabs.current[n]?.focus();
  };

  const disconnected = run.feed === "disconnected" && (
    <Alert>
      <WifiOff aria-hidden />
      <AlertTitle>Live feed disconnected</AlertTitle>
      <AlertDescription>Showing the {run.events.length} events recorded up to {lastEvent ? `${hhmm(lastEvent.t)} UTC` : "now"}. Newer events may be missing until it reconnects.</AlertDescription>
    </Alert>
  );

  const cur = current(run);
  const live = (
    <div className="flex flex-col gap-4">
      <div className={cn("flex items-start gap-3 rounded-lg border p-3", cur.tone === "failed" && "border-destructive/40", cur.tone === "waiting" && "border-[color:var(--warning)]/40")}>
        <span className="mt-0.5 [&>svg]:size-4">
          {cur.tone === "running" ? <Spin /> : cur.tone === "failed" ? <CircleX aria-hidden className="text-destructive" /> : cur.tone === "waiting" ? <CircleHelp aria-hidden className="text-[color:var(--warning)]" /> : cur.tone === "done" ? <CircleCheck aria-hidden /> : <Clock aria-hidden />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium leading-4 text-muted-foreground">{cur.tone === "running" ? "Now" : cur.tone === "waiting" ? "Waiting" : cur.tone === "failed" ? "Failed" : cur.tone === "done" ? "Latest" : "Not started"}</p>
          <p className="text-sm font-semibold leading-5">{cur.label}</p>
          <p className="text-xs leading-4 text-muted-foreground">{lastEvent ? `Last update ${hhmm(run.now)} UTC${run.feed === "disconnected" ? " · feed disconnected, newer updates may be missing" : ""}` : "No events recorded yet. The first signal will appear here."}</p>
        </div>
      </div>
      {run.events.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Recent events</p>
          <ol className="flex flex-col">
            {run.events.slice(-3).map((e) => (
              <li key={e.id} className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-3 py-1.5">
                <span className="mt-0.5"><EventIcon e={e} /></span>
                <div className="min-w-0">
                  <button type="button" onClick={() => nav.goTo(e.id)} className="text-left text-sm leading-5 underline-offset-4 hover:underline"><span className="sr-only">Open in timeline: </span>{e.title}</button>
                  <p className="text-xs leading-4 text-muted-foreground"><span className={kindTone(e, run)}>{kindNote(e, run)}</span> · {ACTORS[e.actor].name} · {hhmm(e.t)} UTC</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setMode("Event timeline")}>Open full timeline ({run.events.length} events)</Button>
            {items.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => setMode("Return digest")}>{items.length} open {items.length === 1 ? "item" : "items"}</Button>}
          </div>
        </div>
      )}
    </div>
  );

  const timeline = run.events.length === 0 ? (
    <p className="text-sm leading-5 text-muted-foreground">No events recorded yet. Events appear here in the order they happen, each with who did it and when.</p>
  ) : (
    <div className="flex flex-col gap-2">
      <ol aria-label="Events, oldest first" className="flex flex-col divide-y">
        {run.events.map((e, i) => (
          <EventRow key={e.id} e={e} prev={run.events[i - 1]} last={i === run.events.length - 1} run={run} dispatch={dispatch} open={open.has(e.id)} toggle={toggle(e.id)} nav={nav} layout={layout} draft={draft} setDraft={setDraft} isNew={e.id > run.lastSeenEvent} />
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(new Set(run.events.map((e) => e.id)))}>Expand all</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(new Set())}>Collapse all</Button>
      </div>
    </div>
  );

  const digestView = (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold leading-5">Since you last looked at {hhmm(run.lastVisit)} UTC</p>
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {([["Time away", span(d.timeAway), `${hhmm(run.lastVisit)}–${hhmm(run.now)} UTC`], ["New events", String(d.since.length), d.since.length ? `of ${run.events.length} recorded` : "nothing new"], ["Run duration", d.first ? span(d.runDuration) : "—", d.first ? `first to last event, ${hhmm(d.first.t)}–${hhmm(d.last!.t)} UTC` : "no events yet"]] as const).map(([k, v, n]) => (
            <div key={k} className="rounded-md bg-muted px-3 py-2"><dt className="text-xs leading-4 text-muted-foreground">{k}</dt><dd className="text-base font-semibold leading-6">{v}</dd><dd className="text-xs leading-4 text-muted-foreground">{n}</dd></div>
          ))}
        </dl>
      </div>
      <section aria-labelledby={`${base}-chg`} className="flex flex-col gap-1">
        <h4 id={`${base}-chg`} className="text-xs font-medium leading-4 text-muted-foreground">What changed</h4>
        {d.changes.length ? <ul className="list-disc pl-5 text-sm leading-6">{d.changes.map((c) => <li key={c}>{c}</li>)}</ul> : <p className="text-sm leading-5 text-muted-foreground">Nothing has changed yet.</p>}
      </section>
      <section aria-labelledby={`${base}-act`} className="flex flex-col gap-1">
        <h4 id={`${base}-act`} className="text-xs font-medium leading-4 text-muted-foreground">Consequential actions</h4>
        {d.consequential.length ? (
          <ul className="flex flex-col gap-2">
            {d.consequential.map((e) => (
              <li key={e.id} className="rounded-md border px-3 py-2">
                <button type="button" onClick={() => nav.goTo(e.id)} className="text-left text-sm font-medium leading-5 underline-offset-4 hover:underline">{e.title}</button>
                <p className="text-xs leading-4 text-muted-foreground">{ACTORS[e.actor].name} · {hhmm(e.t)} UTC · <span className={kindTone(e, run)}>{kindNote(e, run)}</span>{e.auth ? ` · ${e.auth}` : ""}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm leading-5 text-muted-foreground">No actions taken yet.</p>}
      </section>
      <section aria-labelledby={`${base}-att`} className="flex flex-col gap-2">
        <h4 id={`${base}-att`} className="text-xs font-medium leading-4 text-muted-foreground">Needs attention ({items.length})</h4>
        {items.length === 0 ? <p className="text-sm leading-5 text-muted-foreground">Nothing is waiting on you.</p> : (
          <ul className="flex flex-col gap-2">
            {items.map((it) => (
              <li key={it.id} className="rounded-md border px-3 py-2">
                <p className="text-sm font-medium leading-5">{it.title}</p>
                <p className="text-xs leading-4 text-muted-foreground">{it.detail}</p>
                {it.kind === "question" && <div className="pt-2"><AnswerForm run={run} dispatch={dispatch} draft={draft} setDraft={setDraft} /></div>}
                {it.kind !== "question" && it.event !== undefined && <button type="button" onClick={() => nav.goTo(it.event!)} className="mt-1 text-xs font-medium leading-4 underline underline-offset-4">Open in timeline</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <div><Button type="button" size="sm" onClick={() => { const first = d.since[0] ?? run.events[0]; setMode("Event timeline"); if (first) setFocusTo(first.id); }}>Open full timeline<ArrowRight aria-hidden /></Button></div>
    </div>
  );

  return (
    <Card className="gap-0 overflow-hidden py-0" role="region" aria-label={`Activity record, ${run.incident}`}>
      <div className="flex flex-col gap-3 border-b px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-5">Activity record · {run.incident}</p>
            <p className="text-xs leading-4 text-muted-foreground">{run.resource} · {run.run} · times in UTC</p>
          </div>
          <Button type="button" variant="ghost" size="sm" aria-expanded={details} aria-controls={detailsId} onClick={() => setDetails((x) => !x)}>
            {details ? "Hide record details" : "Record details"}<ChevronDown aria-hidden className={cn("motion-safe:transition-transform", details && "rotate-180")} />
          </Button>
        </div>
        <StatusLine run={run} />
        <div id={detailsId} hidden={!details}>
          {details && (
            <dl className="grid gap-x-4 gap-y-1.5 rounded-md bg-muted p-3 sm:grid-cols-2">
              {([
                ["Incident", `${run.incident} · ${run.run}`], ["Resource", run.resource], ["Timezone", "UTC (all times)"],
                ["First event", d.first ? stamp(d.first.t) : "None yet"], ["Last event", d.last ? stamp(d.last.t) : "None yet"],
                ["Run duration", d.first ? `${span(d.runDuration)} (first to last event)` : "—"], ["Events", String(run.events.length)],
                ["Actors", [...new Set(run.events.map((e) => ACTORS[e.actor].name))].join(", ") || "—"],
                ["Open items", String(items.length)], ["Feed", run.feed === "live" ? "Live" : "Disconnected"],
              ] as const).map(([k, v]) => <div key={k}><dt className="text-xs leading-4 text-muted-foreground">{k}</dt><dd className="text-sm leading-5">{v}</dd></div>)}
            </dl>
          )}
        </div>
        <div role="tablist" aria-label="How much to show" className="flex w-fit flex-wrap gap-1 rounded-lg bg-muted p-[3px]">
          {MODES.map((m, i) => (
            <button key={m} ref={(el) => { tabs.current[i] = el; }} id={`${base}-tab-${i}`} type="button" role="tab" aria-selected={mode === m} aria-controls={`${base}-panel`} tabIndex={mode === m ? 0 : -1} onClick={() => setMode(m)} onKeyDown={(e) => onTabKey(e, i)}
              className={cn("rounded-md px-2.5 py-1 text-xs font-medium leading-5 transition-colors", mode === m ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{m}</button>
          ))}
        </div>
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${MODES.indexOf(mode)}`} className="flex flex-col gap-3 px-4 py-4">
        {disconnected}
        {mode === "Live progress" ? live : mode === "Event timeline" ? timeline : digestView}
      </div>
      <EvidenceDialog run={run} id={evidence} onClose={closeEvidence} />
    </Card>
  );
}

export { agentMessage };
