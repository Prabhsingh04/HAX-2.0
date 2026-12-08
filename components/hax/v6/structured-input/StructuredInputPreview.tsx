"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { StructuredChat, StructuredSettings, StructuredShared, type Acts } from "./StructuredInput";
import { DATES, EMPTY, FULL, START, complete, missing, type World } from "./model";

// Structured Input's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to set up the launch email;
// Atlas asks the three details it's missing as labeled choices with Other, with the send date filled in
// from the launch plan. Continue with something missing points to it; then Atlas shows the answers back
// and waits for Start drafting. She can answer in words instead. Shared UI: in #launch, each detail goes
// to the person who owns it, and Atlas waits rather than guessing. Settings panel: choices or words, all
// together or one at a time, and filling in what Atlas knows. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Missing an answer", "Review answers", "Drafting"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "drafting" ? "Drafting" : w.step === "review" ? "Review answers" : w.tried && !complete(w.a) ? "Missing an answer" : "Asking");

export function StructuredInputPreview({ name }: { name: string }) {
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

  const base = (x: World) => ({ choices: x.choices, most: x.most, prefill: x.prefill, reminded: x.reminded, a: x.prefill ? EMPTY : { ...EMPTY, date: null } });
  const chip = (s: State) => {
    if (s === "Asking") setW({ ...START, ...base(w) });
    else if (s === "Missing an answer") setW({ ...START, ...base(w), choices: true, tried: true, qi: 0 });
    else if (s === "Review answers") setW({ ...START, ...base(w), choices: true, step: "review", a: FULL });
    else setW({ ...START, ...base(w), step: "drafting", a: FULL });
  };

  const firstMissing = (x: World) => (["audience", "date", "include"] as const).findIndex((q) => missing(x.a)[q]);
  const a: Acts = {
    onAnswer: (p) => setW((x) => ({ ...x, a: { ...x.a, ...p } })),
    onContinue: () => {
      if (w.most === "one" && w.qi < 2) {
        const q = (["audience", "date", "include"] as const)[w.qi];
        if (missing(w.a)[q]) { want.current = "[data-q] [role=radio], [data-q] [role=checkbox]"; set({ tried: true }); setAnnounce("This one needs an answer."); return; }
        want.current = "[data-q] [role=radio], [data-q] [role=checkbox]"; set({ qi: w.qi + 1, tried: false }); setAnnounce(`Question ${w.qi + 2} of 3.`); return;
      }
      if (!complete(w.a)) {
        const n = Object.values(missing(w.a)).filter(Boolean).length;
        const i = firstMissing(w);
        want.current = `[data-q]:nth-of-type(${w.most === "one" ? 1 : i + 1}) [role=radio], [data-q]:nth-of-type(${w.most === "one" ? 1 : i + 1}) [role=checkbox]`;
        set({ tried: true, qi: w.most === "one" ? i : w.qi });
        setAnnounce(n > 1 ? `${n} answers missing. They're marked beside their questions.` : "1 answer missing. It's marked beside its question.");
        return;
      }
      want.current = "[data-review]"; set({ step: "review", tried: false }); setAnnounce("Here's what Atlas will do. Start drafting, or change answers.");
    },
    onBack: () => set({ qi: Math.max(0, w.qi - 1), tried: false }),
    onEdit: () => { want.current = "[data-action=continue]"; set({ step: "asking", qi: 0 }); },
    onStart: () => { want.current = "[data-drafting]"; set({ step: "drafting" }); setAnnounce("Drafting. Nothing is sent to customers."); },
    onWordsMode: () => { want.current = "[data-composer]"; set({ step: "words" }); },
    onWords: (t) => set({ words: t }),
    onSendWords: () => { want.current = "[data-drafting]"; set({ step: "drafting" }); setAnnounce("Sent. Atlas is drafting."); },
  };

  const signal = {
    type: "structured_input",
    state: w.step,
    asked_as: w.choices ? "choices_with_other" : "words",
    pacing: w.most === "one" ? "one_at_a_time" : "all_together",
    questions: [
      { q: "Who gets it?", kind: "single", answer: w.a.audience === "Other" ? w.a.audienceOther || null : w.a.audience },
      { q: "When does it go out?", kind: "single", answer: w.a.date === "Other" ? w.a.dateOther || null : w.a.date, filled_from: w.prefill && w.a.date === DATES[0] ? "launch plan" : null },
      { q: "What should it include?", kind: "multiple", answer: w.a.include },
    ],
    missing: w.tried ? Object.entries(missing(w.a)).filter(([, v]) => v).map(([k]) => k) : [],
    answers_shown_before_start: true,
    words: w.words || null,
    shared: { channel: "#launch", owners: { send_date: "Maya Chen", audience: "Jordan Lee", discount_code: "Priya Shah" }, answered: 1, guesses_missing: false, reminded: w.reminded },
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
        {place === "Chat" && <StructuredChat w={w} a={a} />}
        {place === "Shared UI" && <StructuredShared w={w} onRemind={() => { want.current = "[data-remind]"; set({ reminded: true }); setAnnounce("Reminder sent to Jordan and Priya."); }} />}
        {place === "Settings panel" && (
          <StructuredSettings
            w={w}
            onChoices={(v) => set({ choices: v, step: w.step === "words" && v ? "asking" : w.step })}
            onMost={(v) => set({ most: v, qi: 0, tried: false })}
            onPrefill={(v) => setW((x) => ({ ...x, prefill: v, a: { ...x.a, date: v ? x.a.date ?? DATES[0] : x.a.date === DATES[0] ? null : x.a.date } }))}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="structured-input" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
