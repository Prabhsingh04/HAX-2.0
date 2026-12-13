"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ReferencesChat, ReferencesSettings, ReferencesShared, type Acts } from "./References";
import { ASK, QUERIES, READ_STEPS, SOURCES, START, USED, counts, sourceOf, type World } from "./model";

// References' live preview on v6 (shadcn/ui). Chat: Maya asks Atlas whether Northwind will renew;
// “Searched the web” above the answer opens to each search and each file it read (Claude); Sources
// under it, with the sites' icons stacked, opens a panel in three groups, cited, read but not cited
// (ChatGPT's “More”) and couldn't open (a paywall), each with title, where from, date and what it gave
// the answer; her own files, email and Salesforce are labelled as hers; an old sheet says how old; any
// cited source can be left out and the answer is written again without it; “Used in this session”
// lists the tools (Claude). Shared UI: the answer in #deals, where Jordan sees the sources but not
// Maya's files or email. Settings panel: show searches, list what was read but not cited. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Answer", "Searches open", "Sources open", "Source left out", "Cited only"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.leftOut ? "Source left out" : !w.showMore ? "Cited only" : w.panel ? "Sources open" : w.searches ? "Searches open" : "Answer";

export function ReferencesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing menu has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const chip = (s: State) => {
    const base: World = { ...START, showSearches: w.showSearches, asked: w.asked };
    if (s === "Answer") setW(base);
    else if (s === "Searches open") setW({ ...base, showSearches: true, searches: true });
    else if (s === "Sources open") setW({ ...base, panel: true });
    else if (s === "Source left out") setW({ ...base, panel: true, leftOut: "pricing" });
    else setW({ ...base, showMore: false, panel: true });
  };

  const a: Acts = {
    onSearches: (v) => set({ searches: v }),
    onPanel: (v) => {
      want.current = v ? "[data-sources-heading]" : "[data-action=sources]";
      set({ panel: v });
    },
    onSession: (v) => set({ session: v }),
    onLeave: (id) => {
      want.current = "[data-answer]";
      set({ leftOut: id, panel: false });
      setAnnounce(`Answered again without “${sourceOf(id).title}”. Put it back is at the top of the answer.`);
    },
    onRestore: () => {
      want.current = "[data-answer]";
      set({ leftOut: null });
      setAnnounce("Source put back. The first answer is back.");
    },
    onNote: (t) => setAnnounce(t),
  };

  const c = counts(w);
  const signal = {
    type: "references",
    answer: { ask: ASK, answered_again_without: w.leftOut ? sourceOf(w.leftOut).title : null },
    counts: { cited: c.cited, read_not_cited: c.more, not_read: c.failed },
    searches: QUERIES.map((q) => ({ query: q.text, results: SOURCES.filter((s) => s.via === q.id).map((s) => s.site) })),
    read: READ_STEPS.map((r) => ({ tool: r.tool, what: sourceOf(r.id).title })),
    sources: SOURCES.map((s) => ({
      title: s.title, from: s.site, date: s.date, kind: s.kind, owned_by_user: s.kind !== "web",
      status: s.id === w.leftOut ? "left_out_by_user" : s.group === "cited" ? "cited" : s.group === "more" ? "read_not_cited" : "not_read",
      used_for: s.used ?? null, not_read_because: s.failed ?? null, stale: s.old ?? null,
    })),
    used_in_session: USED,
    ui: { searches_row: w.showSearches ? (w.searches ? "open" : "closed") : "hidden", sources_panel: w.panel ? "open" : "closed", session_panel: w.session ? "open" : "closed" },
    settings: { show_searches: w.showSearches, list_read_not_cited: w.showMore, own_sources_labelled: "always", not_read_listed: "always" },
    shared: { channel: "#deals", viewer: "Jordan Lee", maya_files: "listed, no access", maya_email: "not listed", asked_for_access: w.asked },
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
        {place === "Chat" && <ReferencesChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ReferencesShared w={w} onAsk={() => { want.current = "[data-asked]"; set({ asked: true }); setAnnounce("Asked Maya for access. Nothing is shared until she says yes."); }} />
        )}
        {place === "Settings panel" && (
          <ReferencesSettings w={w}
            onSearches={(v) => { set({ showSearches: v, searches: false }); setAnnounce(v ? "Searches show above each answer." : "Searches hidden. Sources still lists everything."); }}
            onMore={(v) => { set({ showMore: v }); setAnnounce(v ? "Sources lists what Atlas read but didn't cite, under More." : "Sources lists only what the answer cites, and what Atlas couldn't open."); }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="references" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
