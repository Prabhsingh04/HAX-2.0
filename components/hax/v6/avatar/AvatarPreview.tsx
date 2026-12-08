"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { AppearanceSettings, AvatarChat, DocComments, type Comment, type Msg } from "./Avatar";
import { AGENTS, PERSON, REQUEST, START, atlasStatus, type Step, type World } from "./model";

// Avatar's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for competitor prices and a note
// to the pricing team. With one agent, its mark sits in the header and turns while it works; when
// Scout, a research agent, joins, each message gets its sender's mark and name; when Atlas needs an
// answer, its mark carries a dot and the words "Needs you". Shared UI: comments in the pricing doc,
// agents and Maya side by side. Every mark opens a card. Settings panel: Atlas's shape and letter,
// previewed at 40, 24 and 16 px, warned if it matches Scout's. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Working", "Another agent joins", "Needs you", "Done"] as const;
type State = (typeof STATES)[number];
const STEP: Record<State, Step> = { Working: "working", "Another agent joins": "joined", "Needs you": "needs", Done: "done" };

const SCOUT_SAYS = "Found Starter prices for 4 competitors: $9 to $15 per seat a month. Sources are in the pricing doc.";
const msgsOf = (w: World): Msg[] => {
  const m: Msg[] = [{ from: "person", text: REQUEST }, { from: "atlas", text: "Looking into it. I'll ask Scout for current prices." }];
  if (w.step === "working") return m;
  m.push({ from: "scout", text: SCOUT_SAYS }, { from: "atlas", text: "Thanks, Scout. Drafting the note now." });
  if (w.step === "joined") return m;
  m.push({ from: "atlas", text: "The note is ready. Send it to the pricing team?", actions: w.step === "needs" });
  if (w.step === "needs") return m;
  m.push({ from: "atlas", text: w.kept ? "Kept as a draft in the pricing doc." : "Sent to the pricing team." });
  return m;
};
const commentsOf = (w: World): Comment[] => {
  const scout: Comment = { from: "scout", text: "Added sources for the four prices (links in the table)." };
  if (w.step === "working") return [{ from: "atlas", text: "Writing the pricing note…", status: "working" }];
  if (w.step === "joined") return [scout, { from: "atlas", text: "Writing the pricing note…", status: "working" }];
  if (w.step === "needs") return [scout, { from: "atlas", text: `Draft ready. Waiting for ${PERSON.name} to approve before it goes to pricing.`, status: "needs" }];
  return [scout, { from: "atlas", text: w.kept ? "Kept as a draft." : "Sent to the pricing team." }, { from: "person", text: "Thanks, both." }];
};

export function AvatarPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w]);

  const state = (Object.keys(STEP) as State[]).find((k) => STEP[k] === w.step)!;
  const statuses = { atlas: atlasStatus(w.step), scout: "idle" as const };
  const many = w.step !== "working";
  const finish = (kept: boolean) => {
    want.current = '[data-card-trigger="atlas"]';
    set({ step: "done", kept });
    setAnnounce(kept ? "Kept as a draft." : "Sent to the pricing team.");
  };

  const mark = (id: "atlas" | "scout") => ({ shape: id === "atlas" ? w.shape : AGENTS.scout.shape, letter: id === "atlas" ? w.letter : AGENTS.scout.letter });
  const signal = {
    type: "avatar",
    agents: (["atlas", "scout"] as const).filter((id) => id === "atlas" || many).map((id) => ({ name: AGENTS[id].name, is_ai: true, mark: mark(id), status: id === "atlas" ? statuses.atlas : "idle", run_by: AGENTS[id].runBy, acts_for: AGENTS[id].actsFor })),
    people: [{ name: PERSON.name, mark: { initials: PERSON.initials } }],
    per_message_avatars: many,
    distinct: w.shape !== AGENTS.scout.shape,
    photos_allowed: false,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW((x) => ({ ...x, step: STEP[s as State], kept: false, card: null })) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <AvatarChat msgs={msgsOf(w)} statuses={statuses} many={many} card={w.card} onCard={(c) => set({ card: c })} onSend={() => finish(false)} onLater={() => finish(true)} shape={w.shape} letter={w.letter} />}
        {place === "Shared UI" && <DocComments comments={commentsOf(w)} card={w.card} onCard={(c) => set({ card: c })} shape={w.shape} letter={w.letter} />}
        {place === "Settings panel" && (
          <AppearanceSettings
            shape={w.shape}
            letter={w.letter}
            onShape={(s) => { set({ shape: s }); setAnnounce(s === AGENTS.scout.shape ? `${AGENTS.scout.name} already uses this shape.` : `Shape: ${s}.`); }}
            onLetter={(l) => set({ letter: l })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="avatar" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
