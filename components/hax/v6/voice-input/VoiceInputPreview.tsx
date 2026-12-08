"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { VoiceChat, VoiceSettings, VoiceShared, type Acts } from "./VoiceInput";
import { SPOKEN, START, TALK, UNSURE, heardText, type World } from "./model";

// Voice Input's live preview on v6 (shadcn/ui). Chat: Maya presses the mic and the words appear in the
// box as Atlas hears them; Stop keeps them, Cancel throws them away, a word Atlas is unsure of is marked
// to check, and nothing sends until she presses Send. Talk is a separate voice conversation that speaks
// back and ends into the chat as text. A blocked microphone says why and offers to type. Shared UI: in
// a huddle, everyone sees Atlas is listening and anyone can stop it. Settings panel: language, whether
// recordings are kept, and the speaking voice. Simulated; no microphone is used.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Ready", "Dictating", "Check the words", "Talking", "Mic blocked"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => ({ ready: "Ready", dictating: "Dictating", review: "Check the words", talking: "Talking", blocked: "Mic blocked" } as const)[w.mode];

export function VoiceInputPreview({ name }: { name: string }) {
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
    el?.focus();
    if (el instanceof HTMLTextAreaElement) el.setSelectionRange(el.value.length, el.value.length);
    want.current = null;
  }, [w, place]);

  // the simulated microphone: a word at a time while dictating, a line at a time while talking
  useEffect(() => {
    if (place !== "Chat") return;
    if (w.mode === "dictating" && w.heard < SPOKEN.length) {
      const t = window.setTimeout(() => setW((x) => (x.mode === "dictating" ? { ...x, heard: x.heard + 1, text: heardText(x.heard + 1, null, x.base) } : x)), 380);
      return () => window.clearTimeout(t);
    }
    if (w.mode === "talking" && !w.muted && w.talked < TALK.length) {
      const t = window.setTimeout(() => setW((x) => (x.mode === "talking" && !x.muted ? { ...x, talked: x.talked + 1 } : x)), 1600);
      return () => window.clearTimeout(t);
    }
  }, [w.mode, w.heard, w.talked, w.muted, place]);

  const keep = () => ({ lang: w.lang, keepAudio: w.keepAudio, voice: w.voice });
  const chip = (s: State) => {
    if (s === "Ready") setW({ ...START, ...keep() });
    else if (s === "Dictating") setW({ ...START, ...keep(), mode: "dictating", heard: 6, text: heardText(6) });
    else if (s === "Check the words") setW({ ...START, ...keep(), mode: "review", heard: SPOKEN.length, text: heardText(SPOKEN.length) });
    else if (s === "Talking") setW({ ...START, ...keep(), mode: "talking", talked: 2 });
    else setW({ ...START, ...keep(), mode: "blocked" });
  };

  const a: Acts = {
    onMic: () => { set({ mode: "dictating", heard: 0, base: w.text, pick: null, sent: null }); setAnnounce(`Listening in ${w.lang.replace(" (beta)", "")}. Speak now.`); },
    onStop: () => { want.current = "[data-composer]"; set({ mode: "review" }); setAnnounce(w.heard > UNSURE ? "Stopped. The words are in the box. One word is marked to check." : "Stopped. The words are in the box to check."); },
    onCancel: () => { want.current = "[data-action=mic]"; set({ mode: "ready", heard: 0, text: w.base }); setAnnounce("Cancelled. Nothing was kept."); },
    onText: (t) => set({ text: t }),
    onPick: (p) => { want.current = "[data-composer]"; set({ pick: p, text: w.text.replace(SPOKEN[UNSURE], p) }); setAnnounce(`Changed to ${p}.`); },
    onSend: () => { want.current = "[data-sent]"; set({ sent: w.text.trim(), text: "", mode: "ready", heard: 0 }); setAnnounce("Sent."); },
    onTalk: () => { want.current = "[data-talk-h]"; set({ mode: "talking", talked: 0, muted: false, sent: null }); setAnnounce(`Voice chat started. Atlas speaks back in the ${w.voice} voice.`); },
    onMute: () => { set({ muted: !w.muted }); setAnnounce(w.muted ? "Unmuted." : "Muted. Atlas can't hear you."); },
    onEnd: () => { want.current = "[data-transcript] summary"; set({ mode: "ready", transcript: true, talked: TALK.length }); setAnnounce("Voice chat ended. It's kept in the chat as text."); },
    onRetry: () => { set({ mode: "dictating", heard: 0, base: w.text }); setAnnounce("Microphone allowed. Listening."); },
    onType: () => { want.current = "[data-composer]"; set({ mode: "ready" }); },
  };

  const signal = {
    type: "voice_input",
    mode: w.mode === "talking" ? "voice_conversation" : "dictation",
    state: w.mode,
    microphone: w.mode === "blocked" ? "blocked_by_browser" : w.mode === "dictating" || (w.mode === "talking" && !w.muted) ? "on" : "off",
    box: w.text || null,
    sends_on_stop: false,
    unsure_words: w.heard > UNSURE && !w.pick ? [{ heard: SPOKEN[UNSURE], options: ["Dana", "Donna"] }] : [],
    language: w.lang,
    speaks_back: w.mode === "talking",
    voice: w.voice,
    keep_recordings: w.keepAudio,
    transcript_kept_in_chat: w.transcript,
    shared: { space: "#launch huddle", listening: w.huddle === "listening", shown_to_everyone: true, anyone_can_stop: true },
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
        {place === "Chat" && <VoiceChat w={w} a={a} />}
        {place === "Shared UI" && (
          <VoiceShared
            w={w}
            onStopHuddle={() => { want.current = "[data-huddle]"; set({ huddle: "stopped", stoppedBy: "Maya Chen" }); setAnnounce("Atlas stopped listening. Everyone in the huddle sees this."); }}
            onStartHuddle={() => { want.current = "[data-huddle]"; set({ huddle: "listening", stoppedBy: null }); setAnnounce("Atlas is listening again. Everyone in the huddle sees this."); }}
          />
        )}
        {place === "Settings panel" && (
          <VoiceSettings
            w={w}
            onLang={(v) => { set({ lang: v }); setAnnounce(`Dictation language: ${v}.`); }}
            onKeep={(v) => set({ keepAudio: v })}
            onVoice={(v) => set({ voice: v })}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="voice-input" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
