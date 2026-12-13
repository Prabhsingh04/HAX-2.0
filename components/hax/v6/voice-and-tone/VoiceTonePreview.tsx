"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { VoiceChat, VoiceSettings, VoiceShared, type Acts } from "./VoiceTone";
import { MY_SAMPLES, START, TEAM_RULES, VOICES, voiceOf, type World } from "./model";

// Voice & Tone's live preview on v6 (shadcn/ui). Chat: the voice is a chip in the box with a flyout of voices;
// Maya asks Atlas to draft an email to six customers;
// the draft says it's in Team voice, set by Priya Shah, and can show what each rule changed. Rewrite, a menu
// on the draft, puts it in another voice, for this draft only. Shared UI: in #support, Team voice applies and the post says who set it, unless
// Maya picks hers for this one. Settings panel: the voice things you send start in, each with a sample, the
// team's rules (locked, with a way to suggest a change) and the emails My voice learns from. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Choosing a voice", "Drafted", "What it changed", "Another voice", "Sent"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.sent ? "Sent" : w.voice !== w.fallback ? "Another voice" : w.why ? "What it changed" : "Drafted");

export function VoiceTonePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  // (a tick later, so a closing flyout has let go of focus first)
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const chip = (s: State) => {
    const base: World = { ...START, fallback: w.fallback, learn: w.learn, samples: w.samples, shared: w.shared, sharedVoice: w.sharedVoice, voice: w.fallback, asked: true };
    if (s === "Choosing a voice") setW({ ...base, asked: false, menu: true });
    else if (s === "Drafted") setW(base);
    else if (s === "What it changed") setW({ ...base, voice: "team", fallback: "team", why: true });
    else if (s === "Another voice") setW({ ...base, voice: base.fallback === "plain" ? "formal" : "plain" });
    else setW({ ...base, sent: true });
  };

  const a: Acts = {
    onAsk: () => { want.current = "[data-draft]"; set({ asked: true, menu: false }); setAnnounce(`Draft ready, in ${voiceOf(w.voice).name}.`); },
    onMenu: (v) => set({ menu: v }),
    onPick: (v) => { set({ voice: v }); setAnnounce(`${voiceOf(v).name} for this draft.`); },
    onRewrite: (v) => set({ rewrite: v }),
    onVoice: (v) => { set({ voice: v, why: false }); setAnnounce(`Rewritten in ${voiceOf(v).name}, for this draft only.`); },
    onWhy: (v) => set({ why: v }),
    onSend: () => { want.current = "[data-sent]"; set({ sent: true }); setAnnounce(`Sent to 6 customers, in ${voiceOf(w.voice).name}.`); },
  };

  const v = voiceOf(w.voice);
  const signal = {
    type: "voice_and_tone",
    draft: w.asked ? { to: "6 customers", voice: w.voice, voice_set_by: w.voice === "team" ? "Priya Shah (Marketing)" : w.voice === "mine" ? "learned from emails Maya picked" : "built in", rules_applied: w.voice === "team" ? TEAM_RULES.map((r) => r.did) : [], sent: w.sent } : null,
    this_draft_only: w.voice !== w.fallback,
    default_voice: w.fallback,
    voices: VOICES.map((x) => ({ id: x.id, name: x.name, sample: x.sample })),
    team_rules: { set_by: "Priya Shah", on: "2 Dec", editable_by: ["Priya Shah"], rules: TEAM_RULES.map((r) => r.rule) },
    my_voice: { learn: w.learn, learns_only_from: w.learn ? w.samples : [], reads_anything_else: false },
    shared: { channel: "#support", default_voice: "team", picked: w.sharedVoice, posted: w.shared === "posted" },
    current_label: `${v.name}: ${v.note}`,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: w.asked ? stateOf(w) : "Choosing a voice", onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <VoiceChat w={w} a={a} />}
        {place === "Shared UI" && (
          <VoiceShared
            w={w}
            onVoice={(x) => { set({ sharedVoice: x }); setAnnounce(x === "mine" ? "My voice, for this post only." : "Team voice, set by Priya Shah."); }}
            onPost={() => { want.current = "[data-posted]"; set({ shared: "posted" }); setAnnounce(`Posted in #support, in ${voiceOf(w.sharedVoice).name}.`); }}
          />
        )}
        {place === "Settings panel" && (
          <VoiceSettings
            w={w}
            onFallback={(x) => set({ fallback: x, ...(w.asked ? {} : { voice: x }) })}
            onLearn={(x) => set({ learn: x, samples: x && !w.samples.length ? MY_SAMPLES : w.samples, ...(x ? {} : { fallback: w.fallback === "mine" ? "team" : w.fallback, voice: w.voice === "mine" ? "team" : w.voice, sharedVoice: "team" }) })}
            onRemove={(s) => { set({ samples: w.samples.filter((x) => x !== s) }); setAnnounce(`My voice no longer learns from ${s}.`); }}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="voice-and-tone" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
