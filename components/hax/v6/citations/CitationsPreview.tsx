"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { CitationsChat, CitationsSettings, CitationsShared, type Acts } from "./Citations";
import { ASK, CLAIMS, INFERENCE_WHY, SEARCHED, SOURCES, START, STORY_FLAG, citesOf, dropped, numbered, type World } from "./model";

// Citations' live preview on v6 (shadcn/ui). Chat: Atlas explains why churn went up, each sentence
// followed by its citation: Looker and Notion pills, a Codex-style billing/plans.ts:42, and a
// "saasbenchmarks.org +2" pill whose card steps through three web sources. The last sentence has no
// source and says so. Maya flags a source that doesn't say what the sentence claims, and Atlas checks
// it again and drops it. Shared UI: the answer in #cs-leads, citations turned into numbered footnotes.
// Settings panel: names or numbers, and hover. Every source listed together is References. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Cited answer", "Card open", "More sources", "Code citation", "No source", "Flagged", "Rechecked"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.rechecked ? "Rechecked" : w.flagged ? "Flagged"
  : w.open === "inference" ? "No source" : w.open === "code" ? "Code citation"
  : w.open === "market" ? "More sources" : w.open ? "Card open" : "Cited answer";

export function CitationsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing card has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // a state chip shows the state in Chat and leaves focus on the chip
  const chip = (s: State) => {
    const base: World = { ...START, style: w.style, hover: w.hover };
    setPlace("Chat");
    if (s === "Cited answer") setW(base);
    else if (s === "Card open") setW({ ...base, open: "rise" });
    else if (s === "More sources") setW({ ...base, open: "market", idx: 1 });
    else if (s === "Code citation") setW({ ...base, open: "code" });
    else if (s === "No source") setW({ ...base, open: "inference" });
    else if (s === "Flagged") setW({ ...base, open: "market", idx: 1, flagged: STORY_FLAG });
    else setW({ ...base, flagged: STORY_FLAG, rechecked: true });
  };

  const a: Acts = {
    onOpen: (id) => setW((x) => (x.open === id ? x : { ...x, open: id, idx: 0 })),
    onIdx: (i) => set({ idx: i }),
    onFlag: (claim, source) => {
      if (!source) { set({ flagged: null }); setAnnounce("Flag removed."); return; }
      set({ flagged: { claim, source }, rechecked: false });
      setAnnounce(`Flagged ${SOURCES[source].site}: it doesn't say what the sentence claims. Atlas will read it again.`);
    },
    onRecheck: () => {
      const s = w.flagged ? SOURCES[w.flagged.source] : null;
      want.current = "[data-recheck]";
      set({ rechecked: true, open: null, idx: 0 });
      setAnnounce(s?.fails ? `Checked again: ${s.site} ${s.fails}. It's no longer cited for this sentence.` : `Checked again: ${s?.site} does say this. The citation stays.`);
    },
    onSearch: () => { want.current = "[data-searched]"; set({ searched: true }); setAnnounce(SEARCHED); },
    onVisit: (s) => setAnnounce(s.code ? `Opens ${s.code.path} at line ${s.code.line} in the editor.` : `Opens ${s.where} in a new tab.`),
    onCopy: () => setAnnounce(`Copied, with ${numbered(w).length} sources as numbered links under the text.`),
  };

  const all = numbered(w);
  const signal = {
    type: "citations",
    answer_to: ASK,
    style: w.style, open_on_hover: w.hover,
    claims: CLAIMS.map((c) => ({
      text: c.text.trim(),
      cites: c.cite.length
        ? c.cite.map((id) => {
          const s = SOURCES[id];
          return {
            n: dropped(w, c.id, id) ? null : all.indexOf(s) + 1, source: s.kind === "code" ? s.site : s.title, kind: s.kind, where: s.where, date: s.date,
            ...(s.code ? { path: s.code.path, line: s.code.line, ref: s.code.ref } : { quoted: s.quote }),
            status: w.flagged?.claim === c.id && w.flagged.source === id ? (w.rechecked ? (s.fails ? "removed_after_recheck" : "kept_after_recheck") : "flagged") : "supports",
          };
        })
        : { none: true, why: INFERENCE_WHY, searched_again: w.searched },
      shown: citesOf(c, w).length,
    })),
    open_card: w.open ? { claim: w.open, source_index: w.open === "inference" ? null : w.idx + 1 } : null,
    sources_total: all.length, full_list: "References",
    shared: { channel: "#cs-leads", as: "numbered footnotes", footnote_focused: w.shared.footnote, copied_with_sources: w.shared.copied },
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
        {place === "Chat" && <CitationsChat w={w} a={a} />}
        {place === "Shared UI" && (
          <CitationsShared w={w}
            onFootnote={(n) => { want.current = `[data-footnote="${n}"]`; set({ shared: { ...w.shared, footnote: n } }); }}
            onCopy={() => { want.current = "[data-copied]"; set({ shared: { ...w.shared, copied: true } }); setAnnounce(`Copied, with ${all.length} sources as numbered links under the text.`); }} />
        )}
        {place === "Settings panel" && (
          <CitationsSettings w={w}
            onStyle={(s) => { set({ style: s }); setAnnounce(s === "names" ? "Citations show source names." : "Citations show numbers."); }}
            onHover={(v) => set({ hover: v })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="citations" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
