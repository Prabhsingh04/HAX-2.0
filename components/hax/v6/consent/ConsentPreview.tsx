"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { ConsentAsk, DataUseSettings, RatedReply } from "./Consent";
import { AGENT, ALREADY_USED, NEVER, REQUEST, START, TODAY, USES, useTitle, type Answer, type UseId, type World } from "./model";

// Consent's live preview on v6 (shadcn/ui). Chat: on first use Atlas asks two separate questions
// (chats, and code from connected repos), nothing pre-selected, each answer explained; "Decide
// later" leaves both unused. Later, rating a reply asks before the conversation is sent. Settings
// panel: each use with its answer and date; turning one off says what it can't undo; the dated
// list of choices. State signal: the same as data. Simulated; nothing is collected.

const PLACES = ["Chat", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Decided later", "Chats allowed", "Declined", "Rating a reply", "Changed your mind"] as const;
type State = (typeof STATES)[number];

const said = (id: UseId, a: Answer | "off") => `${useTitle(id)}: ${a === "allow" ? "allowed" : a === "off" ? "turned off" : "not allowed"}`;
const decided = (chats: Answer, code: Answer, at = TODAY) => [{ at, text: said("chats", chats) }, { at, text: said("code", code) }];
const OF: Record<State, World> = {
  Asking: START,
  "Decided later": { ...START, phase: "decided", history: [{ at: TODAY, text: "Decided later; nothing is used until you choose" }] },
  "Chats allowed": { ...START, phase: "decided", answers: { chats: "allow", code: "deny" }, history: decided("allow", "deny") },
  Declined: { ...START, phase: "decided", answers: { chats: "deny", code: "deny" }, history: decided("deny", "deny") },
  "Rating a reply": { ...START, phase: "decided", answers: { chats: "deny", code: "deny" }, rating: "asking", thumb: "down", history: decided("deny", "deny") },
  "Changed your mind": { ...START, phase: "decided", answers: { chats: "deny", code: "deny" }, history: [...decided("allow", "deny", "2 Sep"), { at: TODAY, text: said("chats", "off") }] },
};

export function ConsentPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);
  const focus = (sel: string) => { want.current = sel; };

  const state: State = w.phase === "asking" ? "Asking"
    : w.rating === "asking" ? "Rating a reply"
    : w.history.some((e) => e.text.endsWith("turned off")) ? "Changed your mind"
    : w.answers.chats === "allow" ? "Chats allowed"
    : w.answers.chats === "unset" ? "Decided later" : "Declined";

  const setAnswer = (id: UseId, a: Answer) => {
    setW((x) => {
      const off = x.answers[id] === "allow" && a === "deny";
      return { ...x, answers: { ...x.answers, [id]: a }, confirmOff: null, history: [...x.history, { at: TODAY, text: said(id, off ? "off" : a) }] };
    });
  };

  const signal = {
    type: "consent",
    asked: w.phase === "asking" ? "now" : "done",
    uses: Object.fromEntries(USES.map((u) => [u.id, { question: u.title, answer: w.answers[u.id], if_allowed: u.allow, if_not: u.deny }])),
    preselected: false,
    never_used: NEVER,
    until_decided: "not used",
    rating: w.rating === "none" ? null : { thumb: w.thumb, status: w.rating === "asking" ? "asking_to_send_conversation" : w.rating === "with-chat" ? "sent_with_this_conversation" : "sent_rating_only" },
    withdrawal: { stops: "new use", cannot_undo: `${ALREADY_USED} chats already used in training`, deletes_rest_within_days: 30 },
    history: w.history,
    expects: w.phase === "asking" ? ["allow", "dont_allow", "decide_later"] : w.rating === "asking" ? ["rating_only", "send_this_conversation"] : ["change_in_settings"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as State]) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && (w.phase === "asking" ? (
          <AgentTurn>
            <p className="text-sm leading-5">Hi, I&apos;m {AGENT}. One thing before your first question.</p>
            <ConsentAsk
              w={w}
              onAnswer={(id, a) => { set({ answers: { ...w.answers, [id]: a } }); setAnnounce(`${useTitle(id)}: ${a === "allow" ? "allow" : "don't allow"}.`); }}
              onDone={() => { focus("[data-status]"); setW((x) => ({ ...x, phase: "decided", history: [...x.history, ...decided(x.answers.chats, x.answers.code)] })); setAnnounce("Saved. You can change these in Settings, Data use."); }}
              onLater={() => { focus("[data-status]"); setW((x) => ({ ...x, phase: "decided", answers: { chats: "unset", code: "unset" }, history: [...x.history, { at: TODAY, text: "Decided later; nothing is used until you choose" }] })); setAnnounce("Nothing is used until you decide."); }}
            />
          </AgentTurn>
        ) : (
          <>
            <UserTurn>{REQUEST}</UserTurn>
            <AgentTurn>
              <RatedReply
                w={w}
                onRate={(t) => {
                  if (w.answers.chats === "allow") { focus("[data-result]"); set({ thumb: t, rating: "rating-only" }); setAnnounce("Rating sent with this conversation."); }
                  else { focus('[data-action="rating-only"]'); set({ thumb: t, rating: "asking" }); setAnnounce("Send this conversation with your rating?"); }
                }}
                onSend={(withChat) => { focus("[data-result]"); set({ rating: withChat ? "with-chat" : "rating-only" }); setAnnounce(withChat ? "Rating and this conversation sent." : "Only the rating was sent."); }}
                onSettings={() => { focus('[data-use="chats"] button'); setPlace("Settings panel"); }}
              />
            </AgentTurn>
          </>
        ))}

        {place === "Settings panel" && (
          <DataUseSettings
            w={w}
            history={w.history}
            onSet={(id, a) => {
              const off = w.answers[id] === "allow" && a === "deny";
              focus(a === "allow" ? `[data-action="off-${id}"]` : `[data-action="allow-${id}"]`);
              setAnswer(id, a);
              if (w.phase === "asking") set({ phase: "decided" });
              setAnnounce(off ? `${useTitle(id)}: turned off. New data isn't used from now on.` : `${useTitle(id)}: ${a === "allow" ? "allowed" : "not allowed"}.`);
            }}
            onAskOff={(id) => { focus("[data-confirm]"); set({ confirmOff: id }); }}
            onCancelOff={() => { const id = w.confirmOff; focus(`[data-action="off-${id}"]`); set({ confirmOff: null }); setAnnounce("Kept on."); }}
          />
        )}

        {place === "State signal" && (
          <pre data-pattern="consent" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
