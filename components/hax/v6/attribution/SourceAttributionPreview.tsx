"use client";
import { useId, useState } from "react";
import { ArrowRight, Bot, ChevronDown, CircleCheck, CircleHelp, FileCode, Globe, GitPullRequest, Terminal } from "@/components/hax/v6/ds/icons";
import { cn } from "@/lib/utils";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { CitedAnswer, SourcesList } from "./SourceAttribution";
import { ANSWER, FROM, message, OTHER_RESULTS, QUESTION, REMOVED, SEARCH, SOURCES, SUMMARY, TASK, TESTING, TO, type TaskCitation } from "./model";

// Source Attribution's live preview on v6 (shadcn/ui). Chat: an answer from web search, a citation
// after each claim that opens to the passage, and every source in one list (Claude, ChatGPT).
// Shared UI: a task summary that cites files by line and terminal output (Codex). Agent message:
// the claim passed to another agent with its citations as data, checked before it is used (the
// Claude API's citation shape). The side panel jumps to each state and follows clicks inside the
// pattern. Simulated data; nothing runs.

const PLACES = ["Chat", "Shared UI", "Agent message"] as const;
type Place = (typeof PLACES)[number];
const STATES = {
  Chat: ["Cited", "Citation open", "All sources", "Source removed"],
  "Shared UI": ["Summary", "File cited", "Test output cited"],
  "Agent message": ["Message", "Data open", "Uncited claim"],
} as const;

// a citation in the task summary: opens in place to the cited lines or output
function TaskCite({ c, open, onOpenChange }: { c: TaskCitation; open: boolean; onOpenChange: (o: boolean) => void }) {
  const panel = useId();
  const I = c.excerpt.kind === "file" ? FileCode : Terminal;
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={panel} aria-label={`${c.excerpt.kind === "file" ? "File" : "Terminal output"}: ${c.label}`} onClick={() => onOpenChange(!open)} className="ml-1 inline-flex h-5 items-center gap-1 rounded-md border bg-muted px-1.5 align-[1px] font-mono text-[11px] leading-none text-muted-foreground hover:text-foreground aria-[expanded=true]:border-foreground/40 aria-[expanded=true]:text-foreground">
        <I aria-hidden className="size-3" />{c.label}
      </button>
      <span id={panel} hidden={!open} className="mt-2 block">
        {open && (
          <span className="block overflow-hidden rounded-lg border bg-muted/40">
            <span className="block border-b px-3 py-1.5 font-mono text-xs leading-4 text-muted-foreground">{c.excerpt.kind === "file" ? c.excerpt.path : `$ ${c.excerpt.command}`}</span>
            <span className="block overflow-x-auto py-1 font-mono text-xs leading-5">
              {c.excerpt.kind === "file"
                ? c.excerpt.lines.map((l) => (
                    <span key={l.n} className={cn("flex whitespace-pre pr-3", l.cited && "bg-warning-soft")}>
                      <span className="w-9 shrink-0 select-none pr-2 text-right text-muted-foreground">{l.n}</span>
                      {l.cited && <span className="sr-only">Cited: </span>}{l.text}
                    </span>
                  ))
                : c.excerpt.lines.map((l) => <span key={l} className={cn("block whitespace-pre px-3", /✓|^PASS|passed/.test(l) && "text-success")}>{l}</span>)}
            </span>
          </span>
        )}
      </span>
    </>
  );
}

