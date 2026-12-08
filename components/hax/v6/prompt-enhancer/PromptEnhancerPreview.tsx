"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { EnhanceChat, EnhanceSettings, EnhanceShared, type Acts } from "./PromptEnhancer";
import { ADDS, MINE, START, improved, type World } from "./model";

// Prompt Enhancer's live preview on v6 (shadcn/ui). Chat: Maya types “email about the export bug”; Improve
// shows hers and a clearer one side by side, with each addition, where it came from, and whether it's a
// guess, each one optional. Use this puts it in the box to edit, with Undo; Keep mine leaves hers. Shared
// UI: in #launch, the improved version is only for Maya until she posts. Settings panel: when to offer,
// whether to use workspace details, and that a request never changes unseen. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Offer to improve", "Side by side", "Improved, with Undo", "Kept mine"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "compare" ? "Side by side" : w.step === "used" ? "Improved, with Undo" : w.step === "kept" ? "Kept mine" : "Offer to improve");

export function PromptEnhancerPreview({ name }: { name: string }) {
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
  }, [w, place]);

  const keep = () => ({ offer: w.offer, context: w.context, shared: w.shared, sharedPick: w.sharedPick });
  const chip = (s: State) => {
    const base = { ...START, ...keep() };
    if (s === "Offer to improve") setW(base);
    else if (s === "Side by side") setW({ ...base, step: "compare" });
    else if (s === "Improved, with Undo") setW({ ...base, step: "used", text: improved(base.on, base.context) });
    else setW({ ...base, step: "kept" });
  };

  const a: Acts = {
    onImprove: () => { want.current = "[data-compare]"; set({ step: "compare", before: w.text }); setAnnounce("A clearer version is shown beside yours. Nothing changes until you choose."); },
    onToggle: (id, on) => set({ on: on ? [...w.on, id] : w.on.filter((x) => x !== id) }),
    onUse: () => { want.current = "[data-composer]"; set({ step: "used", text: improved(w.on, w.context) }); setAnnounce("Improved version in the box. Edit it, or Undo to get yours back."); },
    onKeep: () => { want.current = "[data-composer]"; set({ step: "kept" }); setAnnounce("Kept yours, as you wrote it."); },
    onUndo: () => { want.current = "[data-composer]"; set({ step: "kept", text: w.before }); setAnnounce("Undone. Your request is back."); },
    onText: (t) => set({ text: t, ...(w.step === "used" || w.step === "kept" ? {} : { before: t }) }),
    onSend: () => { want.current = "[data-sent]"; set({ sent: w.text.trim() }); setAnnounce("Sent."); },
  };

  const usedAdds = (w.context ? ADDS : ADDS.filter((x) => x.guess)).filter((x) => w.on.includes(x.id));
  const signal = {
    type: "prompt_enhancer",
    yours: w.before || MINE,
    offered: w.offer,
    step: w.step,
    improved: w.step === "typed" ? null : improved(w.on, w.context),
    additions: usedAdds.map((x) => ({ text: x.label, source: x.from, guess: !!x.guess })),
    in_the_box: w.text,
    undo_available: w.step === "used",
    rewrites_silently: false,
    sends_on_its_own: false,
    settings: { offer_for_short_requests: w.offer, use_workspace_details: w.context },
    shared: { channel: "#launch", preview_visible_to: ["Maya Chen"], posted: w.shared === "posted" ? w.sharedPick : null },
    sent: w.sent,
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
        {place === "Chat" && <EnhanceChat w={w} a={a} />}
        {place === "Shared UI" && (
          <EnhanceShared
            w={w}
            onImprove={() => { want.current = "[data-shared-compare]"; set({ shared: "compare" }); setAnnounce("Only you see the improved version, Maya."); }}
            onPost={(pick) => { want.current = "[data-posted]"; set({ shared: "posted", sharedPick: pick }); setAnnounce(pick === "improved" ? "Posted the improved version in #launch." : "Posted yours in #launch."); }}
          />
        )}
        {place === "Settings panel" && <EnhanceSettings w={w} onOffer={(v) => set({ offer: v })} onContext={(v) => set({ context: v })} />}
        {place === "State signal" && (
          <pre data-pattern="prompt-enhancer" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
