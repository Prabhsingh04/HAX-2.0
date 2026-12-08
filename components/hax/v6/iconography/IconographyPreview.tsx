"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { IconChat, IconDoc, IconPermissions } from "./Iconography";
import { KEY, START, STEPS, statuses, type IconId, type Step, type World } from "./model";

// Iconography's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to get the Northwind renewal
// ready and email Jordan the summary; each step has an icon for what it does (reads, changes,
// sends), words for what it touches, and a status of its own, with a key one click away. Shared UI:
// the renewal doc, where only "Ask Atlas" carries the sparkle and Atlas's edits carry the same
// pencil as in the chat. Settings panel: what Atlas can do without asking, in the same icons.
// Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Working", "Needs you", "Step failed", "Done"] as const;
type State = (typeof STATES)[number];
const STEP: Record<State, Step> = { Working: "working", "Needs you": "needs", "Step failed": "failed", Done: "done" };

export function IconographyPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [allow, setAllow] = useState<Record<string, boolean>>({ read: true, search: true, edit: true, send: false, delete: false });
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w]);

  const state = (Object.keys(STEP) as State[]).find((k) => STEP[k] === w.step)!;
  const finish = (sent: boolean) => {
    want.current = "[data-outcome]";
    setW((x) => ({ ...x, step: "done", sent }));
    setAnnounce(sent ? "Sent the summary to Jordan Lee." : "Not sent.");
  };
  const retry = () => {
    want.current = '[data-step="draft"]';
    setW((x) => ({ ...x, step: "working" }));
    setAnnounce("Searched the news again. Atlas is editing the renewal draft.");
  };

  const st = statuses(w);
  const signal = {
    type: "iconography",
    key: Object.fromEntries(KEY.map((k) => [k.id, { label: k.label, meaning: k.meaning, effect: k.effect }])),
    sparkle_only_on: ["Ask Atlas"],
    icons_have_words: true,
    steps: STEPS.map((s) => ({ id: s.id, icon: s.icon, label: s.title, effect: s.effect, status: st[s.id] })),
    without_asking: Object.fromEntries(Object.entries(allow).map(([k, v]) => [k, k === "delete" ? false : v])),
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW((x) => ({ ...x, step: STEP[s as State], sent: null })) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <IconChat w={w} onSend={() => finish(true)} onSkip={() => finish(false)} onRetry={retry} />}
        {place === "Shared UI" && <IconDoc w={w} onAsk={(open) => setW((x) => ({ ...x, ask: open }))} />}
        {place === "Settings panel" && <IconPermissions allow={allow} onAllow={(id: IconId, on) => { setAllow((a) => ({ ...a, [id]: on })); const what = ({ read: "Read files and mail", search: "Search the web", edit: "Edit drafts", send: "Send email", delete: "Delete files" } as Record<string, string>)[id]; setAnnounce(`${what}: ${on ? "Atlas won't ask first." : "Atlas will ask you first."}`); }} />}
        {place === "State signal" && (
          <pre data-pattern="iconography" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
