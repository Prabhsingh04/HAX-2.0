"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { PreviewOutputChat, PreviewOutputSettings, PreviewOutputShared, type Acts } from "./PreviewOutput";
import { BALANCE, COST, DRAFTS, SHARED, START, changeText, draftName, lightLabel, modeLabel, ratioOf, readChange, type World } from "./model";

// Preview Output's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for a cover image for the
// Northwind renewal deck. As in ChatGPT and Sora, Atlas first draws quick low-res previews (labelled
// Preview, about 4 s, 1 credit); she picks one and changes it by message ("warmer light") or from the
// Adjust menu (shape, light), each change a new round at the preview's cost. Generate full says its
// size, time and cost (1920×1080, about 40 s, 8 credits); the render sharpens over the picked preview,
// Stop costs nothing, and the full image keeps the preview's composition (Compare with preview). The
// prompt box's menu can skip the preview and go straight to the full image. Shared UI: #brand, where
// the team approves the preview before anything renders in full. Settings panel: when to preview first,
// how many drafts, and what's always shown. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Previews ready", "Adjusted", "Generating full", "Full ready"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.stage === "ask" ? "Asking" : w.stage === "generating" ? "Generating full" : w.stage === "done" ? "Full ready" : w.revision > 1 ? "Adjusted" : "Previews ready";

