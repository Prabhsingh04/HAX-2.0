"use client";
// The lending example's own copy of the earlier Authority Gradient parts (AuthorityGradient,
// AuthorityBoundary and their types). The pattern itself was rebuilt on 4 Dec
// (components/hax/v6/authority-gradient); the example keeps the parts it was built with.
import { useEffect, useId, useRef, useState } from "react";
import { Check, ShieldAlert } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

// Authority Gradient (shadcn/ui): how much each agent may decide on its own, set per workflow area
// to match the risk. Every area shows its risk and who set its level, and has four levels:
// Suggest, Ask first, Act + review and Act alone. The operator can tighten or loosen a level at
// any time without pausing the agent; when an agent reaches an area set to Ask first, it stops at
// the boundary and asks for the decision (AuthorityBoundary).
// Layout and copy follow the draft (public/hax/v6/patterns/authored/authority-gradient/0-*): the
// agents' groups, each area with its risk, level and "Set by", the note about adjusting, the
// footer; the boundary message follows the chat draft (Approve discount, Hold, Ask a question).

export type AuthorityLevel = "suggest" | "ask" | "review" | "alone";
export type AuthorityRisk = "Low" | "Mid" | "High";
export type AuthorityArea = { id: string; agent: string; area: string; risk: AuthorityRisk; level: AuthorityLevel; setBy: "agent" | "operator" };

export const AUTHORITY_LEVELS: { id: AuthorityLevel; label: string }[] = [
  { id: "suggest", label: "Suggest" },
  { id: "ask", label: "Ask first" },
  { id: "review", label: "Act + review" },
  { id: "alone", label: "Act alone" },
];

const RISK_TONE: Record<AuthorityRisk, string> = { Low: "text-success", Mid: "text-warning", High: "text-destructive" };

export type AuthorityGradientProps = {
  areas: AuthorityArea[];
  onLevelChange: (id: string, level: AuthorityLevel) => void;
  note: string;
  /** Right side of the footer, e.g. "set 4m ago". */
  updated: string;
  className?: string;
};

export function AuthorityGradient({ areas, onLevelChange, note, updated, className }: AuthorityGradientProps) {
  const uid = useId();
  const agents = Array.from(new Set(areas.map((a) => a.agent)));
  return (
    <div data-pattern="authority-gradient" className={cn("flex flex-col gap-4", className)}>
      {agents.map((agent) => (
        <section key={agent} aria-labelledby={`${uid}-${agent}`} className="flex flex-col gap-2">
          <h3 id={`${uid}-${agent}`} className="text-sm font-semibold leading-5">{agent}</h3>
          <ul className="flex flex-col gap-2">
            {areas.filter((a) => a.agent === agent).map((a) => (
              <li key={a.id} className="flex flex-col gap-2 rounded-lg border p-3 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5 text-sm font-medium leading-5">{a.area}<Badge variant="outline" className={RISK_TONE[a.risk]}>{a.risk}</Badge></span>
                  <span className="text-xs leading-4 text-muted-foreground">Set by: {a.setBy}</span>
                </div>
                <div role="group" aria-label={`Autonomy for ${a.area}`} className="flex flex-wrap gap-1">
                  {AUTHORITY_LEVELS.map((l) => (
                    <Toggle key={l.id} variant="outline" size="sm" className="px-2.5 text-xs" pressed={a.level === l.id} onPressedChange={(on) => { if (on) onLevelChange(a.id, l.id); }}>{l.label}</Toggle>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs leading-4 text-muted-foreground">{note}</p>
      <p className="flex items-center justify-between gap-3 border-t pt-3 text-xs leading-4 text-muted-foreground"><span>Autonomy per area · adjustable anytime</span><span>{updated}</span></p>
    </div>
  );
}

export type BoundaryPhase = "waiting" | "approved" | "held" | "asking";

export type AuthorityBoundaryProps = {
  agent: string;
  /** What the agent wants to do and why it stopped. */
  message: string;
  area: Pick<AuthorityArea, "area" | "risk" | "level" | "setBy">;
  approveLabel: string;
  phase: BoundaryPhase;
  onPhaseChange: (phase: BoundaryPhase) => void;
  onAsk: (question: string) => void;
  status: string;
  className?: string;
};

/** The agent reaches an Ask first area and waits for the operator's decision. */
export function AuthorityBoundary({ agent, message, area, approveLabel, phase, onPhaseChange, onAsk, status, className }: AuthorityBoundaryProps) {
  const [question, setQuestion] = useState("");
  const askBtn = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  useEffect(() => {
    if (phase === "waiting") {
      setQuestion("");
      if (closing.current) askBtn.current?.focus();
      closing.current = false;
    }
  }, [phase]);
  const level = AUTHORITY_LEVELS.find((l) => l.id === area.level)?.label;
  const live = phase === "waiting" || phase === "asking";

  return (
    <div data-pattern="authority-gradient" className={cn("flex flex-col gap-3", className)}>
      <p className="flex items-center gap-1.5 text-xs font-medium leading-4 text-warning"><ShieldAlert aria-hidden className="size-3.5" />{agent} · Human approval gate</p>
      <p className="text-sm leading-5">{message}</p>
      <p className="text-xs leading-4 text-muted-foreground">{area.area} · {area.risk} risk · {level} · Set by: {area.setBy}</p>
      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "approved" ? "text-success" : "text-muted-foreground")}>
        {phase === "approved" && <Check aria-hidden className="size-3.5" />}
        {status}
      </p>
      {live && (
        <div role="group" aria-label="Operator response" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => onPhaseChange("approved")}><Check aria-hidden />{approveLabel}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("held")}>Hold</Button>
          <Button ref={askBtn} type="button" size="sm" variant="outline" aria-expanded={phase === "asking"} onClick={() => { if (phase === "asking") { closing.current = true; onPhaseChange("waiting"); } else onPhaseChange("asking"); }}>Ask a question</Button>
        </div>
      )}
      {phase === "asking" && (
        <div className="flex gap-2">
          <Input aria-label="Your question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What is the expansion exposure?" />
          <Button type="button" size="sm" variant="outline" className="h-9" disabled={!question.trim()} onClick={() => onAsk(question.trim())}>Send</Button>
        </div>
      )}
    </div>
  );
}
