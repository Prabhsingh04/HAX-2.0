"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  AudioLines, Check, ChevronDown, CircleAlert, CircleCheck, CircleDashed, FileText, LayoutDashboard, LoaderCircle, Lock, Mail,
  MessageSquare, Search, Split, Telescope, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  APPS, ASK, CONFLICT, GAPS, SEAT_CHOICES, conflictShown, count, findingsOf, headline, included, readSources, shown, sourceOf,
  type AppId, type Finding, type Kind, type Seats, type SourceId, type World,
} from "./model";

// Synthesis (shadcn/ui): one answer combined from many sources, as ChatGPT's deep research and Claude's
// Research return it. The apps to read are picked in the prompt box; each source shows as it's read,
// with Stop. The answer leads with what most sources say; each finding says how many sources back it
// and opens to them (and to the ones that don't mention it). Where two sources disagree, both figures
// sit side by side with why they might differ, and the person settles it. What no source covered is
// named, with Search Slack too. Any source can be left out, and the answer is combined again.

export type Acts = {
  onApp: (id: AppId, on: boolean) => void;
  onSend: () => void;
  onStop: () => void;
  onOpen: (id: Finding["id"] | null) => void;
  onExclude: (id: SourceId, out: boolean) => void;
  onSeats: (s: Seats) => void;
  onSlack: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

const KIND_ICON: Record<Kind, (p: { className?: string }) => ReactNode> = {
  data: (p) => <LayoutDashboard aria-hidden {...p} />,
  ticket: (p) => <FileText aria-hidden {...p} />,
  mail: (p) => <Mail aria-hidden {...p} />,
  call: (p) => <AudioLines aria-hidden {...p} />,
  chat: (p) => <MessageSquare aria-hidden {...p} />,
};
const KindIcon = ({ kind, className = "size-3.5 shrink-0" }: { kind: Kind; className?: string }) => KIND_ICON[kind]({ className });

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The prompt box's Sources menu: which apps Atlas reads for this question (Claude's and ChatGPT's source picker). */
function AppsMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const on = APPS.filter((x) => w.apps[x.id]).length;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Sources to read"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="apps" aria-label={`Research: ${on} apps on. Change`} className={toolClass}><Telescope aria-hidden />Research · {on} apps<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
        <span className="text-xs font-medium leading-4 text-muted-foreground">Read for this question</span>
      </DropdownMenuLabel>
      {APPS.map((x) => (
        <DropdownMenuSwitchItem key={x.id} data-app={x.id} checked={w.apps[x.id]} className="items-start py-1.5" disabled={w.phase !== "asking"}
          onCheckedChange={(v) => a.onApp(x.id, v === true)} onSelect={(e) => e.preventDefault()}>
          <span className="flex min-w-0 flex-col"><span className="text-sm leading-5">{x.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{x.note}</span></span>
        </DropdownMenuSwitchItem>
      ))}
      <DropdownMenuSeparator />
      <p data-menu-note className="px-2 py-1 text-xs leading-4 text-muted-foreground">{w.phase === "asking" ? "Atlas combines what these say into one answer." : "Applies to your next question."}</p>
    </FlyoutMenu>
  );
}

