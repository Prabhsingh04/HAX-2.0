"use client";
import { useEffect, useId, useRef } from "react";
import { Check, Lock, ShieldAlert, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ASK, DESK, LEVEL, LEVELS, RISK, RULE_CAPS, rank, ruleName, type Area, type Level, type Risk, type RuleCap } from "./model";

// Authority Gradient (shadcn/ui): how much an agent decides on its own, set per area of work and
// matched to its risk. Claude Code sets allow / ask / deny per tool and lets an admin's settings
// override; Claude's connectors set Always allow / Needs approval / Blocked per tool under an
// organisation role; Codex separates what's possible from when to ask, and at an approval offers a
// narrow "don't ask again" rule; ChatGPT agent's confirmations are fixed. None sets levels in the
// terms of the work or says who set each. Here every area of work, grouped by risk, has one of four
// levels and who set it; an organisation's limit shows where it applies and the looser levels can't
// be chosen; and when the agent reaches an Ask first area it asks, and can offer a narrower rule the
// person scopes before it's added. Research and spec on the HAX Components board (4 Dec).

const RISK_TONE: Record<Risk, "secondary" | "warning" | "destructive"> = { low: "secondary", medium: "warning", high: "destructive" };

function setByText(a: Area) {
  if (a.setBy === "policy") return `${a.cap?.by ?? DESK.policy} · ${a.when}`;
  if (a.setBy === "rule") return `Added by you from the ${ASK.agent.toLowerCase()}'s suggestion · ${a.when}`;
  if (a.setBy === "default") return `Default, set ${a.when}`;
  return `Set by you · ${a.when}`;
}

export type AreaRowProps = {
  a: Area;
  onLevel: (level: Level) => void;
  /** Just changed or just added: marked New until the next change. */
  fresh?: boolean;
  /** A rule added from an approval can be removed. */
  onRemove?: () => void;
};

