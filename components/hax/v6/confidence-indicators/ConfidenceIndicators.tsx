"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { CalendarDays, Check, ChevronDown, ChevronUp, CircleCheck, CircleDashed, CircleHelp, Copy, FileSearch, Globe, LoaderCircle, Lock, RefreshCw, Search, Split, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ALL, ASK, AT, BASIS, CHANGED, CLAIMS, KIND, claimOf, type Claim, type ClaimId, type Kind, type World } from "./model";

// Confidence Indicators (shadcn/ui): how sure an answer is, said the way Claude, ChatGPT and Codex say
// it, never as a score. Claims that came from a source carry a source chip; the ones that need
// checking are quietly underlined and open to why, in plain words (old data, an estimate, no source,
// sources that disagree), with Check this, which searches or re-reads the source and strikes through
// what changed. Under the answer, Codex-style, a line says what it was based on and what wasn't
// checked; under the prompt box, the standing "can make mistakes" line.

export type Acts = {
  onReason: (id: ClaimId | null) => void; onCheck: (ids: ClaimId[]) => void;
  onList: (v: boolean) => void; onBasis: (v: boolean) => void;
};

const KIND_ICON: Record<Kind, ReactNode> = {
  old: <CalendarDays aria-hidden className="size-3.5" />,
  estimate: <CircleHelp aria-hidden className="size-3.5" />,
  nosource: <CircleDashed aria-hidden className="size-3.5" />,
  conflict: <Split aria-hidden className="size-3.5" />,
};

/** A source chip after a claim, as Claude and ChatGPT put one after a searched claim. */
const Src = ({ children }: { children: ReactNode }) => (
  <Badge variant="secondary" className="ml-1 h-5 rounded-full px-2 align-[1px] text-[11px] font-normal text-muted-foreground">{children}</Badge>
);

// A claim is a button that wraps with the sentence (a <button> can't), so Enter and Space press it here.
const pressOnKey = (e: KeyboardEvent<HTMLElement>) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); }
};

const isDone = (w: World, id: ClaimId) => w.before || w.checked.includes(id);

/** What checking found: the new wording or the same one, where it came from, and when. */
function Found({ c, before }: { c: Claim; before: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-1.5 text-xs font-medium leading-4">
        <CircleCheck aria-hidden className="size-3.5" />{c.after ? "Checked: changed" : `Checked: still ${KIND[c.kind].label.toLowerCase()}`}
      </span>
      <p className="text-sm leading-5">{c.found}</p>
      {c.after && <p className="text-xs leading-4 text-muted-foreground">{before ? "Atlas's first draft said" : "Was"}: “{c.text}”</p>}
      <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><FileSearch aria-hidden className="size-3.5" />{c.source} · {before ? "checked before answering" : `checked at ${AT}`}</span>
    </div>
  );
}

/** One claim in the answer: underlined while it needs checking, a spinner while it's checked, then
 *  the change struck through with where the new wording came from. */
