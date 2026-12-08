"use client";
import { useId } from "react";
import { Lock, SendHorizontal, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AGENTS, PERSON, SHAPES, STATUS_LABEL, type Agent, type AgentId, type Shape, type Status } from "./model";

// Avatar (shadcn/ui): a consistent mark tells people which agent is speaking or acting, and what
// it's doing. Claude and ChatGPT show their mark once, not beside each reply, and animate it while
// working; Codex comments on GitHub as a bot account. Here the mark shows working and "needs you",
// per-message avatars appear only once a second agent speaks, agents get shapes and people get
// initials, every mark opens a card (what it is, who runs it, what it can do), and the settings
// keep marks distinct at every size and rule out photos. Research and spec on the HAX Components board (8 Dec).

function ShapePath({ shape }: { shape: Shape }) {
  if (shape === "circle") return <circle cx="20" cy="20" r="15" />;
  if (shape === "squircle") return <rect x="5" y="5" width="30" height="30" rx="9" />;
  if (shape === "hexagon") return <polygon points="20,4 34,12 34,28 20,36 6,28 6,12" />;
  return <rect x="9" y="9" width="22" height="22" rx="4" transform="rotate(45 20 20)" />;
}

/** The agent's mark: a shape and a letter (no face, no photo); it shows working and "needs you". */
export function AgentMark({ agent, size = 24, status = "idle", shape, letter }: { agent: Agent; size?: 16 | 24 | 40; status?: Status; shape?: Shape; letter?: string }) {
  // the main agent is a filled mark; others are outlined, so marks differ in more than colour
  const solid = agent.tone === "primary";
  const fill = solid ? "var(--primary)" : "var(--muted)";
  const line = solid ? "var(--primary)" : "var(--foreground)";
  const ink = solid ? "var(--primary-foreground)" : "var(--foreground)";
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }} data-mark={agent.id} data-status={status}>
      <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className="overflow-visible">
        <g style={{ fill, stroke: solid ? "none" : line, strokeWidth: 2.5 }}><ShapePath shape={shape ?? agent.shape} /></g>
        {size > 16 && <text x="20" y="20" textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="600" style={{ fill: ink }}>{(letter || agent.letter).slice(0, 1).toUpperCase()}</text>}
        {status === "working" && (
          <g className="origin-center motion-safe:animate-spin" style={{ transformBox: "view-box", animationDuration: "1.6s" }}>
            <circle cx="20" cy="20" r="19" fill="none" stroke={line} strokeWidth="2" strokeDasharray="22 98" strokeLinecap="round" />
          </g>
        )}
      </svg>
      {status === "needs" && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-background bg-warning" />}
    </span>
  );
}

/** A person: initials in a circle, never a shape an agent uses. */
export function PersonMark({ size = 24 }: { size?: 24 | 40 }) {
  return <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground" style={{ width: size, height: size }}>{PERSON.initials}</span>;
}

/** Every mark opens the same card: what the agent is, who runs it, who it acts for, what it can do. */
export function AgentCard({ agent, status = "idle", size = 24, open, onOpenChange, shape, letter }: { agent: Agent; status?: Status; size?: 16 | 24 | 40; open: boolean; onOpenChange: (o: boolean) => void; shape?: Shape; letter?: string }) {
  const label = `${agent.name}, ${agent.role}${STATUS_LABEL[status] ? `, ${STATUS_LABEL[status]}` : ""}`;
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={label} data-card-trigger={agent.id} className="rounded-full outline-offset-2"><AgentMark agent={agent} size={size} status={status} shape={shape} letter={letter} /></button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="flex w-72 max-w-[calc(100vw-32px)] flex-col gap-2 p-3">
        <div className="flex items-center gap-2.5">
          <AgentMark agent={agent} size={40} status={status} shape={shape} letter={letter} />
          <div className="flex min-w-0 flex-col">
            <p className="flex items-center gap-1.5 text-sm font-medium leading-5">{agent.name}<Badge variant="secondary">AI</Badge></p>
            <p className="text-xs leading-4 text-muted-foreground">{agent.role}{STATUS_LABEL[status] ? ` · ${STATUS_LABEL[status]}` : ""}</p>
          </div>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs leading-4">
          <dt className="text-muted-foreground">Run by</dt><dd>{agent.runBy}</dd>
          <dt className="text-muted-foreground">Acts for</dt><dd>{agent.actsFor}</dd>
          <dt className="text-muted-foreground">Can</dt><dd>{agent.can}</dd>
        </dl>
      </PopoverContent>
    </Popover>
  );
}

/** A name line: the name, the AI label, and what the agent is doing in words (never colour alone). */
export function AgentName({ agent, status }: { agent: Agent; status: Status }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium leading-5">
      {agent.name}<Badge variant="secondary">AI</Badge>
      {status !== "idle" && <span className={cn("text-xs font-normal leading-4", status === "needs" ? "text-warning" : "text-muted-foreground")}>{status === "needs" ? "Needs you" : "Working…"}</span>}
    </span>
  );
}

export type Msg = { from: AgentId | "person"; text: string; actions?: boolean };

