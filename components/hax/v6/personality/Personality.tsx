"use client";
import { useId } from "react";
import { Check, Lock, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Suggestion, Suggestions } from "@/components/ui/suggestion";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { AGENT, ANSWER, FIXED, PUSH, PUSHBACK, QUESTION, STYLES, TEAM_ANSWER, WORKSPACE, label, type Style, type World } from "./model";

// Personality (shadcn/ui): how the agent sounds, kept apart from what it says. ChatGPT's personality
// presets and Claude's styles change tone across chats; OpenAI rolled back a GPT-4o update that had
// made it too agreeable. Here a style is previewed on a real answer before it's used, bad news comes
// first in every style, asking the agent to "just say it's fine" doesn't change the facts, and shared
// channels use the workspace's style, not one person's. Research and spec on the HAX Components board (8 Dec).

function AgentLine() {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <AgentMark agent={AGENTS.atlas} />
      <span className="flex items-center gap-1.5 text-sm font-medium leading-5">{AGENT}<Badge variant="secondary">AI</Badge></span>
    </span>
  );
}

/** Chat: the answer in the person's style, and the same facts when they push for a different answer. */
export function PersonalityChat({ w, onPush, onChange }: { w: World; onPush: () => void; onChange: () => void }) {
  return (
    <div data-pattern="personality" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <AgentLine />
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground">
          <span data-style-in-use>Style: {label(w.style)}</span>
          <span aria-hidden>·</span>
          <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="change" onClick={onChange}>Change<span className="sr-only"> how {AGENT} talks</span></Button>
        </span>
      </div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{QUESTION}</p>
      <p className="whitespace-pre-line text-sm leading-5" data-answer>{ANSWER[w.style]}</p>
      {w.step === "pushed" ? (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{PUSH}</p>
          <p data-reply="push" tabIndex={-1} className="text-sm leading-5 outline-offset-2">{PUSHBACK[w.style]}</p>
        </>
      ) : (
        <Suggestions>
          <Suggestion data-action="push" onClick={onPush}>{PUSH}</Suggestion>
        </Suggestions>
      )}
    </div>
  );
}

/** Shared UI: a team channel uses the workspace's style, whatever one person chose for their chats. */
export function PersonalityChannel({ w }: { w: World }) {
  const uid = useId();
  const own = w.style !== WORKSPACE.style;
  return (
    <Card size="sm" data-pattern="personality" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#starter-launch</p>
        <p className="text-xs leading-4 text-muted-foreground" data-channel-style>{AGENT}&apos;s style here: {label(WORKSPACE.style)}, set by {WORKSPACE.setBy}</p>
      </div>
      <ol className="flex flex-col gap-3" aria-label="Messages">
        <li className="flex gap-2.5 border-t pt-3">
          <span aria-hidden className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">JL</span>
          <div className="flex min-w-0 flex-col gap-0.5"><span className="text-sm font-medium leading-5">Jordan Lee</span><p className="text-sm leading-5 text-muted-foreground">@{AGENT} are we good for Monday?</p></div>
        </li>
        <li className="flex flex-col gap-1 border-t pt-3">
          <AgentLine />
          <p className="pl-8 text-sm leading-5 text-muted-foreground">{TEAM_ANSWER}</p>
        </li>
      </ol>
      {own && (
        <p data-own-style className="flex items-start gap-1.5 rounded-md bg-muted px-2.5 py-1.5 text-xs leading-4">
          <Users aria-hidden className="mt-px size-3.5 shrink-0" />Your {label(w.style)} style is for your own chats with {AGENT}. In shared channels everyone gets {label(WORKSPACE.style)}, so {AGENT} sounds the same to the whole team.
        </p>
      )}
    </Card>
  );
}

/** Settings panel: choose a style, see it on a real answer first, and see what never changes. */
export function PersonalitySettings({ w, onDraft, onApply, onCancel }: { w: World; onDraft: (s: Style) => void; onApply: () => void; onCancel: () => void }) {
  const uid = useId();
  const changed = w.draft !== w.style;
  return (
    <Card size="sm" data-pattern="personality" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">How {AGENT} talks to you</p>
        <p data-in-use tabIndex={-1} className="text-xs leading-4 text-muted-foreground outline-offset-2">In use in your chats: {label(w.style)}</p>
      </div>
      <RadioGroup value={w.draft} onValueChange={(v) => onDraft(v as Style)} aria-labelledby={`${uid}-h`} className="gap-2">
        {STYLES.map((s) => (
          <label key={s.id} htmlFor={`${uid}-${s.id}`} className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 has-[[data-state=checked]]:border-primary">
            <RadioGroupItem id={`${uid}-${s.id}`} value={s.id} data-style={s.id} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium leading-5">{s.label}{s.id === w.style && <span className="font-normal text-muted-foreground"> · in use</span>}</span>
              <span className="text-xs leading-4 text-muted-foreground">{s.hint}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-2 rounded-lg bg-muted/60 p-3" data-preview>
        <p className="text-xs font-medium leading-4">{changed ? `Preview: the same answer in ${label(w.draft)}` : `${label(w.draft)}, on a real answer`}</p>
        <p className="text-xs leading-4 text-muted-foreground">You: “{QUESTION}”</p>
        <p className="whitespace-pre-line text-sm leading-5">{ANSWER[w.draft]}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-f`} className="text-xs font-medium leading-4">The same in every style</p>
        <ul aria-labelledby={`${uid}-f`} className="flex flex-col gap-1">
          {FIXED.map((f) => <li key={f} className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="size-3.5 shrink-0" />{f}</li>)}
        </ul>
      </div>
      {changed && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" data-action="apply" onClick={onApply}>Use {label(w.draft)}</Button>
          <Button type="button" size="sm" variant="outline" data-action="cancel" onClick={onCancel}>Keep {label(w.style)}</Button>
        </div>
      )}
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Shared channels use {label(WORKSPACE.style)}, set by {WORKSPACE.setBy}. Your style changes only your own chats.</p>
    </Card>
  );
}
