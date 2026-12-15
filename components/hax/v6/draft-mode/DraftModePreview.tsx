"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { DraftModeChat, DraftModeSettings, DraftModeShared, type Acts } from "./DraftMode";
import {
  CHANNEL, DIRECTIONS, FIRST, REVISED, SECTIONS, START, STEER, cut, direct, move, steer, words, wordsLabel, type Draft, type World,
} from "./model";

// Draft Mode's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for the Northwind renewal
// proposal; because it will run long, Atlas first shows an outline marked Draft 1: six headings with
// one-line notes and grey bars where the text will go. She moves or cuts sections from their menus,
// changes the direction from a menu on the draft (lead with the two-year offer, one page for the CFO,
// more formal), or says what to change in a message; each change makes a new draft, with Undo. Write it
// out produces the full proposal section for section in the approved order, with Stop while it writes.
// The prompt box's menu writes a long reply straight away instead. Shared UI: #deals, where Jordan
// checks the direction or suggests a change; only Maya writes it out. Settings panel: draft first for
// long replies, pages (a wireframe) and code changes (the approach). Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Draft", "Draft revised", "Writing", "Written out"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.phase === "asking" ? "Asking" : w.phase === "draft" ? (w.draft.version > 1 ? "Draft revised" : "Draft") : w.phase === "writing" ? "Writing" : "Written out";
const STEP_MS = 1500;

