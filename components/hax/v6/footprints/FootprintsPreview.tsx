"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { FootprintsChat, FootprintsSettings, FootprintsShared, type Acts } from "./Footprints";
import { CHANGES, EARLIER, READS, READ_COUNT, START, UNDO_AT, WORKED, changeOf, type World } from "./model";

// Footprints' live preview on v6 (shadcn/ui). Chat: Atlas moved the Northwind call, emailed Dana,
// updated Salesforce, made a notes doc and posted in #deals; the answer ends with “Worked for 4 min ·
// 5 changes”, which opens to each change with before → after and Undo (saying first what it will do);
// the email says it can't be unsent; reads show only when asked for; History in the prompt box holds
// the session and exports it. Shared UI: #deals' activity, where Jordan can ask Maya about her change
// and undo his own. Settings panel: how long footprints are kept, reads, and the recap. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Recap", "Changes open", "Reads shown", "Change undone", "History open", "Exported"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.exported ? "Exported" : w.log ? "History open" : w.undone.length ? "Change undone" : w.open && w.reads ? "Reads shown" : w.open ? "Changes open" : "Recap";

export function FootprintsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const chip = (s: State) => {
    const base: World = { ...START, keep: w.keep, logReads: w.logReads, recap: w.recap, shared: w.shared };
    if (s === "Recap") setW(base);
    else if (s === "Changes open") setW({ ...base, open: true });
    else if (s === "Reads shown") setW({ ...base, open: true, reads: true });
    else if (s === "Change undone") setW({ ...base, open: true, undone: ["move"] });
    else if (s === "History open") setW({ ...base, log: true });
    else setW({ ...base, log: true, exported: true });
  };

  const a: Acts = {
    onOpen: (v) => set({ open: v }),
    onReads: (v) => { set({ reads: v }); setAnnounce(v ? `Showing ${READ_COUNT} reads. They changed nothing.` : "Reads hidden."); },
    onUndo: (id) => {
      want.current = `[data-change=${id}]`;
      set({ undone: [...w.undone, id] });
      setAnnounce(`Undone. ${changeOf(id).undone} The undo is recorded at ${UNDO_AT}.`);
    },
    onLog: (v) => set({ log: v }),
    onExport: () => { want.current = "[data-exported]"; set({ exported: true }); setAnnounce("Saved footprints-2026-12-10.csv."); },
  };

  const signal = {
    type: "footprints",
    task: { worked_for: WORKED, changes: CHANGES.length, undone: w.undone.length, reads: READ_COUNT },
    changes: CHANGES.map((c) => ({
      at: c.at, tool: c.tool, action: c.verb, target: c.target, before: c.before ?? null, after: c.after,
      can_undo: !!c.undo, undo_does: c.undo, undone_at: w.undone.includes(c.id) ? UNDO_AT : null,
    })),
    undos_recorded: w.undone.map((id) => ({ at: UNDO_AT, undid: `${changeOf(id).verb} at ${changeOf(id).at}`, by: "Maya Chen" })),
    reads: w.reads ? READS.map((r) => ({ at: r.at, tool: r.tool, what: r.text })) : `hidden (${READ_COUNT})`,
    session: { earlier: { at: EARLIER.at, ask: EARLIER.ask, changes: 0, reads: EARLIER.reads }, history_open: w.log, exported: w.exported ? "footprints-2026-12-10.csv" : null },
    settings: { keep_days: w.keep, log_reads: w.logReads, recap: w.recap, who_can_undo: "the person Atlas acted for, or an admin" },
    shared: { channel: "#deals", viewer: "Jordan Lee", maya_changes_undo: "Maya or an admin only", asked_maya: w.shared.asked, own_change_undone: w.shared.ownUndone },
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
        {place === "Chat" && <FootprintsChat w={w} a={a} />}
        {place === "Shared UI" && (
          <FootprintsShared w={w}
            onAsk={() => { want.current = "[data-asked]"; set({ shared: { ...w.shared, asked: true } }); setAnnounce("Asked Maya in a thread. Nothing has changed."); }}
            onOwnUndo={() => { want.current = "[data-own]"; set({ shared: { ...w.shared, ownUndone: true } }); setAnnounce("Undone: the doc is in Drive's trash for 30 days."); }} />
        )}
        {place === "Settings panel" && (
          <FootprintsSettings w={w}
            onKeep={(d) => { set({ keep: d }); setAnnounce(`Kept for ${d === 365 ? "1 year" : `${d} days`}.`); }}
            onLogReads={(v) => set({ logReads: v })}
            onRecap={(v) => set({ recap: v })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="footprints" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
