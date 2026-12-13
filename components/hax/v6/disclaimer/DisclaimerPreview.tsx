"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { DisclaimerChannel, DisclaimerChat, DisclaimerSettings } from "./Disclaimer";
import { CHANGE, FIRST, FOOTER, LIMITS, LIMIT_ASK, LIMIT_REPLY, OTHER_ASK, OTHER_REPLY, START, type World } from "./model";

// Disclaimer's live preview on v6 (shadcn/ui). Chat: the first time Maya opens Atlas, a short card says
// what it can reach, what it asks first, what it can't do, where it's likely wrong and how current it
// is; it doesn't block the composer, and one line under the composer stays for every answer. When she
// asks for something it can't see, Atlas says so plainly, why, and who can help. A change to its limits
// is said once. Shared UI: Atlas's posts say who it works for, and someone else's ask gets a plain no.
// Settings panel: the full list, who set it, and the first-run card again. Simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["First run", "Hits a limit", "Someone else asks", "Limits changed"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "first" ? "First run" : w.step === "limit" ? "Hits a limit" : w.step === "other" ? "Someone else asks" : "Limits changed");

export function DisclaimerPreview({ name }: { name: string }) {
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
    const keep = { remind: w.remind };
    if (s === "First run") setW({ ...START, ...keep });
    else if (s === "Hits a limit") setW({ ...START, ...keep, step: "limit", ack: true });
    else if (s === "Someone else asks") setW({ ...START, ...keep, step: "other", ack: true });
    else setW({ ...START, ...keep, step: "changed", ack: true });
  };
  const toSettings = (sel: string) => { want.current = sel; setPlace("Settings panel"); };

  const signal = {
    type: "disclaimer",
    footer: FOOTER,
    first_run: w.step === "first" ? { shown: !w.ack, lines: FIRST, blocks_input: false } : null,
    limit_hit: w.step === "limit" ? { asked: LIMIT_ASK, reply: LIMIT_REPLY, reason: "no access to HR or payroll", set_by: "Acme IT", who_can_help: "hr@acme.example" } : null,
    someone_else: w.step === "other" ? { asked_by: "Jordan Lee", ask: OTHER_ASK, reply: OTHER_REPLY, works_for: "Maya Chen" } : null,
    change: w.step === "changed" ? { text: CHANGE, said_once: true, seen: w.seenChange, notify: w.remind } : null,
    limits: Object.fromEntries(LIMITS.map((g) => [g.title, g.rows.filter((r) => w.step === "changed" || !r.isNew).map((r) => r.text)])),
    set_by: "Acme IT",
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
          <DisclaimerChat
            w={w}
            onAck={() => { want.current = "[data-try]"; set({ ack: true }); setAnnounce("Got it. You can read this again in Settings."); }}
            onAll={() => toSettings("[data-limits-title]")}
            onTry={() => { want.current = "[data-reply]"; set({ step: "limit", why: false }); }}
            onWhy={() => set({ why: !w.why })}
            onSeen={() => { want.current = "[data-composer]"; set({ seenChange: true }); setAnnounce("Noted. It's listed in Settings."); }}
            onChanged={() => { set({ seenChange: true }); toSettings("[data-new]"); }}
          />
        )}
        {place === "Shared UI" && <DisclaimerChannel w={w} />}
        {place === "Settings panel" && (
          <DisclaimerSettings
            w={w}
            onAgain={() => { want.current = "[data-first]"; setW({ ...START, remind: w.remind }); setPlace("Chat"); }}
            onRemind={(v) => { set({ remind: v }); setAnnounce(v ? "Atlas will tell you once when this changes." : "Changes will only be listed here."); }}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="disclaimer" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
