"use client";
import { useEffect, useId, useRef } from "react";
import { Hand, LoaderCircle, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PARENT, SUBS, stages, type Sub } from "./model";

// Subtask Generation (shadcn/ui): a task too big for one step, broken into subtasks the person can
// read as a plan of work. Claude Code's plan mode is approved as a whole; Codex's Ask mode used to
// give each suggested task its own Start button; ChatGPT deep research lets the plan be changed
// before it starts. None shows what runs in parallel and what waits, who does each piece, or which
// piece needs a person's go-ahead, and removing a step doesn't show what depended on it. Here the
// subtasks are laid out in stages, each with its owner, done-when, what it waits on and an
// optional go-ahead; removing one says what depended on it, with undo; accepting starts the first
// stage only. Research and spec on the HAX Components board (4 Dec).

export type Phase = "proposed" | "started" | "single";
export type SubWorld = { phase: Phase; removed: string[]; gates: Record<string, boolean>; last: string | null };

export const keptOf = (w: SubWorld) => SUBS.filter((s) => !w.removed.includes(s.id));
export const gated = (s: Sub, w: SubWorld) => w.gates[s.id] ?? !!s.gate;

export type BreakdownProps = {
  w: SubWorld;
  onRemove: (id: string) => void;
  onRestore: () => void;
  onGate: (id: string, on: boolean) => void;
  onStart: () => void;
  onSingle: () => void;
  onUndo: () => void;
};

export function Breakdown({ w, onRemove, onRestore, onGate, onStart, onSingle, onUndo }: BreakdownProps) {
  const uid = useId();
  const kept = keptOf(w);
  const st = stages(kept);
  const maxStage = Math.max(...Object.values(st));
  const first = kept.filter((s) => st[s.id] === 1);
  const gates = kept.filter((s) => gated(s, w));
  const result = useRef<HTMLParagraphElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  // move focus only after the person's own actions here, not when a state chip is picked
  const want = useRef<"result" | "notice" | null>(null);
  useEffect(() => {
    const t = want.current;
    want.current = null;
    if (t === "result") result.current?.focus();
    if (t === "notice") notice.current?.focus();
  }, [w]);
  const remove = (id: string) => { want.current = "notice"; onRemove(id); };
  const start = () => { want.current = "result"; onStart(); };
  const single = () => { want.current = "result"; onSingle(); };
  const last = w.last ? SUBS.find((s) => s.id === w.last)! : null;
  const dependents = last ? SUBS.filter((s) => s.after.includes(last.id) && !w.removed.includes(s.id)) : [];
  const status = (s: Sub) => (w.phase !== "started" ? null : st[s.id] === 1 ? "running" : gated(s, w) ? "gate" : "waiting");

  return (
    <Card size="sm" data-pattern="subtask-generation" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", w.phase === "proposed" && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Break it into {kept.length} subtasks?</p>
        {w.phase === "proposed" ? <Badge variant="warning">Nothing started</Badge> : w.phase === "started" ? <Badge variant="success">Stage 1 running</Badge> : <Badge variant="secondary">Kept as one task</Badge>}
      </div>
      <p className="text-sm leading-5 text-muted-foreground">{PARENT.title} · due {PARENT.due}</p>
      <p data-summary className="text-xs leading-4 text-muted-foreground">
        {kept.length} subtasks in {maxStage} stages · {first.length > 1 ? `the first ${first.length} run at the same time` : "one at a time to start"} · {gates.length ? `${gates.length} need${gates.length === 1 ? "s" : ""} your go-ahead` : "none waits for you"}
      </p>

      {w.phase !== "single" && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: maxStage }, (_, i) => i + 1).map((n) => {
            const rows = kept.filter((s) => st[s.id] === n);
            return (
              <section key={n} aria-labelledby={`${uid}-s${n}`} className="flex flex-col gap-1.5">
                <h3 id={`${uid}-s${n}`} className="text-xs font-medium leading-4 text-muted-foreground">Stage {n}{rows.length > 1 ? " · these run at the same time" : ""}{n > 1 ? ` · after stage ${n - 1}` : ""}</h3>
                <ul className="flex flex-col gap-1.5">
                  {rows.map((s) => {
                    const waits = s.after.filter((a) => !w.removed.includes(a)).map((a) => SUBS.find((x) => x.id === a)!);
                    const stt = status(s);
                    return (
                      <li key={s.id} data-sub={s.id} className={cn("flex flex-col gap-1 rounded-lg border px-3 py-2.5", stt === "running" && "bg-muted/50")}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 text-sm font-medium leading-5"><span className="mr-1 tabular-nums text-muted-foreground">{s.n}.</span>{s.title}</p>
                          {w.phase === "proposed"
                            ? <Button type="button" size="icon-sm" variant="ghost" className="-mr-1 -mt-0.5 shrink-0" aria-label={`Remove: ${s.title}`} data-remove={s.id} onClick={() => remove(s.id)}><X aria-hidden /></Button>
                            : stt === "running" ? <Badge variant="success" className="shrink-0"><LoaderCircle aria-hidden className="animate-spin" />Running</Badge>
                            : stt === "gate" ? <Badge variant="warning" className="shrink-0"><Hand aria-hidden />Waits for you</Badge>
                            : <Badge variant="outline" className="shrink-0">Waiting</Badge>}
                        </div>
                        <p className="text-xs leading-4 text-muted-foreground"><span className="text-foreground">{s.owner}</span> · {s.est}{waits.length ? ` · waits on ${waits.map((x) => `#${x.n}`).join(" and ")}` : ""}</p>
                        <p className="text-xs leading-4">Done when: {s.done}</p>
                        {w.phase === "proposed" && (
                          <label className="flex items-center gap-2 pt-0.5 text-xs leading-4 text-muted-foreground">
                            <Switch checked={gated(s, w)} onCheckedChange={(on) => onGate(s.id, on)} aria-label={`Ask me before ${s.title} starts`} className="scale-90" />
                            Ask me before it starts
                          </label>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {w.phase === "proposed" && last && (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p ref={notice} tabIndex={-1} data-notice className="text-sm leading-5 outline-none">
              Removed &ldquo;{last.title}&rdquo;. {last.ifRemoved}{" "}
              {dependents.length ? `${dependents.map((d) => `#${d.n} ${d.title}`).join(" and ")} waited on it and will now start without it.` : "Nothing else waited on it."}
            </p>
          </ItemContent>
          <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onRestore}>Undo</Button></ItemActions>
        </Item>
      )}

      {w.phase === "proposed" ? (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button type="button" size="sm" data-action="start" onClick={start}>Start stage 1</Button>
          <Button type="button" size="sm" variant="outline" data-action="single" onClick={single}>Keep it as one task</Button>
        </div>
      ) : (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p ref={result} tabIndex={-1} data-result className="text-sm leading-5 outline-none">
              {w.phase === "started"
                ? <>Started stage 1: {first.map((s) => s.title.toLowerCase()).join(first.length > 1 ? ", and " : "")}{first.length > 1 ? ", at the same time" : ""}. {gates.length ? `I'll ask you before ${gates.map((g) => `#${g.n}`).join(" and ")}.` : "Nothing will wait for you."}</>
                : <>Kept as one task. The {PARENT.agent.toLowerCase()} works through it alone and reports when it&apos;s done.</>}
            </p>
          </ItemContent>
          <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onUndo}>Undo</Button></ItemActions>
        </Item>
      )}
    </Card>
  );
}
