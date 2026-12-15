"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { VerificationChat, VerificationSettings, VerificationShared, type Acts } from "./Verification";
import {
  ACTION, ALLOWED_LABEL, CHANNEL, CMD_RULE, REPO, SEATS_AT, SEATS_REQUEST, SENT_AT, START, TOOL, envOf,
  type Allowed, type Scene, type World,
} from "./model";

// Verification's live preview on v6 (shadcn/ui). Chat: Atlas helping Maya with the Northwind renewal
// reaches a step that can't be taken back and stops on a confirm card in the thread, the way Claude,
// ChatGPT and Codex do: sending the renewal email to Dana (ChatGPT agent's "Confirm before I send",
// with Edit, and "Sent · Undo" counting down afterwards), removing 30 seats in Stripe (Claude's tool
// permission prompt: Allow once, Always allow for this chat, Deny; it can't be undone), and releasing
// the 2027 price list (Claude Code / Codex "Run this command?", with Edit, Run or Run and don't ask
// again, and Reject). A message typed while the card waits cancels the step. Shared UI: #deals, where
// Jordan sees what Atlas did for Maya, or what it's waiting on her for, and can remind her. Settings
// panel: which actions ask, how long Undo stays open, and what's allowed without asking. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Confirm send", "Editing", "Sent · Undo", "Can't be undone", "Run this command?", "Done", "Cancelled"] as const;
type State = (typeof STATES)[number];

const stateOf = (w: World): State => {
  if (w.step === "cancelled" || w.step === "undone") return "Cancelled";
  if (w.step === "done") return w.scene === "email" && w.undoLeft > 0 ? "Sent · Undo" : "Done";
  if (w.scene === "email") return w.step === "edit" ? "Editing" : "Confirm send";
  return w.scene === "seats" ? "Can't be undone" : "Run this command?";
};

const TOOL_ID: Record<Scene, string> = { email: "gmail.send", seats: `stripe.${TOOL.name}`, command: "shell" };

