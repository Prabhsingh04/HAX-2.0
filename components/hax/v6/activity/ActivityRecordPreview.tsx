"use client";
import "../../v1/tokens.css";
import "@/components/hax/v1/library/kit/kit.css";
import "@/components/hax/v1/library/kit/ds-shadcn.css";
import "@/components/ui/shadcn.css";
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { Bot, FlaskConical, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { DSContext, DSFonts } from "@/components/hax/v1/library/kit/ds";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ActivityRecord, MODES, type Mode } from "./ActivityRecord";
import { agentMessage, BEAT_COUNT, hhmm, initialRecord, KIND_LABEL, reduce, type Run } from "./model";

// Activity Record's live preview on v6 (shadcn/ui). One record (model.ts) drives Chat and
// Shared UI and all three modes, so they never disagree about history or open items.
// Simulated, deterministic data; nothing connects to real infrastructure.

const SURFACES = ["Chat", "Shared UI"] as const;
type Surface = (typeof SURFACES)[number];
const TICK_MS = 4000, SUBMIT_MS = 1200;
const tab = "h6-tab -mb-px border-b-2 border-transparent px-[2px] pb-[10px] pt-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--text-3)] aria-[selected=true]:border-[var(--link)] aria-[selected=true]:text-[color:var(--text)]";
const chip = "h6-chip rounded-full border border-[var(--edge-2)] px-[14px] py-[6px] text-[13px] font-medium leading-[20px] text-[color:var(--text-2)] aria-[pressed=true]:border-[var(--cyan)] aria-[pressed=true]:bg-[var(--cyan)] aria-[pressed=true]:text-[color:var(--text)]";
const label = "font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase leading-[16px] tracking-[0.96px] text-[color:var(--text-3)]";

function useRun() {
  const [run, dispatch] = useReducer(reduce, undefined, initialRecord);
  useEffect(() => {
    if (!run.autoplay || run.feed !== "live" || run.beat >= BEAT_COUNT) return;
    const t = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(t);
  }, [run.autoplay, run.feed, run.beat]);
  useEffect(() => {
    if (run.submit.state !== "submitting") return;
    const t = window.setTimeout(() => dispatch({ type: "submitResult" }), SUBMIT_MS);
    return () => window.clearTimeout(t);
  }, [run.submit.state]);
  return [run, dispatch] as const;
}

// restrained announcements: outcomes, failures, questions, answers, corrections and the feed,
// not every step; nothing here moves focus
function useAnnouncement(run: Run) {
  const [msg, setMsg] = useState("");
  const seen = useRef({ n: run.events.length, submit: run.submit.state, feed: run.feed, failedAction: false });
  useEffect(() => {
    const s = seen.current;
    const fresh = run.events.slice(s.n);
    const failed = run.events.some((e) => e.kind === "action" && e.status === "failed");
    let m = "";
    for (const e of fresh) if (["result", "question", "answer", "correction"].includes(e.kind)) m = `${KIND_LABEL[e.kind]} recorded at ${hhmm(e.t)} UTC: ${e.title}.`;
    if (failed && !s.failedAction) m = "The scaling action failed. Service is still degraded.";
    if (run.submit.state === "failed" && s.submit !== "failed") m = "Your answer wasn't saved. Your text is kept; you can retry.";
    if (run.feed !== s.feed) m = run.feed === "live" ? "Live feed reconnected." : "Live feed disconnected. Newer events may be missing.";
    seen.current = { n: run.events.length, submit: run.submit.state, feed: run.feed, failedAction: failed };
    if (run.events.length < s.n) m = "Demo reset.";
    if (m) setMsg(m);
  }, [run]);
  return msg;
}

