"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Ban, Check, ChevronDown, CircleCheck, Clock, Lock, Mail, Paperclip, Pencil, Plug, RotateCcw, SendHorizontal, Settings,
  Terminal, TriangleAlert, Users, X,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ACTION, ALLOWED_LABEL, ATTACHMENT, CHANNEL, CMD_RULE, CMD_STEPS, CMD_WARN, FROM, REPO, SCENE_ASK, SEATS_AT, SEATS_DONE,
  SEATS_REQUEST, SEATS_ROWS, SEATS_WARN, SENT_AT, TOOL, UNDO_OPTIONS, cmdLog, envOf,
  type Allowed, type Ask, type Email, type UndoSecs, type World,
} from "./model";

// Verification (shadcn/ui): the card in the thread at the moment of one step that can't be taken back,
// as Claude, ChatGPT and Codex show it. The card shows exactly what will happen, can be changed first,
// and waits for Confirm or Cancel; afterwards the result is recorded where the card was.
//   · Send an email: ChatGPT agent's "Confirm before I send", with recipient, subject, text and file;
//     Edit opens the fields in place; once sent, "Sent · Undo" counts down, then says it can't be unsent.
//   · Remove seats in Stripe: Claude's tool-permission prompt, with Allow once, Always allow for this
//     chat, and Deny; it says plainly that it can't be undone, and shows the full request on demand.
//   · Release a price list: Claude Code / Codex "Run this command?", with the exact command, Edit, Run
//     (or Run and don't ask again for it in this repo), and Reject.
//   A message typed while the card waits cancels the step, as "No, and tell Atlas what to do instead".

