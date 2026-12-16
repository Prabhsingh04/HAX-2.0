"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { RestructureChat, RestructureSettings, RestructureShared, type Acts, type Move } from "./Restructure";
import {
  FILE, FNS, ORDERS, POINTS, REPEAT, SECTIONS, SPLIT, START, check, codeCheck, idsOf, move, orderFromText, orderInfo, ordered, stepOf,
  type Order, type World,
} from "./model";

// Restructure's live preview on v6 (shadcn/ui). Chat: Maya pastes her long, out-of-order Northwind
// call notes (14 points, numbered ¶1 to ¶14). Reorganise, in the prompt box, offers By priority, By
// owner, Decision first, Chronological and Sections with headings, plus Merge repeats; she can also
// type the order. The notes change in place, as in ChatGPT's canvas: each point says where it came
// from ("from ¶7"), and a check line says nothing was added or dropped ("Same 14 points, new order"),
// naming any merge or new heading. Compare outlines puts the old and new outline side by side. She
// moves points herself (drag, the Move menu, Alt+arrow keys), accepts, and undoes a step at a time.
// The Codex scene reorganises pricing.py: functions moved, not changed (+0 −0), tests still pass.
// Shared UI: the notes in #northwind-renewal, where Jordan changes only his own view. Settings panel:
// the order when none is named, the markers, merging, and what never changes. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["As pasted", "Reorganised", "Compare outlines", "Fine-tuned", "Repeats merged", "Accepted", "Code: moved, not changed"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.scene === "code" ? "Code: moved, not changed" : !w.order ? "As pasted" : w.accepted ? "Accepted" : w.compare ? "Compare outlines"
  : w.moved.length ? "Fine-tuned" : w.merge ? "Repeats merged" : "Reorganised";

const HOW: Record<Move, string> = { up: "up one place", down: "down one place", top: "to the top", bottom: "to the bottom", drag: "" };

