"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SavedStylesChat, SavedStylesSettings, SavedStylesShared, type Acts } from "./SavedStyles";
import { ASKS, SAMPLES, START, TEAM, styleName, type Rule, type World } from "./model";

// Saved Styles' live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for client emails. The style
// menu in the prompt box lists her styles, the team's (Priya's Support replies) and the built-in ones
// (Normal, Concise, Formal, Explanatory), as Claude's does. Create & edit styles takes her two past
// emails, pasted or uploaded; Atlas drafts "Maya's client emails" as four plain rules (lead with the
// decision, short paragraphs, no exclamation marks, sign off "Best, Maya"), each saying where it saw
// it, with a before and after on a sample that changes as she edits the rules. Saved, it's on for the
// chat; each answer says "Style: Maya's client emails", and that line opens rename, default, share
// with the team and edit rules. Off for the next message sends one without it. Shared UI: the team's
// styles as Jordan sees them; only Maya edits hers, and he can use it or make his own copy. Settings
// panel: default style, sharing, the mark on answers, and project instructions first. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Style menu", "Creating from samples", "Reviewing the draft", "Style in use", "Off for one message", "Shared with team"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => {
  if (w.scene === "menu") return "Style menu";
  if (w.scene === "create") return "Creating from samples";
  if (w.scene === "review") return "Reviewing the draft";
  if (w.offOnce || w.turns[w.turns.length - 1]?.style === "off") return "Off for one message";
  return w.shared ? "Shared with team" : "Style in use";
};

