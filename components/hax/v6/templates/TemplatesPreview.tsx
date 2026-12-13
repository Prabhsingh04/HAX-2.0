"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { TemplateChat, TemplateEditor, TemplateLibrary } from "./Templates";
import { FILLED, OWN, START, byId, fieldsIn, fill, missing, type World } from "./model";

// Templates' live preview on v6 (shadcn/ui). Chat: Maya picks "Customer follow-up", a template Jordan
// owns; the ask fills in as she types, the template says what it can use and that it only drafts, and
// Run names any required field still empty. The run records the template's version. Shared UI: the
// team's templates, who owns each, how often each has run, and what changed since Maya last used one.
// Settings panel: Maya edits her own "Weekly status" template; fields come from the braces, removed and new fields are
// named, what it can use is fixed, and saving makes a new version. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Picking a template", "Filling it in", "Missing a field", "Ran from a template"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  if (w.step === "ran") return "Ran from a template";
  if (w.step === "pick") return "Picking a template";
  const t = byId(w.tpl);
  return w.tried && t && missing(t, w.values).length ? "Missing a field" : "Filling it in";
};

export function TemplatesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = root.current?.querySelector(want.current) as HTMLElement | null;
    (el?.matches("[role=group],[role=radiogroup]") ? (el.querySelector("button") as HTMLElement | null) : el)?.focus();
    want.current = null;
  }, [w, place]);

  const keep = { text: w.text, base: w.base, saved: w.saved };
  const chip = (s: State) => {
    if (s === "Picking a template") setW({ ...START, ...keep });
    else if (s === "Filling it in") setW({ ...START, ...keep, step: "fill", tpl: "followup", values: { tone: "friendly" } });
    else if (s === "Missing a field") setW({ ...START, ...keep, step: "fill", tpl: "followup", values: { tone: "friendly", call: "today's 3pm call" }, tried: true });
    else setW({ ...START, ...keep, step: "ran", tpl: "followup", values: FILLED });
  };
  const pick = (id: string) => { want.current = "[data-fill-title]"; set({ step: "fill", tpl: id, values: {}, tried: false }); };
  const back = () => { want.current = w.tpl ? `[data-template="${w.tpl}"]` : null; set({ step: "pick", tried: false }); };
  const run = () => {
    const t = byId(w.tpl);
    if (!t) return;
    const miss = missing(t, w.values);
    if (miss.length) {
      want.current = `[data-field="${miss[0].id}"]`;
      set({ tried: true });
      const names = miss.map((f) => f.label.toLowerCase());
      setAnnounce(`Add ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]} to run this template.`);
      return;
    }
    want.current = "[data-ran]";
    set({ step: "ran" });
  };
  const use = (id: string) => { want.current = "[data-fill-title]"; setW((x) => ({ ...x, step: "fill", tpl: id, values: {}, tried: false })); setPlace("Chat"); };
  const save = () => {
    want.current = "[data-saved]";
    const v = (w.saved ?? OWN.version) + 1;
    set({ saved: v, base: w.text });
    setAnnounce(`Saved as version ${v}.`);
  };

  const t = byId(w.tpl);
  const signal = {
    type: "templates",
    template: t ? { id: t.id, name: t.name, owner: t.owner, version: t.version, uses: t.uses, effect: t.effect } : null,
    fields: t ? t.fields.map((f) => ({ id: f.id, required: f.required, value: w.values[f.id] ?? null })) : null,
    missing: t && w.tried ? missing(t, w.values).map((f) => f.id) : [],
    ask: t ? fill(t, w.values) : null,
    run: w.step === "ran" && t ? { template: t.id, version: t.version, sent: false } : null,
    editing: { template: OWN.id, owner: OWN.owner, fields: fieldsIn(w.text), unsaved: w.text !== w.base, saved_version: w.saved },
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
        {place === "Chat" && <TemplateChat w={w} onPick={pick} onValue={(id, v) => setW((x) => ({ ...x, values: { ...x.values, [id]: v } }))} onRun={run} onBack={back} />}
        {place === "Shared UI" && <TemplateLibrary onUse={use} ownVersion={w.saved} />}
        {place === "Settings panel" && <TemplateEditor w={w} onText={(v) => set({ text: v })} onSave={save} />}
        {place === "State signal" && (
          <pre data-pattern="templates" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
