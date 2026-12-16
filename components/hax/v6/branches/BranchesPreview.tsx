"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { BranchesChat, BranchesSettings, BranchesShared, type Acts } from "./Branches";
import {
  CHAT_TITLE, FACT_ROWS, FOLLOW_BRANCH, FOLLOW_MAIN, MAIN, MAIN_BRANCH, NOW, SCRIPT, START, TERM, branchName, byId, factsOf, path, splitOf,
  type Branch, type World,
} from "./model";

// Branches' live preview on v6 (shadcn/ui). Chat: Maya's "Pricing for Northwind" chat with Atlas. From
// "…" on Atlas's 3rd message she picks Branch in new chat, as in ChatGPT, to try "What if we offer 15%
// instead?". The branch opens under "Branched from: Pricing for Northwind · message 3", which links
// back; the original stays exactly as it was, with a quiet line under message 3 linking to its
// branches. Branches in the header lists the main chat and every branch (where it split, when, how
// far it went), to open or rename. Compare puts two paths side by side from where they part, with
// what differs on top, as Codex shows a task's result next to main. Bring this back copies one answer
// into the main chat, marked as from the branch, with Undo; nothing else is merged. Shared UI: Jordan
// sees Maya's shared link with only the main chat. Settings panel: naming, split lines, sharing. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Original", "Branch opened", "Branch answered", "Branches list", "Compare", "Brought back"] as const;
type State = (typeof STATES)[number];

const B15 = "b-3-1";

function stateOf(w: World): State {
  if (w.view === "compare") return "Compare";
  if (w.listOpen) return "Branches list";
  const cur = byId(w, w.current);
  if (cur.id === MAIN) return cur.turns.some((t) => t.from) ? "Brought back" : "Original";
  return cur.turns.length ? "Branch answered" : "Branch opened";
}

