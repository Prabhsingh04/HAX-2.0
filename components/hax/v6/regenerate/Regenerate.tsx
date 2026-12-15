"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Bot, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Lock, PencilLine, RotateCcw, Shrink, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ASK, FOLLOW, HOWS, MODELS, PAIR, SHARED, followReply, howLabel, modelLabel, words, type Attempt, type Kind, type ModelId, type World } from "./model";

// Regenerate (shadcn/ui): one answer, asked for again from the same prompt, as Claude, ChatGPT and
// Codex do it. Under the answer, Retry is a split button: the main half tries again with no changes
// (always allowed), the chevron opens a menu of what to change (more concise, add details, another
// model). The new attempt is written live with Stop in the prompt box; it joins a "‹ 2 / 3 ›" pager,
// labelled with what changed, and none is lost, a stopped one included. The version on screen is the
// one the conversation continues from; a follow-up stays with the version it was sent from. Now and
// then two answers come side by side, "Which response do you prefer?", and both are kept.

export type Acts = {
  onRetry: (kind: Exclude<Kind, "first">, model?: ModelId) => void;
  onMenu: (open: boolean) => void;
  onStop: () => void;
  onView: (i: number, from: "prev" | "next" | "jump") => void;
  onPick: (i: 0 | 1 | null) => void;
  onDraft: (v: string) => void;
  onSend: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const act = "h-7 gap-1 px-2 font-normal text-muted-foreground hover:text-foreground";

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** The words written so far, with a caret while it's still writing. */
function Written({ text, shown, writing }: { text: string; shown: number; writing: boolean }) {
  return (
    <p className="text-sm leading-6">
      {words(text).slice(0, shown).join(" ")}
      {writing && <span aria-hidden className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-foreground/70" />}
    </p>
  );
}

/** "‹ 2 / 3 ›": every attempt, none lost. */
export function Pager({ i, n, onStep, name = "answer" }: { i: number; n: number; onStep: (dir: -1 | 1) => void; name?: string }) {
  return (
    <span role="group" aria-label="Versions" data-pager={name} className="flex items-center text-xs tabular-nums leading-4 text-muted-foreground">
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous version" data-dir="prev" disabled={i === 0} onClick={() => onStep(-1)}><ChevronLeft aria-hidden /></Button>
      <span aria-label={`Version ${i + 1} of ${n}`}>{i + 1} / {n}</span>
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Next version" data-dir="next" disabled={i === n - 1} onClick={() => onStep(1)}><ChevronRight aria-hidden /></Button>
    </span>
  );
}

const HOW_ICON = { again: RotateCcw, concise: Shrink, details: PencilLine } as const;

/** Retry: the main half tries again with no changes; the chevron opens what to change. */
function RetrySplit({ w, a, box, busy }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null>; busy: boolean }) {
  const cur = w.attempts[w.view];
  const split = w.settings.button === "again";
  const menu = (
    <FlyoutMenu open={w.menu} onOpenChange={a.onMenu} box={box} side="bottom" width={300} label="Retry options" returnFocus={false}
      trigger={split
        ? <Button type="button" size="icon-sm" variant="ghost" aria-label="More ways to retry" data-action="retry-menu" disabled={busy} className={cn(toolClass, "rounded-l-none px-0")}><ChevronDown aria-hidden /></Button>
        : <Button type="button" size="sm" variant="ghost" data-action="retry-menu" disabled={busy} className={cn(act, toolClass)}><RotateCcw aria-hidden />Retry<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
        <span>Ask again</span>
        <span data-menu-note className="line-clamp-1 text-xs font-normal leading-4 text-muted-foreground">Same prompt: &ldquo;{ASK}&rdquo;</span>
      </DropdownMenuLabel>
      {HOWS.map((h) => {
        const Icon = HOW_ICON[h.id];
        return (
          <DropdownMenuItem key={h.id} data-retry={h.id} className="items-start py-1.5" onSelect={() => a.onRetry(h.id)}>
            <Icon aria-hidden className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span>{h.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{h.id === "again" && w.settings.compare && !w.compared && w.attempts.length > 1 ? "Atlas may show two answers to pick from." : h.note}</span></span>
          </DropdownMenuItem>
        );
      })}
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger data-action="switch-model" className="py-1.5">
          <Bot aria-hidden />
          <span className="flex flex-1 flex-col gap-0.5"><span>Switch model</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">This version: {modelLabel(cur.model)}</span></span>
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent sideOffset={6} alignOffset={-96} className="w-60">
          {MODELS.map((m) => (
            <DropdownMenuItem key={m.id} data-retry-model={m.id} className="items-start py-1.5" onSelect={() => a.onRetry(m.id === cur.model ? "again" : "model", m.id)}>
              <span className="flex flex-1 flex-col gap-0.5"><span>{m.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{m.id === cur.model ? "This version's model." : m.note}</span></span>
              {m.id === cur.model && <Check aria-hidden className="mt-0.5" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </FlyoutMenu>
  );
  if (!split) return menu;
  return (
    <span className="flex items-center">
      <Button type="button" size="sm" variant="ghost" data-action="retry" disabled={busy} aria-label="Retry with no changes" className={cn(act, "rounded-r-none")} onClick={() => a.onRetry("again")}>
        <RotateCcw aria-hidden />Retry
      </Button>
      {menu}
    </span>
  );
}

function CopyButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button type="button" size="sm" variant="ghost" data-action="copy" className={act} onClick={() => setCopied(true)}>
      {copied ? <><Check aria-hidden />Copied</> : <><Copy aria-hidden />Copy</>}
    </Button>
  );
}

/** The answer on screen: which version and what changed, the words, then its action row. */
function Answer({ w, a, box, busy }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null>; busy: boolean }) {
  const cur: Attempt = w.attempts[w.view];
  const n = w.attempts.length;
  const writing = cur.status === "writing";
  return (
    <section data-answer tabIndex={-1} aria-label={`Atlas's answer, version ${w.view + 1} of ${n}`} aria-busy={writing} className="flex flex-col gap-1.5 outline-offset-2">
      <p data-version-label className={cn(quiet, "flex flex-wrap items-center gap-x-1.5 gap-y-1")}>
        {n > 1 && <span className="font-medium text-foreground">Version {w.view + 1}</span>}
        {n > 1 && <span aria-hidden>·</span>}
        <span>{howLabel(cur)}</span>
        <span aria-hidden>·</span>
        <span>{modelLabel(cur.model)}</span>
        {writing && <Badge variant="secondary" data-badge="writing">Writing</Badge>}
        {cur.status === "stopped" && <Badge variant="outline" data-badge="stopped">Stopped early · kept</Badge>}
        {cur.preferred && <Badge variant="secondary" data-badge="preferred"><Check aria-hidden />Preferred</Badge>}
      </p>
      <Written text={cur.text} shown={cur.shown} writing={writing} />
      <div className="-ml-2 flex flex-wrap items-center gap-0.5">
        {!writing && <CopyButton key={w.view} />}
        <RetrySplit w={w} a={a} box={box} busy={busy} />
        {n > 1 && <Pager i={w.view} n={n} onStep={(d) => a.onView(w.view + d, d < 0 ? "prev" : "next")} />}
      </div>
    </section>
  );
}

/** "Which response do you prefer?": two answers from the same prompt, side by side; both are kept. */
function Compare({ w, a }: { w: World; a: Acts }) {
  const c = w.compare!;
  const writing = c.status === "writing";
  return (
    <section data-compare tabIndex={-1} aria-label="Which response do you prefer?" aria-busy={writing} className="flex flex-col gap-2.5 outline-offset-2">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-medium leading-5">Which response do you prefer?</p>
        <p className={quiet}>Both come from the same prompt and are kept as versions. The one you pick is what the chat continues from.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {PAIR.map((t, i) => (
          <div key={i} data-response={i + 1} className="flex flex-col gap-2 rounded-xl border p-3">
            <p className={cn(quiet, "font-medium")}>Response {i + 1}</p>
            <Written text={t} shown={Math.min(c.shown, words(t).length)} writing={writing && c.shown < words(t).length} />
            <Button type="button" size="sm" variant="outline" data-pick={i + 1} disabled={writing} className="mt-auto w-fit" onClick={() => a.onPick(i as 0 | 1)}>I prefer this response</Button>
          </div>
        ))}
      </div>
      <Button type="button" size="sm" variant="ghost" data-action="skip" disabled={writing} className="w-fit text-muted-foreground" onClick={() => a.onPick(null)}>Skip</Button>
    </section>
  );
}

/** Chat: the prompt, the answer with its versions (or the comparison), the follow-up, and the prompt box. */
export function RegenerateChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const cur = w.attempts[w.view];
  const busy = cur.status === "writing" || w.attempts.some((x) => x.status === "writing") || w.compare?.status === "writing";
  const pending = !!w.compare && !busy;
  const f = w.followUp;
  const n = w.attempts.length;
  const note = pending ? "Pick a response, or Skip, to continue."
    : n > 1 && !f ? `Your next message continues from version ${w.view + 1}, the one on screen.`
    : undefined;
  return (
    <div ref={frame} data-pattern="regenerate" className="flex flex-col gap-4">
      <ChatShell minHeight={430}
        composer={
          <Composer box={box} value={w.draft} onChange={a.onDraft} onSend={a.onSend} busy={busy} onStop={a.onStop}
            canSend={pending ? false : undefined}
            placeholder={f ? "Reply to Atlas" : "Ask a follow-up"} note={note} />
        }>
        <User>{ASK}</User>
        {w.compare ? <Compare w={w} a={a} /> : <Answer w={w} a={a} box={frame} busy={busy} />}
        {f && !w.compare && (f.on === w.view ? (
          <>
            <User>{FOLLOW}</User>
            <p data-followup-reply tabIndex={-1} className="text-sm leading-6 outline-offset-2">{followReply(f.on + 1, howLabel(w.attempts[f.on]))}</p>
          </>
        ) : (
          <p data-branch-note className={cn(quiet, "flex flex-wrap items-center gap-2 border-t pt-3")}>
            Your follow-up and Atlas&apos;s reply are on version {f.on + 1}.
            <Button type="button" size="xs" variant="outline" data-action="go-version" onClick={() => a.onView(f.on, "jump")}>Show version {f.on + 1}</Button>
          </p>
        ))}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #deals, where Atlas posted Maya's summary and she regenerated it. Others can page, not retry. */
export function RegenerateShared({ w, onView, onAsk }: { w: World; onView: (i: number, from: "prev" | "next") => void; onAsk: () => void }) {
  const uid = useId();
  const v = SHARED.versions[w.shared.view];
  const n = SHARED.versions.length;
  return (
    <Card size="sm" data-pattern="regenerate" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <section data-shared-post aria-label={`Atlas's post, version ${w.shared.view + 1} of ${n}`} className="flex flex-col gap-1.5 rounded-xl border px-3 py-2.5">
        <p className={quiet}>Atlas · for Maya Chen · @Jordan Lee</p>
        <p data-version-label className={cn(quiet, "flex flex-wrap items-center gap-x-1.5")}>
          <span className="font-medium text-foreground">Version {w.shared.view + 1}</span><span aria-hidden>·</span><span>{v.how}</span><span aria-hidden>·</span><span>{v.model}</span><span aria-hidden>·</span><span>{v.when}</span>
          {w.shared.view === n - 1 && <Badge variant="secondary">Posted</Badge>}
        </p>
        <p className="text-sm leading-6">{v.text}</p>
        <div className="-ml-2 flex items-center">
          <Pager name="shared" i={w.shared.view} n={n} onStep={(d) => onView(w.shared.view + d, d < 0 ? "prev" : "next")} />
          <span className={cn(quiet, "ml-1")}>Maya regenerated it more concise at 14:20.</span>
        </div>
      </section>
      {w.shared.asked ? (
        <p data-shared-asked tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya in this thread for a version with the support team&apos;s numbers.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can regenerate her post. Everyone sees every version.</span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-ask" onClick={onAsk}>Ask Maya for another version</Button>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: what Retry does, whether Atlas may ask which answer is better, and that versions are kept. */
export function RegenerateSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="regenerate" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Retrying answers</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-b`} className="text-sm leading-5">The Retry button</p>
        <RadioGroup value={w.settings.button} onValueChange={(v) => onSet({ button: v as World["settings"]["button"] })} aria-labelledby={`${uid}-b`} className="gap-2">
          <label htmlFor={`${uid}-ba`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ba`} value="again" data-setting="button-again" /><span className="text-sm leading-5">Tries again with no changes; the arrow beside it has options</span></label>
          <label htmlFor={`${uid}-bm`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-bm`} value="menu" data-setting="button-menu" /><span className="text-sm leading-5">Always opens the options first</span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-c`} className="flex cursor-pointer items-start justify-between gap-3 border-t pt-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Sometimes ask which response I prefer</span><span className={quiet}>Now and then a retry shows two answers side by side. Both are kept.</span></span>
        <Switch id={`${uid}-c`} data-setting="compare" checked={w.settings.compare} onCheckedChange={(v) => onSet({ compare: v })} />
      </label>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep every version</span><span className={quiet}>A retry adds a version and never replaces one, a stopped one included.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
