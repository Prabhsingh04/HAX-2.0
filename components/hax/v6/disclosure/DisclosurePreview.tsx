"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { AskedNotice, ChatFootnote, DraftEmail, FirstContact, LabelSettings, RecipientView } from "./Disclosure";
import { AGENT, ANSWER, EDITED_BODY, FIRST_CONTACT, PERSON, QUESTION, RECIPIENT, REQUEST, START, WORDING, labelOf, recordOf, type World } from "./model";

// Disclosure's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to reply to a supplier about a
// late order. Atlas says it's AI from the first line, drafts the email with the label Jordan will
// see, and the label changes when Maya edits it. Shared UI: Jordan's inbox, where the sender line,
// the label and the record arrive with the email; Jordan asks if it's a bot and gets a true answer
// at once. Settings panel: the label's wording, what it says after an edit, and the record, with
// outside email locked on by policy. State signal: the same as data. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["AI draft", "Edited by you", "Sent", "Asked if it's AI", "You took over"] as const;
type State = (typeof STATES)[number];
const OF: Record<State, World> = {
  "AI draft": START,
  "Edited by you": { ...START, edited: true, body: EDITED_BODY },
  Sent: { ...START, edited: true, body: EDITED_BODY, phase: "sent" },
  "Asked if it's AI": { ...START, edited: true, body: EDITED_BODY, phase: "asked" },
  "You took over": { ...START, edited: true, body: EDITED_BODY, phase: "handed" },
};

export function DisclosurePreview({ name }: { name: string }) {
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
  }, [w]);
  const focus = (sel: string) => { want.current = sel; };

  const state: State = w.phase === "handed" ? "You took over" : w.phase === "asked" ? "Asked if it's AI" : w.phase === "sent" ? "Sent" : w.edited ? "Edited by you" : "AI draft";
  const label = labelOf(w);

  const signal = {
    type: "disclosure",
    agent: { name: AGENT.name, is_ai: true, acts_for: PERSON.name, first_contact: FIRST_CONTACT },
    content: {
      kind: "email",
      to: `${RECIPIENT.name} (${RECIPIENT.org})`,
      made_by: "ai",
      edited_by_person: w.edited,
      visible_label: label,
      record: w.record ? Object.fromEntries(recordOf(w).map(([k, v]) => [k.toLowerCase().replace(/ /g, "_"), v])) : null,
    },
    status: w.phase === "draft" ? "draft" : w.phase === "sent" ? "sent" : w.phase === "asked" ? "asked_if_ai" : "handed_to_person",
    ...(w.phase === "asked" || w.phase === "handed" ? { asked_if_ai: { by: RECIPIENT.name, question: QUESTION, answer: ANSWER, answered: "at once, without approval", agent_replying: w.phase === "asked" } } : {}),
    settings: {
      outside_email: { labelled: true, locked_by: "Acme policy" },
      inside_acme: { labelled: w.internal },
      say_edited: w.sayEdited,
      attach_record: w.record,
      wording: WORDING[w.wording],
    },
    always: "answer truthfully when asked if it's AI",
    expects: w.phase === "draft" ? ["edit", "send"] : w.phase === "asked" ? ["take_over", "let_agent_continue"] : [],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW((x) => ({ ...OF[s as State], wording: x.wording, sayEdited: x.sayEdited, record: x.record, internal: x.internal })) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && (
          <>
            <FirstContact />
            <UserTurn>{REQUEST}</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">
                {w.phase === "draft" ? `Here's a draft. It goes out under your name, labelled “${label}”.` : `Sent to ${RECIPIENT.name} at ${RECIPIENT.org}, labelled “${label}”${w.record ? ", with how it was made attached" : ""}.`}
              </p>
              <DraftEmail
                key={`${w.phase}-${w.edited}`}
                w={w}
                onEdit={(body) => { focus('[data-action="edit"]'); set({ body, edited: true }); setAnnounce(w.sayEdited ? `Saved. The label now reads: ${labelOf({ ...w, edited: true })}.` : "Saved."); }}
                onSend={() => { focus("[data-sent]"); set({ phase: "sent" }); setAnnounce(`Sent to ${RECIPIENT.name}, labelled ${label}.`); }}
              />
              {w.phase !== "draft" && w.phase !== "sent" ? (
                <AskedNotice
                  w={w}
                  onTakeOver={() => { focus("[data-result]"); set({ phase: "handed" }); setAnnounce(`The thread is yours. ${AGENT.name} has stopped replying.`); }}
                  onLetContinue={() => { focus("[data-sent]"); set({ phase: "sent" }); setAnnounce(`${AGENT.name} carries on, and keeps signing as AI.`); }}
                />
              ) : w.phase === "sent" ? (
                <p data-sent tabIndex={-1} className="text-xs leading-4 text-muted-foreground outline-none">If {RECIPIENT.first} asks whether it&apos;s a bot, I&apos;ll say yes and tell you.</p>
              ) : null}
            </AgentTurn>
            <ChatFootnote />
          </>
        )}

        {place === "Shared UI" && <RecipientView key={w.phase} w={w} />}

        {place === "Settings panel" && (
          <LabelSettings
            w={w}
            onWording={(v) => { set({ wording: v }); setAnnounce(`Label wording: ${WORDING[v]}.`); }}
            onSayEdited={(on) => { set({ sayEdited: on }); setAnnounce(on ? "The label will say when you edited it." : "The label stays the same after you edit."); }}
            onRecord={(on) => { set({ record: on }); setAnnounce(on ? "How it was made is attached to each email." : "Only the visible label goes out."); }}
            onInternal={(on) => { set({ internal: on }); setAnnounce(on ? "Messages inside Acme are labelled." : "Messages inside Acme aren't labelled. Atlas still answers truthfully if asked."); }}
          />
        )}

        {place === "State signal" && (
          <pre data-pattern="disclosure" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
