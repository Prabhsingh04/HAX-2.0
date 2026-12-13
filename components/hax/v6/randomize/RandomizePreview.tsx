"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { RandomChat, RandomSettings, RandomShared, type Acts } from "./Randomize";
import { FIRST, START, line, prompt, roll, type Pick, type World } from "./model";

// Randomize's live preview on v6 (shadcn/ui). Chat: Atlas offers Maya a random place to start her
// Starter launch post, built from an angle, a format and an audience she can see. She can keep any part
// and reroll the rest, step back to earlier picks, and use one, which only fills the box; nothing runs
// until she presses Send. Shared UI: in #marketing, everyone sees the same pick, who rolled it, and the
// earlier ones. Settings panel: where picks come from, no repeats, and that a pick never acts.
// Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Rolled", "Kept a part", "Went back", "Used one"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.text || w.sent ? "Used one" : w.pos < w.history.length - 1 ? "Went back" : w.keep.some(Boolean) ? "Kept a part" : "Rolled");

export function RandomizePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip);
  // a filled box puts the caret at the end
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = root.current?.querySelector(want.current) as HTMLElement | null;
    el?.focus();
    if (el instanceof HTMLInputElement) el.setSelectionRange(el.value.length, el.value.length);
    want.current = null;
  }, [w, place]);

  const chip = (s: State) => {
    const keep = { wide: w.wide, noRepeat: w.noRepeat };
    const second = roll(FIRST, [false, false, false], 1, [FIRST], false);
    const third = roll(second, [false, false, false], 2, [FIRST, second], false);
    if (s === "Rolled") setW({ ...START, ...keep });
    else if (s === "Kept a part") { const k = [false, false, true]; setW({ ...START, ...keep, history: [FIRST, roll(FIRST, k, 1, [FIRST], false)], pos: 1, keep: k }); }
    else if (s === "Went back") setW({ ...START, ...keep, history: [FIRST, second, third], pos: 1 });
    else setW({ ...START, ...keep, text: prompt(FIRST), used: [FIRST] });
  };
  const cur = w.history[w.pos];
  const a: Acts = {
    onRoll: () => {
      const avoid: Pick[] = w.noRepeat ? [...w.used, ...w.history] : [];
      const next = roll(cur, w.keep, w.history.length, avoid, w.wide);
      const history = [...w.history.slice(0, w.pos + 1), next];
      set({ history, pos: history.length - 1, rolledBy: "Maya Chen" });
      setAnnounce(`New pick: ${line(next)}.`);
    },
    onKeep: (i) => { const k = w.keep.map((v, j) => (j === i ? !v : v)); set({ keep: k }); },
    onBack: () => { want.current = "[data-pick]"; set({ pos: w.pos - 1 }); setAnnounce(`Pick ${w.pos} of ${w.history.length}: ${line(w.history[w.pos - 1])}.`); },
    onForward: () => { want.current = "[data-pick]"; set({ pos: w.pos + 1 }); setAnnounce(`Pick ${w.pos + 2} of ${w.history.length}: ${line(w.history[w.pos + 1])}.`); },
    onUse: () => { want.current = "[data-composer]"; set({ text: prompt(cur), used: [...w.used, cur] }); setAnnounce("Filled in. Change it or press Send."); },
    onText: (t) => set({ text: t }),
    onSend: () => { want.current = "[data-sent]"; set({ sent: w.text.trim(), text: "" }); setAnnounce("Sent. Atlas is drafting it."); },
  };

  const signal = {
    type: "randomize",
    scope: w.wide ? "any topic" : "Starter launch post ideas",
    pick: { angle: line(cur).split(" · ")[0], format: line(cur).split(" · ")[1], audience: line(cur).split(" · for ")[1], number: w.pos + 1, of: w.history.length },
    kept: w.keep.map((k, i) => (k ? ["angle", "format", "audience"][i] : null)).filter(Boolean),
    box: w.text || null,
    runs_on_pick: false,
    no_repeats: w.noRepeat,
    used: w.used.map(line),
    shared: { channel: "#marketing", same_pick_for_everyone: true, rolled_by: w.rolledBy },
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
        {place === "Chat" && <RandomChat w={w} a={a} />}
        {place === "Shared UI" && <RandomShared w={w} a={a} />}
        {place === "Settings panel" && (
          <RandomSettings
            w={w}
            onWide={(v) => { set({ wide: v }); setAnnounce(v ? "Picks can come from any topic." : "Picks come from Starter launch ideas."); }}
            onRepeat={(v) => set({ noRepeat: v })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="randomize" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
