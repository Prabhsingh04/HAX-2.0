"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { Legend, RunLines, Workflow } from "./CertaintyBoundary";
import { PROMPT, REPO, run, workflow } from "./model";

// Certainty Boundary's live preview on v6 (shadcn/ui). Chat: a run whose every line says whether a
// rule, the agent or the model produced it, and what to review. Settings panel: the repository's
// workflow, each step marked by how it runs and where it is set; the test step, only asked for in
// CLAUDE.md, can be made a hook (Claude Code's advice for anything that must always happen). State
// signal: the same boundary as data. Making the hook changes all three. Simulated; nothing runs.

const PLACES = ["Chat", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = {
  Chat: ["Run", "Run after the hook"],
  "Settings panel": ["Workflow", "Generated step", "Instruction step", "Made a hook"],
  "State signal": ["Signal", "Signal after the hook"],
} as const;

export function CertaintyBoundaryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings panel");
  const [hook, setHook] = useState(false);
  const [selected, setSelected] = useState("protect");
  const [announce, setAnnounce] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  const steps = workflow(hook);
  const state: string =
    place === "Chat" ? (hook ? "Run after the hook" : "Run")
    : place === "State signal" ? (hook ? "Signal after the hook" : "Signal")
    : hook && selected === "tests" ? "Made a hook" : selected === "tests" ? "Instruction step" : selected === "code" || selected === "pr" ? "Generated step" : "Workflow";

  const setState = (s: string) => {
    setHook(s.includes("after the hook") || s === "Made a hook");
    setSelected(s === "Generated step" ? "code" : s === "Instruction step" || s === "Made a hook" ? "tests" : "protect");
  };
  const makeHook = () => {
    setHook(true);
    setAnnounce("The test step is now a Stop hook. It always runs.");
    window.requestAnimationFrame(() => (panel.current?.querySelector('section[aria-label^="Step"]') as HTMLElement | null)?.focus());
  };
  const revert = () => { setHook(false); setAnnounce("The test step is back to a CLAUDE.md instruction."); window.requestAnimationFrame(() => (panel.current?.querySelector('section[aria-label^="Step"] button') as HTMLElement | null)?.focus()); };

  const signal = {
    type: "certainty-boundary",
    repo: REPO,
    steps: steps.map((s) => ({ id: s.id, name: s.name, runs: s.kind === "rule" ? "always" : s.kind === "agent" ? "agent_decides" : "generated", enforced: s.kind === "rule", source: s.source, ...(s.review ? { review: s.review } : {}) })),
    last_run: run(hook).map((l) => ({ step: l.id, produced_by: l.kind === "rule" ? "rule" : l.kind === "agent" ? "agent" : "model", text: l.text })),
    review_before_use: steps.filter((s) => s.kind === "generated").map((s) => s.id),
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES[place], value: state, onChange: setState }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>{PROMPT}</UserTurn>
          <AgentTurn>
            <RunLines lines={run(hook)} />
            <p className="text-sm leading-5">Opened PR #2318.{hook ? "" : " I ran the payment tests because CLAUDE.md asks me to; nothing enforces it."}</p>
          </AgentTurn>
        </>
      )}

      {place === "Settings panel" && (
        <section aria-labelledby="cb-h" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-3 border-b px-4 py-3">
            <div>
              <p id="cb-h" className="text-sm font-semibold leading-5">How work runs in {REPO}</p>
              <p className="text-xs leading-4 text-muted-foreground">From .claude/settings.json and CLAUDE.md</p>
            </div>
            <Legend />
          </div>
          <div ref={panel} className="flex flex-col gap-3 p-4 [&_section]:outline-none">
            <Workflow steps={steps} selected={selected} onSelect={setSelected} onMakeRule={makeHook} canMakeRule={(s) => s.id === "tests" && s.kind === "agent"} />
            {hook && selected === "tests" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
                <p className="text-xs leading-4 text-muted-foreground">Added a Stop hook to .claude/settings.json and removed the line from CLAUDE.md.</p>
                <Button type="button" size="sm" variant="ghost" onClick={revert}>Undo</Button>
              </div>
            )}
          </div>
        </section>
      )}

      {place === "State signal" && (
        <pre data-pattern="certainty-boundary" aria-label="State signal" tabIndex={0} className="max-h-[480px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
