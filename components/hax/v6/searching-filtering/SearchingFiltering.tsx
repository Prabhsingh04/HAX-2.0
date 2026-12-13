"use client";
import { useId } from "react";
import { CircleHelp, CircleX, Plus, Search, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, LABEL, jql, match, when, type Filters, type Team, type World } from "./model";

// Searching & Filtering (shadcn/ui): a plain request turned into filters people can see and change.
// Atlassian Intelligence in Jira turns plain language into JQL and shows the query to edit; trackers
// and mail clients show filters as chips. Here: one chip per filter, each removable and added back in a
// click, with the count updating; “my team” is asked, not guessed; no results says which filter to drop;
// the query is one click away; and a shared view shows its filters, where it came from, and only what
// each person can open. Research and spec on the HAX Components board (8 Dec).

type Key = "text" | "type" | "status" | "created";
const KEYS: Key[] = ["text", "type", "status", "created"];
const label = (w: World, k: Key) => (k === "created" ? LABEL.created(w.f.created ?? w.asked) : LABEL[k]);
const on = (f: Filters, k: Key) => (k === "created" ? f.created !== null : f[k]);
const teamLabel = (t: Team) => (t === "both" ? "Payments and Growth" : t);

export type ChatProps = { w: World; onRemove: (k: Key) => void; onAdd: (k: Key) => void; onTeam: (t: Team) => void; onQuery: () => void; onSave: () => void; onSee: () => void };

