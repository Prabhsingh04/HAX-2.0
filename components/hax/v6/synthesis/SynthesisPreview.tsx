"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SynthesisChat, SynthesisSettings, SynthesisShared, type Acts } from "./Synthesis";
import {
  APPS, CONFLICT, GAPS, SEAT_CHOICES, START, conflictShown, findingsOf, headline, included, readSources, shown, sourceOf, type World,
} from "./model";

// Synthesis's live preview on v6 (shadcn/ui). Chat: Maya asks why Northwind's usage is dropping, with
// Research on in the prompt box (the usage dashboard, Zendesk, Gmail and Gong; Slack off). Atlas shows
// each source as it reads it, with Stop, then one combined answer: a one-line answer from what most
// sources say; findings that each say how many sources back them ("4 of 6 sources") and open to them;
// the seat count shown side by side where the dashboard (74) and Dana's email (about 90) disagree,
// with a menu to pick one; and what no source covered (the EU team), with Search Slack too. The
// answer's Sources menu leaves a source out, and the answer is combined again. Shared UI: the answer in
// #northwind-account, where Jordan settles the seat count. Settings panel: counts on findings, what
// happens to one-source findings, and the two rules that never change. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Reading sources", "Combined answer", "Finding opened", "Source left out", "Conflict settled", "Gap searched"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.phase === "asking" ? "Asking" : w.phase === "reading" ? "Reading sources"
    : w.slack ? "Gap searched" : w.excluded.length ? "Source left out" : w.seats !== "both" ? "Conflict settled" : w.open ? "Finding opened" : "Combined answer";

export function SynthesisPreview({ name }: { name: string }) {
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

  // the reading step runs on by itself only after the person's own Send (a state chip freezes it)
  useEffect(() => {
    if (w.phase !== "reading" || !w.auto) return;
    const total = readSources(w).length;
    const id = window.setTimeout(() => {
      if (w.read < total) { set({ read: w.read + 1 }); return; }
      want.current = "[data-answer]";
      set({ phase: "answer", auto: false });
      setAnnounce(`Atlas combined ${total} sources into one answer. ${headline(w)}${conflictShown(w) ? " Two sources disagree on active seats." : ""}`);
    }, 450);
    return () => window.clearTimeout(id);
  }, [w]);

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    const done: World = { ...base, phase: "answer", read: readSources(base).length };
    if (s === "Asking") setW(base);
    else if (s === "Reading sources") setW({ ...base, phase: "reading", read: 3 });
    else if (s === "Combined answer") setW(done);
    else if (s === "Finding opened") setW({ ...done, open: "sso" });
    else if (s === "Source left out") setW({ ...done, excluded: ["email"] });
    else if (s === "Conflict settled") setW({ ...done, seats: "dash" });
    else setW({ ...done, slack: true });
  };

  const a: Acts = {
    onApp: (id, on) => { set({ apps: { ...w.apps, [id]: on } }); setAnnounce(`${APPS.find((x) => x.id === id)!.label} ${on ? "on" : "off"}.`); },
    onSend: () => {
      want.current = "[data-reading]";
      set({ phase: "reading", read: 0, auto: true, slack: w.apps.slack, excluded: [], open: null, seats: "both" });
      setAnnounce(`Reading ${readSources({ ...w, slack: w.apps.slack }).length} sources.`);
    },
    onStop: () => { want.current = "[data-composer]"; set({ phase: "asking", read: 0, auto: false }); setAnnounce("Stopped before answering. Nothing was combined."); },
    onOpen: (id) => {
      set({ open: id });
      if (!id) { setAnnounce("Sources closed."); return; }
      const f = findingsOf(w).find((x) => x.id === id)!;
      setAnnounce(`${f.by.length} sources back this: ${f.by.map((b) => sourceOf(b.id).title).join(", ")}.`);
    },
    onExclude: (id, out) => {
      const excluded = out ? [...w.excluded, id] : w.excluded.filter((x) => x !== id);
      const next = { ...w, excluded, open: null };
      setW(next);
      setAnnounce(`${sourceOf(id).title} ${out ? "left out" : "back in"}. Combined again from ${included(next).length} sources. ${headline(next)}`);
    },
    onSeats: (seats) => { set({ seats }); setAnnounce(seats === "both" ? "Showing both seat counts." : `Using ${seats === "dash" ? "74 from the usage dashboard" : "about 90 from Dana's email"}. The other figure is kept for reference.`); },
    onSlack: () => {
      want.current = "[data-finding=eu]";
      set({ slack: true });
      setAnnounce("Searched Slack too. Added: the EU team paused its rollout until the data agreement is signed. Backed by 1 source.");
    },
  };

  const total = included(w).length;
  const signal = {
    type: "synthesis",
    state: stateOf(w),
    question: w.phase === "asking" ? null : "Why is Northwind's usage dropping?",
    apps: APPS.filter((x) => w.apps[x.id]).map((x) => x.id),
    reading: w.phase === "reading" ? { read: w.read, of: readSources(w).length } : null,
    answer: w.phase === "answer" ? {
      sources: { used: included(w).map((s) => s.id), left_out: w.excluded },
      headline: headline(w),
      findings: shown(w).main.map((f) => ({ id: f.id, backed_by: f.by.map((b) => b.id), count: `${f.by.length} of ${total}`, open: w.open === f.id })),
      left_out_one_source: shown(w).leftOut.map((f) => f.id),
      conflict: conflictShown(w)
        ? { topic: CONFLICT.topic, values: [{ source: CONFLICT.a.id, value: CONFLICT.a.value }, { source: CONFLICT.b.id, value: CONFLICT.b.value }], using: SEAT_CHOICES.find((c) => c.id === w.seats)!.label, averaged: false }
        : null,
      gaps: [...(w.slack ? [] : [GAPS.eu.text]), GAPS.peers.text],
    } : null,
    settings: { show_counts: w.settings.counts, one_source_findings: w.settings.single === "show" ? "shown, marked" : "left out, counted", conflicts: "side by side, never averaged (always)", gaps: "named (always)" },
    shared: { channel: "#northwind-account", viewer: "Jordan Lee", seat_count_settled: w.shared.settled === "both" ? null : w.shared.settled },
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
        {place === "Chat" && <SynthesisChat w={w} a={a} />}
        {place === "Shared UI" && (
          <SynthesisShared w={w} onSettle={(s) => {
            want.current = "[data-shared-settled]";
            set({ shared: { settled: s }, seats: s });
            setAnnounce(`Settled: ${s === "dash" ? "74 is right" : "about 90 is right"}. Maya's answer now uses it.`);
          }} />
        )}
        {place === "Settings panel" && (
          <SynthesisSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.counts !== undefined) setAnnounce(p.counts ? "Each finding shows how many sources back it." : "Counts hidden. Each finding still opens to its sources.");
            if (p.single) setAnnounce(p.single === "show" ? "Findings from one source are shown, marked." : "Findings from one source are left out, and counted.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="synthesis" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
