"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, CircleAlert, CircleCheck, CircleX, Clock, FileText, Lock, MessageSquare, Plug, RefreshCw, Search,
  Settings, SkipForward, Terminal, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK_EMAIL, ASK_NOTES, ASK_RENEW, ASK_TESTS, CHATS, CUTOFF, DIGEST, EMAIL_PARTIAL, EMAIL_REST, FOUND, GREETING, LIMIT, MODELS,
  RENEW_FULL, RENEW_GAP, RENEW_PARTIAL, RESETS, SEARCHED, SLACK_REPLY, SUGGESTIONS, TASK, TOOL, WIDEN, modelLabel,
  type Model, type World,
} from "./model";

// Error & Empty States (shadcn/ui): what went wrong, or that there's nothing to show, said in the
// conversation where it happened, as Claude, ChatGPT and Codex do, never in a dialog. Each state says
// what happened in plain words, what was kept, and one next step; the code behind it is under Details.
//   · Cut off: the partial reply stays, a red line says the connection dropped, with Retry and Continue.
//   · Tool failed: the failed step says which tool and why, with Reconnect; the answer says what's missing.
//   · Limit reached: when it resets, the typed message kept, and another model in the model menu.
//   · Nothing found: what was searched, and how to widen it.
//   · Task failed (Codex): the command and its log line, Retry, and the environment's settings.
//   · Empty: a new chat greets and suggests; a search of past chats with no match says so, with Clear search.

