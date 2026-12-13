"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ConnChat, ConnSettings, ConnShared, findingsFor, type Acts } from "./Connectors";
import { FOLDERS, SOURCES, START, sourceOf, type SourceId, type World } from "./model";

// Connectors' live preview on v6 (shadcn/ui). Chat: + opens the connectors with a switch for each, as in
// ChatGPT; Maya asks about the Northwind renewal; Atlas searches
// Gmail and Slack, and says Google Drive wasn't searched because its sign-in expired, with Reconnect and
// search. Each point says which service it came from. Shared UI: in #vendors, Jordan's answer sits in
// Maya's Gmail, so Atlas asks Maya, privately, before sharing one line. Settings panel: each connection's
// status, the Drive folders it can read, and what it can't see. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Choosing sources", "Ready to look", "One source missing", "All searched", "Folder left out"] as const;
type State = (typeof STATES)[number];
const live = (w: World) => SOURCES.filter((s) => w.status[s.id] === "connected").map((s) => s.id);
const stateOf = (w: World): State =>
  !w.asked ? (w.menu ? "Choosing sources" : "Ready to look") : !w.reached.includes("Contracts") ? "Folder left out" : w.searched.length < SOURCES.length ? "One source missing" : "All searched";

export function ConnectorsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  // (a tick later, so a closing flyout has let go of focus first)
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const chip = (s: State) => {
    const base: World = { ...START, shared: w.shared };
    const all: World["status"] = { gmail: "connected", slack: "connected", drive: "connected" };
    if (s === "Choosing sources") setW({ ...base, menu: true });
    else if (s === "Ready to look") setW(base);
    else if (s === "One source missing") setW({ ...base, asked: true, searched: live(base), reached: base.folders });
    else if (s === "All searched") setW({ ...base, status: all, asked: true, searched: ["gmail", "slack", "drive"], reached: base.folders });
    else setW({ ...base, status: all, folders: ["Vendors"], reached: ["Vendors"], asked: true, searched: ["gmail", "slack", "drive"] });
  };

  const reconnect = (id: SourceId) => {
    const status = { ...w.status, [id]: "connected" as const };
    if (w.asked && place === "Chat") {
      want.current = "[data-answer]";
      set({ menu: false });
      set({ status, searched: [...w.searched, id], reached: w.folders });
      setAnnounce(`Reconnected ${sourceOf(id).name} and searched it.`);
    } else { set({ status }); setAnnounce(`${sourceOf(id).name} reconnected.`); }
  };

  const a: Acts = {
    onAsk: () => { want.current = "[data-answer]"; const s = live(w); set({ menu: false, asked: true, searched: s, reached: w.folders }); setAnnounce(`Looked in ${s.map((x) => sourceOf(x).name).join(" and ")}.${s.includes("drive") ? "" : " Google Drive wasn't searched."}`); },
    onReconnect: reconnect,
    onToggle: (id, on) => { set({ status: { ...w.status, [id]: on ? "connected" : "off" } }); setAnnounce(`${sourceOf(id).name} ${on ? "on" : "off"}.`); },
    onMenu: (v) => set({ menu: v }),
  };

  const signal = {
    type: "connectors",
    question: w.asked ? "What's the latest on the Northwind renewal?" : null,
    connections: SOURCES.map((s) => ({ name: s.name, status: w.status[s.id], reaches: s.id === "drive" ? w.folders : [s.scope], read_only: true })),
    searched: w.searched.map((x) => sourceOf(x).name),
    not_searched: w.asked ? SOURCES.filter((s) => !w.searched.includes(s.id)).map((s) => ({ name: s.name, why: w.status[s.id] === "expired" ? "sign-in expired" : w.status[s.id] === "off" ? "off in settings" : "not connected" })) : [],
    answer_sources: findingsFor(w).map((f) => `${sourceOf(f.src).name}: ${f.where}`),
    drive_cannot_see: FOLDERS.filter((f) => !w.folders.includes(f)),
    shared: { channel: "#vendors", answer_in: "Maya's Gmail", asked_owner_first: true, outcome: w.shared === "asked" ? "waiting for Maya" : w.shared === "shared" ? "Maya shared one line" : "Maya kept it private" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ConnChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ConnShared
            w={w}
            onShare={() => { want.current = "[data-result]"; set({ shared: "shared" }); setAnnounce("Shared one line from your Gmail in #vendors."); }}
            onKeep={() => { want.current = "[data-result]"; set({ shared: "kept" }); setAnnounce("Kept private. Atlas told #vendors to ask you directly."); }}
          />
        )}
        {place === "Settings panel" && (
          <ConnSettings
            w={w}
            onToggle={(id, on) => { set({ status: { ...w.status, [id]: on ? "connected" : "off" } }); setAnnounce(`${sourceOf(id).name} ${on ? "on" : "off"}.`); }}
            onReconnect={reconnect}
            onFolder={(f, on) => set({ folders: on ? FOLDERS.filter((x) => x === f || w.folders.includes(x)) : w.folders.filter((x) => x !== f) })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="connectors" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
