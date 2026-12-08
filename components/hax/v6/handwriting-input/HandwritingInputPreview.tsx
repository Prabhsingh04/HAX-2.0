"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { HandwritingChat, HandwritingSettings, HandwritingShared, type Acts } from "./HandwritingInput";
import { INK, NOTE, OPTIONS, START, UNSURE, converted, type World } from "./model";

// Handwriting Input's live preview on v6 (shadcn/ui). Chat: Maya writes with her pen in the message box;
// when she pauses, Atlas turns it into text, keeps her ink beside it to compare, and asks whether “1/12”
// is 1 December or 12 January. A drawing stays a drawing and is sent as a picture, with Atlas saying what
// it sees. Shared UI: Jordan's handwritten note on the team board, with Atlas's reading beside it that
// anyone can correct. Settings panel: when to convert, the language, keeping the ink, and drawings.
// Simulated; no pen is used.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Writing", "Check a word", "Converted", "Drawing"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "writing" ? "Writing" : w.step === "sketch" || w.sentKind === "sketch" ? "Drawing" : w.pick ? "Converted" : "Check a word");

export function HandwritingInputPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const [writing, setWriting] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = root.current?.querySelector(want.current) as HTMLElement | null;
    el?.focus();
    if (el instanceof HTMLTextAreaElement) el.setSelectionRange(el.value.length, el.value.length);
    want.current = null;
  }, [w, place]);

  // the simulated pen: a word at a time; when it pauses, Atlas converts (if that's on)
  useEffect(() => {
    if (place !== "Chat" || !writing || w.step !== "writing") return;
    if (w.inked < INK.length) {
      const t = window.setTimeout(() => setW((x) => ({ ...x, inked: x.inked + 1 })), 320);
      return () => window.clearTimeout(t);
    }
    if (!w.autoConvert) { setWriting(false); return; }
    {
      const t = window.setTimeout(() => {
        setWriting(false);
        want.current = "[data-composer]";
        setW((x) => (x.step === "writing" ? { ...x, step: "converted", text: converted(null), pick: null } : x));
        setAnnounce(`Turned into text: ${converted(null)} One date is marked to check.`);
      }, 700);
      return () => window.clearTimeout(t);
    }
  }, [writing, w.inked, w.step, w.autoConvert, place]);

  const keep = () => ({ autoConvert: w.autoConvert, keepInk: w.keepInk, lang: w.lang, noteText: w.noteText, noteFixed: w.noteFixed });
  const chip = (s: State) => {
    setWriting(false);
    if (s === "Writing") { setW({ ...START, ...keep(), inked: 5 }); setWriting(true); }
    else if (s === "Check a word") setW({ ...START, ...keep(), step: "converted", inked: INK.length, text: converted(null) });
    else if (s === "Converted") setW({ ...START, ...keep(), step: "converted", inked: INK.length, pick: OPTIONS[0], text: converted(OPTIONS[0]), showInk: true });
    else setW({ ...START, ...keep(), step: "sketch" });
  };

  const a: Acts = {
    onWrite: () => { setWriting(true); setAnnounce("Writing. Atlas turns it into text when you pause."); },
    onDraw: () => { want.current = "[data-action=send-sketch]"; set({ step: "sketch" }); setAnnounce("This looks like a drawing, so it stays one."); },
    onConvert: () => { want.current = "[data-composer]"; set({ step: "converted", text: converted(null), pick: null }); setAnnounce(`Turned into text: ${converted(null)} One date is marked to check.`); },
    onClear: () => { setWriting(false); want.current = "[data-action=write]"; set({ step: "writing", inked: 0 }); setAnnounce("Cleared."); },
    onType: () => { setWriting(false); want.current = "[data-composer]"; set({ step: "converted", text: "", pick: OPTIONS[0], inked: 0 }); },
    onText: (t) => set({ text: t }),
    onPick: (p) => { want.current = "[data-composer]"; set({ pick: p, text: w.text.replace(INK[UNSURE], p) }); setAnnounce(`Changed to ${p}.`); },
    onInk: () => set({ showInk: !w.showInk }),
    onSend: () => { want.current = "[data-sent]"; set({ step: "sent", sentKind: "text" }); setAnnounce("Sent."); },
    onSendSketch: () => { want.current = "[data-sent]"; set({ step: "sent", sentKind: "sketch" }); setAnnounce("Sent as a drawing. Atlas says what it sees."); },
    onUndoConvert: () => { want.current = "[data-action=convert]"; set({ step: "writing", inked: INK.length, text: "", pick: null }); setAnnounce("Back to your handwriting."); },
  };

  const signal = {
    type: "handwriting_input",
    state: w.step,
    ink: w.step === "sketch" || w.sentKind === "sketch" ? { kind: "drawing", sent_as: "picture", converted_to_text: false } : { kind: "writing", words: w.inked },
    text: w.text || null,
    unsure: w.step === "converted" && !w.pick && w.inked ? [{ wrote: INK[UNSURE], options: OPTIONS }] : [],
    chose: w.pick,
    ink_kept_to_compare: w.keepInk,
    convert_on_pause: w.autoConvert,
    language: w.lang,
    shared: { board: "#launch", note_by: NOTE.by, agent_reading: w.noteText, corrected_by: w.noteFixed ? "Maya Chen" : null, ink_kept: true },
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
        {place === "Chat" && <HandwritingChat w={w} a={a} />}
        {place === "Shared UI" && (
          <HandwritingShared
            w={w}
            onEdit={() => { want.current = "[data-note-input]"; set({ noteEditing: true }); }}
            onText={(t) => set({ noteText: t })}
            onSave={() => { want.current = "[data-note]"; set({ noteEditing: false, noteFixed: true }); setAnnounce("Saved. Everyone on the board sees the corrected text."); }}
          />
        )}
        {place === "Settings panel" && (
          <HandwritingSettings w={w} onAuto={(v) => set({ autoConvert: v })} onLang={(v) => { set({ lang: v }); setAnnounce(`Handwriting language: ${v}.`); }} onKeep={(v) => set({ keepInk: v })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="handwriting-input" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
