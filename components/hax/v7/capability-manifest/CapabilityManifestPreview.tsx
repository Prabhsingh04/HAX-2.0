"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { ChatManifest, Manifest } from "@/components/hax/v7/capability-manifest/CapabilityManifest";
import { AGENT, allTools, blocker, counts, INITIAL, PERM_LABEL, RATE_LIMIT, SERVERS, type Perm, type World } from "@/components/hax/v7/capability-manifest/model";

// Capability Manifest's live preview on v6 (shadcn/ui). Settings panel: the Data Analyst's servers
// and tools, each server with its status and each tool with what it does and its permission; sign
// in, reconnect, turn a server off, or change a permission. Chat: the agent's answer to "what can
// you do?" from the same manifest, with what changed since. State signal: the same as data. The
// situations are page chips; every place follows the same state. Simulated; nothing connects.

const PLACES = ["Settings panel", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Needs attention", "All connected", "Rate limited", "Tool blocked", "Server off"] as const;

type Event = { at: string; text: string };
const at = (n: number) => `14:${String(5 + n).padStart(2, "0")}`;

export function CapabilityManifestPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings panel");
  const [w, setW] = useState<World>(INITIAL);
  const [events, setEvents] = useState<Event[]>([]);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // focus moves after the change is on screen (a control may be disabled until then)
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    if (!focusAfter.current) return;
    (root.current?.querySelector(focusAfter.current) as HTMLElement | null)?.focus();
    focusAfter.current = null;
  }, [w]);
  const focus = (sel: string) => { focusAfter.current = sel; };
  const log = (text: string) => setEvents((e) => [...e, { at: at(e.length), text }]);
  const serverName = (id: string) => SERVERS.find((s) => s.id === id)!.name;
  const toolsOf = (id: string) => SERVERS.find((s) => s.id === id)!.tools;

  // sign-in and reconnect go through "Connecting…" first, as /mcp shows a server as pending while it reconnects
  const connect = (id: string, verb: string) => {
    setW((x) => ({ ...x, status: { ...x.status, [id]: "connecting" } }));
    setAnnounce(`${verb} ${serverName(id)}…`);
    timers.current.push(window.setTimeout(() => {
      focus(`[data-action="toggle-${id}"]`);
      setW((x) => ({ ...x, status: { ...x.status, [id]: "connected" } }));
      const n = toolsOf(id).length;
      const text = `${serverName(id)} connected · ${n} ${n === 1 ? "tool" : "tools"} now available`;
      log(text); setAnnounce(text + ".");
    }, 1100));
  };

  const a = {
    onSignIn: (id: string) => connect(id, "Signing in to"),
    onReconnect: (id: string) => connect(id, "Reconnecting"),
    onToggle: (id: string, on: boolean) => {
      if (on) { connect(id, "Turning on"); return; }
      setW((x) => ({ ...x, status: { ...x.status, [id]: "off" } }));
      const text = `${serverName(id)} turned off for ${AGENT.project} · its tools aren't available`;
      log(text); setAnnounce(text + ".");
    },
    onPerm: (toolId: string, perm: Perm) => {
      setW((x) => ({ ...x, perms: { ...x.perms, [toolId]: perm } }));
      const t = allTools().find((x) => x.id === toolId)!;
      const text = `${t.label}: ${PERM_LABEL[perm].toLowerCase()} · applies from the next call`;
      log(text); setAnnounce(text + ".");
    },
  };

  const allOn: World["status"] = { warehouse: "connected", charts: "connected", drive: "connected", slack: "connected" };
  const presets: Record<(typeof STATES)[number], World> = {
    "Needs attention": INITIAL,
    "All connected": { ...INITIAL, status: allOn },
    "Rate limited": { ...INITIAL, status: allOn, rateLimited: true },
    "Tool blocked": { ...INITIAL, status: allOn, perms: { ...INITIAL.perms, alter_table: "block" } },
    "Server off": { ...INITIAL, status: { ...allOn, slack: "off" } },
  };
  const state = w.rateLimited ? "Rate limited"
    : Object.values(w.status).includes("off") ? "Server off"
    : w.perms.alter_table === "block" ? "Tool blocked"
    : Object.values(w.status).every((s) => s === "connected") ? "All connected"
    : "Needs attention";
  const setState = (s: string) => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; setW(presets[s as (typeof STATES)[number]]); setEvents([]); };

  const c = counts(w);
  const signal = {
    type: "capability-manifest",
    agent: { name: AGENT.name, version: AGENT.version, project: AGENT.project },
    available: `${c.usable}/${c.total}`,
    servers: SERVERS.map((s) => ({
      name: s.name, kind: s.kind, status: w.status[s.id],
      tools: s.tools.map((t) => {
        const b = blocker(w, s.id, t.id);
        return { name: t.name, does: t.does, permission: w.perms[t.id], available: !b, ...(b ? { reason: b.why, fix: b.fix || null } : {}) };
      }),
    })),
    limits: w.rateLimited ? [{ server: "analytics-warehouse", kind: "rate_limit", text: RATE_LIMIT.text, until: RATE_LIMIT.until }] : [],
    changes: events,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      <div ref={root} className="contents">
        {place === "Settings panel" && <Manifest w={w} a={a} />}

        {place === "Chat" && (
          <>
            <UserTurn>What can you do with this dataset?</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">
                Here&apos;s what I can do in {AGENT.project} right now, from the tools I&apos;m connected to.
                {c.usable < c.total ? ` ${c.total - c.usable} of them ${c.total - c.usable === 1 ? "is" : "are"} out of reach, and I've said why.` : " All of them are available."}
              </p>
              <ChatManifest w={w} a={a} />
              {events.length > 0 && (
                <ul aria-label="What changed since" className="flex flex-col gap-1 border-l pl-3">
                  {events.map((e, i) => <li key={i} className="text-xs leading-4 text-muted-foreground"><span className="tabular-nums">{e.at}</span> · {e.text}</li>)}
                </ul>
              )}
            </AgentTurn>
          </>
        )}

        {place === "State signal" && (
          <pre data-pattern="capability-manifest" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}

