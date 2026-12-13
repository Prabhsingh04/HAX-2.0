"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { GalleryChat, GallerySettings, TeamGallery, type GallerySet } from "./ExampleGallery";
import { EXAMPLES, START, TEAM, byId, type World } from "./model";

// Example Gallery's live preview on v6 (shadcn/ui). Chat: an empty chat with Atlas opens on four
// examples, each saying what it uses, whether it only reads, and how long it takes; one needs
// Salesforce, which isn't connected. Opening one shows its ask, its steps and a result from sample
// data; "Start with my data" puts the ask in the composer to change and send. Shared UI: examples
// teammates shared from real runs, with names and amounts hidden. Settings panel: whether examples
// show, and what's shared when you share a run. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Browsing", "Example opened", "Needs a connection", "Started from an example"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  if (w.step === "started") return "Started from an example";
  const e = byId(w.open);
  if (e?.needs && !w.connected) return "Needs a connection";
  return e ? "Example opened" : "Browsing";
};
const PRESET: Record<State, World> = {
  Browsing: START,
  "Example opened": { ...START, step: "open", open: "prep" },
  "Needs a connection": { ...START, step: "open", open: "pipeline" },
  "Started from an example": { ...START, step: "started", open: "prep", draft: EXAMPLES[0].ask },
};

export function ExampleGalleryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [s, setS] = useState<GallerySet>({ show: true, share: false, hide: "private" });
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place, s]);

  const open = (id: string) => { want.current = "[data-detail-title]"; set({ step: "open", open: id }); };
  const back = () => { want.current = w.open ? `[data-example="${w.open}"]` : null; set({ step: "browse", open: null }); };
  const connect = () => { want.current = '[data-action="start"]'; set({ connected: true }); setAnnounce(`${byId(w.open)?.needs} connected.`); };
  const start = () => { const e = byId(w.open); if (!e) return; want.current = "[data-composer]"; set({ step: "started", draft: e.ask }); setAnnounce("The example's ask is in the composer. Change anything, then send."); };
  const run = () => { if (!w.draft.trim()) return; want.current = "[data-run]"; set({ ran: true, step: "started" }); };
  const use = (ask: string) => { want.current = "[data-composer]"; setW({ ...START, step: "started", draft: ask }); setPlace("Chat"); setAnnounce("The ask is in the composer. Change anything, then send."); };

  const e = byId(w.open);
  const signal = {
    type: "example_gallery",
    shown: s.show && w.step !== "started" && !w.ran,
    filter: w.filter,
    examples: EXAMPLES.map((x) => ({ id: x.id, title: x.title, uses: x.uses, effect: x.effect, time: x.time, needs: x.needs ?? null, ready: !x.needs || w.connected })),
    opened: e ? { id: e.id, ask: e.ask, steps: e.steps, result: e.result, data: "sample" } : null,
    composer: w.step === "started" ? { text: w.draft, from_example: e?.id ?? "team", runs_on: "your data", sent: w.ran } : null,
    team_examples: TEAM.map((t) => ({ id: t.id, by: t.by, ran: t.when, hidden: t.hidden })),
    settings: { show_in_new_chats: s.show, share_runs: s.share, when_shared: s.hide === "private" ? "hide names, amounts and email text" : "as it is" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (v) => setW(PRESET[v as State]) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && (
          <GalleryChat
            w={w}
            show={s.show}
            onFilter={(f) => set({ filter: f })}
            onOpen={open}
            onBack={back}
            onConnect={connect}
            onStart={start}
            onDraft={(v) => set({ draft: v })}
            onRun={run}
            onSettings={() => { want.current = '[data-setting="show"]'; setPlace("Settings panel"); }}
          />
        )}
        {place === "Shared UI" && <TeamGallery onUse={use} />}
        {place === "Settings panel" && <GallerySettings s={s} onChange={(p) => { setS((x) => ({ ...x, ...p })); if (p.show !== undefined) setAnnounce(p.show ? "Examples on for new chats." : "Examples off for new chats."); if (p.share !== undefined) setAnnounce(p.share ? "You can share runs as team examples." : "Sharing runs is off."); }} />}
        {place === "State signal" && (
          <pre data-pattern="example-gallery" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