export function AreaRow({ a, onLevel, fresh, onRemove }: AreaRowProps) {
  const id = useId();
  const locked = !!a.cap && a.cap.level === "never";
  const capped = (l: Level) => !!a.cap && rank(l) < rank(a.cap.level);
  return (
    <li data-area={a.id} aria-labelledby={`${id}-n`} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium leading-5">
          <span id={`${id}-n`}>{a.name}</span>
          {fresh && <Badge variant="success">{a.when === "just now" ? "Changed" : "New"}</Badge>}
        </p>
        <p className="text-xs leading-4 text-muted-foreground">{a.agents}</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground">
          {a.cap && <Lock aria-hidden className="size-3" />}
          <span>{setByText(a)}</span>
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-1 sm:w-[13.5rem]">
        <Select value={a.level} onValueChange={(v) => onLevel(v as Level)} disabled={locked}>
          <SelectTrigger size="sm" data-level={a.id} aria-label={`How much the agent decides: ${a.name}`} aria-describedby={`${id}-d`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEVELS.map((l) => (
              <SelectItem key={l} value={l} disabled={capped(l)}>
                {LEVEL[l].label}{capped(l) && <span className="text-xs text-muted-foreground"> · not allowed by {a.cap!.by}</span>}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id={`${id}-d`} className="text-xs leading-4 text-muted-foreground">
          {locked ? `${a.cap!.by} doesn't allow this. Only an admin can change it.` : a.cap ? `${LEVEL[a.level].does} ${a.cap.by} keeps it at ${LEVEL[a.cap.level].label} or stricter.` : LEVEL[a.level].does}
        </p>
        {onRemove && <Button type="button" size="xs" variant="ghost" className="self-start" onClick={onRemove}>Remove rule</Button>}
      </div>
    </li>
  );
}

export type AuthoritySettingsProps = {
  areas: Area[];
  onLevel: (id: string, level: Level) => void;
  fresh?: string | null;
  onRemove?: (id: string) => void;
  /** Shown above the groups, e.g. the agent waiting at a boundary. */
  notice?: React.ReactNode;
  footer: string;
};

export function AuthoritySettings({ areas, onLevel, fresh, onRemove, notice, footer }: AuthoritySettingsProps) {
  const uid = useId();
  return (
    <Card data-pattern="authority-gradient" aria-labelledby={`${uid}-t`} className="gap-4 has-[>[data-slot=card-footer]]:pb-0">
      <CardHeader>
        <CardTitle id={`${uid}-t`}>What the agents decide alone</CardTitle>
        <p className="text-sm leading-5 text-muted-foreground">{DESK.name} · set per area of work, sized to its risk. A change applies from the agent&apos;s next action.</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {notice}
        {(Object.keys(RISK) as Risk[]).map((r) => {
          const rows = areas.filter((a) => a.risk === r);
          if (!rows.length) return null;
          return (
            <section key={r} aria-labelledby={`${uid}-${r}`} className="flex flex-col gap-3">
              <h3 id={`${uid}-${r}`} className="flex items-center gap-2 border-b pb-2 text-xs font-medium leading-4 text-muted-foreground">
                {RISK[r].group}<Badge variant={RISK_TONE[r]}>{RISK[r].label}</Badge>
              </h3>
              <ul className="flex flex-col divide-y">
                {rows.map((a) => <AreaRow key={a.id} a={a} fresh={fresh === a.id} onLevel={(l) => onLevel(a.id, l)} onRemove={a.setBy === "rule" && onRemove ? () => onRemove(a.id) : undefined} />)}
              </ul>
            </section>
          );
        })}
      </CardContent>
      <CardFooter className="border-t py-3">
        <p className="text-xs leading-4 text-muted-foreground">{footer}</p>
      </CardFooter>
    </Card>
  );
}

export type AskPhase = "asking" | "rule" | "once" | "added" | "declined";

export type BoundaryAskProps = {
  phase: AskPhase;
  area: Area;
  cap: RuleCap;
  onCap: (c: RuleCap) => void;
  onPhase: (p: AskPhase) => void;
  /** Remove the rule just added (the refund itself can't be undone). */
  onRemoveRule: () => void;
};

/** The agent reaches an Ask first area: it asks, and can offer a narrower rule from past approvals. */
export function BoundaryAsk({ phase, area, cap, onCap, onPhase, onRemoveRule }: BoundaryAskProps) {
  const uid = useId();
  const ruleBtn = useRef<HTMLButtonElement>(null);
  const capRef = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const prev = useRef(phase);
  useEffect(() => {
    const was = prev.current;
    prev.current = phase;
    if (was === phase) return;
    if (phase === "rule") capRef.current?.focus();
    else if (phase === "asking" && was === "rule") ruleBtn.current?.focus();
    else if (phase === "once" || phase === "added" || phase === "declined") result.current?.focus();
  }, [phase]);
  const done = phase === "once" || phase === "added" || phase === "declined";

  return (
    <Card size="sm" data-pattern="authority-gradient" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", !done && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex items-center gap-1.5 text-xs font-medium leading-4"><ShieldAlert aria-hidden className="size-3.5 text-warning" />Refund {ASK.amount} to {ASK.customer}?</p>
        {done
          ? <Badge variant={phase === "declined" ? "secondary" : "success"}>{phase === "declined" ? "Not refunded" : "Refunded"}</Badge>
          : <Badge variant="warning">Waiting for you</Badge>}
      </div>
      <p className="text-sm leading-5">{ASK.why}</p>
      <p className="rounded-md bg-muted px-2.5 py-2 text-xs leading-4">
        <span className="font-medium">Why I&apos;m asking:</span> &ldquo;{area.name}&rdquo; is set to {LEVEL[area.level].label}, by you on {area.when}.
      </p>

      {phase === "asking" && (
        <>
          <p className="text-sm leading-5 text-muted-foreground">{ASK.history} I could do these without asking.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" data-action="once" onClick={() => onPhase("once")}><Check aria-hidden />Refund {ASK.amount}</Button>
            <Button ref={ruleBtn} type="button" size="sm" variant="outline" data-action="rule" aria-expanded={false} onClick={() => onPhase("rule")}>Refund, and don&apos;t ask for these</Button>
            <Button type="button" size="sm" variant="ghost" data-action="decline" onClick={() => onPhase("declined")}><X aria-hidden />Don&apos;t refund</Button>
          </div>
        </>
      )}

      {phase === "rule" && (
        <section aria-label="The rule I'd add" className="flex flex-col gap-3 rounded-lg border p-3">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium leading-4 text-muted-foreground">The rule I&apos;d add</p>
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium leading-5">
              <span>Duplicate-charge refunds up to</span>
              <Select value={cap} onValueChange={(v) => onCap(v as RuleCap)}>
                <SelectTrigger ref={capRef} size="sm" aria-label="Up to how much" data-rule-cap><SelectValue /></SelectTrigger>
                <SelectContent>{RULE_CAPS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <p className="text-sm leading-5">Level: {LEVEL.report.label}. {LEVEL.report.does}</p>
          </div>
          <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-4 text-muted-foreground">
            <li>Only a second charge for the same invoice, within a day. Every other refund still asks.</li>
            <li>Each one is listed in your daily summary, and you can remove the rule any time.</li>
            <li>Refunds over $1,000 stay at Ask first: {DESK.policy} sets that.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" data-action="add" onClick={() => onPhase("added")}><Check aria-hidden />Refund and add rule</Button>
            <Button type="button" size="sm" variant="outline" aria-expanded onClick={() => onPhase("asking")}>Back</Button>
          </div>
        </section>
      )}

      {done && (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p ref={result} tabIndex={-1} data-result className="text-sm leading-5 outline-none">
              {phase === "once" && <>Refunded {ASK.amount} to {ASK.customer}. Refunds still ask first.</>}
              {phase === "added" && <>Refunded {ASK.amount} to {ASK.customer}, and added &ldquo;{ruleName(cap)}: {LEVEL.report.label}&rdquo;. Other refunds still ask first.</>}
              {phase === "declined" && <>Not refunded. I&apos;ve told {ASK.customer} the second charge is under review.</>}
            </p>
          </ItemContent>
          {phase === "added" && <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onRemoveRule}>Remove rule</Button></ItemActions>}
        </Item>
      )}
    </Card>
  );
}
