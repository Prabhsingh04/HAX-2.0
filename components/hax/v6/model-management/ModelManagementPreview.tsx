"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ModelManagementChat, ModelManagementSettings, ModelManagementShared, type AdminActs, type MemberActs } from "./ModelManagement";
import {
  ADMIN, CODEX_PROJECTS, MOVE_DAY, NEXT, RESETS, RETIRES, START, TEAMS, TEST_DAY, canUse, capReached, effective, modelOf, money, teamOf,
  type ModelId, type World,
} from "./model";

// Model Management's live preview on v6 (shadcn/ui). Settings panel: Priya Shah, the workspace admin,
// runs Atlas's models the way the ChatGPT Enterprise and Claude Team / Enterprise consoles do: Allowed
// switches with cost and status, the default for new chats, usage per team this month against a cap,
// and the plan to move everyone from Atlas Pro 1 (retiring 31 Jan) to Pro 2 on 15 Jan, with Sales
// testing it first and the Codex projects that pin atlas-pro-1 in config.toml. Chat: Maya Chen's side;
// her model menu lists only allowed models, a model that's off says "Not enabled by your admin" with Ask
// Priya, a retiring one says when, and at Sales' cap Atlas Lite answers until 1 Jan. Shared UI: each
// change posted to members in #atlas-updates. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Pro 1 retiring", "Pro 2 on", "Move scheduled", "Access asked", "Cap reached", "Moved"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.plan === "done" ? "Moved" : capReached(w, "sales") ? "Cap reached" : w.asked && !w.allowed.research ? "Access asked"
    : w.plan === "scheduled" ? "Move scheduled" : w.allowed.pro2 ? "Pro 2 on" : "Pro 1 retiring";
const IDS: ModelId[] = ["pro2", "pro1", "lite", "research"];

export function ModelManagementPreview({ name }: { name: string }) {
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
    const base: World = { ...START, ack: w.ack };
    const pro2 = { ...START.allowed, pro2: true };
    const worlds: Record<State, World> = {
      "Pro 1 retiring": base,
      "Pro 2 on": { ...base, allowed: pro2 },
      "Move scheduled": { ...base, allowed: pro2, plan: "scheduled" },
      "Access asked": { ...base, asked: true },
      "Cap reached": { ...base, used: { ...START.used, sales: START.caps.sales as number } },
      Moved: { ...base, allowed: { ...pro2, pro1: false }, plan: "done", def: "pro2", pick: "pro2" },
    };
    setW(worlds[s as State]);
  };

  const member: MemberActs = {
    onPick: (m) => { set({ pick: m }); setAnnounce(`Model: ${modelOf(m).name}.`); },
    onAsk: () => { want.current = "[data-asked]"; set({ asked: true }); setAnnounce(`Asked ${ADMIN} to turn on Atlas Research.`); },
    onSend: (text) => {
      const model = effective(w);
      want.current = "[data-answer-new]";
      set({ sent: { text: text || NEXT, model } });
      setAnnounce(`${modelOf(model).name} answered.`);
    },
  };

  const admin: AdminActs = {
    onAllow: (m, v) => {
      set({ allowed: { ...w.allowed, [m]: v } });
      setAnnounce(`${modelOf(m).name} ${v ? "turned on" : "turned off"} for 48 members. Posted in #atlas-updates.`);
    },
    onDefault: (m) => { set({ def: m }); setAnnounce(`New chats start on ${modelOf(m).name}.`); },
    onCap: (t, cap) => {
      set({ caps: { ...w.caps, [t]: cap } });
      const hit = cap !== null && w.used[t] >= cap;
      setAnnounce(`${teamOf(t).name}'s monthly cap: ${cap === null ? "none" : money(cap)}.${hit ? ` Cap reached: Atlas Lite answers until ${RESETS}.` : ""}`);
    },
    onTestFirst: (v) => { set({ testFirst: v }); setAnnounce(v ? `Sales moves first, on ${TEST_DAY}.` : `Everyone moves on ${MOVE_DAY}.`); },
    onSchedule: () => {
      want.current = "[data-plan]";
      set({ plan: "scheduled", allowed: { ...w.allowed, pro2: true } });
      setAnnounce(`Scheduled: ${w.testFirst ? `Sales on ${TEST_DAY}, ` : ""}everyone on ${MOVE_DAY}. Members were told in #atlas-updates.`);
    },
    onMoveNow: () => {
      want.current = "[data-plan]";
      set({ plan: "done", allowed: { ...w.allowed, pro1: false, pro2: true }, def: w.def === "pro1" ? "pro2" : w.def, pick: w.pick === "pro1" ? "pro2" : w.pick });
      setAnnounce("Everyone moved to Atlas Pro 2. Atlas Pro 1 is off.");
    },
    onCancelPlan: () => { want.current = "[data-action=schedule]"; set({ plan: "none" }); setAnnounce("Plan cancelled. Members were told."); },
    onRequest: (yes) => {
      want.current = yes ? "[data-allow=research]" : "[data-settings-title]";
      if (yes) set({ allowed: { ...w.allowed, research: true } });
      else set({ asked: false });
      setAnnounce(yes ? "Atlas Research turned on for everyone. Maya was told in #atlas-updates." : "Request declined.");
    },
  };

  const signal = {
    type: "model-management",
    state: stateOf(w),
    workspace: { name: "Acme", members: 48, admin: ADMIN },
    models: IDS.map((id) => ({
      model: modelOf(id).slug,
      allowed: w.allowed[id] && !(id === "pro1" && w.plan === "done"),
      default: w.def === id,
      cost: modelOf(id).cost.toLowerCase(),
      status: id === "pro1" ? (w.plan === "done" ? "retired" : `retires ${RETIRES}, replaced by atlas-pro-2`) : id === "pro2" && w.plan !== "done" ? "new" : "available",
    })),
    usage_this_month: TEAMS.map((t) => ({ team: t.name, used_usd: w.used[t.id], cap_usd: w.caps[t.id], cap_reached: capReached(w, t.id) })),
    at_cap: `pro models pause; atlas-lite answers until ${RESETS}`,
    retirement_plan: {
      from: "atlas-pro-1", to: "atlas-pro-2", status: w.plan,
      test_group: w.testFirst ? { team: "Sales", on: TEST_DAY } : null, everyone_on: MOVE_DAY,
      codex_projects: CODEX_PROJECTS.map((p) => ({ project: p, config: `model = "${w.plan === "done" ? "atlas-pro-2" : "atlas-pro-1"}"` })),
    },
    member_view: {
      member: "Maya Chen", team: "Sales",
      answering_model: modelOf(effective(w)).slug,
      can_pick: IDS.filter((id) => canUse(w, id)).map((id) => modelOf(id).slug),
      asked_for: w.asked ? { model: "atlas-research", status: w.allowed.research ? "approved" : "waiting" } : null,
    },
    announced_in: "#atlas-updates",
    shared: { viewer: "Jordan Lee", seen: w.ack },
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
        {place === "Chat" && <ModelManagementChat w={w} a={member} />}
        {place === "Shared UI" && (
          <ModelManagementShared w={w} onAck={() => { set({ ack: !w.ack }); setAnnounce(w.ack ? "Marked as not seen." : "Marked as seen."); }} />
        )}
        {place === "Settings panel" && <ModelManagementSettings w={w} a={admin} />}
        {place === "State signal" && (
          <pre data-pattern="model-management" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
