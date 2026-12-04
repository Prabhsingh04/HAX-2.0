"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { money, type Dispute, type Status } from "@/components/hax/v7/examples/fintech/model";
import { StatusBadge } from "@/components/hax/v7/examples/fintech/shared";

// Every dispute, filtered by status and searchable by customer, case, merchant or reason. Each row
// opens the case's detail page.

const FILTERS: ("All" | Status)[] = ["All", "Waiting on you", "Agent working", "Waiting on merchant", "Resolved"];

export function Disputes({ disputes, go }: { disputes: Dispute[]; go: (view: string) => void }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return disputes.filter((d) => (filter === "All" || d.status === filter) && words.every((w) => `${d.id} ${d.customer} ${d.merchant} ${d.reason}`.toLowerCase().includes(w)));
  }, [disputes, filter, q]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold leading-8">Disputes</h1>
          <p className="text-sm leading-5 text-muted-foreground">{disputes.length} cases · the agent investigates each one as it opens</p>
        </div>
        <label className="flex h-9 w-full sm:max-w-[320px] items-center gap-2 rounded-lg border border-muted-foreground/60 bg-background px-3 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[color:var(--foreground)]">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search disputes</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customer, case, merchant" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </label>
      </div>

      <div role="group" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => {
          const n = f === "All" ? disputes.length : disputes.filter((d) => d.status === f).length;
          return (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
              className="shrink-0 rounded-full border px-3 py-1 text-sm leading-5 text-muted-foreground hover:bg-muted aria-[pressed=true]:border-foreground aria-[pressed=true]:bg-foreground aria-[pressed=true]:text-background">
              {f} <span className="tabular-nums opacity-80">{n}</span>
            </button>
          );
        })}
      </div>

      {/* phones: one card per case, with every column of the table */}
      <ul aria-label="Disputes" className="flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs md:hidden">
        {shown.map((d) => (
          <li key={d.id} className="flex flex-col gap-1.5 border-b px-4 py-3 text-sm leading-5 last:border-0">
            <div className="flex items-start justify-between gap-3">
              <p><button type="button" onClick={() => go(d.id)} className="font-medium text-primary underline-offset-2 hover:underline">{d.id}</button> <span className="text-xs text-muted-foreground">· {d.opened}</span></p>
              <span className="tabular-nums">{money(d.amount)}</span>
            </div>
            <p>{d.customer} <span className="text-muted-foreground">· {d.merchant}</span></p>
            <p className="text-muted-foreground">{d.reason}</p>
            <div><StatusBadge status={d.status} /></div>
            <p className="text-muted-foreground">{d.agent}</p>
          </li>
        ))}
        {shown.length === 0 && <li className="px-4 py-6 text-sm text-muted-foreground">No disputes match. Try another status or search.</li>}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border bg-card text-card-foreground shadow-xs md:block">
        <table className="w-full min-w-[720px] text-left text-sm leading-5">
          <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Case</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Customer</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Reason</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Agent</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((d) => (
              <tr key={d.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="px-4 py-3"><button type="button" onClick={() => go(d.id)} className="font-medium text-primary underline-offset-2 hover:underline">{d.id}</button><p className="text-xs text-muted-foreground">{d.opened}</p></td>
                <td className="px-4 py-3">{d.customer}<p className="text-xs text-muted-foreground">{d.merchant}</p></td>
                <td className="px-4 py-3">{d.reason}</td>
                <td className="px-4 py-3 text-right tabular-nums">{money(d.amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                <td className="max-w-[260px] px-4 py-3 text-muted-foreground">{d.agent}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-4 py-6 text-sm text-muted-foreground">No disputes match. Try another status or search.</p>}
      </div>
    </div>
  );
}
