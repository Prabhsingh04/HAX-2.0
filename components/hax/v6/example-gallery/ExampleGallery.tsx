"use client";
import { useId } from "react";
import { ArrowRight, Check, ChevronRight, Lock, Router, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { EXAMPLES, FILTERS, TEAM, byId, type Example, type Kind, type World } from "./model";

// Example Gallery (shadcn/ui): finished examples on an empty screen, as Claude's artifact gallery and
// Codex's starter tasks do, but for an agent: each example says what it will touch, whether it only
// reads or also changes or sends, how long it takes, and whether a connection is missing; it opens to
// show its ask, its steps and a result from sample data; and it starts as an editable ask on your own
// data. Teammates can share runs as examples, with names and amounts hidden. Research and spec on the HAX Components board (8 Dec).

/** A picture of the kind of result, so the result is easy to imagine. */
function Thumb({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 120 56" aria-hidden className="h-14 w-full rounded-md bg-muted">
      {kind === "data" && [14, 30, 22, 40, 34].map((h, i) => <rect key={i} x={14 + i * 20} y={48 - h} width="12" height={h} rx="2" style={{ fill: "var(--muted-foreground)", opacity: 0.35 + i * 0.1 }} />)}
      {kind === "docs" && [12, 20, 28, 36].map((y, i) => <rect key={i} x="14" y={y} width={i === 0 ? 60 : 92 - i * 10} height="4" rx="2" style={{ fill: "var(--muted-foreground)", opacity: i === 0 ? 0.7 : 0.35 }} />)}
      {kind === "email" && (
        <g style={{ fill: "none", stroke: "var(--muted-foreground)", strokeWidth: 2, opacity: 0.6 }}>
          <rect x="40" y="12" width="40" height="30" rx="3" /><path d="M40 14 L60 30 L80 14" />
        </g>
      )}
    </svg>
  );
}

const meta = (e: Example) => `Uses ${e.uses.join(", ")} · ${e.effect} · ${e.time}`;

/** The gallery: a filter, and cards that say what each example touches before it's opened. */
function Grid({ w, onFilter, onOpen }: { w: World; onFilter: (f: World["filter"]) => void; onOpen: (id: string) => void }) {
  const uid = useId();
  const shown = EXAMPLES.filter((e) => w.filter === "all" || e.kind === w.filter);
  return (
    <div className="flex flex-col gap-3" data-gallery>
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Start from an example</p>
        <p className="text-xs leading-4 text-muted-foreground">Each one ran on sample data. Yours will use your own.</p>
      </div>
      <ToggleGroup type="single" value={w.filter} onValueChange={(v) => v && onFilter(v as World["filter"])} aria-label="Kind of example" className="h-auto flex-wrap">
        {FILTERS.map((f) => <ToggleGroupItem key={f.id} value={f.id} className="px-3">{f.label}</ToggleGroupItem>)}
      </ToggleGroup>
      <ul aria-labelledby={`${uid}-h`} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {shown.map((e) => (
          <li key={e.id}>
            <button type="button" data-example={e.id} onClick={() => onOpen(e.id)} className="flex h-full w-full flex-col gap-2 rounded-lg border p-2.5 text-left outline-offset-2 hover:bg-muted/50">
              <Thumb kind={e.kind} />
              <span className="text-sm font-medium leading-5">{e.title}</span>
              <span className="text-xs leading-4 text-muted-foreground">{meta(e)}</span>
              {e.needs && <span className="flex items-center gap-1 text-xs leading-4 text-warning"><Router aria-hidden className="size-3.5" />Needs {e.needs}, not connected</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** An opened example: its ask, its steps, its result from sample data, and what yours will touch. */
function Detail({ e, connected, onBack, onConnect, onStart }: { e: Example; connected: boolean; onBack: () => void; onConnect: () => void; onStart: () => void }) {
  const blocked = !!e.needs && !connected;
  return (
    <div className="flex flex-col gap-3" data-detail={e.id}>
      <Button type="button" variant="ghost" size="sm" className="self-start" data-action="back" onClick={onBack}>All examples</Button>
      <p data-detail-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{e.title}</p>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-4 text-muted-foreground">The ask</p>
        <p className="rounded-lg bg-muted px-3 py-2 text-sm leading-5">{e.ask}</p>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-4 text-muted-foreground">What Atlas did</p>
        <ol className="flex flex-col gap-1">
          {e.steps.map((s) => <li key={s} className="flex items-start gap-1.5 text-sm leading-5"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{s}</li>)}
        </ol>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-4 text-muted-foreground">Result <span className="font-normal">(sample data)</span></p>
        <p className="text-sm leading-5">{e.result}</p>
      </div>
      <div className="flex flex-col gap-2 rounded-lg border p-3">
        <p className="text-xs leading-4">With your data, Atlas will use {e.uses.join(", ")}. {e.effect}. {e.time}.</p>
        {blocked ? (
          <>
            <p className="flex items-start gap-1.5 text-xs leading-4 text-warning"><Router aria-hidden className="mt-px size-3.5 shrink-0" />This example needs {e.needs}, which isn&apos;t connected.</p>
            <Button type="button" size="sm" variant="outline" className="self-start" data-action="connect" onClick={onConnect}>Connect {e.needs}</Button>
          </>
        ) : (
          <Button type="button" size="sm" className="self-start" data-action="start" onClick={onStart}>Start with my data<ArrowRight aria-hidden /></Button>
        )}
      </div>
    </div>
  );
}

/** Chat: the gallery on an empty screen, an opened example, and the composer it fills. */
export function GalleryChat({ w, show, onFilter, onOpen, onBack, onConnect, onStart, onDraft, onRun, onSettings }: {
  w: World; show: boolean; onFilter: (f: World["filter"]) => void; onOpen: (id: string) => void; onBack: () => void; onConnect: () => void; onStart: () => void; onDraft: (v: string) => void; onRun: () => void; onSettings: () => void;
}) {
  const uid = useId();
  const e = byId(w.open);
  return (
    <div data-pattern="example-gallery" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} status={w.ran ? "working" : "idle"} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.ran ? (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.draft}</p>
          <p data-run tabIndex={-1} className="text-sm leading-5 outline-offset-2">{e ? `On it, with your data this time. ${e.steps[0].replace(/^Read /, "Reading ")}…` : "On it."}</p>
        </>
      ) : w.step === "started" ? null : !show ? (
        <p className="flex flex-wrap items-center gap-1 text-xs leading-4 text-muted-foreground">Examples are off for new chats.<Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={onSettings}>Turn them on in Settings</Button></p>
      ) : e ? (
        <Detail e={e} connected={w.connected} onBack={onBack} onConnect={onConnect} onStart={onStart} />
      ) : (
        <Grid w={w} onFilter={onFilter} onOpen={onOpen} />
      )}
      {!w.ran && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <label htmlFor={`${uid}-c`} className="text-xs font-medium leading-4">{w.step === "started" ? "Your ask, from the example. Change anything." : "Or ask Atlas anything"}</label>
          <Textarea id={`${uid}-c`} data-composer value={w.draft} onChange={(ev) => onDraft(ev.target.value)} rows={w.step === "started" ? 3 : 2} className="min-h-0 resize-none" />
          {w.step === "started" && e && <p className="text-xs leading-4 text-muted-foreground">Runs on your data: {e.uses.join(", ")}. {e.effect}.</p>}
          <Button type="button" size="sm" className="self-end" data-action="run" disabled={!w.draft.trim()} onClick={onRun}><SendHorizontal aria-hidden />Send</Button>
        </div>
      )}
    </div>
  );
}

/** Shared UI: examples teammates shared from their own runs, with private details hidden. */
export function TeamGallery({ onUse }: { onUse: (ask: string) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="example-gallery" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Examples from your team</p>
        <p className="text-xs leading-4 text-muted-foreground">Shared from real runs. Only the ask, the steps and the shape of the result are shared.</p>
      </div>
      <ul className="flex flex-col gap-2">
        {TEAM.map((t) => (
          <li key={t.id} className="flex flex-col gap-1.5 rounded-lg border p-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-sm font-medium leading-5">{t.title}</p>
              <p className="text-xs leading-4 text-muted-foreground">Shared by {t.by} · ran {t.when}</p>
            </div>
            <p className="text-sm leading-5 text-muted-foreground">“{t.ask}”</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />{t.hidden}</span>
              <Button type="button" size="sm" variant="outline" data-use={t.id} onClick={() => onUse(t.ask)}>Use with my data<ChevronRight aria-hidden /></Button>
            </div>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="mt-px size-3.5 shrink-0" />Visible to Customer success. A run is shared only when its owner chooses to.</p>
    </Card>
  );
}

export type GallerySet = { show: boolean; share: boolean; hide: "private" | "all" };

/** Settings panel: whether examples show, and what's shared when you share a run. */
export function GallerySettings({ s, onChange }: { s: GallerySet; onChange: (p: Partial<GallerySet>) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="example-gallery" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Examples</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-s`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show examples in new chats</span><span className="text-xs leading-4 text-muted-foreground">They go away once you start.</span></label>
        <Switch id={`${uid}-s`} data-setting="show" checked={s.show} onCheckedChange={(v) => onChange({ show: v })} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-sh`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Let me share runs as team examples</span><span className="text-xs leading-4 text-muted-foreground">Off until you turn it on. You choose each run to share.</span></label>
        <Switch id={`${uid}-sh`} data-setting="share" checked={s.share} onCheckedChange={(v) => onChange({ share: v })} />
      </div>
      <div className={cn("flex flex-col gap-1.5 border-t pt-3", !s.share && "opacity-60")}>
        <p id={`${uid}-r`} className="text-xs font-medium leading-4">When I share a run</p>
        <RadioGroup value={s.hide} onValueChange={(v) => onChange({ hide: v as GallerySet["hide"] })} aria-labelledby={`${uid}-r`} disabled={!s.share} className="gap-1.5">
          <label htmlFor={`${uid}-p`} className="flex items-center gap-2 text-sm leading-5"><RadioGroupItem id={`${uid}-p`} value="private" />Hide names, amounts and email text</label>
          <label htmlFor={`${uid}-a`} className="flex items-center gap-2 text-sm leading-5"><RadioGroupItem id={`${uid}-a`} value="all" />Share the result as it is</label>
        </RadioGroup>
      </div>
    </Card>
  );
}
