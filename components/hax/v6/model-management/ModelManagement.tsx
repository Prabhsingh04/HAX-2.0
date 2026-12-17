"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, Clock, Hand, Lock, Sparkle, Terminal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ADMIN, ANSWER, ASK, CAPS, CODEX_PROJECTS, MEMBER, MODELS, MOVE_DAY, NEXT, PRO1_USERS, REPLY, RESEARCH_ASK, RESETS, RETIRES, START, TEAMS,
  TEST_DAY, canUse, capReached, effective, modelOf, money, teamOf, type ModelId, type Team, type World,
} from "./model";

// Model Management (shadcn/ui): an admin decides which models a workspace can use, the default, each
// team's monthly budget, and when an old model goes, as the ChatGPT Enterprise and Claude Team /
// Enterprise admin consoles do; members see the result in their model menu.
//   · Chat (Maya Chen, Sales): the model menu lists only what's allowed. A model that's off says "Not
//     enabled by your admin", with Ask Priya; a retiring one says when and what replaces it; at the
//     team's budget cap the Pro models pause and Atlas Lite answers until it resets.
//   · Settings panel (Priya Shah, admin): models with Allowed switches, cost and status; the default;
//     usage per team this month against its cap; and the plan to move from Pro 1 to Pro 2, with a test
//     group first and the Codex projects that pin the old model in config.toml.
//   · Shared UI: each admin change posted to members in #atlas-updates.

export type MemberActs = {
  onPick: (m: ModelId) => void;
  onAsk: () => void;
  onSend: (text: string) => void;
};

