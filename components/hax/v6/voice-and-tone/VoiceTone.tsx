"use client";
import { useId } from "react";
import { Check, ChevronDown, ChevronUp, Lock, SendHorizontal, Trash2, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, DRAFTS, NOTE_FOR_TEAM, NOTE_IN_MINE, TEAM_RULES, VOICES, voiceOf, type VoiceId, type World } from "./model";

// Voice & Tone (shadcn/ui): the voice of what the agent writes for you to send. ChatGPT has a Base style and
// tone menu and a “Reference my writing style” switch; Claude has styles, including custom ones made from
// writing samples; Codex follows the writing rules in AGENTS.md. Here: named voices, each with a sample
// sentence; a team voice with rules that says who set it; your own voice learned only from samples you
// picked; every draft says which voice and rules shaped it; switching voice changes this draft only; and
// in a team channel the team voice applies, and says so.

export type Acts = { onAsk: () => void; onVoice: (v: VoiceId) => void; onWhy: (v: boolean) => void; onSend: () => void };

/** The voices as a row of choices, for this draft only. */
function VoicePick({ value, onPick, label, mine }: { value: VoiceId; onPick: (v: VoiceId) => void; label: string; mine: boolean }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {VOICES.filter((v) => mine || v.id !== "mine").map((v) => (
        <Button key={v.id} type="button" size="sm" variant={value === v.id ? "secondary" : "ghost"} aria-pressed={value === v.id} data-voice={v.id} onClick={() => onPick(v.id)}>
          {value === v.id && <Check aria-hidden />}{v.name}
        </Button>
      ))}
    </div>
  );
}

/** The draft, with the voice that wrote it and what that voice changed. */
function Draft({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const v = voiceOf(w.voice);
  return (
    <section data-draft={w.voice} tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3 outline-offset-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={`${uid}-h`} className="text-sm font-medium leading-5">Email to 6 customers</h4>
        <span data-draft-voice className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">{v.name}</Badge>{v.note}</span>
      </div>
      <p className="whitespace-pre-line rounded-lg bg-muted/60 p-2.5 text-sm leading-6">{DRAFTS[w.voice]}</p>
      {w.voice === "team" && (
        <div className="flex flex-col gap-2">
          <Button type="button" size="sm" variant="ghost" className="self-start" aria-expanded={w.why} data-action="why" onClick={() => a.onWhy(!w.why)}>
            {w.why ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}What Team voice changed ({TEAM_RULES.length})
          </Button>
          {w.why && (
            <ul data-why className="flex flex-col gap-1.5 pl-2">
              {TEAM_RULES.map((r) => (
                <li key={r.id} className="flex flex-col gap-0.5"><span className="text-sm leading-5">{r.did}</span><span className="text-xs leading-4 text-muted-foreground">Rule: {r.rule}</span></li>
              ))}
            </ul>
          )}
        </div>
      )}
      {w.voice === "mine" && <p className="text-xs leading-4 text-muted-foreground">Written like the 3 emails you picked in Settings. Nothing else of yours was read.</p>}
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <span className="text-xs font-medium leading-4">Try another voice</span>
        <VoicePick value={w.voice} onPick={a.onVoice} label="Voice for this draft" mine={w.learn} />
        <p className="text-xs leading-4 text-muted-foreground">Changes this draft only. Things you send still start in {voiceOf(w.fallback).name}.</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="send" onClick={a.onSend}><SendHorizontal aria-hidden />Send to 6 customers</Button>
      </div>
    </section>
  );
}

/** Chat: the request, the draft in a named voice, and the switch. */
export function VoiceChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="voice-and-tone" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.asked ? (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
          {w.sent ? (
            <p data-sent tabIndex={-1} className="flex items-center gap-1.5 text-sm leading-5 outline-offset-2"><Check aria-hidden className="size-4" />Sent to 6 customers, in {voiceOf(w.voice).name}.</p>
          ) : (
            <Draft w={w} a={a} />
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-5 text-muted-foreground">What should I write?</p>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 pl-3">
            <span className="text-sm leading-5">{ASK}</span>
            <Button type="button" size="icon" aria-label="Send" data-action="ask" onClick={a.onAsk}><SendHorizontal aria-hidden /></Button>
          </div>
          <p className="text-xs leading-4 text-muted-foreground">Things Atlas writes for you to send start in {voiceOf(w.fallback).name}.</p>
        </div>
      )}
    </div>
  );
}

