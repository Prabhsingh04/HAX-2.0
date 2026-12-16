"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { AppWindow, Check, ChevronDown, CircleCheck, CircleHelp, Lock, Mail, Sparkle, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ASK, CLOSE_EMAIL, FIELDS, SAVED_AT, STEPS, field, pending, ready, type Field, type FieldId, type World } from "./model";

// Auto-fill (shadcn/ui): Atlas fills a form in the person's open tab from what it knows, the way
// ChatGPT agent and Claude in Chrome fill web forms, Codex fills a config or PR description from the
// repo, and browser autofill greys a suggested value in the field:
//   · each value Atlas puts in is its suggestion: greyed, marked, with its source on hover or focus;
//   · accept all, accept or edit field by field, or clear a suggestion;
//   · a field Atlas isn't sure of stays empty, with a short question and the likely answers;
//   · payment details and signatures are never filled, and say so;
//   · a field the person typed is never overwritten;
//   · nothing is saved until the person presses Save.

export type Acts = {
  onSend: () => void;
  onEmail: (v: boolean) => void;
  onType: (id: FieldId, v: string) => void;
  onAccept: (id: FieldId) => void;
  onClear: (id: FieldId) => void;
  onAcceptAll: () => void;
  onClearAll: () => void;
  onAnswer: (v: string) => void;
  onUseCall: (id: FieldId) => void;
  onSave: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";

/** One field of the form: the value, who put it there, and what can be done with it. */
function FormField({ f, w, a }: { f: Field; w: World; a: Acts }) {
  const uid = useId();
  const c = w.cells[f.id];
  const suggested = c.status === "suggested";
  const locked = w.saved;
  const always = w.settings.showSource === "always";
  // the line under the field: its source on hover or focus (or always, per Settings)
  const note: string | null =
    c.status === "suggested" ? `Atlas's suggestion · ${c.source}` :
    c.status === "accepted" ? `Accepted from Atlas · ${c.source}` :
    c.status === "edited" ? `Edited by you · Atlas suggested ${c.suggested}` :
    c.status === "cleared" ? "You cleared Atlas's suggestion." : null;
  // a field typed before Atlas filled: kept, with what the source says beside it
  const typedFirst = f.kind === "suggest" && c.status === "typed" && !!w.reply?.kept.includes(f.id) && c.value !== f.suggest;
  const asking = f.kind === "ask" && w.sent && !c.value && c.status !== "cleared" && w.reply?.asked;
  const placeholder = f.kind === "sensitive" ? f.placeholder : c.status === "cleared" ? "Cleared" : asking && !w.settings.ask ? "Atlas left this empty" : "";
  return (
    <div data-field={f.id} className={cn("group relative flex flex-col gap-1", f.wide && "sm:col-span-2")}>
      <label htmlFor={`${uid}-i`} className="flex items-center gap-1.5 text-sm font-medium leading-5">
        {f.label}{f.kind === "ask" && <span aria-hidden className="text-destructive">*</span>}
        {f.kind === "sensitive" && <Lock aria-hidden className="size-3.5 text-muted-foreground" />}
      </label>
      <div className="relative">
        {suggested && <Sparkle aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />}
        <Input id={`${uid}-i`} value={c.value} readOnly={locked} required={f.kind === "ask"}
          onChange={(e) => a.onType(f.id, e.target.value)} placeholder={placeholder}
          aria-describedby={[note || f.kind === "sensitive" ? `${uid}-n` : "", asking && w.settings.ask ? `${uid}-q` : "", typedFirst ? `${uid}-t` : ""].filter(Boolean).join(" ") || undefined}
          data-status={c.status}
          className={cn(suggested && "!bg-muted/60 pl-8 pr-16 italic text-muted-foreground", locked && "bg-muted/30")} />
        {suggested && !locked && (
          <span className="absolute right-1 top-1/2 flex -translate-y-1/2 gap-0.5">
            <Button type="button" size="icon-xs" variant="ghost" data-action="accept" aria-label={`Accept ${f.label}: ${c.value}`} onClick={() => a.onAccept(f.id)}><Check aria-hidden /></Button>
            <Button type="button" size="icon-xs" variant="ghost" data-action="clear" aria-label={`Clear Atlas's suggestion for ${f.label}`} onClick={() => a.onClear(f.id)}><X aria-hidden /></Button>
          </span>
        )}
      </div>
      {f.kind === "sensitive" && <p id={`${uid}-n`} className={cn(quiet, "flex items-center gap-1")}>{f.never}</p>}
      {note && (
        <p id={`${uid}-n`} data-source
          className={cn(quiet, "flex items-center gap-1", !always && "pointer-events-none invisible absolute left-0 top-full z-10 mt-1 max-w-full rounded-md border bg-popover px-2 py-1 text-popover-foreground shadow-sm group-hover:visible group-focus-within:visible")}>
          {c.status !== "cleared" && <Sparkle aria-hidden className="size-3 shrink-0" />}{note}
        </p>
      )}
      {asking && w.settings.ask && !locked && (
        <div id={`${uid}-q`} data-question className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-dashed px-2.5 py-2">
          <span className="flex items-center gap-1.5 text-sm leading-5"><CircleHelp aria-hidden className="size-4 shrink-0 text-muted-foreground" /><span><span className="font-medium">{f.kind === "ask" ? f.question : ""}</span> <span className="text-muted-foreground">{f.kind === "ask" ? f.why : ""}</span></span></span>
          <span className="flex gap-1.5">
            {f.kind === "ask" && f.options.map((o) => <Button key={o} type="button" size="xs" variant="outline" data-option={o} onClick={() => a.onAnswer(o)}>{o}</Button>)}
          </span>
        </div>
      )}
      {typedFirst && !locked && (
        <div id={`${uid}-t`} data-kept className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-muted-foreground">
          <span>You typed this, so Atlas left it. The 3 Dec call says {f.kind === "suggest" ? f.suggest : ""}.</span>
          <Button type="button" size="xs" variant="ghost" data-action="use-call" onClick={() => a.onUseCall(f.id)}>Use {f.kind === "suggest" ? f.suggest : ""}</Button>
        </div>
      )}
    </div>
  );
}

/** The page in Maya's tab: Salesforce's form, with Atlas's suggestions in it and Save hers to press. */
function RenewalForm({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const left = pending(w).length;
  const needsClose = !w.cells.close.value.trim();
  const help = w.saved ? null
    : left && needsClose ? `Accept or clear ${left} suggestion${left === 1 ? "" : "s"} and pick a close date to save.`
    : left ? `Accept or clear ${left} suggestion${left === 1 ? "" : "s"} to save.`
    : needsClose ? "Pick a close date to save."
    : "Nothing is saved until you press Save.";
  return (
    <section aria-label="Salesforce: New renewal opportunity" className="flex flex-col overflow-hidden rounded-xl border">
      <div className="flex items-center gap-1.5 border-b bg-muted/40 px-3 py-1.5">
        <AppWindow aria-hidden className="size-3.5 text-muted-foreground" />
        <span className={quiet}>acme.my.salesforce.com</span>
        <Badge variant="secondary" className="ml-auto">Atlas can see this tab</Badge>
      </div>
      <form className="flex flex-col gap-3 px-3 py-3" onSubmit={(e) => { e.preventDefault(); if (ready(w) && !w.saved) a.onSave(); }}>
        <div className="flex flex-col gap-0.5">
          <h3 className="text-base font-medium leading-6">New opportunity: Renewal</h3>
          <p className={quiet}>Account: Northwind Traders · Owner: Maya Chen</p>
        </div>
        {w.sent && !w.saved && (
          <div data-fill-bar tabIndex={-1} role="group" aria-label="Atlas's suggestions" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-muted/60 px-3 py-2 outline-offset-2">
            <span className="flex items-center gap-1.5 text-sm leading-5">
              <Sparkle aria-hidden className="size-4 shrink-0" />
              {left ? <span>Atlas suggested {left} value{left === 1 ? "" : "s"}. They stay greyed until you accept.</span> : <span>All of Atlas&apos;s suggestions are reviewed.</span>}
            </span>
            {left > 0 && (
              <span className="ml-auto flex gap-1.5">
                <Button type="button" size="xs" data-action="accept-all" onClick={a.onAcceptAll}><Check aria-hidden />Accept all</Button>
                <Button type="button" size="xs" variant="ghost" data-action="clear-all" onClick={a.onClearAll}>Clear all</Button>
              </span>
            )}
          </div>
        )}
        <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2">
          {FIELDS.map((f) => <FormField key={f.id} f={f} w={w} a={a} />)}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          {w.saved
            ? <p data-saved tabIndex={-1} className="flex items-center gap-1.5 text-sm leading-5 outline-offset-2"><CircleCheck aria-hidden className="size-4 shrink-0" />Saved by you at {SAVED_AT}. Payment details and signature are still empty.</p>
            : <p id={`${uid}-help`} className={quiet}>{help}</p>}
          {!w.saved && <Button type="submit" size="sm" className="ml-auto" data-action="save" disabled={!ready(w)} aria-describedby={`${uid}-help`}>Save</Button>}
        </div>
      </form>
    </section>
  );
}

/** The prompt box's sources menu: what Atlas may read to fill the form. */
function SourcesMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Fill from"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="sources" className={toolClass}>Fill from: {w.sources.email ? "call and emails" : "call"}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Fill from</DropdownMenuLabel>
      <DropdownMenuSwitchItem checked disabled className="items-start py-1.5">
        <span className="flex flex-col gap-0.5"><span>3 Dec call with Dana</span><span data-menu-note className={quiet}>Gong · the call you asked about</span></span>
      </DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked={w.sources.email} data-source-item="email" onCheckedChange={(v) => a.onEmail(!!v)} onSelect={(e) => e.preventDefault()} className="items-start py-1.5">
        <span className="flex flex-col gap-0.5"><span className="flex items-center gap-1.5"><Mail aria-hidden className="size-3.5" />Emails with Dana</span><span data-menu-note className={quiet}>Gmail · 4 emails since 1 Dec</span></span>
      </DropdownMenuSwitchItem>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;
const Step = ({ label, detail }: { label: string; detail: string }) => (
  <li className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><CircleCheck aria-hidden className="size-3.5" /><span>{label}</span><span>· {detail}</span></li>
);

function Reply({ w }: { w: World }) {
  const r = w.reply!;
  const kept = r.kept.map((id) => field(id).label);
  return (
    <section data-answer tabIndex={-1} aria-label="Atlas's reply" className="flex flex-col gap-2 outline-offset-2">
      <ul aria-label="What Atlas read" className="flex flex-col gap-1">
        <Step {...STEPS.call} /><Step {...STEPS.crm} />{w.sources.email && <Step {...STEPS.email} />}
      </ul>
      <p className="text-sm leading-6">
        I filled {r.filled} fields on the form. They&apos;re greyed until you accept them; hover or focus one to see where it came from.
        {kept.length > 0 && <> I left {kept.join(" and ")} as you typed {kept.length === 1 ? "it" : "them"}.</>}
        {w.cells.close.source === CLOSE_EMAIL.source && <> Close date comes from Dana&apos;s email of 5 Dec.</>}
        {r.asked && w.cells.close.source !== CLOSE_EMAIL.source && (w.settings.ask ? <> I left Close date for you: Dana said both 14 Feb and end of quarter.</> : <> I left Close date empty: the call wasn&apos;t clear on it.</>)}
        {" "}I don&apos;t fill payment details or signatures. Nothing is saved until you press Save.
      </p>
      {w.saved && <p className={cn(quiet, "flex items-center gap-1.5")}><Check aria-hidden className="size-3.5" />You saved Northwind 2027 renewal in Salesforce at {SAVED_AT}.</p>}
    </section>
  );
}

/** Chat: the form in Maya's open tab, then Atlas beside it, with the prompt box. */
export function AutoFillChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(w.sent ? "" : ASK);
  return (
    <div data-pattern="auto-fill" className="flex flex-col gap-4">
      <RenewalForm w={w} a={a} />
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <span className={cn(quiet, "ml-auto")}>In this tab</span>
      </div>
      <ChatShell minHeight={w.sent ? 160 : 40}
        composer={
          <Composer box={box} value={text} onChange={setText}
            onSend={() => { if (!w.sent) a.onSend(); setText(""); }}
            placeholder={w.sent ? "Reply to Atlas" : "Ask Atlas to fill this form"}
            tools={<SourcesMenu w={w} a={a} box={box} />} />
        }>
        {w.sent && <><User>{ASK}</User><Reply w={w} /></>}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the saved record as Jordan Lee sees it in Salesforce, with where each value came from. */
export function AutoFillShared({ w, onHistory }: { w: World; onHistory: (v: boolean) => void }) {
  const uid = useId();
  const by = (id: FieldId) => {
    const c = w.cells[id];
    if (!c.value) return field(id).kind === "sensitive" ? "Atlas never fills this" : null;
    if (c.status === "accepted") return `Maya Chen · suggested by Atlas (${c.source?.startsWith("From Dana's email") ? "Dana's email" : c.source?.includes("Salesforce") ? "Salesforce" : "3 Dec call"})`;
    if (c.status === "edited") return "Maya Chen · edited Atlas's suggestion";
    return "Maya Chen";
  };
  return (
    <Card size="sm" data-pattern="auto-fill" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Salesforce · Northwind Traders · Opportunities</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Sales team · you&apos;re Jordan Lee</p>
      </div>
      {!w.saved ? (
        <p data-shared-empty className="rounded-lg border border-dashed px-3 py-3 text-sm leading-5 text-muted-foreground">No renewal opportunity yet. Maya&apos;s form isn&apos;t saved, so nothing Atlas suggested shows here.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium leading-5">{w.cells.name.value || "Untitled opportunity"}</p>
            <Badge variant="secondary">{w.cells.stage.value || "No stage"}</Badge>
            <span className={cn(quiet, "w-full")}>Saved by Maya Chen at {SAVED_AT}</span>
          </div>
          <dl className="flex flex-col gap-1.5 border-t pt-3 text-xs leading-4">
            {FIELDS.filter((f) => f.id !== "name").map((f) => (
              <div key={f.id} className="flex flex-wrap gap-x-2">
                <dt className="w-32 shrink-0 text-muted-foreground">{f.label}</dt>
                <dd className="flex min-w-0 flex-1 flex-wrap gap-x-2">
                  <span className={w.cells[f.id].value ? "" : "text-muted-foreground"}>{w.cells[f.id].value || "Empty"}</span>
                  {w.shared.history && by(f.id) && <span data-history className="text-muted-foreground">· {by(f.id)}</span>}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <span className={quiet}>Atlas only suggested. Maya accepted or typed every value.</span>
            <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-history" aria-pressed={w.shared.history} onClick={() => onHistory(!w.shared.history)}>
              {w.shared.history ? <><Check aria-hidden />Showing who entered what</> : "Show who entered what"}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: what Atlas does when unsure, how sources show, and what it never fills or saves. */
export function AutoFillSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const always = (label: string, text: string, tag: string) => (
    <div className="flex items-start justify-between gap-3 border-t pt-3">
      <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">{label}</span><span className={quiet}>{text}</span></div>
      <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />{tag}</span>
    </div>
  );
  return (
    <Card size="sm" data-pattern="auto-fill" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Filling in forms</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-a`} className="text-sm leading-5">When Atlas isn&apos;t sure of a value</p>
        <RadioGroup value={w.settings.ask ? "ask" : "empty"} onValueChange={(v) => onSet({ ask: v === "ask" })} aria-labelledby={`${uid}-a`} className="gap-2">
          <label htmlFor={`${uid}-aa`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-aa`} value="ask" data-setting="ask" /><span className="text-sm leading-5">Leave it empty and ask a short question</span></label>
          <label htmlFor={`${uid}-ae`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ae`} value="empty" data-setting="empty" /><span className="text-sm leading-5">Leave it empty</span></label>
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-s`} className="text-sm leading-5">Show where a value came from</p>
        <RadioGroup value={w.settings.showSource} onValueChange={(v) => onSet({ showSource: v as World["settings"]["showSource"] })} aria-labelledby={`${uid}-s`} className="gap-2">
          <label htmlFor={`${uid}-sh`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sh`} value="hover" data-setting="hover" /><span className="text-sm leading-5">On hover or focus</span></label>
          <label htmlFor={`${uid}-sa`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-sa`} value="always" data-setting="always" /><span className="text-sm leading-5">Always, under each field</span></label>
        </RadioGroup>
      </div>
      {always("Fields you've typed", "Atlas never changes them. It tells you if its source says something else.", "Never overwritten")}
      {always("Payment details, passwords and signatures", "Atlas leaves them empty and says so.", "Never filled")}
      {always("Saving or submitting a form", "Only you press Save or Submit.", "Always you")}
    </Card>
  );
}
