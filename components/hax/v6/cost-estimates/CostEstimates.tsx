"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Activity, Check, ChevronDown, CircleAlert, Clock, FileText, LoaderCircle, Lock, Play, Settings, SlidersHorizontal, Square,
  Telescope, Terminal, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK, DRIVERS, MODELS, MORE, PLAN, REPORT, SAMPLE_DOING, SCOPES, STEPS, TEAM, actualOf, estimateOf, modelLabel, pct,
  pctRange, range, scopeLabel, usedOf, type Estimate, type Model, type Range, type Scope, type World,
} from "./model";

// Cost Estimates (shadcn/ui): what a long job will take, said before it starts, as ChatGPT's deep
// research, Claude's and ChatGPT's usage meters, Claude Code's /cost and Codex's task credits do.
//   · Before: how long, how much of the weekly limit (and a deep research run), what drives it, always
//     as a range; cheaper ways to do it in the Change menu, each with its own estimate; Start or Change.
//   · During: "used so far" against the estimate; a pause at the top of the range, if Settings says so.
//   · After: the actual next to the estimate, and the meter in the prompt box updated.

export type Acts = {
  onStart: () => void;
  onScope: (s: Scope) => void;
  onModel: (m: Model) => void;
  onStop: () => void;
  onResume: () => void;
  onKeep: () => void;
  onWrap: () => void;
  onExtend: () => void;
  onSend: () => void;
  onSettings: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const runsLeft = PLAN.runsTotal - PLAN.runsUsed;

/** The weekly limit used now, as the meter in the prompt box shows it. */
export function weeklyNow(w: World) {
  const e = estimateOf(w.scope, w.model);
  const add = w.phase === "running" || w.phase === "stopped" || w.phase === "over" ? usedOf(e, w).usage
    : w.phase === "done" ? actualOf(e, w.finish).usage : 0;
  return PLAN.weeklyUsed + add;
}
export const runsUsedNow = (w: World) => PLAN.runsUsed + (w.phase !== "estimate" && estimateOf(w.scope, w.model).runs ? 1 : 0);

/** A meter: what's used (dark), what this run has used (colour), and the estimate's range (light band). */
function Meter({ base = 0, used = 0, band, max = 100, className }: { base?: number; used?: number; band?: Range; max?: number; className?: string }) {
  const p = (n: number) => `${Math.max(0, Math.min(100, (n / max) * 100))}%`;
  return (
    <div aria-hidden className={cn("relative h-2 w-full overflow-hidden rounded-full bg-muted", className)}>
      {base > 0 && <div className="absolute inset-y-0 left-0 bg-foreground/40" style={{ width: p(base) }} />}
      {band && <div data-band className="absolute inset-y-0 bg-primary/15" style={{ left: p(base), width: p(band[1]) }} />}
      {band && <div className="absolute inset-y-0 bg-primary/30" style={{ left: p(base + band[0]), width: p(band[1] - band[0]) }} />}
      {used > 0 && <div className="absolute inset-y-0 bg-primary" style={{ left: p(base), width: p(used) }} />}
    </div>
  );
}

/** Usage, in the prompt box: the plan's meters and this run, as Claude and ChatGPT show them. */
function UsagePanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const now = weeklyNow(w);
  const e = estimateOf(w.scope, w.model);
  const live = w.phase === "running" || w.phase === "over" || w.phase === "stopped";
  const run = usedOf(e, w).usage;
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} width={300} label="Usage" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="usage" aria-label={`Usage: ${Math.round(now)}% of your weekly limit used`} className={toolClass}><Activity aria-hidden />{Math.round(now)}%</Button>}>
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium leading-5">Usage</p>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between text-sm leading-5"><span>Weekly limit</span><span className="tabular-nums">{Math.round(now)}% used</span></div>
          <Meter base={PLAN.weeklyUsed} used={now - PLAN.weeklyUsed} />
          <p className={quiet}>Resets {PLAN.resets}.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between text-sm leading-5"><span>Deep research</span><span className="tabular-nums">{runsUsedNow(w)} of {PLAN.runsTotal} this month</span></div>
          <Meter base={runsUsedNow(w)} max={PLAN.runsTotal} />
          <p className={quiet}>Resets {PLAN.runsReset}.</p>
        </div>
        {live && <p data-usage-run className="border-t pt-3 text-xs leading-4">This run: {pct(run)} so far, against an estimate of {pctRange(e.usage)}.</p>}
        <Button type="button" size="sm" variant="outline" data-action="usage-settings" className="w-fit" onClick={() => { setOpen(false); a.onSettings(); }}><Settings aria-hidden />Usage settings</Button>
      </div>
    </FlyoutPanel>
  );
}

