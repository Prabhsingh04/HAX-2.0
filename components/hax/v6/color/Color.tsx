"use client";
import { useId, type ReactNode } from "react";
import { Check, CircleAlert, Sparkle, Square, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ACCENTS, CLASH, REQUEST, SECTIONS, WARNING, hexOf, written, type Accent, type World } from "./model";

// Color (shadcn/ui): one AI accent, used for two things only. Gemini, Copilot, Notion AI and Claude
// each have an AI color; Apple Intelligence glows the screen edge while Siri listens. Here the
// accent glows while the agent works (still, for people who ask for less motion) and marks text the
// agent wrote until someone reviews it, always with words; warnings keep their own color inside AI
// text; and accents too close to a status color can't be chosen. Research and spec on the HAX Components board (8 Dec).

/** The glow behind the agent's working line; a still ring when motion is off. */
function Glow({ hex, on, children }: { hex: string; on: boolean; children: ReactNode }) {
  return (
    <div data-glow={on} className="relative rounded-xl border p-3">
      {on && <span aria-hidden className="pointer-events-none absolute -inset-px rounded-xl border motion-safe:animate-pulse" style={{ borderColor: hex, boxShadow: `0 0 0 3px color-mix(in srgb, ${hex} 22%, transparent), 0 0 18px color-mix(in srgb, ${hex} 30%, transparent)` }} />}
      <div className="relative">{children}</div>
    </div>
  );
}

/** Chat: the accent glows only while the agent works; status keeps its own color. */
export function ColorChat({ w, onStop, onOpen }: { w: World; onStop: () => void; onOpen: () => void }) {
  const hex = hexOf(w.accent);
  const done = written(w);
  const left = done.length - w.reviewed.length;
  return (
    <div data-pattern="color" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} status={w.step === "working" ? "working" : "idle"} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{REQUEST}</p>
      {w.step === "working" ? (
        <Glow hex={hex} on={w.glow}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm leading-5" data-working><Sparkle aria-hidden className="size-4" style={{ color: hex }} />Atlas is writing “Q3 customer update”: section 3 of 3…</p>
            <Button type="button" size="sm" variant="outline" data-action="stop" onClick={onStop}><Square aria-hidden />Stop</Button>
          </div>
        </Glow>
      ) : (
        <div className="flex flex-col items-start gap-2">
          <p data-reply tabIndex={-1} className="text-sm leading-5 outline-offset-2">
            {w.step === "reviewed" ? `All ${done.length} sections are reviewed, so the highlights are gone.` : `${w.stopped ? `Stopped. I wrote ${done.length} of ${SECTIONS.length} sections` : `I wrote ${done.length} sections`} in the doc. They stay highlighted until you review them (${left} left).`}
          </p>
          {w.step === "warning" && <p data-status-color className="flex items-start gap-1.5 text-sm leading-5 text-warning"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">Needs a check:</span> {WARNING}</span></p>}
          {w.step !== "reviewed" && <Button type="button" size="sm" variant="outline" data-action="open" onClick={onOpen}>Review in the doc</Button>}
        </div>
      )}
    </div>
  );
}

/** Shared UI: text the agent wrote carries the accent and a label until someone reviews it. */
export function ColorDoc({ w, onReview }: { w: World; onReview: (id: string) => void }) {
  const uid = useId();
  const hex = hexOf(w.accent);
  const done = written(w);
  return (
    <Card size="sm" data-pattern="color" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} tabIndex={-1} data-doc-title className="text-sm font-medium leading-5 outline-offset-2">Q3 customer update</p>
        <p className="text-xs leading-4 text-muted-foreground">Shared with the customer success team</p>
      </div>
      {SECTIONS.map((s) => {
        const isDone = done.includes(s.id);
        const reviewed = w.reviewed.includes(s.id);
        const lit = isDone && !reviewed && w.highlight;
        return (
          <section key={s.id} data-section={s.id} data-ai-highlight={lit} aria-labelledby={`${uid}-${s.id}`} className="flex flex-col gap-1.5 rounded-md border-l-4 py-1.5 pl-3 pr-1" style={{ borderLeftColor: lit ? hex : "transparent", backgroundColor: lit ? `color-mix(in srgb, ${hex} 7%, transparent)` : undefined }}>
            <p id={`${uid}-${s.id}`} className="text-sm font-medium leading-5">{s.title}</p>
            {isDone ? <p className="text-sm leading-5">{s.text}</p> : w.stopped ? <p className="text-xs leading-4 text-muted-foreground">Not written: you stopped Atlas.</p> : (
              <Glow hex={hex} on={w.glow}><p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Sparkle aria-hidden className="size-3.5" style={{ color: hex }} />Atlas is writing this section…</p></Glow>
            )}
            {s.id === "churn" && w.step === "warning" && (
              <p className="flex items-start gap-1.5 rounded-md border border-warning bg-background px-2.5 py-1.5 text-xs leading-4 text-warning"><TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" /><span><span className="font-medium">Needs a check:</span> {WARNING}</span></p>
            )}
            {isDone && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground" data-ai-label>
                  <Sparkle aria-hidden className="size-3.5" style={{ color: reviewed ? undefined : hex }} />
                  Written by Atlas · {reviewed ? "Reviewed by Maya Chen" : "Not reviewed"}
                </span>
                {!reviewed && <Button type="button" size="sm" variant="outline" data-review={s.id} onClick={() => onReview(s.id)}><Check aria-hidden />Mark reviewed<span className="sr-only">: {s.title}</span></Button>}
              </div>
            )}
          </section>
        );
      })}
    </Card>
  );
}

