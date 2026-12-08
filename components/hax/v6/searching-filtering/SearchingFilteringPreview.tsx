"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SearchChat, SearchSettings, SearchShared } from "./SearchingFiltering";
import { ASK, LABEL, PARSED, START, jql, match, type Filters, type World } from "./model";

// Searching & Filtering's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for "open checkout bugs
// from last week for my team"; Atlas shows the filters it made as chips she can remove and add back,
// asks which team "my team" means, updates the count as she changes things, says which filter to drop
// when nothing matches, and shows the Jira query on request. Shared UI: the saved view in #payments shows
// its filters, where it came from, and only what each person can open. Settings panel: ask or assume,
// and always show the query. Simulated; nothing is searched.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Needs a choice", "Turned into filters", "Edited a filter", "No results"] as const;
type State = (typeof STATES)[number];
type Key = "text" | "type" | "status" | "created";
const stateOf = (w: World): State =>
  w.asked === "today" && w.f.created === "today" ? "No results"
  : w.f.team === null || w.assumed ? "Needs a choice"
  : w.f.text && w.f.type && w.f.status && w.f.created === w.asked && w.f.team === "Payments" ? "Turned into filters" : "Edited a filter";
const count = (f: Filters) => { const n = match(f).length; return `${n} ${n === 1 ? "ticket" : "tickets"}`; };

export function SearchingFilteringPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);

  const chip = (s: State) => {
    const keep = { askAmbiguous: w.askAmbiguous, showQuery: w.showQuery };
    if (s === "Turned into filters") setW({ ...START, ...keep, f: { ...PARSED, team: "Payments" } });
    else if (s === "Needs a choice") setW({ ...START, ...keep, f: { ...PARSED, team: w.askAmbiguous ? null : "Payments" }, assumed: !w.askAmbiguous });
    else if (s === "Edited a filter") setW({ ...START, ...keep, f: { ...PARSED, team: "Payments", created: null } });
    else setW({ ...START, ...keep, asked: "today", f: { ...PARSED, created: "today", team: "Payments" } });
  };
  const label = (k: Key) => (k === "created" ? LABEL.created(w.f.created ?? w.asked) : LABEL[k]);
  const change = (f: Filters, msg: string) => { want.current = "[data-count]"; set({ f }); setAnnounce(`${msg} ${count(f)}.`); };

  const signal = {
    type: "searching-filtering",
    asked: w.asked === "week" ? ASK : ASK.replace("from last week", "from today"),
    filters: { text: w.f.text ? "checkout" : null, type: w.f.type ? "Bug" : null, status: w.f.status ? "Open" : null, created: w.f.created === "week" ? "1–7 Dec" : w.f.created, team: w.f.team },
    needs_choice: w.f.team === null ? { word: "my team", options: ["Payments", "Growth", "Both"] } : null,
    assumed: w.assumed ? { team: "Payments", said: true } : null,
    results: w.f.team ? match(w.f).map((t) => t.id) : null,
    query: jql(w.f),
    shared_view: w.saved ? { name: "Checkout bugs", channel: "#payments", each_person_sees: "only tickets they can open" } : null,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && (
          <SearchChat
            w={w}
            onRemove={(k) => change({ ...w.f, [k]: k === "created" ? null : false }, `Removed ${label(k)}.`)}
            onAdd={(k) => change({ ...w.f, [k]: k === "created" ? w.asked : true }, `Added back ${label(k)}.`)}
            onTeam={(t) => { const f = { ...w.f, team: t }; set({ f, assumed: false }); setAnnounce(`Team: ${t === "both" ? "Payments and Growth" : t}. ${count(f)}.`); }}
            onQuery={() => set({ query: !w.query })}
            onSave={() => { want.current = "[data-saved]"; set({ saved: true }); setAnnounce("Saved as Checkout bugs and shared with #payments."); }}
            onSee={() => { want.current = "[data-view-title]"; setPlace("Shared UI"); }}
          />
        )}
        {place === "Shared UI" && <SearchShared w={w} onSave={() => { want.current = "[data-view-title]"; set({ saved: true }); setAnnounce("Saved and shared with #payments."); }} />}
        {place === "Settings panel" && (
          <SearchSettings
            w={w}
            onAsk={(v) => { set(!v && w.f.team === null ? { askAmbiguous: v, f: { ...w.f, team: "Payments" }, assumed: true } : { askAmbiguous: v }); setAnnounce(v ? "Atlas will ask when a word could mean more than one thing." : "Atlas will use your main team, Payments, and say so."); }}
            onShow={(v) => set({ showQuery: v })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="searching-filtering" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
