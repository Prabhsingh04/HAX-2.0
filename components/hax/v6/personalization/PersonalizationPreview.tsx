"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { PersonalizationChat, PersonalizationSettings, PersonalizationShared, tablesOn, type Acts, type SettingsActs } from "./Personalization";
import { CHANNEL, EVIDENCE, START, TABLES, type World } from "./model";

// Personalization's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for Q4 renewals, then for a
// table, for the third time this week. Under the table Atlas offers once: "Show numbers as a table by
// default?", with Why? (the three chats, linked), the rule it would add, and Yes / Not now / Don't
// suggest this. Yes shows "Preference saved" with Undo and Manage, and the next answer is a table that
// says it came from her preferences, with "Show as text this time". Shared UI: #renewals, where only
// the channel owner can make tables the channel's default. Settings panel: suggest and use switches,
// and each learned preference with where it came from, on/off, Edit and Delete. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Noticed", "Why this", "Saved", "Used next time", "Not now", "Don't suggest", "Suggestions off"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.settings.suggest && w.decision === null ? "Suggestions off"
    : w.decision === "yes" ? (w.scene === "next" ? "Used next time" : "Saved")
    : w.decision === "later" ? "Not now" : w.decision === "never" ? "Don't suggest"
    : w.why ? "Why this" : "Noticed";
const withTables = (w: World) => (w.prefs.some((p) => p.id === TABLES.id) ? w.prefs : [TABLES, ...w.prefs]);
const withoutTables = (w: World) => w.prefs.filter((p) => p.id !== TABLES.id);

export function PersonalizationPreview({ name }: { name: string }) {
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

  const chip = (s: string) => {
    const base: World = { ...START, shared: w.shared, settings: { ...w.settings, suggest: true }, prefs: withoutTables(w) };
    const saved: World = { ...base, decision: "yes", prefs: [TABLES, ...base.prefs] };
    const next: Record<State, World> = {
      "Noticed": base,
      "Why this": { ...base, why: true },
      "Saved": saved,
      "Used next time": { ...saved, scene: "next" },
      "Not now": { ...base, decision: "later" },
      "Don't suggest": { ...base, decision: "never" },
      "Suggestions off": { ...base, settings: { ...base.settings, suggest: false } },
    };
    setW(next[s as State]);
  };

  const a: Acts = {
    onDecide: (d) => {
      want.current = "[data-decided]";
      if (d === "yes") { set({ decision: d, why: false, prefs: withTables(w) }); setAnnounce("Preference saved: numbers show as a table from now on. Undo, or manage it in Settings."); return; }
      set({ decision: d, why: false });
      setAnnounce(d === "later" ? "Not now. Nothing was saved." : "Atlas won't suggest this again. Nothing was saved.");
    },
    onUndo: () => {
      want.current = w.settings.suggest ? "[data-offer]" : "[data-composer]";
      set({ decision: null, prefs: withoutTables(w), oneOff: false });
      setAnnounce("Undone. Nothing is saved. The suggestion is back.");
    },
    onWhy: (open) => set({ why: open }),
    onOpenChat: (chat) => { set({ why: false }); want.current = "[data-action=why]"; setAnnounce(`Would open the chat “${chat}”. Simulated.`); },
    onManage: () => {
      want.current = w.prefs.some((p) => p.id === TABLES.id) ? `[data-pref=${TABLES.id}]` : "[data-prefs-list]";
      setPlace("Settings panel");
      setAnnounce("Settings panel: learned preferences.");
    },
    onSend: (text) => {
      want.current = "[data-answer]";
      const nw = { ...w, scene: "next" as const, nextAsk: text, oneOff: false };
      setW(nw);
      setAnnounce(tablesOn(nw) ? "Atlas answered with a table, from your preferences." : "Atlas answered as text.");
    },
    onOneOff: () => { want.current = "[data-answer]"; set({ oneOff: true }); setAnnounce("Shown as text this time. Your preference is still on."); },
  };

  const s: SettingsActs = {
    onSet: (p) => {
      set({ settings: { ...w.settings, ...p } });
      if (p.suggest !== undefined) setAnnounce(p.suggest ? "Atlas can suggest preferences again." : "Atlas won't suggest preferences. Saved ones still apply.");
      if (p.use !== undefined) setAnnounce(p.use ? "Saved preferences are used in replies." : "Replies ignore saved preferences. They stay saved.");
    },
    onToggle: (id, on) => {
      const p = w.prefs.find((x) => x.id === id)!;
      set({ prefs: w.prefs.map((x) => (x.id === id ? { ...x, on } : x)) });
      setAnnounce(`${p.text}: ${on ? "on" : "off"}.`);
    },
    onEdit: (id, text) => {
      want.current = `[data-pref=${id}]`;
      set({ prefs: w.prefs.map((x) => (x.id === id ? { ...x, text, from: x.from.endsWith("edited by you") ? x.from : `${x.from} · edited by you` } : x)) });
      setAnnounce(`Preference changed to: ${text}.`);
    },
    onDelete: (id) => {
      const p = w.prefs.find((x) => x.id === id)!;
      want.current = "[data-prefs-list]";
      set({ prefs: w.prefs.filter((x) => x.id !== id) });
      setAnnounce(`Deleted: ${p.text}.`);
    },
    onAllow: () => { want.current = "[data-prefs-list]"; set({ decision: "later" }); setAnnounce("Atlas may suggest tables by default again."); },
  };

  const signal = {
    type: "personalization",
    state: stateOf(w),
    noticed: { habit: "asks for numbers as a table", times: EVIDENCE.length, chats: EVIDENCE.map((e) => `${e.chat} (${e.when})`) },
    suggestion: !w.settings.suggest && w.decision === null ? "not shown: suggestions are off"
      : w.decision === null ? { shown: "once, under the answer", why_open: w.why, would_add: TABLES.text, choices: ["yes", "not_now", "dont_suggest"] }
      : { answer: { yes: "yes", later: "not_now", never: "dont_suggest" }[w.decision], undo: true },
    applied_without_yes: false,
    next_reply: w.scene === "next" ? { format: tablesOn(w) ? "table, from preferences" : "text", text_this_time: w.oneOff } : null,
    preferences: w.prefs.map((p) => ({ text: p.text, from: p.from, on: p.on })),
    hidden_suggestions: w.decision === "never" ? ["tables by default"] : [],
    settings: { suggest_preferences: w.settings.suggest, use_saved_preferences: w.settings.use },
    shared: { channel: CHANNEL.name, viewer: `${CHANNEL.viewer} (owner)`, channel_default: w.shared.decision === "yes" ? "tables" : null, suggestion: w.shared.decision ?? "shown", personal_preferences_used: false },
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
        {place === "Chat" && <PersonalizationChat w={w} a={a} />}
        {place === "Shared UI" && (
          <PersonalizationShared w={w}
            onDecide={(d) => { want.current = "[data-shared-decided]"; set({ shared: { decision: d } }); setAnnounce(d === "yes" ? `Tables are now the default in ${CHANNEL.name}.` : `Not now. Nothing changed in ${CHANNEL.name}.`); }}
            onUndo={() => { want.current = "[data-shared-offer]"; set({ shared: { decision: null } }); setAnnounce("Undone. The channel has no default."); }} />
        )}
        {place === "Settings panel" && <PersonalizationSettings w={w} s={s} />}
        {place === "State signal" && (
          <pre data-pattern="personalization" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