/** Chat: the header carries the marks; per-message avatars appear only when more than one agent speaks. */
export function AvatarChat({ msgs, statuses, many, card, onCard, onSend, onLater, shape, letter }: { msgs: Msg[]; statuses: Record<AgentId, Status>; many: boolean; card: string | null; onCard: (id: string | null) => void; onSend: () => void; onLater: () => void; shape: Shape; letter: string }) {
  const ids: AgentId[] = many ? ["atlas", "scout"] : ["atlas"];
  const look = (id: AgentId) => (id === "atlas" ? { shape, letter } : {});
  return (
    <div data-pattern="avatar" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b pb-3">
        {ids.map((id) => (
          <span key={id} className="flex items-center gap-2">
            <AgentCard agent={AGENTS[id]} status={statuses[id]} open={card === `h-${id}`} onOpenChange={(o) => onCard(o ? `h-${id}` : null)} {...look(id)} />
            <AgentName agent={AGENTS[id]} status={statuses[id]} />
          </span>
        ))}
      </div>
      {msgs.map((m, i) => m.from === "person" ? (
        <p key={i} className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{m.text}</p>
      ) : (
        <div key={i} className={cn("flex min-w-0 gap-2.5", !many && "pl-0")}>
          {many && <div className="pt-0.5"><AgentCard agent={AGENTS[m.from]} open={card === `m-${i}`} onOpenChange={(o) => onCard(o ? `m-${i}` : null)} {...look(m.from)} /></div>}
          <div className="flex min-w-0 flex-col gap-1">
            {many && <span className="text-xs font-medium leading-4 text-muted-foreground">{AGENTS[m.from].name}</span>}
            <p className="text-sm leading-5">{m.text}</p>
            {m.actions && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" size="sm" data-action="send" onClick={onSend}><SendHorizontal aria-hidden />Send to pricing</Button>
                <Button type="button" size="sm" variant="outline" data-action="later" onClick={onLater}>Keep as draft</Button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export type Comment = { from: AgentId | "person"; text: string; status?: Status };

/** Shared UI: comments in a document; agents and people side by side, each mark opening its card. */
export function DocComments({ comments, card, onCard, shape, letter }: { comments: Comment[]; card: string | null; onCard: (id: string | null) => void; shape: Shape; letter: string }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="avatar" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Pricing notes · Starter plan</p>
        <p className="text-xs leading-4 text-muted-foreground">Comments</p>
      </div>
      <ol className="flex flex-col gap-3">
        {comments.map((c, i) => (
          <li key={i} className="flex gap-2.5 border-t pt-3">
            {c.from === "person" ? <PersonMark /> : <AgentCard agent={AGENTS[c.from]} status={c.status} open={card === `c-${i}`} onOpenChange={(o) => onCard(o ? `c-${i}` : null)} {...(c.from === "atlas" ? { shape, letter } : {})} />}
            <div className="flex min-w-0 flex-col gap-0.5">
              {c.from === "person" ? <span className="text-sm font-medium leading-5">{PERSON.name}</span> : <AgentName agent={AGENTS[c.from]} status={c.status ?? "idle"} />}
              <p className="text-sm leading-5 text-muted-foreground">{c.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Settings panel: the agent's mark, chosen from shapes and a letter, previewed at every size. */
export function AppearanceSettings({ shape, letter, onShape, onLetter }: { shape: Shape; letter: string; onShape: (s: Shape) => void; onLetter: (l: string) => void }) {
  const uid = useId();
  const clash = shape === AGENTS.scout.shape;
  const atlas = AGENTS.atlas;
  return (
    <Card size="sm" data-pattern="avatar" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">How {atlas.name} looks</p>
        <p className="text-xs leading-4 text-muted-foreground">One mark, used everywhere {atlas.name} speaks or acts.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-s`} className="text-xs font-medium leading-4">Shape</p>
        <ToggleGroup type="single" value={shape} onValueChange={(v) => v && onShape(v as Shape)} aria-labelledby={`${uid}-s`} className="h-auto flex-wrap">
          {SHAPES.map((s) => <ToggleGroupItem key={s.id} value={s.id} data-shape={s.id} className="gap-1.5 px-2.5"><AgentMark agent={atlas} size={16} shape={s.id} />{s.label}</ToggleGroupItem>)}
        </ToggleGroup>
        {clash && <p data-clash className="flex items-center gap-1.5 text-xs leading-4 text-warning"><TriangleAlert aria-hidden className="size-3.5" />{AGENTS.scout.name} already uses this shape. Pick another so people can tell you apart at a glance.</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-l`} className="text-xs font-medium leading-4">Letter</label>
        <Input id={`${uid}-l`} data-setting="letter" value={letter} maxLength={1} onChange={(e) => onLetter(e.target.value.replace(/[^A-Za-z]/g, "").toUpperCase())} className="h-8 w-16" />
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-xs font-medium leading-4">At every size</p>
        <div className="flex flex-wrap items-end gap-5">
          {([40, 24, 16] as const).map((s) => (
            <span key={s} className="flex flex-col items-center gap-1"><AgentMark agent={atlas} size={s} shape={shape} letter={letter} /><span className="text-[11px] leading-4 text-muted-foreground">{s} px</span></span>
          ))}
          <span className="flex flex-col items-center gap-1"><AgentMark agent={atlas} size={24} shape={shape} letter={letter} status="working" /><span className="text-[11px] leading-4 text-muted-foreground">Working</span></span>
          <span className="flex flex-col items-center gap-1"><AgentMark agent={atlas} size={24} shape={shape} letter={letter} status="needs" /><span className="text-[11px] leading-4 text-muted-foreground">Needs you</span></span>
          <span className="flex flex-col items-center gap-1"><PersonMark /><span className="text-[11px] leading-4 text-muted-foreground">A person</span></span>
        </div>
        <p className="text-xs leading-4 text-muted-foreground">At 16 px the letter drops; the shape still tells agents apart.</p>
      </div>
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Photos, faces and well-known characters can&apos;t be used, so no one mistakes an agent for a person.</p>
    </Card>
  );
}
