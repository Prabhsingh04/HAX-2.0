"use client";
import { useId, useRef, useState, type Ref } from "react";
import { Brain, PencilLine, Sparkle, TriangleAlert } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/hax/v7/vendor/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { KIND_LABEL, PROPOSALS, SCOPE_LABEL, SCOPE_WHO, type Kind, type Memory, type Proposal, type Scope } from "@/components/hax/v7/memory-commitment-review/model";

// Memory Commitment Review (shadcn/ui): before anything from a session becomes long-term memory, the
// agent lists what it would remember and the person decides. ChatGPT may save a memory without
// asking and says "Memory updated"; Claude Code writes auto-memory notes for itself; Codex summarises
// sessions into memories in the background; Claude lets you edit memory in Settings afterwards. Each
// saves first. Here each proposed memory shows where it was learned and when, who would see it (just
// you, the project or the team), and the memory it replaces or what the agent believed earlier in
// the session. The agent says when it would leave something out. The person keeps, edits, rescopes
// or drops each one, and nothing is kept until they save. Saved memories can be forgotten later.
// Research and spec on the HAX Components board (3 Dec).

export type Choice = { keep: boolean; scope: Scope; text: string };
export type Choices = Record<string, Choice>;
export const initialChoices = (): Choices => Object.fromEntries(PROPOSALS.map((p) => [p.id, { keep: p.keep, scope: p.scope, text: p.text }]));

const KIND_TONE: Record<Kind, "secondary" | "warning" | "outline"> = { new: "secondary", replaces: "warning", changed: "warning", "leave-out": "outline" };
const label = "text-xs font-medium leading-4 text-muted-foreground";

