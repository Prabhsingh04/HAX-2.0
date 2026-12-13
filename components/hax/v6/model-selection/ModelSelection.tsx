"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, CircleAlert, Clock, Lock, Sparkle, Split, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ANSWERS, ASK, AUTO_WHY, MODELS, ORION_COST, modelOf, type ModelId, type World } from "./model";

// Model Selection (shadcn/ui): picking which model answers. Claude's model menu gives each model one line on
// what it's for and flags one as needing usage credits; ChatGPT's starts on Latest and marks one “Leaving on
// December 23”; the catalog asks for automatic by default, with speed, quality and cost in plain words.
// Here: Auto by default, saying what it picked and why; each model with what it's for, its speed, quality
// and cost; extra cost asked first, with an estimate; answers compared side by side, keeping one; a leaving
// model says when and what replaces it; and in a shared space the workspace's allowed models apply.
// As in Claude and ChatGPT, the model menu opens from a button beside Send, over the conversation, with
// More models in a submenu; Compare is a menu on the answer, like Claude's Retry.

export type Acts = {
  onOpen: (v: boolean) => void; onPick: (m: ModelId | "auto") => void; onSend: () => void;
  onConfirm: (yes: boolean) => void; onCompare: (m: ModelId) => void; onKeep: (m: ModelId) => void; onMove: () => void;
};

const Facts = ({ id }: { id: ModelId }) => {
  const m = modelOf(id);
  return <span className="text-xs leading-4 text-muted-foreground">Speed: {m.speed} · Quality: {m.quality} · Cost: {m.cost}</span>;
};

/** One model in the menu: name and badges, what it's for, and speed, quality and cost in words. */
function ModelItem({ id }: { id: ModelId }) {
  const m = modelOf(id);
  return (
    <DropdownMenuRadioItem value={m.id} data-model={m.id} className="items-start py-1.5">
      <span className="flex flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">{m.name}{m.recommended && <Badge variant="secondary">Recommended</Badge>}{m.extra && <Badge variant="outline">Extra credits</Badge>}{m.leaving && <Badge variant="outline">Leaving {m.leaving}</Badge>}</span>
        <span className="text-xs leading-4">{m.what}{m.leaving && ". Vega replaces it."}</span>
        <Facts id={m.id} />
      </span>
    </DropdownMenuRadioItem>
  );
}

/** The model menu, as in Claude and ChatGPT: from the model button beside Send, over the conversation.
 *  Each model says what it's for; Auto is first; one that's leaving sits under More models. */
function ModelMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const label = w.pick === "auto" ? "Auto" : modelOf(w.pick).name;
  const pick = (v: string) => a.onPick(v as ModelId | "auto");
  return (
    <FlyoutMenu open={w.open} onOpenChange={a.onOpen} box={box} width={340} label="Model"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="model" aria-label={`Model: ${label}. Change`} className={toolClass}>{w.pick === "auto" && <Sparkle aria-hidden />}{label}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
        <span className="text-xs font-medium leading-4 text-muted-foreground">Model</span>
        <span className="text-xs leading-4 text-muted-foreground">For your next message. Answers already given keep theirs.</span>
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.pick} onValueChange={pick}>
        <DropdownMenuRadioItem value="auto" data-model="auto" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-sm leading-5"><Sparkle aria-hidden className="size-3.5" />Auto<Badge variant="secondary">Default</Badge></span>
            <span className="text-xs leading-4 text-muted-foreground">Picks a model for each message, and says which and why. Never one that costs extra without asking.</span>
          </span>
        </DropdownMenuRadioItem>
        <DropdownMenuSeparator />
        {MODELS.filter((m) => !m.leaving).map((m) => <ModelItem key={m.id} id={m.id} />)}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger data-action="more-models">More models</DropdownMenuSubTrigger>
        <DropdownMenuSubContent sideOffset={6} className="w-72">
          <DropdownMenuRadioGroup value={w.pick} onValueChange={pick}>
            {MODELS.filter((m) => m.leaving).map((m) => <ModelItem key={m.id} id={m.id} />)}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </FlyoutMenu>
  );
}

/** Asking before a model that costs extra, docked above the box, with an estimate and a cheaper choice. */
function Confirm({ m, a }: { m: ModelId; a: Acts }) {
  return (
    <div data-confirm tabIndex={-1} className="flex flex-col gap-2 rounded-2xl border bg-background p-3 shadow-xs outline-offset-2">
      <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{modelOf(m).name} uses extra credits: {ORION_COST}.</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="confirm" onClick={() => a.onConfirm(true)}>Use {modelOf(m).name}</Button>
        <Button type="button" size="sm" variant="ghost" data-action="cheaper" onClick={() => a.onConfirm(false)}>Use Vega instead</Button>
      </div>
    </div>
  );
}

/** Compare, on the answer, as Claude's Retry menu lists models: another model's answer beside this one. */
function CompareMenu({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  const others = (["vega", "orion", "lyra"] as ModelId[]).filter((x) => x !== w.first);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={280} label="Compare with another model" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="compare" className={`self-start ${toolClass}`}><Split aria-hidden />Compare<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="text-xs font-normal leading-4 text-muted-foreground">Shows another model's answer beside this one. Keep the one you want.</DropdownMenuLabel>
      {others.map((m) => (
        <DropdownMenuItem key={m} data-compare-with={m} className="items-start py-1.5" onSelect={() => a.onCompare(m)}>
          <span className="flex flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">{modelOf(m).name}{modelOf(m).extra && <Badge variant="outline">Extra credits</Badge>}</span>
            <span className="text-xs leading-4 text-muted-foreground">{modelOf(m).what}</span>
          </span>
        </DropdownMenuItem>
      ))}
    </FlyoutMenu>
  );
}

