"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { TransformChat, TransformSettings, TransformShared, tabsOf, type Acts } from "./Transform";
import { AUDIO, NOTES, PY_NAME, SHARED, START, formatFromText, info, sourceTitle, stepsOf, type Format, type World } from "./model";

// Transform's live preview on v6 (shadcn/ui). Chat: Atlas has written the Northwind call notes; "Turn
// into" on them offers Table, Slides, Email to Dana, Checklist and Audio summary (ChatGPT's "Turn into
// a table", Claude's artifacts, NotebookLM's audio overview). The result streams in as a new tab beside
// the notes, with Stop in the prompt box; it says "From: Call notes" and what didn't carry over (the
// side comments, the internal notes an email to Dana shouldn't have). The notes never change: switch
// back, try another format, keep both or discard. A Python helper ported to TypeScript shows as a diff,
// as Codex does. Shared UI: the table in #deals, which Jordan turns into his own checklist. Settings
// panel: keeping conversions, audio voices, how code ports open. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Call notes", "Converting", "Stopped", "Converted", "Audio summary", "Kept both", "Python → TypeScript"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  if (w.scene === "code") return "Python → TypeScript";
  if (w.phase === "converting") return w.stopped ? "Stopped" : "Converting";
  if (w.current && w.kept.includes(w.current)) return "Kept both";
  if (w.current === "audio" && w.phase === "done") return "Audio summary";
  if (w.current && w.phase === "done") return "Converted";
  return w.kept.length ? "Kept both" : "Call notes";
};
const short = (f: Format) => (info(f).scene === "code" ? info(f).tab : info(f).tab.toLowerCase());
const what = (f: Format) => (f === "email" ? "an email to Dana" : f === "audio" ? "an audio summary" : f === "ts" ? "TypeScript" : f === "js" ? "JavaScript" : info(f).label.toLowerCase());