export function ActivityRecordPreview({ name }: { name: string }) {
  const [run, dispatch] = useRun();
  const [surface, setSurface] = useState<Surface>("Chat");
  const [mode, setMode] = useState<Mode>("Live progress");
  const announce = useAnnouncement(run);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const last = run.events[run.events.length - 1];
  const actionDone = run.events.some((e) => e.kind === "action" && e.status !== "running" && e.status !== "planned");

  const onTabKey = (e: KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" || e.key === "ArrowLeft" ? 1 - i : e.key === "Home" ? 0 : e.key === "End" ? 1 : -1;
    if (n < 0) return;
    e.preventDefault(); setSurface(SURFACES[n]); tabs.current[n]?.focus();
  };

  return (
    <div className="flex flex-col gap-[20px]">
      <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px] border-b border-[var(--edge)]">
        <span className={`${label} pb-[12px]`} id="ar-appears">Appears in</span>
        <div role="tablist" aria-labelledby="ar-appears" className="flex flex-wrap gap-[20px]">
          {SURFACES.map((s, i) => (
            <button key={s} ref={(el) => { tabs.current[i] = el; }} id={`ar-tab-${i}`} type="button" role="tab" aria-selected={surface === s} aria-controls="ar-surface" tabIndex={surface === s ? 0 : -1} className={tab} onClick={() => setSurface(s)} onKeyDown={(e) => onTabKey(e, i)}>{s}</button>
          ))}
        </div>
      </div>

      {/* outside the pattern, as on every v6 pattern page: which moment of the same record the
          preview shows. In a product the moment decides this, not a control. */}
      <div className="flex flex-col gap-[10px]">
        <span className={label} id="ar-when">When and how much to show</span>
        <div role="group" aria-labelledby="ar-when" className="flex flex-wrap gap-[8px]">
          {MODES.map((m) => <button key={m} type="button" aria-pressed={mode === m} className={chip} onClick={() => setMode(m)}>{m}</button>)}
        </div>
      </div>

      <div className="hax-v1 overflow-hidden rounded-[20px] border border-[var(--edge-2)] bg-white">
        <DSContext.Provider value="shadcn">
          <div className="hk">
            {/* shadcn's ring/50 focus ring is too faint for WCAG 1.4.11; add a solid outline */}
            <div data-ds="shadcn" className="flex flex-col [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[color:var(--foreground)]">
              <DSFonts ds="shadcn" />
              <div id="ar-surface" role="tabpanel" aria-labelledby={`ar-tab-${SURFACES.indexOf(surface)}`} className="px-4 py-8 sm:px-8 sm:py-10">
                {surface === "Chat" ? (
                  <div className="mx-auto flex w-full max-w-[600px] flex-col gap-3">
                    <p className="max-w-[85%] self-end rounded-lg bg-primary px-3 py-2 text-sm leading-5 text-primary-foreground">What&apos;s happening with edge-router-7?</p>
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted [&>svg]:size-3.5"><Bot aria-hidden /></span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium leading-4">Rollback agent <span className="font-normal text-muted-foreground">· {last ? `${hhmm(run.now)} UTC` : "just now"}</span></p>
                        <p className="text-sm leading-5">{agentMessage(run)}</p>
                      </div>
                    </div>
                    <ActivityRecord run={run} dispatch={dispatch} mode={mode} setMode={setMode} layout="chat" />
                  </div>
                ) : (
                  // the draft's structure: an incident app with the incident and its "Run history"
                  // page on the left, and the agent activity page on the right (stacked on phones)
                  <section aria-label={`Incident ${run.incident}`} className="mx-auto grid w-full max-w-[920px] overflow-hidden rounded-xl border bg-card shadow-sm sm:grid-cols-[190px_minmax(0,1fr)]">
                    <nav aria-label="Incident" className="flex flex-col gap-3 border-b bg-muted/30 p-4 sm:border-b-0 sm:border-r">
                      <div>
                        <p className="text-[11px] font-semibold uppercase leading-4 tracking-wide text-muted-foreground">Incident</p>
                        <p className="pt-2 text-sm font-semibold leading-5">{run.incident}</p>
                        <p className="text-xs leading-4 text-muted-foreground">{run.resource}</p>
                      </div>
                      <p aria-current="page" className="rounded-md bg-muted px-3 py-2 text-sm font-medium leading-5">Run history</p>
                    </nav>
                    <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1 border-b pb-3">
                        <div>
                          <p className="text-xs leading-4 text-muted-foreground">Incident response / {run.run}</p>
                          <h3 className="text-lg font-medium leading-7">Agent activity</h3>
                        </div>
                        <p className="text-xs leading-4 text-muted-foreground">{last ? `Updated ${hhmm(run.now)} UTC` : "No events yet"}</p>
                      </div>
                      <ActivityRecord run={run} dispatch={dispatch} mode={mode} setMode={setMode} layout="page" />
                    </div>
                  </section>
                )}
              </div>

              <div role="group" aria-label="Simulation controls" className="flex flex-col gap-3 border-t bg-background px-4 py-4 sm:px-8">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline"><FlaskConical aria-hidden />Simulated</Badge>
                  <p className="text-xs leading-4 text-muted-foreground">Demo controls, not part of the pattern. Events and evidence are simulated demo data, not production records. Step {run.beat} of {BEAT_COUNT}.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => dispatch({ type: "setAutoplay", on: !run.autoplay })} disabled={run.beat >= BEAT_COUNT}>{run.autoplay && run.beat < BEAT_COUNT ? <><Pause aria-hidden />Pause simulation</> : <><Play aria-hidden />Play simulation</>}</Button>
                  <Button variant="outline" size="sm" onClick={() => dispatch({ type: "tick" })} disabled={run.beat >= BEAT_COUNT || run.feed !== "live"}><SkipForward aria-hidden />Next event</Button>
                  <Button variant="outline" size="sm" onClick={() => dispatch({ type: run.feed === "live" ? "disconnect" : "reconnect" })}>{run.feed === "live" ? "Disconnect feed" : "Reconnect feed"}</Button>
                  <Button variant="ghost" size="sm" onClick={() => dispatch({ type: "replay" })}>Replay from empty</Button>
                  <Button variant="ghost" size="sm" onClick={() => dispatch({ type: "reset" })}><RotateCcw aria-hidden />Reset demo</Button>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium leading-4">
                    <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={run.failAction} disabled={actionDone} onChange={(e) => dispatch({ type: "setFailAction", on: e.target.checked })} />
                    Make the scaling action fail{actionDone ? " (already finished)" : ""}
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium leading-4">
                    <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={run.failNextSubmit} onChange={(e) => dispatch({ type: "setFailNextSubmit", on: e.target.checked })} />
                    Make the next answer fail to save
                  </label>
                </div>
              </div>
              <p aria-live="polite" role="status" className="sr-only">{announce}</p>
            </div>
          </div>
        </DSContext.Provider>
      </div>
      <p className="text-[13px] leading-[20px] text-[color:var(--text-3)]">{name}: live preview in shadcn/ui, built from the Figma kit (pages &quot;Timeline (HAX)&quot; and &quot;Source Attribution (HAX)&quot;). Material shows the draft&apos;s preview.</p>
    </div>
  );
}
