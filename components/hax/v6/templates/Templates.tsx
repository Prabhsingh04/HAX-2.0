"use client";
import { useId } from "react";
import { ChevronRight, CircleAlert, Clock, Lock, Plus, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { OWN, TEMPLATES, byId, fieldsIn, fill, missing, type Template, type World } from "./model";

// Templates (shadcn/ui): saved tasks with fields to fill. Claude Code's custom slash commands fill
// $ARGUMENTS and can be shared through a project; ChatGPT's GPTs and Claude's Projects keep
// instructions to start from. For an agent a template also fixes what it may use and whether it can
// send, is run by people who didn't write it, and changes over time. Here each template shows its
// fields and what it can use, says which required field is missing before it runs, records the
// version that ran, and says who changed it and what changed. Research and spec on the HAX Components board (8 Dec).

const byline = (t: Template) => `${t.owner} · v${t.version}`;

/** The template's fields, as plain inputs and choices, with the missing ones named. */
function Fields({ t, w, onValue }: { t: Template; w: World; onValue: (id: string, v: string) => void }) {
  const uid = useId();
  const miss = w.tried ? missing(t, w.values).map((f) => f.id) : [];
  return (
    <div className="flex flex-col gap-3">
      {t.fields.map((f) => {
        const bad = miss.includes(f.id);
        return (
          <div key={f.id} className="flex flex-col gap-1.5">
            {f.kind === "text" ? (
              <>
                <label htmlFor={`${uid}-${f.id}`} className="text-xs font-medium leading-4">{f.label}{!f.required && <span className="font-normal text-muted-foreground"> (optional)</span>}</label>
                <Input id={`${uid}-${f.id}`} data-field={f.id} value={w.values[f.id] ?? ""} placeholder={f.placeholder} aria-invalid={bad || undefined} aria-describedby={bad ? `${uid}-${f.id}-e` : undefined} onChange={(e) => onValue(f.id, e.target.value)} className="h-8" />
              </>
            ) : (
              <>
                <p id={`${uid}-${f.id}`} className="text-xs font-medium leading-4">{f.label}</p>
                <ToggleGroup type="single" data-field={f.id} value={w.values[f.id] ?? ""} onValueChange={(v) => v && onValue(f.id, v)} aria-labelledby={`${uid}-${f.id}`} aria-describedby={bad ? `${uid}-${f.id}-e` : undefined} className="h-auto flex-wrap self-start">
                  {f.options!.map((o) => <ToggleGroupItem key={o} value={o} className="px-3 capitalize">{o}</ToggleGroupItem>)}
                </ToggleGroup>
              </>
            )}
            {bad && <p id={`${uid}-${f.id}-e`} className="flex items-center gap-1.5 text-xs leading-4 text-destructive"><CircleAlert aria-hidden className="size-3.5" />Add {f.label.toLowerCase()} to run this template.</p>}
          </div>
        );
      })}
    </div>
  );
}

/** Chat: pick a template, fill it in while the ask is shown, and run it; the run records its version. */
export function TemplateChat({ w, onPick, onValue, onRun, onBack }: { w: World; onPick: (id: string) => void; onValue: (id: string, v: string) => void; onRun: () => void; onBack: () => void }) {
  const uid = useId();
  const t = byId(w.tpl);
  const miss = t ? missing(t, w.values) : [];
  return (
    <div data-pattern="templates" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} status={w.step === "ran" ? "working" : "idle"} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.step === "pick" && (
        <div className="flex flex-col gap-2">
          <p id={`${uid}-h`} className="text-sm font-medium leading-5">Templates</p>
          <ul aria-labelledby={`${uid}-h`} className="flex flex-col gap-2">
            {TEMPLATES.map((x) => (
              <li key={x.id}>
                <button type="button" data-template={x.id} onClick={() => onPick(x.id)} className="flex w-full items-center gap-3 rounded-lg border p-2.5 text-left outline-offset-2 hover:bg-muted/50">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium leading-5">{x.name}</span>
                    <span className="text-xs leading-4 text-muted-foreground">{x.fields.filter((f) => f.required).length} to fill · {x.effect} · by {byline(x)}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {w.step === "fill" && t && (
        <div className="flex flex-col gap-3 rounded-lg border p-3" data-fill={t.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <p data-fill-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{t.name}</p>
              <p className="text-xs leading-4 text-muted-foreground">By {byline(t)} · updated {t.updated}</p>
            </div>
            <Button type="button" size="sm" variant="ghost" data-action="back" onClick={onBack}>All templates</Button>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium leading-4 text-muted-foreground">The ask</p>
            <p className="rounded-md bg-muted px-3 py-2 text-sm leading-5" data-preview>{fill(t, w.values)}</p>
          </div>
          <Fields t={t} w={w} onValue={onValue} />
          <p className="text-xs leading-4 text-muted-foreground">Set by the template: uses {t.uses}. {t.effect}.</p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {miss.length > 0 && <p className="text-xs leading-4 text-muted-foreground">{miss.length} still to fill</p>}
            <Button type="button" size="sm" data-action="run" onClick={onRun}><SendHorizontal aria-hidden />Run</Button>
          </div>
        </div>
      )}
      {w.step === "ran" && t && (
        <>
          <div className="flex max-w-[85%] flex-col items-end gap-1 self-end">
            <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{fill(t, w.values)}</p>
            <p className="text-xs leading-4 text-muted-foreground" data-ran-from>From “{t.name}”, v{t.version}</p>
          </div>
          <p data-ran tabIndex={-1} className="text-sm leading-5 outline-offset-2">
            {t.id === "followup" ? `Drafted the email to ${w.values.customer}. It's in your drafts; I haven't sent it.` : "On it. I'll post it here when it's ready."}
          </p>
        </>
      )}
    </div>
  );
}

/** Shared UI: the team's templates, who owns each, its version, and what changed since you last used it. */
export function TemplateLibrary({ onUse, ownVersion }: { onUse: (id: string) => void; ownVersion: number | null }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="templates" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Customer success templates</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Shared with 14 people</p>
      </div>
      <ul className="flex flex-col gap-2">
        {TEMPLATES.map((t) => (
          <li key={t.id} className="flex flex-col gap-1.5 rounded-lg border p-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-sm font-medium leading-5">{t.name}</p>
              <p className="text-xs leading-4 text-muted-foreground">By {t.id === OWN.id ? `you · v${ownVersion ?? t.version}` : byline(t)} · run {t.runs} times</p>
            </div>
            <p className="text-xs leading-4 text-muted-foreground">Uses {t.uses}. {t.effect}.</p>
            {t.id === "followup" && (
              <p data-changed className="flex items-start gap-1.5 rounded-md bg-muted px-2.5 py-1.5 text-xs leading-4"><Clock aria-hidden className="mt-px size-3.5 shrink-0" />Changed since you last used it (v2, 1 Dec). {t.owner}, {t.updated}: {t.change}</p>
            )}
            <Button type="button" size="sm" variant="outline" className="self-end" data-use={t.id} onClick={() => onUse(t.id)}>Use<span className="sr-only"> {t.name}</span><ChevronRight aria-hidden /></Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Settings panel: edit a template; fields come from the text, and what it can use is fixed for the team. */
export function TemplateEditor({ w, onText, onSave }: { w: World; onText: (v: string) => void; onSave: () => void }) {
  const uid = useId();
  const t = OWN;
  const named = fieldsIn(w.text);
  const known = new Map(t.fields.map((f) => [f.id, f]));
  const added = named.filter((n) => !known.has(n));
  const removed = t.fields.filter((f) => !named.includes(f.id));
  const changed = w.text !== w.base;
  const version = w.saved ?? t.version;
  return (
    <Card size="sm" data-pattern="templates" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Edit “{t.name}”</p>
        <p className="text-xs leading-4 text-muted-foreground">You own this template · v{version} · shared with Customer success (14 people)</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-x`} className="text-xs font-medium leading-4">The ask</label>
        <Textarea id={`${uid}-x`} data-setting="text" value={w.text} onChange={(e) => onText(e.target.value)} rows={3} aria-describedby={`${uid}-hint`} className="min-h-0 resize-none" />
        <p id={`${uid}-hint`} className="text-xs leading-4 text-muted-foreground">Put a field in braces, like {"{project}"}. People fill it in when they run the template.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-f`} className="text-xs font-medium leading-4">Fields</p>
        <ul aria-labelledby={`${uid}-f`} className="flex flex-wrap gap-1.5" data-fields>
          {named.map((n) => <li key={n}><Badge variant={known.has(n) ? "secondary" : "outline"}>{known.get(n)?.label ?? n}{known.get(n) && !known.get(n)!.required ? " (optional)" : ""}{!known.has(n) && <span className="flex items-center gap-0.5"><Plus aria-hidden className="size-3" />new</span>}</Badge></li>)}
        </ul>
        {removed.length > 0 && <p className="text-xs leading-4 text-muted-foreground" data-removed>Removed: {removed.map((f) => f.label).join(", ")}. People who use it won&apos;t be asked for it.</p>}
        {added.length > 0 && <p className="text-xs leading-4 text-muted-foreground" data-added>New: {added.join(", ")}. It&apos;ll be asked for as text.</p>}
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p className="text-xs font-medium leading-4">What it can use</p>
        <p className="text-sm leading-5">{t.uses}</p>
        <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />{t.effect}. A shared template can&apos;t send anything without asking the person who runs it.</p>
      </div>
      <div className={cn("flex flex-wrap items-center gap-2 border-t pt-3")}>
        <Button type="button" size="sm" data-action="save" disabled={!changed} onClick={onSave}>Save as v{version + 1}</Button>
        {w.saved !== null && !changed ? (
          <p data-saved tabIndex={-1} className="text-xs leading-4 outline-offset-2">Saved as v{w.saved}. People who use it will see what changed the next time they do.</p>
        ) : (
          <p className="text-xs leading-4 text-muted-foreground">{changed ? "Runs already done keep the version they used." : "No changes yet."}</p>
        )}
      </div>
    </Card>
  );
}
