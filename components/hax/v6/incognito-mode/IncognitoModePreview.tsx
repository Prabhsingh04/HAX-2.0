"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { IncognitoModeChat, IncognitoModeSettings, IncognitoModeShared, type Acts } from "./IncognitoMode";
import { ASK, FOLLOW_DRIVE, FOLLOW_MEMORY, SAFETY_DAYS, START, keptLine, retentionLabel, type Turn, type TurnKind, type World } from "./model";

// Incognito Mode's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for a note to her manager
// asking for a raise, the kind of chat she'd rather not keep. The Incognito toggle sits at the top of a
// new chat, as ChatGPT's Temporary Chat and Claude's incognito chat do; once on, a dark marker sits on
// the header and the prompt box, and one line under the box says what's kept and for how long. Atlas
// doesn't use or save memories (the same ask in a normal chat uses one), Google Drive asks again, an
// ongoing normal chat can't switch over, and leaving warns "This chat won't be saved" with Copy; after
// that it isn't in History. In the Acme workspace, the admin's retention policy still applies and the
// chat says so. Shared UI: the Acme admin's data controls and what members see. Settings panel: what an
// incognito chat keeps, the leave warning, connected apps, memory. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["New chat", "Incognito on", "Incognito chat", "App asks again", "Memory off", "Normal chat", "Leaving", "Gone from history", "Workspace policy"] as const;
type State = (typeof STATES)[number];

const stateOf = (w: World): State => {
  const last = w.turns[w.turns.length - 1]?.kind;
  if (w.leaving) return "Leaving";
  if (w.phase === "left") return "Gone from history";
  if (w.workspace) return "Workspace policy";
  if (!w.incognito) return w.phase === "chat" ? "Normal chat" : "New chat";
  if (w.phase === "new") return "Incognito on";
  if (last === "drive") return "App asks again";
  if (last === "memory") return "Memory off";
  return "Incognito chat";
};

const kindOf = (text: string): TurnKind => (/remember/i.test(text) ? "memory" : /drive|q4|numbers/i.test(text) ? "drive" : "other");

