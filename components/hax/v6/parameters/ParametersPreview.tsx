"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ParamsChat, ParamsSettings, ParamsShared, type Acts } from "./Parameters";
import { START, change, draft, labelOf, tension, words, type Params, type World } from "./model";

// Parameters' live preview on v6 (shadcn/ui). Chat: the tune button in the prompt box opens Length, Detail
// and Creativity, each saying what it does; Adjust on the draft rewrites one step at a time;
// the first draft is labelled with its settings and word count; changing a setting says what the rewrite
// will be before it runs; Short with Every spec is named as a tension and answered with a list; earlier
// drafts stay. Shared UI: Maya's draft in #product-pages carries its settings, and Jordan reuses them.
// Settings panel: what new drafts start with, and remembering the last settings. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Choosing settings", "Ready to write", "First draft", "Settings changed", "Rewritten"] as const;
type State = (typeof STATES)[number];
const same = (a: Params, b: Params) => a.length === b.length && a.detail === b.detail && a.creativity === b.creativity;
const stateOf = (w: World): State => {
  const cur = w.versions[w.shown];
  if (!cur) return w.panel ? "Choosing settings" : "Ready to write";
  if (!same(cur, w.next)) return "Settings changed";
  return w.versions.length > 1 ? "Rewritten" : "First draft";
};
const LONG: Params = { length: "long", detail: "every", creativity: "facts" };

export function ParametersPreview({ name }: { name: string }) {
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
    const base: World = { ...START, def: w.def, remember: w.remember, shared: w.shared, next: w.def };
    if (s === "Choosing settings") setW({ ...base, panel: true });
    else if (s === "Ready to write") setW(base);
    else if (s === "First draft") setW({ ...base, versions: [w.def], shown: 0 });
    else if (s === "Settings changed") setW({ ...base, versions: [w.def], shown: 0, next: LONG, panel: true });
    else setW({ ...base, versions: [w.def, LONG], shown: 1, next: LONG });
  };

  const a: Acts = {
    onSet: (p) => {
      set({ next: p });
      const cur = w.versions[w.shown];
      const t = tension(p);
      setAnnounce(`${labelOf(p)}.${cur && !same(cur, p) ? ` The rewrite: ${change(cur, p)}.` : ""}${t ? ` ${t}` : ""}`);
    },
    onWrite: (p = w.next) => {
      want.current = "[data-draft]";
      const versions = [...w.versions, p];
      set({ versions, shown: versions.length - 1, next: p, panel: false, ...(w.remember ? { def: p } : {}) });
      setAnnounce(`Draft ${versions.length}: ${labelOf(p)}, ${words(p)} words.${versions.length > 1 ? " Earlier drafts are kept." : ""}`);
    },
    onShow: (i) => {
      // focus stays on the arrow, or moves to the other one when this end is reached
      want.current = i === 0 ? "[data-version-nav=next]" : i === w.versions.length - 1 ? "[data-version-nav=prev]" : null;
      set({ shown: i, next: w.versions[i] });
      setAnnounce(`Showing draft ${i + 1} of ${w.versions.length}: ${labelOf(w.versions[i])}.`);
    },
    onPanel: (v) => set({ panel: v }),
  };

  const cur = w.versions[w.shown] ?? null;
  const signal = {
    type: "parameters",
    controls: w.next,
    controls_in_words: labelOf(w.next),
    tension: tension(w.next),
    draft: cur ? { number: w.shown + 1, settings: labelOf(cur), words: words(cur), as_list: draft(cur).specs.length > 0 } : null,
    pending_rewrite: cur && !same(cur, w.next) ? change(cur, w.next) : null,
    drafts_kept: w.versions.map((v, i) => ({ number: i + 1, settings: labelOf(v) })),
    settings: { start_with: labelOf(w.def), start_from_last: w.remember, label_drafts: "always" },
    shared: { channel: "#product-pages", maya_settings: "Long · Every spec · Stick to the facts", reused_by_jordan: w.shared === "used" },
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
        {place === "Chat" && <ParamsChat w={w} a={a} />}
        {place === "Shared UI" && <ParamsShared w={w} onUse={() => { want.current = "[data-used]"; set({ shared: "used", next: LONG }); setAnnounce("Your next draft starts with Long, Every spec, Stick to the facts."); }} />}
        {place === "Settings panel" && <ParamsSettings w={w} onDef={(p) => set({ def: p, ...(w.versions.length ? {} : { next: p }) })} onRemember={(v) => set({ remember: v })} />}
        {place === "State signal" && (
          <pre data-pattern="parameters" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
