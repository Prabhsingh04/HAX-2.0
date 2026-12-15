"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { InpaintingChat, InpaintingSettings, InpaintingShared, type Acts } from "./Inpainting";
import {
  ASK_REFUSED, FILE, HINT, NONE, REFUSAL, REFUSE, SHARED, START, STROKE, areaLabel, areasOf, brushedArea, isEmpty, readEdit, selectionLabel, sizeR,
  type Line, type Phase, type Selection, type Version, type World,
} from "./model";

// Inpainting's live preview on v6 (shadcn/ui). Chat: Atlas made a cover for Maya's Northwind deck; Edit
// opens it in an editor, as ChatGPT's does. Select paints over the part to change (Size sets the brush,
// Clear selection starts again), or Select an area picks the sky, lighthouse, boat or sea by name from
// the keyboard. The prompt box shows what's selected and asks what to change there. While it works only
// that area shimmers, with Stop; the edit comes back as version 2, with Compare, the version pager, Undo
// and Redo. Asking to draw a real, named person is refused in plain words, the image unchanged, with
// an unnamed sailor offered instead. Shared UI: #brand, where teammates see which area was edited, can
// look at the original, and can ask for an area to change. Settings panel: the brush's starting size,
// soft edges, and what's shared. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES: { id: Phase; chip: string }[] = [
  { id: "shown", chip: "Image shown" },
  { id: "selecting", chip: "Selecting" },
  { id: "describing", chip: "Describing" },
  { id: "editing", chip: "Editing" },
  { id: "result", chip: "Result" },
  { id: "refused", chip: "Can't edit" },
  { id: "undone", chip: "Undone" },
];
const chipOf = (p: Phase) => STATES.find((s) => s.id === p)!.chip;

const BOAT: Selection = { areas: ["boat"], dabs: [] };

/** The selection's phase: selecting until there's a selection and words for it. */
const phaseFor = (x: World, sel: Selection, prompt: string): Phase =>
  x.phase === "editing" ? "editing" : isEmpty(sel) ? (x.phase === "selecting" || x.phase === "describing" ? "selecting" : x.phase) : prompt.trim() ? "describing" : "selecting";

/** An edit finished: a new version on top of the one on screen, changed only inside the selection. */
function finish(x: World): World {
  const ask = [...x.thread].reverse().find((l) => l.who === "you")?.text ?? "";
  const { look, said } = readEdit(areasOf(x.selection), ask);
  const v: Version = { n: x.versions.length + 1, base: x.at, selection: x.selection, look: { ...x.versions[x.at].look, ...look }, said: said.join("; "), ask, soft: x.settings.soft };
  const reply: Line = { who: "atlas", text: `Version ${v.n}: I changed only the selected area, so ${v.said}. Everything outside it is unchanged.` };
  return { ...x, phase: "result", progress: 0, versions: [...x.versions, v], at: x.versions.length, redo: null, selection: NONE, compare: false, thread: [...x.thread, reply] };
}

