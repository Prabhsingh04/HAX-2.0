"use client";
import { useId, type FormEvent } from "react";
import { EyeOff, Lock, RotateCcw, SendHorizontal, Sparkle, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ADDS, MINE, SHARED_IMPROVED, SHARED_MINE, improved, type AddId, type World } from "./model";

// Prompt Enhancer (shadcn/ui): offering a clearer version of a short request. Anthropic's Console rewrites
// a prompt in steps you can watch; DALL·E 3 rewrote every prompt silently, and people didn't know; people
// ask ChatGPT and Cursor for an Improve button beside Send that sends nothing on its own. Here: Atlas
// offers, never rewrites silently; yours and the improved one sit side by side; each addition says where
// it came from, guesses are marked, and each can be left out; Use this puts it in the box to edit; Undo
// brings yours back; and in a shared channel the preview is only for the person writing. Research and spec
// on the HAX Components board (8 Dec).

export type Acts = {
  onImprove: () => void; onToggle: (id: AddId, on: boolean) => void; onUse: () => void; onKeep: () => void;
  onUndo: () => void; onText: (t: string) => void; onSend: () => void;
};

const SHORT = 60;

/** Yours and the improved one, side by side, with what was added and where from. */
function Compare({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const adds = w.context ? ADDS : ADDS.filter((x) => x.guess);
  return (
    <section data-compare tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3 outline-offset-2">
      <h4 id={`${uid}-h`} className="text-sm font-medium leading-5">A clearer version of your request</h4>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-lg bg-muted/60 p-2.5">
          <span className="text-xs font-medium leading-4 text-muted-foreground">Yours</span>
          <p data-mine className="text-sm leading-5">{w.before || MINE}</p>
        </div>
        <div className="flex flex-col gap-1 rounded-lg border p-2.5">
          <span className="text-xs font-medium leading-4 text-muted-foreground">Improved</span>
          <p data-improved className="text-sm leading-5">{improved(w.on, w.context)}</p>
        </div>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-xs font-medium leading-4">What I added</legend>
        {adds.map((x) => (
          <label key={x.id} className="flex cursor-pointer items-start gap-2.5">
            <Checkbox data-add={x.id} checked={w.on.includes(x.id)} onCheckedChange={(v) => a.onToggle(x.id, v === true)} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">{x.label}{x.guess && <Badge variant="outline">Guess</Badge>}</span>
              <span className="text-xs leading-4 text-muted-foreground">{x.from}</span>
            </span>
          </label>
        ))}
        {!w.context && <p className="text-xs leading-4 text-muted-foreground">Workspace details are off in Settings, so only wording and style are added.</p>}
      </fieldset>
      <p className="text-xs leading-4 text-muted-foreground">Use this puts it in the box to edit. Nothing is sent until you press Send.</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="use" onClick={a.onUse}>Use this</Button>
        <Button type="button" size="sm" variant="ghost" data-action="keep" onClick={a.onKeep}>Keep mine</Button>
      </div>
    </section>
  );
}

/** The box, with Improve offered for a short request. */
function Composer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const offer = w.offer && w.step !== "compare" && w.step !== "used" && w.text.trim().length > 0 && w.text.trim().length < SHORT;
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim()) a.onSend(); }} className="flex flex-col gap-1.5">
      <div className="flex flex-col gap-2 rounded-xl border p-2">
        <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
        <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} placeholder="Message Atlas" className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          {offer ? (
            <span className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" data-action="improve" aria-describedby={`${uid}-o`} onClick={a.onImprove}><Sparkle aria-hidden />Improve</Button>
              <span id={`${uid}-o`} className="text-xs leading-4 text-muted-foreground">Short request. See a clearer version first?</span>
            </span>
          ) : <span />}
          <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
        </div>
      </div>
      {w.step === "used" && (
        <p data-used className="flex flex-wrap items-center gap-2 px-1 text-xs leading-4 text-muted-foreground">
          Improved version in the box. Edit it, or
          <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>
          to get yours back.
        </p>
      )}
      {w.step === "kept" && <p data-kept className="px-1 text-xs leading-4 text-muted-foreground">Kept yours, as you wrote it.</p>}
    </form>
  );
}

/** Chat: the request, the side-by-side, and the box. */
export function EnhanceChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="prompt-enhancer" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.sent ? (
        <>
          <p data-sent tabIndex={-1} className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.sent}</p>
          <p className="text-sm leading-5 text-muted-foreground">Atlas is drafting the email…</p>
        </>
      ) : (
        <p className="text-sm leading-5 text-muted-foreground">What should I work on?</p>
      )}
      {w.step === "compare" && !w.sent && <Compare w={w} a={a} />}
      {!w.sent && <Composer w={w} a={a} />}
    </div>
  );
}

/** Shared UI: in #launch, the improved version is shown only to the person writing, before it's posted. */
export function EnhanceShared({ w, onImprove, onPost }: { w: World; onImprove: () => void; onPost: (pick: "improved" | "mine") => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="prompt-enhancer" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">Export fix is merged, ships Thursday.</span></li>
        {w.shared === "posted" && (
          <li data-posted tabIndex={-1} className="flex flex-col gap-0.5 outline-offset-2"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">{w.sharedPick === "improved" ? SHARED_IMPROVED : SHARED_MINE}</span></li>
        )}
      </ul>
      {w.shared !== "posted" && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="text-xs leading-4 text-muted-foreground">Maya is writing</p>
          <p className="rounded-md border px-3 py-2 text-sm leading-5">{SHARED_MINE}</p>
          {w.shared === "draft" ? (
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="outline" data-action="improve-shared" onClick={onImprove}><Sparkle aria-hidden />Improve</Button>
              <Button type="button" size="sm" data-action="post-mine" onClick={() => onPost("mine")}>Post</Button>
            </div>
          ) : (
            <div data-shared-compare tabIndex={-1} className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5 outline-offset-2">
              <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />Only you see this, Maya</p>
              <p className="text-sm leading-5">{SHARED_IMPROVED}</p>
              <p className="text-xs leading-4 text-muted-foreground">Added from this thread: the Thursday fix. Everyone in #launch sees only what you post.</p>
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" size="sm" data-action="post-improved" onClick={() => onPost("improved")}>Post improved</Button>
                <Button type="button" size="sm" variant="ghost" data-action="post-mine" onClick={() => onPost("mine")}>Post mine</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/** Settings panel: when to offer, what it may use, and what never happens. */
export function EnhanceSettings({ w, onOffer, onContext }: { w: World; onOffer: (v: boolean) => void; onContext: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="prompt-enhancer" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Improving requests</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-o`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Offer to improve short requests</span><span className="text-xs leading-4 text-muted-foreground">{w.offer ? "An Improve button shows beside a short request." : "Off: no offers. Your requests go as you write them."}</span></label>
        <Switch id={`${uid}-o`} data-setting="offer" checked={w.offer} onCheckedChange={onOffer} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-x`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Use what Atlas knows from your workspace</span><span className="text-xs leading-4 text-muted-foreground">Like #support reports and the Launch board. Off: only wording and style.</span></label>
        <Switch id={`${uid}-x`} data-setting="context" checked={w.context} onCheckedChange={onContext} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Never change a request without showing you</span><span className="text-xs leading-4 text-muted-foreground">You see both versions, and choose.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