/** Shared UI: in #support, notes for the team use the team voice, and say who set it. */
export function VoiceShared({ w, onVoice, onPost }: { w: World; onVoice: (v: VoiceId) => void; onPost: () => void }) {
  const uid = useId();
  const text = w.sharedVoice === "mine" ? NOTE_IN_MINE : NOTE_FOR_TEAM;
  const label = w.sharedVoice === "mine" ? "Picked by Maya for this post" : "Set by Priya Shah for #support";
  return (
    <Card size="sm" data-pattern="voice-and-tone" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#support</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">Can someone post a note about the export fix for the team?</span></li>
        {w.shared === "posted" && (
          <li data-posted tabIndex={-1} className="flex flex-col gap-1 outline-offset-2">
            <span className="text-xs font-medium leading-4">Maya Chen, written with Atlas</span>
            <span className="text-sm leading-5">{text}</span>
            <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">{voiceOf(w.sharedVoice).name}</Badge>{label}</span>
          </li>
        )}
      </ul>
      {w.shared !== "posted" && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="text-xs leading-4 text-muted-foreground">Maya's draft, from Atlas</p>
          <p data-shared-draft className="rounded-md border px-3 py-2 text-sm leading-5">{text}</p>
          <p className="text-xs leading-4 text-muted-foreground">Posts in #support use Team voice, set by Priya Shah. Your own voice is for things you send yourself, unless you pick it here.</p>
          <div role="group" aria-label="Voice for this post" className="flex flex-wrap gap-1.5">
            {((w.learn ? ["team", "mine"] : ["team"]) as VoiceId[]).map((id) => (
              <Button key={id} type="button" size="sm" variant={w.sharedVoice === id ? "secondary" : "ghost"} aria-pressed={w.sharedVoice === id} data-shared-voice={id} onClick={() => onVoice(id)}>
                {w.sharedVoice === id && <Check aria-hidden />}{voiceOf(id).name}
              </Button>
            ))}
          </div>
          <div className="flex justify-end"><Button type="button" size="sm" data-action="post" onClick={onPost}>Post</Button></div>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: the voice things you send start in, each with a sample, the team's rules and your samples. */
export function VoiceSettings({ w, onFallback, onLearn, onRemove }: { w: World; onFallback: (v: VoiceId) => void; onLearn: (v: boolean) => void; onRemove: (s: string) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="voice-and-tone" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Voice for things Atlas writes for you to send</p>
      <RadioGroup value={w.fallback} onValueChange={(v) => onFallback(v as VoiceId)} aria-labelledby={`${uid}-h`} className="gap-2">
        {VOICES.filter((v) => w.learn || v.id !== "mine").map((v) => (
          <label key={v.id} htmlFor={`${uid}-${v.id}`} className="flex cursor-pointer items-start gap-2.5 rounded-lg p-2 hover:bg-muted/60">
            <RadioGroupItem id={`${uid}-${v.id}`} value={v.id} data-setting={`voice-${v.id}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm leading-5">{v.name}</span>
              <span className="text-xs leading-4 text-muted-foreground">{v.note}</span>
              <span className="text-xs italic leading-4">“{v.sample}”</span>
            </span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <span className="flex items-center justify-between gap-2 text-sm leading-5">Team voice rules<span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Set by Priya Shah, 2 Dec</span></span>
        <ul className="flex flex-col gap-1">{TEAM_RULES.map((r) => <li key={r.id} className="text-xs leading-4 text-muted-foreground">{r.rule}</li>)}</ul>
        <p className="text-xs leading-4 text-muted-foreground">Only Priya can change these. Atlas follows them for anything in Team voice.</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <div className="flex items-start justify-between gap-3">
          <label htmlFor={`${uid}-l`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Learn My voice from emails I pick</span><span className="text-xs leading-4 text-muted-foreground">{w.learn ? "Only these. Nothing else you've written is read." : "Off: My voice isn't offered."}</span></label>
          <Switch id={`${uid}-l`} data-setting="learn" checked={w.learn} onCheckedChange={onLearn} />
        </div>
        {w.learn && (
          <ul className="flex flex-col gap-1">
            {w.samples.map((s) => (
              <li key={s} className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-sm leading-5">
                {s}
                <Button type="button" size="icon" variant="ghost" className="size-7" aria-label={`Stop learning from ${s}`} data-sample={s} onClick={() => onRemove(s)}><Trash2 aria-hidden /></Button>
              </li>
            ))}
            {!w.samples.length && <li className="text-xs leading-4 text-muted-foreground">No emails picked. My voice has nothing to learn from.</li>}
          </ul>
        )}
      </div>
    </Card>
  );
}