export function PreviewOutputPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const [nonce, setNonce] = useState(0);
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

  // the full render: it advances on its own and finishes as the full image (charged only then)
  const generating = w.stage === "generating";
  useEffect(() => {
    if (!generating) return;
    const id = window.setInterval(() => {
      setW((x) => {
        if (x.stage !== "generating") return x;
        const p = Math.min(100, x.progress + 6);
        return p >= 100 ? { ...x, stage: "done", progress: 100, credits: x.credits + COST.full.credits } : { ...x, progress: p };
      });
    }, 450);
    return () => window.clearInterval(id);
  }, [generating]);
  const was = useRef(w.stage);
  useEffect(() => {
    if (was.current === "generating" && w.stage === "done") setAnnounce(`Full image ready, ${ratioOf(w.ratio).full}. ${w.skipped ? "" : `It matches ${draftName(w.picked)}. `}${COST.full.credits} credits.`);
    was.current = w.stage;
  }, [w.stage, w.ratio, w.picked, w.skipped]);

  const modeFrom = (s: World["settings"]) => (s.when === "never" ? "full" : "preview") as World["mode"];
  // a state as it first appears: the settings and the shared thread carry over
  const base = (): World => ({ ...START, settings: w.settings, shared: w.shared, mode: modeFrom(w.settings) });
  const adjusted = (): World => ({ ...base(), stage: "previews", revision: 2, light: "golden", picked: Math.min(1, w.settings.drafts - 1), change: { text: "Golden hour light", by: "menu" }, credits: 2 });

  const chip = (s: string) => {
    setNonce((n) => n + 1);
    if (s === "Asking") setW(base());
    if (s === "Previews ready") setW({ ...base(), stage: "previews", credits: 1 });
    if (s === "Adjusted") setW(adjusted());
    if (s === "Generating full") setW({ ...adjusted(), stage: "generating", progress: 30 });
    if (s === "Full ready") setW({ ...adjusted(), stage: "done", progress: 100, credits: 2 + COST.full.credits });
  };

  const a: Acts = {
    onMode: (m) => { set({ mode: m }); setAnnounce(`${modeLabel(m)}.`); },
    onSend: (text) => {
      if (w.stage === "ask") {
        if (w.mode === "full") {
          want.current = "[data-result]";
          set({ stage: "generating", skipped: true, progress: 0 });
          setAnnounce(`Generating the full image right away: about ${COST.full.seconds} seconds, ${COST.full.credits} credits.`);
          return;
        }
        want.current = "[data-previews]";
        set({ stage: "previews", revision: 1, credits: w.credits + COST.preview.credits });
        const n = w.settings.drafts;
        setAnnounce(`${n === 1 ? "A low-res preview is" : `${n} low-res previews are`} ready, ${COST.preview.credits} credit. ${n === 1 ? "Change it" : "Pick one"}, then generate it in full.`);
        return;
      }
      if (w.stage === "previews" && text.trim()) {
        const c = readChange(text);
        want.current = "[data-previews]";
        set({ ...c, revision: w.revision + 1, change: { text: changeText(c), by: "message", said: text.trim() }, stopped: null, credits: w.credits + COST.preview.credits });
        setAnnounce(`New previews, round ${w.revision + 1}, ${COST.preview.credits} credit.`);
        return;
      }
      setAnnounce("Sent.");
    },
    onPick: (i) => { set({ picked: i }); setAnnounce(`${draftName(i)} picked: ${DRAFTS[i].label}.`); },
    onAdjust: (p) => {
      const text = changeText(p);
      set({ ...p, revision: w.revision + 1, change: { text, by: "menu" }, stopped: null, credits: w.credits + COST.preview.credits });
      setAnnounce(`New previews with ${text.toLowerCase()}, round ${w.revision + 1}, ${COST.preview.credits} credit.`);
    },
    onGenerate: () => {
      want.current = "[data-result]";
      set({ stage: "generating", progress: 0, stopped: null, compare: false, downloaded: false });
      setAnnounce(`Generating ${draftName(w.picked)} in full: about ${COST.full.seconds} seconds, ${COST.full.credits} credits.`);
    },
    onStop: () => {
      if (w.skipped) {
        want.current = "[data-composer]";
        setW({ ...base(), mode: "full" });
        setAnnounce(`Stopped at ${w.progress}%. You weren't charged.`);
        return;
      }
      want.current = "[data-action=generate]";
      set({ stage: "previews", stopped: w.progress, progress: 0 });
      setAnnounce(`Stopped at ${w.progress}%. You weren't charged. The previews are still here.`);
    },
    onCompare: () => { set({ compare: !w.compare }); setAnnounce(w.compare ? "Comparison hidden." : `Showing ${draftName(w.picked)} beside the full image.`); },
    onDownload: () => { set({ downloaded: true }); setAnnounce(`Downloaded the full image, ${ratioOf(w.ratio).full} PNG.`); },
  };

  const r = ratioOf(w.ratio);
  const signal = {
    type: "preview-output",
    state: stateOf(w),
    this_message: modeLabel(w.mode),
    preview: w.skipped || w.stage === "ask" ? null : {
      label: "Preview · low-res, not the final image",
      drafts: w.settings.drafts,
      round: w.revision,
      size: `${r.w}×${r.h}`,
      cost: { credits: COST.preview.credits, seconds: COST.preview.seconds },
      picked: draftName(w.picked),
      shape: w.ratio,
      light: lightLabel(w.light),
      last_change: w.change ? { change: w.change.text || "as described", by: w.change.by, ...(w.change.said ? { message: w.change.said } : {}) } : null,
    },
    full: {
      size: r.full,
      estimate: { seconds: COST.full.seconds, credits: COST.full.credits },
      status: w.stage === "generating" ? `rendering ${w.progress}%` : w.stage === "done" ? "done" : w.stopped !== null ? `stopped at ${w.stopped}%, not charged` : "not started",
      from: w.stage === "ask" ? null : w.skipped ? "no preview" : `${draftName(w.picked)}, round ${w.revision}`,
      keeps_from_preview: w.skipped ? null : ["composition", "light", "framing"],
    },
    credits: { spent: w.credits, left: BALANCE - w.credits },
    settings: { preview_first: { costly: "when over 20 s or 2 credits", always: "always", never: "never" }[w.settings.when], drafts: w.settings.drafts, time_and_cost_on_generate: "always", previews_labelled: "always" },
    shared: { channel: SHARED.channel, viewer: "Jordan Lee", shows: w.stage === "done" ? "full image" : "preview", approved_full_render: w.shared.approved, asked_change: w.shared.change },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <PreviewOutputChat key={nonce} w={w} a={a} />}
        {place === "Shared UI" && (
          <PreviewOutputShared w={w}
            onApprove={() => { want.current = "[data-shared-done]"; set({ shared: { approved: true, change: null } }); setAnnounce("You approved the full render. Maya starts it."); }}
            onChange={(c) => { want.current = "[data-shared-done]"; set({ shared: { approved: false, change: c } }); setAnnounce(`Asked Maya for: ${c}. Atlas makes a new preview first.`); }} />
        )}
        {place === "Settings panel" && (
          <PreviewOutputSettings w={w} onSet={(p) => {
            const settings = { ...w.settings, ...p };
            set({ settings, ...(p.when && w.stage === "ask" ? { mode: modeFrom(settings) } : {}), ...(p.drafts && w.picked >= p.drafts ? { picked: 0 } : {}) });
            if (p.when) setAnnounce(p.when === "never" ? "Atlas generates in full right away." : p.when === "always" ? "Atlas always previews first." : "Atlas previews first when it takes over 20 seconds or costs over 2 credits.");
            if (p.drafts) setAnnounce(p.drafts === 1 ? "Previews show 1 draft." : "Previews show 4 drafts to compare.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="preview-output" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