export function VerificationPreview({ name }: { name: string }) {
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

  // the undo window on a sent email counts down; when it closes, it says so
  const counting = w.scene === "email" && w.step === "done" && w.undoLeft > 0;
  useEffect(() => {
    if (!counting) return;
    const id = window.setTimeout(() => {
      if (w.undoLeft === 1) {
        // Undo is about to disappear: if it has focus, keep focus on the result it belonged to
        if ((document.activeElement as HTMLElement | null)?.dataset?.action === "undo") want.current = "[data-result]";
        setAnnounce("The undo window has closed. The email can't be unsent now.");
      }
      setW((x) => (x.scene === "email" && x.step === "done" && x.undoLeft > 0 ? { ...x, undoLeft: x.undoLeft - 1 } : x));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [counting, w.undoLeft]);

  // a scene as it first appears: the settings carry over
  const sceneWorld = (scene: Scene): World => ({ ...START, scene, settings: w.settings });

  const chip = (s: string) => {
    const st = s as State;
    if (st === "Confirm send") setW(sceneWorld("email"));
    else if (st === "Editing") setW({ ...sceneWorld("email"), step: "edit" });
    else if (st === "Sent · Undo") setW({ ...sceneWorld("email"), step: "done", how: "once", undoLeft: w.settings.undoSecs });
    else if (st === "Can't be undone") setW(sceneWorld("seats"));
    else if (st === "Run this command?") setW(sceneWorld("command"));
    else if (st === "Done") setW({ ...sceneWorld(w.scene), step: "done", how: "once", undoLeft: 0 });
    else setW({ ...sceneWorld(w.scene), step: "cancelled" });
  };

  const allow = (x: Allowed) => (w.settings.allowed.includes(x) ? w.settings.allowed : [...w.settings.allowed, x]);

  const a: Acts = {
    onConfirm: () => {
      want.current = "[data-result]";
      if (w.scene === "email") {
        set({ step: "done", undoLeft: w.settings.undoSecs, how: "once" });
        setAnnounce(`Sent to ${w.email.to.replace(/\s*<.*>/, "")}. Undo is open for ${w.settings.undoSecs} seconds.`);
      } else if (w.scene === "seats") {
        set({ step: "done", how: "once" });
        setAnnounce("Allowed once. Atlas removed 30 seats from Northwind in Stripe. This can't be undone.");
      } else {
        set({ step: "done", how: "once" });
        setAnnounce(`Ran ${CMD_RULE}: released to ${envOf(w.cmd)}.`);
      }
    },
    onAlways: () => {
      want.current = "[data-result]";
      if (w.scene === "seats") {
        set({ step: "done", how: "always", settings: { ...w.settings, allowed: allow("stripe") } });
        setAnnounce("Allowed for this chat. Atlas removed 30 seats from Northwind in Stripe. This can't be undone.");
      } else {
        set({ step: "done", how: "always", settings: { ...w.settings, commands: "allowed", allowed: allow("release") } });
        setAnnounce(`Ran ${CMD_RULE}. Atlas won't ask again for it in ${REPO}.`);
      }
    },
    onEdit: () => {
      want.current = w.scene === "command" ? "[data-command-input]" : "[data-edit-field=to]";
      set({ step: "edit" });
      setAnnounce(w.scene === "command" ? "Editing the command." : "Editing the email. Send when it's right.");
    },
    onEditDone: () => { want.current = "[data-confirm-card]"; set({ step: "ask" }); setAnnounce("Changes kept. Check them, then confirm or cancel."); },
    onEmail: (p) => setW((x) => ({ ...x, email: { ...x.email, ...p } })),
    onCmd: (v) => set({ cmd: v }),
    onCancel: () => {
      want.current = "[data-result]";
      set({ step: "cancelled", how: null });
      setAnnounce(w.scene === "email" ? "Not sent. The draft is saved." : w.scene === "seats" ? "Denied. Nothing changed in Stripe." : "Rejected. Nothing was released.");
    },
    onUndo: () => { want.current = "[data-result]"; set({ step: "undone", undoLeft: 0 }); setAnnounce("Unsent. Dana didn't get it; it's back in your drafts."); },
    onReview: () => { want.current = "[data-confirm-card]"; set({ step: "ask", note: null, undoLeft: 0, how: null }); setAnnounce("The confirm card is back."); },
    onSend: (text) => {
      if (w.step === "ask" || w.step === "edit") {
        want.current = "[data-answer]";
        set({ step: "cancelled", note: text, how: null });
        setAnnounce("Cancelled the step. Atlas will show the new version before doing anything.");
        return;
      }
      setAnnounce("Sent.");
    },
    onOpenSettings: () => { want.current = "[data-settings-heading]"; setPlace("Settings panel"); setAnnounce("Settings panel: ask before acting."); },
  };

  const status = { ask: "awaiting_confirmation", edit: "editing", done: "confirmed", cancelled: "cancelled", undone: "undone" }[w.step];
  const payload = w.scene === "email"
    ? { to: w.email.to, cc: w.email.cc, subject: w.email.subject, attachments: 1, words: w.email.body.trim().split(/\s+/).length }
    : w.scene === "seats" ? SEATS_REQUEST : { cwd: REPO, command: w.cmd, environment: envOf(w.cmd) };
  const reversible = w.scene === "email" ? `undo for ${w.settings.undoSecs}s after sending` : w.scene === "command" && envOf(w.cmd) === "staging" ? "replaced by the next release" : false;

  const signal = {
    type: "verification",
    state: stateOf(w),
    action: { tool: TOOL_ID[w.scene], what: ACTION[w.scene].what, payload, reversible },
    status,
    shown_as: "a card in the thread, at the step; never a dialog",
    confirmed: w.step === "done" || w.step === "undone"
      ? { by: "Maya Chen", how: w.how === "always" ? (w.scene === "seats" ? "always_allow_for_this_chat" : `dont_ask_again_in_${REPO}`) : "once", at: w.scene === "seats" ? SEATS_AT : SENT_AT }
      : null,
    undo: w.scene === "email" && (w.step === "done" || w.step === "undone") ? { open: w.undoLeft > 0, seconds_left: w.undoLeft, used: w.step === "undone" } : null,
    cancelled_with: w.note,
    settings: {
      always_ask: ["delete", "pay", "grant_access", ...(w.settings.email === "always" ? ["send_email"] : []), ...(w.settings.billing === "always" ? ["change_billing"] : []), ...(w.settings.commands === "always" ? ["run_command"] : [])],
      once_per_chat: [...(w.settings.email === "once" ? ["send_email"] : []), ...(w.settings.billing === "once" ? ["change_billing"] : [])],
      undo_window_seconds: w.settings.undoSecs,
      allowed_without_asking: w.settings.allowed.map((x) => `${ALLOWED_LABEL[x].label} (${ALLOWED_LABEL[x].scope})`),
    },
    shared: { channel: CHANNEL, viewer: "Jordan Lee", can_confirm: false, reminded_maya: w.shared.reminded },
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
        {place === "Chat" && <VerificationChat key={w.scene} w={w} a={a} />}
        {place === "Shared UI" && (
          <VerificationShared w={w} onRemind={() => { want.current = "[data-shared-reminded]"; set({ shared: { reminded: true } }); setAnnounce("Reminded Maya in #deals."); }} />
        )}
        {place === "Settings panel" && (
          <VerificationSettings w={w}
            onSet={(p) => {
              set({ settings: { ...w.settings, ...p } });
              if (p.email) setAnnounce(p.email === "always" ? "Sending email: always asks." : "Sending email: asks once per chat.");
              if (p.billing) setAnnounce(p.billing === "always" ? "Billing changes: always ask." : "Billing changes: ask once per chat.");
              if (p.commands) setAnnounce(p.commands === "always" ? "Commands: always ask." : "Commands: ask unless allowed.");
              if (p.undoSecs) setAnnounce(`Undo stays open for ${p.undoSecs} seconds after sending.`);
            }}
            onRemove={(x) => {
              want.current = "[data-settings-heading]";
              set({ settings: { ...w.settings, allowed: w.settings.allowed.filter((y) => y !== x) } });
              setAnnounce(`Removed ${ALLOWED_LABEL[x].label}. Atlas will ask again.`);
            }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="verification" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
