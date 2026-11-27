"use client";
import "../../v1/tokens.css";
import "@/components/hax/v1/library/kit/kit.css";
import "@/components/hax/v1/library/kit/ds-shadcn.css";
import "@/components/ui/shadcn.css";
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { Bot, FlaskConical } from "lucide-react";
import { DSContext, DSFonts } from "@/components/hax/v1/library/kit/ds";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PresenceBoundary } from "./PresenceBoundary";
import { initialWorld, reduce, signal, widened, type AgentId, type World } from "./model";

// Presence Boundary's live preview on v6 (shadcn/ui). One state model (model.ts) drives all
// three places it appears, so a pause in Chat is the same pause in Shared UI and in the State
// signal. The data is simulated and deterministic; nothing touches real infrastructure.

const SURFACES = ["Chat", "Shared UI", "State signal"] as const;
type Surface = (typeof SURFACES)[number];
const TICK_MS = 3000, PAUSE_MS = 1200, APPLY_MS = 1400;

const tab = "h6-tab -mb-px border-b-2 border-transparent px-[2px] pb-[10px] pt-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--text-3)] aria-[selected=true]:border-[var(--link)] aria-[selected=true]:text-[color:var(--text)]";
const label = "font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase leading-[16px] tracking-[0.96px] text-[color:var(--text-3)]";

