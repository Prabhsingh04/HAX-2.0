"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { MultimodalChat, MultimodalSettings, MultimodalShared, type Acts } from "./MultimodalOutput";
import { ANSWERED, AUDIO_LEN, CHART_ALT, CHART_SOURCE, IMAGE_ALT, IMG_TICKS, MONTHS, SAYING, START, TEXT, VOICES, type Voice, type World } from "./model";

// Multi-modal Output's live preview on v6 (shadcn/ui). Chat: Atlas answers with text, a chart drawn
// from data, a cover image and Read aloud. The image sharpens as it renders (Stop keeps the rest);
// Edit selects an area and makes version 2, keeping version 1; Download saves it labelled as
// generated; the chart switches to its data; Read aloud plays and pauses, with the voice and speed in
// a menu. Shared UI: the answer in #launch, which anyone can view as text. Settings panel: the voice,
// the chart's data, what Read aloud describes, and the labels. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Before sending", "Creating image", "Answer", "Image stopped", "Chart data", "Selecting an area", "Version 2", "Reading aloud"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.sent ? "Before sending" : w.imgStopped ? "Image stopped" : w.img < IMG_TICKS ? "Creating image" : w.audio.on ? "Reading aloud"
    : w.editing ? "Selecting an area" : w.versions === 2 ? "Version 2" : w.view === "data" ? "Chart data" : "Answer";
const vLabel = (v: Voice) => VOICES.find((x) => x.id === v)!.label;

