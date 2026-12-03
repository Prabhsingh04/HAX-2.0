"use client";
import "../../../v1/tokens.css";
import "@/components/hax/v6/vendor/components/hax/v1/library/kit/kit.css";
import "@/components/hax/v1/library/kit/ds-shadcn.css";
import "@/components/ui/shadcn.css";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, LayoutDashboard, ListChecks, MessageSquare, ScrollText, Settings } from "lucide-react";
import { DSContext, DSFonts } from "@/components/hax/v6/vendor/components/hax/v1/library/kit/ds";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { AuthorityArea, AuthorityLevel } from "../../authority-gradient/AuthorityGradient";
import type { DecisionEntry } from "./DecisionRecordParts";
import { AgentChat } from "./AgentChat";
import { AgentSettings } from "./AgentSettings";
import { ApplicationView } from "./ApplicationView";
import { Applications } from "./Applications";
import { Dashboard } from "./Dashboard";
import { DecisionLog } from "./DecisionLog";
import { APPLICATIONS, AREAS, BANK, FILES, OFFICER, SEALED, type Status } from "./model";
import { ShowCtx } from "./shared";

// Fabrikam Bank's business-lending desk, built from HAX components: the second industry example,
// beside the fintech disputes desk (same shell, same "Show patterns" labels). Three agents underwrite
// small-business loans; a credit officer settles what they disagree on and makes every decision.
// Five pages: the officer's Dashboard, the Applications list with a detail page per application,
// the Agents to chat with, the Decision log, and Agent settings. The two worked applications start
// underwriting as soon as the app opens, as agents would, so the dashboard fills up while you look
// around. The page is in the address (#dashboard, #applications, #L-2207, #agent, #decisions,
// #agent-settings). Invented data; nothing runs.

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "applications", label: "Applications", icon: ListChecks },
  { id: "agent", label: "Agents", icon: MessageSquare },
  { id: "decisions", label: "Decision log", icon: ScrollText },
  { id: "agent-settings", label: "Agent settings", icon: Settings },
] as const;
const VIEWS = new Set<string>([...NAV.map((n) => n.id), ...APPLICATIONS.map((a) => a.id)]);
const readHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return VIEWS.has(h) ? h : "dashboard"; };

export function LendingApp() {
  const [show, setShow] = useState(false);
  const [view, setView] = useState("dashboard");
  const [visited, setVisited] = useState<Set<string>>(() => new Set(["dashboard"]));
  const [areas, setAreas] = useState<AuthorityArea[]>(AREAS);
  const [updated, setUpdated] = useState("set 3 days ago");
  const [live, setLive] = useState<Record<string, { status: Status; agent: string }>>({});
  const [sealed, setSealed] = useState<DecisionEntry[]>(SEALED);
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
  const onStatus = useCallback((id: string, status: Status, agent: string) => setLive((c) => (c[id]?.status === status && c[id]?.agent === agent ? c : { ...c, [id]: { status, agent } })), []);
  const onSeal = useCallback((e: DecisionEntry) => setSealed((s) => [e, ...s.filter((x) => x.id !== e.id)]), []);
  const setLevel = (id: string, level: AuthorityLevel) => {
    setAreas((a) => a.map((x) => (x.id === id ? { ...x, level, setBy: "operator" } : x)));
    setUpdated("set just now");
    const area = AREAS.find((x) => x.id === id);
    setAnnounce(`${area?.area ?? "Area"} is now ${level === "suggest" ? "Suggest" : level === "ask" ? "Ask first" : level === "review" ? "Act and review" : "Act alone"}.`);
  };

  const apps = APPLICATIONS.map((a) => (live[a.id] ? { ...a, ...live[a.id] } : a));
  const waiting = apps.filter((a) => a.status === "Waiting on you").length;
  const section = view.startsWith("L-") ? "applications" : view;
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
                <a href="/v4/patterns" className="flex items-center gap-1.5 text-xs leading-4 opacity-90 hover:opacity-100"><ArrowLeft aria-hidden className="size-3.5" />HAX patterns</a>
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
                    <span aria-hidden className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">F</span>
                    <p className="flex flex-col text-sm font-semibold leading-5">{BANK}<span className="text-xs font-normal leading-4 text-muted-foreground">Business lending</span></p>
                  </div>
                  <nav aria-label="App" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:flex-col lg:pb-0">
                    {NAV.map(({ id, label, icon: I }) => (
                      <a key={id} href={`#${id}`} aria-current={section === id ? "page" : undefined}
                        className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm leading-5 text-muted-foreground hover:bg-muted hover:text-foreground", section === id && "bg-muted font-medium text-foreground")}>
                        <I aria-hidden className="size-4" />{label}
                        {id === "applications" && waiting > 0 && <span className="ml-auto rounded-full bg-warning-soft px-1.5 text-xs font-medium tabular-nums text-warning">{waiting}</span>}
                      </a>
                    ))}
                  </nav>
                  <div className="hidden px-5 py-5 lg:block">
                    <p className="text-sm font-medium leading-5">{OFFICER.name}</p>
                    <p className="text-xs leading-4 text-muted-foreground">{OFFICER.role}</p>
                  </div>
                </aside>

                <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
                  <div className={viewClass("dashboard")}><Dashboard apps={apps} areas={areas} go={go} ask={ask} /></div>
                  {visited.has("applications") && <div className={viewClass("applications")}><Applications apps={apps} go={go} /></div>}
                  {APPLICATIONS.map((a) => (FILES[a.id] || visited.has(a.id)) && (
                    <div key={a.id} className={viewClass(a.id)}>
                      <ApplicationView app={apps.find((x) => x.id === a.id)!} file={FILES[a.id]} areas={areas} onStatus={onStatus} onSeal={onSeal} go={go} />
                    </div>
                  ))}
                  {visited.has("agent") && <div className={viewClass("agent")}><AgentChat areas={areas} go={go} pending={pending} clearPending={() => setPending(null)} /></div>}
                  {visited.has("decisions") && <div className={viewClass("decisions")}><DecisionLog entries={sealed} /></div>}
                  {visited.has("agent-settings") && <div className={viewClass("agent-settings")}><AgentSettings areas={areas} setLevel={setLevel} updated={updated} /></div>}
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