export function DraftModePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [reset, setReset] = useState(0);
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

  // writing it out: one section at a time, in the approved order, until it's done or stopped
  useEffect(() => {
    if (w.phase !== "writing" || w.stopped) return;
    const n = w.draft.sections.length;
    const id = window.setTimeout(() => {
      setW((x) => {
        if (x.phase !== "writing" || x.stopped) return x;
        const k = x.written + 1;
        return k >= x.draft.sections.length ? { ...x, phase: "written", written: x.draft.sections.length } : { ...x, written: k };
      });
      if (w.written + 1 >= n) setAnnounce(`Atlas finished the proposal: ${n} sections${w.drafted ? `, following draft ${w.draft.version}` : ""}.`);
    }, STEP_MS);
    return () => window.clearTimeout(id);
  }, [w.phase, w.stopped, w.written, w.draft, w.drafted]);

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared, draftNow: w.settings.draftFirst };
    const revised: World = { ...base, drafted: true, draft: REVISED, said: STEER };
    if (s === "Asking") setW(base);
    else if (s === "Draft") setW({ ...base, phase: "draft", drafted: true, draft: FIRST });
    else if (s === "Draft revised") setW({ ...revised, phase: "draft", prev: FIRST });
    else if (s === "Writing") setW({ ...revised, phase: "writing", written: 2 });
    else setW({ ...revised, phase: "written", written: REVISED.sections.length });
    setReset((r) => r + 1);
  };

  const revise = (d: Draft, focus: string) => {
    want.current = focus;
    set({ draft: d, prev: w.draft });
    setAnnounce(`Draft ${d.version}: ${d.changes.join(". ")}. ${d.sections.length} sections, ${wordsLabel(d.sections)}.`);
  };

  const a: Acts = {
    onSend: (text) => {
      if (w.phase === "asking") {
        if (w.draftNow) {
          want.current = "[data-draft]";
          set({ phase: "draft", drafted: true, draft: FIRST, prev: null });
          setAnnounce(`Atlas proposed an outline, draft 1: ${FIRST.sections.length} sections, ${wordsLabel(FIRST.sections)}. Nothing is written yet.`);
        } else {
          want.current = "[data-final]";
          set({ phase: "writing", drafted: false, draft: FIRST, written: 0, stopped: false });
          setAnnounce("Atlas is writing the proposal straight away, with no outline first.");
        }
        return;
      }
      if (w.phase === "draft") {
        const d = steer(w.draft, text);
        want.current = "[data-changes]";
        set({ draft: d, prev: w.draft, said: text });
        setAnnounce(`Draft ${d.version}: ${d.changes.join(". ")}.`);
        return;
      }
      setAnnounce("Sent.");
    },
    onDraftNow: (v) => { set({ draftNow: v }); setAnnounce(v ? "Outline first: Atlas shows the sections before writing." : "Write straight away, for this message."); },
    onMove: (id, by) => revise(move(w.draft, id, by), `[data-section-menu="${id}"]`),
    onCut: (id) => revise(cut(w.draft, id), "[data-changes]"),
    onDirect: (dir) => revise(direct(w.draft, dir), "[data-changes]"),
    onUndo: () => {
      if (!w.prev) return;
      want.current = "[data-draft]";
      set({ draft: w.prev, prev: null });
      setAnnounce(`Undone. Back to draft ${w.prev.version}: ${w.prev.sections.length} sections.`);
    },
    onWrite: () => {
      want.current = "[data-final]";
      set({ phase: "writing", written: 0, stopped: false });
      setAnnounce(`Writing it out from draft ${w.draft.version}: ${w.draft.sections.length} sections, in this order.`);
    },
    onStop: () => {
      want.current = "[data-action=continue]";
      set({ stopped: true });
      setAnnounce(`Stopped after ${w.written} of ${w.draft.sections.length} sections. What's written is kept.`);
    },
    onContinue: () => { want.current = "[data-final]"; set({ stopped: false }); setAnnounce("Writing the rest."); },
  };

  const sections = w.draft.sections.map((id, i) => ({ n: i + 1, id, title: SECTIONS[id].title, words: SECTIONS[id].words }));
  const signal = {
    type: "draft-mode",
    state: stateOf(w),
    draft_first: { setting: w.settings.draftFirst, this_request: w.draftNow },
    draft: w.drafted ? {
      version: w.draft.version,
      fidelity: "outline: headings, one-line notes, grey bars for the text",
      approved: w.phase === "writing" || w.phase === "written",
      sections,
      estimated_words: words(w.draft.sections),
      tone: w.draft.tone,
      last_changes: w.draft.changes,
      steered_by: w.draft.steer ? "message" : w.draft.changes.length ? "menu" : null,
      can_undo: !!w.prev,
      directions: DIRECTIONS.map((d) => d.id),
    } : null,
    full_version: w.phase === "writing" || w.phase === "written" ? {
      follows_draft: w.drafted ? w.draft.version : null,
      sections_written: w.phase === "written" ? w.draft.sections.length : w.written,
      of: w.draft.sections.length,
      maps_to_draft: w.drafted ? "one to one, same order" : "no draft",
      stopped: w.stopped,
    } : null,
    settings: { outline_long_replies: w.settings.draftFirst, wireframe_pages_first: w.settings.wireframe, approach_before_code: w.settings.approach, full_version_follows_draft: "always" },
    shared: { channel: CHANNEL, viewer: "Jordan Lee", can_write_it_out: false, said_direction_ok: w.shared.approved, suggestion: w.shared.suggestion },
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
        {place === "Chat" && <DraftModeChat key={reset} w={w} a={a} />}
        {place === "Shared UI" && (
          <DraftModeShared w={w}
            onApprove={() => { want.current = "[data-shared-done]"; set({ shared: { ...w.shared, approved: true } }); setAnnounce("You told Maya the direction looks right."); }}
            onSuggest={(t) => { want.current = "[data-shared-done]"; set({ shared: { ...w.shared, suggestion: t } }); setAnnounce(`Suggestion sent to Maya: ${t}.`); }} />
        )}
        {place === "Settings panel" && (
          <DraftModeSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p }, ...(p.draftFirst !== undefined && w.phase === "asking" ? { draftNow: p.draftFirst } : {}) });
            if (p.draftFirst !== undefined) setAnnounce(p.draftFirst ? "Long replies start as an outline." : "Long replies are written straight away.");
            if (p.wireframe !== undefined) setAnnounce(p.wireframe ? "Pages and apps start as a wireframe." : "Pages and apps are built straight away.");
            if (p.approach !== undefined) setAnnounce(p.approach ? "Code changes start with the approach." : "Code changes start straight away.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="draft-mode" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