export function SourceAttributionPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [cite, setCite] = useState<number | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [taskOpen, setTaskOpen] = useState<string | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [uncited, setUncited] = useState(false);
  const dataId = useId();

  const sources = SOURCES.map((s) => (removed && s.id === "window" ? { ...s, unavailable: REMOVED } : s));
  const state: string =
    place === "Chat" ? (removed ? "Source removed" : listOpen ? "All sources" : cite !== null || preview ? "Citation open" : "Cited")
    : place === "Shared UI" ? (taskOpen === "t1" ? "Test output cited" : taskOpen ? "File cited" : "Summary")
    : uncited ? "Uncited claim" : dataOpen ? "Data open" : "Message";

  const reset = () => { setCite(null); setListOpen(false); setPreview(null); setRemoved(false); setTaskOpen(null); setDataOpen(false); setUncited(false); };
  const setState = (s: string) => {
    reset();
    if (s === "Citation open") setCite(0);
    if (s === "All sources") setListOpen(true);
    if (s === "Source removed") { setRemoved(true); setCite(1); }
    if (s === "File cited") setTaskOpen("f1");
    if (s === "Test output cited") setTaskOpen("t1");
    if (s === "Data open") setDataOpen(true);
    if (s === "Uncited claim") setUncited(true);
  };

  const msg = message(uncited);
  const blocks = msg.content;

  return (
    <LiveStage
      name={name}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); reset(); } }}
      state={{ label: "State", options: STATES[place], value: state, onChange: setState }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>{QUESTION}</UserTurn>
          <AgentTurn>
            <div className="flex flex-col gap-1 text-xs leading-4 text-muted-foreground">
              <p className="flex items-center gap-1.5"><Globe aria-hidden className="size-3.5 shrink-0" />Searched &ldquo;{SEARCH.query}&rdquo; · {SEARCH.results} results</p>
              <p className="flex items-center gap-1.5"><Globe aria-hidden className="size-3.5 shrink-0" />Fetched {SOURCES.length} pages from docs.paygate.dev</p>
            </div>
            <CitedAnswer parts={ANSWER} sources={sources} open={cite} onOpenChange={(i) => { setCite(i); if (i !== null) setPreview(null); }} />
            <SourcesList sources={sources} other={OTHER_RESULTS} open={listOpen} onOpenChange={(o) => { setListOpen(o); if (!o) setPreview(null); }} preview={preview} onPreviewChange={(id) => { setPreview(id); if (id) setCite(null); }} />
          </AgentTurn>
        </>
      )}

      {place === "Shared UI" && (
        <section aria-labelledby="sa-task" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
            <div className="min-w-0">
              <p id="sa-task" className="text-sm font-semibold leading-5">{TASK.title}</p>
              <p className="text-xs leading-4 text-muted-foreground">{TASK.state} · {TASK.took}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><GitPullRequest aria-hidden className="size-3.5 text-success" />PR {TASK.pr}</span>
          </div>
          <div data-pattern="source-attribution" className="flex flex-col gap-4 px-4 py-4">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium leading-4 text-muted-foreground">Summary</p>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-6">
                {SUMMARY.map((s) => (
                  <li key={s.cite.id}>{s.text}<TaskCite c={s.cite} open={taskOpen === s.cite.id} onOpenChange={(o) => setTaskOpen(o ? s.cite.id : null)} /></li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium leading-4 text-muted-foreground">Testing</p>
              <ul className="flex flex-col gap-2 text-sm leading-6">
                <li className="flex gap-2"><CircleCheck aria-hidden className="mt-1 size-4 shrink-0 text-success" /><span className="min-w-0">{TESTING.text}<TaskCite c={TESTING.cite} open={taskOpen === TESTING.cite.id} onOpenChange={(o) => setTaskOpen(o ? TESTING.cite.id : null)} /></span></li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {place === "Agent message" && (
        <section aria-labelledby="sa-msg" data-pattern="source-attribution" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex items-center gap-2 border-b px-4 py-3 text-sm leading-5">
            <Bot aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <p id="sa-msg" className="flex min-w-0 flex-wrap items-center gap-1.5"><span className="font-mono text-xs">{FROM}</span><ArrowRight aria-hidden className="size-3.5 text-muted-foreground" /><span className="sr-only">to</span><span className="font-mono text-xs">{TO}</span></p>
          </div>
          <ol className="flex flex-col divide-y">
            {blocks.map((b, i) => {
              const cs = "citations" in b ? b.citations : undefined;
              return (
                <li key={i} className="flex flex-col gap-2 px-4 py-3">
                  <p className="text-sm leading-5">{b.text}</p>
                  {cs ? (
                    <ul className="flex flex-col gap-1.5">
                      {cs.map((c) => (
                        <li key={c.document_title} className="flex flex-col gap-0.5 border-l-2 pl-2">
                          <span className="text-xs leading-4 text-muted-foreground">{c.document_title} · chars {c.start_char_index}–{c.end_char_index}</span>
                          <span className="text-xs leading-4">&ldquo;{c.cited_text}&rdquo;</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <p className={cn("flex items-center gap-1.5 text-xs leading-4", cs ? "text-muted-foreground" : "font-medium")}>
                    {cs ? <CircleCheck aria-hidden className="size-3.5 text-success" /> : <CircleHelp aria-hidden className="size-3.5" />}
                    {cs ? `${TO} checked: the quote${cs.length > 1 ? "s are" : " is"} in the document` : `No citation. ${TO} leaves this claim out.`}
                  </p>
                </li>
              );
            })}
          </ol>
          <div className="border-t px-4 py-3">
            <button type="button" aria-expanded={dataOpen} aria-controls={dataId} onClick={() => setDataOpen(!dataOpen)} className="-mx-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium leading-4 text-muted-foreground hover:bg-muted hover:text-foreground">
              Message data
              <ChevronDown aria-hidden className={cn("size-3.5 motion-safe:transition-transform", dataOpen && "rotate-180")} />
            </button>
            <div id={dataId} hidden={!dataOpen}>
              {dataOpen && <pre className="mt-2 max-h-72 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[11px] leading-4">{JSON.stringify(msg, null, 2)}</pre>}
            </div>
          </div>
        </section>
      )}
    </LiveStage>
  );
}
