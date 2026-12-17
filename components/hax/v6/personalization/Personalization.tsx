"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, Lightbulb, Lock, MessageSquare, MoreHorizontal, Pencil, RotateCcw, Settings, SlidersHorizontal, Trash2, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel } from "../patterns/Composer";
import { ASK, ASK_TABLE, CHANNEL, EVIDENCE, JAN, JAN_PROSE, NEXT_ASK, OFFER, PROSE, Q4, TABLES, type Pref, type World } from "./model";

// Personalization (shadcn/ui): Atlas notices a habit and asks before it keeps it, as ChatGPT's and
// Claude's memory and Codex's AGENTS.md suggestions do. After Maya's third "put the numbers in a
// table", one offer sits under the answer: why (the three chats, linked), the rule it would add, and
// Yes / Not now / Don't suggest this. Yes shows "Preference saved" with Undo and Manage; the next
// answer is a table and says it came from her preferences, with "Show as text this time". Settings
// lists each learned preference with where it came from, a switch, Edit and Delete, plus switches to
// stop suggestions or stop using them. Nothing is applied without a yes.

export type Acts = {
  onDecide: (d: "yes" | "later" | "never") => void;
  onUndo: () => void;
  onWhy: (open: boolean) => void;
  onOpenChat: (chat: string) => void;
  onManage: () => void;
  onSend: (text: string) => void;
  onOneOff: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

export const tablesOn = (w: World) => !w.oneOff && w.settings.use && !!w.prefs.find((p) => p.id === TABLES.id)?.on;

function NumbersTable({ label, rows }: { label: string; rows: { label: string; n: string; value: string }[] }) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <Table aria-label={label}>
        <TableHeader><TableRow><TableHead /><TableHead className="text-right">Accounts</TableHead><TableHead className="text-right">Value</TableHead></TableRow></TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.label}><TableCell className="font-medium">{r.label}</TableCell><TableCell className="text-right tabular-nums">{r.n}</TableCell><TableCell className="text-right tabular-nums">{r.value}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Why?: the three chats where Maya asked for a table, each a link back to it. */
function WhyPanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  return (
    <FlyoutPanel open={w.why} onOpenChange={a.onWhy} box={box} side="bottom" width={320} label="Why Atlas suggested this"
      trigger={<Button type="button" size="xs" variant="ghost" data-action="why" className="h-auto px-1 py-0 font-normal underline underline-offset-2">Why?<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium leading-5">You asked for a table in 3 chats</p>
        <ul aria-label="Where this came from" className="flex flex-col">
          {EVIDENCE.map((e) => (
            <li key={e.chat}>
              <button type="button" data-evidence onClick={() => a.onOpenChat(e.chat)} className="flex w-full items-start gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-muted">
                <MessageSquare aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-col gap-0.5"><span className="text-sm leading-5 underline-offset-2 hover:underline">{e.chat}</span><span className={quiet}>&ldquo;{e.said}&rdquo; · {e.when}</span></span>
              </button>
            </li>
          ))}
        </ul>
        <p className={quiet}>Atlas only looks at your own chats for this. It never suggests from shared channels.</p>
      </div>
    </FlyoutPanel>
  );
}