export function TransformPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // the conversion streams in one part at a time, until it's done or stopped
  useEffect(() => {
    if (w.phase !== "converting" || w.stopped || !w.current) return;
    const f = w.current;
    const n = stepsOf(f);
    const id = window.setTimeout(() => {
      setW((x) => {
        if (x.phase !== "converting" || x.stopped || x.current !== f) return x;
        const k = x.k + 1;
        if (k < n) return { ...x, k };
        const kept = x.settings.keep === "auto" && !x.kept.includes(f) ? [...x.kept, f] : x.kept;
        return { ...x, k: n, phase: "done", kept };
      });
      if (w.k + 1 >= n) setAnnounce(`${info(f).title} is ready. ${info(f).leftOut.short}${w.settings.keep === "auto" ? " Kept next to the original." : ""}`);
    }, info(f).ms);
    return () => window.clearTimeout(id);
  }, [w.phase, w.stopped, w.k, w.current, w.settings.keep]);

  // the audio summary plays, a second at a time
  useEffect(() => {
    if (!w.audio.playing) return;
    const id = window.setTimeout(() => {
      setW((x) => {
        const at = Math.min(AUDIO.length, x.audio.at + 1);
        return { ...x, audio: { ...x.audio, at, playing: at < AUDIO.length } };
      });
    }, 1000);
    return () => window.clearTimeout(id);
  }, [w.audio.playing, w.audio.at]);

  const base = (): World => ({ ...START, settings: w.settings, shared: w.shared, codeView: w.settings.code });
  const done = (f: Format, p: Partial<World> = {}): World => ({ ...base(), scene: info(f).scene, current: f, phase: "done", k: stepsOf(f), view: f, ...p });
  const chip = (s: State) => {
    if (s === "Call notes") setW(base());
    else if (s === "Converting") setW({ ...base(), current: "slides", phase: "converting", k: 1, view: "slides" });
    else if (s === "Stopped") setW({ ...base(), current: "slides", phase: "converting", k: 2, stopped: true, view: "slides" });
    else if (s === "Converted") setW(done("table"));
    else if (s === "Audio summary") setW(done("audio"));
    else if (s === "Kept both") setW(done("table", { kept: ["table"] }));
    else setW(done("ts", { codeView: "diff" }));
  };

  const src = w.scene === "code" ? PY_NAME : "the call notes";
  const turn = (f: Format) => {
    want.current = "[data-result]";
    if (w.kept.includes(f)) { set({ view: f }); setAnnounce(`Showing the kept ${short(f)}.`); return; }
    set({ current: f, phase: "converting", k: 0, stopped: false, view: f, codeView: w.settings.code, audio: START.audio });
    setAnnounce(`Turning ${src} into ${what(f)}. ${w.scene === "code" ? `${PY_NAME} stays` : "The call notes stay"} as ${w.scene === "code" ? "it is" : "they are"}.`);
  };

  const a: Acts = {
    onTurn: turn,
    onSend: (text) => {
      const f = formatFromText(text, w.scene);
      if (f && !(w.phase === "converting" && !w.stopped)) { turn(f); return; }
      setAnnounce("Sent.");
    },
    onStop: () => {
      if (!w.current) return;
      want.current = "[data-action=continue]";
      set({ stopped: true });
      setAnnounce(`Stopped after ${w.k} of ${stepsOf(w.current)} ${info(w.current).part[1]}. What's made is kept.`);
    },
    onContinue: () => { want.current = "[data-result]"; set({ stopped: false }); setAnnounce("Carrying on from where it stopped."); },
    onDiscard: () => {
      if (!w.current) return;
      want.current = "[data-action=turn-into]";
      const f = w.current;
      set({ current: null, phase: "idle", k: 0, stopped: false, view: "source", audio: START.audio });
      setAnnounce(`Discarded the ${short(f)}. ${w.scene === "code" ? `${PY_NAME} is` : "The call notes are"} unchanged.`);
    },
    onKeep: () => {
      if (!w.current) return;
      want.current = "[data-kept-line]";
      set({ kept: [...w.kept, w.current] });
      setAnnounce(`Kept both. ${info(w.current).title} is saved next to ${sourceTitle(w.scene)}, each linked to the other.`);
    },
    onView: (v) => set({ view: v, audio: { ...w.audio, playing: false } }),
    onShowSource: () => { want.current = "[data-source]"; set({ view: "source", audio: { ...w.audio, playing: false } }); setAnnounce(`Showing ${sourceTitle(w.scene)}, unchanged.`); },
    onCodeView: (v) => { set({ codeView: v }); setAnnounce(v === "diff" ? "Showing the diff." : "Showing the new code."); },
    onPlay: () => {
      const restart = w.audio.at >= AUDIO.length;
      setW((x) => ({ ...x, audio: { ...x.audio, playing: !x.audio.playing, at: restart ? 0 : x.audio.at } }));
      setAnnounce(w.audio.playing ? "Paused." : "Playing the audio summary.");
    },
    onTranscript: () => setW((x) => ({ ...x, audio: { ...x.audio, transcript: !x.audio.transcript } })),
  };

  const f = w.current;
  const signal = {
    type: "transform",
    state: stateOf(w),
    source: { title: sourceTitle(w.scene), kind: w.scene === "code" ? "python" : "notes", changed: false },
    conversion: f ? {
      to: f,
      title: info(f).title,
      from: sourceTitle(w.scene),
      status: w.phase === "done" ? "done" : w.stopped ? "stopped" : "streaming",
      progress: `${w.phase === "done" ? stepsOf(f) : w.k}/${stepsOf(f)} ${info(f).part[1]}`,
      left_out: info(f).leftOut.items,
      changed: info(f).changed ?? null,
      kept: w.kept.includes(f),
      shown_as: info(f).scene === "code" ? w.codeView : undefined,
    } : null,
    tabs: tabsOf(w).map((t) => (t === "source" ? sourceTitle(w.scene) : info(t).title)),
    showing: w.view === "source" ? sourceTitle(w.scene) : info(w.view).title,
    audio: f === "audio" && w.phase === "done" ? { playing: w.audio.playing, at_s: w.audio.at, length_s: AUDIO.length, voices: w.settings.voices === "two" ? ["Ava", "Sam"] : ["Ava"], transcript_open: w.audio.transcript } : undefined,
    settings: { original: "never changed", left_out: "always said", when_done: w.settings.keep === "auto" ? "keep both" : "ask", audio_voices: w.settings.voices, code_ports_open_as: w.settings.code },
    shared: { channel: SHARED.channel, posted: info("table").title, from: `${NOTES.title} (Maya Chen)`, viewer: SHARED.viewer, own_copy: w.shared.mine, original_changed: false },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => { setPlace(p as Place); set({ audio: { ...w.audio, playing: false } }); } }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <TransformChat key={w.scene} w={w} a={a} />}
        {place === "Shared UI" && (
          <TransformShared w={w} onMine={(m) => {
            want.current = "[data-shared-mine]";
            set({ shared: { mine: m } });
            setAnnounce(`Made your own ${m === "checklist" ? "checklist" : "audio summary"}. Only you see it. Maya's table and notes are unchanged.`);
          }} />
        )}
        {place === "Settings panel" && (
          <TransformSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.keep) setAnnounce(p.keep === "auto" ? "New conversions are kept next to the original." : "Atlas asks: Keep both or Discard.");
            if (p.voices) setAnnounce(p.voices === "two" ? "Audio summaries use two voices." : "Audio summaries use one voice.");
            if (p.code) setAnnounce(p.code === "diff" ? "Code ports open as a diff." : "Code ports open as the new code.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="transform" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
