"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { KbChat, KbSettings, KbShared, type Acts } from "./KnowledgeBases";
import { CLAIMS, GAP, KBS, START, kbOf, type World } from "./model";

// Knowledge Bases' live preview on v6 (shadcn/ui). Chat: the collections are a flyout from the prompt box;
// Maya asks whether a Starter customer can be
// refunded after 45 days; the answer says which collections it drew on, cites each document, section and
// last update (marking Legal templates as possibly out of date), and says what none of them cover rather
// than filling it in. Shared UI: in #support, only collections everyone can open are used, and Maya flags a
// section as out of date to its owner. Settings panel: the collections, their owners, and what to do when
// they don't cover a question. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Choosing collections", "Ready to ask", "Answered with sources", "Older source used", "Gap reported"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.asked ? (w.menu ? "Choosing collections" : "Ready to ask") : w.gapSent ? "Gap reported" : w.used.includes("legal") ? "Older source used" : "Answered with sources";

export function KnowledgeBasesPreview({ name }: { name: string }) {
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
    const base: World = { ...START, general: w.general, flagged: w.flagged };
    if (s === "Choosing collections") setW({ ...base, menu: true });
    else if (s === "Ready to ask") setW(base);
    else if (s === "Answered with sources") setW({ ...base, asked: true, used: base.on });
    else if (s === "Older source used") setW({ ...base, on: [...base.on, "legal"], asked: true, used: [...base.on, "legal"] });
    else setW({ ...base, asked: true, used: base.on, gapSent: true });
  };

  const a: Acts = {
    onToggle: (id, on) => { set({ on: on ? KBS.map((k) => k.id).filter((x) => x === id || w.on.includes(x)) : w.on.filter((x) => x !== id) }); setAnnounce(`${kbOf(id).name} ${on ? "on" : "off"} for your next question.`); },
    onAsk: () => { want.current = "[data-answer]"; set({ menu: false, asked: true, used: w.on }); setAnnounce(`Answered from ${w.on.map((x) => kbOf(x).name).join(", ")}. One thing isn't covered.`); },
    onMenu: (v) => set({ menu: v }),
    onGap: () => { want.current = "[data-gap-sent]"; set({ gapSent: true }); setAnnounce("Support Ops will see that Starter refunds aren't covered."); },
  };

  const signal = {
    type: "knowledge_bases",
    next_question_uses: w.on.map((x) => kbOf(x).name),
    answer: w.asked
      ? {
          drew_on: w.used.map((x) => kbOf(x).name),
          claims: CLAIMS.filter((c) => w.used.includes(c.kb)).map((c) => ({ claim: c.text, source: `${c.doc} ${c.section}`, collection: kbOf(c.kb).name, updated: c.updated, may_be_out_of_date: !!kbOf(c.kb).stale })),
          not_covered: GAP,
          filled_from_general_knowledge: w.general === "label" ? "added separately, labelled" : false,
          gap_reported_to: w.gapSent ? "Support Ops" : null,
        }
      : null,
    collections: KBS.map((k) => ({ name: k.name, owner: k.owner, docs: k.docs, updated: k.updated, on: w.on.includes(k.id), used_in_channels: !k.personal })),
    shared: { channel: "#support", uses_only: ["Support policies", "Product docs"], personal_notes_used: false, flagged: w.flagged ? { source: "Refund policy §2.2", by: "Maya Chen", to: "Support Ops" } : null },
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
        {place === "Chat" && <KbChat w={w} a={a} />}
        {place === "Shared UI" && <KbShared w={w} onFlag={() => { want.current = "[data-flagged]"; set({ flagged: true }); setAnnounce("Flagged to Support Ops. Atlas marks the section until they check it."); }} />}
        {place === "Settings panel" && <KbSettings w={w} onToggle={a.onToggle} onGeneral={(v) => set({ general: v })} />}
        {place === "State signal" && (
          <pre data-pattern="knowledge-bases" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