export function RestructurePreview({ name }: { name: string }) {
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

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    const by: World = { ...base, order: "priority", asked: ORDERS[0].ask, past: [stepOf(base, "reorganise by priority")] };
    if (s === "As pasted") setW(base);
    else if (s === "Reorganised") setW(by);
    else if (s === "Compare outlines") setW({ ...by, compare: true });
    else if (s === "Fine-tuned") setW({ ...by, custom: move(ordered("priority", false), 11, 0), moved: [11], past: [...by.past, stepOf(by, "move ¶11")] });
    else if (s === "Repeats merged") setW({ ...by, merge: true, past: [...by.past, stepOf(by, "merge repeats")] });
    else if (s === "Accepted") setW({ ...by, accepted: true, past: [...by.past, stepOf(by, "accept")] });
    else setW({ ...base, scene: "code" });
  };

  const reorganise = (o: Order, asked: string) => {
    want.current = "[data-answer]";
    setW((x) => ({ ...x, order: o, asked, askWhich: false, custom: null, moved: [], compare: false, accepted: false, past: [...x.past, stepOf(x, `reorganise ${orderInfo(o).done}`)] }));
    setAnnounce(`Reorganised ${orderInfo(o).done}. ${check({ ...w, order: o, custom: null, moved: [] })}`);
  };

  const a: Acts = {
    onOrder: (o) => reorganise(o, ORDERS.find((x) => x.id === o)!.ask),
    onSend: (text) => {
      const t = text.trim();
      if (!t) return;
      if (w.scene === "code") { a.onCodeOrder(/split|file|module/i.test(t) ? "split" : "purpose"); return; }
      const o = orderFromText(t) ?? (w.settings.fallback === "ask" ? null : w.settings.fallback);
      if (o) { reorganise(o, t); return; }
      want.current = "[data-action=reorganise]";
      set({ asked: t, askWhich: true });
      setAnnounce("Atlas asks which order. The orders are under Reorganise in the prompt box.");
    },
    onMerge: (v) => {
      setW((x) => {
        if (!x.order) return { ...x, merge: v };
        const custom = x.custom && (v ? x.custom.filter((id) => id !== REPEAT.drop) : move(x.custom, REPEAT.drop, x.custom.indexOf(REPEAT.keep) + 1));
        return { ...x, merge: v, custom, moved: x.moved.filter((id) => id !== REPEAT.drop), accepted: false, past: [...x.past, stepOf(x, v ? "merge repeats" : "unmerge repeats")] };
      });
      setAnnounce(v ? `Merged ¶${REPEAT.drop} into ¶${REPEAT.keep}: 13 points from 14, both texts kept.` : `¶${REPEAT.keep} and ¶${REPEAT.drop} are separate again: 14 points.`);
    },
    onMove: (id, to, how) => {
      const ids = idsOf(w);
      if (ids.indexOf(id) === to) return;
      want.current = `[data-move="${id}"]`;
      set({ custom: move(ids, id, to), moved: w.moved.includes(id) ? w.moved : [...w.moved, id], past: [...w.past, stepOf(w, `move ¶${id}`)] });
      setAnnounce(`Moved ¶${id} ${HOW[how] || `to place ${to + 1}`}. It's now ${to + 1} of ${ids.length}.`);
    },
    onCompare: () => { set({ compare: !w.compare }); setAnnounce(w.compare ? "Showing the new version." : "Comparing outlines: as pasted on the left, the new order on the right."); },
    onAccept: () => {
      want.current = "[data-accepted]";
      set({ accepted: true, compare: false, past: [...w.past, stepOf(w, "accept")] });
      setAnnounce(`Accepted. Your notes use this order now. ${check(w)}`);
    },
    onUndo: () => {
      const last = w.past[w.past.length - 1];
      if (!last) return;
      const { label, ...rest } = last;
      want.current = rest.order ? (rest.accepted ? "[data-accepted]" : "[data-action=accept]") : "[data-answer]";
      setW({ ...w, ...rest, compare: false, askWhich: false, asked: rest.order ? w.asked : null, past: w.past.slice(0, -1) });
      setAnnounce(`Undid: ${label}. ${rest.order ? `Back to ${orderInfo(rest.order).done}.` : "Back to the notes as pasted."}`);
    },
    onCodeOrder: (o) => {
      want.current = "[data-answer]";
      set({ code: { ...w.code, order: o, applied: false } });
      setAnnounce(`${o === "split" ? "Split into two files" : "Grouped by purpose"}. ${codeCheck(o)}`);
    },
    onCodeApply: () => { want.current = "[data-applied]"; set({ code: { ...w.code, applied: true } }); setAnnounce(`Applied to ${w.code.order === "split" ? "pricing.py and support.py" : FILE}.`); },
    onCodeUndo: () => { want.current = "[data-action=code-apply]"; set({ code: { ...w.code, applied: false } }); setAnnounce(`Undone. ${FILE} is back as it was.`); },
    onCodeCompare: () => { set({ code: { ...w.code, compare: !w.code.compare } }); setAnnounce(w.code.compare ? "Showing the diff." : "Comparing outlines of the file, before and after."); },
  };

  const ids = idsOf(w);
  const signal = {
    type: "restructure",
    state: stateOf(w),
    scene: w.scene,
    request: w.scene === "code" ? { asked: "group related functions; don't change code", order: w.code.order } : { asked: w.asked, order: w.order, asked_which: w.askWhich },
    notes: w.scene === "notes" ? {
      points_in: POINTS.length,
      points_out: ids.length,
      order: w.order ? ids.map((id, i) => ({ position: i + 1, point: `¶${id}`, moved_by_you: w.moved.includes(id) })) : "as pasted",
      merged: w.order && w.merge ? [{ kept: `¶${REPEAT.keep}`, folded_in: `¶${REPEAT.drop}`, both_texts_kept: true }] : [],
      added_headings: w.order === "sections" ? SECTIONS.map((s) => s.title) : [],
      words_changed: 0,
      check: check(w),
      view: w.compare ? "compare_outlines" : "new_version",
      accepted: w.accepted,
      undo: w.past.length ? w.past[w.past.length - 1].label : null,
    } : null,
    code: w.scene === "code" ? {
      file: FILE,
      functions: FNS.length,
      files_after: w.code.order === "split" ? SPLIT.files.map((f) => f.name) : [FILE],
      lines_changed: 0,
      lines_added: w.code.order === "split" ? [SPLIT.added] : [],
      tests: "14 passed, before and after",
      view: w.code.compare ? "compare_outlines" : "diff",
      applied: w.code.applied,
    } : null,
    settings: { order_when_not_named: w.settings.fallback, show_moved_from: w.settings.markers, merge_repeats: w.merge, add_drop_or_reword: "never" },
    shared: { channel: "#northwind-renewal", viewer: "Jordan Lee", can_reorder_notes: false, view: { original_order: w.shared.original, only_mine: w.shared.mine } },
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
        {place === "Chat" && <RestructureChat w={w} a={a} />}
        {place === "Shared UI" && (
          <RestructureShared w={w}
            onOriginal={() => { set({ shared: { ...w.shared, original: !w.shared.original } }); setAnnounce(w.shared.original ? "Showing Maya's new order." : "Showing the order Maya wrote them in. Her notes are unchanged."); }}
            onMine={() => { set({ shared: { ...w.shared, mine: !w.shared.mine } }); setAnnounce(w.shared.mine ? "Showing everyone's points." : "Showing only your points."); }} />
        )}
        {place === "Settings panel" && (
          <RestructureSettings w={w} onMerge={a.onMerge} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.fallback) setAnnounce(p.fallback === "ask" ? "Atlas will ask which order when you don't say." : `When you don't say, Atlas reorganises ${orderInfo(p.fallback).done}.`);
            if (p.markers !== undefined) setAnnounce(p.markers ? "Each point shows where it came from." : "Moved-from markers hidden. The check line still shows.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="restructure" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
