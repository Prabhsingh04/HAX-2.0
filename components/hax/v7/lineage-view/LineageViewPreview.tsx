"use client";
import { useState } from "react";
import { LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { LineageView, type LineageItem } from "@/components/hax/v7/lineage-view/LineageView";

// Lineage View's live preview (shadcn/ui), from the draft: the disputed Trail Bottle stock count
// (SALE-104) and the three items that rely on it. Selecting an item shows its dependency path;
// the side panel follows clicks inside the pattern. The data is simulated and nothing runs.

const PLACES = ["Shared UI"] as const;
const STATES = ["Nothing selected", "Promotion approval", "Stock allocation", "Launch email draft"] as const;
const IDS = [null, "promo", "alloc", "email"] as const;

const ITEMS: LineageItem[] = [
  { id: "promo", kind: "Decision", agent: "Sales agent", title: "Approve weekend promotion", detail: "Offer 100 Trail Bottles at a discount", reliance: "Uses stock count directly", explanation: "This decision used the disputed stock count directly.", path: ["Reported stock: 120 units", "Promotion approval"], review: "Check the 100-unit offer against the corrected count." },
  { id: "alloc", kind: "Decision", agent: "Fulfillment agent", title: "Allocate 100 units", detail: "Reserve stock for expected weekend orders", reliance: "Uses stock count directly", explanation: "This reservation was sized from the disputed stock count directly.", path: ["Reported stock: 120 units", "Allocate 100 units"], review: "Reduce the reservation to the units that are actually saleable." },
  { id: "email", kind: "Artifact", agent: "Marketing agent", title: "Launch email draft", detail: "Announces the weekend offer to customers", reliance: "Via promotion approval", explanation: "This draft follows the Sales agent's promotion decision, which used the disputed stock count.", path: ["Reported stock: 120 units", "Promotion approval", "Launch email draft"], review: "Hold the email until the promotion is reviewed against the corrected count." },
];

export function LineageViewPreview({ name }: { name: string }) {
  const [selected, setSelected] = useState<string | null>("email");
  const [announce, setAnnounce] = useState("");
  const state = STATES[IDS.indexOf(selected as (typeof IDS)[number])];

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setSelected(IDS[STATES.indexOf(v as (typeof STATES)[number])]) }}
      width={640}
    >
      <section aria-label="Impact review" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold leading-5">Impact review</p>
          <p className="text-xs leading-4 text-muted-foreground">SALE-104 / Impact review · assembled by Lineage agent</p>
        </div>
        <div className="px-4 py-4">
          <LineageView
            heading="Where this stock count is used"
            intro="Trace sale decisions and drafts that rely on the disputed inventory count."
            source={{ label: "Source count", title: "Trail Bottle available stock", verified: "Inventory agent · last verified 09:40", reported: "120 units available for the sale.", dispute: "A warehouse recount at 10:15 found only 12 saleable units. No stock moved since the 09:40 report." }}
            summary={{ count: "3 affected items", breakdown: "2 decisions · 1 draft · 3 teams" }}
            items={ITEMS}
            selected={selected}
            onSelect={(id) => { setSelected(id); setAnnounce(id ? `Tracing ${ITEMS.find((i) => i.id === id)?.title}.` : "Nothing selected."); }}
          />
        </div>
      </section>
    </LiveStage>
  );
}