export type AdminActs = {
  onAllow: (m: ModelId, v: boolean) => void;
  onDefault: (m: ModelId) => void;
  onCap: (t: Team, cap: number | null) => void;
  onTestFirst: (v: boolean) => void;
  onSchedule: () => void;
  onMoveNow: () => void;
  onCancelPlan: () => void;
  onRequest: (yes: boolean) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const firstMove = (w: World) => (w.testFirst ? TEST_DAY : MOVE_DAY);

/** What Maya's model menu says under each model. */
function memberNote(w: World, id: ModelId) {
  const m = modelOf(id);
  if (!w.allowed[id]) return id === "research" ? `Not enabled by your admin · ${w.asked ? "Asked Priya" : "Ask Priya"}` : "Not enabled by your admin yet";
  if (m.pro && capReached(w, "sales")) return `Sales budget used · back on ${RESETS}`;
  if (id === "pro1") return w.plan === "scheduled" ? `Retires ${RETIRES} · your chats move to Pro 2 on ${firstMove(w)}` : `Retires ${RETIRES} · replaced by Pro 2`;
  if (id === "pro2" && w.plan !== "done") return `${m.what} · New`;
  return m.what;
}

/** The model menu in Maya's prompt box: only what the workspace allows can be picked. */
function MemberModelMenu({ w, a, box }: { w: World; a: MemberActs; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const cur = effective(w);
  const list = MODELS.filter((m) => !(m.id === "pro1" && w.plan === "done"));
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={320} label="Model"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="model" className={toolClass}>{modelOf(cur).name}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5">
        <span>Model</span>
        <span className="flex items-center gap-1 text-xs font-normal leading-4 text-muted-foreground"><Lock aria-hidden className="size-3" />Managed by your admin, {ADMIN}</span>
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup value={cur} onValueChange={(v) => a.onPick(v as ModelId)}>
        {list.map((m) => {
          const off = !canUse(w, m.id);
          return (
            <DropdownMenuRadioItem key={m.id} value={m.id} data-model={m.id} disabled={off} className="items-start py-1.5 data-[disabled]:opacity-100">
              <span className="flex flex-col gap-0.5">
                <span className={cn("flex items-center gap-1.5", off && "text-muted-foreground")}>{m.name}{w.def === m.id && <span className={quiet}>Default</span>}</span>
                <span data-menu-note className={quiet}>{memberNote(w, m.id)}</span>
              </span>
            </DropdownMenuRadioItem>
          );
        })}
      </DropdownMenuRadioGroup>
      {!w.allowed.research && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem data-action="ask-admin" disabled={w.asked} onSelect={a.onAsk} className="data-[disabled]:opacity-100 data-[disabled]:text-muted-foreground">
            {w.asked ? <Check aria-hidden /> : <Hand aria-hidden />}
            {w.asked ? `Asked ${ADMIN.split(" ")[0]} for Atlas Research` : `Ask ${ADMIN.split(" ")[0]} to turn on Atlas Research`}
          </DropdownMenuItem>
        </>
      )}
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Atlas's reply, with the model that wrote it underneath, as Claude and ChatGPT label answers. */
function Answer({ text, model, note, fresh }: { text: string; model: ModelId; note?: string; fresh?: boolean }) {
  return (
    <section data-answer-new={fresh ? "" : undefined} tabIndex={fresh ? -1 : undefined} aria-label="Atlas's reply" className="flex flex-col gap-1.5 text-sm leading-6 outline-offset-2">
      <p>{text}</p>
      <p className={cn(quiet, "flex items-center gap-1")}><Sparkle aria-hidden className="size-3" />{modelOf(model).name}{note ? ` · ${note}` : ""}</p>
    </section>
  );
}

/** One line above the prompt box: what the admin's setup means for this chat right now. */
function Notice({ w, a }: { w: World; a: MemberActs }) {
  const box = "flex items-start gap-1.5 rounded-xl border bg-muted/50 px-3 py-2 text-xs leading-4";
  if (capReached(w, "sales")) {
    return <p data-notice className={box}><Clock aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium">Sales has used its Pro budget for December.</span> Atlas Lite answers until {RESETS}. Set by {ADMIN}.</span></p>;
  }
  if (w.plan === "scheduled") {
    return <p data-notice className={box}><Clock aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium">Your chats move to Atlas Pro 2 on {firstMove(w)}</span>{w.testFirst ? ", as Sales tries it first" : ""}. Atlas Pro 1 retires {RETIRES}.</span></p>;
  }
  if (w.plan === "none" && effective(w) === "pro1") {
    return (
      <div data-notice className={cn(box, "items-center")}>
        <Clock aria-hidden className="size-3.5 shrink-0" />
        <span className="flex-1">Atlas Pro 1 retires {RETIRES} · replaced by Atlas Pro 2.</span>
        {w.allowed.pro2 && <Button type="button" size="xs" variant="outline" data-action="try-pro2" onClick={() => a.onPick("pro2")}>Use Pro 2</Button>}
      </div>
    );
  }
  return null;
}

/** Chat: Maya's side. The model menu shows what her admin allows, and why the rest can't be picked. */
export function ModelManagementChat({ w, a }: { w: World; a: MemberActs }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(NEXT);
  return (
    <div data-pattern="model-management" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span className={cn(quiet, "ml-auto flex items-center gap-1")}><Users aria-hidden className="size-3.5" />Acme workspace · {MEMBER}, Sales</span>
      </div>
      <ChatShell minHeight={340}
        composer={
          <div className="flex flex-col gap-2">
            <Notice w={w} a={a} />
            <Composer box={box} value={text} onChange={setText}
              onSend={() => { a.onSend(text.trim()); setText(""); }}
              placeholder="Reply to Atlas"
              end={<MemberModelMenu w={w} a={a} box={box} />} />
          </div>
        }>
        <User>{ASK}</User>
        <Answer text={ANSWER} model="pro1" />
        {w.plan === "done" && (
          <p data-moved role="note" className={cn(quiet, "flex items-center gap-2 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border")}>
            Moved to Atlas Pro 2 on {MOVE_DAY} by {ADMIN}
          </p>
        )}
        {w.asked && (
          <p data-asked tabIndex={-1} className={cn(quiet, "flex items-start gap-1.5 outline-offset-2")}>
            <Check aria-hidden className="mt-px size-3.5 shrink-0" />
            <span>{w.allowed.research ? `${ADMIN} turned on Atlas Research. It's in your model menu.` : `You asked ${ADMIN} to turn on Atlas Research. Her answer comes in #atlas-updates.`}</span>
          </p>
        )}
        {w.sent && (
          <>
            <User>{w.sent.text}</User>
            <Answer fresh text={REPLY} model={w.sent.model}
              note={w.sent.model === "lite" && capReached(w, "sales") ? `Pro models are back on ${RESETS}` : undefined} />
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #atlas-updates, where each admin change is posted for members. Jordan Lee is reading. */
export function ModelManagementShared({ w, onAck }: { w: World; onAck: () => void }) {
  const uid = useId();
  const items: string[] = [];
  if (w.plan === "done") items.push(`Everyone is on Atlas Pro 2 now, and Atlas Pro 1 is off. Your chats and the Codex projects moved with you; older answers keep their Pro 1 label.`);
  else if (w.plan === "scheduled") items.push(`Atlas Pro 1 retires ${RETIRES}. Chats move to Atlas Pro 2 on ${MOVE_DAY}${w.testFirst ? `; Sales tries it first, from ${TEST_DAY}` : ""}. Nothing to do: your chats and Codex projects move with you.`);
  else items.push(`Atlas Pro 1 retires ${RETIRES}. It's replaced by Atlas Pro 2. ${ADMIN.split(" ")[0]} will post the move date here.`);
  if (w.allowed.pro2 && w.plan === "none") items.push("Atlas Pro 2 is on for everyone. Pick it in the model menu.");
  if (w.def !== START.def && !(w.plan === "done" && w.def === "pro2")) items.push(`New chats start on ${modelOf(w.def).name}.`);
  if (w.allowed.research) items.push("Atlas Research is on. It uses the most, so keep it for deep research.");
  for (const t of TEAMS) if (w.caps[t.id] !== START.caps[t.id]) items.push(w.caps[t.id] === null ? `${t.name} has no monthly budget cap now.` : `The ${t.name} team's monthly budget is now ${money(w.caps[t.id] as number)}.`);
  if (capReached(w, "sales")) items.push(`Sales reached its December budget. Atlas Lite answers for Sales until ${RESETS}.`);
  return (
    <Card size="sm" data-pattern="model-management" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#atlas-updates</p>
        <p className={cn(quiet, "flex items-center gap-1")}><Users aria-hidden className="size-3.5" />48 members · you&apos;re Jordan Lee, Support</p>
      </div>
      <article aria-label="Model changes from your admin" className="flex flex-col gap-2 border-t pt-3">
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm leading-5">
          <span className="font-medium">Atlas</span><Badge variant="secondary">AI</Badge>
          <span className={quiet}>for {ADMIN}, admin · 10:12</span>
        </p>
        <p className="text-sm font-medium leading-5">Model changes</p>
        <ul data-changes className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-5">
          {items.map((t) => <li key={t}>{t}</li>)}
        </ul>
        {w.asked && (
          <div className="ml-3 flex flex-col gap-1.5 border-l pl-3">
            <p className="text-sm leading-5"><span className="font-medium">{MEMBER}</span> <span className={quiet}>10:40</span><br />{RESEARCH_ASK}</p>
            {w.allowed.research && <p className="text-sm leading-5"><span className="font-medium">{ADMIN}</span> <span className={quiet}>10:52</span><br />Turned it on for everyone.</p>}
          </div>
        )}
      </article>
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <span className={quiet}>Your team: Support · {money(START.used.support)} of {w.caps.support === null ? "no cap" : money(w.caps.support)} used this month</span>
        <Button type="button" size="sm" variant="outline" className="ml-auto" data-ack aria-pressed={w.ack} onClick={onAck}>
          {w.ack ? <><Check aria-hidden />Seen</> : "Got it"}
        </Button>
      </div>
    </Card>
  );
}

/** The workspace default for new chats: a menu of the allowed models. */
function DefaultMenu({ w, a, box }: { w: World; a: AdminActs; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const list = MODELS.filter((m) => w.allowed[m.id] && !(m.id === "pro1" && w.plan === "done"));
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={260} label="Default model"
      trigger={<Button type="button" size="sm" variant="outline" data-action="default-model">{modelOf(w.def).name}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Default for new chats</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.def} onValueChange={(v) => a.onDefault(v as ModelId)}>
        {list.map((m) => (
          <DropdownMenuRadioItem key={m.id} value={m.id} data-default={m.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{m.name}</span><span className={quiet}>{m.what} · {m.cost} cost</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** A team's monthly budget: a menu of caps. */
function CapMenu({ w, a, t, box }: { w: World; a: AdminActs; t: Team; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const cap = w.caps[t];
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={200} label={`${teamOf(t).name} monthly cap`}
      trigger={<Button type="button" size="xs" variant="ghost" data-cap={t} aria-label={`${teamOf(t).name} cap: ${cap === null ? "no cap" : money(cap)}. Change`} className={toolClass}>Cap {cap === null ? "none" : money(cap)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>{teamOf(t).name} · monthly cap</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={cap === null ? "none" : String(cap)} onValueChange={(v) => a.onCap(t, v === "none" ? null : Number(v))}>
        {CAPS.map((c) => <DropdownMenuRadioItem key={c} value={String(c)} data-cap-option={c}>{money(c)}</DropdownMenuRadioItem>)}
        <DropdownMenuRadioItem value="none" data-cap-option="none">No cap</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

function status(w: World, id: ModelId): { label: string; variant: "secondary" | "warning" | "outline" } | null {
  if (id === "pro1") return w.plan === "done" ? { label: "Retired", variant: "outline" } : { label: `Retires ${RETIRES}`, variant: "warning" };
  if (id === "pro2" && w.plan !== "done") return { label: "New", variant: "secondary" };
  return null;
}

/** Settings panel: Priya's side. Which models are on, the default, each team's budget, and the move off Pro 1. */
export function ModelManagementSettings({ w, a }: { w: World; a: AdminActs }) {
  const uid = useId();
  const frame = useRef<HTMLDivElement>(null);
  const section = "flex flex-col gap-2 border-t pt-3";
  return (
    <div ref={frame}>
      <Card size="sm" data-pattern="model-management" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-h`} data-settings-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">Models</p>
          <p className={quiet}>Acme workspace · 48 members · you&apos;re {ADMIN}, admin</p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t pt-3">
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Default for new chats</span><span className={quiet}>Members can switch to any allowed model.</span></span>
          <DefaultMenu w={w} a={a} box={frame} />
        </div>

        <Table aria-label="Models in this workspace">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-0">Model</TableHead><TableHead>Cost</TableHead><TableHead className="pr-0 text-right">Allowed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MODELS.map((m) => {
              const st = status(w, m.id);
              const retired = m.id === "pro1" && w.plan === "done";
              const isDef = w.def === m.id;
              const sw = `${uid}-${m.id}`;
              return (
                <TableRow key={m.id} data-model-row={m.id} className="hover:bg-transparent">
                  <TableCell className="pl-0">
                    <span className="flex flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <label htmlFor={sw} className="font-medium">{m.name}</label>
                        {isDef && <Badge variant="outline">Default</Badge>}
                        {st && <Badge variant={st.variant}>{st.label}</Badge>}
                      </span>
                      <span className={quiet}>{m.id === "pro1" && !retired ? `Replaced by Pro 2 · ${PRO1_USERS} people use it` : m.what}</span>
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{m.cost}</TableCell>
                  <TableCell className="pr-0 text-right">
                    <Switch id={sw} data-allow={m.id} checked={w.allowed[m.id] && !retired} disabled={isDef || retired}
                      aria-describedby={isDef || retired ? `${sw}-why` : undefined}
                      onCheckedChange={(v) => a.onAllow(m.id, v)} />
                    {(isDef || retired) && <span id={`${sw}-why`} className="sr-only">{retired ? "Retired." : "The default can't be turned off. Pick another default first."}</span>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {w.asked && !w.allowed.research && (
          <div data-request className="flex flex-col gap-2 rounded-xl border bg-muted/50 px-3 py-2.5">
            <p className="text-sm leading-5"><span className="font-medium">{MEMBER} asked for Atlas Research.</span> &ldquo;{RESEARCH_ASK}&rdquo;</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="xs" data-action="approve" onClick={() => a.onRequest(true)}>Turn on for everyone</Button>
              <Button type="button" size="xs" variant="ghost" data-action="decline" onClick={() => a.onRequest(false)}>Not now</Button>
            </div>
          </div>
        )}

        <div className={section}>
          <p className="text-sm leading-5">Usage this month</p>
          <ul aria-label="Usage per team in December" className="flex flex-col gap-2.5">
            {TEAMS.map((t) => {
              const cap = w.caps[t.id];
              const used = w.used[t.id];
              const hit = capReached(w, t.id);
              return (
                <li key={t.id} data-team={t.id} className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 text-sm leading-5">
                    <span className="font-medium">{t.name}</span>
                    <span className={quiet}>{t.people} people</span>
                    {hit && <Badge variant="destructive">Cap reached</Badge>}
                    <span className="ml-auto flex items-center gap-1">
                      <span className="tabular-nums">{money(used)}{cap !== null && <span className="text-muted-foreground"> of {money(cap)}</span>}</span>
                      <CapMenu w={w} a={a} t={t.id} box={frame} />
                    </span>
                  </span>
                  <Progress value={cap === null ? 0 : Math.min(100, (used / cap) * 100)} aria-label={`${t.name}: ${money(used)} of ${cap === null ? "no cap" : money(cap)}`} className="h-1.5" />
                </li>
              );
            })}
          </ul>
          <p className={quiet}>At the cap, the team&apos;s Pro models pause and Atlas Lite answers until {RESETS}.</p>
        </div>

        <div className={section}>
          <p className="text-sm leading-5">{w.plan === "done" ? "Atlas Pro 1 is retired" : `Atlas Pro 1 retires ${RETIRES}`}</p>
          <p className={quiet}>Replaced by Atlas Pro 2. {PRO1_USERS} people use Pro 1, and {CODEX_PROJECTS.length} Codex projects set it in config.toml:</p>
          <p className="flex flex-wrap items-center gap-1.5 text-xs leading-4">
            <Terminal aria-hidden className="size-3.5 text-muted-foreground" />
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">model = &quot;{w.plan === "done" ? "atlas-pro-2" : "atlas-pro-1"}&quot;</code>
            <span className="text-muted-foreground">in {CODEX_PROJECTS.join(" and ")}</span>
          </p>
          {w.plan === "none" && (
            <>
              <label htmlFor={`${uid}-test`} className="flex cursor-pointer items-start justify-between gap-3 pt-1">
                <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Test with Sales first</span><span className={quiet}>Sales moves on {TEST_DAY}, ten days before everyone else.</span></span>
                <Switch id={`${uid}-test`} data-setting="test-first" checked={w.testFirst} onCheckedChange={a.onTestFirst} />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" data-action="schedule" onClick={a.onSchedule}>Move everyone to Pro 2 on {MOVE_DAY}</Button>
                {!w.allowed.pro2 && <span className={quiet}>This also turns on Pro 2.</span>}
              </div>
            </>
          )}
          {w.plan === "scheduled" && (
            <div data-plan tabIndex={-1} className="flex flex-col gap-2 rounded-xl border px-3 py-2.5 outline-offset-2">
              <p className="flex items-start gap-1.5 text-sm leading-5"><Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span><span className="font-medium">Scheduled.</span> {w.testFirst ? `Sales on ${TEST_DAY}, everyone on ${MOVE_DAY}.` : `Everyone on ${MOVE_DAY}.`} The Codex projects move too. Members were told in #atlas-updates.</span></p>
              <div className="flex flex-wrap gap-2 pl-[22px]">
                <Button type="button" size="xs" variant="outline" data-action="move-now" onClick={a.onMoveNow}>Move everyone now</Button>
                <Button type="button" size="xs" variant="ghost" data-action="cancel-plan" onClick={a.onCancelPlan}>Cancel plan</Button>
              </div>
            </div>
          )}
          {w.plan === "done" && (
            <p data-plan tabIndex={-1} className="flex items-start gap-1.5 text-sm leading-5 outline-offset-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0" />Everyone moved to Atlas Pro 2. Both Codex projects now use atlas-pro-2.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