export function IncognitoModePreview({ name }: { name: string }) {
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

  // a state as it first appears: settings and the admin's controls carry over
  const base: World = { ...START, settings: w.settings, admin: w.admin };
  const ask: Turn = { kind: "ask", text: ASK };
  const driveTurn = (s: World["settings"]): Pick<World, "drive"> => ({ drive: s.apps === "off" ? "off" : "asking" });
  const chip = (s: State) => {
    const inc = { ...base, incognito: true };
    if (s === "New chat") setW(base);
    else if (s === "Incognito on") setW(inc);
    else if (s === "Incognito chat") setW({ ...inc, phase: "chat", turns: [ask] });
    else if (s === "App asks again") setW({ ...inc, phase: "chat", turns: [ask, { kind: "drive", text: FOLLOW_DRIVE }], ...driveTurn(w.settings) });
    else if (s === "Memory off") setW({ ...inc, phase: "chat", turns: [ask, { kind: "memory", text: FOLLOW_MEMORY }] });
    else if (s === "Normal chat") setW({ ...base, phase: "chat", turns: [ask] });
    else if (s === "Leaving") setW({ ...inc, phase: "chat", turns: [ask], leaving: true });
    else if (s === "Gone from history") setW({ ...base, phase: "left" });
    else setW({ ...base, workspace: true, incognito: w.admin.allowed });
  };

  const leave = () => {
    want.current = "[data-left]";
    setW({ ...START, settings: w.settings, admin: w.admin, workspace: w.workspace, phase: "left" });
    setAnnounce(`Incognito chat closed. It isn't in your history. ${w.workspace ? `Acme keeps it for ${retentionLabel(w.admin.retention)}.` : `Atlas deletes its copy after ${SAFETY_DAYS} days.`}`);
  };

  const a: Acts = {
    onToggle: () => {
      const on = !w.incognito;
      set({ incognito: on });
      setAnnounce(on ? `Incognito on. ${keptLine({ ...w, incognito: true })}` : "Incognito off. This chat will be saved to your history.");
    },
    onSend: (text) => {
      if (!text.trim()) return;
      want.current = "[data-answer]";
      if (w.phase !== "chat") {
        setW({ ...w, phase: "chat", turns: [{ kind: "ask", text }], drive: "none", leaving: false, copied: false });
        setAnnounce(w.incognito ? "Atlas answered without using memory. This chat won't be saved." : `Atlas answered${w.settings.memory ? " using 1 memory" : ""}. Saved to your history.`);
        return;
      }
      const kind = w.incognito ? kindOf(text) : "other";
      const turns = [...w.turns, { kind, text }];
      if (kind === "drive") {
        const d = driveTurn(w.settings);
        set({ turns, ...d });
        setAnnounce(d.drive === "off" ? "Connected apps are off in incognito chats. Atlas asks you to paste the numbers." : "Atlas asks to read Google Drive for this chat only.");
      } else if (kind === "memory") {
        set({ turns });
        setAnnounce("Atlas can't save memories in an incognito chat. Nothing was saved.");
      } else {
        set({ turns });
        setAnnounce("Atlas updated the note.");
      }
    },
    onDrive: (allow) => {
      want.current = "[data-answer]";
      set({ drive: allow ? "allowed" : "declined" });
      setAnnounce(allow ? "Google Drive allowed for this chat only. Atlas added your Q4 numbers." : "Google Drive not allowed. Atlas didn't open it.");
    },
    onNewChat: () => {
      if (w.incognito && w.phase === "chat") {
        if (w.settings.warnLeave) { set({ leaving: true }); setAnnounce("This chat won't be saved. Copy anything you need first."); return; }
        leave();
        return;
      }
      want.current = "[data-composer]";
      setW({ ...START, settings: w.settings, admin: w.admin, workspace: w.workspace });
      setAnnounce("New chat.");
    },
    onStay: () => { if (w.leaving) { set({ leaving: false }); setAnnounce("Stayed in the incognito chat."); } },
    onCopy: () => {
      navigator.clipboard?.writeText(w.turns.map((t) => t.text).join("\n\n")).catch(() => {});
      set({ copied: true });
      setAnnounce("Chat copied.");
    },
    onLeave: leave,
    onStartIncognito: () => {
      want.current = "[data-composer]";
      setW({ ...START, settings: w.settings, admin: w.admin, workspace: w.workspace, incognito: !(w.workspace && !w.admin.allowed) });
      setAnnounce("New incognito chat. Your normal chat is still in History.");
    },
  };

  const last = w.turns[w.turns.length - 1]?.kind;
  const kept = w.incognito || w.phase === "left";
  const signal = {
    type: "incognito-mode",
    state: stateOf(w),
    account: w.workspace ? "Acme workspace" : "personal",
    chat: {
      incognito: w.incognito,
      phase: w.phase === "new" ? "new_chat" : w.phase === "left" ? "left_incognito_chat" : "ongoing",
      turns: w.turns.length,
      marker: w.incognito ? ["header", "prompt_box", "kept_line"] : [],
      kept_line: w.incognito ? keptLine(w) : null,
      can_turn_on_incognito: w.phase !== "chat" && !(w.workspace && !w.admin.allowed),
    },
    kept: kept
      ? { in_history: false, uses_memory: false, creates_memory: false, used_for_training: false, retention: w.workspace ? `Acme policy: ${retentionLabel(w.admin.retention)}` : `${SAFETY_DAYS} days for safety, then deleted` }
      : { in_history: true, uses_memory: w.settings.memory },
    connected_apps: w.incognito
      ? { google_drive: w.drive === "none" ? (w.settings.apps === "off" ? "off" : "ask_when_needed") : w.drive, saved_permission_used: false }
      : { google_drive: "saved_permission" },
    memory_request: w.incognito && last === "memory" ? { saved: false, reason: "incognito chat" } : null,
    leaving: w.leaving ? { warning: "This chat won't be saved", copied: w.copied } : null,
    settings: { warn_before_leaving: w.settings.warnLeave, connected_apps_in_incognito: w.settings.apps === "ask" ? "ask each time" : "don't use", memory_in_normal_chats: w.settings.memory },
    admin: { by: "Jordan Lee", incognito_allowed: w.admin.allowed, retention: retentionLabel(w.admin.retention), applies_to_incognito: true, admins_can_open_in_product: false },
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
        {place === "Chat" && <IncognitoModeChat key={`${w.phase}-${w.workspace}`} w={w} a={a} />}
        {place === "Shared UI" && (
          <IncognitoModeShared w={w} onSet={(p) => {
            set({ admin: { ...w.admin, ...p }, ...(p.allowed === false && w.workspace && w.phase !== "chat" ? { incognito: false } : {}) });
            if (p.allowed !== undefined) setAnnounce(p.allowed ? "Incognito chats allowed in the Acme workspace." : "Incognito chats turned off for Acme members.");
            if (p.retention) setAnnounce(`Workspace chats, incognito ones too, are kept ${retentionLabel(p.retention)}.`);
          }} />
        )}
        {place === "Settings panel" && (
          <IncognitoModeSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.warnLeave !== undefined) setAnnounce(p.warnLeave ? "You'll be warned before leaving an incognito chat." : "Leaving an incognito chat closes it right away.");
            if (p.apps) setAnnounce(p.apps === "ask" ? "Connected apps ask each time in incognito chats." : "Connected apps aren't used in incognito chats.");
            if (p.memory !== undefined) setAnnounce(p.memory ? "Normal chats use memory. Incognito chats still don't." : "Memory off in normal chats too.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="incognito-mode" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
