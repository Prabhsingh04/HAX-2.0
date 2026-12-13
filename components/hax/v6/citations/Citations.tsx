"use client";
import { Fragment, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, CircleHelp, Copy, FileCode, FileText, Flag, Globe, LayoutDashboard, Link2, Lock, RotateCcw, Search, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer } from "../patterns/Composer";
import { ASK, INFERENCE_WHY, PARAS, SEARCHED, SOURCES, citesOf, numbered, type Claim, type ClaimId, type Kind, type Source, type SourceId, type World } from "./model";

// Citations (shadcn/ui): the mark right after a claim that says where it came from. ChatGPT ends a
// sentence with a source pill (the site, "+2" for more) whose card shows the title, site, date and a
// snippet, with arrows through the stacked sources; Claude's card shows the passage the sentence rests
// on; Codex cites code as path:line, opening the file there. A sentence with no source says "No
// source" instead of borrowing one, and a citation that doesn't say what the sentence claims can be
// flagged and is checked again. Every source for the answer, listed together, is References.

export type Acts = {
  onOpen: (id: ClaimId | null) => void; onIdx: (i: number) => void;
  onFlag: (claim: ClaimId, source: SourceId | null) => void; onRecheck: () => void;
  onSearch: () => void; onVisit: (s: Source) => void; onCopy: () => void;
};

const KIND_ICON: Record<Kind, (p: { className?: string }) => ReactNode> = {
  data: (p) => <LayoutDashboard aria-hidden {...p} />,
  doc: (p) => <FileText aria-hidden {...p} />,
  code: (p) => <FileCode aria-hidden {...p} />,
  web: (p) => <Globe aria-hidden {...p} />,
};
const KindIcon = ({ kind, className = "size-3.5 shrink-0" }: { kind: Kind; className?: string }) => KIND_ICON[kind]({ className });

/** The passage, with the words that say what the claim says marked (Claude's cited text). */
function Passage({ s }: { s: Source }) {
  const i = s.mark ? s.quote.indexOf(s.mark) : -1;
  const body = i < 0 ? s.quote : <>{s.quote.slice(0, i)}<mark className="rounded-sm bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)] px-0.5 text-foreground">{s.mark}</mark>{s.quote.slice(i + s.mark!.length)}</>;
  return <blockquote className="border-l-2 pl-2 text-sm leading-5 text-muted-foreground">{body}</blockquote>;
}

/** A code citation (Codex): the lines around it, the cited line marked, and where to open it. */
function CodeLines({ s }: { s: Source }) {
  const c = s.code!;
  return (
    <div className="overflow-x-auto rounded-md border bg-muted/40 py-1 font-mono text-xs leading-5" role="group" aria-label={`${c.path}, lines ${c.lines[0].n} to ${c.lines[c.lines.length - 1].n}`}>
      {c.lines.map((l) => (
        <div key={l.n} className={cn("flex gap-3 px-2 whitespace-pre", l.n === c.line && "bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)] text-foreground")} aria-current={l.n === c.line ? "true" : undefined}>
          <span className="w-5 shrink-0 text-right tabular-nums text-muted-foreground">{l.n}</span><span>{l.t}</span>
        </div>
      ))}
    </div>
  );
}

const pillClass = "ml-1 inline-flex h-5 max-w-[13rem] cursor-pointer items-center gap-1 rounded-full px-1.5 align-[1px] text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground data-[state=open]:border-foreground/30 data-[state=open]:text-foreground";

/** What the mark after a sentence says: the site (and +N), path:line for code, or numbers. */
function PillLabel({ cites, w, flagged }: { cites: Source[]; w: World; flagged: boolean }) {
  const all = numbered(w);
  if (w.style === "numbers") return <>{cites.map((s) => all.indexOf(s) + 1).join(", ")}{flagged && <Flag aria-hidden className="size-3" />}</>;
  const s = cites[0];
  return (
    <>
      {s.kind !== "code" && <KindIcon kind={s.kind} className="size-3 shrink-0" />}
      <span className={cn("truncate", s.kind === "code" && "font-mono")}>{s.site}</span>
      {cites.length > 1 && <span className="tabular-nums">+{cites.length - 1}</span>}
      {flagged && <Flag aria-hidden className="size-3 shrink-0" />}
    </>
  );
}