export type Acts = {
  onSend: (text: string) => void;
  onRetry: (how: "retry" | "continue") => void;
  onReconnect: () => void;
  onModel: (m: Model) => void;
  onUseLite: () => void;
  onNotify: () => void;
  onDraft: (v: string) => void;
  onWiden: (id: string) => void;
  onTaskRetry: () => void;
  onEnvSettings: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

/** The code behind a state, shown only when asked for (or always, if Settings says so). */
function Details({ code, open: start }: { code: string; open: boolean }) {
  const [open, setOpen] = useState(start);
  const id = useId();
  const shown = open || start;
  return (
    <span className="flex flex-col gap-1">
      <button type="button" aria-expanded={shown} aria-controls={id} data-action="details" onClick={() => setOpen(!open)} disabled={start}
        className="flex w-fit items-center gap-0.5 text-xs leading-4 text-muted-foreground underline-offset-2 hover:underline disabled:no-underline">
        Details<ChevronDown aria-hidden className={cn("size-3 transition-transform", shown && "rotate-180")} />
      </button>
      {shown && <code id={id} className="w-fit rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-4 text-muted-foreground">{code}</code>}
    </span>
  );
}

/** An error line under the reply it cut short: red, plain words, then its next steps. */
function ErrorLine({ title, text, code, w, children }: { title: string; text: string; code: string; w: World; children?: ReactNode }) {
  return (
    <div data-error role="group" aria-label={title} tabIndex={-1} className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5">
        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
        <span><span className="font-medium text-destructive">{title}.</span> {text}</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pl-[22px]">
        {children}
        <Details code={code} open={w.settings.details} />
      </div>
    </div>
  );
}

/** Search chats, in the header: the history list, and what it says when nothing matches. */
function SearchChats({ box }: { box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const hits = CHATS.filter((c) => c.title.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={300} label="Search chats"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="search-chats" className={toolClass}><Search aria-hidden />Search chats</Button>}>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${uid}-q`} className="sr-only">Search chats</label>
        <Input ref={input} id={`${uid}-q`} data-search-input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" autoFocus />
        {hits.length ? (
          <ul aria-label="Chats" className="flex flex-col">
            {hits.map((c) => (
              <li key={c.title} className="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm leading-5">
                <MessageSquare aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /><span className="truncate">{c.title}</span><span className={cn(quiet, "ml-auto shrink-0")}>{c.when}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div data-empty-search role="status" className="flex flex-col items-start gap-2 px-1.5 py-2">
            <p className="text-sm leading-5">No chats match &ldquo;{q.trim()}&rdquo;</p>
            <p className={quiet}>Search looks at chat titles and messages from the last 90 days.</p>
            <Button type="button" size="xs" variant="outline" data-action="clear-search" onClick={() => { setQ(""); input.current?.focus(); }}>Clear search</Button>
          </div>
        )}
      </div>
    </FlyoutPanel>
  );
}

/** The model menu in the prompt box: where another model is picked when one hits its limit. */
function ModelMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const limited = w.scene === "limit" && !w.fixed;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Model"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="model" className={toolClass}>{modelLabel(w.model)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Model</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.model} onValueChange={(v) => a.onModel(v as Model)}>
        {MODELS.map((m) => (
          <DropdownMenuRadioItem key={m.id} value={m.id} data-model={m.id} disabled={limited && m.id === "pro"} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{m.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{limited && m.id === "pro" ? `Limit reached. Resets at ${RESETS}.` : m.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

function NewChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-empty-chat className="flex flex-col items-start gap-3 py-2">
      <p className="text-lg font-medium leading-7">{GREETING}</p>
      {w.settings.suggestions ? (
        <div className="flex flex-wrap gap-1.5" aria-label="Suggestions" role="group">
          {SUGGESTIONS.map((s) => <Button key={s} type="button" size="sm" variant="outline" data-suggestion className="rounded-full font-normal" onClick={() => a.onSend(s)}>{s}</Button>)}
        </div>
      ) : <p className={quiet}>Ask anything, or attach a file.</p>}
    </div>
  );
}

function CutOff({ w, a }: { w: World; a: Acts }) {
  return (
    <>
      <User>{ASK_EMAIL}</User>
      <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">
        <p className="font-medium">{EMAIL_PARTIAL[0]}</p>
        <p>{EMAIL_PARTIAL[1]}</p>
        {w.fixed ? EMAIL_REST.map((l, i) => <p key={i}>{l}</p>) : <p>{EMAIL_PARTIAL[2]}<span aria-hidden className="text-muted-foreground"> …</span></p>}
      </section>
      {w.fixed
        ? <p data-recovered className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />{w.how === "continue" ? "Continued from where it stopped after a network error." : "Written again after a network error."}</p>
        : (
          <ErrorLine title={CUTOFF.title} text={CUTOFF.text} code={CUTOFF.code} w={w}>
            <Button type="button" size="xs" variant="outline" data-action="retry" onClick={() => a.onRetry("retry")}><RefreshCw aria-hidden />Retry</Button>
            <Button type="button" size="xs" variant="ghost" data-action="continue" onClick={() => a.onRetry("continue")}><SkipForward aria-hidden />Continue</Button>
          </ErrorLine>
        )}
    </>
  );
}

/** A step in the reply: what Atlas read, and whether it got it. */
function Step({ ok, label, detail, children }: { ok: boolean; label: string; detail: string; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-4">
      {ok ? <CircleCheck aria-hidden className="size-3.5 text-muted-foreground" /> : <CircleX aria-hidden className="size-3.5 text-destructive" />}
      <span className={ok ? "text-muted-foreground" : "font-medium text-destructive"}>{label}</span>
      <span className="text-muted-foreground">· {detail}</span>
      {children}
    </li>
  );
}

function ReconnectPanel({ a, box }: { a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="bottom" width={320} label="Reconnect Google Drive" returnFocus={false}
      trigger={<Button type="button" size="xs" variant="outline" data-action="reconnect"><Plug aria-hidden />Reconnect</Button>}>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-medium leading-5">Reconnect Google Drive</p>
        <p className="text-sm leading-5">{TOOL.failed.why}</p>
        <p className={quiet}>Reconnecting opens Google&apos;s sign-in. Atlas then reads the sheet and updates this answer.</p>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" data-action="reconnect-confirm" onClick={() => { setOpen(false); a.onReconnect(); }}>Sign in and reconnect</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Not now</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

function ToolFailed({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  return (
    <>
      <User>{ASK_RENEW}</User>
      <ul aria-label="What Atlas read" className="flex flex-col gap-1.5">
        <Step ok label={TOOL.ok.label} detail={TOOL.ok.detail} />
        {w.fixed ? <Step ok label={TOOL.fixed.label} detail={TOOL.fixed.detail} /> : (
          <Step ok={false} label={TOOL.failed.label} detail={TOOL.failed.detail}><ReconnectPanel a={a} box={box} /></Step>
        )}
      </ul>
      <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">
        <p>{RENEW_PARTIAL}</p>
        {w.fixed ? <p data-filled-gap>{RENEW_FULL}</p> : (
          <p data-gap className="flex items-start gap-1.5 rounded-lg border border-dashed px-3 py-2 text-sm leading-5">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><span>{RENEW_GAP}</span>
          </p>
        )}
        {!w.fixed && <Details code={TOOL.failed.code} open={w.settings.details} />}
        {w.fixed && <p className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />Updated after reconnecting Google Drive.</p>}
      </section>
    </>
  );
}

function LimitBanner({ w, a }: { w: World; a: Acts }) {
  if (w.fixed) return null;
  const auto = w.settings.onLimit === "lite";
  return (
    <div data-limit tabIndex={-1} role="group" aria-label={LIMIT.title} className="flex flex-col gap-2 rounded-xl border bg-muted/50 px-3 py-2.5 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5"><Clock aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">{LIMIT.title}.</span> {auto ? `Atlas Lite answers until ${RESETS}, as set in Settings. Your message is kept in the box.` : LIMIT.text}</span></p>
      {!auto && <div className="flex flex-wrap items-center gap-2 pl-[22px]">
        <Button type="button" size="xs" variant="outline" data-action="use-lite" onClick={a.onUseLite}>Send with Atlas Lite</Button>
        <Button type="button" size="xs" variant="ghost" data-action="notify" aria-pressed={w.notify} onClick={a.onNotify}>{w.notify ? <><Check aria-hidden />We&apos;ll remind you at {RESETS}</> : <>Remind me at {RESETS}</>}</Button>
      </div>}
    </div>
  );
}

function Limit({ w }: { w: World }) {
  return (
    <>
      <User>{ASK_EMAIL}</User>
      <p className="text-sm leading-6">Here&apos;s the email to Dana with both options. It&apos;s 112 words.</p>
      {w.fixed && (
        <>
          <User>{w.draft}</User>
          <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-1.5 text-sm leading-6 outline-offset-2">
            <p>{SLACK_REPLY}</p>
            <p className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />Answered by Atlas Lite. Atlas Pro is back at {RESETS}.</p>
          </section>
        </>
      )}
    </>
  );
}

function NothingFound({ w, a }: { w: World; a: Acts }) {
  return (
    <>
      <User>{ASK_NOTES}</User>
      <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2.5 text-sm leading-6 outline-offset-2">
        {w.fixed ? (
          <>
            <p>Found 2 notes for &ldquo;Northwind&rdquo;:</p>
            <ul className="flex flex-col gap-1.5">
              {FOUND.map((f) => <li key={f.title} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm leading-5"><FileText aria-hidden className="size-4 shrink-0" /><span>{f.title}</span><span className={cn(quiet, "ml-auto")}>{f.where}</span></li>)}
            </ul>
          </>
        ) : (
          <>
            <p>I couldn&apos;t find any notes matching &ldquo;Northwnd&rdquo; in your {SEARCHED.join(" or ")}. I searched titles and text from the last 12 months.</p>
            <div className="flex flex-col items-start gap-1.5">
              <span className={quiet}>Try:</span>
              {WIDEN.map((x) => <Button key={x.id} type="button" size="sm" variant="outline" data-widen={x.id} className="rounded-full font-normal" onClick={() => a.onWiden(x.id)}><Search aria-hidden />{x.label}</Button>)}
            </div>
          </>
        )}
      </section>
    </>
  );
}

function TaskFailed({ w, a }: { w: World; a: Acts }) {
  const passed = w.fixed;
  return (
    <>
      <User>{ASK_TESTS}</User>
      <section data-answer data-task tabIndex={-1} aria-label={`Task: ${TASK.title}`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <Terminal aria-hidden className="size-4" />
          <span className="text-sm font-medium leading-5">{TASK.title}</span>
          <span className={quiet}>{TASK.repo}</span>
          <Badge variant={passed ? "secondary" : "destructive"} className="ml-auto">{passed ? "Done" : w.attempts > 1 ? `Failed · ${w.attempts} tries` : "Failed"}</Badge>
        </div>
        <div className="flex flex-col gap-2 px-3 py-2.5">
          {passed ? (
            <>
              <p className="flex items-start gap-1.5 text-sm leading-5"><CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />{TASK.passed}</p>
              <p data-nothing className={cn(quiet, "pl-[22px]")}>{TASK.nothing}</p>
            </>
          ) : (
            <>
              <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" /><span>{TASK.failed}{w.attempts > 1 ? " Retrying won't help until Node is added to the environment." : ""}</span></p>
              <pre aria-label="Log" tabIndex={0} className="overflow-auto rounded-md bg-muted/60 px-2.5 py-1.5 font-mono text-[11px] leading-4">{TASK.log.join("\n")}</pre>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="xs" variant="outline" data-action="env-settings" onClick={a.onEnvSettings}><Settings aria-hidden />Open environment settings</Button>
                <Button type="button" size="xs" variant="ghost" data-action="task-retry" onClick={a.onTaskRetry}><RefreshCw aria-hidden />Retry</Button>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

/** Chat: the conversation for the current state, the header's Search chats, and the prompt box. */
export function ErrorEmptyStatesChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const limited = w.scene === "limit" && !w.fixed && w.model === "pro";
  const value = w.scene === "limit" ? (w.fixed ? "" : w.draft) : text;
  const onChange = w.scene === "limit" ? a.onDraft : setText;
  return (
    <div ref={frame} data-pattern="error-empty-states" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span className="ml-auto"><SearchChats box={frame} /></span>
      </div>
      <ChatShell minHeight={w.scene === "new" ? 300 : 200}
        composer={
          <div className="flex flex-col gap-2">
            {w.scene === "limit" && <LimitBanner w={w} a={a} />}
            <Composer box={box} value={value} onChange={onChange} canSend={limited ? false : undefined}
              onSend={() => { a.onSend(value); if (w.scene !== "limit") setText(""); }}
              placeholder={w.scene === "new" ? "Ask Atlas anything" : "Reply to Atlas"}
              tools={<ModelMenu w={w} a={a} box={box} />}
              note={w.scene === "new" ? "Atlas can make mistakes. Check important info." : undefined} />
          </div>
        }>
        {w.scene === "new" && <NewChat w={w} a={a} />}
        {w.scene === "cutoff" && <CutOff w={w} a={a} />}
        {w.scene === "tool" && <ToolFailed w={w} a={a} box={frame} />}
        {w.scene === "limit" && <Limit w={w} />}
        {w.scene === "nothing" && <NothingFound w={w} a={a} />}
        {w.scene === "task" && <TaskFailed w={w} a={a} />}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #deals, where a scheduled digest couldn't post; only its owner can reconnect it. */
export function ErrorEmptyStatesShared({ w, onAsk }: { w: World; onAsk: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="error-empty-states" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{DIGEST.channel} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5">
        <p className="flex items-start gap-1.5 text-sm leading-5">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span><span className="font-medium">{DIGEST.title} didn&apos;t post.</span> {DIGEST.failed}</span>
        </p>
        <p className={cn(quiet, "pl-[22px]")}>{DIGEST.kept}</p>
        <div className="pl-[22px]"><Details code={DIGEST.code} open={w.settings.details} /></div>
      </div>
      {w.shared.asked ? (
        <p data-shared-asked tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya in this thread. The digest posts here once she signs in again.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can reconnect her Salesforce.</span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-ask" onClick={onAsk}>Ask Maya to reconnect</Button>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: how errors are shown, what happens at a limit, and the task environment. */
export function ErrorEmptyStatesSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="error-empty-states" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Errors and empty states</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">When a reply fails partway</span><span className={quiet}>Keep what came through, say why in plain words, and offer Retry.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <label htmlFor={`${uid}-d`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show error details</span><span className={quiet}>Open the code behind each error, for reporting it.</span></span>
        <Switch id={`${uid}-d`} data-setting="details" checked={w.settings.details} onCheckedChange={(v) => onSet({ details: v })} />
      </label>
      <label htmlFor={`${uid}-s`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Suggestions in a new chat</span><span className={quiet}>A few starting points under the greeting.</span></span>
        <Switch id={`${uid}-s`} data-setting="suggestions" checked={w.settings.suggestions} onCheckedChange={(v) => onSet({ suggestions: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-l`} className="text-sm leading-5">When I reach my Atlas Pro limit</p>
        <RadioGroup value={w.settings.onLimit} onValueChange={(v) => onSet({ onLimit: v as World["settings"]["onLimit"] })} aria-labelledby={`${uid}-l`} className="gap-2">
          <label htmlFor={`${uid}-la`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-la`} value="ask" data-setting="limit-ask" /><span className="text-sm leading-5">Keep my message and ask</span></label>
          <label htmlFor={`${uid}-ll`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ll`} value="lite" data-setting="limit-lite" /><span className="text-sm leading-5">Send it with Atlas Lite, and say so</span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-n`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Task environment: install Node 20</span><span className={quiet}>Setup for acme/pricing. Tasks that run npm need it.</span></span>
        <Switch id={`${uid}-n`} data-setting="node" checked={w.settings.node} onCheckedChange={(v) => onSet({ node: v })} />
      </label>
      {w.scene === "task" && !w.fixed && w.settings.node && (
        <p data-env-ready className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />Node 20 is added. Retry the task in Chat.</p>
      )}
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Errors never open a dialog; they show where they happened.</p>
    </Card>
  );
}