/** Chat: the filters Atlas made, each one changeable, and what they found. */
export function SearchChat({ w, onRemove, onAdd, onTeam, onQuery, onSave, onSee }: ChatProps) {
  const uid = useId();
  const hits = match(w.f);
  const pending = w.f.team === null;
  const without = w.f.created ? match({ ...w.f, created: null }) : [];
  const showQ = w.query || w.showQuery;
  return (
    <div data-pattern="searching-filtering" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.asked === "week" ? ASK : ASK.replace("from last week", "from today")}</p>
      <p className="flex items-start gap-2 text-sm leading-5"><Search aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />I searched Jira with these filters. Change or remove any of them.</p>

      <div role="group" aria-label="Filters" className="flex flex-wrap gap-2">
        {KEYS.filter((k) => on(w.f, k)).map((k) => (
          <span key={k} data-filter={k} className="inline-flex max-w-full items-center gap-1 rounded-full border py-0.5 pl-3 pr-1 text-sm leading-5">
            {label(w, k)}
            <Button type="button" size="icon" variant="ghost" className="size-6 rounded-full" aria-label={`Remove filter: ${label(w, k)}`} data-remove={k} onClick={() => onRemove(k)}><CircleX aria-hidden /></Button>
          </span>
        ))}
      </div>
      {KEYS.some((k) => !on(w.f, k)) && (
        <div className="-mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs leading-4 text-muted-foreground">Removed:</span>
          {KEYS.filter((k) => !on(w.f, k)).map((k) => (
            <Button key={k} type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" aria-label={`Add back: ${label(w, k)}`} data-add={k} onClick={() => onAdd(k)}><Plus aria-hidden />{label(w, k)}</Button>
          ))}
        </div>
      )}

      <div className={`flex flex-col gap-1.5 ${pending ? "rounded-lg border p-3" : ""}`}>
        {pending ? <p id={`${uid}-q`} className="flex items-start gap-2 text-sm leading-5"><CircleHelp aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />Which team is “my team”? You&apos;re on Payments and Growth.</p>
          : <p id={`${uid}-q`} className="text-xs font-medium leading-4">Team</p>}
        <ToggleGroup type="single" data-field="team" value={w.f.team ?? ""} onValueChange={(v) => v && onTeam(v as Team)} aria-labelledby={`${uid}-q`} className="h-auto flex-wrap self-start">
          <ToggleGroupItem value="Payments" className="px-3">Payments</ToggleGroupItem>
          <ToggleGroupItem value="Growth" className="px-3">Growth</ToggleGroupItem>
          <ToggleGroupItem value="both" className="px-3">Both</ToggleGroupItem>
        </ToggleGroup>
        {w.assumed && w.f.team === "Payments" && <p className="text-xs leading-4 text-muted-foreground">Assumed Payments, your main team. Change it above.</p>}
      </div>

      {pending ? (
        <p className="text-sm leading-5 text-muted-foreground">Pick a team to see results.</p>
      ) : (
        <section aria-labelledby={`${uid}-r`} className="flex flex-col gap-2">
          <h4 id={`${uid}-r`} data-count tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{hits.length} {hits.length === 1 ? "ticket" : "tickets"} · {teamLabel(w.f.team!)}</h4>
          {hits.length > 0 ? (
            <ul className="flex flex-col divide-y rounded-lg border">
              {hits.map((t) => (
                <li key={t.id} className="flex flex-col gap-0.5 px-3 py-2">
                  <span className="text-sm leading-5"><span className="font-mono text-xs text-muted-foreground">{t.id}</span> {t.title}</span>
                  <span className="text-xs leading-4 text-muted-foreground">{t.team} · {t.status} · created {when(t.day)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-2 rounded-lg border p-3">
              <p className="text-sm leading-5">No tickets match all of these.{w.f.created && ` Without “${label(w, "created")}”: ${without.length} ${without.length === 1 ? "ticket" : "tickets"}.`}</p>
              {w.f.created && <Button type="button" size="sm" variant="outline" data-action="drop" onClick={() => onRemove("created")}>Remove “{label(w, "created")}”</Button>}
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {!w.showQuery && <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" aria-expanded={w.query} aria-controls={`${uid}-j`} data-action="query" onClick={onQuery}>{w.query ? "Hide query" : "Show query"}</Button>}
        {w.saved
          ? <span className="flex flex-wrap items-center gap-x-1.5 text-xs leading-4 text-muted-foreground" data-saved tabIndex={-1}>Saved as “Checkout bugs” and shared with #payments.<Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="see" onClick={onSee}>See it</Button></span>
          : <Button type="button" size="sm" variant="outline" data-action="save" disabled={pending} onClick={onSave}>Save as a view</Button>}
      </div>
      {showQ && <pre id={`${uid}-j`} data-query className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-5">{jql(w.f) || "(no filters)"}</pre>}
    </div>
  );
}

/** Shared UI: a saved view shows its filters, where it came from, and only what each person can open. */
export function SearchShared({ w, onSave }: { w: World; onSave: () => void }) {
  const uid = useId();
  const hits = match(w.f);
  return (
    <Card size="sm" data-pattern="searching-filtering" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} data-view-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">#payments · saved views</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />9 members</p>
      </div>
      {w.saved && w.f.team ? (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="text-sm font-medium leading-5">Checkout bugs</p>
          <p className="text-xs leading-4 text-muted-foreground">Maya Chen, with Atlas, from “{w.asked === "week" ? ASK : ASK.replace("from last week", "from today")}”</p>
          <ul aria-label="Filters in this view" className="flex flex-wrap gap-1.5">
            {KEYS.filter((k) => on(w.f, k)).map((k) => <li key={k}><Badge variant="outline">{label(w, k)}</Badge></li>)}
            <li><Badge variant="outline">Team: {teamLabel(w.f.team)}</Badge></li>
          </ul>
          <p className="text-sm leading-5">{hits.length} {hits.length === 1 ? "ticket" : "tickets"} you can open</p>
          <p className="text-xs leading-4 text-muted-foreground">Each person sees only the tickets they can open in Jira. To change the filters, make a copy.</p>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-2 border-t pt-3">
          <p className="text-sm leading-5 text-muted-foreground">{w.f.team ? "This search isn't shared yet." : "Pick a team in chat before sharing this search."}</p>
          <Button type="button" size="sm" variant="outline" data-action="save" disabled={!w.f.team} onClick={onSave}>Save and share with #payments</Button>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: ask or assume, and the query. */
export function SearchSettings({ w, onAsk, onShow }: { w: World; onAsk: (v: boolean) => void; onShow: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="searching-filtering" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Searching with Atlas</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-a`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Ask when a word could mean more than one thing</span><span className="text-xs leading-4 text-muted-foreground">Like “my team”. Off: Atlas uses your main team, Payments, and says so.</span></label>
        <Switch id={`${uid}-a`} data-setting="ask" checked={w.askAmbiguous} onCheckedChange={onAsk} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-q`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Always show the query</span><span className="text-xs leading-4 text-muted-foreground">The Jira query under the filters, to copy or edit in Jira.</span></label>
        <Switch id={`${uid}-q`} data-setting="query" checked={w.showQuery} onCheckedChange={onShow} />
      </div>
    </Card>
  );
}
