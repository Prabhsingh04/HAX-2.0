"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Ban, CalendarDays, Check, ChevronDown, ChevronUp, Clock, Download, Eye, FileText, LayoutDashboard, Lock, Mail, MessageSquare, RotateCcw, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ANSWER, ASK, CHANGES, EARLIER, READS, READ_COUNT, RECAP, UNDO_AT, WORKED, changeOf, type Change, type ChangeId, type Tool, type World } from "./model";

// Footprints (shadcn/ui): what the assistant changed, kept so it can be checked and undone. ChatGPT's
// agent ends a task with “Worked for …”, opening to each action; Codex shows a task's changes to keep
// or undo; Claude Code keeps a checkpoint before each change. Here: the answer ends with one line that
// opens to each change in time order (when, which tool, on what, before → after, can it be undone);
// each undoes on its own, saying first what the undo will do, and the undo is recorded too; what can't
// be undone says so; reads are hidden until asked for; History in the prompt box holds the whole
// session and exports it; and in a channel anyone sees who Atlas acted for, but only that person or an
// admin can undo.

export type Acts = {
  onOpen: (v: boolean) => void; onReads: (v: boolean) => void; onUndo: (id: ChangeId) => void;
  onLog: (v: boolean) => void; onExport: () => void;
};

const ICON: Record<Tool, ReactNode> = {
  Calendar: <CalendarDays aria-hidden className="size-3.5" />,
  Gmail: <Mail aria-hidden className="size-3.5" />,
  Salesforce: <LayoutDashboard aria-hidden className="size-3.5" />,
  Drive: <FileText aria-hidden className="size-3.5" />,
  Slack: <MessageSquare aria-hidden className="size-3.5" />,
};

const Time = ({ at }: { at: string }) => <span className="w-10 shrink-0 text-xs tabular-nums leading-5 text-muted-foreground">{at}</span>;