/** Settings panel: one accent, checked against status colors; highlight and glow can be turned off. */
export function ColorSettings({ w, onPick, onHighlight, onGlow }: { w: World; onPick: (a: Accent) => void; onHighlight: (on: boolean) => void; onGlow: (on: boolean) => void }) {
  const uid = useId();
  const pick = ACCENTS.find((a) => a.id === w.pick)!;
  const hex = hexOf(w.accent);
  return (
    <Card size="sm" data-pattern="color" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">How AI shows up</p>
        <p className="text-xs leading-4 text-muted-foreground">One color for Atlas, used only while it works and on text it wrote that no one has reviewed.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-a`} className="text-xs font-medium leading-4">AI color</p>
        <RadioGroup value={w.pick} onValueChange={(v) => onPick(v as Accent)} aria-labelledby={`${uid}-a`} aria-describedby={`${uid}-e`} className="flex flex-wrap gap-2">
          {ACCENTS.map((a) => (
            <label key={a.id} htmlFor={`${uid}-${a.id}`} className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 has-[[data-state=checked]]:border-foreground">
              <RadioGroupItem id={`${uid}-${a.id}`} value={a.id} data-accent={a.id} />
              <span aria-hidden className="size-3.5 rounded-full" style={{ backgroundColor: a.hex }} />
              <span className="text-sm leading-5">{a.label}{a.id === w.accent && <span className="text-muted-foreground"> · in use</span>}</span>
            </label>
          ))}
        </RadioGroup>
        <p id={`${uid}-e`} data-clash={!pick.ok || undefined} className={cn("flex items-start gap-1.5 text-xs leading-4", pick.ok ? "sr-only" : "text-destructive")}>
          {!pick.ok ? <><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{CLASH} Still using {ACCENTS.find((a) => a.id === w.accent)!.label}.</> : `${pick.label} is in use.`}
        </p>
      </div>
      <div className="flex flex-col gap-1.5 rounded-lg border p-3" data-preview>
        <p className="text-xs font-medium leading-4">Next to the status colors</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs leading-4">
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-4 w-1 rounded-full" style={{ backgroundColor: hex }} />Written by Atlas</span>
          <span className="flex items-center gap-1.5 text-warning"><TriangleAlert aria-hidden className="size-3.5" />Needs a check</span>
          <span className="flex items-center gap-1.5 text-destructive"><CircleAlert aria-hidden className="size-3.5" />Error</span>
          <span className="flex items-center gap-1.5 text-success"><Check aria-hidden className="size-3.5" />Done</span>
        </div>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-hl`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Highlight text Atlas wrote</span><span className="text-xs leading-4 text-muted-foreground">Until someone reviews it. The “Written by Atlas” label stays either way.</span></label>
        <Switch id={`${uid}-hl`} data-setting="highlight" checked={w.highlight} onCheckedChange={onHighlight} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-gl`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Glow while Atlas works</span><span className="text-xs leading-4 text-muted-foreground">Stays still if your device asks for less motion. “Atlas is writing…” is always shown.</span></label>
        <Switch id={`${uid}-gl`} data-setting="glow" checked={w.glow} onCheckedChange={onGlow} />
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">The AI color is never used for warnings, errors or success. Those keep their own colors, even inside text Atlas wrote.</p>
    </Card>
  );
}
