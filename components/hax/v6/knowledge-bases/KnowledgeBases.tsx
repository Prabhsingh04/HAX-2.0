"use client";
import { useId } from "react";
import { Check, CircleAlert, Clock, EyeOff, Flag, ScrollText, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, CLAIMS, GAP, GAP_STOP, KBS, LEAD, kbOf, type Claim, type KbId, type World } from "./model";

// Knowledge Bases (shadcn/ui): a maintained set of documents the agent answers from. Claude Projects keep
// Instructions and Files beside the chat; ChatGPT offers Add from library and projects; the catalog asks
// for collections people can switch, answers linked to documents and sections, and limited evidence shown.
// Here: the collections an answer draws on are shown and can be switched; each claim cites its document,
// section and last update, older ones marked; a gap is said, not filled from general knowledge; a source
// can be flagged to its owner; and in a channel only collections everyone there can open are used.

export type Acts = { onToggle: (id: KbId, on: boolean) => void; onAsk: () => void; onGap: () => void };

/** One cited source: document, section, collection, and when it was last updated. */
function Cite({ c }: { c: Claim }) {
  const kb = kbOf(c.kb);
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Badge variant="outline" data-cite={c.kb}>{c.doc} {c.section} · {kb.name}</Badge>
      <span className={`flex items-center gap-1 text-xs leading-4 ${kb.stale ? "" : "text-muted-foreground"}`}>
        {kb.stale ? <CircleAlert aria-hidden className="size-3.5" /> : <Clock aria-hidden className="size-3.5" />}Updated {c.updated}{kb.stale && ", may be out of date"}
      </span>
    </span>
  );
}

/** Chat: which collections answer, the answer with each source, and the gap said out loud. */
export function KbChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const claims = CLAIMS.filter((c) => w.used.includes(c.kb));
  return (
    <div data-pattern="knowledge-bases" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.asked && (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
          <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-3 outline-offset-2">
            <p className="text-xs leading-4 text-muted-foreground">Answered from {w.used.map((x) => kbOf(x).name).join(", ") || "no collections"}.</p>
            {w.used.includes("policies") && w.used.includes("product") && <p data-lead className="text-sm font-medium leading-5">{LEAD}</p>}
            {claims.length ? (
              <ul className="flex flex-col gap-2.5">
                {claims.map((c, i) => (
                  <li key={i} data-claim={c.kb} className="flex flex-col gap-1"><span className="text-sm leading-5">{c.text}</span><Cite c={c} /></li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-5">None of the collections you picked cover refunds.</p>
            )}
            <div data-gap className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
              <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{GAP}{w.general === "stop" && ` ${GAP_STOP}`}</p>
              {w.general === "label" && <p className="text-xs leading-4 text-muted-foreground">From general knowledge, not your documents: many companies treat a new plan like the closest existing one. Check before relying on it.</p>}
              {w.gapSent ? (
                <p data-gap-sent tabIndex={-1} className="flex items-center gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="size-3.5" />Support Ops will see that Starter refunds aren't covered.</p>
              ) : (
                <Button type="button" size="sm" variant="outline" className="self-start" data-action="gap" onClick={a.onGap}><Flag aria-hidden />Tell Support Ops it's missing</Button>
              )}
            </div>
          </section>
        </>
      )}
      <div className="flex flex-col gap-2 rounded-xl border p-2">
        <div className="flex flex-col gap-1.5 px-1">
          <span id={`${uid}-k`} className="text-xs font-medium leading-4">Answer from</span>
          <div role="group" aria-labelledby={`${uid}-k`} className="flex flex-wrap gap-1.5">
            {KBS.map((k) => {
              const on = w.on.includes(k.id);
              return (
                <Button key={k.id} type="button" size="sm" variant={on ? "secondary" : "ghost"} aria-pressed={on} data-kb={k.id} onClick={() => a.onToggle(k.id, !on)}>
                  {on ? <Check aria-hidden /> : <ScrollText aria-hidden />}{k.name}{k.stale && <span className="text-muted-foreground">· old</span>}
                </Button>
              );
            })}
          </div>
        </div>
        {w.asked ? (
          <p className="px-1 text-xs leading-4 text-muted-foreground">Changes here apply to your next question. The answer above keeps its sources.</p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-1 pt-2">
            <span className="text-sm leading-5">{ASK}</span>
            <Button type="button" size="icon" aria-label="Send" data-action="ask" onClick={a.onAsk}><SendHorizontal aria-hidden /></Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Shared UI: in #support, Atlas uses only collections everyone there can open; anyone can flag a source. */
export function KbShared({ w, onFlag }: { w: World; onFlag: () => void }) {
  const uid = useId();
  const c = CLAIMS[1];
  return (
    <Card size="sm" data-pattern="knowledge-bases" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#support</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">@Atlas how long do monthly customers have to ask for a refund?</span></li>
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Atlas</span>
          <span className="text-sm leading-5">{c.text}</span>
          <Cite c={c} />
          <span className="text-xs leading-4 text-muted-foreground">Answers here use only Support policies and Product docs, which everyone in #support can open.</span>
        </li>
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">I think that changed to 14 days last week?</span></li>
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />Maya's own notes aren't used in this channel.</p>
        {w.flagged ? (
          <p data-flagged tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Flag aria-hidden className="mt-px size-3.5 shrink-0" />Flagged to Support Ops by Maya: Refund policy §2.2 may be out of date. Atlas marks it until they check it.</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="flag" onClick={onFlag}><Flag aria-hidden />Flag Refund policy §2.2 as out of date</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: the collections, who keeps each, and what happens when they don't cover a question. */
export function KbSettings({ w, onToggle, onGeneral }: { w: World; onToggle: (id: KbId, on: boolean) => void; onGeneral: (v: World["general"]) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="knowledge-bases" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Collections Atlas answers from</p>
      {KBS.map((k, i) => (
        <div key={k.id} className={`flex items-start justify-between gap-3 ${i ? "border-t pt-3" : ""}`}>
          <label htmlFor={`${uid}-${k.id}`} className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-sm leading-5">{k.name}{k.stale && <Badge variant="outline">Not updated since {k.updated}</Badge>}</span>
            <span className="text-xs leading-4 text-muted-foreground">{k.docs} documents · kept by {k.owner}{k.stale ? "" : ` · updated ${k.updated}`}{k.personal ? " · never used in shared channels" : ""}</span>
          </label>
          <Switch id={`${uid}-${k.id}`} data-setting={k.id} checked={w.on.includes(k.id)} onCheckedChange={(v) => onToggle(k.id, v)} />
        </div>
      ))}
      <div className="flex flex-col gap-2 border-t pt-3">
        <span id={`${uid}-g`} className="text-sm leading-5">When the collections don't cover a question</span>
        <RadioGroup value={w.general} onValueChange={(v) => onGeneral(v as World["general"])} aria-labelledby={`${uid}-g`} className="gap-2">
          <label htmlFor={`${uid}-s`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-s`} value="stop" data-setting="gap-stop" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say so, and stop</span><span className="text-xs leading-4 text-muted-foreground">Nothing is filled in.</span></span></label>
          <label htmlFor={`${uid}-l`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-l`} value="label" data-setting="gap-label" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say so, then add general knowledge, labelled</span><span className="text-xs leading-4 text-muted-foreground">Kept apart from what your documents say.</span></span></label>
        </RadioGroup>
      </div>
    </Card>
  );
}
