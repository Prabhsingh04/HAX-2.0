"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { money, type Application, type Status } from "./model";
import { StatusBadge } from "./shared";

// Every application, filtered by status and searchable by business, owner, case or product. Each
// row opens the application's detail page.

const FILTERS: ("All" | Status)[] = ["All", "Waiting on you", "Agents working", "Waiting on applicant", "Waiting on appraisal", "Approved", "Counter-offered", "Declined"];

export function Applications({ apps, go }: { apps: Application[]; go: (view: string) => void }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return apps.filter((a) => (filter === "All" || a.status === filter) && words.every((w) => `${a.id} ${a.business} ${a.owner} ${a.product} ${a.industry}`.toLowerCase().includes(w)));
  }, [apps, filter, q]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold leading-8">Applications</h1>
          <p className="text-sm leading-5 text-muted-foreground">{apps.length} applications · the agents start underwriting each one as it arrives</p>
        </div>
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-muted-foreground/60 bg-background px-3 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[color:var(--foreground)] sm:max-w-[320px]">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search applications</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search business, owner, case" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </label>
      </div>

      <div role="group" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => {
          const n = f === "All" ? apps.length : apps.filter((a) => a.status === f).length;
          if (f !== "All" && n === 0) return null;
          return (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
              className="shrink-0 rounded-full border px-3 py-1 text-sm leading-5 text-muted-foreground hover:bg-muted aria-[pressed=true]:border-foreground aria-[pressed=true]:bg-foreground aria-[pressed=true]:text-background">
              {f} <span className="tabular-nums opacity-80">{n}</span>
            </button>
          );
        })}
      </div>

      {/* phones: one card per application, with every column of the table */}
      <ul aria-label="Applications" className="flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs md:hidden">
        {shown.map((a) => (
          <li key={a.id} className="flex flex-col gap-1.5 border-b px-4 py-3 text-sm leading-5 last:border-0">
            <div className="flex items-start justify-between gap-3">
              <p><button type="button" onClick={() => go(a.id)} className="font-medium text-primary underline-offset-2 hover:underline">{a.id}</button> <span className="text-xs text-muted-foreground">· {a.submitted}</span></p>
              <span className="tabular-nums">{money(a.amount)}</span>
            </div>
            <p>{a.business} <span className="text-muted-foreground">· {a.owner}</span></p>
            <p className="text-muted-foreground">{a.product}</p>
            <div><StatusBadge status={a.status} /></div>
            <p className="text-muted-foreground">{a.agent}</p>
          </li>
        ))}
        {shown.length === 0 && <li className="px-4 py-6 text-sm text-muted-foreground">No applications match. Try another status or search.</li>}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border bg-card text-card-foreground shadow-xs md:block">
        <table className="w-full min-w-[760px] text-left text-sm leading-5">
          <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Application</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Business</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Product</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Agents</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((a) => (
              <tr key={a.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="px-4 py-3"><button type="button" onClick={() => go(a.id)} className="font-medium text-primary underline-offset-2 hover:underline">{a.id}</button><p className="text-xs text-muted-foreground">{a.submitted}</p></td>
                <td className="px-4 py-3">{a.business}<p className="text-xs text-muted-foreground">{a.owner} · {a.industry}</p></td>
                <td className="px-4 py-3">{a.product}</td>
                <td className="px-4 py-3 text-right tabular-nums">{money(a.amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                <td className="max-w-[260px] px-4 py-3 text-muted-foreground">{a.agent}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-4 py-6 text-sm text-muted-foreground">No applications match. Try another status or search.</p>}
      </div>
    </div>
  );
}
