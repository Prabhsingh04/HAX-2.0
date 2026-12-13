"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { AudioLines, Check, ChevronDown, ChevronUp, CircleHelp, Copy, Download, EyeOff, Lock, MoreHorizontal, ScrollText, Search, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, CALL, LENGTH, LINES, REMOVED, UNSURE, WHEN, initials, lineOf, matches, notes, pct, speaker, textOf, word, type Line, type SpeakerId, type World } from "./model";

// Transcript (shadcn/ui): a time-ordered, speaker-labelled record of what was said. ChatGPT's record mode
// turns a meeting into notes and keeps the transcript beside them; voice chats in ChatGPT and Claude leave
// a written transcript. Here: each note carries the time of the lines it came from, and opens them over
// the conversation; the transcript is one row away, searchable, with matches counted; an unknown voice
// shows as Speaker 2 until someone names it from the menu on the name, and the name changes everywhere;
// an unsure word says what it was heard as and what it could be; everyone is told when recording starts;
// and a shared copy shows which lines were removed, and by whom.

export type Acts = {
  onOpen: (v: boolean) => void; onQuery: (q: string) => void; onHit: (i: number) => void;
  onName: (v: boolean) => void; onWord: (open: boolean) => void; onFix: (k: "kept" | "changed") => void;
  onJump: (line: number) => void; onUnsure: () => void; onAsk: () => void; onExport: (k: "copy" | "download") => void;
};

/** The speaker's initials in a circle, as transcripts show them. */
function Who({ name }: { name: string }) {
  return <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium leading-none">{initials(name)}</span>;
}

/** A time in a note: opens the lines the point came from over the conversation, with a way into the
 *  transcript at that line (as cited sources open in ChatGPT and Claude). */
function TimeMark({ ids, w, a }: { ids: number[]; w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  const first = lineOf(ids[0]);
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} side="bottom" width={340} label={`What was said at ${first.t}`} returnFocus={false}
      trigger={
        <button type="button" data-time={first.id} aria-label={`From ${ids.map((i) => lineOf(i).t).join(" and ")}: show what was said`}
          className="mx-0.5 inline-flex h-5 items-center rounded-full bg-muted px-1.5 align-[1px] font-mono text-[11px] leading-none text-muted-foreground hover:bg-[var(--accent)] hover:text-[var(--foreground)] aria-expanded:bg-[var(--accent)] aria-expanded:text-[var(--foreground)]">
          {first.t}
        </button>
      }>
      <div className="flex flex-col gap-2.5">
        <ul className="flex flex-col gap-2">
          {ids.map((i) => {
            const l = lineOf(i);
            return (
              <li key={i} className="flex flex-col gap-0.5">
                <span className="flex items-center gap-1.5 text-xs leading-4"><span className="font-medium">{speaker(w, l.who)}</span><span className="font-mono text-muted-foreground">{l.t}</span></span>
                <q className="text-sm leading-5">{textOf(w, l)}</q>
              </li>
            );
          })}
        </ul>
        <Button type="button" size="sm" variant="outline" className="self-start" data-jump={first.id} onClick={() => { setOpen(false); a.onJump(first.id); }}><ScrollText aria-hidden />Open in transcript</Button>
      </div>
    </FlyoutPanel>
  );
}

/** A speaker's name in the transcript. An unknown voice has a menu to name it everywhere, with the
 *  name on the calendar invite offered first. */