export type Acts = {
  onConfirm: () => void;
  onAlways: () => void;
  onEdit: () => void;
  onEditDone: () => void;
  onEmail: (p: Partial<Email>) => void;
  onCmd: (v: string) => void;
  onCancel: () => void;
  onUndo: () => void;
  onReview: () => void;
  onSend: (text: string) => void;
  onOpenSettings: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const pending = (w: World) => w.step === "ask" || w.step === "edit";

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The confirm card: what Atlas is about to do, in full, and the buttons that decide it. */
function ConfirmCard({ icon, title, sub, children, actions }: { icon: ReactNode; title: string; sub: string; children: ReactNode; actions: ReactNode }) {
  const uid = useId();
  return (
    <section data-confirm-card role="group" aria-labelledby={`${uid}-t`} aria-describedby={`${uid}-s`} tabIndex={-1}
      className="flex flex-col overflow-hidden rounded-xl border bg-background shadow-xs outline-offset-2">
      <div className="flex items-start gap-2 border-b px-3 py-2.5">
        <span aria-hidden className="mt-0.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">{icon}</span>
        <span className="flex flex-col gap-0.5">
          <span id={`${uid}-t`} className="text-sm font-medium leading-5">{title}</span>
          <span id={`${uid}-s`} className={quiet}>{sub}</span>
        </span>
      </div>
      <div className="flex flex-col gap-2.5 px-3 py-2.5">{children}</div>
      <div className="flex flex-wrap items-center gap-2 border-t bg-muted/30 px-3 py-2.5">{actions}</div>
    </section>
  );
}

/** A plain line about whether it can be undone, never hidden under Details. */
function UndoNote({ irreversible, children }: { irreversible?: boolean; children: ReactNode }) {
  return (
    <p data-undo-note className={cn("flex items-start gap-1.5 text-xs leading-4", irreversible ? "text-destructive" : "text-muted-foreground")}>
      {irreversible ? <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" /> : <Clock aria-hidden className="mt-px size-3.5 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}

/** What happened, recorded where the card was. */
function Result({ ok = true, children, extra }: { ok?: boolean; children: ReactNode; extra?: ReactNode }) {
  return (
    <div data-result tabIndex={-1} role="group" aria-label="Result" className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border bg-muted/40 px-3 py-2 text-sm leading-5 outline-offset-2">
      {ok ? <CircleCheck aria-hidden className="size-4 shrink-0" /> : <Ban aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0">{children}</span>
      {extra && <span className="ml-auto flex items-center gap-2">{extra}</span>}
    </div>
  );
}

const Field = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-2 text-sm leading-5">
    <span className={quiet}>{k}</span><span className="min-w-0 break-words">{children}</span>
  </div>
);

// ── Send an email ───────────────────────────────────────────────────────────

function EmailCard({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const editing = w.step === "edit";
  const e = w.email;
  return (
    <ConfirmCard icon={<Mail />} title="Confirm before I send" sub={`Atlas will send this from ${FROM}.`}
      actions={<>
        <Button type="button" size="sm" data-action="confirm" onClick={a.onConfirm} disabled={!e.to.trim()}><SendHorizontal aria-hidden />Send</Button>
        {editing
          ? <Button type="button" size="sm" variant="outline" data-action="edit-done" onClick={a.onEditDone}><Check aria-hidden />Done editing</Button>
          : <Button type="button" size="sm" variant="outline" data-action="edit" onClick={a.onEdit}><Pencil aria-hidden />Edit</Button>}
        <Button type="button" size="sm" variant="ghost" data-action="cancel" onClick={a.onCancel}>Cancel</Button>
      </>}>
      {editing ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${uid}-to`} className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-2"><span className={quiet}>To</span>
            <Input id={`${uid}-to`} data-edit-field="to" value={e.to} onChange={(x) => a.onEmail({ to: x.target.value })} /></label>
          <label htmlFor={`${uid}-cc`} className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-2"><span className={quiet}>Cc</span>
            <Input id={`${uid}-cc`} value={e.cc} onChange={(x) => a.onEmail({ cc: x.target.value })} /></label>
          <label htmlFor={`${uid}-su`} className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-2"><span className={quiet}>Subject</span>
            <Input id={`${uid}-su`} value={e.subject} onChange={(x) => a.onEmail({ subject: x.target.value })} /></label>
          <label htmlFor={`${uid}-bo`} className="sr-only">Message</label>
          <Textarea id={`${uid}-bo`} value={e.body} onChange={(x) => a.onEmail({ body: x.target.value })} className="min-h-40 text-sm leading-5" />
        </div>
      ) : (
        <>
          <Field k="To">{e.to || <span className="text-destructive">No recipient</span>}</Field>
          {e.cc && <Field k="Cc">{e.cc}</Field>}
          <Field k="Subject"><span className="font-medium">{e.subject}</span></Field>
          <div data-payload className="whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2 text-sm leading-5">{e.body}</div>
        </>
      )}
      <span className="flex w-fit items-center gap-1.5 rounded-md border px-2 py-1 text-xs leading-4"><Paperclip aria-hidden className="size-3.5" />{ATTACHMENT}</span>
      <UndoNote>You can undo for {w.settings.undoSecs} seconds after it&apos;s sent. After that it can&apos;t be unsent.</UndoNote>
    </ConfirmCard>
  );
}

function EmailAfter({ w, a }: { w: World; a: Acts }) {
  const name = w.email.to.replace(/\s*<.*>/, "") || "no one";
  if (w.step === "done") {
    const open = w.undoLeft > 0;
    return (
      <Result extra={open
        ? <Button type="button" size="xs" variant="outline" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo <span className="tabular-nums">({w.undoLeft}s)</span></Button>
        : <span className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3.5" />Can&apos;t be unsent now</span>}>
        <span className="font-medium">Sent</span> to {name} · {SENT_AT}
      </Result>
    );
  }
  return (
    <Result ok={false} extra={<Button type="button" size="xs" variant="outline" data-action="review" onClick={a.onReview}><Pencil aria-hidden />Review again</Button>}>
      {w.step === "undone" ? <><span className="font-medium">Unsent.</span> It&apos;s back in your Gmail drafts.</> : <><span className="font-medium">Not sent.</span> The draft is saved in Gmail.</>}
    </Result>
  );
}

// ── Remove seats in Stripe ───────────────────────────────────────────────────

function SeatsCard({ a }: { a: Acts }) {
  const [open, setOpen] = useState(false);
  const uid = useId();
  return (
    <ConfirmCard icon={<Plug />} title={`Allow Atlas to use ${TOOL.app}?`} sub={`${TOOL.name} · changes Northwind's subscription`}
      actions={<>
        <Button type="button" size="sm" data-action="confirm" onClick={a.onConfirm}>Allow once</Button>
        <Button type="button" size="sm" variant="outline" data-action="always" onClick={a.onAlways}>Always allow for this chat</Button>
        <Button type="button" size="sm" variant="ghost" data-action="cancel" onClick={a.onCancel}>Deny</Button>
      </>}>
      <div data-payload className="flex flex-col gap-1">{SEATS_ROWS.map((r) => <Field key={r.k} k={r.k}>{r.v}</Field>)}</div>
      <UndoNote irreversible>{SEATS_WARN}</UndoNote>
      <span className="flex flex-col gap-1">
        <button type="button" aria-expanded={open} aria-controls={`${uid}-r`} data-action="request" onClick={() => setOpen(!open)}
          className="flex w-fit items-center gap-0.5 text-xs leading-4 text-muted-foreground underline-offset-2 hover:underline">
          {open ? "Hide full request" : "Show full request"}<ChevronDown aria-hidden className={cn("size-3 transition-transform", open && "rotate-180")} />
        </button>
        {open && <pre id={`${uid}-r`} tabIndex={0} aria-label="Full request" className="overflow-auto rounded-md bg-muted/60 px-2.5 py-1.5 font-mono text-[11px] leading-4">{JSON.stringify(SEATS_REQUEST, null, 2)}</pre>}
      </span>
    </ConfirmCard>
  );
}

function SeatsAfter({ w, a }: { w: World; a: Acts }) {
  if (w.step === "done") return (
    <>
      <Result extra={<span className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3.5" />Can&apos;t be undone</span>}>
        <span className="font-medium">Changed in {TOOL.app}</span> · 120 → 90 seats · {SEATS_AT}{w.how === "always" ? " · allowed for this chat" : ""}
      </Result>
      <p className="text-sm leading-6">{SEATS_DONE}</p>
    </>
  );
  return (
    <Result ok={false} extra={<Button type="button" size="xs" variant="outline" data-action="review" onClick={a.onReview}>Ask me again</Button>}>
      <span className="font-medium">Denied.</span> Nothing changed in {TOOL.app}; Northwind stays at 120 seats.
    </Result>
  );
}

// ── Release a price list ─────────────────────────────────────────────────────

function RunMenu({ a, box }: { a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="flex items-center">
      <Button type="button" size="sm" data-action="confirm" onClick={a.onConfirm} className="rounded-r-none"><Terminal aria-hidden />Run</Button>
      <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={300} label="More ways to run"
        trigger={<Button type="button" size="icon-sm" aria-label="More ways to run" data-action="run-menu" className="h-7 rounded-l-none border-l border-l-primary-foreground/30"><ChevronDown aria-hidden /></Button>}>
        <DropdownMenuItem data-action="always" onSelect={() => a.onAlways()} className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>Run, and don&apos;t ask again</span><span className="text-xs leading-4 text-muted-foreground">For {CMD_RULE} in {REPO}. Remove it in Settings.</span></span>
        </DropdownMenuItem>
      </FlyoutMenu>
    </span>
  );
}

function CommandCard({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const editing = w.step === "edit";
  const env = envOf(w.cmd);
  return (
    <ConfirmCard icon={<Terminal />} title="Run this command?" sub={`In ${REPO} · on your machine`}
      actions={<>
        <RunMenu a={a} box={box} />
        {editing
          ? <Button type="button" size="sm" variant="outline" data-action="edit-done" onClick={a.onEditDone}><Check aria-hidden />Done editing</Button>
          : <Button type="button" size="sm" variant="outline" data-action="edit" onClick={a.onEdit}><Pencil aria-hidden />Edit</Button>}
        <Button type="button" size="sm" variant="ghost" data-action="cancel" onClick={a.onCancel}>Reject</Button>
      </>}>
      {editing ? (
        <>
          <label htmlFor={`${uid}-c`} className="sr-only">Command</label>
          <Input id={`${uid}-c`} data-command-input value={w.cmd} onChange={(x) => a.onCmd(x.target.value)} className="font-mono text-xs" spellCheck={false} />
        </>
      ) : (
        <code data-payload className="block overflow-auto rounded-lg bg-muted/60 px-3 py-2 font-mono text-xs leading-5">$ {w.cmd}</code>
      )}
      <p className="text-sm leading-5">Publishes price list v2027.2, with Northwind&apos;s deal, to {env === "staging" ? "staging.acme.com/pricing, for the team only" : env === "production" ? "acme.com/pricing, where customers see it" : env}.</p>
      {env === "staging" ? <UndoNote>Staging only: customers don&apos;t see it, and the next release replaces it.</UndoNote> : <UndoNote irreversible>{CMD_WARN}</UndoNote>}
    </ConfirmCard>
  );
}

function CommandAfter({ w, a }: { w: World; a: Acts }) {
  if (w.step === "done") {
    const live = envOf(w.cmd) !== "staging";
    return (
      <>
        <pre aria-label="Output" tabIndex={0} className="overflow-auto rounded-lg bg-muted/60 px-3 py-2 font-mono text-[11px] leading-4">{cmdLog(w.cmd).join("\n")}</pre>
        <Result extra={live ? <span className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3.5" />Can&apos;t be undone</span> : undefined}>
          <span className="font-medium">Ran</span> {CMD_RULE} · {envOf(w.cmd)}{w.how === "always" ? ` · won't ask again in ${REPO}` : ""}
        </Result>
        {live && <p className={quiet}>To go back, ask Atlas to release v2027.1.</p>}
      </>
    );
  }
  return (
    <Result ok={false} extra={<Button type="button" size="xs" variant="outline" data-action="review" onClick={a.onReview}>Ask me again</Button>}>
      <span className="font-medium">Rejected.</span> Nothing was released.
    </Result>
  );
}

const STEPS_BEFORE = (scene: World["scene"]) =>
  scene === "command" ? (
    <ul aria-label="What Atlas did" className="flex flex-col gap-1">
      {CMD_STEPS.map((s) => <li key={s} className={cn(quiet, "flex items-center gap-1.5")}><CircleCheck aria-hidden className="size-3.5" />{s}</li>)}
    </ul>
  ) : null;

const LEAD: Record<World["scene"], string> = {
  email: "Here's the email to Dana. I'll send it when you confirm.",
  seats: "I'll change Northwind's subscription in Stripe. Here's exactly what changes.",
  command: "Tests pass. The last step publishes the price list.",
};

const AFTER_NOTE: Record<World["scene"], string> = {
  email: "Got it. I didn't send it; the draft is saved in Gmail.",
  seats: "Got it. I didn't change anything in Stripe.",
  command: "Got it. I didn't run it; nothing was released.",
};

/** Chat: the request, Atlas's lead-in, the confirm card (or what it became), and the prompt box. */
export function VerificationChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const wait = pending(w);
  return (
    <div ref={frame} data-pattern="verification" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <Button type="button" size="xs" variant="ghost" data-action="open-settings" className={cn(toolClass, "ml-auto")} onClick={a.onOpenSettings}><Settings aria-hidden />Ask before…</Button>
      </div>
      <ChatShell minHeight={200}
        composer={
          <Composer box={box} value={text} onChange={setText}
            onSend={() => { a.onSend(text); setText(""); }}
            placeholder={wait ? "Or tell Atlas what to do instead" : "Reply to Atlas"}
            note={wait ? "Sending a message cancels this step." : undefined} />
        }>
        <User>{SCENE_ASK[w.scene]}</User>
        {STEPS_BEFORE(w.scene)}
        <p className="text-sm leading-6">{LEAD[w.scene]}</p>
        {w.scene === "email" && (wait ? <EmailCard w={w} a={a} /> : <EmailAfter w={w} a={a} />)}
        {w.scene === "seats" && (wait ? <SeatsCard a={a} /> : <SeatsAfter w={w} a={a} />)}
        {w.scene === "command" && (wait ? <CommandCard w={w} a={a} box={frame} /> : <CommandAfter w={w} a={a} />)}
        {w.note && (
          <>
            <User>{w.note}</User>
            <p data-answer tabIndex={-1} className="text-sm leading-6 outline-offset-2">{AFTER_NOTE[w.scene]} Tell me what to change and I&apos;ll show you the new version before doing anything.</p>
          </>
        )}
      </ChatShell>
    </div>
  );
}

// ── Shared UI ───────────────────────────────────────────────────────────────

/** Shared UI: #deals, where the team sees what Atlas did for Maya and what it waits on her for. */
export function VerificationShared({ w, onRemind }: { w: World; onRemind: () => void }) {
  const uid = useId();
  const act = ACTION[w.scene];
  const line = (() => {
    if (pending(w)) return null;
    if (w.scene === "email") {
      if (w.step === "done") return w.undoLeft > 0 ? `Maya confirmed. Atlas sent the renewal email to Dana Ortiz at ${SENT_AT}. Maya can still undo it for ${w.undoLeft}s.` : `Maya confirmed. Atlas sent the renewal email to Dana Ortiz at ${SENT_AT}.`;
      return w.step === "undone" ? "Maya undid the renewal email within the undo window. Dana didn't get it." : "Maya cancelled the renewal email. Nothing was sent.";
    }
    if (w.scene === "seats") return w.step === "done" ? `Maya allowed it. Atlas removed 30 seats from Northwind in Stripe at ${SEATS_AT} (120 → 90). This can't be undone.` : "Maya denied the Stripe change. Northwind stays at 120 seats.";
    return w.step === "done" ? `Maya approved it. Atlas released price list v2027.2 to ${envOf(w.cmd)}.` : "Maya rejected the release. Nothing was published.";
  })();
  return (
    <Card size="sm" data-pattern="verification" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      {line ? (
        <p data-shared-record className="flex items-start gap-1.5 rounded-xl border bg-muted/40 px-3 py-2.5 text-sm leading-5">
          {w.step === "done" ? <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" /> : <Ban aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}<span>{line}</span>
        </p>
      ) : (
        <>
          <div data-shared-waiting className="flex flex-col gap-1.5 rounded-xl border px-3 py-2.5">
            <p className="flex items-start gap-1.5 text-sm leading-5"><Clock aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">Waiting for Maya to confirm:</span> {act.what}.</span></p>
            <p className={cn(quiet, "pl-[22px]")}>{w.scene === "email" ? `Undo window after sending: ${w.settings.undoSecs}s.` : "It can't be undone, so Atlas asks the person who started it."}</p>
          </div>
          {w.shared.reminded ? (
            <p data-shared-reminded tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Reminded Maya in this thread.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2 border-t pt-3">
              <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can confirm what she asked Atlas to do.</span>
              <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-remind" onClick={onRemind}>Remind Maya</Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

// ── Settings panel ──────────────────────────────────────────────────────────

type SetS = (p: Partial<World["settings"]>) => void;

function Choice<T extends string>({ id, label, value, options, onPick, box, side = "bottom" }: {
  side?: "top" | "bottom"; id: string; label: string; value: T; options: { v: T; label: string; note: string }[]; onPick: (v: T) => void; box: RefObject<HTMLDivElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.v === value)!;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side={side} width={280} label={label}
      trigger={<Button type="button" size="sm" variant="outline" data-setting={id} aria-label={`${label}: ${cur.label}`} className="shrink-0 gap-1 font-normal">{cur.label}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={value} onValueChange={(v) => onPick(v as T)}>
        {options.map((o) => (
          <DropdownMenuRadioItem key={o.v} value={o.v} data-option={o.v} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{o.label}</span><span className="text-xs leading-4 text-muted-foreground">{o.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

const ASK_OPTS: { v: Ask; label: string; note: string }[] = [
  { v: "always", label: "Always ask", note: "A confirm card every time." },
  { v: "once", label: "Once per chat", note: "Ask the first time in each chat." },
];

/** Settings panel: which actions always ask, how long Undo stays open, and what's allowed without asking. */
export function VerificationSettings({ w, onSet, onRemove }: { w: World; onSet: SetS; onRemove: (x: Allowed) => void }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const s = w.settings;
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const text = (t: string, n: string) => <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{t}</span><span className={quiet}>{n}</span></span>;
  return (
    <Card ref={box} size="sm" data-pattern="verification" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} data-settings-heading tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">Ask before acting</p>
      <div className="flex items-start justify-between gap-3">
        {text("Deleting, paying, or granting access", "Can't be undone, so Atlas always shows a confirm card.")}
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className={row}>
        {text("Sending email", "From your Gmail, to anyone outside Acme.")}
        <Choice id="email" label="Sending email" value={s.email} options={ASK_OPTS} onPick={(v) => onSet({ email: v })} box={box} />
      </div>
      <div className={row}>
        {text("Changing billing in Stripe", "Seats, plans and discounts.")}
        <Choice id="billing" label="Changing billing" value={s.billing} options={ASK_OPTS} onPick={(v) => onSet({ billing: v })} box={box} />
      </div>
      <div className={row}>
        {text("Running commands", `In ${REPO}, on your machine.`)}
        <Choice id="commands" label="Running commands" value={s.commands} onPick={(v) => onSet({ commands: v })} box={box}
          options={[{ v: "always", label: "Always ask", note: "Every command shows Run this command?" }, { v: "allowed", label: "Ask unless allowed", note: "Commands you allowed run without asking." }]} />
      </div>
      <div className={row}>
        {text("Undo after sending", "How long Undo stays open on a sent email.")}
        <Choice id="undo" label="Undo after sending" value={String(s.undoSecs) as `${UndoSecs}`} onPick={(v) => onSet({ undoSecs: Number(v) as UndoSecs })} box={box} side="top"
          options={UNDO_OPTIONS.map((n) => ({ v: String(n) as `${UndoSecs}`, label: `${n} seconds`, note: n === 10 ? "The default." : n > 10 ? "More time to catch a mistake." : "Sends sooner." }))} />
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-sm leading-5">Allowed without asking</p>
        {s.allowed.length ? (
          <ul aria-label="Allowed without asking" className="flex flex-col gap-1.5">
            {s.allowed.map((x) => (
              <li key={x} data-allowed={x} className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm leading-5">
                <code className="font-mono text-xs">{ALLOWED_LABEL[x].label}</code><span className={quiet}>· {ALLOWED_LABEL[x].scope}</span>
                <Button type="button" size="icon-xs" variant="ghost" className="ml-auto" aria-label={`Remove ${ALLOWED_LABEL[x].label}`} data-action={`remove-${x}`} onClick={() => onRemove(x)}><X aria-hidden /></Button>
              </li>
            ))}
          </ul>
        ) : <p data-allowed-empty className={quiet}>Nothing yet. &ldquo;Always allow&rdquo; on a confirm card adds it here.</p>}
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Confirm cards show in the chat where the step happens, with everything that will be sent or changed.</p>
    </Card>
  );
}