export function SavedStylesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [nonce, setNonce] = useState(0);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Pick<World, "name" | "rules">>({ name: START.name, rules: START.rules });
  const own = useRef(0);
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

  // a state as it first appears: the settings carry over
  const saved = (p: Partial<World>): World => ({
    ...START, scene: "chat", saved: true, active: "mine", samples: SAMPLES, turns: [{ ask: ASKS[0], style: "mine" }], settings: w.settings, ...p,
  });
  const chip = (s: string) => {
    setNonce((n) => n + 1);
    const settings = { ...w.settings, defaultStyle: w.settings.defaultStyle === "mine" ? "normal" as const : w.settings.defaultStyle };
    if (s === "Style menu") setW({ ...START, menu: true, settings });
    if (s === "Creating from samples") setW({ ...START, scene: "create", samples: [SAMPLES[0]], settings });
    if (s === "Reviewing the draft") setW({ ...START, scene: "review", samples: SAMPLES, settings });
    if (s === "Style in use") setW(saved({}));
    if (s === "Off for one message") setW(saved({ offOnce: true }));
    if (s === "Shared with team") setW(saved({ shared: true }));
  };

  const a: Acts = {
    onMenu: (o) => set({ menu: o }),
    onPick: (s) => {
      set({ active: s, menu: false, offOnce: s === "normal" ? false : w.offOnce });
      setAnnounce(`Style: ${styleName(s, w)}. It stays on for this chat.`);
    },
    onOffOnce: (v) => {
      if (!v) want.current = "[data-composer]";
      set({ offOnce: v, menu: false });
      setAnnounce(v ? `Your next message goes without a style. ${styleName(w.active, w)} comes back after it.` : `${styleName(w.active, w)} stays on.`);
    },
    onCreate: () => {
      before.current = { name: w.name, rules: w.rules };
      want.current = "[data-editor-title]";
      set(w.saved ? { scene: "review", editing: true, menu: false } : { scene: "create", menu: false });
      setAnnounce(w.saved ? `Editing ${w.name}.` : "Create a style: add samples of your writing.");
    },
    onAddSample: (t) => {
      const samples = [...w.samples, t];
      want.current = samples.length < SAMPLES.length ? "[data-paste]" : '[data-action="draft"]';
      set({ samples });
      setAnnounce(`Sample added. ${samples.length} sample${samples.length > 1 ? "s" : ""}.`);
    },
    onRemoveSample: (i) => { want.current = "[data-paste]"; set({ samples: w.samples.filter((_, k) => k !== i) }); setAnnounce("Sample removed."); },
    onDraft: () => {
      want.current = "[data-editor-title]";
      set({ scene: "review" });
      setAnnounce(`Atlas drafted ${w.rules.length} rules from ${w.samples.length} email${w.samples.length > 1 ? "s" : ""}, with a before and after on a sample.`);
    },
    onName: (v) => set({ name: v }),
    onRule: (i, text) => set({ rules: w.rules.map((r, k) => (k === i ? { ...r, text } : r)) }),
    onRemoveRule: (i) => {
      want.current = "[data-new-rule]";
      set({ rules: w.rules.filter((_, k) => k !== i) });
      setAnnounce(`Removed "${w.rules[i].text}". The preview is updated.`);
    },
    onAddRule: (text) => {
      own.current += 1;
      set({ rules: [...w.rules, { id: `own-${own.current}` as Rule["id"], text }] });
      setAnnounce(`Added "${text}".`);
    },
    onSave: () => {
      want.current = "[data-composer]";
      if (w.editing) { set({ scene: "chat", editing: false }); setAnnounce(`Saved changes to ${w.name}. Answers from now on follow them.`); return; }
      set({ scene: "chat", saved: true, active: "mine", turns: [] });
      setAnnounce(`Saved ${w.name}. It's on for this chat.`);
    },
    onBack: () => { want.current = "[data-paste]"; set({ scene: "create" }); setAnnounce("Back to samples."); },
    onCancel: () => {
      want.current = '[data-action="style-menu"]';
      set({ scene: w.saved ? "chat" : "menu", editing: false, ...(w.saved ? before.current : {}) });
      setAnnounce(w.saved ? "Closed without saving. The style is unchanged." : "Closed without saving a style.");
    },
    onSend: (text) => {
      const style = w.offOnce ? "off" as const : w.active;
      want.current = "[data-answer]";
      set({ turns: [...w.turns, { ask: text, style }], offOnce: false, menu: false });
      setAnnounce(style === "off" ? `Atlas answered without a style. ${styleName(w.active, w)} is back on for your next message.` : `Atlas answered. Style: ${styleName(style, w)}.`);
    },
    onRename: (v) => { set({ name: v }); setAnnounce(`Renamed to ${v}.`); },
    onDefault: (v) => { set({ settings: { ...w.settings, defaultStyle: v ? "mine" : "normal" } }); setAnnounce(v ? `${w.name} is the default for new chats.` : "Normal is the default for new chats."); },
    onShare: (v) => { set({ shared: v }); setAnnounce(v ? `Shared with ${TEAM.name}. They can use it; only you edit it.` : `${w.name} is private again.`); },
  };

  const last = w.turns[w.turns.length - 1];
  const signal = {
    type: "saved-styles",
    state: stateOf(w),
    active_style: styleName(w.active, w),
    next_message: w.offOnce ? "no style, this message only" : styleName(w.active, w),
    style: {
      name: w.name,
      status: w.saved ? (w.editing ? "editing" : "saved") : w.scene === "review" ? "draft" : "not created",
      from_samples: w.samples.length,
      rules: w.rules.map((r) => r.text),
      default_for_new_chats: w.settings.defaultStyle === "mine",
      shared_with: w.shared ? TEAM.name : null,
      editable_by: ["Maya Chen"],
    },
    last_answer: last ? { style: styleName(last.style, w), marked: w.settings.mark } : null,
    menu: { open: w.menu, groups: [...(w.saved ? ["Your styles"] : []), TEAM.name, "Built-in"] },
    shared: { viewer: "Jordan Lee", sees_mayas_style: w.saved && w.shared, can_edit: false, using_it: w.team.used, own_copy: w.team.copied ? "Jordan's client emails" : null },
    settings: { default_style: styleName(w.settings.defaultStyle, w), mark_answers: w.settings.mark, order: ["project instructions (AGENTS.md)", "your style"] },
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
        {place === "Chat" && <SavedStylesChat key={`${nonce}-${w.scene}-${w.turns.length}`} w={w} a={a} />}
        {place === "Shared UI" && (
          <SavedStylesShared w={w}
            onUse={() => { want.current = "[data-team-used]"; setW((x) => ({ ...x, team: { ...x.team, used: !x.team.used } })); setAnnounce(w.team.used ? `${w.name} is off in your chats.` : `${w.name} is on in your chats.`); }}
            onCopy={() => { want.current = "[data-team-copied]"; setW((x) => ({ ...x, team: { ...x.team, copied: true } })); setAnnounce("Copied to your styles as Jordan's client emails, signing off Best, Jordan."); }} />
        )}
        {place === "Settings panel" && (
          <SavedStylesSettings w={w}
            onDefault={(s) => { set({ settings: { ...w.settings, defaultStyle: s } }); setAnnounce(`${styleName(s, w)} is the default for new chats and tasks.`); }}
            onShare={a.onShare}
            onMark={(v) => { set({ settings: { ...w.settings, mark: v } }); setAnnounce(v ? "Answers say which style they used." : "Answers no longer say which style they used."); }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="saved-styles" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