function ClaimText({ c, w, a, src }: { c: Claim; w: World; a: Acts; src?: string }) {
  const [seen, setSeen] = useState(false);
  if (w.checking.includes(c.id)) return (
    <span data-claim={c.id} tabIndex={-1} aria-busy="true" className="text-muted-foreground outline-offset-2">
      {c.text}<LoaderCircle aria-hidden className="ml-1 inline size-3.5 animate-spin align-[-2px]" /><span className="sr-only"> (checking)</span>
    </span>
  );
  if (isDone(w, c.id)) return (
    <span data-claim={c.id} data-checked tabIndex={-1} className="outline-offset-2">
      {c.after && !w.before ? <><s className="text-muted-foreground">{c.text}</s> {c.after}</> : (c.after ?? c.text)}
      {src && <Src>{src}</Src>}
      <FlyoutPanel open={seen} onOpenChange={setSeen} side="bottom" width={300} label={`What checking found: ${c.after ?? c.text}`}
        trigger={<button type="button" data-found={c.id} className="ml-1 inline-flex items-center gap-1 rounded-full border px-1.5 align-[1px] text-[11px] leading-4 text-muted-foreground hover:text-foreground">
          <Check aria-hidden className="size-3" />{c.after ? "Changed" : "Still an estimate"}</button>}>
        <Found c={c} before={w.before} />
      </FlyoutPanel>
    </span>
  );
  if (!w.mark) return <span data-claim={c.id} tabIndex={-1}>{c.text}</span>;
  return (
    <FlyoutPanel open={w.reason === c.id} onOpenChange={(o) => a.onReason(o ? c.id : null)} side="bottom" width={320} label={`Why to check: ${KIND[c.kind].label}`} returnFocus={false}
      trigger={<span role="button" tabIndex={0} data-claim={c.id} aria-description={`${KIND[c.kind].label}: needs checking`} onKeyDown={pressOnKey}
        className="cursor-pointer rounded-sm underline decoration-muted-foreground decoration-dotted decoration-[1.5px] underline-offset-4 outline-offset-2 [box-decoration-break:clone] hover:decoration-foreground aria-expanded:bg-muted">{c.text}</span>}>
      <div data-reason={c.id} className="flex flex-col gap-2.5">
        <span className="flex items-center gap-1.5"><Badge variant="outline" className="gap-1">{KIND_ICON[c.kind]}{KIND[c.kind].label}</Badge></span>
        <p className="text-sm font-medium leading-5">{KIND[c.kind].sure}</p>
        <p className="text-sm leading-5 text-muted-foreground">{c.why}</p>
        <div className="flex flex-col gap-1.5 border-t pt-2.5">
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" data-check={c.id} onClick={() => a.onCheck([c.id])}><Search aria-hidden />Check this</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => a.onReason(null)}>Leave it</Button>
          </div>
          <span className="text-xs leading-4 text-muted-foreground">{c.check}</span>
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** "N to check": every claim that needs checking, with Check all. */
function ToCheck({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLElement | null> }) {
  const left = ALL.filter((id) => !isDone(w, id) && !w.checking.includes(id));
  const changed = CLAIMS.filter((c) => isDone(w, c.id) && c.after).length;
  if (!left.length && !w.checking.length) return (
    <span data-all-checked tabIndex={-1} className="flex items-center gap-1 text-xs leading-4 text-muted-foreground outline-offset-2"><CircleCheck aria-hidden className="size-3.5" />All checked · {changed} changed</span>
  );
  if (!left.length) return <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><LoaderCircle aria-hidden className="size-3.5 animate-spin" />Checking {w.checking.length}…</span>;
  return (
    <FlyoutPanel open={w.list} onOpenChange={a.onList} side="top" width={360} box={box} label="Claims to check" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" className={toolClass} data-action="to-check"><CircleHelp aria-hidden />{left.length} to check<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2.5">
        <p className="text-xs leading-4 text-muted-foreground">These came from old data, an estimate, no source, or sources that disagree. The rest of the answer has a source.</p>
        <ul className="flex flex-col gap-2">
          {CLAIMS.map((c) => {
            const busy = w.checking.includes(c.id), done = isDone(w, c.id);
            return (
              <li key={c.id} className="flex items-start justify-between gap-2 border-t pt-2">
                <span className="flex min-w-0 flex-col gap-1">
                  <Badge variant="outline" className="gap-1 self-start">{KIND_ICON[c.kind]}{KIND[c.kind].label}</Badge>
                  <span className="text-xs leading-4">{c.after && done ? c.after : c.text}</span>
                </span>
                {done ? <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="size-3.5" />{c.after ? "Changed" : "Checked"}</span>
                  : busy ? <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><LoaderCircle aria-hidden className="size-3.5 animate-spin" />Checking</span>
                  : <Button type="button" size="sm" variant="outline" className="h-7 shrink-0 px-2 text-xs" onClick={() => a.onCheck([c.id])}>Check</Button>}
              </li>
            );
          })}
        </ul>
        <Button type="button" size="sm" data-action="check-all" className="self-start" onClick={() => a.onCheck(left)}><Search aria-hidden />Check all {left.length}</Button>
      </div>
    </FlyoutPanel>
  );
}

/** What the answer was based on, the way Codex reports what it ran and what it couldn't. */
function Basis({ w, uid }: { w: World; uid: string }) {
  const web = isDone(w, "rival");
  return (
    <ul id={`${uid}-basis`} data-basis className="ml-3 flex flex-col gap-1.5 border-l pl-3">
      {BASIS.map((b) => {
        const fresh = b.by && isDone(w, b.by);
        return (
          <li key={b.id} className="flex items-start gap-1.5 text-xs leading-4">
            <Check aria-hidden className="mt-px size-3.5 shrink-0" />
            <span>Read {b.what} <span className="text-muted-foreground">· {fresh ? b.fresh : b.when}</span></span>
          </li>
        );
      })}
      <li className="flex items-start gap-1.5 text-xs leading-4">
        {web ? <Check aria-hidden className="mt-px size-3.5 shrink-0" /> : <CircleDashed aria-hidden className="mt-px size-3.5 shrink-0" />}
        <span>{web ? <>Searched the web <span className="text-muted-foreground">· brightwave.com/pricing</span></> : <>Didn't search the web. <span className="text-muted-foreground">One claim (Brightwave) is from Atlas's own knowledge.</span></>}</span>
      </li>
    </ul>
  );
}

/** Chat: the answer, its claims and source chips, and the checks under it. */
export function ConfidenceChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLElement>(null);
  const [reply, setReply] = useState("");
  const C = (id: ClaimId, src?: string) => <ClaimText c={claimOf(id)} w={w} a={a} src={src} />;
  const changedNow = CLAIMS.filter((c) => w.checked.includes(c.id) && c.after).length;
  return (
    <div data-pattern="confidence-indicators" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={500}
        composer={<Composer box={box} value={reply} onChange={setReply} onSend={() => setReply("")} placeholder="Reply to Atlas" note="Atlas can make mistakes. Check important info." />}>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        <section ref={answer} data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-3 outline-offset-2">
          {w.before ? (
            <span className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><CircleCheck aria-hidden className="mt-px size-3.5 shrink-0" />Checked 4 claims before answering, which took about 40 s longer. {CHANGED} changed; 1 is still an estimate.</span>
          ) : changedNow > 0 && (
            <span data-updated className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><RefreshCw aria-hidden className="mt-px size-3.5 shrink-0" />Updated at {AT} after checking: {changedNow} {changedNow === 1 ? "claim" : "claims"} changed. The earlier wording is struck through.</span>
          )}
          <div className="text-sm leading-7">Northwind renews on 14 Feb for €180k a year<Src>Salesforce</Src>. {C("seats", "Usage · today")}.</div>
          <div className="text-sm leading-7">Dana Ito, their CFO, said on the 4 Dec call that they'd rather sign for one year<Src>Call notes</Src>, and {C("discount", "Call notes · 01:45")}. {C("rival", "brightwave.com")}, so expect it to come up.</div>
          <div className="text-sm leading-7">{C("tickets", "Zendesk")}; I'd raise that before pricing does.</div>
          <div className="flex flex-wrap items-center gap-1">
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Copy" className="text-muted-foreground"><Copy aria-hidden /></Button>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Retry" className="text-muted-foreground"><RefreshCw aria-hidden /></Button>
            {w.basisLine && (
              <Button type="button" size="sm" variant="ghost" className={toolClass} aria-expanded={w.basis} aria-controls={`${uid}-basis`} data-action="basis" onClick={() => a.onBasis(!w.basis)}>
                <FileSearch aria-hidden />Based on 5 sources{isDone(w, "rival") ? " and the web" : " · didn't search the web"}
                {w.basis ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
              </Button>
            )}
            <span className="ml-auto"><ToCheck w={w} a={a} box={answer} /></span>
          </div>
          {w.basisLine && w.basis && <Basis w={w} uid={uid} />}
        </section>
      </ChatShell>
    </div>
  );
}

/** Shared UI: Maya's brief in #deals. Markers travel with it, so no one reads an estimate as a fact. */
export function ConfidenceShared({ w, onCheck }: { w: World; onCheck: () => void }) {
  const uid = useId();
  const seats = claimOf("seats"), rival = claimOf("rival"), tickets = claimOf("tickets"), discount = claimOf("discount");
  const Row = ({ children, id }: { children: ReactNode; id?: string }) => <li data-row={id} tabIndex={id ? -1 : undefined} className="flex flex-col gap-1 border-t pt-2.5 outline-offset-2">{children}</li>;
  return (
    <Card size="sm" data-pattern="confidence-indicators" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#deals · Maya Chen shared Atlas's Northwind brief</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />10:16 · 8 people can see this · you're Jordan Lee</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        <Row>
          <span className="text-sm leading-5"><s className="text-muted-foreground">{rival.text}</s> {rival.after}<Src>brightwave.com</Src></span>
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><CircleCheck aria-hidden className="size-3.5" />Checked by Maya at {AT}: it had no source.</span>
        </Row>
        <Row>
          <span className="text-sm leading-5"><s className="text-muted-foreground">{tickets.text}</s> {tickets.after}<Src>Zendesk</Src></span>
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Checked by Maya at {AT}. You can't open Zendesk; Maya can.</span>
        </Row>
        <Row id="seats">
          {w.shared.checked ? (
            <>
              <span className="text-sm leading-5"><s className="text-muted-foreground">{seats.text}</s> {seats.after}<Src>Usage · today</Src></span>
              <span data-shared-checked className="flex items-center gap-1 text-xs leading-4"><CircleCheck aria-hidden className="size-3.5" />Checked by you at 10:21. Maya and the channel see the new figure.</span>
            </>
          ) : (
            <>
              <span className="text-sm leading-5 underline decoration-muted-foreground decoration-dotted decoration-[1.5px] underline-offset-4">{seats.text}</span>
              <span className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="gap-1">{KIND_ICON.old}Old data</Badge>
                <span className="text-xs leading-4 text-muted-foreground">From the 3 Dec usage export, 7 days old.</span>
                {w.shared.checking
                  ? <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><LoaderCircle aria-hidden className="size-3.5 animate-spin" />Reading today's usage export…</span>
                  : <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="shared-check" onClick={onCheck}><Search aria-hidden />Check this</Button>}
              </span>
            </>
          )}
        </Row>
        <Row>
          <span className="text-sm leading-5 underline decoration-muted-foreground decoration-dotted decoration-[1.5px] underline-offset-4">They'll likely ask for about 15% off.</span>
          <span className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="gap-1">{KIND_ICON.estimate}Estimate</Badge><span className="text-xs leading-4 text-muted-foreground">{discount.found}</span></span>
        </Row>
      </ul>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Markers stay on a shared copy, so no one reads an estimate as a fact. A check by anyone updates it for everyone.</p>
    </Card>
  );
}

/** Settings panel: how claims that need checking are handled. No score, ever. */
export function ConfidenceSettings({ w, onMark, onBefore, onBasisLine }: { w: World; onMark: (v: boolean) => void; onBefore: (v: boolean) => void; onBasisLine: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="confidence-indicators" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">When a claim needs checking</p>
      <RadioGroup value={w.before ? "before" : "mark"} onValueChange={(v) => onBefore(v === "before")} aria-labelledby={`${uid}-h`} className="gap-2">
        {([["mark", "Mark it, and I'll check what matters", "Answers come straight away. Claims to check are underlined, with Check this."], ["before", "Check it before answering", "Atlas searches and re-reads sources first. Slower, about 40 s on a brief like this."]] as const).map(([v, t, d]) => (
          <label key={v} htmlFor={`${uid}-${v}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${v}`} value={v} data-setting={`when-${v}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{t}</span><span className="text-xs leading-4 text-muted-foreground">{d}</span></span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-m`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Underline claims that need checking</span><span className="text-xs leading-4 text-muted-foreground">{w.mark ? "On: a dotted underline opens to why." : "Off: no underline. The answer still says “likely” or “I couldn't confirm”, and the list under it still has them."}</span></label>
        <Switch id={`${uid}-m`} data-setting="underline" checked={w.mark} onCheckedChange={onMark} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-b`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say what each answer was based on</span><span className="text-xs leading-4 text-muted-foreground">{w.basisLine ? "On: a line under the answer lists what Atlas read, and what it didn't check." : "Off: source chips only."}</span></label>
        <Switch id={`${uid}-b`} data-setting="basis" checked={w.basisLine} onCheckedChange={onBasisLine} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Confidence as a percentage</span><span className="text-xs leading-4 text-muted-foreground">Atlas can't measure its own accuracy that precisely, so it says why a claim needs checking instead.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Never</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">The note under the prompt box</span><span className="text-xs leading-4 text-muted-foreground">“Atlas can make mistakes. Check important info.”</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="flex items-center gap-1 border-t pt-3 text-xs leading-4 text-muted-foreground"><Globe aria-hidden className="size-3.5" />Check this may search the web. Your workspace's search settings apply.</p>
    </Card>
  );
}
