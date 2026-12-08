"use client";
import { useId, type FormEvent } from "react";
import { ChevronRight, Lock, RefreshCw, SendHorizontal, Sparkle, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { SLOTS, line, part, type World } from "./model";

// Randomize (shadcn/ui): a random starting point to explore from. DALL·E's "Surprise me" filled the
// prompt box rather than running it; music apps shuffle within what you chose; a random article is one
// click and Back returns to the last one. Here: a pick built from parts Maya can see, drawn from a stated
// scope; any part can be kept while the rest reroll; earlier picks are a step back; "Use this" only fills
// the box, and nothing runs until she presses Send; used picks don't come back; and in a shared channel
// everyone sees the same pick and who rolled it. Research and spec on the HAX Components board (8 Dec).

export type Acts = { onRoll: () => void; onKeep: (i: number) => void; onBack: () => void; onForward: () => void; onUse: () => void; onText: (t: string) => void; onSend: () => void };

/** The pick: each part with a Keep switch, the scope, history, and the actions. */
function PickCard({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const p = w.history[w.pos];
  return (
    <section aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={`${uid}-h`} data-pick tabIndex={-1} className="text-xs font-medium leading-4 text-muted-foreground outline-offset-2">Pick {w.pos + 1} of {w.history.length}</h4>
        <span className="flex items-center gap-1">
          <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Earlier pick" data-action="back" disabled={w.pos === 0} onClick={a.onBack}><ChevronRight aria-hidden className="rotate-180" /></Button>
          <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Later pick" data-action="forward" disabled={w.pos === w.history.length - 1} onClick={a.onForward}><ChevronRight aria-hidden /></Button>
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {SLOTS.map((s, i) => (
          <li key={s.key} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="flex min-w-0 flex-col">
              <span className="text-xs leading-4 text-muted-foreground">{s.label}</span>
              <span data-part={s.key} className="text-sm font-medium leading-5">{part(p, i)}</span>
            </span>
            <Button type="button" size="sm" variant={w.keep[i] ? "secondary" : "ghost"} className="h-7 px-2 text-xs" aria-pressed={w.keep[i]} aria-label={`Keep ${s.label.toLowerCase()}: ${part(p, i)}`} data-keep={s.key} onClick={() => a.onKeep(i)}>
              <Lock aria-hidden className={w.keep[i] ? "" : "opacity-40"} />{w.keep[i] ? "Kept" : "Keep"}
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-4 text-muted-foreground">Drawn from {w.wide ? "any topic" : "ideas for the Starter launch post"}.{w.noRepeat && w.used.length > 0 ? " Picks you've used won't come back." : ""}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" data-action="roll" disabled={w.keep.every(Boolean)} onClick={a.onRoll}><RefreshCw aria-hidden />{w.keep.some(Boolean) ? "Reroll the rest" : "Surprise me again"}</Button>
        <Button type="button" size="sm" data-action="use" onClick={a.onUse}>Use this</Button>
      </div>
    </section>
  );
}

function Composer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex items-center gap-2 rounded-xl border p-1.5 pl-3">
        <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
        <Input id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} placeholder="Message Atlas" className="h-9 border-0 px-0 shadow-none focus-visible:ring-0" />
        <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
      </form>
      <p className="text-xs leading-4 text-muted-foreground">A pick only fills the box. Nothing runs until you press Send.</p>
    </div>
  );
}

/** Chat: a random start Maya can steer, keep parts of, go back through, and use. */
export function RandomChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="randomize" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.sent ? (
        <>
          <p data-sent tabIndex={-1} className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.sent}</p>
          <p className="text-sm leading-5 text-muted-foreground">Drafting it now…</p>
        </>
      ) : (
        <p className="flex items-start gap-2 text-sm leading-5"><Sparkle aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />Not sure how to announce the Starter launch? Here&apos;s a random place to start. Keep what you like and reroll the rest.</p>
      )}
      {!w.sent && <PickCard w={w} a={a} />}
      <Composer w={w} a={a} />
    </div>
  );
}

/** Shared UI: the team sees the same pick, who rolled it, and the earlier ones. */
export function RandomShared({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const p = w.history[w.pos];
  const earlier = w.history.slice(0, w.pos).slice(-3).reverse();
  return (
    <Card size="sm" data-pattern="randomize" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#marketing · launch post ideas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 members</p>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p data-pick tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{line(p)}</p>
        <p className="text-xs leading-4 text-muted-foreground">Rolled by {w.rolledBy}, with Atlas · pick {w.pos + 1} of {w.history.length}{w.keep.some(Boolean) ? ` · kept: ${SLOTS.filter((_, i) => w.keep[i]).map((s) => s.label.toLowerCase()).join(", ")}` : ""}</p>
        <Button type="button" size="sm" variant="outline" className="self-start" data-action="roll" disabled={w.keep.every(Boolean)} onClick={a.onRoll}><RefreshCw aria-hidden />Roll again</Button>
      </div>
      {earlier.length > 0 && (
        <div className="flex flex-col gap-1 border-t pt-3">
          <p className="text-xs font-medium leading-4">Earlier picks</p>
          <ul className="flex flex-col gap-1">{earlier.map((e, i) => <li key={i} className="text-sm leading-5 text-muted-foreground">{line(e)}</li>)}</ul>
        </div>
      )}
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Everyone in #marketing sees the same pick. A roll only suggests: nothing is posted until someone writes it.</p>
    </Card>
  );
}

/** Settings panel: where picks come from, repeats, and what a pick can never do. */
export function RandomSettings({ w, onWide, onRepeat }: { w: World; onWide: (v: boolean) => void; onRepeat: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="randomize" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Surprise me</p>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-d`} className="text-xs font-medium leading-4">Draw from</p>
        <ToggleGroup type="single" data-field="scope" value={w.wide ? "any" : "launch"} onValueChange={(v) => v && onWide(v === "any")} aria-labelledby={`${uid}-d`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="launch" className="px-3">Starter launch ideas</ToggleGroupItem>
          <ToggleGroupItem value="any" className="px-3">Any topic</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Don&apos;t repeat picks I&apos;ve used</span><span className="text-xs leading-4 text-muted-foreground">Picks you&apos;ve rolled or used are skipped.</span></label>
        <Switch id={`${uid}-r`} data-setting="repeat" checked={w.noRepeat} onCheckedChange={onRepeat} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">A pick only fills the box</span><span className="text-xs leading-4 text-muted-foreground">Atlas never sends, posts or books anything at random.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
