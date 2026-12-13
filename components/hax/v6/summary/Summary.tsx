"use client";
import { Fragment, useId, useRef, useState } from "react";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Copy, FileText, LoaderCircle, Lock, MessageSquareReply, RefreshCw, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, DOC, FOLLOWS, LEAD, LENGTH_LABEL, POINTS, followOf, leftOut, pointsOf, versionLabel, wordsOf, type FollowId, type Format, type Length, type Point, type Version, type World } from "./model";

// Summary (shadcn/ui): the main points of a long source, each traceable to where it came from. Claude
// and ChatGPT take a PDF in the prompt box and answer with the main point first; both cite the part of
// a file an answer came from; ChatGPT's answer menu rewrites it shorter or longer and keeps the first;
// both say when part of a file couldn't be read. Here: the PDF is a chip in the box; while reading, one
// live line counts the pages and Send is Stop; the summary leads with the main point, then the key
// points, each with its page, which opens the passage in place; a note says what was left out or
// couldn't be read; Adjust writes a shorter, longer or prose version and keeps the first; follow-up chips
// dig into a section; and in a channel the summary is posted with its pages and its gaps.

export type Acts = {
  onSend: () => void; onStop: () => void; onAgain: () => void;
  onSource: (i: number | null) => void; onOpenPage: (page: number) => void;
  onAdjust: (how: "shorter" | "longer" | "format") => void; onShow: (i: number) => void;
  onFollow: (id: FollowId) => void; onCopy: () => void;
};

/** The PDF as a chip: in the prompt box before sending, and above the message after. */
function DocChip({ className = "" }: { className?: string }) {
  return (
    <span data-doc className={`flex min-w-0 max-w-[280px] items-center gap-2 rounded-lg border bg-background p-1.5 ${className}`}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted"><FileText aria-hidden className="size-4" /></span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-xs font-medium leading-4">{DOC.name}</span>
        <span className="text-xs leading-4 text-muted-foreground">PDF · {DOC.pages} pages</span>
      </span>
    </span>
  );
}

/** A point's page: opens the passage it came from, in place. */
function PageRef({ p, i, w, a }: { p: Point; i: number; w: World; a: Acts }) {
  return (
    <FlyoutPanel open={w.source === i} onOpenChange={(v) => a.onSource(v ? i : null)} side="bottom" width={320} label={`Page ${p.page}: ${p.section}`}
      trigger={<button type="button" data-page={p.page} className="ml-1 inline-flex h-5 items-center rounded-md border bg-muted/60 px-1.5 align-[1px] text-[11px] font-medium leading-4 text-muted-foreground hover:text-foreground aria-expanded:border-foreground aria-expanded:text-foreground">p. {p.page}</button>}>
      <div className="flex flex-col gap-2.5">
        <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><FileText aria-hidden className="size-3.5" />Page {p.page} · {p.section}</span>
        <blockquote className="border-l-2 pl-3 text-sm leading-5">{p.quote}</blockquote>
        <Button type="button" size="sm" variant="outline" className="self-start" data-open-page={p.page} onClick={() => a.onOpenPage(p.page)}><BookOpen aria-hidden />Open page {p.page}</Button>
      </div>
    </FlyoutPanel>
  );
}