function Name({ who, w, a }: { who: SpeakerId; w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  const name = speaker(w, who);
  if (who !== "s2") return <span className="text-xs font-medium leading-4">{name}</span>;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={280} label={`Rename ${name}`}
      trigger={<Button type="button" size="sm" variant="ghost" data-speaker="s2" aria-label={`${name}. Rename`} className="-my-1 -ml-1 h-6 gap-0.5 px-1 text-xs font-medium aria-expanded:bg-[var(--accent)]">{name}<ChevronDown aria-hidden className="size-3" /></Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
        <span className="text-xs font-medium leading-4 text-muted-foreground">{w.named ? "Named by you" : "Rename Speaker 2 everywhere"}</span>
        <span className="text-xs leading-4 text-muted-foreground">Changes every line, the notes and answers about this call.</span>
      </DropdownMenuLabel>
      {w.named ? (
        <DropdownMenuItem data-name="undo" onSelect={() => a.onName(false)}>Back to Speaker 2</DropdownMenuItem>
      ) : (
        <>
          <DropdownMenuItem data-name="dana" className="items-start py-1.5" onSelect={() => a.onName(true)}>
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Dana Ito</span><span className="text-xs leading-4 text-muted-foreground">Northwind · on the calendar invite</span></span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled className="text-xs">Leave as Speaker 2</DropdownMenuItem>
        </>
      )}
    </FlyoutMenu>
  );
}

/** The word the recogniser wasn't sure of: what it was heard as, what it could be, and a fix. */
function UnsureWord({ w, a }: { w: World; a: Acts }) {
  if (w.word !== "unsure") return <span data-word-fixed className="underline decoration-dotted decoration-transparent">{word(w)}</span>;
  return (
    <FlyoutPanel open={w.wordOpen} onOpenChange={a.onWord} side="bottom" width={300} label="A word Atlas wasn't sure of" returnFocus={false}
      trigger={
        <button type="button" data-word aria-label={`${word(w)}: Atlas wasn't sure of this word. Check it`}
          className="rounded-sm underline decoration-dashed decoration-2 underline-offset-4 hover:bg-[var(--accent)] aria-expanded:bg-[var(--accent)]">
          {word(w)}
        </button>
      }>
      <div className="flex flex-col gap-2.5">
        <p className="flex items-start gap-1.5 text-sm leading-5"><CircleHelp aria-hidden className="mt-0.5 size-4 shrink-0" />Heard as “{UNSURE.heard}”; could be “{UNSURE.alt}”.</p>
        <p className="text-xs leading-4 text-muted-foreground">The notes use “{UNSURE.heard}” ({pct(w)}) and say it's unsure until someone checks.</p>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" data-fix="kept" onClick={() => a.onFix("kept")}>Keep “{UNSURE.heard}”</Button>
          <Button type="button" size="sm" variant="outline" data-fix="changed" onClick={() => a.onFix("changed")}>Change to “{UNSURE.alt}”</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** Text with the search matches marked; the current one stands out. `base` is where this piece starts
 *  in the line. */
function Marked({ text, base, hits, len, current }: { text: string; base: number; hits: number[]; len: number; current: number | null }) {
  if (!len) return <>{text}</>;
  const out: ReactNode[] = [];
  let i = 0;
  for (const h of hits) {
    const s = h - base, e = s + len;
    if (e <= 0 || s >= text.length) continue;
    const a = Math.max(0, s), b = Math.min(text.length, e);
    if (a > i) out.push(text.slice(i, a));
    out.push(<mark key={h} data-hit={h === current ? "current" : "match"} className={h === current ? "rounded-sm bg-[var(--foreground)] px-0.5 text-[var(--background)]" : "rounded-sm bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)] px-0.5 text-[var(--foreground)]"}>{text.slice(a, b)}</mark>);
    i = b;
  }
  if (i < text.length) out.push(text.slice(i));
  return <>{out}</>;
}

/** One line of the transcript: speaker, time, what was said. */
function Row({ l, w, a, hits, len, current }: { l: Line; w: World; a: Acts; hits: number[]; len: number; current: number | null }) {
  const name = speaker(w, l.who);
  const full = textOf(w, l);
  let body: ReactNode = <Marked text={full} base={0} hits={hits} len={len} current={current} />;
  if (l.id === UNSURE.line) {
    const at = l.text.indexOf("{word}");
    const before = full.slice(0, at), after = full.slice(at + word(w).length);
    body = <><Marked text={before} base={0} hits={hits} len={len} current={current} /><UnsureWord w={w} a={a} /><Marked text={after} base={at + word(w).length} hits={hits} len={len} current={current} /></>;
  }
  return (
    <li data-line={l.id} tabIndex={-1} aria-label={`${l.t}, ${name}`} className={`flex gap-2.5 rounded-lg px-2 py-1.5 outline-offset-2 ${w.at === l.id ? "bg-[var(--accent)]" : ""}`}>
      <Who name={name} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5"><Name who={l.who} w={w} a={a} /><span className="font-mono text-[11px] leading-4 text-muted-foreground">{l.t}</span></span>
        <div className="text-sm leading-5">{body}</div>
      </div>
    </li>
  );
}

/** The transcript: search with matches counted and stepped through, then every line in order. */
function TranscriptView({ w, a }: { w: World; a: Acts }) {
  const ms = matches(w);
  const len = w.query.trim().length;
  const cur = ms.length ? ms[Math.min(w.hit, ms.length - 1)] : null;
  return (
    <div data-transcript className="flex flex-col gap-2 rounded-xl border p-2">
      <div className="flex flex-wrap items-center gap-1.5 border-b px-1 pb-2">
        <span className="relative min-w-0 flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input data-search value={w.query} onChange={(e) => a.onQuery(e.target.value)} placeholder="Search the transcript" aria-label="Search the transcript" className="h-8 pl-8"
            onKeyDown={(e) => { if (e.key === "Enter" && ms.length) { e.preventDefault(); a.onHit((w.hit + (e.shiftKey ? ms.length - 1 : 1)) % ms.length); } }} />
        </span>
        {len > 0 && (
          <>
            <span data-count role="status" className="min-w-16 text-center text-xs leading-4 text-muted-foreground">{ms.length ? `${Math.min(w.hit, ms.length - 1) + 1} of ${ms.length}` : "No matches"}</span>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous match" data-hit-nav="prev" disabled={!ms.length} onClick={() => a.onHit((w.hit + ms.length - 1) % ms.length)}><ChevronUp aria-hidden /></Button>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Next match" data-hit-nav="next" disabled={!ms.length} onClick={() => a.onHit((w.hit + 1) % ms.length)}><ChevronDown aria-hidden /></Button>
          </>
        )}
      </div>
      <ol aria-label={`Transcript of the ${CALL}`} className="flex flex-col">
        {LINES.map((l) => {
          const hits = ms.filter((m) => m.line === l.id).map((m) => m.at);
          return <Row key={l.id} l={l} w={w} a={a} hits={hits} len={len} current={cur && cur.line === l.id ? cur.at : null} />;
        })}
      </ol>
    </div>
  );
}

/** Copy or download the transcript, from a menu on its row. */
function ExportMenu({ a }: { a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={220} label="Transcript actions"
      trigger={<Button type="button" size="icon-sm" variant="ghost" data-action="transcript-more" aria-label="Transcript actions" className={toolClass}><MoreHorizontal aria-hidden /></Button>}>
      <DropdownMenuItem data-export="copy" onSelect={() => a.onExport("copy")}><Copy aria-hidden />Copy transcript</DropdownMenuItem>
      <DropdownMenuItem data-export="download" onSelect={() => a.onExport("download")}><Download aria-hidden />Download as text</DropdownMenuItem>
    </FlyoutMenu>
  );
}

/** Chat: the notes, each pointing to its lines; the transcript one row away; ask about the call. */
export function TranscriptChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const ns = notes(w);
  const s2 = speaker(w, "s2");
  const call = (
    <span data-call className="flex h-7 items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 text-xs leading-4"><AudioLines aria-hidden className="size-3.5" />{CALL} · {LENGTH}</span>
  );
  return (
    <div data-pattern="transcript" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={520}
        composer={w.asked ? (
          <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Ask about this call" top={call} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={a.onAsk} sendAction="ask" label="Ask about this call" placeholder="Ask about this call" top={call}
            note={<span>Answers come from this call only, with the time of each line they use.</span>} />
        )}>
        <article data-notes tabIndex={-1} aria-label={`Notes from the ${CALL}`} className="flex flex-col gap-2.5 outline-offset-2">
          <p className="flex flex-col gap-0.5 text-xs leading-4 text-muted-foreground">
            <span className="text-sm font-medium leading-5 text-foreground">Notes: {CALL}</span>
            <span>{WHEN} · {LENGTH} · Recorded by {speaker(w, "maya")} · Everyone was told when recording started</span>
          </p>
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            {ns.map((n, i) => (
              <li key={i} data-note={i} className="text-sm leading-5">
                {n.text}
                <TimeMark ids={n.lines} w={w} a={a} />
                {n.unsure && (
                  <button type="button" data-action="unsure" onClick={a.onUnsure} className="ml-1 inline-flex items-center gap-1 text-xs leading-4 underline decoration-dotted underline-offset-2">
                    <CircleHelp aria-hidden className="size-3.5" />one word unsure
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-0.5">
              <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-expanded={w.open} aria-controls={`${uid}-t`} data-action="transcript" onClick={() => a.onOpen(!w.open)}>
                <ScrollText aria-hidden />Transcript · {LINES.length} lines · {s2 === "Speaker 2" ? "1 speaker not named" : "all speakers named"}
                {w.open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
              </Button>
              <ExportMenu a={a} />
            </span>
            {w.open && <div id={`${uid}-t`}><TranscriptView w={w} a={a} /></div>}
          </div>
        </article>
        {w.asked && (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2 outline-offset-2">
              <div className="text-sm leading-6">
                Two things: one year with an option to extend<TimeMark ids={[4]} w={w} a={a} />, at {pct(w)} off<TimeMark ids={[6]} w={w} a={a} />{w.word === "unsure" && " (one word there is unsure)"}.
                They haven't agreed to the EU timeline yet: {s2} will confirm it in writing by Friday<TimeMark ids={[8]} w={w} a={a} />.
              </div>
              <p className="text-xs leading-4 text-muted-foreground">From this call only. Nothing was said about price beyond the discount.</p>
            </section>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the transcript posted in #deals says who recorded it, that everyone was told, and which
 *  lines Maya removed before sharing; they show as removed, not silently cut. */
export function TranscriptShared({ w, onAsk }: { w: World; onAsk: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="transcript" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#deals</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 people</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <span className="text-xs font-medium leading-4">Maya Chen shared a transcript</span>
        <p className="text-xs leading-4 text-muted-foreground">{CALL} · {WHEN} · Recorded by Maya Chen · Everyone on the call was told when recording started · {REMOVED.length} lines removed by Maya</p>
        <ol aria-label="Shared transcript" className="flex flex-col gap-1 rounded-lg border p-2">
          {LINES.slice(0, 9).map((l) => REMOVED.includes(l.id) ? (
            <li key={l.id} data-removed={l.id} className="flex items-center gap-1.5 rounded-md border border-dashed px-2 py-1 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" /><span className="font-mono">{l.t}</span>Line removed by Maya before sharing</li>
          ) : (
            <li key={l.id} className="flex gap-2 px-2 py-0.5 text-xs leading-4"><span className="w-20 shrink-0 font-medium">{speaker({ ...w, named: true, byName: true }, l.who)}</span><span className="w-10 shrink-0 font-mono text-muted-foreground">{l.t}</span><span>{textOf(w, l)}</span></li>
          ))}
        </ol>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Priya Nair</span><span className="text-sm leading-5">@Atlas what were the removed lines about?</span></li>
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Atlas</span><span className="text-sm leading-5">I can't share what Maya removed, and answers here use only the lines she shared. You can ask her for them.</span></li>
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        {w.shared === "asked" ? (
          <p data-asked-maya tabIndex={-1} className="flex items-center gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="size-3.5" />Asked Maya for the 2 removed lines. She decides whether to share them.</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="ask-maya" onClick={onAsk}>Ask Maya for the removed lines</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: telling everyone (always), how long transcripts are kept, and labelling by name. */
export function TranscriptSettings({ w, onDays, onByName }: { w: World; onDays: (d: World["days"]) => void; onByName: (v: boolean) => void }) {
  const uid = useId();
  const DAYS: World["days"][] = [7, 30, 90];
  return (
    <Card size="sm" data-pattern="transcript" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Recording and transcripts</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Tell everyone when recording starts</span><span className="text-xs leading-4 text-muted-foreground">Everyone on the call hears and sees it, and it's noted at the top of the transcript.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-n`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Label speakers by name when Atlas knows their voice</span><span className="text-xs leading-4 text-muted-foreground">{w.byName ? "Voices it doesn't know show as Speaker 2, 3… until someone names them." : "Off: everyone shows as Speaker 1, 2, 3…"}</span></label>
        <Switch id={`${uid}-n`} data-setting="by-name" checked={w.byName} onCheckedChange={onByName} />
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <span id={`${uid}-d`} className="text-sm leading-5">Keep transcripts for</span>
        <RadioGroup value={String(w.days)} onValueChange={(v) => onDays(Number(v) as World["days"])} aria-labelledby={`${uid}-d`} className="flex flex-wrap gap-4">
          {DAYS.map((d) => (
            <label key={d} htmlFor={`${uid}-${d}`} className="flex cursor-pointer items-center gap-2 text-sm leading-5"><RadioGroupItem id={`${uid}-${d}`} value={String(d)} data-setting={`days-${d}`} />{d} days</label>
          ))}
        </RadioGroup>
        <span className="text-xs leading-4 text-muted-foreground">Then the transcript and recording are deleted. Notes stay until you delete them.</span>
      </div>
    </Card>
  );
}

