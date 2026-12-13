"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { CtaChat, CtaSettings, CtaShared } from "./InitialCta";
import { ASK, DOWN, EXAMPLE, REQUEST, RESUME, SCOPES, START, type World } from "./model";

// Initial CTA's live preview on v6 (shadcn/ui). Chat: an empty chat opens on one question and one
// composer, with an example in the field and where Atlas will work shown before sending; someone who
// returns can pick up unfinished work; once Maya sends, the empty state goes and the composer moves to
// the bottom. If Atlas can't take requests, the empty state says why and until when, and keeps her text.
// Shared UI: a project chat says, before anyone types, who will see it. Settings panel: where new chats
// start, the greeting, and the way back to unfinished work. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["First visit", "Returning", "Started", "Can't start now"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "started" ? "Started" : w.step === "down" ? "Can't start now" : w.returning ? "Returning" : "First visit");

export function InitialCtaPreview({ name }: { name: string }) {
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

  const chip = (s: State) => {
    const keep = { byName: w.byName, resume: w.resume, scope: w.scope };
    if (s === "First visit") setW({ ...START, ...keep });
    else if (s === "Returning") setW({ ...START, ...keep, returning: true });
    else if (s === "Started") setW({ ...START, ...keep, returning: true, step: "started", sent: REQUEST });
    else setW({ ...START, ...keep, returning: true, step: "down", text: REQUEST });
  };
  const send = () => { want.current = place === "Shared UI" ? "[data-sent]" : "[data-composer]"; set({ step: "started", sent: w.text.trim(), text: "" }); setAnnounce("Sent. Atlas is working on it."); };

  const signal = {
    type: "initial-cta",
    view: w.step === "started" ? "chat" : "empty state",
    question: w.step === "started" ? null : (w.byName ? "Good morning, Maya. " : "") + ASK,
    placeholder_is_example: EXAMPLE,
    scope: { start_in: SCOPES[w.scope].label, ...(w.scope === "personal" ? { sees_chat: "only Maya" } : { sees_chat: "12 project members" }) },
    draft: w.text || null,
    send_enabled: !!w.text.trim() && w.step !== "down",
    resume: w.step !== "started" && w.returning && w.resume ? { title: RESUME.title, when: RESUME.when } : null,
    unavailable: w.step === "down" ? { reason: DOWN, until: "2:00 PM", draft_kept: true } : null,
    sent: w.step === "started" ? w.sent : null,
    focus_on_open: "composer",
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && (
          <CtaChat
            w={w}
            onText={(t) => set({ text: t })}
            onSend={send}
            onResume={() => { want.current = "[data-composer]"; set({ step: "started", sent: RESUME.text, text: "" }); setAnnounce(`Picked up ${RESUME.title}.`); }}
            onNew={() => { want.current = "[data-composer]"; set({ step: "empty", returning: true, text: "", sent: "" }); setAnnounce("New chat."); }}
          />
        )}
        {place === "Shared UI" && <CtaShared w={w} onText={(t) => set({ text: t })} onSend={send} />}
        {place === "Settings panel" && (
          <CtaSettings
            w={w}
            onByName={(v) => set({ byName: v })}
            onResume={(v) => set({ resume: v })}
            onScope={(s) => { set({ scope: s }); setAnnounce(`New chats start in ${SCOPES[s].label}.`); }}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="initial-cta" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
