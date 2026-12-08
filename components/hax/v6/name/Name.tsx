"use client";
import { useId, useState } from "react";
import { CalendarDays, Check, CircleAlert, CircleCheck, CircleX, Lock, Pencil } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Suggestion, Suggestions } from "@/components/ui/suggestion";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { AGENT, ASK, MAX, OTHER_AGENTS, PERSON, REQUEST, TEAM, byLine, check, doing, intro, type World } from "./model";

// Name (shadcn/ui): one name for the agent, used wherever it speaks or acts. ChatGPT and Claude
// keep one product name in the header, in status lines and in "who are you?"; Claude and Codex
// comment on GitHub as named bot accounts. Here the name runs through the chat, status lines,
// comments, mentions and calendar invites; "Who am I talking to?" gets a plain answer (AI, who
// runs it, what it runs on); and a rename is checked against teammates, other agents and other
// companies' assistants, then reaches every place at once with a note. Research and spec on the HAX Components board (8 Dec).

/** The agent's mark from Avatar, lettered with the current name. */
export function NameMark({ name, size = 24 }: { name: string; size?: 16 | 24 | 40 }) {
  return <AgentMark agent={AGENTS.atlas} size={size} letter={name.slice(0, 1)} />;
}

function PersonInitials({ initials }: { initials: string }) {
  return <span aria-hidden className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">{initials}</span>;
}

function Mention({ name, ai }: { name: string; ai?: boolean }) {
  return <span className="rounded bg-muted px-1 font-medium text-foreground">@{name}{ai && <span className="sr-only"> (AI)</span>}</span>;
}

/** Chat: the name in the header and status lines, and a plain answer to "Who am I talking to?". */
export function NameChat({ w, onAsk, onRename }: { w: World; onAsk: () => void; onRename: () => void }) {
  const n = w.name;
  return (
    <div data-pattern="name" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <NameMark name={n} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5" data-name-slot="header">{n}<Badge variant="secondary">AI</Badge></span>
        <span className="text-xs leading-4 text-muted-foreground">{AGENT.company}&apos;s {AGENT.role}</span>
      </div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{REQUEST}</p>
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground" data-name-slot="status"><Check aria-hidden className="size-3.5" />{doing(n)}</p>
        <p className="text-sm leading-5">Tuesday 10:00 to 10:45 works for all three. I&apos;ve added a draft invite to your calendar; it goes out when you send it.</p>
      </div>
      {w.step === "asked" && (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
          <div className="flex flex-col items-start gap-2">
            <p data-reply="who" tabIndex={-1} className="text-sm leading-5 outline-offset-2">{intro(n)}</p>
            <Button type="button" size="sm" variant="outline" data-action="rename" onClick={onRename}><Pencil aria-hidden />Rename {n}</Button>
          </div>
        </>
      )}
      {w.step === "renamed" && w.was && <p data-name-note className="text-center text-xs leading-4 text-muted-foreground">You renamed {w.was} to {n}. Earlier messages show the new name.</p>}
      {w.step !== "asked" && (
        <Suggestions>
          <Suggestion data-action="ask" onClick={onAsk}>{ASK}</Suggestion>
        </Suggestions>
      )}
    </div>
  );
}

type Posted = { text: string };