function ProposalRow({ p, c, onChange }: { p: Proposal; c: Choice; onChange: (c: Choice) => void }) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c.text);
  const editBtn = useRef<HTMLButtonElement>(null);
  // closing the editor puts focus back on its Edit button
  const close = () => { setEditing(false); window.setTimeout(() => editBtn.current?.focus(), 0); };
  const done = () => { if (draft.trim()) onChange({ ...c, text: draft.trim() }); close(); };
  return (
    <Card asChild size="sm" className={cn("gap-2.5 px-3", !c.keep && "bg-muted/40")}>
      <li data-proposal={p.id} aria-labelledby={`${id}-t`}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={KIND_TONE[p.kind]}>{p.kind === "leave-out" ? <TriangleAlert aria-hidden /> : p.kind === "new" ? <Sparkle aria-hidden /> : <PencilLine aria-hidden />}{KIND_LABEL[p.kind]}</Badge>
          <span className="text-xs leading-4 text-muted-foreground">{p.source} · {p.at}</span>
        </div>

        {editing ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-e`} className="sr-only">Memory</label>
            <Input id={`${id}-e`} autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); done(); } if (e.key === "Escape") { setDraft(c.text); close(); } }} className="h-8 text-sm" />
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={done}>Done</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => { setDraft(c.text); close(); }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <p id={`${id}-t`} className={cn("text-sm font-medium leading-5", !c.keep && "text-muted-foreground")}>{c.text}{c.text !== p.text && <span className="font-normal text-muted-foreground"> (edited)</span>}</p>
            <Button ref={editBtn} type="button" size="icon-sm" variant="ghost" aria-label={`Edit: ${c.text}`} data-edit={p.id} onClick={() => { setDraft(c.text); setEditing(true); }} className="-mr-1 -mt-0.5 shrink-0 text-muted-foreground"><PencilLine aria-hidden /></Button>
          </div>
        )}

        {p.kind === "replaces" && p.before && <p className="text-xs leading-4 text-muted-foreground">Replaces the memory: <del>{p.before}</del></p>}
        {p.kind === "changed" && p.before && <p className="text-xs leading-4 text-muted-foreground">Earlier today I assumed: <del>{p.before}</del> {p.because}.</p>}
        {p.why && <p className="text-xs leading-4 text-muted-foreground">{p.why}</p>}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-2.5">
          <label htmlFor={`${id}-k`} className="flex items-center gap-2 text-sm leading-5">
            <Switch id={`${id}-k`} checked={c.keep} data-keep={p.id} onCheckedChange={(keep) => onChange({ ...c, keep })} />Remember
          </label>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <Select value={c.scope} onValueChange={(v) => onChange({ ...c, scope: v as Scope })} disabled={!c.keep}>
              <SelectTrigger size="sm" aria-label={`Who sees it: ${c.text}`} className="w-[9rem]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(SCOPE_LABEL) as Scope[]).map((s) => <SelectItem key={s} value={s}>{SCOPE_LABEL[s]}</SelectItem>)}
              </SelectContent>
            </Select>
            <span className="text-xs leading-4 text-muted-foreground">{c.keep ? SCOPE_WHO[c.scope] : "Not kept after this session"}</span>
          </div>
        </div>
      </li>
    </Card>
  );
}

export type ReviewProps = {
  choices: Choices;
  onChange: (id: string, c: Choice) => void;
  onSave: () => void;
  onSkip: () => void;
  session: string;
  headingRef?: Ref<HTMLDivElement>;
};

// the review: every proposed memory, and nothing kept until Save
export function MemoryReview({ choices, onChange, onSave, onSkip, session, headingRef }: ReviewProps) {
  const id = useId();
  const n = PROPOSALS.filter((p) => choices[p.id].keep).length;
  return (
    <Card asChild><section data-pattern="memory-commitment-review" aria-labelledby={`${id}-t`}>
      <CardHeader>
        <CardTitle id={`${id}-t`} ref={headingRef} tabIndex={-1} className="flex items-center gap-2 outline-none"><Brain aria-hidden className="size-4 text-muted-foreground" />Remember from this session?</CardTitle>
        <CardDescription>{session} · nothing is kept until you save</CardDescription>
      </CardHeader>
      <CardContent>
        <ol aria-label="Proposed memories" className="flex flex-col gap-2">
          {PROPOSALS.map((p) => <ProposalRow key={p.id} p={p} c={choices[p.id]} onChange={(c) => onChange(p.id, c)} />)}
        </ol>
      </CardContent>
      <CardFooter className="flex-wrap justify-between">
        <p className="text-xs leading-4 text-muted-foreground">{n} of {PROPOSALS.length} to remember</p>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="ghost" data-action="skip" onClick={onSkip}>Save nothing</Button>
          <Button type="button" size="sm" data-action="save" disabled={n === 0} onClick={onSave}>Save {n} {n === 1 ? "memory" : "memories"}</Button>
        </div>
      </CardFooter>
    </section></Card>
  );
}

// the agent's memory, by who sees it, each with where it came from and Forget
export function MemoryList({ memories, fresh, onForget }: { memories: Memory[]; fresh: string[]; onForget: (id: string) => void }) {
  return (
    <div data-pattern="memory-commitment-review" className="flex flex-col gap-4">
      {(Object.keys(SCOPE_LABEL) as Scope[]).map((s) => {
        const rows = memories.filter((m) => m.scope === s);
        return (
          <section key={s} aria-label={SCOPE_LABEL[s]} className="flex flex-col gap-1.5">
            <h4 className={label}>{SCOPE_LABEL[s]} · {s === "you" ? "used only with you" : `${SCOPE_WHO[s]} can use these`}</h4>
            {rows.length ? (
              <ul className="flex flex-col gap-1.5">
                {rows.map((m) => (
                  <li key={m.id}>
                    <Item variant="outline" size="sm" className="flex-nowrap items-start px-3">
                      <ItemContent className="gap-0.5">
                        <ItemTitle className="w-auto">{m.text}{fresh.includes(m.id) && <Badge variant="success">Saved today</Badge>}</ItemTitle>
                        <ItemDescription className="text-xs leading-4">{m.source}{m.replaces ? ` · replaced “${m.replaces}”` : ""}</ItemDescription>
                      </ItemContent>
                      <ItemActions><Button type="button" size="sm" variant="ghost" data-forget={m.id} aria-label={`Forget: ${m.text}`} onClick={() => onForget(m.id)}>Forget</Button></ItemActions>
                    </Item>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm leading-5 text-muted-foreground">Nothing here.</p>}
          </section>
        );
      })}
    </div>
  );
}
