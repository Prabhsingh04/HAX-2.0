"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ModelChat, ModelSettings, ModelShared, type Acts } from "./ModelSelection";
import { ANSWERS, AUTO_PICK, AUTO_WHY, MODELS, ORION_COST, START, modelOf, type ModelId, type World } from "./model";

// Model Selection's live preview on v6 (shadcn/ui). Chat: Auto is the default; the menu beside Send shows each model's
// purpose, speed, quality and cost in words. Auto picks Vega and says why. Compare with Orion asks first,
// since it costs extra, then shows both answers side by side to keep one. A conversation on Vega 1 says it
// leaves on 23 Dec and what replaces it. Shared UI: #security allows only Vega and Lyra, set by IT, and a
// request for Orion goes to IT. Settings panel: the default model, and asking before extra cost. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Picking a model", "Auto picked", "Comparing two", "Model leaving"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.convo === "vega1" ? "Model leaving" : w.compare ? "Comparing two" : w.asked ? "Auto picked" : "Picking a model");

export function ModelSelectionPreview({ name }: { name: string }) {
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
    const base: World = { ...START, askExtra: w.askExtra, fallback: w.fallback, pick: w.fallback, shared: w.shared };
    if (s === "Picking a model") setW({ ...base, open: true });
    else if (s === "Auto picked") setW({ ...base, pick: "auto", asked: true, first: AUTO_PICK, firstAuto: true });
    else if (s === "Comparing two") setW({ ...base, pick: "auto", asked: true, first: AUTO_PICK, firstAuto: true, compare: "orion" });
    else setW({ ...base, convo: "vega1", pick: "vega1" });
  };

  const answer = (m: ModelId, auto: boolean) => {
    want.current = "[data-answer]";
    set({ asked: true, first: m, firstAuto: auto, open: false, confirm: null });
    setAnnounce(auto ? `Auto picked ${modelOf(m).name}, for ${AUTO_WHY}. Answered in ${ANSWERS[m].took}.` : `${modelOf(m).name} answered in ${ANSWERS[m].took}.`);
  };
  const compare = (m: ModelId) => {
    want.current = "[data-compare]";
    set({ compare: m, confirm: null, kept: null });
    setAnnounce(`${modelOf(m).name}'s answer is beside the first. Keep the one you want.`);
  };

  const a: Acts = {
    onOpen: (v) => set({ open: v }),
    onPick: (m) => { set({ pick: m }); setAnnounce(m === "auto" ? "Auto." : `${modelOf(m).name}. ${modelOf(m).what}.`); },
    onSend: () => {
      const m = w.pick === "auto" ? AUTO_PICK : w.pick;
      if (modelOf(m).extra && w.askExtra) { want.current = "[data-confirm]"; set({ confirm: m, open: false }); setAnnounce(`${modelOf(m).name} uses extra credits: ${ORION_COST}.`); }
      else answer(m, w.pick === "auto");
    },
    onConfirm: (yes) => {
      const m = yes ? w.confirm! : "vega";
      if (w.asked) compare(m);
      else { if (!yes) set({ pick: "vega" }); answer(m, false); }
    },
    onCompare: (m) => {
      if (modelOf(m).extra && w.askExtra) { want.current = "[data-confirm]"; set({ confirm: m }); setAnnounce(`${modelOf(m).name} uses extra credits: ${ORION_COST}.`); }
      else compare(m);
    },
    onKeep: (m) => { want.current = `[data-answer=${m}]`; set({ kept: m }); setAnnounce(`Kept ${modelOf(m).name}'s answer.`); },
    onMove: () => { want.current = "[data-action=model]"; set({ convo: null, pick: "vega" }); setAnnounce("This conversation now uses Vega."); },
  };

  const signal = {
    type: "model_selection",
    next_message_model: w.pick,
    models: MODELS.map((m) => ({ name: m.name, for: m.what, speed: m.speed, quality: m.quality, cost: m.cost, leaving: m.leaving ?? null })),
    answer: w.first ? { model: modelOf(w.first).name, picked_by: w.firstAuto ? "auto" : "person", why: w.firstAuto ? AUTO_WHY : null, took: ANSWERS[w.first].took } : null,
    waiting_on_cost: w.confirm ? { model: modelOf(w.confirm).name, estimate: ORION_COST } : null,
    compare: w.compare ? { with: modelOf(w.compare).name, kept: w.kept ? modelOf(w.kept).name : null } : null,
    leaving: w.convo ? { model: "Vega 1", on: "23 Dec", replaced_by: "Vega" } : null,
    settings: { default: w.fallback, ask_before_extra_cost: w.askExtra, show_model_on_answers: true },
    shared: { channel: "#security", allowed: ["Vega", "Lyra"], set_by: "IT", orion_requested: w.shared === "requested" },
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
        {place === "Chat" && <ModelChat w={w} a={a} />}
        {place === "Shared UI" && <ModelShared w={w} onRequest={() => { want.current = "[data-requested]"; set({ shared: "requested" }); setAnnounce("Asked IT to allow Orion in #security."); }} />}
        {place === "Settings panel" && <ModelSettings w={w} onFallback={(m) => set({ fallback: m, ...(w.asked ? {} : { pick: m }) })} onAskExtra={(v) => set({ askExtra: v })} />}
        {place === "State signal" && (
          <pre data-pattern="model-selection" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