/** The offer, once, under the answer: why, what would change, and the person's choice. */
function Offer({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  return (
    <div data-offer tabIndex={-1} role="group" aria-label="Suggested preference" className="flex flex-col gap-2.5 rounded-xl border bg-muted/40 px-3 py-3 outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm font-medium leading-5"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" />{OFFER.title}</p>
      <div className="flex flex-wrap items-center gap-x-1 pl-[22px] text-sm leading-5">{OFFER.why}<WhyPanel w={w} a={a} box={box} /></div>
      <div className="flex flex-col gap-1 pl-[22px]">
        <span className={quiet}>Atlas would add to your preferences:</span>
        <code data-rule className="w-fit rounded-md bg-background px-2 py-1 font-mono text-xs leading-4 ring-1 ring-border">+ {TABLES.text}</code>
        <span className={quiet}>{OFFER.change}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-[22px]">
        <Button type="button" size="sm" data-action="yes" onClick={() => a.onDecide("yes")}>Yes, use tables</Button>
        <Button type="button" size="sm" variant="outline" data-action="later" onClick={() => a.onDecide("later")}>Not now</Button>
        <Button type="button" size="sm" variant="ghost" data-action="never" onClick={() => a.onDecide("never")}>Don&apos;t suggest this</Button>
      </div>
    </div>
  );
}

/** What the person chose, in one quiet line where the offer was, with Undo. */
function Decided({ w, a }: { w: World; a: Acts }) {
  const line = w.decision === "yes"
    ? <><span className="font-medium">Preference saved.</span> Numbers show as a table from now on.</>
    : w.decision === "later" ? <>Not now. Atlas will ask again only if you keep asking for tables.</>
    : <>Atlas won&apos;t suggest this again. You can allow it in Settings.</>;
  return (
    <div data-decided tabIndex={-1} role="group" aria-label={w.decision === "yes" ? "Preference saved" : "Suggestion dismissed"} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs leading-4 text-muted-foreground outline-offset-2">
      <span className="flex items-center gap-1.5">{w.decision === "yes" && <Check aria-hidden className="size-3.5" />}<span>{line}</span></span>
      <span className="flex items-center gap-1">
        <Button type="button" size="xs" variant="ghost" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
        {w.decision !== "later" && <Button type="button" size="xs" variant="ghost" data-action="manage" onClick={a.onManage}><Settings aria-hidden />{w.decision === "yes" ? "Manage" : "Settings"}</Button>}
      </span>
    </div>
  );
}

/** The next answer: a table from the saved preference, and how to skip it once. */
function NextAnswer({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const on = tablesOn(w);
  return (
    <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2 text-sm leading-6 outline-offset-2">
      {on ? (
        <>
          <p>January so far, Northwind among the two at risk:</p>
          <NumbersTable label="January renewals so far" rows={JAN} />
          <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={260} label="Preference used"
            trigger={<Button type="button" size="xs" variant="ghost" data-action="pref-used" className="w-fit gap-1 px-1.5 font-normal text-muted-foreground"><SlidersHorizontal aria-hidden />Table, from your preferences<ChevronDown aria-hidden /></Button>}>
            <DropdownMenuItem data-action="one-off" onSelect={a.onOneOff}>Show as text this time</DropdownMenuItem>
            <DropdownMenuItem data-action="menu-manage" onSelect={a.onManage}>Manage preferences</DropdownMenuItem>
          </FlyoutMenu>
        </>
      ) : (
        <>
          <p>{JAN_PROSE}</p>
          {w.oneOff && <p className={quiet}>Shown as text this time. Your table preference is still on.</p>}
        </>
      )}
    </section>
  );
}

/** Chat: the third request for a table, the offer under it, and the next question. */
export function PersonalizationChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const offerShown = w.decision === null && w.settings.suggest;
  return (
    <div ref={frame} data-pattern="personalization" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span className={cn(quiet, "ml-auto")}>Q4 renewals</span>
      </div>
      <ChatShell minHeight={200}
        composer={
          <Composer box={box} value={text} onChange={setText} placeholder={w.scene === "offer" ? `Try: ${NEXT_ASK}` : "Reply to Atlas"}
            onSend={() => { a.onSend(text.trim()); setText(""); }} />
        }>
        <User>{ASK}</User>
        <p className="text-sm leading-6">{PROSE}</p>
        <User>{ASK_TABLE}</User>
        <NumbersTable label="Q4 renewals" rows={Q4} />
        {offerShown && <Offer w={w} a={a} box={frame} />}
        {w.decision !== null && <Decided w={w} a={a} />}
        {w.scene === "next" && (
          <>
            <User>{w.nextAsk || NEXT_ASK}</User>
            <NextAnswer w={w} a={a} box={frame} />
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #renewals keeps asking for tables; only the channel owner can make it the channel's default. */
export function PersonalizationShared({ w, onDecide, onUndo }: { w: World; onDecide: (d: "yes" | "later") => void; onUndo: () => void }) {
  const uid = useId();
  const d = w.shared.decision;
  return (
    <Card size="sm" data-pattern="personalization" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL.name} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{CHANNEL.people} people · you&apos;re {CHANNEL.viewer}, the channel owner</p>
      </div>
      {d === null ? (
        <div data-shared-offer tabIndex={-1} role="group" aria-label="Suggested channel default" className="flex flex-col gap-2 rounded-xl border bg-muted/40 px-3 py-3 outline-offset-2">
          <p className="flex items-start gap-1.5 text-sm font-medium leading-5"><Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" />Show numbers as a table in {CHANNEL.name}?</p>
          <p className="pl-[22px] text-sm leading-5">This channel asked for a table {CHANNEL.asks.length} times this month. It would apply to everyone&apos;s replies here.</p>
          <p className={cn(quiet, "pl-[22px]")}>{CHANNEL.asks.map((x) => `${x.who}, ${x.when}`).join(" · ")}</p>
          <div className="flex flex-wrap gap-2 pl-[22px]">
            <Button type="button" size="sm" data-action="shared-yes" onClick={() => onDecide("yes")}>Yes, for this channel</Button>
            <Button type="button" size="sm" variant="outline" data-action="shared-later" onClick={() => onDecide("later")}>Not now</Button>
          </div>
        </div>
      ) : (
        <div data-shared-decided tabIndex={-1} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs leading-4 text-muted-foreground outline-offset-2">
          <span className="flex items-center gap-1.5">{d === "yes" && <Check aria-hidden className="size-3.5" />}{d === "yes" ? `Tables are now the default in ${CHANNEL.name}. Set by ${CHANNEL.viewer}; everyone here sees this note.` : `Not now. Atlas won't ask ${CHANNEL.name} again this month.`}</span>
          <Button type="button" size="xs" variant="ghost" data-action="shared-undo" onClick={onUndo}><RotateCcw aria-hidden />Undo</Button>
        </div>
      )}
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Only the channel owner can set a channel default. People&apos;s own preferences, like Maya&apos;s, aren&apos;t used here.</p>
    </Card>
  );
}

export type SettingsActs = {
  onSet: (p: Partial<World["settings"]>) => void;
  onToggle: (id: string, on: boolean) => void;
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onAllow: () => void;
};

/** One learned preference: what it is, where it came from, a switch, and Edit / Delete in its menu. */
function PrefRow({ p, s, box }: { p: Pref; s: SettingsActs; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(p.text);
  const input = useRef<HTMLInputElement>(null);
  const done = (save: boolean) => {
    if (save && draft.trim()) s.onEdit(p.id, draft.trim()); else setDraft(p.text);
    setEditing(false);
  };
  return (
    <li data-pref={p.id} tabIndex={-1} className="flex items-start gap-3 border-t pt-3 outline-offset-2">
      {editing ? (
        <form className="flex min-w-0 flex-1 flex-col gap-2" onSubmit={(e) => { e.preventDefault(); done(true); }}>
          <label htmlFor={`${uid}-e`} className="sr-only">Edit preference</label>
          <Input ref={input} id={`${uid}-e`} data-pref-input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus
            onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); done(false); } }} />
          <span className="flex gap-1.5">
            <Button type="submit" size="xs" data-action="pref-save">Save</Button>
            <Button type="button" size="xs" variant="ghost" onClick={() => done(false)}>Cancel</Button>
          </span>
        </form>
      ) : (
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn("text-sm leading-5", !p.on && "text-muted-foreground")}>{p.text}</span>
          <span className={quiet}>{p.from}{p.on ? "" : " · Off"}</span>
        </span>
      )}
      {!editing && (
        <div className="flex shrink-0 items-center gap-1">
          <Switch data-setting={`pref-${p.id}`} aria-label={`Use: ${p.text}`} checked={p.on} onCheckedChange={(v) => s.onToggle(p.id, v)} />
          <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={180} label={`${p.text}: more`}
            trigger={<Button type="button" size="icon-sm" variant="ghost" data-action={`pref-more-${p.id}`} aria-label={`More for: ${p.text}`}><MoreHorizontal aria-hidden /></Button>}>
            <DropdownMenuItem data-action="pref-edit" onSelect={() => { setDraft(p.text); setEditing(true); }}><Pencil aria-hidden />Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-action="pref-delete" variant="destructive" onSelect={() => s.onDelete(p.id)}><Trash2 aria-hidden />Delete</DropdownMenuItem>
          </FlyoutMenu>
        </div>
      )}
    </li>
  );
}

