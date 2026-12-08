"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { NameChat, NameDoc, NameSettings } from "./Name";
import { AGENT, START, byLine, check, doing, intro, type Step, type World } from "./model";

// Name's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to find a time for a planning call;
// the name is in the header and the status line, and "Who am I talking to?" gets a plain answer
// with a way to rename it. Shared UI: the planning doc, where the name is on the invite, on
// comments and in @mentions, apart from people. Settings panel: a new name, checked as it's typed
// against teammates, other agents and other companies' assistants, previewed in every place, and
// renamed everywhere at once, with a note and a way back. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Name everywhere", "Asked its name", "Choosing a new name", "Renamed"] as const;
type State = (typeof STATES)[number];
const PRESET: Record<State, World> = {
  "Name everywhere": START,
  "Asked its name": { ...START, step: "asked" },
  "Choosing a new name": { ...START, step: "choosing", draft: "Ava" },
  Renamed: { step: "renamed", name: "Iris", was: "Atlas", draft: "Iris" },
};
const STATE_OF: Record<Step, State> = { everywhere: "Name everywhere", asked: "Asked its name", choosing: "Choosing a new name", renamed: "Renamed" };

export function NamePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);

  const ask = () => { want.current = '[data-reply="who"]'; setW((x) => ({ ...x, step: "asked", was: null, draft: x.name })); };
  const toRename = () => { want.current = '[data-setting="name"]'; setW((x) => ({ ...x, step: "choosing", draft: x.name })); setPlace("Settings panel"); };
  const draft = (v: string) => setW((x) => ({ ...x, draft: v, step: x.step === "renamed" && v === x.name ? "renamed" : "choosing" }));
  const save = () => {
    const c = check(w.draft, w.name);
    if (!c.ok || !c.changed) return;
    want.current = "[data-renamed]";
    setW((x) => ({ step: "renamed", name: c.value, was: x.name, draft: c.value }));
    setAnnounce(`Renamed to ${c.value} everywhere.`);
  };
  const cancel = () => { want.current = '[data-setting="name"]'; setW((x) => ({ ...x, step: x.was ? "renamed" : "everywhere", draft: x.name })); };
  const undo = () => {
    if (!w.was) return;
    want.current = '[data-setting="name"]';
    setAnnounce(`Changed back to ${w.was}.`);
    setW((x) => ({ step: "everywhere", name: x.was!, was: null, draft: x.was! }));
  };

  const c = check(w.draft, w.name);
  const signal = {
    type: "name",
    name: w.name,
    is_ai: true,
    role: `${AGENT.company}'s ${AGENT.role}`,
    run_by: AGENT.runBy,
    acts_for: AGENT.actsFor,
    runs_on: AGENT.model,
    renamed_from: w.step === "renamed" ? w.was : null,
    shown_in: { chat_header: w.name, status: doing(w.name), invite: byLine(w.name), comment_author: w.name, mention: `@${w.name}` },
    asked_who: w.step === "asked" ? intro(w.name) : null,
    draft: w.step === "choosing" ? { value: c.value, ok: c.ok, problem: c.problem, rules: Object.fromEntries(c.rules.map((r) => [r.id, r.ok])) } : null,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: STATE_OF[w.step], onChange: (s) => setW(PRESET[s as State]) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <NameChat w={w} onAsk={ask} onRename={toRename} />}
        {place === "Shared UI" && <NameDoc w={w} />}
        {place === "Settings panel" && <NameSettings w={w} onDraft={draft} onSave={save} onCancel={cancel} onUndo={undo} />}
        {place === "State signal" && (
          <pre data-pattern="name" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
