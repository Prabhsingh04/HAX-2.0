"use client";
import { useEffect, useRef, useState } from "react";
import { useMedia } from "../fx";
import { LiveStage } from "../patterns/LiveStage";
import { ReplyChat, ReplySettings, ReplyShared, type Acts, type SharedActs } from "./Reply";
import { ANSWER, ASK, EDITED, QUEUED, REFINE, SHARED, START, answerWords, forLabel, type Turn, type World } from "./model";

// Reply's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas where the Northwind renewal stands.
// Select a sentence of the answer (or Up and Down in it) and a small Reply button appears above it;
// Reply puts the sentence as a quote above the prompt box, removable with ×. The follow-up is about
// that part only: Atlas changes just that part and says what changed, the rest standing. Edit on
// Maya's message gives a text box with Cancel and Send; sending starts a new branch with a "‹ 2 / 2 ›"
// pager, the old branch and its follow-ups kept. A message sent while Atlas writes waits above the
// prompt box and goes after (Send now and × too). Shared UI: the same summary in #deals; Jordan
// replies to a sentence and says who it's for, @Atlas or @Maya Chen. Settings panel: the Reply
// button, how much of the answer a reply shows, what a message sent mid-answer does, and edits that
// always keep the earlier version. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Answered", "Selected", "Quoted", "Refined", "Editing", "Branched", "Writing", "Queued"] as const;
type State = (typeof STATES)[number];

const stateOf = (w: World): State => {
  const turns = w.turns[w.view] ?? [];
  if (w.editing) return "Editing";
  if (w.writing) return w.queued ? "Queued" : "Writing";
  if (w.quote !== null) return "Quoted";
  if (w.sel !== null) return "Selected";
  if (w.prompts.length > 1) return "Branched";
  if (turns.some((t) => t.kind === "reply")) return "Refined";
  if (turns.some((t) => t.kind === "follow" && t.after !== "now")) return "Queued";
  return "Answered";
};

const REFINED: Extract<Turn, { kind: "reply" }> = { kind: "reply", on: 2, text: REFINE[2].ask, scope: "part" };