const costLine = (e: Estimate) => `${range(e.minutes)} min · ${pctRange(e.usage)} of weekly limit${e.runs ? " · 1 research run" : ""}`;

/** Change: cheaper ways to do the job, each with its own estimate (fewer sources, a sample first, a smaller model). */
function ChangeMenu({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} width={360} label="Change the scope or model"
      trigger={<Button type="button" size="sm" variant="outline" data-action="change"><SlidersHorizontal aria-hidden />Change<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Scope</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.scope} onValueChange={(v) => a.onScope(v as Scope)}>
        {SCOPES.map((s) => (
          <DropdownMenuRadioItem key={s.id} value={s.id} data-scope={s.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{s.label}</span><span data-menu-note className={quiet}>{costLine(estimateOf(s.id, w.model))}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Model</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.model} onValueChange={(v) => a.onModel(v as Model)}>
        {MODELS.map((m) => (
          <DropdownMenuRadioItem key={m.id} value={m.id} data-model={m.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{m.label}</span><span data-menu-note className={quiet}>{m.note} {pctRange(estimateOf(w.scope, m.id).usage)} of weekly limit.</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

const Row = ({ term, children }: { term: string; children: ReactNode }) => (
  <>
    <dt className="pt-px text-xs leading-5 text-muted-foreground">{term}</dt>
    <dd className="flex min-w-0 flex-col gap-1.5 text-sm leading-5">{children}</dd>
  </>
);

/** Before it starts: time, share of the limit, what drives it, and Start or Change. */
function EstimateCard({ w, a }: { w: World; a: Acts }) {
  const e = estimateOf(w.scope, w.model);
  const t = Number(w.settings.ask);
  const why = w.settings.ask === "always" ? "Atlas shows an estimate before every long task."
    : e.usage[1] > t ? `Shown because this could use more than ${t}% of your weekly limit.`
      : `Under your ${t}% threshold, so a task like this starts without asking next time.`;
  const start = w.scope === "full" ? "Start research" : w.scope === "quick" ? "Start quick research" : "Start with Kestrel";
  return (
    <section data-estimate tabIndex={-1} aria-label="Estimate before starting" className="flex flex-col gap-3 rounded-xl border p-3 outline-offset-2">
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-5">
        <Telescope aria-hidden className="size-4" /><span className="font-medium">Before I start</span>
        <span className="text-muted-foreground">· {scopeLabel(w.scope)} with {modelLabel(w.model)}</span>
      </p>
      <dl className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-2.5">
        <Row term="Time"><span>About {range(e.minutes)} min. You can leave; Atlas tells you when it&apos;s done.</span></Row>
        <Row term="Usage">
          <span><span className="font-medium">{pctRange(e.usage)}</span> of your weekly limit{e.runs ? `, and 1 of your ${PLAN.runsTotal} deep research runs this month` : ""}.</span>
          <Meter base={PLAN.weeklyUsed} band={e.usage} />
          <span className={quiet}>{PLAN.weeklyUsed}% used now, {PLAN.weeklyUsed + e.usage[0]}–{PLAN.weeklyUsed + e.usage[1]}% after. Resets {PLAN.resets}. {e.runs ? `${runsLeft - 1} research runs left after this.` : `No research run used (${runsLeft} left).`}</span>
        </Row>
        <Row term="Why">
          <span>{range(e.sources)} sources. {DRIVERS(w.scope)}</span>
          <span className={quiet}>You get {e.output}.</span>
        </Row>
      </dl>
      <p data-why className={cn(quiet, "border-t pt-2.5")}>{why} The actual shows when it&apos;s done.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" data-action="start" onClick={a.onStart}><Play aria-hidden />{start}</Button>
        <ChangeMenu w={w} a={a} />
      </div>
    </section>
  );
}

const Stat = ({ label, value, of }: { label: string; value: string; of: string }) => (
  <div className="flex flex-col gap-0.5">
    <span className={quiet}>{label}</span>
    <span className="text-sm font-medium leading-5 tabular-nums">{value}</span>
    <span className={cn(quiet, "tabular-nums")}>{of}</span>
  </div>
);

/** While it runs: used so far against the estimate; paused or stopped, with what comes next. */
function RunBlock({ w, a }: { w: World; a: Acts }) {
  const e = estimateOf(w.scope, w.model);
  const s = usedOf(e, w);
  const doing = (w.scope === "sample" ? SAMPLE_DOING : STEPS.map((x) => x.doing))[Math.min(w.step, STEPS.length - 1)];
  const paused = w.phase === "over" && w.settings.pauseOver;
  const head = w.phase === "running" ? <><LoaderCircle aria-hidden className="size-4 animate-spin" /><span className="font-medium">Researching</span><span className="text-muted-foreground">· {doing}</span></>
    : w.phase === "stopped" ? <><Square aria-hidden className="size-3.5 fill-current" /><span className="font-medium">Stopped</span></>
      : paused ? <><CircleAlert aria-hidden className="size-4" /><span className="font-medium">Paused at the top of the estimate</span></>
        : <><LoaderCircle aria-hidden className="size-4 animate-spin" /><span className="font-medium">Past the estimate</span><span className="text-muted-foreground">· still going</span></>;
  return (
    <section data-run={w.phase} tabIndex={-1} aria-label={w.phase === "running" ? "Research in progress" : w.phase === "stopped" ? "Research stopped" : "Research past its estimate"}
      className={cn("flex flex-col gap-3 rounded-xl border p-3 outline-offset-2", w.phase === "over" && "border-foreground/30")}>
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-5">{head}</p>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Time" value={`${s.minutes} min`} of={`estimate ${range(e.minutes)}`} />
        <Stat label="Sources" value={`${s.sources}`} of={`estimate ${range(e.sources)}`} />
        <Stat label="Used so far" value={pct(s.usage)} of={`estimate ${pctRange(e.usage)}`} />
      </div>
      <Meter used={s.usage} band={e.usage} max={e.usage[1] * 1.3} />
      {w.phase === "running" && <p className={quiet}>Share of your weekly limit used by this run, against the estimate. {w.settings.pauseOver ? `Atlas pauses and asks if it passes ${e.usage[1]}%.` : "It keeps going past the estimate, as set in Settings."}</p>}
      {w.phase === "over" && (
        <>
          <p data-over tabIndex={-1} className="text-sm leading-5 outline-offset-2">
            Atlas has read {s.sources} sources, more than the {range(e.sources)} it expected, and used {pct(s.usage)} of your weekly limit, the top of the estimate.
            {paused ? ` Finishing the report needs about ${MORE(e)}% more.` : " It's still going, as set in Settings."}
          </p>
          <div className="flex flex-wrap gap-2">
            {paused && <Button type="button" size="sm" data-action="keep" onClick={a.onKeep}><Play aria-hidden />Keep going (about {MORE(e)}% more)</Button>}
            <Button type="button" size="sm" variant="outline" data-action="wrap" onClick={a.onWrap}>Write it from what I have</Button>
          </div>
        </>
      )}
      {w.phase === "stopped" && (
        <>
          <p data-stopped tabIndex={-1} className="text-sm leading-5 outline-offset-2">Stopped after {s.minutes} min, having used {pct(s.usage)} of your weekly limit. The {s.sources} sources it read are kept, so resuming doesn&apos;t start over.</p>
          <Button type="button" size="sm" variant="outline" data-action="resume" className="w-fit" onClick={a.onResume}><Play aria-hidden />Resume</Button>
        </>
      )}
    </section>
  );
}

/** At the end: the result, and what it actually cost next to the estimate. */
function DoneBlock({ w, a }: { w: World; a: Acts }) {
  const e = estimateOf(w.scope, w.model);
  const act = actualOf(e, w.finish);
  const rep = w.scope === "sample" ? REPORT.sample : REPORT.full;
  const verdict = w.finish === "within" ? "Within the estimate."
    : w.finish === "kept" ? `${MORE(e)}% over the estimate, because you chose to keep going.`
      : `At the top of the estimate. The report was written from the ${act.sources} sources read so far.`;
  return (
    <section data-done tabIndex={-1} aria-label="Done: result and cost" className="flex flex-col gap-3 outline-offset-2">
      <div className="flex items-start gap-2.5 rounded-xl border px-3 py-2.5">
        <FileText aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span className="flex flex-col gap-0.5"><span className="text-sm font-medium leading-5">{rep.title}</span><span className="text-sm leading-5">{rep.line}</span><span className={quiet}>{act.sources} sources cited</span></span>
      </div>
      <div className="flex flex-col overflow-hidden rounded-xl border">
        <p className="flex items-center gap-1.5 border-b px-3 py-1.5 text-xs leading-4 text-muted-foreground"><Clock aria-hidden className="size-3.5" />What it cost</p>
        <Table aria-label="Estimate and actual">
          <TableHeader><TableRow><TableHead /><TableHead>Estimate</TableHead><TableHead>Actual</TableHead></TableRow></TableHeader>
          <TableBody>
            <TableRow><TableCell className="text-muted-foreground">Time</TableCell><TableCell className="tabular-nums">{range(e.minutes)} min</TableCell><TableCell className="font-medium tabular-nums">{act.minutes} min</TableCell></TableRow>
            <TableRow><TableCell className="text-muted-foreground">Weekly limit</TableCell><TableCell className="tabular-nums">{pctRange(e.usage)}</TableCell><TableCell className="font-medium tabular-nums">{pct(act.usage)}</TableCell></TableRow>
            <TableRow><TableCell className="text-muted-foreground">Research runs</TableCell><TableCell className="tabular-nums">{e.runs}</TableCell><TableCell className="font-medium tabular-nums">{e.runs}</TableCell></TableRow>
            <TableRow><TableCell className="text-muted-foreground">Sources</TableCell><TableCell className="tabular-nums">{range(e.sources)}</TableCell><TableCell className="font-medium tabular-nums">{act.sources}</TableCell></TableRow>
          </TableBody>
        </Table>
      </div>
      <p data-verdict className="flex items-start gap-1.5 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" />{verdict} Weekly limit now {Math.round(weeklyNow(w))}% used; resets {PLAN.resets}.{e.runs ? ` ${PLAN.runsTotal - runsUsedNow(w)} research runs left this month.` : ""}</p>
      {w.scope === "sample" && <Button type="button" size="sm" variant="outline" data-action="extend" className="w-fit rounded-full font-normal" onClick={a.onExtend}><Telescope aria-hidden />Research Halcyon and Brightline too</Button>}
    </section>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Chat: Maya's request, the estimate before Atlas starts, the run, and what it cost. */
export function CostEstimatesChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const e = estimateOf(w.scope, w.model);
  const busy = w.phase === "running" || (w.phase === "over" && !w.settings.pauseOver);
  const intro = w.phase === "estimate" ? "This is a long one. Here's what it will take before I start."
    : w.phase === "done" ? "Done. Here's the report and what it cost."
      : `Started ${scopeLabel(w.scope).toLowerCase()} with ${modelLabel(w.model)}: about ${range(e.minutes)} min. You can leave this chat.`;
  return (
    <div data-pattern="cost-estimates" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={316}
        composer={
          <Composer box={box} value={text} onChange={setText} onSend={() => { setText(""); a.onSend(); }}
            placeholder="Reply to Atlas" busy={busy} onStop={a.onStop} stopLabel="Stop research"
            top={<Badge variant="outline" className="gap-1 font-normal"><Telescope aria-hidden className="size-3" />Deep research</Badge>}
            end={<UsagePanel w={w} a={a} box={box} />} />
        }>
        <User>{ASK}</User>
        <p className="text-sm leading-6">{intro}</p>
        {w.phase === "estimate" && <EstimateCard w={w} a={a} />}
        {(w.phase === "running" || w.phase === "over" || w.phase === "stopped") && <RunBlock w={w} a={a} />}
        {w.phase === "done" && <DoneBlock w={w} a={a} />}
      </ChatShell>
    </div>
  );
}

/** Shared UI: a Codex-style cloud task in a team channel, paid from the team's credits; over 50 needs the admin. */
export function CostEstimatesShared({ w, onAsk, onSample }: { w: World; onAsk: () => void; onSample: () => void }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const used = TEAM.total - TEAM.left;
  return (
    <Card size="sm" data-pattern="cost-estimates" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{TEAM.channel} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <p className="text-sm leading-5"><span className="font-medium">Jordan Lee:</span> {TEAM.ask}</p>
      <div className="flex flex-col gap-2.5 rounded-xl border px-3 py-2.5">
        <p className="flex items-center gap-1.5 text-sm leading-5"><Terminal aria-hidden className="size-4" /><span className="font-medium">Cloud task</span><span className="text-muted-foreground">· {TEAM.repo}</span></p>
        {w.shared === "sample" ? (
          <p data-shared-done tabIndex={-1} className="flex items-start gap-1.5 text-sm leading-5 outline-offset-2"><LoaderCircle aria-hidden className="mt-0.5 size-4 shrink-0 animate-spin" />Started on {TEAM.sample.files} files: about {range(TEAM.sample.minutes)} min and {range(TEAM.sample.credits)} credits. Under {TEAM.approveOver}, so no approval needed.</p>
        ) : (
          <>
            <dl className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-2.5">
              <Row term="Time"><span>About {range(TEAM.minutes)} min.</span></Row>
              <Row term="Credits">
                <span><span className="font-medium">{range(TEAM.credits)}</span> of the team&apos;s {TEAM.total} this month.</span>
                <Meter base={(used / TEAM.total) * 100} band={[(TEAM.credits[0] / TEAM.total) * 100, (TEAM.credits[1] / TEAM.total) * 100]} />
                <span className={quiet}>{TEAM.left} left. Resets {PLAN.runsReset}.</span>
              </Row>
              <Row term="Why"><span>{TEAM.drivers}</span></Row>
            </dl>
            <p className={cn(quiet, "flex items-start gap-1 border-t pt-2.5")}><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Tasks over {TEAM.approveOver} credits need an admin&apos;s OK. {TEAM.admin} is the admin.</p>
          </>
        )}
      </div>
      {w.shared === "asked" && <p data-shared-asked tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked {TEAM.admin} in this thread. The task starts when she approves; no credits are used until then.</p>}
      {w.shared === "estimate" && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <Button type="button" size="sm" data-action="shared-ask" onClick={onAsk}>Ask {TEAM.admin.split(" ")[0]} to approve</Button>
          <FlyoutMenu open={open} onOpenChange={setOpen} width={320} label="Change the task" returnFocus={false}
            trigger={<Button type="button" size="sm" variant="outline" data-action="shared-change"><SlidersHorizontal aria-hidden />Change<ChevronDown aria-hidden /></Button>}>
            <DropdownMenuLabel>Scope</DropdownMenuLabel>
            <DropdownMenuRadioGroup value="all" onValueChange={(v) => { if (v === "sample") onSample(); }}>
              <DropdownMenuRadioItem value="all" data-shared-scope="all" className="items-start py-1.5">
                <span className="flex flex-col gap-0.5"><span>All 14 files</span><span data-menu-note className={quiet}>{range(TEAM.minutes)} min · {range(TEAM.credits)} credits · needs approval</span></span>
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="sample" data-shared-scope="sample" className="items-start py-1.5">
                <span className="flex flex-col gap-0.5"><span>{TEAM.sample.files} files first</span><span data-menu-note className={quiet}>{range(TEAM.sample.minutes)} min · {range(TEAM.sample.credits)} credits · no approval needed</span></span>
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </FlyoutMenu>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: the plan's meters, when to show an estimate, the pause past it, and a monthly cap. */
export function CostEstimatesSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const now = weeklyNow(w);
  return (
    <Card size="sm" data-pattern="cost-estimates" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Usage and estimates</p>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between text-sm leading-5"><span>Weekly limit</span><span className="tabular-nums">{Math.round(now)}% used</span></div>
        <Meter base={PLAN.weeklyUsed} used={now - PLAN.weeklyUsed} />
        <p className={quiet}>Resets {PLAN.resets}. Deep research: {runsUsedNow(w)} of {PLAN.runsTotal} runs used this month, resets {PLAN.runsReset}.</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-a`} className="text-sm leading-5">Show an estimate before a task starts</p>
        <RadioGroup value={w.settings.ask} onValueChange={(v) => onSet({ ask: v as World["settings"]["ask"] })} aria-labelledby={`${uid}-a`} className="gap-2">
          {([["always", "Before every long task"], ["5", "Only if it could use over 5% of my weekly limit"], ["10", "Only if it could use over 10%"]] as const).map(([v, l]) => (
            <label key={v} htmlFor={`${uid}-a${v}`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-a${v}`} value={v} data-setting={`ask-${v}`} /><span className="text-sm leading-5">{l}</span></label>
          ))}
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-p`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Pause if a run goes past its estimate</span><span className={quiet}>Atlas stops at the top of the range and asks before using more.</span></span>
        <Switch id={`${uid}-p`} data-setting="pause" checked={w.settings.pauseOver} onCheckedChange={(v) => onSet({ pauseOver: v })} />
      </label>
      <label htmlFor={`${uid}-x`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Extra usage after my limit</span><span className={quiet}>Keep working at pay-as-you-go rates once the weekly limit runs out.</span></span>
        <Switch id={`${uid}-x`} data-setting="extra" checked={w.settings.extra} onCheckedChange={(v) => onSet({ extra: v })} />
      </label>
      {w.settings.extra && (
        <div data-cap className="flex flex-col gap-2 pl-0">
          <p id={`${uid}-c`} className="text-sm leading-5">Monthly cap</p>
          <RadioGroup value={String(w.settings.cap)} onValueChange={(v) => onSet({ cap: Number(v) as World["settings"]["cap"] })} aria-labelledby={`${uid}-c`} className="flex flex-wrap gap-4">
            {[10, 25, 50].map((c) => (
              <label key={c} htmlFor={`${uid}-c${c}`} className="flex cursor-pointer items-center gap-2"><RadioGroupItem id={`${uid}-c${c}`} value={String(c)} data-setting={`cap-${c}`} /><span className="text-sm leading-5">€{c}</span></label>
            ))}
          </RadioGroup>
          <p className={quiet}>€0 of €{w.settings.cap} used this month. Atlas stops and asks before going past it.</p>
        </div>
      )}
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Estimates are always a range. The actual shows when a task ends.</p>
    </Card>
  );
}
