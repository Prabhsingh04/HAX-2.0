"use client";
import { Fragment, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, FileText, Lightbulb, Lock, Plus, RotateCcw, Sparkle, TriangleAlert, UserRound, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ADDS, ASK, INTRO, LEVELS, NO_SOURCE, ORDER, SECS, SHARED, TITLE, count, fromOf, keysForLevel, levelOf, textOf, words,
  type Added, type From, type Key, type Level, type Sec, type World,
} from "./model";

// Expand (shadcn/ui): Atlas makes an existing draft longer, as ChatGPT's canvas ("Adjust the length",
// "Add more detail"), a "say more about point 2" in Claude or ChatGPT, and Codex filling out a stub do.
//   · The whole brief, a step at a time: Length in the prompt box (As written, Longer, Longest), and
//     Add an example to each point.
//   · One point: Say more and Add an example beside it (shown on hover or focus), or ask in the prompt box.
//   · The added sentences are marked as new and sit after the person's own, which never change. Each
//     has its source, or a mark to check it; with no source Atlas asks or says it left it out.
//   · While it writes, Send is Stop; Stop keeps the sentences already finished. Then the word count
//     before and after, with Undo and Keep.

export type Acts = {
  onLevel: (l: Level) => void;
  onExamples: () => void;
  onMore: (s: Sec) => void;
  onExample: (s: Sec) => void;
  onStop: () => void;
  onUndo: () => void;
  onKeep: () => void;
  onGive: () => void;
  onSkip: () => void;
  onSend: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

/** Where an added sentence came from, right after it. */
export function FromTag({ from }: { from: From }) {
  const Icon = from.kind === "source" ? FileText : from.kind === "you" ? UserRound : TriangleAlert;
  return (
    <span data-from={from.kind} title={from.kind === "check" ? from.why : undefined}
      className={cn("ml-1 inline-flex translate-y-[-1px] items-center gap-1 whitespace-nowrap rounded-md border px-1.5 align-middle text-[11px] leading-4",
        from.kind === "check" ? "border-warning/40 bg-warning/10 text-warning" : "text-muted-foreground")}>
      <span className="sr-only">{from.kind === "check" ? "Needs a check: " : "Source: "}</span>
      <Icon aria-hidden className="size-3" />{from.label}
    </span>
  );
}

/** One sentence Atlas added: highlighted while it's new (if Settings says so), with where it came from. */
function AddedLine({ text, from, fresh, mark, writing }: { text: string; from: From | null; fresh: boolean; mark: boolean; writing?: boolean }) {
  return (
    <>
      {" "}
      <span data-added={fresh ? "new" : "kept"} className={cn("rounded-sm", fresh && mark && "bg-success/10 decoration-success/60 underline decoration-dotted underline-offset-4")}>
        {fresh && <span className="sr-only">Added: </span>}{text}
        {writing && <span aria-hidden className="ml-0.5 inline-block h-3.5 w-px translate-y-[2px] animate-pulse bg-foreground" />}
      </span>
      {from && <FromTag from={from} />}
    </>
  );
}

type Stream = { key: Key; text: string; done: boolean };

/** What's being written right now: the finished sentences and the one in progress. */
export function streamOf(w: World): Stream[] {
  if (!w.writing) return [];
  let left = w.writing.words;
  const out: Stream[] = [];
  for (const key of w.writing.keys) {
    const t = ADDS[key as keyof typeof ADDS]?.text ?? "";
    const n = words(t);
    if (left <= 0) break;
    out.push({ key, text: t.split(/\s+/).slice(0, Math.min(n, left)).join(" "), done: left >= n });
    left -= n;
  }
  return out;
}

/** The No source question: Atlas has nothing to base an example on, so it asks (or says it left it out). */
function NoSource({ w, a }: { w: World; a: Acts }) {
  if (w.settings.noSource === "skip") {
    return (
      <p data-no-source tabIndex={-1} className="flex items-start gap-1.5 rounded-lg border border-dashed px-3 py-2 text-sm leading-5 outline-offset-2">
        <CircleNote />{NO_SOURCE.skipped}
      </p>
    );
  }
  return (
    <div data-no-source tabIndex={-1} role="group" aria-label="Atlas needs a source" className="flex flex-col gap-2 rounded-lg border border-dashed px-3 py-2.5 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5"><CircleNote />{NO_SOURCE.question}</p>
      <div className="flex flex-wrap gap-1.5 pl-[22px]">
        <Button type="button" size="xs" variant="outline" data-action="give" onClick={a.onGive}>I&apos;ll give you one</Button>
        <Button type="button" size="xs" variant="ghost" data-action="skip" onClick={a.onSkip}>Skip the example</Button>
      </div>
    </div>
  );
}
const CircleNote = () => <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />;

/** Under the brief: what was added, the word count before and after, and Undo / Keep. */
function Review({ w, a }: { w: World; a: Acts }) {
  const fresh = w.added.filter((x) => !x.kept);
  const before = count(w.added, (x) => x.kept);
  const after = count(w.added);
  const checks = fresh.filter((x) => fromOf(x).kind === "check");
  const yours = fresh.filter((x) => fromOf(x).kind === "you").length;
  const sourced = fresh.length - checks.length - yours;
  const n = fresh.length === 1 ? "1 sentence" : `${fresh.length} sentences`;
  return (
    <div data-review tabIndex={-1} role="group" aria-label={`Added ${n}, ${before} to ${after} words`} className="flex flex-col gap-1.5 border-t px-3 py-2 outline-offset-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="flex items-center gap-1.5 text-xs leading-4">
          <Sparkle aria-hidden className="size-3.5 shrink-0" />
          {w.note === "stopped" ? `Stopped. Kept ${fresh.length === 1 ? "the finished sentence" : `the ${fresh.length} finished sentences`}` : `Added ${n}`} · <span className="tabular-nums">{before} → {after} words</span>
        </span>
        <span className={quiet}>{[sourced && `${sourced} with a source`, yours && `${yours} from you`, checks.length && `${checks.length} to check`].filter(Boolean).join(", ")}</span>
        <span className="ml-auto flex gap-1">
          <Button type="button" size="xs" variant="ghost" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
          <Button type="button" size="xs" data-action="keep" onClick={a.onKeep}><Check aria-hidden />Keep</Button>
        </span>
      </div>
      {checks.map((c) => <p key={c.key} className={cn(quiet, "flex items-start gap-1.5")}><TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0 text-warning" />{(fromOf(c) as Extract<From, { kind: "check" }>).why}</p>)}
      <p className={quiet}>Your three points are as you had them. Only the marked sentences are new.</p>
    </div>
  );
}

/** The brief: three points, the sentences added under each, and the actions beside each point. */
function Brief({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const stream = streamOf(w);
  const fresh = w.added.some((x) => !x.kept);
  const busy = !!w.writing;
  const total = count(w.added) + stream.reduce((n, s) => n + words(s.text), 0);
  const lines = (s: Sec): ReactNode[] => {
    const out: ReactNode[] = [];
    for (const o of ORDER) {
      const k = `${s}.${o}` as Key;
      const ad = w.added.find((x) => x.key === k);
      const st = stream.find((x) => x.key === k);
      if (ad) out.push(<AddedLine key={k} text={textOf(ad)} from={fromOf(ad)} fresh={!ad.kept} mark={w.settings.mark} />);
      else if (st) out.push(<AddedLine key={k} text={st.text} from={st.done ? fromOf({ key: k, kept: false }) : null} fresh mark={w.settings.mark} writing={!st.done} />);
    }
    return out;
  };
  return (
    <section data-brief-card aria-labelledby={`${uid}-t`} className="flex flex-col overflow-hidden rounded-xl border">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <FileText aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">{TITLE}</h3>
        <Badge variant="outline" className="font-normal">For Jordan</Badge>
        <span className={cn(quiet, "ml-auto tabular-nums")} aria-live="off">{total} words</span>
      </div>
      <div data-brief tabIndex={-1} aria-busy={busy} className="px-4 py-3 outline-offset-2">
        <ol className="flex list-decimal flex-col gap-2.5 pl-5 text-sm leading-6">
          {SECS.map((s) => (
            <li key={s.id} data-sec={s.id} className="group">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1">
                  <span className="font-medium">{s.label}:</span> {s.text}
                  {lines(s.id)}
                </p>
                {/* beside each point, quiet until the point is hovered or focused (always shown on touch) */}
                <span role="group" aria-label={`Expand the ${s.label} point`}
                  className="flex shrink-0 gap-0.5 opacity-40 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                  <Button type="button" size="icon-xs" variant="ghost" className="size-6 text-muted-foreground" data-more={s.id} aria-disabled={busy || undefined}
                    title="Say more" aria-label={`Say more about ${s.label}`} onClick={() => { if (!busy) a.onMore(s.id); }}><Plus aria-hidden /></Button>
                  <Button type="button" size="icon-xs" variant="ghost" className="size-6 text-muted-foreground" data-example={s.id} aria-disabled={busy || undefined}
                    title="Add an example" aria-label={`Add an example to ${s.label}`} onClick={() => { if (!busy) a.onExample(s.id); }}><Lightbulb aria-hidden /></Button>
                </span>
              </div>
              {w.noSource === s.id && !busy && <div className="mt-2"><NoSource w={w} a={a} /></div>}
            </li>
          ))}
        </ol>
      </div>
      {busy && (
        <p data-writing role="status" className="flex items-center gap-1.5 border-t px-3 py-2 text-xs leading-4 text-muted-foreground">
          <Sparkle aria-hidden className="size-3.5 animate-pulse" />Atlas is adding to the brief: {w.writing!.label}. Your points stay as they are.
        </p>
      )}
      {!busy && fresh && <Review w={w} a={a} />}
      {!busy && !fresh && w.note && w.note !== "nothing" && (
        <p data-note className="flex items-center gap-1.5 border-t px-3 py-2 text-xs leading-4 text-muted-foreground">
          {w.note === "kept" && <><Check aria-hidden className="size-3.5" />Kept. The added sentences are part of the brief now: {count(w.added)} words.</>}
          {w.note === "undone" && <>Undone. The brief is back to {count(w.added)} words.</>}
          {w.note === "stopped" && <>Stopped before a sentence was finished. Nothing was added.</>}
        </p>
      )}
    </section>
  );
}

/** Length, in the prompt box: step the whole brief longer, or add an example to each point. */
function LengthMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const level = levelOf(w.added);
  const busy = !!w.writing;
  const est = (l: Level) => count(w.added) + keysForLevel(w.added, l).reduce((n, k) => n + words(ADDS[k as keyof typeof ADDS]!.text), 0);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Length" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="length" className={toolClass} disabled={busy}>Length: {LEVELS[level].label}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Length of the whole brief</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={String(level)} onValueChange={(v) => a.onLevel(Number(v) as Level)}>
        {LEVELS.map((l) => (
          <DropdownMenuRadioItem key={l.id} value={String(l.id)} data-level={l.id} disabled={l.id < level} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5">
              <span>{l.label}</span>
              <span data-menu-note className={quiet}>{l.id < level ? "Already longer. Undo goes back." : `${l.note} · about ${est(l.id)} words`}</span>
            </span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-action="examples" className="items-start py-1.5" onSelect={a.onExamples}>
        <Lightbulb aria-hidden className="mt-0.5" /><span className="flex flex-col gap-0.5"><span>Add an example to each point</span><span data-menu-note className={quiet}>Only where Atlas has a source for one.</span></span>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <p className={cn(quiet, "px-2 py-1.5")}>To make it shorter, ask for a summary.</p>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Chat: Atlas's short brief in the reply, the actions beside each point, and Length in the prompt box. */
export function ExpandChat({ w, a, text, setText }: { w: World; a: Acts; text: string; setText: (v: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div data-pattern="expand" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={300}
        composer={
          <Composer box={box} value={text} onChange={setText} busy={!!w.writing} onStop={a.onStop} stopLabel="Stop adding"
            onSend={() => { a.onSend(text); setText(""); }}
            placeholder={w.noSource !== null && w.settings.noSource === "ask" ? "Give Atlas an example to use" : "Ask Atlas to say more about a point"}
            tools={<LengthMenu w={w} a={a} box={box} />} />
        }>
        <User>{ASK}</User>
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-6">{INTRO}</p>
          <Brief w={w} a={a} />
          {w.asked && <User>{w.asked}</User>}
          {w.reply && <p data-reply tabIndex={-1} className="text-sm leading-6 outline-offset-2">{w.reply}</p>}
        </div>
      </ChatShell>
    </div>
  );
}

/** Shared UI: #deals, where Maya posted the short brief. Jordan asks Atlas for more on one point, for himself. */
export function ExpandShared({ w, onMore, onSend }: { w: World; onMore: () => void; onSend: () => void }) {
  const uid = useId();
  const s = w.shared;
  const extra: Added[] = [{ key: `${SHARED.sec}.d1`, kept: false }, { key: `${SHARED.sec}.ex`, kept: false }];
  return (
    <Card size="sm" data-pattern="expand" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel}</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-sm leading-5"><span className="font-medium">Maya Chen</span> <span className={quiet}>10:42</span></p>
        <p className="text-sm leading-5">{SHARED.post}</p>
        <ol className="flex list-decimal flex-col gap-1.5 border-l-2 pl-8 text-sm leading-5">
          {SECS.map((x) => (
            <li key={x.id}>
              <span className="font-medium">{x.label}:</span> {x.text}
              {s.more && x.id === SHARED.sec && extra.map((e) => <Fragment key={e.key}><AddedLine text={textOf(e)} from={fromOf(e)} fresh mark /></Fragment>)}
            </li>
          ))}
        </ol>
        {!s.more && (
          <Button type="button" size="xs" variant="outline" className="w-fit" data-action="shared-more" onClick={onMore}><Plus aria-hidden />Ask Atlas to say more about Risk</Button>
        )}
        {s.more && !s.sent && (
          <div data-shared-more tabIndex={-1} role="group" aria-label="Added for you" className="flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 outline-offset-2">
            <span className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3" />Only you can see the added lines. Maya&apos;s brief is unchanged.</span>
            <Button type="button" size="xs" className="ml-auto" data-action="shared-send" onClick={onSend}>Suggest to Maya</Button>
          </div>
        )}
        {s.sent && (
          <p data-shared-sent tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Suggested to Maya, with their sources. They show in her brief as added lines to keep or undo.</p>
        )}
      </div>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: marking added text, what happens with no source, and the two rules that always hold. */
export function ExpandSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="expand" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Expanding drafts</p>
      <label htmlFor={`${uid}-m`} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Mark what Atlas adds</span><span className={quiet}>Highlight new sentences until you keep them.</span></span>
        <Switch id={`${uid}-m`} data-setting="mark" checked={w.settings.mark} onCheckedChange={(v) => onSet({ mark: v })} />
      </label>
      <div className={row}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep my wording</span><span className={quiet}>Atlas adds after your sentences and never rewrites them unless you ask.</span></span>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className={row}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say where each added fact came from</span><span className={quiet}>A source on every new sentence, or a mark to check it.</span></span>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-n`} className="text-sm leading-5">When Atlas has no source for something</p>
        <RadioGroup value={w.settings.noSource} onValueChange={(v) => onSet({ noSource: v as World["settings"]["noSource"] })} aria-labelledby={`${uid}-n`} className="gap-2">
          <label htmlFor={`${uid}-na`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-na`} value="ask" data-setting="ask" /><span className="text-sm leading-5">Ask me for one</span></label>
          <label htmlFor={`${uid}-ns`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ns`} value="skip" data-setting="skip" /><span className="text-sm leading-5">Leave it out and say so</span></label>
        </RadioGroup>
      </div>
    </Card>
  );
}