/** While it reads: each source as it's read, as research modes show their progress. */
function Reading({ w }: { w: World }) {
  const list = readSources(w);
  return (
    <section data-reading tabIndex={-1} aria-label="Atlas is reading" aria-busy="true" className="outline-offset-2 flex flex-col gap-2 rounded-xl border px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><Telescope aria-hidden className="size-4" />Reading {list.length} sources<span className={cn(quiet, "font-normal")}>· {Math.min(w.read, list.length)} done</span></p>
      <ul className="flex flex-col gap-1.5">
        {list.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1.5 text-xs leading-4">
            {i < w.read ? <CircleCheck aria-hidden className="size-3.5 text-muted-foreground" /> : i === w.read ? <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> : <CircleDashed aria-hidden className="size-3.5 text-muted-foreground" />}
            <KindIcon kind={s.kind} />
            <span className={i <= w.read ? "" : "text-muted-foreground"}>{s.title}</span>
            <span className="text-muted-foreground">· {s.when}</span>
            <span className="sr-only">{i < w.read ? "read" : i === w.read ? "reading" : "waiting"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The answer's Sources menu: every source read, each with a switch to keep it in or leave it out. */
function SourcesMenu({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  const all = readSources(w);
  const n = included(w).length;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={300} label="Sources in this answer"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="sources" className={cn(toolClass, "-ml-2")}>{n === all.length ? `Combined from ${n} sources` : `${n} of ${all.length} sources used`}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="text-xs font-medium leading-4 text-muted-foreground">Use in this answer</DropdownMenuLabel>
      {all.map((s) => (
        <DropdownMenuSwitchItem key={s.id} data-source={s.id} checked={!w.excluded.includes(s.id)} className="items-start py-1.5"
          onCheckedChange={(v) => a.onExclude(s.id, v !== true)} onSelect={(e) => e.preventDefault()}>
          <KindIcon kind={s.kind} className="mt-0.5 size-4 shrink-0" />
          <span className="flex min-w-0 flex-col"><span className="text-sm leading-5">{s.title}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{s.when}</span></span>
        </DropdownMenuSwitchItem>
      ))}
      <DropdownMenuSeparator />
      <p data-menu-note className="px-2 py-1 text-xs leading-4 text-muted-foreground">Turn one off and Atlas combines the answer again without it.</p>
    </FlyoutMenu>
  );
}

/** One finding: what it says, how many sources back it, and (opened) which ones and which don't mention it. */
function FindingRow({ f, w, a, total }: { f: ReturnType<typeof findingsOf>[number]; w: World; a: Acts; total: number }) {
  const uid = useId();
  const open = w.open === f.id;
  const one = f.by.length === 1;
  const silent = included(w).filter((s) => !f.by.some((b) => b.id === s.id));
  const label = w.settings.counts ? count(f.by.length, total) : one ? "1 source" : "Sources";
  return (
    <li data-finding={f.id} tabIndex={-1} className="flex flex-col gap-1.5 outline-offset-2">
      <p className="text-sm leading-6">{f.text}</p>
      <button type="button" aria-expanded={open} aria-controls={`${uid}-s`} data-action="finding" onClick={() => a.onOpen(open ? null : f.id)}
        className={cn("flex w-fit items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-4 text-muted-foreground hover:text-foreground aria-expanded:text-foreground", one && "border-dashed")}>
        {!one && <Check aria-hidden className="size-3" />}{label}<ChevronDown aria-hidden className={cn("size-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id={`${uid}-s`} data-finding-sources className="flex flex-col gap-2 rounded-lg border bg-muted/30 px-3 py-2.5">
          <ul aria-label="Sources that back this" className="flex flex-col gap-2">
            {f.by.map((b) => {
              const s = sourceOf(b.id);
              return (
                <li key={b.id} className="flex items-start gap-2 text-xs leading-4">
                  <KindIcon kind={s.kind} className="mt-px size-3.5 shrink-0" />
                  <span className="flex flex-col gap-0.5"><span><span className="font-medium">{s.title}</span><span className="text-muted-foreground"> · {s.when}</span></span><span className="text-muted-foreground">{b.says}</span></span>
                </li>
              );
            })}
          </ul>
          {silent.length > 0 && <p className={cn(quiet, "border-t pt-2")}>Not mentioned in: {silent.map((s) => s.title).join(", ")}.</p>}
        </div>
      )}
    </li>
  );
}

/** Two sources that disagree, side by side, with why they might differ; the person picks which to use. */
function Conflict({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  const side = (k: "a" | "b") => {
    const c = CONFLICT[k];
    const s = sourceOf(c.id);
    const used = w.seats === "both" ? null : w.seats === c.id;
    return (
      <div data-side={c.id} className={cn("flex flex-col gap-1 rounded-lg border px-3 py-2", used === false && "opacity-70")}>
        <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><KindIcon kind={s.kind} />{s.title}</span>
        <span className="text-base font-medium leading-6 tabular-nums">{c.value}</span>
        <span className={quiet}>{c.says}</span>
        {used !== null && <span className="text-xs font-medium leading-4">{used ? "Used in this answer" : "Kept for reference"}</span>}
      </div>
    );
  };
  return (
    <section data-conflict aria-label={`Sources disagree: ${CONFLICT.topic}`} className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><Split aria-hidden className="size-4" />Sources disagree: {CONFLICT.topic.toLowerCase()}</p>
      <div className="grid grid-cols-2 gap-2">{side("a")}{side("b")}</div>
      <p className={quiet}>{CONFLICT.why}</p>
      <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={300} label="Which figure to use"
        trigger={<Button type="button" size="xs" variant="outline" data-action="seats" className="w-fit">{w.seats === "both" ? "Pick one to use" : `Using ${w.seats === "dash" ? "74" : "about 90"}`}<ChevronDown aria-hidden /></Button>}>
        <DropdownMenuLabel>Active seats</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={w.seats} onValueChange={(v) => a.onSeats(v as Seats)}>
          {SEAT_CHOICES.map((c) => (
            <DropdownMenuRadioItem key={c.id} value={c.id} data-seats={c.id} className="items-start py-1.5">
              <span className="flex flex-col gap-0.5"><span>{c.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{c.note}</span></span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </FlyoutMenu>
    </section>
  );
}

/** With one side left out there's nothing to compare: the one figure, and where it came from. */
function OneFigure({ w }: { w: World }) {
  const c = included(w).some((s) => s.id === CONFLICT.a.id) ? CONFLICT.a : included(w).some((s) => s.id === CONFLICT.b.id) ? CONFLICT.b : null;
  if (!c) return <p data-seats-figure className={quiet}>Active seats: no source left in the answer says.</p>;
  const from = c.id === CONFLICT.a.id ? "the usage dashboard" : "Dana's email";
  return <p data-seats-figure className="text-sm leading-6">{CONFLICT.topic}: {c.value.toLowerCase()}, from {from} only. With one figure left, there&apos;s nothing to compare.</p>;
}

/** What no source covered, named rather than skipped, with a way to look further. */
function Gaps({ w, a }: { w: World; a: Acts }) {
  return (
    <section data-gaps aria-label="Not covered" className="flex flex-col gap-2">
      <p className="text-sm font-medium leading-5">Not covered</p>
      <ul className="flex flex-col gap-2">
        {!w.slack && (
          <li data-gap="eu" className="flex flex-col gap-1.5 rounded-lg border border-dashed px-3 py-2">
            <span className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{GAPS.eu.text}</span>
            <span className={cn(quiet, "pl-[22px]")}>{GAPS.eu.why}</span>
            <Button type="button" size="xs" variant="outline" data-action="search-slack" className="ml-[22px] w-fit" onClick={a.onSlack}><Search aria-hidden />Search Slack too</Button>
          </li>
        )}
        <li data-gap="peers" className="flex items-start gap-1.5 rounded-lg border border-dashed px-3 py-2 text-sm leading-5">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{GAPS.peers.text}
        </li>
      </ul>
    </section>
  );
}

function Answer({ w, a }: { w: World; a: Acts }) {
  const total = included(w).length;
  const { main, leftOut } = shown(w);
  const out = w.excluded.map(sourceOf);
  return (
    <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-4 outline-offset-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <SourcesMenu w={w} a={a} />
        {out.length > 0 && <span data-excluded className={quiet}>Left out: {out.map((s) => s.title).join(", ")}</span>}
      </div>
      <p data-headline className="text-sm font-medium leading-6">{headline(w)}</p>
      <ol aria-label="Findings" className="flex flex-col gap-3">
        {main.map((f) => <FindingRow key={f.id} f={f} w={w} a={a} total={total} />)}
      </ol>
      {leftOut.length > 0 && <p data-left-out className={quiet}>{leftOut.length === 1 ? "1 finding" : `${leftOut.length} findings`} backed by only one source left out, as set in Settings: {leftOut.map((f) => f.short).join("; ")}.</p>}
      {conflictShown(w) ? <Conflict w={w} a={a} /> : <OneFigure w={w} />}
      <Gaps w={w} a={a} />
      {w.slack && <p data-slack-done className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />Searched Slack too: added 1 finding on the EU team.</p>}
    </section>
  );
}

/** Chat: the question, the reading step, then one answer combined from every source. */
export function SynthesisChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const asking = w.phase === "asking";
  return (
    <div data-pattern="synthesis" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={asking ? 330 : 200}
        composer={asking
          ? <Composer box={box} value={text} onChange={setText} onSend={a.onSend} canSend={!!text.trim() && Object.values(w.apps).some(Boolean)} tools={<AppsMenu w={w} a={a} box={box} />}
              note="Atlas reads every source it can and combines them into one answer." />
          : <Composer box={box} value={reply} onChange={setReply} onSend={() => setReply("")} placeholder="Reply to Atlas" tools={<AppsMenu w={w} a={a} box={box} />}
              busy={w.phase === "reading"} onStop={a.onStop} stopLabel="Stop reading" />}>
        {asking ? (
          <p className="text-sm leading-5 text-muted-foreground">Ask a question. Atlas reads your sources and combines what they say.</p>
        ) : (
          <>
            <User>{ASK}</User>
            {w.phase === "reading" ? <Reading w={w} /> : <Answer w={w} a={a} />}
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the answer posted in #northwind-account; Jordan, who runs the account, settles the seat count. */
export function SynthesisShared({ w, onSettle }: { w: World; onSettle: (s: Seats) => void }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const total = included(w).length;
  const settled = w.shared.settled;
  return (
    <Card size="sm" data-pattern="synthesis" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#northwind-account · Atlas, for Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />5 people · you&apos;re Jordan Lee</p>
      </div>
      <p className="text-sm leading-5"><span className="font-medium">{ASK}</span> {headline(w)}</p>
      <ul className="flex flex-col gap-1.5 text-xs leading-4">
        {findingsOf(w).map((f) => (
          <li key={f.id} className="flex items-start gap-1.5">
            {f.by.length > 1 ? <Check aria-hidden className="mt-px size-3.5 shrink-0" /> : <CircleDashed aria-hidden className="mt-px size-3.5 shrink-0 text-muted-foreground" />}
            <span>{f.text} <span className="text-muted-foreground">{count(f.by.length, total)}.</span></span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1.5 rounded-lg border px-3 py-2">
        <p className="flex items-center gap-1.5 text-xs font-medium leading-4"><Split aria-hidden className="size-3.5" />Sources disagree: active seats</p>
        <p className="text-xs leading-4">Usage dashboard: <span className="font-medium">74 of 120</span> · Dana&apos;s email: <span className="font-medium">about 90</span></p>
      </div>
      {!w.slack && <p className={cn(quiet, "flex items-start gap-1.5")}><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />Not covered: {GAPS.eu.text}</p>}
      {settled === "both" ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className={quiet}>You run this account. Which seat count is right?</span>
          <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={280} label="Settle the seat count" returnFocus={false}
            trigger={<Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-settle">Settle it<ChevronDown aria-hidden /></Button>}>
            <DropdownMenuLabel>Active seats</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={settled} onValueChange={(v) => { setOpen(false); onSettle(v as Seats); }}>
              {SEAT_CHOICES.filter((c) => c.id !== "both").map((c) => (
                <DropdownMenuRadioItem key={c.id} value={c.id} data-shared-seats={c.id}>{c.id === "dash" ? "74 is right (dashboard)" : "About 90 is right (Dana)"}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </FlyoutMenu>
        </div>
      ) : (
        <p data-shared-settled tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2">
          <Check aria-hidden className="mt-px size-3.5 shrink-0" />You settled it: {settled === "dash" ? "74 is right" : "about 90 is right"}. Maya&apos;s answer now uses it and keeps the other figure for reference.
        </p>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: counts on findings, what happens to one-source findings, and the rules that never change. */
export function SynthesisSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="synthesis" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Answers from many sources</p>
      <label htmlFor={`${uid}-c`} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show how many sources back each finding</span><span className={quiet}>&ldquo;4 of 6 sources&rdquo; under each finding.</span></span>
        <Switch id={`${uid}-c`} data-setting="counts" checked={w.settings.counts} onCheckedChange={(v) => onSet({ counts: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-o`} className="text-sm leading-5">Findings only one source backs</p>
        <RadioGroup value={w.settings.single} onValueChange={(v) => onSet({ single: v as World["settings"]["single"] })} aria-labelledby={`${uid}-o`} className="gap-2">
          <label htmlFor={`${uid}-os`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-os`} value="show" data-setting="single-show" /><span className="text-sm leading-5">Show them, marked &ldquo;Only 1 source&rdquo;</span></label>
          <label htmlFor={`${uid}-oh`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-oh`} value="hide" data-setting="single-hide" /><span className="text-sm leading-5">Leave them out, and say how many</span></label>
        </RadioGroup>
      </div>
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">When sources disagree</span><span className={quiet}>Both are shown side by side, with why they might differ. Never averaged.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">What no source covered</span><span className={quiet}>Named at the end of the answer, with a way to look further.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Pick the apps to read for each question in the prompt box.</p>
    </Card>
  );
}