function useSimulation() {
  const [w, dispatch] = useReducer(reduce, undefined, initialWorld);
  // the clock: each tick is one simulated minute; agents that may run start their next step
  useEffect(() => { const t = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS); return () => window.clearInterval(t); }, []);
  // pausing finishes the current step, then confirms; scope changes confirm (or fail) after a moment
  const pausing = Object.values(w.agents).filter((a) => a.status === "pausing").map((a) => a.id).join();
  const applying = Object.values(w.agents).filter((a) => a.update.state === "applying").map((a) => a.id).join();
  useEffect(() => {
    if (!pausing) return;
    const t = window.setTimeout(() => pausing.split(",").forEach((id) => dispatch({ type: "pausingDone", agent: id as AgentId })), PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [pausing]);
  useEffect(() => {
    if (!applying) return;
    const t = window.setTimeout(() => applying.split(",").forEach((id) => dispatch({ type: "updateResult", agent: id as AgentId })), APPLY_MS);
    return () => window.clearTimeout(t);
  }, [applying]);
  return [w, dispatch] as const;
}

// announce changes of status and permissions (not every simulated step) to screen readers
function useAnnouncement(w: World) {
  const [msg, setMsg] = useState("");
  const seen = useRef(w.seq);
  useEffect(() => {
    if (w.seq === seen.current) return;
    seen.current = w.seq;
    const all = Object.values(w.agents).flatMap((a) => a.log.map((e) => ({ e, a })));
    const last = all.sort((x, y) => y.e.id - x.e.id)[0];
    if (last && last.e.outcome !== "done") setMsg(`${last.a.name}: ${last.e.actor === last.a.name ? "it" : last.e.actor} ${last.e.change} (${last.e.outcome}).`);
  }, [w]);
  return msg;
}

export function PresenceBoundaryPreview({ name }: { name: string }) {
  const [w, dispatch] = useSimulation();
  const [surface, setSurface] = useState<Surface>("Chat");
  const [sel, setSel] = useState<AgentId>("rollback");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const announce = useAnnouncement(w);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const target: AgentId = surface === "Chat" ? "rollback" : sel;
  const ta = w.agents[target];
  const toggle = (k: string) => () => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const strip = (id: AgentId, key: string) => <PresenceBoundary agent={w.agents[id]} dispatch={dispatch} expanded={!!open[key]} onToggle={toggle(key)} />;

  const onTabKey = (e: KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? (i + 1) % SURFACES.length : e.key === "ArrowLeft" ? (i + SURFACES.length - 1) % SURFACES.length : e.key === "Home" ? 0 : e.key === "End" ? SURFACES.length - 1 : -1;
    if (n < 0) return;
    e.preventDefault();
    setSurface(SURFACES[n]);
    tabs.current[n]?.focus();
  };

  return (
    <div className="flex flex-col gap-[20px]">
      <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px] border-b border-[var(--edge)]">
        <span className={`${label} pb-[12px]`} id="pb-appears">Appears in</span>
        <div role="tablist" aria-labelledby="pb-appears" className="flex flex-wrap gap-[20px]">
          {SURFACES.map((s, i) => (
            <button key={s} ref={(el) => { tabs.current[i] = el; }} id={`pb-tab-${i}`} type="button" role="tab" aria-selected={surface === s} aria-controls="pb-panel" tabIndex={surface === s ? 0 : -1} className={tab} onClick={() => setSurface(s)} onKeyDown={(e) => onTabKey(e, i)}>{s}</button>
          ))}
        </div>
      </div>

      <div className="hax-v1 overflow-hidden rounded-[20px] border border-[var(--edge-2)] bg-white">
        <DSContext.Provider value="shadcn">
          <div className="hk">
            {/* shadcn's focus ring (ring/50) is too faint on white for WCAG 1.4.11; add a solid
                outline in the foreground colour on every focused control here */}
            <div data-ds="shadcn" className="flex flex-col [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[color:var(--foreground)]">
              <DSFonts ds="shadcn" />
              <div id="pb-panel" role="tabpanel" aria-labelledby={`pb-tab-${SURFACES.indexOf(surface)}`} className="bg-muted/40 px-4 py-8 sm:px-8 sm:py-10">
                <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3">
                  {surface === "Chat" && (
                    <>
                      <p className="max-w-[85%] self-end rounded-lg bg-primary px-3 py-2 text-sm leading-5 text-primary-foreground">Roll back edge-router-7 to the last good config.</p>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted [&>svg]:size-3.5"><Bot aria-hidden /></span>
                        <p className="text-sm leading-5">I&apos;m drafting a rollback plan. Here is my current activity and boundary.</p>
                      </div>
                      {strip("rollback", "chat")}
                    </>
                  )}
                  {surface === "Shared UI" && (
                    <>
                      <ul aria-label="Agents in this workspace" className="flex flex-col gap-1">
                        {(Object.keys(w.agents) as AgentId[]).map((id) => {
                          const a = w.agents[id];
                          const state = !a.connected ? "Disconnected" : a.pending ? "Waiting for you" : a.status === "pausing" ? "Pausing…" : a.status[0].toUpperCase() + a.status.slice(1);
                          return (
                            <li key={id}>
                              <button type="button" aria-pressed={sel === id} onClick={() => setSel(id)} className={cn("flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50", sel === id ? "border-transparent bg-muted" : "bg-background hover:bg-accent")}>
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted [&>svg]:size-3.5"><Bot aria-hidden /></span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-medium leading-5">{a.name}</span>
                                  <span className="block truncate text-xs leading-4 text-muted-foreground">{a.activity}</span>
                                </span>
                                <Badge variant={a.status === "paused" || !a.connected || a.pending ? "outline" : "secondary"}>{state}</Badge>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <p className="pt-1 text-xs font-medium leading-4 text-muted-foreground">Selected: {w.agents[sel].name}. Its controls change only this agent.</p>
                      {strip(sel, `shared-${sel}`)}
                    </>
                  )}
                  {surface === "State signal" && (
                    <>
                      <p className="text-xs leading-4 text-muted-foreground">What peer agents and orchestrators receive for {w.agents[sel].name}, from the same state as Chat and Shared UI.</p>
                      <pre aria-label={`State signal for ${w.agents[sel].name}`} className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(w.agents[sel]), null, 2)}</pre>
                    </>
                  )}
                </div>
              </div>

              <div role="group" aria-label="Simulation controls" className="flex flex-col gap-3 border-t bg-background px-4 py-4 sm:px-8">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline"><FlaskConical aria-hidden />Simulated</Badge>
                  <p className="text-xs leading-4 text-muted-foreground">Demo controls, not part of the pattern. Data is simulated; nothing connects to real routers. Acting on: <span className="font-medium text-foreground">{ta.name}</span></p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-xs font-medium leading-4">
                    <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={ta.failNext} onChange={(e) => dispatch({ type: "setFailNext", agent: target, on: e.target.checked })} />
                    Make the next scope change fail
                  </label>
                  <Button variant="outline" size="sm" disabled={!ta.connected || !!ta.pending || widened(ta.scope) || target !== "rollback"} onClick={() => dispatch({ type: "agentAsksAccess", agent: target })}>Agent asks for more access</Button>
                  {/* once it may apply config to the router itself, it no longer has to ask */}
                  <Button variant="outline" size="sm" disabled={!ta.connected || !!ta.pending || widened(ta.scope) || target !== "rollback"} onClick={() => dispatch({ type: "agentAsksAction", agent: target })}>Agent asks to apply config</Button>
                  <Button variant="outline" size="sm" onClick={() => dispatch({ type: ta.connected ? "disconnect" : "reconnect", agent: target })}>{ta.connected ? "Disconnect" : "Reconnect"}</Button>
                  <Button variant="ghost" size="sm" onClick={() => { dispatch({ type: "reset" }); setOpen({}); setSel("rollback"); }}>Reset demo</Button>
                </div>
              </div>
              <p aria-live="polite" role="status" className="sr-only">{announce}</p>
            </div>
          </div>
        </DSContext.Provider>
      </div>
      <p className="text-[13px] leading-[20px] text-[color:var(--text-3)]">{name}: live preview in shadcn/ui, built from the Figma kit (page &quot;Presence Boundary (HAX)&quot;). Material shows the draft&apos;s preview.</p>
    </div>
  );
}
