"use client";
import { useState } from "react";
import { DecisionLedger, type DecisionEntry } from "./DecisionRecordParts";
import { Pattern } from "./shared";

// The decision log: every credit decision, sealed with the agent's reason, the officer's own words
// and the alternatives the agent weighed (Decision Record). Read only, and exportable as an audit
// packet for examiners. A decision committed on an application's page lands here at once.

export function DecisionLog({ entries }: { entries: DecisionEntry[] }) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [exported, setExported] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold leading-8">Decision log</h1>
        <p className="text-sm leading-5 text-muted-foreground">Every credit decision, with why the agents proposed it and why you decided as you did. Kept for audits and fair-lending reviews.</p>
      </div>
      <Pattern id="decision-record">
        <DecisionLedger entries={entries} expanded={expanded} onExpandedChange={(id, x) => setExpanded((e) => (x ? [...e, id] : e.filter((i) => i !== id)))} exported={exported} onExport={() => setExported(true)} />
      </Pattern>
    </div>
  );
}