/** Settings panel: whether Atlas suggests and uses preferences, and each learned preference. */
export function PersonalizationSettings({ w, s }: { w: World; s: SettingsActs }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <div ref={box}>
      <Card size="sm" data-pattern="personalization" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Personalization</p>
        <label htmlFor={`${uid}-s`} className="flex cursor-pointer items-start justify-between gap-3">
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Suggest preferences</span><span className={quiet}>Atlas offers one when it notices a habit. Nothing is saved without your yes.</span></span>
          <Switch id={`${uid}-s`} data-setting="suggest" checked={w.settings.suggest} onCheckedChange={(v) => s.onSet({ suggest: v })} />
        </label>
        <label htmlFor={`${uid}-u`} className={cn(row, "cursor-pointer")}>
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Use saved preferences</span><span className={quiet}>Turn off for replies without them. They stay saved.</span></span>
          <Switch id={`${uid}-u`} data-setting="use" checked={w.settings.use} onCheckedChange={(v) => s.onSet({ use: v })} />
        </label>
        <div className="flex flex-col gap-0 border-t pt-3">
          <p id={`${uid}-l`} data-prefs-list tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">Learned preferences <span className="font-normal text-muted-foreground">· {w.prefs.length}</span></p>
          {w.prefs.length ? (
            <ul aria-labelledby={`${uid}-l`} className="mt-3 flex flex-col gap-3 [&>li:first-child]:border-t-0 [&>li:first-child]:pt-0">
              {w.prefs.map((p) => <PrefRow key={p.id} p={p} s={s} box={box} />)}
            </ul>
          ) : <p className={cn(quiet, "mt-2")}>No preferences saved. Atlas replies as it would for anyone.</p>}
        </div>
        {w.decision === "never" && (
          <div data-hidden-suggestion className={row}>
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Hidden suggestion</span><span className={quiet}>Show numbers as a table by default</span></span>
            <Button type="button" size="xs" variant="outline" data-action="allow" onClick={s.onAllow}>Allow again</Button>
          </div>
        )}
        <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Your preferences apply only to your own chats.</p>
      </Card>
    </div>
  );
}