/** Hover (mouse only, if the setting allows) opens the card after a beat; a click, Enter or Space toggles it. */
function useHover(enabled: boolean, open: boolean, set: (o: boolean) => void) {
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const later = (next: boolean, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => set(next), ms); };
  return {
    hover: enabled ? {
      onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") later(true, 200); },
      onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") later(false, 250); },
    } : {},
    toggle: () => { window.clearTimeout(timer.current); set(!open); },
  };
}

// closing a card puts focus back on its mark, unless focus has already gone somewhere on purpose (a state in the list)
const stayPut = (content: HTMLElement | null) => (e: Event) => {
  const a = document.activeElement;
  if (a && a !== document.body && !content?.contains(a)) e.preventDefault();
};

/** One claim's citation: the pill, and the card it opens, stepping through its sources. */
function Citation({ c, w, a }: { c: Claim; w: World; a: Acts }) {
  const cites = citesOf(c, w);
  const open = w.open === c.id;
  const idx = Math.min(w.idx, cites.length - 1);
  const s = cites[idx];
  const flag = w.flagged && w.flagged.claim === c.id ? w.flagged : null;
  const flaggedHere = !!flag && !w.rechecked;
  const content = useRef<HTMLDivElement>(null);
  const { hover, toggle } = useHover(w.hover, open, (o) => a.onOpen(o ? c.id : null));
  const label = `Source${cites.length > 1 ? "s" : ""} for this sentence: ${cites.map((x) => x.kind === "code" ? x.site : `${x.title}, ${x.site}`).join("; ")}${flaggedHere ? ". You flagged one." : ""}`;
  return (
    <Popover open={open} onOpenChange={(o) => a.onOpen(o ? c.id : null)}>
      <PopoverTrigger asChild {...hover} onClick={(e) => { e.preventDefault(); toggle(); }}>
        <Badge asChild variant="secondary" className={cn(pillClass, flaggedHere && "border-dashed border-foreground/40")}>
          <button type="button" data-cite={c.id} aria-label={label}><PillLabel cites={cites} w={w} flagged={flaggedHere} /></button>
        </Badge>
      </PopoverTrigger>
      <PopoverContent ref={content} align="start" collisionPadding={16} {...hover} data-card={c.id}
        className="flex w-[22rem] max-w-[calc(100vw-32px)] flex-col gap-2.5 p-3"
        onOpenAutoFocus={(e) => e.preventDefault()} onCloseAutoFocus={stayPut(content.current)}>
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground"><KindIcon kind={s.kind} /><span className={cn("truncate", s.kind === "code" && "font-mono")}>{s.site}</span></span>
          {cites.length > 1 && (
            <span className="flex shrink-0 items-center gap-0.5">
              <Button type="button" size="icon-sm" variant="ghost" className="size-6" aria-label="Previous source" data-action="prev" disabled={idx === 0} onClick={() => a.onIdx(idx - 1)}><ChevronLeft aria-hidden /></Button>
              <span className="text-xs tabular-nums leading-4 text-muted-foreground" aria-live="polite">{idx + 1} of {cites.length}</span>
              <Button type="button" size="icon-sm" variant="ghost" className="size-6" aria-label="Next source" data-action="next" disabled={idx === cites.length - 1} onClick={() => a.onIdx(idx + 1)}><ChevronRight aria-hidden /></Button>
            </span>
          )}
        </div>
        <div className="flex flex-col gap-0.5">
          <p className={cn("text-sm font-medium leading-5", s.kind === "code" && "font-mono")}>{s.kind === "code" ? `${s.code!.path}, line ${s.code!.line}` : s.title}</p>
          <p className="text-xs leading-4 text-muted-foreground">{s.where} · {s.date}</p>
        </div>
        {s.kind === "code" ? <CodeLines s={s} /> : <Passage s={s} />}
        {flag && flag.source === s.id && !w.rechecked ? (
          <div data-flagged className="flex flex-col gap-2 rounded-md border border-dashed p-2">
            <p className="flex items-start gap-1.5 text-xs leading-4"><Flag aria-hidden className="mt-px size-3.5 shrink-0" />You flagged this: it doesn't say what the sentence claims. Atlas will read it again.</p>
            <span className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" className="h-7 px-2 text-xs" data-action="recheck" onClick={a.onRecheck}><RotateCcw aria-hidden />Check it again now</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="unflag" onClick={() => a.onFlag(c.id, null)}>Remove flag</Button>
            </span>
          </div>
        ) : (
          <span className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="visit" onClick={() => a.onVisit(s)}>
              <Link2 aria-hidden />{s.kind === "code" ? `Open at line ${s.code!.line}` : s.kind === "web" ? "Open page" : `Open in ${s.site}`}
            </Button>
            {!(flag && w.rechecked) && (
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="flag" onClick={() => a.onFlag(c.id, s.id)}><Flag aria-hidden />Doesn't say this</Button>
            )}
          </span>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** A sentence with no source: it says so, and can be sent back to look for one. */
function NoSource({ w, a }: { w: World; a: Acts }) {
  const open = w.open === "inference";
  const content = useRef<HTMLDivElement>(null);
  const { hover, toggle } = useHover(w.hover, open, (o) => a.onOpen(o ? "inference" : null));
  return (
    <Popover open={open} onOpenChange={(o) => a.onOpen(o ? "inference" : null)}>
      <PopoverTrigger asChild {...hover} onClick={(e) => { e.preventDefault(); toggle(); }}>
        <Badge asChild variant="outline" className={cn(pillClass, "border-dashed")}>
          <button type="button" data-cite="inference" aria-label="No source for this sentence: Atlas's own inference"><CircleHelp aria-hidden className="size-3" />No source</button>
        </Badge>
      </PopoverTrigger>
      <PopoverContent ref={content} align="start" collisionPadding={16} {...hover} data-card="inference"
        className="flex w-[20rem] max-w-[calc(100vw-32px)] flex-col gap-2.5 p-3"
        onOpenAutoFocus={(e) => e.preventDefault()} onCloseAutoFocus={stayPut(content.current)}>
        <p className="text-sm font-medium leading-5">No source</p>
        <p className="text-sm leading-5 text-muted-foreground">{INFERENCE_WHY}</p>
        {w.searched ? (
          <p data-searched tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />{SEARCHED}</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="h-7 self-start px-2 text-xs" data-action="search" onClick={a.onSearch}><Search aria-hidden />Look for a source</Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** What a recheck found, said under the paragraph it changed. */
function RecheckNote({ w }: { w: World }) {
  if (!w.flagged || !w.rechecked) return null;
  const s = SOURCES[w.flagged.source];
  const left = citesOf(PARAS.flat().find((c) => c.id === w.flagged!.claim)!, w).length;
  return (
    <p data-recheck tabIndex={-1} className="flex items-start gap-1.5 rounded-md bg-muted/60 px-2.5 py-2 text-xs leading-4 outline-offset-2">
      <RotateCcw aria-hidden className="mt-px size-3.5 shrink-0" />
      {s.fails
        ? <span>Checked again after your flag: {s.site} {s.fails}, so it's no longer cited for this sentence. {left} {left === 1 ? "source still supports" : "sources still support"} it.</span>
        : <span>Checked again after your flag: {s.site} does say this (“{s.mark}”). The citation stays.</span>}
    </p>
  );
}

/** The answer, claim by claim, each followed by its citation or by No source. */
export function CitedAnswer({ w, a }: { w: World; a: Acts }) {
  const total = numbered(w).length;
  return (
    <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-3 outline-offset-2">
      {PARAS.map((para, i) => (
        // a div, not a p: each citation's card renders in place and holds paragraphs
        <div key={i} className="text-sm leading-7">
          {para.map((c) => (
            <Fragment key={c.id}>
              <span className={cn(c.cite.length === 0 && "underline decoration-dashed decoration-muted-foreground/60 underline-offset-4")}>{c.text}</span>
              {c.cite.length ? <Citation c={c} w={w} a={a} /> : <NoSource w={w} a={a} />}
            </Fragment>
          ))}
        </div>
      ))}
      <RecheckNote w={w} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button type="button" size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs font-normal text-muted-foreground" data-action="copy" onClick={a.onCopy}><Copy aria-hidden />Copy</Button>
        <span className="text-xs leading-4 text-muted-foreground">{total} sources · all listed under References</span>
      </div>
    </section>
  );
}

/** Chat: Maya's question and Atlas's cited answer, with the prompt box below. */
export function CitationsChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [reply, setReply] = useState("");
  return (
    <div data-pattern="citations" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={<Composer box={box} value={reply} onChange={setReply} onSend={() => setReply("")} placeholder="Reply to Atlas" note="Each sentence says where it came from. Point at a source, or press Enter on it, to read it." />}>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        <CitedAnswer w={w} a={a} />
      </ChatShell>
    </div>
  );
}

/** Shared UI: the answer shared to #cs-leads, where citations become numbered footnotes with links. */
export function CitationsShared({ w, onFootnote, onCopy }: { w: World; onFootnote: (n: number) => void; onCopy: () => void }) {
  const uid = useId();
  const list = numbered(w);
  const flag = w.flagged && !w.rechecked ? w.flagged : null;
  return (
    <Card size="sm" data-pattern="citations" aria-labelledby={`${uid}-t`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#cs-leads · Atlas, shared by Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people · you're Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3 text-sm leading-6">
        {PARAS.map((para, i) => (
          <p key={i}>
            {para.map((c) => {
              const cites = citesOf(c, w);
              return (
                <Fragment key={c.id}>
                  {c.text}
                  {cites.length ? cites.map((s) => {
                    const n = list.indexOf(s) + 1;
                    return (
                      <sup key={s.id} className="ml-0.5">
                        <button type="button" data-footref={n} aria-label={`Footnote ${n}: ${s.title}`} onClick={() => onFootnote(n)}
                          className="rounded px-0.5 text-[11px] font-medium text-[color:var(--primary)] underline-offset-2 hover:underline">[{n}]</button>
                      </sup>
                    );
                  }) : <span className="ml-1 text-xs italic text-muted-foreground">(no source)</span>}
                </Fragment>
              );
            })}
          </p>
        ))}
      </div>
      {(() => {
        // one footnote at a time, as a pasted footnote resolves; the full list is References
        const n = w.shared.footnote;
        const s = n ? list[n - 1] : null;
        if (!s) return <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Select a number to see its source. All {list.length} sources are listed under References.</p>;
        const flagged = flag && flag.source === s.id;
        return (
          <div data-footnote={n} tabIndex={-1} role="group" aria-label={`Footnote ${n}`} className="flex gap-2 rounded-md border-t bg-muted/50 px-2 pt-3 pb-2 outline-offset-2">
            <span className="w-5 shrink-0 text-xs tabular-nums leading-5 text-muted-foreground">{n}.</span>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5"><KindIcon kind={s.kind} /><span className={cn(s.kind === "code" && "font-mono")}>{s.kind === "code" ? s.site : s.title}</span></span>
              <span className="text-xs leading-4 text-muted-foreground">{s.where} · {s.date}</span>
              {s.access === "Looker"
                ? <span className="flex items-start gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />You don't have Looker. The figure is quoted here: “{s.mark}”.</span>
                : <span className="text-xs leading-4 text-muted-foreground">“{s.mark ?? s.quote}”</span>}
              {flagged && <span className="flex items-center gap-1 text-xs leading-4"><Flag aria-hidden className="size-3.5" />Flagged by Maya: being checked again.</span>}
              <span className="text-xs leading-4 text-muted-foreground">{n} of {list.length} · all listed under References</span>
            </div>
          </div>
        );
      })()}
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        {w.shared.copied ? (
          <p data-copied tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Copied, with the {list.length} sources as numbered links under the text.</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="copy-shared" onClick={onCopy}><Copy aria-hidden />Copy with sources</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: how citations look, and whether a pointer resting on one opens it. */
export function CitationsSettings({ w, onStyle, onHover }: { w: World; onStyle: (s: World["style"]) => void; onHover: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="citations" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Show citations as</p>
      <RadioGroup value={w.style} onValueChange={(v) => onStyle(v as World["style"])} aria-labelledby={`${uid}-h`} className="gap-2">
        {([["names", "Source names", "The site, app or file after each sentence, with +2 when more back it up."], ["numbers", "Numbers", "A small number after each sentence. The card it opens is the same."]] as const).map(([v, l, d]) => (
          <label key={v} htmlFor={`${uid}-${v}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${v}`} value={v} data-setting={`style-${v}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{l}</span><span className="text-xs leading-4 text-muted-foreground">{d}</span></span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-hv`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Open a citation when the pointer rests on it</span><span className="text-xs leading-4 text-muted-foreground">{w.hover ? "On: the card opens after a moment. A click, Enter or Space opens it too." : "Off: a click, Enter or Space opens it."}</span></label>
        <Switch id={`${uid}-hv`} data-setting="hover" checked={w.hover} onCheckedChange={onHover} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Mark sentences that have no source</span><span className="text-xs leading-4 text-muted-foreground">Atlas never borrows a nearby source for a sentence it can't back up.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep citations when an answer is copied or shared</span><span className="text-xs leading-4 text-muted-foreground">They become numbered footnotes with links, so they still work outside Atlas.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
