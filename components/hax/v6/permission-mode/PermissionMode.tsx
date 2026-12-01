"use client";
import { useId, type ReactNode } from "react";
import { Check, ChevronDown, CircleX, FileText, Hand, ListTodo, Pencil, Plus, SendHorizontal, Settings, ShieldAlert, Terminal, Zap, type LucideIcon } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { KIND_NOUN, MODE_ORDER, MODES, STEPS, type Kind, type ModeId, type Step, type Switch } from "./model";

// Permission Mode (shadcn/ui): how much the agent may do without asking, always in view where the
// person types. The control sits in the prompt box ("Ask first ▾"), as in Claude Code's app and
// Codex ("Full Access ▾" in the AI UX Pattern file's Input Bar). Its menu names each mode for what
// runs without asking. Full access stays out of the menu until it is turned on, and turning it on
// says plainly what it allows. In the chat above, the same run shows what the mode lets through:
// reads always run; edits and commands run, wait for an OK, or only get planned.

export const MODE_ICON: Record<ModeId, LucideIcon> = { ask: Hand, edits: Pencil, plan: ListTodo, auto: Zap, full: ShieldAlert };
const KIND_ICON: Record<Kind, LucideIcon> = { read: FileText, edit: Pencil, run: Terminal };

export type ModeControlProps = {
  mode: ModeId;
  onPick: (mode: ModeId) => void;
  /** Full access is turned on in settings, so it is in the menu. */
  fullAllowed: boolean;
  /** Ask to turn Full access on. */
  onAllowFull: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function ModeControl({ mode, onPick, fullAllowed, onAllowFull, open, onOpenChange }: ModeControlProps) {
  const Icon = MODE_ICON[mode];
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" aria-label={`Permission mode: ${MODES[mode].label}`} className={cn("gap-1.5 px-2 font-normal", mode === "full" && "text-destructive hover:text-destructive")}>
          <Icon aria-hidden />
          {MODES[mode].label}
          <ChevronDown aria-hidden className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-80">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">What it may do without asking</DropdownMenuLabel>
        {MODE_ORDER.filter((m) => m !== "full" || fullAllowed).map((m) => {
          const I = MODE_ICON[m];
          return (
            <DropdownMenuItem key={m} role="menuitemradio" aria-checked={mode === m} className="items-start gap-2.5 py-2" onSelect={() => onPick(m)}>
              <I aria-hidden className={cn("mt-0.5", m === "full" ? "text-destructive" : "text-muted-foreground")} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={cn("font-medium leading-5", m === "full" && "text-destructive")}>{MODES[m].label}</span>
                <span className="text-xs leading-4 text-muted-foreground">{MODES[m].menu}</span>
              </span>
              {mode === m && <Check aria-hidden className="mt-0.5" />}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        {!fullAllowed && (
          <DropdownMenuItem className="gap-2.5 text-xs leading-4 text-muted-foreground" onSelect={onAllowFull}>
            <Settings aria-hidden />
            Full access is off. Turn it on…
          </DropdownMenuItem>
        )}
        <p className="px-2 py-1.5 text-xs leading-4 text-muted-foreground">Some protected actions ask in every mode.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The prompt box the mode lives in: what the person types, with the mode control beside it. */
export function Composer({ control, className }: { control: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div data-pattern="permission-mode" data-slot="composer" className={cn("flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-xs", className)}>
      <label htmlFor={id} className="sr-only">Message</label>
      <textarea id={id} rows={1} placeholder="Ask anything" className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Add files"><Plus aria-hidden /></Button>
        {control}
        <Button type="button" size="icon-sm" className="ml-auto rounded-full" aria-label="Send" disabled><SendHorizontal aria-hidden /></Button>
      </div>
    </div>
  );
}

/** Turning on the mode that skips every check: it says what that allows and waits for a yes. */
export function FullAccessGuard({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const title = useId();
  return (
    <div role="group" aria-labelledby={title} className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs">
      <div className="flex flex-col gap-1">
        <p id={title} className="flex items-center gap-2 text-sm font-medium leading-5"><ShieldAlert aria-hidden className="size-4 text-destructive" />Turn on full access?</p>
        <p className="text-sm leading-5 text-muted-foreground">It will edit files, run commands and go online without asking, even outside this project. Use it only in a sandbox or a container you can throw away.</p>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="button" size="sm" variant="destructive" onClick={onConfirm}>Turn on full access</Button>
      </div>
    </div>
  );
}

// ── the run in the chat: what the mode lets through ───────────────────────────────────────────

function Notice({ s }: { s: Switch }) {
  const I = MODE_ICON[s.to];
  return (
    <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
      <I aria-hidden className="size-3.5" />
      {s.by} switched to {MODES[s.to].label}{s.via === "plan" ? " from the plan" : ""} · applies from its next action
    </p>
  );
}

function Row({ icon, children, sub, muted }: { icon: ReactNode; children: ReactNode; sub?: ReactNode; muted?: boolean }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground">{icon}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn("text-sm leading-5", muted && "text-muted-foreground")}>{children}</span>
        {sub && <span className="text-xs leading-4 text-muted-foreground">{sub}</span>}
      </span>
    </li>
  );
}

export type RunProps = {
  mode: ModeId;
  done: string[];
  running: string | null;
  denied: string | null;
  waiting: { step: Step; policy: "asks" | "plans" | "runs" | "checks" } | null;
  keepPlanning: boolean;
  switches: Switch[];
  onAllow: (step: string) => void;
  onDeny: (step: string) => void;
  onApprovePlan: (mode: ModeId) => void;
  onKeepPlanning: () => void;
};

export function Run({ mode, done, running, denied, waiting, keepPlanning, switches, onAllow, onDeny, onApprovePlan, onKeepPlanning }: RunProps) {
  const byId = Object.fromEntries(STEPS.map((s) => [s.id, s]));
  const items: ReactNode[] = [];
  const notices = (n: number) => switches.filter((s) => s.after === n).forEach((s, i) => items.push(<li key={`n${n}-${i}`}><Notice s={s} /></li>));
  notices(0);
  done.forEach((id, i) => {
    const s = byId[id];
    const I = KIND_ICON[s.kind];
    items.push(<Row key={id} icon={<I aria-hidden className="size-4" />} sub={s.result}>{s.text}</Row>);
    notices(i + 1);
  });
  if (running) items.push(<Row key="running" icon={<Spinner aria-hidden role="presentation" className="size-4" />} muted>{byId[running].live}…</Row>);

  return (
    <div data-pattern="permission-mode" className="flex flex-col gap-3">
      <ol aria-label="What it did" className="flex flex-col gap-2.5">{items}</ol>

      {denied && (
        <p className="flex items-start gap-2.5 text-sm leading-5">
          <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span>You said no to “{byId[denied].ask}”, so it stopped there. Nothing after it ran.</span>
        </p>
      )}

      {/* a step the mode doesn't let through: it waits for an OK */}
      {waiting?.policy === "asks" && (
        <div role="group" aria-label="Waiting for your OK" className="flex flex-col gap-2.5 rounded-xl border bg-card p-3 text-card-foreground">
          <p className="flex items-start gap-2.5 text-sm leading-5">
            <Hand aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium">{waiting.step.ask}?</span>
              <span className="text-xs leading-4 text-muted-foreground">{waiting.step.change ? `${waiting.step.change}. ` : ""}{MODES[mode].label} waits for your OK on {KIND_NOUN[waiting.step.kind]}.</span>
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pl-[26px]">
            <Button type="button" size="sm" onClick={() => onAllow(waiting.step.id)}>Allow once</Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => onDeny(waiting.step.id)}>Deny</Button>
          </div>
        </div>
      )}

      {/* Plan only: nothing changes until the plan is approved, and approving can pick the mode */}
      {waiting?.policy === "plans" && (
        <div role="group" aria-label="Plan ready" className="flex flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium leading-5">Plan ready. Nothing has changed yet.</p>
            <ol className="flex list-decimal flex-col gap-0.5 pl-5 text-sm leading-5 text-muted-foreground">
              {STEPS.filter((s) => !done.includes(s.id)).map((s) => <li key={s.id}>{s.ask}{s.change ? `: ${s.change}` : ""}</li>)}
            </ol>
          </div>
          {keepPlanning ? (
            <p className="text-xs leading-4 text-muted-foreground">Still in Plan only. Tell it what to change, or switch modes to start.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onApprovePlan("edits")}>Yes, accept edits</Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => onApprovePlan("ask")}>Yes, ask me first</Button>
              <Button type="button" size="sm" variant="ghost" onClick={onKeepPlanning}>Keep planning</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