export function ReplyPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));
  const reduce = useMedia("(prefers-reduced-motion: reduce)");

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

  // the writing: a word per tick (several with less motion); at the end, a queued message goes
  useEffect(() => {
    if (!w.writing) return;
    const step = reduce ? 9 : 1;
    const id = window.setTimeout(() => setW((x) => {
      if (!x.writing) return x;
      const total = answerWords(x.view);
      const shown = Math.min(total, x.shown + step);
      if (shown < total) return { ...x, shown };
      const turns = x.turns.slice();
      if (x.queued) turns[x.view] = [...(turns[x.view] ?? []), { kind: "follow", text: x.queued, after: "queued" }];
      return { ...x, shown, writing: false, queued: null, turns };
    }), reduce ? 500 : 70);
    return () => window.clearTimeout(id);
  }, [w, reduce]);

  // when writing ends: say so once; if Stop had focus, focus goes to what was written rather than the page
  const prev = useRef(w);
  useEffect(() => {
    const was = prev.current;
    prev.current = w;
    if (!was.writing || w.writing || w.stopped === w.view) return;
    const sent = was.queued && !w.queued;
    setAnnounce(sent ? `Atlas finished, then your queued message went: ${was.queued}. Atlas answered it.` : "Atlas finished its answer.");
    if (document.activeElement === document.body) { want.current = sent ? `[data-turn="${(w.turns[w.view] ?? []).length - 1}"]` : "[data-answer]"; setW((x) => ({ ...x })); }
  }, [w]);

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, shared: w.shared };
    const refined: Turn = { ...REFINED, scope: w.settings.scope };
    if (s === "Answered") setW(base);
    else if (s === "Selected") setW({ ...base, sel: 2 });
    else if (s === "Quoted") setW({ ...base, quote: 2, draft: REFINE[2].ask });
    else if (s === "Refined") setW({ ...base, turns: [[refined]] });
    else if (s === "Editing") setW({ ...base, editing: true, editText: EDITED });
    else if (s === "Branched") setW({ ...base, prompts: [ASK, EDITED], view: 1, turns: [[refined], []], editText: EDITED });
    else if (s === "Writing") setW({ ...base, writing: true, shown: 8, draft: QUEUED });
    else setW({ ...base, writing: true, shown: 14, queued: QUEUED });
  };

  const addTurn = (t: Turn, extra: Partial<World> = {}) => {
    const n = (w.turns[w.view] ?? []).length;
    const turns = w.turns.slice();
    turns[w.view] = [...(turns[w.view] ?? []), t];
    want.current = `[data-turn="${n}"]`;
    set({ turns, draft: "", ...extra });
  };

  const a: Acts = {
    onSel: (i) => { set({ sel: i }); setAnnounce(i === null ? "Selection cleared." : `Selected: ${ANSWER[i]} Reply is above it.`); },
    onReply: (i) => {
      want.current = "[data-composer]";
      set({ sel: null, quote: i, draft: REFINE[i].ask });
      setAnnounce("Quoted above the prompt box. Your follow-up is about this part only. Remove quote takes it off.");
    },
    onUnquote: () => { want.current = "[data-composer]"; set({ quote: null }); setAnnounce("Quote removed. Your message is about the whole answer."); },
    onDraft: (v) => set({ draft: v }),
    onSend: () => {
      const text = w.draft.trim();
      if (!text) return;
      if (w.writing) {
        if (w.settings.whileWriting === "queue") { set({ queued: text, draft: "" }); setAnnounce("Queued. It goes when Atlas finishes. Send now and Remove are above the prompt box."); return; }
        addTurn({ kind: "follow", text, after: "stopped" }, { writing: false, stopped: w.view });
        setAnnounce("Stopped Atlas and sent your message. What Atlas wrote is kept. Atlas answered.");
        return;
      }
      if (w.quote !== null) {
        const r = REFINE[w.quote];
        addTurn({ kind: "reply", on: w.quote, text, scope: w.settings.scope }, { quote: null });
        setAnnounce(`Atlas answered about the quoted part. What changed: ${r.changed}. The rest still stands.`);
        return;
      }
      addTurn({ kind: "follow", text, after: "now" });
      setAnnounce("Sent. Atlas updated the summary and said what changed.");
    },
    onStop: () => {
      want.current = "[data-answer]";
      const q = w.queued;
      set({ writing: false, stopped: w.view, queued: null, draft: q ?? w.draft });
      setAnnounce(q ? "Stopped. What Atlas wrote is kept. Your queued message is back in the prompt box." : "Stopped. What Atlas wrote is kept.");
    },
    onEdit: () => {
      want.current = "[data-edit-input]";
      set({ editing: true, editText: w.prompts[w.view], sel: null, quote: null });
      setAnnounce("Editing your message. Cancel and Send are below it.");
    },
    onEditText: (v) => set({ editText: v }),
    onEditCancel: () => { want.current = "[data-action=edit]"; set({ editing: false }); setAnnounce("Edit cancelled. Your message is as it was."); },
    onEditSend: () => {
      const n = w.prompts.length;
      want.current = "[data-action=stop]";
      set({ prompts: [...w.prompts, w.editText.trim()], view: n, turns: [...w.turns, []], editing: false, writing: true, shown: 0 });
      setAnnounce(`Sent as version ${n + 1} of your message. Atlas is writing a new answer. Version ${w.view + 1} and its follow-ups are kept: use the pager to go back.`);
    },
    onView: (i, dir) => {
      const n = w.prompts.length;
      const edge = (dir === "prev" && i === 0) || (dir === "next" && i === n - 1);
      want.current = `[data-pager] [data-dir=${edge ? (dir === "prev" ? "next" : "prev") : dir}]`;
      set({ view: i, sel: null, quote: null });
      const f = (w.turns[i] ?? []).length;
      setAnnounce(`Version ${i + 1} of ${n}: ${w.prompts[i]}${f ? ` With ${f} follow-up${f > 1 ? "s" : ""}.` : ""}`);
    },
    onUnqueue: () => { want.current = "[data-composer]"; set({ queued: null }); setAnnounce("Queued message removed."); },
    onSendNow: () => {
      if (!w.queued) return;
      addTurn({ kind: "follow", text: w.queued, after: "stopped" }, { writing: false, stopped: w.view, queued: null, draft: w.draft });
      setAnnounce("Stopped Atlas and sent your queued message. What Atlas wrote is kept. Atlas answered.");
    },
  };

  const sh = w.shared;
  const setSh = (p: Partial<World["shared"]>) => setW((x) => ({ ...x, shared: { ...x.shared, ...p } }));
  const sa: SharedActs = {
    onSel: (i) => { setSh({ sel: i }); setAnnounce(i === null ? "Selection cleared." : `Selected: ${ANSWER[i]} Reply is above it.`); },
    onReply: (i) => { want.current = "[data-composer]"; setSh({ sel: null, quote: i, draft: SHARED.asks[i] }); setAnnounce(`Quoted in your thread reply, for @${forLabel(sh.to)}.`); },
    onUnquote: () => { want.current = "[data-composer]"; setSh({ quote: null }); setAnnounce("Quote removed."); },
    onTo: (f) => { setSh({ to: f }); setAnnounce(f === "atlas" ? "For @Atlas: Atlas answers in the thread." : "For @Maya Chen: Maya is notified, and Atlas won't answer."); },
    onDraft: (v) => setSh({ draft: v }),
    onSend: () => {
      const text = sh.draft.trim();
      if (!text) return;
      want.current = `[data-thread-reply="${sh.sent.length}"]`;
      setSh({ sent: [...sh.sent, { on: sh.quote, text, to: sh.to }], quote: null, draft: "" });
      setAnnounce(sh.to === "atlas" ? "Replied to @Atlas. Atlas answered @Jordan Lee in the thread." : "Replied to @Maya Chen. Maya was notified; Atlas didn't answer.");
    },
  };

  const turns = w.turns[w.view] ?? [];
  const partial = w.writing || w.stopped === w.view;
  const signal = {
    type: "reply",
    state: stateOf(w),
    message: { version: w.view + 1, versions: w.prompts.length, text: w.prompts[w.view], editing: w.editing, earlier_versions: "kept" },
    answer: { status: w.writing ? "writing" : w.stopped === w.view ? "stopped, kept" : "done", words: `${partial ? w.shown : answerWords(w.view)} / ${answerWords(w.view)}` },
    selected: w.sel !== null ? ANSWER[w.sel] : null,
    quoted_in_prompt_box: w.quote !== null ? ANSWER[w.quote] : null,
    queued: w.queued ? { message: w.queued, goes: "when Atlas finishes" } : null,
    follow_ups: turns.map((t) => t.kind === "reply"
      ? { kind: "reply_to_part", quote: ANSWER[t.on], message: t.text, changed: REFINE[t.on].changed, rest: "unchanged", shown: t.scope === "part" ? "changed part only" : "whole answer, change marked" }
      : { kind: "follow_up", message: t.text, sent: t.after === "now" ? "at once" : t.after === "queued" ? "after Atlas finished" : "stopped Atlas first" }),
    settings: {
      reply_button_on_selection: w.settings.replyButton,
      reply_shows: w.settings.scope === "part" ? "changed part only" : "whole answer, change marked",
      while_writing: w.settings.whileWriting === "queue" ? "wait until Atlas finishes" : "stop Atlas and send now",
      keep_versions_on_edit: "always",
    },
    shared: {
      channel: SHARED.channel, viewer: "Jordan Lee", post_for: "Maya Chen",
      quoted: sh.quote !== null ? ANSWER[sh.quote] : null, for: `@${forLabel(sh.to)}`,
      replies: sh.sent.map((m) => ({ for: `@${forLabel(m.to)}`, quote: m.on !== null ? ANSWER[m.on] : null, message: m.text, atlas_answered: m.to === "atlas" })),
    },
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
        {place === "Chat" && <ReplyChat w={w} a={a} />}
        {place === "Shared UI" && <ReplyShared w={w} a={sa} />}
        {place === "Settings panel" && (
          <ReplySettings w={w} onSet={(p) => {
            setW((x) => ({ ...x, settings: { ...x.settings, ...p } }));
            if (p.replyButton !== undefined) setAnnounce(p.replyButton ? "Selecting part of an answer shows Reply." : "Selecting part of an answer no longer shows Reply.");
            if (p.scope) setAnnounce(p.scope === "part" ? "A reply shows only the changed part, and what changed." : "A reply shows the whole answer again, with the change marked.");
            if (p.whileWriting) setAnnounce(p.whileWriting === "queue" ? "A message sent while Atlas writes waits and goes after." : "A message sent while Atlas writes stops Atlas and goes now.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="reply" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