export function BranchesPreview({ name }: { name: string }) {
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

  // the states as they first appear: the settings and the shared thread carry over
  const opened = (): Branch => ({ id: B15, name: branchName(3), from: 3, when: NOW, turns: [], auto: true });
  const answered = (): Branch => ({ ...opened(), name: w.settings.autoName ? SCRIPT[3].name : branchName(3), turns: [{ ask: SCRIPT[3].ask, answer: SCRIPT[3].answer }] });
  const chip = (s: string) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    if (s === "Original") { setW(base); return; }
    if (s === "Branch opened") { setW({ ...base, branches: [...base.branches, opened()], current: B15, draft: SCRIPT[3].ask }); return; }
    const withB: World = { ...base, branches: [...base.branches, answered()], current: B15 };
    if (s === "Branch answered") setW(withB);
    if (s === "Branches list") setW({ ...withB, listOpen: true });
    if (s === "Compare") setW({ ...withB, view: "compare", compare: [MAIN, B15] });
    if (s === "Brought back") {
      const main: Branch = { ...MAIN_BRANCH, turns: [...MAIN_BRANCH.turns, { ask: "", answer: SCRIPT[3].answer, from: { branch: B15, n: 4 } }] };
      setW({ ...withB, current: MAIN, branches: [main, TERM, answered()] });
    }
  };

  const withBranch = (id: string, f: (b: Branch) => Branch) => w.branches.map((b) => (b.id === id ? f(b) : b));

  const a: Acts = {
    onBranch: (n) => {
      const id = `b-${n}-${w.branches.filter((b) => b.id !== MAIN && b.from === n).length + 1}`;
      const b: Branch = { id, name: branchName(n), from: n, when: NOW, turns: [], auto: true };
      want.current = "[data-composer]";
      set({ branches: [...w.branches, b], current: id, view: "chat", listOpen: false, draft: SCRIPT[n]?.ask ?? "" });
      setAnnounce(`New branch from message ${n} of ${CHAT_TITLE}. The original chat is unchanged. Your question is in the prompt box.`);
    },
    onOpen: (id) => {
      const b = byId(w, id);
      want.current = "[data-chat-title]";
      set({ current: id, view: "chat", listOpen: false, draft: "" });
      setAnnounce(id === MAIN ? `Opened the main chat, ${b.name}.` : `Opened the branch ${b.name}, branched from message ${b.from}.`);
    },
    onRename: (id, nm) => { set({ branches: withBranch(id, (b) => ({ ...b, name: nm, auto: false })) }); setAnnounce(`Renamed to ${nm}.`); },
    onList: (open) => set({ listOpen: open }),
    onDraft: (v) => set({ draft: v }),
    onSend: () => {
      const text = w.draft.trim();
      if (!text) return;
      const b = byId(w, w.current);
      const n = path(w, b.id).length + 1;
      want.current = `[data-msg="${n}"]`;
      if (b.id === MAIN) {
        set({ branches: withBranch(MAIN, (x) => ({ ...x, turns: [...x.turns, { ask: text, answer: FOLLOW_MAIN }] })), draft: "" });
        setAnnounce(`Atlas answered, message ${n}.`);
        return;
      }
      const first = !b.turns.length && SCRIPT[b.from];
      const rename = first && b.auto && w.settings.autoName ? SCRIPT[b.from].name : null;
      set({
        branches: withBranch(b.id, (x) => ({ ...x, name: rename ?? x.name, turns: [...x.turns, { ask: text, answer: first ? SCRIPT[b.from].answer : FOLLOW_BRANCH }] })),
        draft: "",
      });
      setAnnounce(`Atlas answered in the branch, message ${n}. The original chat is unchanged.${rename ? ` Branch named ${rename}.` : ""}`);
    },
    onCopy: (n) => {
      const t = path(w, w.current)[n - 1];
      navigator.clipboard?.writeText(t.answer.join("\n")).catch(() => {});
      setAnnounce(`Message ${n} copied.`);
    },
    onBring: (id, n) => {
      const src = byId(w, id);
      const t = path(w, id)[n - 1];
      const main = byId(w, MAIN);
      const m = main.turns.length + 1;
      want.current = `[data-msg="${m}"]`;
      set({
        branches: withBranch(MAIN, (x) => ({ ...x, turns: [...x.turns, { ask: "", answer: t.answer, from: { branch: id, n } }] })),
        current: MAIN, view: "chat", listOpen: false, draft: "",
      });
      setAnnounce(`Brought message ${n} from the branch ${src.name} into the main chat as message ${m}, marked as from the branch. Nothing else changed.`);
    },
    onUndoBring: (n) => {
      want.current = "[data-chat-title]";
      set({ branches: withBranch(MAIN, (x) => ({ ...x, turns: x.turns.filter((_, i) => i !== n - 1) })) });
      setAnnounce("Removed the copied answer. The main chat is as it was, and the branch still has it.");
    },
    onCompare: (open) => {
      if (!open) { want.current = "[data-chat-title]"; set({ view: "chat" }); setAnnounce("Closed Compare."); return; }
      const others = w.branches.filter((b) => b.id !== MAIN);
      const right = w.current !== MAIN ? w.current : others[others.length - 1].id;
      const l = byId(w, MAIN), r = byId(w, right);
      want.current = "[data-compare-title]";
      set({ view: "compare", listOpen: false, compare: [MAIN, right] });
      const fl = factsOf(w, MAIN), fr = factsOf(w, right);
      const diffs = FACT_ROWS.filter((x) => fl[x.key] !== fr[x.key]).map((x) => `${x.label}: ${fl[x.key]} or ${fr[x.key]}`);
      setAnnounce(`Comparing ${l.name} with ${r.name}, from message ${splitOf(w, MAIN, right)}. ${diffs.length ? `What differs: ${diffs.join("; ")}.` : "Same terms so far."}`);
    },
    onPick: (side, id) => {
      const other = w.compare[side === 0 ? 1 : 0];
      const next: [string, string] = side === 0 ? [id, other === id ? w.compare[0] : other] : [other === id ? w.compare[1] : other, id];
      set({ compare: next });
      setAnnounce(`Comparing ${byId(w, next[0]).name} with ${byId(w, next[1]).name}.`);
    },
  };

  const cur = byId(w, w.current);
  const [cl, cr] = w.compare;
  const signal = {
    type: "branches",
    state: stateOf(w),
    viewing: cur.id === MAIN
      ? { chat: cur.name, kind: "main", messages: cur.turns.length }
      : { branch: cur.name, kind: "branch", branched_from: { chat: CHAT_TITLE, message: cur.from }, messages: path(w, cur.id).length },
    original_changed: false,
    branches: w.branches.filter((b) => b.id !== MAIN).map((b) => ({
      name: b.name, named_by: b.auto ? "atlas" : "maya", split_after_message: b.from, created: b.when,
      goes_to_message: b.turns.length ? path(w, b.id).length : null, messages_since_split: b.turns.length,
    })),
    branches_list_open: w.listOpen,
    compare: w.view === "compare" ? {
      left: byId(w, cl).name, right: byId(w, cr).name, from_message: splitOf(w, cl, cr),
      differs: FACT_ROWS.filter((x) => factsOf(w, cl)[x.key] !== factsOf(w, cr)[x.key]).map((x) => ({ [x.label.toLowerCase()]: [factsOf(w, cl)[x.key], factsOf(w, cr)[x.key]] })),
    } : null,
    brought_back: byId(w, MAIN).turns.map((t, i) => (t.from ? { from_branch: byId(w, t.from.branch).name, branch_message: t.from.n, main_message: i + 1, marked: true } : null)).filter(Boolean),
    merged_whole_branch: false,
    settings: { name_branches_for_me: w.settings.autoName, show_split_lines: w.settings.showSplits, share_branches_with_link: w.settings.shareBranches },
    shared: { viewer: "Jordan Lee", sees: w.settings.shareBranches ? "main chat and branches" : "main chat only", asked_owner: w.shared.asked },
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
        {place === "Chat" && <BranchesChat key={`${w.current}-${w.view}`} w={w} a={a} />}
        {place === "Shared UI" && (
          <BranchesShared w={w} onAsk={() => { want.current = "[data-shared-asked]"; set({ shared: { asked: true } }); setAnnounce("Asked Maya to share her branches."); }} />
        )}
        {place === "Settings panel" && (
          <BranchesSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.autoName !== undefined) setAnnounce(p.autoName ? "Atlas names new branches after their first answer." : "New branches keep the name Branch from message, until you rename them.");
            if (p.showSplits !== undefined) setAnnounce(p.showSplits ? "The main chat shows where branches split off." : "Split lines hidden. Branches are still in the Branches list.");
            if (p.shareBranches !== undefined) setAnnounce(p.shareBranches ? "Shared links include your branches." : "Shared links show only the main chat.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="branches" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