/** One answer, labelled with the model that gave it. */
function Answer({ id, auto, w, a, side }: { id: ModelId; auto: boolean; w: World; a: Acts; side?: boolean }) {
  const kept = w.kept === id;
  const dropped = w.kept && !kept;
  return (
    <article data-answer={id} tabIndex={-1} aria-label={`${modelOf(id).name}'s answer`} className={`flex flex-col gap-2 outline-offset-2 ${side ? "rounded-xl border p-3" : ""} ${dropped ? "opacity-60" : ""}`}>
      <span data-answer-model className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
        <Badge variant="outline">{modelOf(id).name}</Badge>{auto && <span>Picked by Auto: {AUTO_WHY}</span>}<span className="flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{ANSWERS[id].took}</span>
      </span>
      <p className="text-sm leading-6">{ANSWERS[id].text}</p>
      {side && (kept ? <span className="flex items-center gap-1 text-xs leading-4"><Check aria-hidden className="size-3.5" />Kept in the conversation</span> : dropped ? <span className="text-xs leading-4 text-muted-foreground">Not kept</span> : (
        <Button type="button" size="sm" variant="outline" className="self-start" data-keep={id} onClick={() => a.onKeep(id)}>Keep this one</Button>
      ))}
    </article>
  );
}

/** Chat: the model button beside Send, the answer labelled with its model, Compare on the answer, and a
 *  leaving model said at the top. */
export function ModelChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  return (
    <div data-pattern="model-selection" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={460}
        composer={
          <div className="flex flex-col gap-2">
            {w.confirm && <Confirm m={w.confirm} a={a} />}
            {w.asked ? (
              <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" end={<ModelMenu w={w} a={a} box={box} />} />
            ) : (
              <Composer box={box} value={text} onChange={setText} onSend={a.onSend} end={<ModelMenu w={w} a={a} box={box} />} />
            )}
          </div>
        }>
        {w.convo === "vega1" && (
          <div data-leaving className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
            <p className="text-sm leading-5">This conversation uses Vega 1, which leaves on 23 Dec. After that it carries on with Vega.</p>
            <Button type="button" size="sm" variant="outline" className="self-start" data-action="move" onClick={a.onMove}>Switch to Vega now</Button>
          </div>
        )}
        {w.asked && w.first ? (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            {w.compare ? (
              <section data-compare tabIndex={-1} aria-label="Two answers, side by side" className="grid gap-2 outline-offset-2 sm:grid-cols-2">
                <Answer id={w.first} auto={w.firstAuto} w={w} a={a} side />
                <Answer id={w.compare} auto={false} w={w} a={a} side />
              </section>
            ) : (
              <>
                <Answer id={w.first} auto={w.firstAuto} w={w} a={a} />
                {!w.confirm && <CompareMenu w={w} a={a} />}
              </>
            )}
          </>
        ) : !w.convo && (
          <p className="text-sm leading-5 text-muted-foreground">What can I help with?</p>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #security uses the workspace's allowed models; asking for another says who decides. */
export function ModelShared({ w, onRequest }: { w: World; onRequest: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="model-selection" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-t`} className="text-sm font-medium leading-5">#security</p>
          <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />9 people</p>
        </div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Vega and Lyra allowed, set by IT</span>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">@Atlas use Orion and summarize the security review</span></li>
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Atlas</span>
          <span className="text-sm leading-5">Orion isn't turned on for this workspace, so I used Vega. {ANSWERS.vega.text}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Vega</Badge>Not Orion: not allowed here</span>
        </li>
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        {w.shared === "requested" ? (
          <p data-requested tabIndex={-1} className="flex items-center gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="size-3.5" />Asked IT to turn on Orion for #security. Until they do, Atlas uses Vega here.</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="request" onClick={onRequest}>Ask IT to allow Orion</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: the default model, and asking before extra cost. */
export function ModelSettings({ w, onFallback, onAskExtra }: { w: World; onFallback: (m: ModelId | "auto") => void; onAskExtra: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="model-selection" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Start new conversations with</p>
      <RadioGroup value={w.fallback} onValueChange={(v) => onFallback(v as ModelId | "auto")} aria-labelledby={`${uid}-h`} className="gap-2">
        <label htmlFor={`${uid}-auto`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-auto`} value="auto" data-setting="default-auto" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Auto</span><span className="text-xs leading-4 text-muted-foreground">Picks for each message, and says which.</span></span></label>
        {MODELS.filter((m) => !m.leaving).map((m) => (
          <label key={m.id} htmlFor={`${uid}-${m.id}`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-${m.id}`} value={m.id} data-setting={`default-${m.id}`} className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{m.name}</span><Facts id={m.id} /></span></label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-x`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Ask before a model that uses extra credits</span><span className="text-xs leading-4 text-muted-foreground">{w.askExtra ? "With an estimate for that message." : "Off: Orion runs without asking when you pick it."}</span></label>
        <Switch id={`${uid}-x`} data-setting="ask-extra" checked={w.askExtra} onCheckedChange={onAskExtra} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show which model gave each answer</span><span className="text-xs leading-4 text-muted-foreground">And why, when Auto picked it.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
