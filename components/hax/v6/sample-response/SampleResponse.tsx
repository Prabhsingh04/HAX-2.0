"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Eye, FileCode, Lightbulb, LoaderCircle, Lock, Mail, PencilLine, Play,
  SkipForward, SlidersHorizontal, Terminal, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutPanel } from "../patterns/Composer";
import {
  JOBS, SHARED, THRESHOLDS, askedBecause, changes, following, sampleOf, statusOf, type Adj, type Job, type World,
} from "./model";

// Sample Response (shadcn/ui): before a batch job, the agent does ONE item and asks, as ChatGPT's and
// Claude's agent modes check in and as Codex does one file first. The sample says which item it is
// and why it stands for the rest. The person approves, or adjusts it (a message, or the Adjust panel's
// quick edits: tone, length, what to include) and gets a new version (‹ 2 / 2 ›). Approving runs the
// rest with visible progress, following the approved version; Send becomes Stop; items that don't fit
// the sample are skipped or flagged, never forced. Not Preview Output (a cheap render) or Draft Mode
// (an outline): the sample is one finished item, and it becomes the template.

export type Acts = {
  onApprove: () => void;
  onAdjust: (adj: Adj) => void;
  onMessage: (text: string) => void;
  onView: (i: number) => void;
  onStop: () => void;
  onResume: () => void;
  onSend: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The sample's body: the email as it would be sent, or the test file with its run. */
function SampleBody({ job, adj }: { job: Job; adj: Adj }) {
  const s = sampleOf(job, adj);
  if (job.id === "emails") {
    return (
      <div data-sample-body className="flex flex-col gap-2 px-3 py-2.5 text-sm leading-6">
        <p className="font-medium">{s.title}</p>
        {s.lines.map((l, i) => <p key={i}>{l}</p>)}
      </div>
    );
  }
  return (
    <div data-sample-body className="flex flex-col">
      <p className="flex items-center gap-1.5 border-b px-3 py-1.5 font-mono text-xs leading-4 text-muted-foreground"><FileCode aria-hidden className="size-3.5" />{s.title}<span className="ml-auto text-[11px]">new file</span></p>
      <pre aria-label={s.title} tabIndex={0} className="overflow-auto bg-muted/40 px-3 py-2.5 font-mono text-[11px] leading-5">{s.lines.join("\n")}</pre>
      <p className="flex items-center gap-1.5 border-t px-3 py-1.5 font-mono text-[11px] leading-4"><CircleCheck aria-hidden className="size-3.5 shrink-0" />{s.result}</p>
    </div>
  );
}

/** Adjust: quick edits to the sample (one choice per row, and what to include), then rewrite it. */
function AdjustPanel({ job, current, a, box }: { job: Job; current: Adj; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<Adj>(current);
  const uid = useId();
  const same = p.a === current.a && p.b === current.b && p.include.length === current.include.length && p.include.every((x) => current.include.includes(x));
  const row = (r: Job["rowA"], value: string, set: (v: string) => void) => (
    <div className="flex flex-col gap-1.5">
      <span id={`${uid}-${r.id}`} className={quiet}>{r.label}</span>
      <ToggleGroup type="single" value={value} onValueChange={(v) => v && set(v)} aria-labelledby={`${uid}-${r.id}`} className="h-auto flex-wrap">
        {r.options.map((o) => <ToggleGroupItem key={o.id} value={o.id} data-adjust={o.id} className="px-2.5">{o.label}</ToggleGroupItem>)}
      </ToggleGroup>
    </div>
  );
  return (
    <FlyoutPanel open={open} onOpenChange={(o) => { if (o) setP(current); setOpen(o); }} box={box} width={320} label="Adjust the sample" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="outline" data-action="adjust"><SlidersHorizontal aria-hidden />Adjust</Button>}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (!same) { setOpen(false); a.onAdjust(p); } }}>
        <p className="text-sm font-medium leading-5">Adjust the sample</p>
        {row(job.rowA, p.a, (v) => setP({ ...p, a: v }))}
        {row(job.rowB, p.b, (v) => setP({ ...p, b: v }))}
        <fieldset className="flex flex-col gap-2">
          <legend className={cn(quiet, "mb-1.5")}>Include</legend>
          {job.include.map((i) => (
            <label key={i.id} htmlFor={`${uid}-${i.id}`} className="flex cursor-pointer items-center gap-2.5 text-sm leading-5">
              <Checkbox id={`${uid}-${i.id}`} data-include={i.id} checked={p.include.includes(i.id)}
                onCheckedChange={(v) => setP({ ...p, include: v ? [...p.include, i.id] : p.include.filter((x) => x !== i.id) })} />
              {i.label}
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-1.5 border-t pt-3">
          <Button type="submit" size="sm" data-action="rewrite" disabled={same}>Rewrite the sample</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </FlyoutPanel>
  );
}

/** The sample: which item, why it stands for the rest, the item itself, and the question. */
function SampleCard({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const job = JOBS[w.job];
  const n = w.versions.length;
  const v = w.versions[w.view];
  const diff = w.view > 0 ? changes(job, w.versions[w.view - 1].adj, v.adj) : [];
  const rest = job.total - 1;
  return (
    <section data-sample tabIndex={-1} aria-label={`Sample: ${job.sampled}, version ${w.view + 1} of ${n}`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        {job.id === "emails" ? <Mail aria-hidden className="size-4 shrink-0" /> : <Terminal aria-hidden className="size-4 shrink-0" />}
        <span className="min-w-0 truncate text-sm font-medium leading-5">{job.sampled}</span>
        <Badge variant="secondary" className="shrink-0">Sample · 1 of {job.total}</Badge>
        {n > 1 && (
          <span role="group" aria-label="Versions" className="ml-auto flex shrink-0 items-center gap-0.5">
            <Button type="button" size="icon-xs" variant="ghost" aria-label="Previous version" data-action="prev" aria-disabled={w.view === 0} className="aria-disabled:opacity-40" onClick={() => w.view > 0 && a.onView(w.view - 1)}><ChevronLeft aria-hidden /></Button>
            <span data-version className="text-xs tabular-nums leading-4 text-muted-foreground">{w.view + 1} / {n}</span>
            <Button type="button" size="icon-xs" variant="ghost" aria-label="Next version" data-action="next" aria-disabled={w.view === n - 1} className="aria-disabled:opacity-40" onClick={() => w.view < n - 1 && a.onView(w.view + 1)}><ChevronRight aria-hidden /></Button>
          </span>
        )}
      </div>
      <p data-why className="flex items-start gap-1.5 border-b bg-muted/30 px-3 py-2 text-xs leading-4">
        <Lightbulb aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium">Why this one:</span> {job.why}</span>
      </p>
      <SampleBody job={job} adj={v.adj} />
      {w.settings.showChanges && w.view > 0 && (diff.length || v.note) && (
        <p data-changed className="flex items-start gap-1.5 border-t px-3 py-2 text-xs leading-4">
          <PencilIcon /><span>Changed from version {w.view}: {[...diff, ...(v.note ? [`noted “${v.note}” for all ${job.total}`] : [])].join(" · ")}</span>
        </p>
      )}
      <div className="flex flex-col gap-2 border-t px-3 py-2.5">
        <p className="text-sm font-medium leading-5">{job.question}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" data-action="approve" onClick={a.onApprove}>
            <Play aria-hidden />{job.id === "emails" ? `Write the other ${rest}` : `Do the other ${rest}`}{n > 1 ? ` like version ${w.view + 1}` : ""}
          </Button>
          <AdjustPanel job={job} current={v.adj} a={a} box={box} />
        </div>
        <p className={quiet}>Or say what to change below. {askedBecause(job, w.settings.threshold)}</p>
      </div>
    </section>
  );
}

const PencilIcon = () => <PencilLine aria-hidden className="mt-px size-3.5 shrink-0" />;

/** Once approved, the sample folds to one line; it can be opened again. */
function ApprovedSample({ w }: { w: World }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const job = JOBS[w.job];
  const ap = w.approved ?? 0;
  return (
    <div data-approved-sample className="flex flex-col overflow-hidden rounded-xl border">
      <button type="button" aria-expanded={open} aria-controls={id} data-action="show-sample" onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-2 text-left text-sm leading-5 hover:bg-muted/50">
        <CircleCheck aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 truncate"><span className="font-medium">Approved sample</span> · {job.sampled}{w.versions.length > 1 ? ` · version ${ap + 1}` : ""}</span>
        <ChevronDown aria-hidden className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <div id={id} className="border-t"><SampleBody job={job} adj={w.versions[ap].adj} /></div>}
    </div>
  );
}

const verb = (job: Job) => (job.id === "emails" ? "Writing" : "Adding tests to");

/** The rest of the batch: how far it is, what it follows, and the last few items. */
function Run({ w, a }: { w: World; a: Acts }) {
  const job = JOBS[w.job];
  const rest = job.rest.length;
  const f = following(job, w.versions, w.approved ?? 0);
  const recent = job.rest.slice(Math.max(0, w.done - 3), w.done);
  const now = w.phase === "running" ? job.rest[w.done] : undefined;
  const pct = Math.round(((w.done + 1) / job.total) * 100);
  const doneItems = w.done + 1; // the sample counts as done
  return (
    <section data-progress tabIndex={-1} aria-label="Batch progress" className="flex flex-col gap-2.5 rounded-xl border px-3 py-2.5 outline-offset-2">
      <div className="flex items-center gap-2">
        {w.phase === "running" ? <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" /> : <CircleAlert aria-hidden className="size-4 shrink-0" />}
        <p className="text-sm font-medium leading-5">
          {w.phase === "running" ? `${verb(job)} ${job.unit[1]}: ${doneItems} of ${job.total}` : `Stopped at ${doneItems} of ${job.total}`}
        </p>
        <span className="ml-auto text-xs tabular-nums leading-4 text-muted-foreground">{pct}%</span>
      </div>
      <Progress value={pct} aria-label={`${doneItems} of ${job.total} ${job.unit[1]}`} />
      <p className={quiet}>Following the approved sample{f.length ? `: ${f.join(" · ")}` : ", as first written"}.</p>
      <ul aria-label="Latest" className="flex flex-col gap-1">
        {recent.map((r) => <Item key={r} job={job} name={r} />)}
        {now && <li className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><LoaderCircle aria-hidden className="size-3.5 animate-spin" />{now}</li>}
      </ul>
      {w.phase === "stopped" && (
        <div data-stopped tabIndex={-1} className="flex flex-wrap items-center gap-2 border-t pt-2.5 outline-offset-2">
          <p className="text-sm leading-5">{doneItems} {job.unit[1]} done and kept{job.id === "emails" ? "; nothing was sent" : ""}. {rest - w.done} left.</p>
          <Button type="button" size="sm" variant="outline" data-action="resume" className="ml-auto" onClick={a.onResume}><Play aria-hidden />Resume</Button>
        </div>
      )}
    </section>
  );
}

function Item({ job, name }: { job: Job; name: string }) {
  const s = statusOf(job, name);
  return (
    <li className="flex items-start gap-1.5 text-xs leading-4">
      {s === "done" ? <Check aria-hidden className="mt-px size-3.5 shrink-0 text-muted-foreground" /> : s === "skipped" ? <SkipForward aria-hidden className="mt-px size-3.5 shrink-0" /> : <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />}
      <span className={s === "done" ? "text-muted-foreground" : ""}>{name}{s !== "done" && <> · {s === "skipped" ? "Skipped" : "Flagged"}: {job.odd[name].why}</>}</span>
    </li>
  );
}

/** Done: what was made, where it is, and the items that didn't fit the sample. */
function Done({ w }: { w: World }) {
  const job = JOBS[w.job];
  const odd = Object.keys(job.odd);
  const made = job.total - odd.filter((k) => job.odd[k].kind === "skipped").length;
  return (
    <section data-done tabIndex={-1} aria-label="Batch done" className="flex flex-col gap-2.5 rounded-xl border px-3 py-2.5 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5"><CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />{job.doneText(made)}</p>
      <Progress value={100} aria-label={`${job.total} of ${job.total} ${job.unit[1]}`} />
      <div className="flex flex-col gap-1">
        <p className={quiet}>Didn&apos;t fit the sample ({odd.length}):</p>
        <ul aria-label="Didn't fit the sample" className="flex flex-col gap-1">{odd.map((k) => <Item key={k} job={job} name={k} />)}</ul>
      </div>
      <p className={cn(quiet, "border-t pt-2.5")}>{job.where}{w.settings.notify ? " · Atlas sent you a notification" : ""}</p>
    </section>
  );
}

/** Chat: the ask, the sample (or, once approved, the run), and the prompt box. */
export function SampleResponseChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const job = JOBS[w.job];
  const running = w.phase === "running";
  const last = w.versions[w.versions.length - 1];
  const notes = w.versions.filter((v) => v.said);
  const intro = w.versions.length === 1 ? job.intro
    : last.note
      ? `I'll keep that as an instruction for all ${job.total}; it doesn't change this sample. Here it is as version ${w.versions.length}.`
      : !changes(job, w.versions[w.versions.length - 2].adj, last.adj).length
        ? `The sample already does that. Here it is again as version ${w.versions.length}.`
        : `Here's the sample with your changes, as version ${w.versions.length}.`;
  return (
    <div ref={frame} data-pattern="sample-response" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        {job.id === "tests" && <span className={cn(quiet, "ml-auto font-mono")}>acme/pricing</span>}
      </div>
      <ChatShell minHeight={w.phase === "sample" ? 420 : 240}
        composer={
          <div className="flex flex-col gap-2">
            {w.phase === "sample" && w.versions.length === 1 && (
              <Button type="button" size="sm" variant="outline" data-suggestion className="w-fit max-w-full self-end rounded-full font-normal" onClick={() => a.onMessage(job.suggestion)}>
                <span className="truncate">{job.suggestion}</span>
              </Button>
            )}
            <Composer box={box} value={text} onChange={setText}
              canSend={running ? false : undefined}
              busy={running} onStop={a.onStop} stopLabel="Stop the batch"
              onSend={() => { const t = text.trim(); setText(""); if (w.phase === "sample") a.onMessage(t); else a.onSend(t); }}
              placeholder={w.phase === "sample" ? job.placeholder : running ? "Atlas is working through the batch" : "Reply to Atlas"} />
          </div>
        }>
        <User>{job.ask}</User>
        {notes.map((v, i) => <User key={i}>{v.said}</User>)}
        {w.phase === "sample" ? (
          <>
            <p className="text-sm leading-6">{intro}</p>
            <SampleCard w={w} a={a} box={frame} />
          </>
        ) : (
          <>
            <ApprovedSample w={w} />
            {w.phase === "done" ? <Done w={w} /> : <Run w={w} a={a} />}
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the team channel, where others see the batch, the approved sample and its progress. */
export function SampleResponseShared({ w, onFollow, onOpen }: { w: World; onFollow: () => void; onOpen: () => void }) {
  const uid = useId();
  const job = JOBS[w.job];
  const ch = SHARED[w.job];
  const done = w.phase === "done" ? job.total : w.done + 1;
  const what = job.id === "emails" ? `${job.total} renewal emails` : `tests for ${job.total} modules in acme/pricing`;
  return (
    <Card size="sm" data-pattern="sample-response" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{ch.channel} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{ch.people} people · you&apos;re Jordan Lee</p>
      </div>
      <div data-shared-status className="flex flex-col gap-2 rounded-xl border px-3 py-2.5">
        <p className="text-sm leading-5">
          {w.phase === "sample" && <>Maya is checking a sample before Atlas does {what}. Nothing else is done yet.</>}
          {w.phase === "running" && <>Atlas is doing {what} for Maya, following the sample she approved: {done} of {job.total}.</>}
          {w.phase === "stopped" && <>Maya stopped the batch at {done} of {job.total}. What&apos;s done is kept.</>}
          {w.phase === "done" && <>Atlas finished Maya&apos;s batch ({what}), following the sample she approved. {Object.keys(job.odd).length === 1 ? "1 item didn't fit and is" : `${Object.keys(job.odd).length} items didn't fit and are`} marked for her.</>}
        </p>
        {w.phase !== "sample" && <Progress value={Math.round((done / job.total) * 100)} aria-label={`${done} of ${job.total}`} />}
        {w.approved !== null && (
          <div className="flex flex-col gap-2">
            <button type="button" aria-expanded={w.shared.open} aria-controls={`${uid}-s`} data-action="shared-sample" onClick={onOpen}
              className="flex w-fit items-center gap-0.5 text-xs leading-4 text-muted-foreground underline-offset-2 hover:underline">
              See the approved sample<ChevronDown aria-hidden className={cn("size-3 transition-transform", w.shared.open && "rotate-180")} />
            </button>
            {w.shared.open && <div id={`${uid}-s`} className="overflow-hidden rounded-lg border"><SampleBody job={job} adj={w.versions[w.approved].adj} /></div>}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can change the sample or stop it.</span>
        {w.phase !== "done" && (
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-follow" aria-pressed={w.shared.follow} onClick={onFollow}>
            {w.shared.follow ? <><Check aria-hidden />You&apos;ll be told when it&apos;s done</> : <><Eye aria-hidden />Tell me when it&apos;s done</>}
          </Button>
        )}
      </div>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: when a sample comes first, whether versions say what changed, and the finish note. */
export function SampleResponseSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="sample-response" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Samples before batch jobs</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-t`} className="text-sm leading-5">Show me one finished item first for</p>
        <RadioGroup value={w.settings.threshold} onValueChange={(v) => onSet({ threshold: v as World["settings"]["threshold"] })} aria-labelledby={`${uid}-t`} className="gap-2">
          {THRESHOLDS.map((t) => (
            <label key={t.id} htmlFor={`${uid}-${t.id}`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-${t.id}`} value={t.id} data-setting={`threshold-${t.id}`} /><span className="text-sm leading-5">{t.label}</span></label>
          ))}
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-c`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say what changed between versions</span><span className={quiet}>A line under a revised sample, like &ldquo;Length: shorter&rdquo;.</span></span>
        <Switch id={`${uid}-c`} data-setting="changes" checked={w.settings.showChanges} onCheckedChange={(v) => onSet({ showChanges: v })} />
      </label>
      <label htmlFor={`${uid}-n`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Tell me when a batch finishes</span><span className={quiet}>A notification, with the items that didn&apos;t fit the sample.</span></span>
        <Switch id={`${uid}-n`} data-setting="notify" checked={w.settings.notify} onCheckedChange={(v) => onSet({ notify: v })} />
      </label>
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Items that don&apos;t fit the sample</span><span className={quiet}>Skipped or flagged for you, never forced into its shape.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Emails are written as drafts; nothing is sent until you send it.</p>
    </Card>
  );
}