/** Undo for one change: a flyout that says what the undo will do before it runs. */
function UndoButton({ c, a }: { c: Change; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} side="bottom" width={300} label={`Undo ${c.verb.toLowerCase()}`} returnFocus={false}
      trigger={<Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-undo={c.id}><RotateCcw aria-hidden />Undo</Button>}>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm leading-5">{c.undo}</p>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" data-confirm-undo={c.id} onClick={() => { setOpen(false); a.onUndo(c.id); }}>Undo this change</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Keep it</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** One change: when, which tool, on what, before → after, and whether (and how) it can be undone. */
function ChangeRow({ c, w, a }: { c: Change; w: World; a: Acts }) {
  const undone = w.undone.includes(c.id);
  return (
    <li data-change={c.id} data-undone={undone} tabIndex={-1} className="flex gap-2 outline-offset-2">
      <Time at={c.at} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">
          <span className={undone ? "text-muted-foreground line-through" : ""}>{c.verb}</span>
          <Badge variant="outline" className="gap-1">{ICON[c.tool]}{c.tool}</Badge>
        </span>
        <span className="text-xs leading-4">{c.target}</span>
        <span className="text-xs leading-4 text-muted-foreground">
          {c.before ? <><s>{c.before}</s> → {c.after}</> : c.after}
        </span>
        {undone ? (
          <span className="flex items-start gap-1 text-xs leading-4"><RotateCcw aria-hidden className="mt-px size-3.5 shrink-0" />Undone at {UNDO_AT}. {c.undone}</span>
        ) : c.undo ? (
          <span className="flex flex-wrap items-center gap-2"><UndoButton c={c} a={a} /></span>
        ) : (
          <span className="flex items-start gap-1 text-xs leading-4"><Ban aria-hidden className="mt-px size-3.5 shrink-0" />{c.why}</span>
        )}
      </div>
    </li>
  );
}

/** A read, shown only when asked for: it changed nothing, so there's nothing to undo. */
function ReadRow({ at, tool, text }: { at: string; tool: Tool; text: string }) {
  return (
    <li data-read className="flex gap-2">
      <Time at={at} />
      <span className="flex flex-wrap items-center gap-1.5 text-xs leading-5 text-muted-foreground">
        <Eye aria-hidden className="size-3.5" />{text}<Badge variant="outline" className="gap-1 font-normal">{ICON[tool]}{tool}</Badge>· changed nothing
      </span>
    </li>
  );
}

/** Every footprint of this turn in time order: changes, the reads if shown, and undos as they happen. */
function TurnList({ w, a, uid }: { w: World; a: Acts; uid: string }) {
  type Item = { at: string; key: string; node: ReactNode };
  const items: Item[] = CHANGES.map((c) => ({ at: c.at, key: c.id, node: <ChangeRow key={c.id} c={c} w={w} a={a} /> }));
  if (w.reads) READS.forEach((r, i) => items.push({ at: r.at, key: `r${i}`, node: <ReadRow key={`r${i}`} {...r} /> }));
  w.undone.forEach((id) => items.push({ at: UNDO_AT, key: `u-${id}`, node: (
    <li key={`u-${id}`} data-undo-record={id} className="flex gap-2">
      <Time at={UNDO_AT} />
      <span className="flex flex-wrap items-center gap-1.5 text-xs leading-5"><RotateCcw aria-hidden className="size-3.5" />Undid “{changeOf(id).verb}” from {changeOf(id).at}<Badge variant="outline" className="gap-1 font-normal">{ICON[changeOf(id).tool]}{changeOf(id).tool}</Badge>· asked by you</span>
    </li>
  ) }));
  items.sort((x, y) => x.at.localeCompare(y.at));
  return (
    <div id={`${uid}-list`} className="ml-3 flex flex-col gap-3 border-l pl-3">
      <ol aria-label="What Atlas changed, in order" className="flex flex-col gap-3">{items.map((x) => x.node)}</ol>
      <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-pressed={w.reads} data-action="reads" onClick={() => a.onReads(!w.reads)}>
        <Eye aria-hidden />{w.reads ? `Hide reads (${READ_COUNT})` : `Show reads (${READ_COUNT})`}
      </Button>
    </div>
  );
}

/** History, from the prompt box: the whole session's footprints, turn by turn, and Export. */
function HistoryPanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  return (
    <FlyoutPanel open={w.log} onOpenChange={a.onLog} box={box} width={420} label="Session history"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="history" className={toolClass}><Clock aria-hidden />History<ChevronDown aria-hidden /></Button>}>
      <div data-history className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium leading-5">This session · today</span>
          <span className="text-xs leading-4 text-muted-foreground">{CHANGES.length} changes{w.undone.length ? `, ${w.undone.length} undone` : ""}{w.logReads ? `, ${READ_COUNT + EARLIER.reads} reads` : ""} · kept {w.keep} days</span>
        </div>
        <section aria-label={`${EARLIER.at}: ${EARLIER.ask}`} className="flex flex-col gap-1 border-t pt-2.5">
          <span className="flex gap-2 text-xs font-medium leading-4"><Time at={EARLIER.at} />{EARLIER.ask}</span>
          <span className="pl-12 text-xs leading-4 text-muted-foreground">No changes{w.logReads ? ` · ${EARLIER.reads} reads` : ""}</span>
        </section>
        <section aria-label={`10:01: ${ASK}`} className="flex flex-col gap-1.5 border-t pt-2.5">
          <span className="flex gap-2 text-xs font-medium leading-4"><Time at="10:01" />{ASK}</span>
          <ul className="flex flex-col gap-1.5 pl-12">
            {CHANGES.map((c) => (
              <li key={c.id} className="grid grid-cols-[36px_16px_1fr] items-start gap-x-1.5 text-xs leading-4">
                <span className="tabular-nums text-muted-foreground">{c.at}</span><span className="pt-px">{ICON[c.tool]}</span>
                <span>
                  <span className={w.undone.includes(c.id) ? "line-through text-muted-foreground" : ""}>{c.verb}: {c.target}</span>
                  {!c.undo && <span className="text-muted-foreground"> · can't be undone</span>}
                </span>
              </li>
            ))}
            {w.undone.map((id) => (
              <li key={`u-${id}`} className="grid grid-cols-[36px_16px_1fr] items-start gap-x-1.5 text-xs leading-4">
                <span className="tabular-nums text-muted-foreground">{UNDO_AT}</span><span className="pt-px"><RotateCcw aria-hidden className="size-3.5" /></span>
                <span>Undid “{changeOf(id).verb}” from {changeOf(id).at}, asked by you</span>
              </li>
            ))}
            {w.logReads && <li className="text-xs leading-4 text-muted-foreground">{READ_COUNT} reads in Calendar, Gmail, Salesforce and Drive</li>}
          </ul>
        </section>
        <div className="flex flex-col gap-1.5 border-t pt-2.5">
          {w.exported ? (
            <p data-exported tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Saved footprints-2026-12-10.csv: {CHANGES.length} changes{w.undone.length ? `, ${w.undone.length} undo` : ""}{w.logReads ? ` and ${READ_COUNT + EARLIER.reads} reads` : ""}, each with time, tool, target, before and after.</p>
          ) : (
            <Button type="button" size="sm" variant="outline" className="self-start" data-action="export" onClick={a.onExport}><Download aria-hidden />Export CSV</Button>
          )}
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** Chat: the answer ends with one line that opens to every change; History sits in the prompt box. */
export function FootprintsChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [reply, setReply] = useState("");
  const left = CHANGES.length - w.undone.length;
  return (
    <div data-pattern="footprints" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={<Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" tools={<HistoryPanel w={w} a={a} box={box} />} />}>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2.5 outline-offset-2">
          <p className="text-sm leading-6">{ANSWER}</p>
          {w.recap && (
            <p data-recap className="text-xs leading-4 text-muted-foreground">
              Changed {RECAP}{w.undone.length ? `; you undid ${w.undone.length}` : ""}. The email can't be undone; the rest can, one at a time.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-expanded={w.open} aria-controls={`${uid}-list`} data-action="worked" onClick={() => a.onOpen(!w.open)}>
              <Clock aria-hidden />Worked for {WORKED} · {left} {left === 1 ? "change" : "changes"}{w.undone.length ? ` · ${w.undone.length} undone` : ""}
              {w.open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
            </Button>
            {w.open && <TurnList w={w} a={a} uid={uid} />}
          </div>
        </section>
      </ChatShell>
    </div>
  );
}

/** Shared UI: #deals' activity, where anyone sees who Atlas acted for; only that person (or an admin) can undo. */
export function FootprintsShared({ w, onAsk, onOwnUndo }: { w: World; onAsk: () => void; onOwnUndo: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="footprints" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-t`} className="text-sm font-medium leading-5">#deals · Atlas activity today</p>
          <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people can see this · you're Jordan Lee</p>
        </div>
      </div>
      <ol className="flex flex-col gap-3 border-t pt-3">
        <li className="flex gap-2">
          <Time at="10:04" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">Atlas, for Maya Chen<Badge variant="outline" className="gap-1">{ICON.Salesforce}Salesforce</Badge></span>
            <span className="text-xs leading-4">Northwind renewal · Stage: <s className="text-muted-foreground">Negotiation</s> → Proposal sent</span>
            {w.shared.asked ? (
              <p data-asked tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya in a thread. Nothing has changed; it's hers to undo.</p>
            ) : (
              <span className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya or an admin can undo this.</span>
                <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="ask-maya" onClick={onAsk}>Ask Maya</Button>
              </span>
            )}
          </div>
        </li>
        <li className="flex gap-2">
          <Time at="10:05" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">Atlas, for Maya Chen<Badge variant="outline" className="gap-1">{ICON.Slack}Slack</Badge></span>
            <span className="text-xs leading-4">Posted in #deals: “Northwind call is now Tue 14 Jan”</span>
            <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya or an admin can undo this.</span>
          </div>
        </li>
        <li data-own tabIndex={-1} className="flex gap-2 outline-offset-2">
          <Time at="10:20" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">
              <span className={w.shared.ownUndone ? "line-through text-muted-foreground" : ""}>Atlas, for you</span>
              <Badge variant="outline" className="gap-1">{ICON.Drive}Drive</Badge>
            </span>
            <span className="text-xs leading-4">Created “Northwind pricing comparison” in Deals › Northwind</span>
            {w.shared.ownUndone ? (
              <span className="flex items-start gap-1 text-xs leading-4"><RotateCcw aria-hidden className="mt-px size-3.5 shrink-0" />Undone by you at 10:31: moved to Drive's trash (kept 30 days). #deals sees the undo too.</span>
            ) : (
              <Button type="button" size="sm" variant="outline" className="h-7 self-start px-2 text-xs" data-action="own-undo" onClick={onOwnUndo}><RotateCcw aria-hidden />Undo: move to Drive's trash</Button>
            )}
          </div>
        </li>
      </ol>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Reads aren't listed here. Each person sees their own reads in History.</p>
    </Card>
  );
}

/** Settings panel: how long footprints are kept, whether reads are logged, and the session recap. */
export function FootprintsSettings({ w, onKeep, onLogReads, onRecap }: { w: World; onKeep: (d: World["keep"]) => void; onLogReads: (v: boolean) => void; onRecap: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="footprints" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Keep what Atlas changed for</p>
      <RadioGroup value={String(w.keep)} onValueChange={(v) => onKeep(Number(v) as World["keep"])} aria-labelledby={`${uid}-h`} className="gap-2">
        {([30, 90, 365] as const).map((d) => (
          <label key={d} htmlFor={`${uid}-${d}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${d}`} value={String(d)} data-setting={`keep-${d}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{d === 365 ? "1 year" : `${d} days`}</span>{d === 90 && <span className="text-xs leading-4 text-muted-foreground">Your workspace's minimum for Salesforce changes.</span>}</span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Include reads in History and exports</span><span className="text-xs leading-4 text-muted-foreground">{w.logReads ? "On: what Atlas looked at is kept too, so you can see what an answer was based on." : "Off: only changes are kept. Reads still show under each answer."}</span></label>
        <Switch id={`${uid}-r`} data-setting="log-reads" checked={w.logReads} onCheckedChange={onLogReads} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-c`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Recap at the end of each task</span><span className="text-xs leading-4 text-muted-foreground">{w.recap ? "One line under the answer: what changed, and what can't be undone." : "Off: only the “Worked for” line, which still opens to every change."}</span></label>
        <Switch id={`${uid}-c`} data-setting="recap" checked={w.recap} onCheckedChange={onRecap} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Who can undo a change</span><span className="text-xs leading-4 text-muted-foreground">The person Atlas acted for, or a workspace admin. Every undo is recorded.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