export function MultimodalOutputPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // the image sharpens a step at a time; announced once, when it's done
  const rendering = w.sent && !w.imgStopped && w.img < IMG_TICKS;
  useEffect(() => {
    if (!rendering) return;
    const id = window.setTimeout(() => {
      setW((x) => (x.imgStopped || x.img >= IMG_TICKS ? x : { ...x, img: x.img + 1 }));
      if (w.img + 1 === IMG_TICKS) setAnnounce(w.versions === 2 ? "Image edited. Version 2 of 2; version 1 is kept." : "Answer finished: text, a chart and an image.");
    }, 650);
    return () => window.clearTimeout(id);
  }, [rendering, w.img, w.versions]);

  // Read aloud plays a second at a time, further per second at a higher speed
  useEffect(() => {
    if (!w.audio.playing) return;
    const id = window.setTimeout(() => setW((x) => {
      if (!x.audio.playing) return x;
      const t = Math.min(AUDIO_LEN, x.audio.t + x.speed);
      return { ...x, audio: { on: true, playing: t < AUDIO_LEN, t } };
    }), 1000);
    return () => window.clearTimeout(id);
  }, [w.audio.playing, w.audio.t]);

  const chip = (s: State) => {
    const base: World = { ...ANSWERED, voice: w.voice, speed: w.speed, dataUnder: w.dataUnder, describe: w.describe, shared: w.shared };
    if (s === "Before sending") setW({ ...base, sent: false, img: 0 });
    else if (s === "Creating image") setW({ ...base, img: 2 });
    else if (s === "Answer") setW(base);
    else if (s === "Image stopped") setW({ ...base, img: 3, imgStopped: true });
    else if (s === "Chart data") setW({ ...base, view: "data" });
    else if (s === "Selecting an area") setW({ ...base, editing: true, area: true });
    else if (s === "Version 2") setW({ ...base, versions: 2, shown: 2 });
    else setW({ ...base, audio: { on: true, playing: false, t: 12 } });
  };

  const a: Acts = {
    onSend: () => { set({ ...ANSWERED, img: 0, voice: w.voice, speed: w.speed, dataUnder: w.dataUnder, describe: w.describe, shared: w.shared }); setAnnounce("Atlas is answering and creating the image."); },
    onStopImage: () => { want.current = "[data-image]"; set({ imgStopped: true }); setAnnounce("Stopped. The text and the chart are kept; the image wasn't finished."); },
    onRetryImage: () => { want.current = "[data-image]"; set({ img: 0, imgStopped: false }); setAnnounce("Creating the image again."); },
    onView: (v) => set({ view: v }),
    onEditOpen: (v) => set({ editing: v, area: v ? w.area : false }),
    onArea: (v) => set({ area: v }),
    onEditText: (t) => set({ edit: t }),
    onApplyEdit: () => { want.current = "[data-image]"; set({ editing: false, area: false, versions: 2, shown: 2, img: 0, imgStopped: false }); setAnnounce("Editing the image. Version 1 is kept."); },
    onShow: (v) => { set({ shown: v }); setAnnounce(`Version ${v} of 2. ${IMAGE_ALT[v - 1]}`); },
    onDownload: () => setAnnounce(`Saved aero-desk-cover-v${w.shown}.png, marked as AI-generated, with its description.`),
    onCopy: () => setAnnounce("Copied the text, with the chart's data and the image's description."),
    onRead: () => {
      const done = w.audio.t >= AUDIO_LEN;
      if (w.audio.playing) { set({ audio: { ...w.audio, playing: false } }); setAnnounce("Paused."); }
      else { set({ audio: { on: true, playing: true, t: done ? 0 : w.audio.t } }); setAnnounce(`Reading aloud, ${vLabel(w.voice)} voice.`); }
    },
    onStopRead: () => { want.current = "[data-action=read]"; set({ audio: { on: false, playing: false, t: 0 } }); setAnnounce("Stopped reading."); },
    onVoice: (v) => { set({ voice: v }); setAnnounce(`Voice: ${vLabel(v)}.`); },
    onSpeed: (s) => { set({ speed: s }); setAnnounce(`Speed: ${s}×.`); },
  };

  const signal = {
    type: "multimodal_output",
    status: !w.sent ? "not_sent" : w.imgStopped ? "image_stopped" : rendering ? "rendering_image" : "complete",
    parts: [
      { kind: "text", text: TEXT },
      { kind: "chart", generated: true, source: CHART_SOURCE, alt: CHART_ALT, showing: w.view, data: MONTHS.map((d) => ({ month: d.m, signups: d.v })) },
      {
        kind: "image", generated: true, label: "Generated image", progress: `${Math.round((w.img / IMG_TICKS) * 100)}%`, stopped: w.imgStopped,
        versions: Array.from({ length: w.versions }, (_, i) => ({ n: i + 1, alt: IMAGE_ALT[i], ...(i ? { edit: w.edit, area: "desk top" } : {}) })),
        showing: w.shown, editing: w.editing ? { area_selected: w.area, ask: w.edit } : null,
      },
      { kind: "audio", generated: true, label: "Generated speech", length_s: AUDIO_LEN, reads: w.describe ? "the text, then what the chart and image show" : "the text only", voice: vLabel(w.voice), speed: w.speed, player: w.audio.on ? { playing: w.audio.playing, at_s: w.audio.t, saying: SAYING(w.audio.t, w.describe) } : "off" },
    ],
    settings: { voice: vLabel(w.voice), chart_data_under_chart: w.dataUnder, describe_visuals_in_read_aloud: w.describe, label_generated_parts: "always" },
    shared: { channel: "#launch", viewer: "Jordan Lee", view_as_text: w.shared.text },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <MultimodalChat w={w} a={a} />}
        {place === "Shared UI" && (
          <MultimodalShared w={w} onText={(v) => { want.current = v ? "[data-textview]" : "[data-action=as-text]"; set({ shared: { text: v } }); setAnnounce(v ? "Showing the answer as text." : "Showing images and sound."); }} />
        )}
        {place === "Settings panel" && (
          <MultimodalSettings w={w}
            onVoice={(v) => { set({ voice: v }); setAnnounce(`Voice: ${vLabel(v)}.`); }}
            onDataUnder={(v) => set({ dataUnder: v })}
            onDescribe={(v) => set({ describe: v })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="multimodal-output" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