/** Adjust: a menu on the answer, as in ChatGPT's answer menu; each pick writes a new version and keeps this one. */
function AdjustMenu({ v, a }: { v: Version; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={300} label="Adjust this summary" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="adjust" className={toolClass}><RefreshCw aria-hidden />Adjust<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="text-xs font-normal leading-4 text-muted-foreground">Writes a new version. This one is kept.</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-adjust="shorter" disabled={v.length === "short"} className="items-start py-1.5" onSelect={() => a.onAdjust("shorter")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Shorter</span><span className="text-xs leading-4 text-muted-foreground">{v.length === "short" ? "Already the shortest: the main point and 3 key points." : v.length === "detailed" ? "Drops the detail under each point." : "The main point and the 3 key points that carry it."}</span></span>
      </DropdownMenuItem>
      <DropdownMenuItem data-adjust="longer" disabled={v.length === "detailed"} className="items-start py-1.5" onSelect={() => a.onAdjust("longer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Longer</span><span className="text-xs leading-4 text-muted-foreground">{v.length === "detailed" ? "Already the longest: a line of detail under each point." : v.length === "short" ? "All 5 key points." : "Adds a line of detail, with figures, under each point."}</span></span>
      </DropdownMenuItem>
      <DropdownMenuItem data-adjust="format" className="items-start py-1.5" onSelect={() => a.onAdjust("format")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{v.format === "prose" ? "As key points" : "As a paragraph"}</span><span className="text-xs leading-4 text-muted-foreground">{v.format === "prose" ? "One point per line, each with its page." : "The same points as prose, pages kept."}</span></span>
      </DropdownMenuItem>
    </FlyoutMenu>
  );
}

/** The summary itself: the main point first, then the key points, each with its page; then what was left out. */
function SummaryBody({ v, w, a }: { v: Version; w: World; a: Acts }) {
  const pts = pointsOf(v);
  const idx = (p: Point) => POINTS.indexOf(p);
  const sentence = (p: Point) => (v.length === "detailed" ? <>{p.text} <span className="text-muted-foreground">{p.detail}</span></> : p.text);
  return (
    <div className="flex flex-col gap-2.5">
      <p data-lead className="text-sm font-medium leading-6">{LEAD}</p>
      {v.format === "prose" ? (
        // a div, not a p: each page opens a panel, which can't sit inside a paragraph
        <div data-prose className="text-sm leading-6">
          {pts.map((p) => <Fragment key={p.page}>{sentence(p)}{w.pages && <PageRef p={p} i={idx(p)} w={w} a={a} />}{" "}</Fragment>)}
        </div>
      ) : (
        <ul aria-label="Key points" className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-6 marker:text-muted-foreground">
          {pts.map((p) => <li key={p.page}>{sentence(p)}{w.pages && <PageRef p={p} i={idx(p)} w={w} a={a} />}</li>)}
        </ul>
      )}
      <p data-left-out className="flex items-start gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2 text-xs leading-4">
        <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium">Not in this summary. </span>{leftOut(w.pages)}</span>
      </p>
    </div>
  );
}

/** Chat: the PDF in the box, one live line while it reads, then the summary with Adjust and follow-ups. */
export function SummaryChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const v = w.versions[w.shown];
  const sent = w.phase !== "attached";
  const left = FOLLOWS.filter((f) => !w.asked.includes(f.id));
  return (
    <div data-pattern="summary" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={500}
        composer={sent ? (
          <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Ask about this report"
            busy={w.phase === "reading"} onStop={a.onStop} stopLabel="Stop reading"
            note={w.phase === "reading" ? "Atlas is reading the report. Stop keeps nothing; you can summarize again." : "Answers come from this report only, with the page each one is from."} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(); setText(""); }} placeholder="Ask about this file"
            top={<DocChip />} note={`Atlas reads all ${DOC.pages} pages before it answers.`} />
        )}>
        {!sent && <p className="text-sm leading-5 text-muted-foreground">What should I look into?</p>}
        {sent && (
          <div className="flex max-w-[85%] flex-col items-end gap-1.5 self-end">
            <DocChip />
            <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
          </div>
        )}
        {w.phase === "reading" && (
          <p data-reading role="status" className="flex items-center gap-2 text-sm leading-5 text-muted-foreground">
            <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Reading {DOC.name} · page {Math.min(w.read, DOC.pages)} of {DOC.pages}
          </p>
        )}
        {w.phase === "stopped" && (
          <div data-stopped tabIndex={-1} className="flex flex-col items-start gap-2 outline-offset-2">
            <p className="text-sm leading-5 text-muted-foreground">Stopped by you at page {w.read} of {DOC.pages}. Nothing was summarized: a summary of part of the report could miss its main point.</p>
            <Button type="button" size="sm" variant="outline" data-action="again" onClick={a.onAgain}><RefreshCw aria-hidden />Summarize again</Button>
          </div>
        )}
        {w.phase === "done" && v && (
          <section data-answer tabIndex={-1} aria-label="Atlas's summary" className="flex flex-col gap-2 outline-offset-2">
            <span className="text-xs leading-4 text-muted-foreground">Read all {DOC.pages} pages</span>
            <SummaryBody v={v} w={w} a={a} />
            <div className="flex flex-wrap items-center gap-1">
              <Button type="button" size="sm" variant="ghost" className={toolClass} data-action="copy" onClick={a.onCopy}><Copy aria-hidden />Copy</Button>
              <AdjustMenu v={v} a={a} />
              {w.versions.length > 1 && (
                <span className="flex items-center gap-0.5 text-xs tabular-nums leading-4 text-muted-foreground">
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous version" data-pager="prev" disabled={w.shown === 0} onClick={() => a.onShow(w.shown - 1)}><ChevronLeft aria-hidden /></Button>
                  {w.shown + 1} / {w.versions.length}
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="Next version" data-pager="next" disabled={w.shown === w.versions.length - 1} onClick={() => a.onShow(w.shown + 1)}><ChevronRight aria-hidden /></Button>
                </span>
              )}
              <span className="ml-auto text-xs leading-4 text-muted-foreground">{versionLabel(v)} · {wordsOf(v)} words</span>
            </div>
            {w.asked.map((id) => {
              const f = followOf(id);
              return (
                <Fragment key={id}>
                  <p className="mt-2 max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{f.label}</p>
                  <div data-follow={id} tabIndex={-1} className="flex flex-col gap-1.5 outline-offset-2">
                    <p className="text-sm leading-6">{f.answer}</p>
                    <span className="flex flex-wrap items-center gap-1 text-xs leading-4 text-muted-foreground">From {f.pages.map((pg) => <Badge key={pg} variant="outline" className="font-normal">p. {pg}</Badge>)}</span>
                  </div>
                </Fragment>
              );
            })}
            {left.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label="Follow-up questions">
                {left.map((f) => <Button key={f.id} type="button" size="sm" variant="outline" className="h-7 rounded-full px-3 text-xs font-normal" data-ask={f.id} onClick={() => a.onFollow(f.id)}>{f.label}</Button>)}
              </div>
            )}
          </section>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the summary posted in #cs-leads with its pages and gaps; anyone can ask about the report in the thread. */
export function SummaryShared({ w, onAsk, onOpen }: { w: World; onAsk: () => void; onOpen: () => void }) {
  const uid = useId();
  const v: Version = { length: "short", format: "bullets" };
  return (
    <Card size="sm" data-pattern="summary" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="flex items-center gap-1.5 text-sm font-medium leading-5">#cs-leads · Maya Chen shared a summary<Badge variant="secondary">Atlas</Badge></p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people in #cs-leads · you're Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2.5 border-t pt-3">
        <DocChip />
        <p className="text-sm font-medium leading-6">{LEAD}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-6 marker:text-muted-foreground">
          {pointsOf(v).map((p) => <li key={p.page}>{p.text}{w.pages && <span className="ml-1 text-xs text-muted-foreground">p. {p.page}</span>}</li>)}
        </ul>
        <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{leftOut(w.pages)}</p>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Short · 3 points, summarized from all {DOC.pages} pages. The report is shared with #cs-leads.</span>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="outline" data-action="open-report" onClick={onOpen}><BookOpen aria-hidden />Open the report</Button>
          {!w.thread && <Button type="button" size="sm" variant="outline" data-action="ask-thread" onClick={onAsk}><MessageSquareReply aria-hidden />Ask in thread: Which account renews first?</Button>}
        </div>
      </div>
      {w.thread && (
        <div data-thread tabIndex={-1} className="ml-3 flex flex-col gap-2 border-l pl-3 outline-offset-2">
          <p className="text-xs leading-4"><span className="font-medium">Jordan Lee</span> · Which account renews first?</p>
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-1.5 text-xs font-medium leading-4">Atlas<Badge variant="secondary">AI</Badge></p>
            <p className="text-sm leading-5">Northwind, on 14 Feb. Bluefin follows on 2 Mar and Kestrel on 21 Mar.<span className="ml-1 text-xs text-muted-foreground">p. 7</span></p>
            <p className="text-xs leading-4 text-muted-foreground">Answered from the report only, which everyone in #cs-leads can open.</p>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: what a new summary starts as; the main point first and the gaps note are always on. */
export function SummarySettings({ w, onLength, onFormat, onPages }: { w: World; onLength: (l: Length) => void; onFormat: (f: Format) => void; onPages: (v: boolean) => void }) {
  const uid = useId();
  const LEN: { id: Length; note: string }[] = [
    { id: "short", note: "The main point and the 3 key points that carry it." },
    { id: "medium", note: "The main point and 5 key points." },
    { id: "detailed", note: "5 key points, each with a line of detail and figures." },
  ];
  return (
    <Card size="sm" data-pattern="summary" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">New summaries start</p>
        <p className="text-xs leading-4 text-muted-foreground">Adjust on a summary changes that one only.</p>
      </div>
      <RadioGroup value={w.length} onValueChange={(v) => onLength(v as Length)} aria-labelledby={`${uid}-h`} className="gap-2">
        {LEN.map((l) => (
          <label key={l.id} htmlFor={`${uid}-${l.id}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${l.id}`} value={l.id} data-setting={`length-${l.id}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{LENGTH_LABEL[l.id]}</span><span className="text-xs leading-4 text-muted-foreground">{l.note}</span></span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-f`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Write as a paragraph</span><span className="text-xs leading-4 text-muted-foreground">{w.format === "prose" ? "On: the key points as prose, pages kept." : "Off: one key point per line."}</span></label>
        <Switch id={`${uid}-f`} data-setting="prose" checked={w.format === "prose"} onCheckedChange={(v) => onFormat(v ? "prose" : "bullets")} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-p`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show the page for each point</span><span className="text-xs leading-4 text-muted-foreground">{w.pages ? "On: each page opens the passage it came from." : "Off: pages are hidden. Ask Atlas where a point came from."}</span></label>
        <Switch id={`${uid}-p`} data-setting="pages" checked={w.pages} onCheckedChange={onPages} />
      </div>
      {[["Lead with the main point", "One sentence that says what the report means, before the key points."], ["Say what was left out", "Pages that couldn't be read, and parts skipped, under every summary."]].map(([t, n]) => (
        <div key={t} className="flex items-start justify-between gap-3 border-t pt-3">
          <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">{t}</span><span className="text-xs leading-4 text-muted-foreground">{n}</span></div>
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
        </div>
      ))}
    </Card>
  );
}

