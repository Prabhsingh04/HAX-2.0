"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SuggestChat, SuggestSettings, SuggestShared, type Acts } from "./Suggestions";
import { GHOST, ISSUE, SUGGESTIONS, START, left, type World } from "./model";

// Suggestions' live preview on v6 (shadcn/ui). Chat: under Atlas's answer, up to three next steps; a prompt
// fills the box to edit, and the action shows what it will do and who it reaches before it runs, with Undo
// after. The grey suggestion in the box takes Tab or Use it, never Enter. Shared UI: in #launch, the next
// step is shown only to Maya, and posting asks first. Settings panel: where suggestions show, the offer at
// the end of answers, and that suggestions never send or act on their own. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Next steps shown", "Filled the box", "Before acting", "Done, with Undo"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "confirm" ? "Before acting" : w.step === "done" ? "Done, with Undo" : w.step === "filled" ? "Filled the box" : "Next steps shown");

export function SuggestionsPreview({ name }: { name: string }) {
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

  const keep = () => ({ next: w.next, ghost: w.ghost, offers: w.offers, shared: w.shared });
  const chip = (s: State) => {
    if (s === "Next steps shown") setW({ ...START, ...keep() });
    else if (s === "Filled the box") setW({ ...START, ...keep(), step: "filled", used: ["compare"], text: SUGGESTIONS[0].fill! });
    else if (s === "Before acting") setW({ ...START, ...keep(), step: "confirm" });
    else setW({ ...START, ...keep(), step: "done", used: ["issue"] });
  };

  const a: Acts = {
    onPick: (s) => {
      if (s.kind === "prompt") {
        want.current = "[data-composer]";
        set({ step: "filled", used: [...w.used, s.id], text: s.fill! });
        setAnnounce("Added to the box. Edit it if you like, then press Send.");
      } else {
        want.current = "[data-confirm]";
        set({ step: "confirm" });
        setAnnounce("Create this issue? Nothing happens until you choose.");
      }
    },
    onCreate: () => { want.current = "[data-done]"; set({ step: "done", used: [...w.used, "issue"] }); setAnnounce(`Created ${ISSUE.key}, assigned to ${ISSUE.who}. Undo is next to it.`); },
    onCancel: () => { want.current = "[data-suggestion=issue]"; set({ step: w.text ? "filled" : "shown" }); setAnnounce("Cancelled. Nothing was created."); },
    onUndo: () => { want.current = "[data-suggestion=issue]"; set({ step: w.text ? "filled" : "shown", used: w.used.filter((x) => x !== "issue") }); setAnnounce(`Undone. ${ISSUE.key} was removed.`); },
    onHide: () => { want.current = "[data-action=show]"; set({ hidden: true }); setAnnounce("Next steps hidden for this chat."); },
    onShow: () => { want.current = left(w).length ? "[data-suggestion]" : "[data-composer]"; set({ hidden: false }); setAnnounce("Next steps shown."); },
    onText: (t) => set({ text: t }),
    onUseGhost: () => { want.current = "[data-composer]"; set({ text: GHOST }); setAnnounce("Suggestion added to the box. Edit it if you like, then press Send."); },
    onSend: () => { want.current = "[data-sent]"; set({ sent: w.text.trim(), text: "", step: w.step === "filled" ? "shown" : w.step }); setAnnounce("Sent."); },
  };

  const signal = {
    type: "suggestions",
    tied_to: "answer: Starter launch feedback",
    shown: w.next && !w.hidden ? left(w).map((s) => ({ id: s.id, kind: s.kind, effect: s.kind === "prompt" ? "fills_the_box" : "asks_first" })) : [],
    hidden_for_this_chat: w.hidden,
    step: w.step,
    pending_action: w.step === "confirm" ? { create_issue: ISSUE.title, assign_to: ISSUE.who, notifies: [ISSUE.who] } : null,
    done: w.step === "done" ? { issue: ISSUE.key, undo_available: true } : null,
    box: w.text,
    box_suggestion: w.ghost ? { text: GHOST, accept: ["Tab", "Use it"], enter_accepts: false } : null,
    settings: { next_steps: w.next, box_suggestion: w.ghost, end_with_offer: w.offers },
    sends_or_acts_on_its_own: false,
    shared: { channel: "#launch", visible_to: ["Maya Chen"], post: w.shared },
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
        {place === "Chat" && <SuggestChat w={w} a={a} />}
        {place === "Shared UI" && (
          <SuggestShared
            w={w}
            onAsk={() => { want.current = "[data-shared-confirm]"; set({ shared: "confirm" }); setAnnounce("Post this in #launch as you? Everyone there will see it."); }}
            onPost={() => { want.current = "[data-posted]"; set({ shared: "posted" }); setAnnounce("Posted in #launch."); }}
            onCancel={() => { want.current = "[data-action=ask-jordan]"; set({ shared: "shown" }); setAnnounce("Cancelled. Nothing was posted."); }}
          />
        )}
        {place === "Settings panel" && <SuggestSettings w={w} onNext={(v) => set({ next: v })} onGhost={(v) => set({ ghost: v })} onOffers={(v) => set({ offers: v })} />}
        {place === "State signal" && (
          <pre data-pattern="suggestions" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
