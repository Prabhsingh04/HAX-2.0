"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { StylesChat, StylesSettings, StylesShared, type Acts } from "./PresetStyles";
import { REF_LEFT, REF_TOOK, START, STYLES, styleOf, type StyleId, type World } from "./model";

// Preset Styles' live preview on v6 (shadcn/ui). Chat: the style is a button in the box with a panel of
// pictures; Maya asks for a launch banner; each style shows its
// picture before anything is made, and a reference image gives its style only, saying what it took and
// left. The banner says which style made it; another style makes a new version and keeps the first. Shared
// UI: the Starter launch board is locked to Brand by Priya; a banner in another style gets a Brand version
// to add. Settings panel: the style new images start in, and whether reference styles are saved. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Picking a style", "Made in a style", "From a reference", "New version kept"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.versions.length > 1 ? "New version kept" : w.versions[0] === "ref" || (!w.asked && w.refAdded) ? "From a reference" : w.asked ? "Made in a style" : "Picking a style";

export function PresetStylesPreview({ name }: { name: string }) {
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
    const base: World = { ...START, fallback: w.fallback, keepRefs: w.keepRefs, style: w.fallback, shared: w.shared };
    if (s === "Picking a style") setW({ ...base, panel: true });
    else if (s === "Made in a style") setW({ ...base, asked: true, versions: [base.fallback] });
    else if (s === "From a reference") setW({ ...base, refAdded: true, style: "ref", asked: true, versions: ["ref"] });
    else setW({ ...base, asked: true, style: "sketch", versions: [base.fallback, base.fallback === "sketch" ? "flat" : "sketch"] });
  };

  const a: Acts = {
    onPick: (s) => { set({ style: s }); setAnnounce(`${styleOf(s).name}: ${styleOf(s).what}.`); },
    onRef: (v) => {
      want.current = v ? "[data-ref]" : "[data-action=style]";
      set({ panel: false, refAdded: v, style: v ? "ref" : w.style === "ref" ? w.fallback : w.style });
      setAnnounce(v ? `Reference added. Took its style: ${REF_TOOK.join(", ")}. Left out ${REF_LEFT.join(" and ")}.` : "Reference removed.");
    },
    onPanel: (v) => set({ panel: v }),
    onMake: () => { want.current = "[data-version]:last-of-type"; set({ asked: true, panel: false, versions: [w.style] }); setAnnounce(`Banner made, in ${styleOf(w.style).name}.`); },
    onAgain: (s) => { want.current = "[data-version]:last-of-type"; set({ versions: [...w.versions, s] }); setAnnounce(`Version ${w.versions.length + 1}, in ${styleOf(s).name}. The earlier ones are kept.`); },
  };

  const mine: StyleId = w.versions[w.versions.length - 1] ?? "sketch";
  const signal = {
    type: "preset_styles",
    picked: w.style,
    styles: STYLES.map((s) => ({ id: s.id, name: s.name, look: s.what, preview_shown: true })),
    reference: w.refAdded ? { file: "cafe-poster.jpg", took: REF_TOOK, left_out: REF_LEFT, saved_as_preset: w.keepRefs } : null,
    versions: w.versions.map((s, i) => ({ n: i + 1, style: s, label: styleOf(s).note })),
    earlier_versions_kept: true,
    settings: { start_new_images_in: w.fallback, save_reference_styles: w.keepRefs, reference_takes_style_only: true },
    shared: { board: "Starter launch", locked_to: "brand", locked_by: "Priya Shah", maya_added: w.shared === "added", made_brand_version: w.shared === "added" && mine !== "brand" },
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
        {place === "Chat" && <StylesChat w={w} a={a} />}
        {place === "Shared UI" && (
          <StylesShared
            w={w}
            mine={mine}
            onAdd={() => {
              if (mine === "brand") { want.current = "[data-added]"; set({ shared: "added" }); setAnnounce("Added to the Starter launch board."); }
              else { want.current = "[data-offer]"; set({ shared: "offer" }); setAnnounce(`This board is locked to Brand by Priya Shah. A ${styleOf(mine).name} image can't go here.`); }
            }}
            onBrand={() => { want.current = "[data-added]"; set({ shared: "added" }); setAnnounce("Made a Brand version and added it. Yours stays in your chat."); }}
          />
        )}
        {place === "Settings panel" && (
          <StylesSettings w={w} onFallback={(s) => set({ fallback: s, ...(w.asked ? {} : { style: s }) })} onKeep={(v) => set({ keepRefs: v })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="preset-styles" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}