/** Shared UI: a planning doc where the name appears on the invite, on comments and in mentions. */
export function NameDoc({ w }: { w: World }) {
  const uid = useId();
  const n = w.name;
  const [text, setText] = useState("");
  const [posted, setPosted] = useState<Posted[]>([]);
  const q = /@([A-Za-z]*)$/.exec(text)?.[1]?.toLowerCase();
  const people = q === undefined ? [] : TEAM.filter((p) => p.toLowerCase().startsWith(q) || p.split(" ")[1]?.toLowerCase().startsWith(q));
  const agents = q === undefined ? [] : [{ name: n, role: `${AGENT.role} for ${AGENT.actsFor}` }, { name: OTHER_AGENTS[0], role: "Research agent" }].filter((a) => a.name.toLowerCase().startsWith(q));
  const pick = (name: string) => {
    setText((t) => t.replace(/@[A-Za-z]*$/, `@${name} `));
    (document.getElementById(`${uid}-c`) as HTMLInputElement | null)?.focus();
  };
  const post = () => {
    if (!text.trim()) return;
    setPosted((p) => [...p, { text: text.trim() }]);
    setText("");
  };
  return (
    <Card size="sm" data-pattern="name" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Offsite planning</p>
        <p className="text-xs leading-4 text-muted-foreground">Shared with Ava Patel and Jordan Lee</p>
      </div>
      {w.step === "renamed" && w.was && <p data-name-note className="rounded-md bg-muted px-2.5 py-1.5 text-xs leading-4">{PERSON.name} renamed {w.was} to {n} today. Earlier comments and mentions show the new name.</p>}
      <div className="flex gap-2.5 rounded-lg border p-2.5">
        <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-medium leading-5">Offsite planning call</p>
          <p className="text-xs leading-4 text-muted-foreground">Tue 10:00 to 10:45 · Ava Patel, Jordan Lee, Maya Chen</p>
          <p className="flex items-center gap-1.5 text-xs leading-4" data-name-slot="invite"><NameMark name={n} size={16} />{byLine(n)}</p>
        </div>
      </div>
      <ol className="flex flex-col gap-3" aria-label="Comments">
        <li className="flex gap-2.5 border-t pt-3">
          <NameMark name={n} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium leading-5" data-name-slot="comment">{n}<Badge variant="secondary">AI</Badge><span className="text-xs font-normal leading-4 text-muted-foreground">for {AGENT.actsFor}</span></span>
            <p className="text-sm leading-5 text-muted-foreground">Held Tuesday 10:00 for all three. The invite goes out when Maya sends it.</p>
          </div>
        </li>
        <li className="flex gap-2.5 border-t pt-3">
          <PersonInitials initials="JL" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium leading-5">Jordan Lee</span>
            <p className="text-sm leading-5 text-muted-foreground" data-name-slot="mention"><Mention name={n} ai /> can you add the venue shortlist here?</p>
          </div>
        </li>
        {posted.map((p, i) => (
          <li key={i} className="flex gap-2.5 border-t pt-3">
            <PersonInitials initials={PERSON.initials} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium leading-5">{PERSON.name}</span>
              <p className="break-words text-sm leading-5 text-muted-foreground">{p.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-2 border-t pt-3">
        <div className="flex gap-2">
          <Input id={`${uid}-c`} data-setting="comment" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && post()} placeholder="Comment, or type @ to mention" aria-label="Add a comment" className="h-8 min-w-0 flex-1" />
          <Button type="button" size="sm" onClick={post} data-action="post">Comment</Button>
        </div>
        {q !== undefined && (people.length > 0 || agents.length > 0) && (
          <div data-mentions className="flex flex-col gap-2 rounded-lg border p-2">
            {people.length > 0 && (
              <div role="group" aria-labelledby={`${uid}-mp`} className="flex flex-col gap-0.5">
                <p id={`${uid}-mp`} className="px-1.5 text-[11px] font-medium leading-4 text-muted-foreground">People</p>
                {people.map((p) => <Button key={p} type="button" variant="ghost" size="sm" className="justify-start" onClick={() => pick(p)}>{p}</Button>)}
              </div>
            )}
            {agents.length > 0 && (
              <div role="group" aria-labelledby={`${uid}-ma`} className="flex flex-col gap-0.5">
                <p id={`${uid}-ma`} className="px-1.5 text-[11px] font-medium leading-4 text-muted-foreground">AI agents</p>
                {agents.map((a) => (
                  <Button key={a.name} type="button" variant="ghost" size="sm" className="h-auto justify-start py-1.5 whitespace-normal" data-mention-agent={a.name} onClick={() => pick(a.name)}>
                    <span className="flex flex-wrap items-center gap-1.5">{a.name}<Badge variant="secondary">AI</Badge><span className="text-xs font-normal text-muted-foreground">{a.role}</span></span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: choose the name, checked as you type, previewed in every place, renamed everywhere at once. */
export function NameSettings({ w, onDraft, onSave, onCancel, onUndo }: { w: World; onDraft: (v: string) => void; onSave: () => void; onCancel: () => void; onUndo: () => void }) {
  const uid = useId();
  const c = check(w.draft, w.name);
  const shown = c.ok ? c.value : w.name;
  return (
    <Card size="sm" data-pattern="name" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Your assistant&apos;s name</p>
        <p className="text-xs leading-4 text-muted-foreground">Used everywhere it speaks or acts: chat, status lines, comments, mentions and invites.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-n`} className="text-xs font-medium leading-4">Name</label>
        <Input id={`${uid}-n`} data-setting="name" value={w.draft} maxLength={MAX + 5} autoComplete="off" aria-invalid={!c.ok} aria-describedby={`${uid}-p ${uid}-r`} onChange={(e) => onDraft(e.target.value)} className="h-8 w-full max-w-64" />
        <p id={`${uid}-p`} data-problem={c.problem ? "" : undefined} className={cn("flex items-start gap-1.5 text-xs leading-4", c.problem ? "text-destructive" : "text-muted-foreground", !c.problem && !c.changed && "sr-only")}>
          {c.problem ? <><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{c.problem}</> : c.changed ? <><CircleCheck aria-hidden className="mt-px size-3.5 shrink-0" />“{c.value}” is free to use.</> : "This is the current name."}
        </p>
      </div>
      <ul id={`${uid}-r`} aria-label="Name rules" className="flex flex-col gap-1">
        {c.rules.map((r) => (
          <li key={r.id} data-rule={r.id} data-ok={r.ok} className={cn("flex items-center gap-1.5 text-xs leading-4", r.ok ? "text-muted-foreground" : "text-destructive")}>
            {r.ok ? <Check aria-hidden className="size-3.5" /> : <CircleX aria-hidden className="size-3.5" />}{r.label}<span className="sr-only">{r.ok ? ": met" : ": not met"}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-xs font-medium leading-4">{c.ok && c.changed ? "How it will appear" : "How it appears"}</p>
        <ul className="flex flex-col gap-1.5 text-xs leading-4" data-preview>
          <li className="flex items-center gap-2"><NameMark name={shown} size={16} /><span className="font-medium">{shown}</span><Badge variant="secondary">AI</Badge><span className="text-muted-foreground">in the chat header</span></li>
          <li className="flex items-center gap-2 text-muted-foreground"><Check aria-hidden className="size-3.5" />{doing(shown)}</li>
          <li className="text-muted-foreground">{byLine(shown)}</li>
          <li><Mention name={shown} /> <span className="text-muted-foreground">in comments</span></li>
          <li className="text-muted-foreground">“I&apos;m {shown}, {AGENT.company}&apos;s {AGENT.role}.”</li>
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" data-action="save" disabled={!c.ok || !c.changed} onClick={onSave}>Rename everywhere</Button>
        {c.changed && <Button type="button" size="sm" variant="outline" data-action="cancel" onClick={onCancel}>Cancel</Button>}
      </div>
      {w.step === "renamed" && w.was && (
        <div className="flex flex-col items-start gap-1 rounded-md bg-muted px-3 py-2">
          <p data-renamed tabIndex={-1} className="text-xs leading-4 outline-offset-2">Renamed to {w.name} in chat, comments, mentions and invites. Ava and Jordan see the new name with a note.</p>
          <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="undo" onClick={onUndo}>Change back to {w.was}</Button>
        </div>
      )}
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />The name changes what it&apos;s called, not what it is: it still says it&apos;s AI, and only {AGENT.runBy} can change who runs it or what it can do.</p>
    </Card>
  );
}
