"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { FiltersChat, FiltersSettings, FiltersShared, type Acts } from "./Filters";
import { NONE, SOURCES, describe, outBecause, results, START, type Filters, type World } from "./model";

// Filters' live preview on v6 (shadcn/ui). Chat: the Filters button in the prompt box opens Date and Type,
// with Region and Access under More filters, and the filters in use sit in the box as chips; each change says how the count moved; the left-out list gives each source's reason; and when
// nothing matches, the filter that removed the most can be removed on its own. Shared UI: Maya's post in
// #research carries its filters, Atlas tells Jordan what they left out, and Jordan can see all of them
// without changing Maya's post. Settings panel: which filters are chips and what new searches start with.
// Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Choosing filters", "No filters yet", "Filtered", "Nothing matches", "Left out shown"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (!w.asked ? (w.more ? "Choosing filters" : "No filters yet") : !results(w.f).length ? "Nothing matches" : w.showOut ? "Left out shown" : "Filtered");

const STUDIES: Filters = { ...NONE, since: 2020, kinds: ["study"] };
const EMPTY: Filters = { ...NONE, since: 2023, kinds: ["study"], region: "Europe" };

export function FiltersPreview({ name }: { name: string }) {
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
    const base: World = { ...START, chips: w.chips, start: w.start, shared: w.shared };
    if (s === "Choosing filters") setW({ ...base, more: true });
    else if (s === "No filters yet") setW(base);
    else if (s === "Filtered") setW({ ...base, asked: true, f: STUDIES, last: { what: "With studies only", from: results({ ...STUDIES, kinds: NONE.kinds }).length, to: results(STUDIES).length } });
    else if (s === "Nothing matches") setW({ ...base, asked: true, f: EMPTY, last: { what: "Europe", from: results({ ...EMPTY, region: "any" }).length, to: 0 } });
    else setW({ ...base, asked: true, f: STUDIES, showOut: true, last: null });
  };

  const a: Acts = {
    onSet: (f, what, focus) => {
      if (focus) want.current = focus;
      const from = results(w.f).length;
      const to = results(f).length;
      set({ f, last: w.asked ? { what, from, to } : null });
      setAnnounce(w.asked ? `${what}: ${from} → ${to} of ${SOURCES.length} sources.` : `${what}. Filters: ${describe(f)}.`);
    },
    onMore: (v) => set({ more: v }),
    onShowOut: (v) => { set({ showOut: v }); },
    onAsk: () => { want.current = "[data-results]"; set({ asked: true, more: false, last: null }); setAnnounce(`${results(w.f).length} of ${SOURCES.length} sources. Filters: ${describe(w.f)}.`); },
  };

  const got = results(w.f);
  const signal = {
    type: "filters",
    filters: { since: w.f.since, types: w.f.kinds, region: w.f.region, open_access_only: w.f.open, in_words: describe(w.f) },
    shown_as_chips: w.chips,
    results: w.asked ? { count: got.length, of: SOURCES.length, last_change: w.last } : null,
    left_out: w.asked ? SOURCES.filter((s) => outBecause(s, w.f)).map((s) => ({ title: s.title, because: outBecause(s, w.f) })) : null,
    settings: { new_searches_start_with: w.start === "last" ? describe(w.f) : "no filters", say_what_was_left_out: "always" },
    shared: { channel: "#research", post_filters: "Studies · Since 2020", jordan_sees_left_out: w.shared === "all", post_changed: false },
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
        {place === "Chat" && <FiltersChat w={w} a={a} />}
        {place === "Shared UI" && <FiltersShared w={w} onAll={() => { want.current = "[data-all]"; set({ shared: "all" }); setAnnounce("Showing Jordan the 5 sources Maya's filters left out. Her post keeps its filters."); }} />}
        {place === "Settings panel" && <FiltersSettings w={w} onChips={(k, on) => set({ chips: on ? (["since", "kinds", "region", "open"] as const).filter((x) => x === k || w.chips.includes(x)) : w.chips.filter((x) => x !== k) })} onStart={(v) => set({ start: v })} />}
        {place === "State signal" && (
          <pre data-pattern="filters" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