export function InpaintingPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // the edit runs on its own; when the person started it, focus goes to Atlas's reply once it's done
  const byPerson = useRef(false);
  const want = useRef<string | null>(null);
  const editing = w.phase === "editing";
  useEffect(() => {
    if (!editing) return;
    const id = window.setInterval(() => {
      setW((x) => (x.phase !== "editing" ? x : x.progress + 8 >= 100 ? finish(x) : { ...x, progress: x.progress + 8 }));
    }, 300);
    return () => window.clearInterval(id);
  }, [editing]);
  const was = useRef(w.phase);
  useEffect(() => {
    if (was.current === "editing" && w.phase === "result") {
      const v = w.versions[w.at];
      setAnnounce(`Version ${v.n} ready. Only the selected area changed: ${v.said}.`);
      if (byPerson.current) want.current = "[data-answer]";
      byPerson.current = false;
    }
    was.current = w.phase;
  }, [w.phase, w.versions, w.at]);

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // a state as it first appears: the settings and the shared thread carry over
  const base = (): World => ({ ...START, settings: w.settings, shared: w.shared, size: sizeR(w.settings.size) });
  const you = (text: string, sel: Selection): Line => ({ who: "you", text, on: selectionLabel(sel) });
  const edited = (): World => finish({ ...base(), phase: "editing", selection: BOAT, thread: [you(HINT.boat, BOAT)] });

  const chip = (s: string) => {
    byPerson.current = false;
    const id = STATES.find((x) => x.chip === s)!.id;
    if (id === "shown") setW(base());
    if (id === "selecting") setW({ ...base(), phase: "selecting", selection: { areas: [], dabs: STROKE } });
    if (id === "describing") setW({ ...base(), phase: "describing", selection: BOAT, prompt: HINT.boat });
    if (id === "editing") setW({ ...base(), phase: "editing", selection: BOAT, progress: 32, thread: [you(HINT.boat, BOAT)] });
    if (id === "result") setW(edited());
    if (id === "refused") setW({ ...base(), phase: "refused", selection: BOAT, thread: [you(ASK_REFUSED, BOAT), { who: "atlas", text: REFUSAL, refused: true }] });
    if (id === "undone") {
      const e = edited();
      setW({ ...e, phase: "undone", at: 0, redo: 1, thread: [...e.thread, { who: "note", text: "Undid the edit: back to version 1. Redo brings version 2 back." }] });
    }
  };

  const a: Acts = {
    onOpen: () => { want.current = "[data-action=brush]"; set({ phase: "selecting", brush: true, size: sizeR(w.settings.size), selection: NONE, prompt: "" }); setAnnounce("Editor open. Paint over the part to change, or choose it from Select an area."); },
    onClose: () => { want.current = "[data-action=edit]"; set({ phase: "shown", selection: NONE, prompt: "", compare: false }); setAnnounce("Editor closed."); },
    onBrush: () => { set({ brush: !w.brush }); setAnnounce(w.brush ? "Select brush off." : "Select brush on. Paint over the part to change."); },
    onSize: (r) => set({ size: r }),
    onArea: (id, on) => {
      setW((x) => {
        const sel = { ...x.selection, areas: on ? [...x.selection.areas, id] : x.selection.areas.filter((k) => k !== id) };
        return { ...x, selection: sel, phase: phaseFor(x, sel, x.prompt), compare: false };
      });
      setAnnounce(on ? `${areaLabel(id)} selected.` : `${areaLabel(id)} removed from the selection.`);
    },
    onPaint: (d) => {
      if (isEmpty(w.selection)) setAnnounce("Area selected. Keep painting, or describe the change in the box below.");
      setW((x) => {
        const sel = { ...x.selection, dabs: [...x.selection.dabs, d] };
        return { ...x, selection: sel, phase: phaseFor(x, sel, x.prompt), compare: false };
      });
    },
    onClear: () => {
      want.current = "[data-action=brush]";
      setW((x) => ({ ...x, selection: NONE, phase: phaseFor(x, NONE, x.prompt) }));
      setAnnounce("Selection cleared.");
    },
    onPrompt: (v) => setW((x) => ({ ...x, prompt: v, phase: isEmpty(x.selection) ? x.phase : phaseFor(x, x.selection, v) })),
    onSend: (text) => {
      if (isEmpty(w.selection) || !text.trim() || editing) return;
      const line = you(text.trim(), w.selection);
      if (REFUSE.test(text)) {
        want.current = "[data-answer]";
        set({ phase: "refused", prompt: "", thread: [...w.thread, line, { who: "atlas", text: REFUSAL, refused: true }] });
        setAnnounce(REFUSAL);
        return;
      }
      byPerson.current = true;
      set({ phase: "editing", progress: 0, prompt: "", compare: false, thread: [...w.thread, line] });
      setAnnounce(`Editing only the selected area: ${selectionLabel(w.selection)}.`);
    },
    onStop: () => {
      byPerson.current = false;
      want.current = "[data-composer]";
      const last = w.thread[w.thread.length - 1];
      set({ phase: "describing", progress: 0, prompt: last?.text ?? "", thread: [...w.thread.slice(0, -1), { who: "note", text: "Stopped the edit. The image wasn't changed, and your words are back in the box." }] });
      setAnnounce("Stopped. The image wasn't changed.");
    },
    onUndo: () => {
      const b = w.versions[w.at].base;
      if (b === null) return;
      want.current = "[data-action=redo]";
      set({ phase: "undone", at: b, redo: w.at, compare: false, thread: [...w.thread, { who: "note", text: `Undid the edit: back to version ${b + 1}. Redo brings version ${w.at + 1} back.` }] });
      setAnnounce(`Undone. Back to version ${b + 1}. Version ${w.at + 1} is kept.`);
    },
    onRedo: () => {
      if (w.redo === null) return;
      want.current = "[data-action=undo]";
      set({ phase: "result", at: w.redo, redo: null, thread: [...w.thread, { who: "note", text: `Redid the edit: version ${w.redo + 1} is back.` }] });
      setAnnounce(`Redone. Version ${w.redo + 1}.`);
    },
    onPage: (i) => {
      const n = w.versions.length;
      if (i === 0) want.current = "[data-action=next]";
      else if (i === n - 1) want.current = "[data-action=prev]";
      set({ at: i, redo: null, compare: i === 0 ? false : w.compare });
      setAnnounce(`Version ${i + 1} of ${n}${i === 0 ? ", the original" : `: ${w.versions[i].said}`}.`);
    },
    onCompare: () => { set({ compare: !w.compare }); setAnnounce(w.compare ? "Compare off." : `Comparing version ${(w.versions[w.at].base ?? 0) + 1}, before, with version ${w.at + 1}, after.`); },
    onDownload: () => { set({ downloaded: true }); setAnnounce(`Downloaded ${FILE}, version ${w.at + 1}.`); },
    onChat: () => setAnnounce("Sent."),
  };

  const v = w.versions[w.at];
  const signal = {
    type: "inpainting",
    state: chipOf(w.phase),
    image: { file: FILE, showing: `version ${w.at + 1} of ${w.versions.length}`, editor_open: w.phase !== "shown" },
    versions: w.versions.map((x, i) => ({ version: i + 1, from: x.base === null ? null : `version ${x.base + 1}`, areas: x.base === null ? [] : areasOf(x.selection), asked: x.ask || null, changed: x.said || "original", soft_edges: x.base === null ? null : x.soft })),
    selection: isEmpty(w.selection) ? null : { named: w.selection.areas, brushed: w.selection.dabs.length ? { dabs: w.selection.dabs.length, mostly_over: brushedArea(w.selection.dabs) } : null, label: selectionLabel(w.selection) },
    brush: { on: w.brush, size: w.size },
    edit: w.phase === "editing" ? { progress: w.progress, changes: "selected area only", stop: "leaves the image as it was" } : null,
    refused: w.phase === "refused" ? { reason: "a real, named person", image_changed: false, offered: "an unnamed sailor" } : null,
    outside_selection: "unchanged",
    compare: w.compare && w.at > 0 ? { before: (v.base ?? 0) + 1, after: w.at + 1 } : null,
    can_undo: v.base !== null, can_redo: w.redo !== null,
    settings: { brush_start: w.settings.size, soft_edges: w.settings.soft, share: w.settings.share === "both" ? "latest, with the original viewable" : "latest only", keep_every_version: true },
    shared: { channel: SHARED.channel, viewer: "Jordan Lee", can_edit: false, showing_original: w.shared.original, asked_to_change: w.shared.asked },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES.map((s) => s.chip), value: chipOf(w.phase), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <InpaintingChat w={w} a={a} />}
        {place === "Shared UI" && (
          <InpaintingShared w={w}
            onOriginal={() => { set({ shared: { ...w.shared, original: !w.shared.original } }); setAnnounce(w.shared.original ? "Showing the edited version." : "Showing the original image."); }}
            onAsk={(id) => { want.current = "[data-shared-asked]"; set({ shared: { ...w.shared, asked: id } }); setAnnounce(`Asked Maya to change the ${areaLabel(id).toLowerCase()}.`); }} />
        )}
        {place === "Settings panel" && (
          <InpaintingSettings w={w} onSet={(p) => {
            setW((x) => ({ ...x, settings: { ...x.settings, ...p }, ...(p.size ? { size: sizeR(p.size) } : {}) }));
            if (p.size) setAnnounce(`Brush starts ${p.size === "s" ? "small" : p.size === "m" ? "medium" : "large"}.`);
            if (p.soft !== undefined) setAnnounce(p.soft ? "Edits blend into their edges." : "Edits keep a hard edge.");
            if (p.share) setAnnounce(p.share === "both" ? "People you share with can see the original too." : "Only the latest version is shared.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="inpainting" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
