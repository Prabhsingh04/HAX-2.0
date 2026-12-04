"use client";
import { useState } from "react";
import { Lock, ShieldCheck } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Legend, Workflow } from "@/components/hax/v7/certainty-boundary/CertaintyBoundary";
import { SCENARIOS, workflow } from "@/components/hax/v7/certainty-boundary/model";
import { CAN, MODES, type ModeId } from "@/components/hax/v7/examples/fintech/model";
import { Card, Pattern } from "@/components/hax/v7/examples/fintech/shared";

// The agent's settings: what it may do on its own (Presence Boundary), and how each step of its work
// runs: enforced by a rule, decided by the agent, or generated and reviewed (Certainty Boundary).
// An instruction that must always happen can be made a rule here.

export function AgentSettings({ mode, setMode }: { mode: ModeId; setMode: (m: ModeId) => void }) {
  const sc = SCENARIOS.Fintech;
  const [made, setMade] = useState(false);
  const steps = workflow("Fintech", made);
  const [selected, setSelected] = useState(steps[0].id);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold leading-8">Agent settings</h1>
        <p className="text-sm leading-5 text-muted-foreground">What the disputes agent may do, and which of its steps are enforced.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <Pattern id="presence-boundary">
          <Card title="What it may do">
            <fieldset className="flex flex-col gap-1">
              <legend className="sr-only">Agent mode</legend>
              {MODES.map((m) => (
                <label key={m.id} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 hover:bg-muted has-[:checked]:bg-muted">
                  <input type="radio" name="settings-mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="mt-1 accent-[color:var(--primary)]" />
                  <span className="flex min-w-0 flex-col"><span className="text-sm font-medium leading-5">{m.label}</span><span className="text-xs leading-4 text-muted-foreground">{m.line}</span></span>
                </label>
              ))}
            </fieldset>
            <div className="flex flex-col gap-1.5 border-t pt-3 text-sm leading-5">
              {CAN.yes.map((x) => <p key={x} className="flex items-start gap-2"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />{x}</p>)}
              {CAN.never.map((x) => <p key={x} className="flex items-start gap-2 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" />Never: {x.charAt(0).toLowerCase() + x.slice(1)}</p>)}
            </div>
          </Card>
        </Pattern>

        <Pattern id="certainty-boundary">
          <Card title={sc.heading}>
            <p className="text-xs leading-4 text-muted-foreground">{sc.from}</p>
            <Legend />
            <Workflow steps={steps} selected={selected} onSelect={setSelected} onMakeRule={() => { setMade(true); setSelected(sc.convert.rule.id); }} makeRuleLabel={sc.convert.ruleName} canMakeRule={(s) => s.id === sc.convert.instruction.id && s.kind === "agent"} />
            {made && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
                <p className="text-xs leading-4 text-muted-foreground">{sc.convert.madeNote}</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => setMade(false)}>Undo</Button>
              </div>
            )}
          </Card>
        </Pattern>
      </div>
    </div>
  );
}
