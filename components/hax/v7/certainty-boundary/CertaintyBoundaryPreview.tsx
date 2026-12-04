"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { Legend, RunLines, Workflow } from "@/components/hax/v7/certainty-boundary/CertaintyBoundary";
import { INDUSTRIES, run, SCENARIOS, workflow, type Industry } from "@/components/hax/v7/certainty-boundary/model";

// Certainty Boundary's live preview on v6 (shadcn/ui). Chat: a run whose every line says whether a
// rule, the agent or the model produced it, and what to review. Settings panel: the workflow, each
// step marked by how it runs and where it is set; one step, only asked for in the instructions, can
// be made a rule (Claude Code's advice for anything that must always happen). State signal: the same
// boundary as data. Making the rule changes all three. The industry switch (2 Dec, review feedback)
// shows the same pattern in developer tools, fintech and healthcare. Simulated; nothing runs.

const PLACES = ["Chat", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = {
  Chat: ["Run", "Run after the rule"],
  "Settings panel": ["Workflow", "Generated step", "Instruction step", "Made a rule"],
  "State signal": ["Signal", "Signal after the rule"],
} as const;

export function CertaintyBoundaryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings panel");
  const [industry, setIndustry] = useState<Industry>("Developer tools");
  const [made, setMade] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  const sc = SCENARIOS[industry];
  const steps = workflow(industry, made);
  const convertId = sc.convert.instruction.id;
  const firstId = steps[0].id;
  const generatedId = steps.find((s) => s.kind === "generated")!.id;
  const sel = selected ?? firstId;
  const state: string =
    place === "Chat" ? (made ? "Run after the rule" : "Run")
    : place === "State signal" ? (made ? "Signal after the rule" : "Signal")
    : made && sel === convertId ? "Made a rule" : sel === convertId ? "Instruction step" : steps.find((s) => s.id === sel)?.kind === "generated" ? "Generated step" : "Workflow";

  const setState = (s: string) => {
    setMade(s.includes("after the rule") || s === "Made a rule");
    setSelected(s === "Generated step" ? generatedId : s === "Instruction step" || s === "Made a rule" ? convertId : firstId);
  };
  const makeRule = () => {
    setMade(true);
    setAnnounce(`${sc.convert.rule.name} is now a rule. It always runs.`);
    window.requestAnimationFrame(() => (panel.current?.querySelector('[role="region"][aria-label^="Step:"]') as HTMLElement | null)?.focus());
  };
  const revert = () => {
    setMade(false);
    setAnnounce(`${sc.convert.instruction.name} is back to an instruction.`);
    window.requestAnimationFrame(() => (panel.current?.querySelector('[role="region"][aria-label^="Step:"] button') as HTMLElement | null)?.focus());
  };

  const signal = {
    type: "certainty-boundary",
    workflow: sc.where,
    steps: steps.map((s) => ({ id: s.id, name: s.name, runs: s.kind === "rule" ? "always" : s.kind === "agent" ? "agent_decides" : "generated", enforced: s.kind === "rule", source: s.source, ...(s.review ? { review: s.review } : {}) })),
    last_run: run(industry, made).map((l) => ({ step: l.id, produced_by: l.kind === "rule" ? "rule" : l.kind === "agent" ? "agent" : "model", text: l.text })),
    review_before_use: steps.filter((s) => s.kind === "generated").map((s) => s.id),
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      variant={{ label: "Industry", options: INDUSTRIES, value: industry, onChange: (v) => { setIndustry(v as Industry); setMade(false); setSelected(null); setAnnounce(`Showing the ${v.toLowerCase()} example.`); } }}
      state={{ label: "State", options: STATES[place], value: state, onChange: setState }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>{sc.prompt}</UserTurn>
          <AgentTurn>
            <RunLines lines={run(industry, made)} reviewLabel={sc.reviewLabel} />
            <p className="text-sm leading-5">{sc.done(made)}</p>
          </AgentTurn>
        </>
      )}

      {place === "Settings panel" && (
        <Card role="region" aria-labelledby="cb-h" className="gap-0 py-0">
          <div className="flex flex-col gap-3 border-b px-4 py-3">
            <div>
              <p id="cb-h" className="text-sm font-semibold leading-5">{sc.heading}</p>
              <p className="text-xs leading-4 text-muted-foreground">{sc.from}</p>
            </div>
            <Legend />
          </div>
          <div ref={panel} className="flex flex-col gap-3 p-4 [&_[role=region]]:outline-none">
            <Workflow steps={steps} selected={sel} onSelect={setSelected} onMakeRule={makeRule} makeRuleLabel={sc.convert.ruleName} canMakeRule={(s) => s.id === convertId && s.kind === "agent"} />
            {made && sel === convertId && (
              <Item variant="outline" size="sm" className="justify-between">
                <ItemContent><p className="text-xs leading-4 text-muted-foreground">{sc.convert.madeNote}</p></ItemContent>
                <ItemActions><Button type="button" size="sm" variant="ghost" onClick={revert}>Undo</Button></ItemActions>
              </Item>
            )}
          </div>
        </Card>
      )}

      {place === "State signal" && (
        <pre data-pattern="certainty-boundary" aria-label="State signal" tabIndex={0} className="max-h-[480px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
