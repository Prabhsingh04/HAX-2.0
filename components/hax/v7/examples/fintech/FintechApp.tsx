"use client";
import "@/components/hax/v1/tokens.css";
import "@/components/hax/v7/vendor/components/hax/v1/library/kit/kit.css";
import "@/components/hax/v1/library/kit/ds-shadcn.css";
import "@/components/hax/v7/vendor/components/ui/shadcn.css";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, LayoutDashboard, ListChecks, MessageSquare, Settings } from "lucide-react";
import { DSContext, DSFonts } from "@/components/hax/v7/vendor/components/hax/v1/library/kit/ds";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentChat } from "@/components/hax/v7/examples/fintech/AgentChat";
import { AgentSettings } from "@/components/hax/v7/examples/fintech/AgentSettings";
import { CaseView } from "@/components/hax/v7/examples/fintech/CaseView";
import { Dashboard } from "@/components/hax/v7/examples/fintech/Dashboard";
import { Disputes } from "@/components/hax/v7/examples/fintech/Disputes";
import { CASES, COMPANY, DISPUTES, KPIS, LEAD, type ModeId, type Status } from "@/components/hax/v7/examples/fintech/model";
import { ShowCtx } from "@/components/hax/v7/examples/fintech/shared";

// Northwind Pay's disputes app, built from HAX components (2 Dec, review feedback: "show a fintech
// app built using HAX components", then "it should include a dashboard, a detail page and an agent
// to chat with, like a real app"). Four pages: the lead's Dashboard, the Disputes list with a detail
// page per case, the Agent to chat with across all the data, and Agent settings. The two worked cases
// start investigating as soon as the app opens, as an agent would, so the dashboard fills up while you
// look around. "Show patterns" labels every part with its HAX pattern. The page is in the address
// (#dashboard, #disputes, #D-1042, #agent, #agent-settings). Invented data; nothing runs.

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "disputes", label: "Disputes", icon: ListChecks },
  { id: "agent", label: "Agent", icon: MessageSquare },
  { id: "agent-settings", label: "Agent settings", icon: Settings },
] as const;
const VIEWS = new Set<string>([...NAV.map((n) => n.id), ...DISPUTES.map((d) => d.id)]);
const readHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return VIEWS.has(h) ? h : "dashboard"; };

export function FintechApp() {
  const [show, setShow] = useState(false);
  const [view, setView] = useState("dashboard");
  const [visited, setVisited] = useState<Set<string>>(() => new Set(["dashboard"]));
  const [mode, setMode] = useState<ModeId>("ask");
  const [refunded, setRefunded] = useState(KPIS.refunded);
  const [cases, setCases] = useState<Record<string, { status: Status; agent: string }>>({});
  const [pending, setPending] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    const on = () => { const v = readHash(); setView(v); setVisited((s) => new Set(s).add(v)); window.scrollTo(0, 0); };
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const go = useCallback((v: string) => { if (location.hash.slice(1) !== v) location.hash = v; }, []);
  const ask = (id: string) => { setPending(id); go("agent"); };
  const onStatus = useCallback((id: string, status: Status, agent: string) => setCases((c) => (c[id]?.status === status && c[id]?.agent === agent ? c : { ...c, [id]: { status, agent } })), []);
  const onRefund = useCallback((n: number) => setRefunded((r) => r + n), []);
  const changeMode = (m: ModeId) => { setMode(m); setAnnounce(`The agent's mode is now: ${m === "ask" ? "ask before refunds" : m === "small" ? "refunds under $100 on its own" : "read only"}.`); };

  const disputes = DISPUTES.map((d) => (cases[d.id] ? { ...d, ...cases[d.id] } : d));
  const waiting = disputes.filter((d) => d.status === "Waiting on you").length;
  const working = disputes.filter((d) => d.status === "Agent working").length;
  const section = view.startsWith("D-") ? "disputes" : view;
  const viewClass = (v: string) => (view === v ? "" : "hidden");

  return (
    <ShowCtx.Provider value={show}>
      <div className="hax-v1 min-h-screen">
        <DSContext.Provider value="shadcn">
          <div className="hk">
            <div data-ds="shadcn" className="flex min-h-screen flex-col bg-muted/40 text-foreground [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[color:var(--foreground)]">
              <DSFonts ds="shadcn" />

              {/* the example's own bar, outside the app */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-foreground px-4 py-2 text-background sm:px-6">
                <a href="/v7/patterns" className="flex items-center gap-1.5 text-xs leading-4 opacity-90 hover:opacity-100"><ArrowLeft aria-hidden className="size-3.5" />HAX patterns</a>
                <p className="text-xs leading-4 opacity-90">Example app built with HAX components · invented data</p>
                <label className="flex items-center gap-2 text-xs leading-4">
                  <Switch checked={show} onCheckedChange={(v) => { setShow(v); setAnnounce(v ? "Pattern labels shown." : "Pattern labels hidden."); }} aria-label="Show patterns" className="data-[state=checked]:bg-[#8b5cf6] data-[state=unchecked]:bg-background/30" />
                  Show patterns
                </label>
              </div>

              <div className="flex flex-1 flex-col lg:flex-row">
                {/* the app's navigation */}
                <aside className="border-b bg-background lg:w-[220px] lg:shrink-0 lg:border-b-0 lg:border-r">
                  <div className="flex items-center gap-2 px-4 py-3 lg:px-5 lg:py-5">
                    <span aria-hidden className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">N</span>
                    <p className="text-sm font-semibold leading-5">{COMPANY}</p>
                  </div>
                  <nav aria-label="App" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:flex-col lg:pb-0">
                    {NAV.map(({ id, label, icon: I }) => (
                      <a key={id} href={`#${id}`} aria-current={section === id ? "page" : undefined}
                        className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm leading-5 text-muted-foreground hover:bg-muted hover:text-foreground", section === id && "bg-muted font-medium text-foreground")}>
                        <I aria-hidden className="size-4" />{label}
                        {id === "disputes" && waiting > 0 && <span className="ml-auto rounded-full bg-warning-soft px-1.5 text-xs font-medium tabular-nums text-warning">{waiting}</span>}
                      </a>
                    ))}
                  </nav>
                  <div className="hidden px-5 py-5 lg:block">
                    <p className="text-sm font-medium leading-5">{LEAD.name}</p>
                    <p className="text-xs leading-4 text-muted-foreground">{LEAD.role}</p>
                  </div>
                </aside>

                <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
                  <div className={viewClass("dashboard")}><Dashboard disputes={disputes} mode={mode} refunded={refunded} working={working} go={go} ask={ask} /></div>
                  {visited.has("disputes") && <div className={viewClass("disputes")}><Disputes disputes={disputes} go={go} /></div>}
                  {DISPUTES.map((d) => (CASES[d.id] || visited.has(d.id)) && (
                    <div key={d.id} className={viewClass(d.id)}>
                      <CaseView dispute={disputes.find((x) => x.id === d.id)!} file={CASES[d.id]} mode={mode} onStatus={onStatus} onRefund={onRefund} go={go} />
                    </div>
                  ))}
                  {visited.has("agent") && <div className={viewClass("agent")}><AgentChat mode={mode} setMode={changeMode} onRefund={onRefund} go={go} pending={pending} clearPending={() => setPending(null)} /></div>}
                  {visited.has("agent-settings") && <div className={viewClass("agent-settings")}><AgentSettings mode={mode} setMode={changeMode} /></div>}
                </main>
              </div>
              <p aria-live="polite" role="status" className="sr-only">{announce}</p>
            </div>
          </div>
        </DSContext.Provider>
      </div>
    </ShowCtx.Provider>
  );
}
