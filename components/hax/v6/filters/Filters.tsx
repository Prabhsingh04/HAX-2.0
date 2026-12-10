"use client";
import { useId } from "react";
import { Check, ChevronDown, CircleAlert, Lock, SendHorizontal, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, KINDS, NONE, SINCE, SOURCES, describe, kindLabel, loosen, outBecause, results, type Filters, type Kind, type Region, type Source, type World } from "./model";

// Filters (shadcn/ui): limiting what the assistant searches, reads or returns. The catalog asks for common
// filters as chips, less-used ones grouped, and results that show how they change. Here: chips above the
// results, the rest under More filters; every change says how the count moved; what was left out is listed
// with the reason; when nothing matches, the filter that removed the most is named and can be loosened on its
// own; and a shared post carries its filters, so others can see what was left out and look without them.

export type Key = World["chips"][number];
export type Acts = { onSet: (f: Filters, what: string) => void; onMore: (v: boolean) => void; onShowOut: (v: boolean) => void; onAsk: () => void };

const REGIONS: (Region | "any")[] = ["any", "Europe", "US", "Asia"];

/** One group of toggle chips. */
function Chips<T extends string | number>({ label, items, on, pick }: { label: string; items: { id: T; label: string }[]; on: (id: T) => boolean; pick: (id: T) => void }) {
  const uid = useId();
  return (
    <div className="flex flex-col gap-1">
      <span id={uid} className="text-xs leading-4 text-muted-foreground">{label}</span>
      <div role="group" aria-labelledby={uid} className="flex flex-wrap gap-1.5">
        {items.map((x) => (
          <Button key={String(x.id)} type="button" size="sm" variant={on(x.id) ? "secondary" : "ghost"} aria-pressed={on(x.id)} data-chip={`${label}:${x.id}`} onClick={() => pick(x.id)}>
            {on(x.id) && <Check aria-hidden />}{x.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The control for one filter, wherever it sits. */
function Control({ k, f, a }: { k: Key; f: Filters; a: Acts }) {
  if (k === "since") return <Chips label="Date" items={SINCE} on={(id) => f.since === id} pick={(id) => a.onSet({ ...f, since: id }, SINCE.find((x) => x.id === id)!.label)} />;
  if (k === "kinds")
    return (
      <Chips<Kind> label="Type" items={KINDS} on={(id) => f.kinds.includes(id)} pick={(id) => {
        const on = f.kinds.includes(id);
        a.onSet({ ...f, kinds: on ? f.kinds.filter((x) => x !== id) : KINDS.map((x) => x.id).filter((x) => x === id || f.kinds.includes(x)) }, `${on ? "Without" : "With"} ${KINDS.find((x) => x.id === id)!.label.toLowerCase()}`);
      }} />
    );
  if (k === "region") return <Chips label="Region" items={REGIONS.map((r) => ({ id: r, label: r === "any" ? "Anywhere" : r }))} on={(id) => f.region === id} pick={(id) => a.onSet({ ...f, region: id }, id === "any" ? "Anywhere" : id)} />;
  return <Chips label="Access" items={[{ id: "all", label: "Include paywalled" }, { id: "open", label: "Open access only" }]} on={(id) => (id === "open") === f.open} pick={(id) => a.onSet({ ...f, open: id === "open" }, id === "open" ? "Open access only" : "Include paywalled")} />;
}

const isOn = (k: Key, f: Filters) => (k === "since" ? f.since !== "any" : k === "kinds" ? f.kinds.length < 3 : k === "region" ? f.region !== "any" : f.open);

function Row({ s, why }: { s: Source; why?: string }) {
  return (
    <li data-source={s.id} className="flex flex-col gap-0.5">
      <span className="text-sm leading-5">{s.title}</span>
      <span className="text-xs leading-4 text-muted-foreground">{kindLabel(s.kind)} · {s.year} · {s.region}{s.open ? "" : " · paywalled"}{why && <span className="text-foreground"> · Left out: {why}</span>}</span>
    </li>
  );
}

/** Chat: chips above the results, More filters grouped, the count moving, and what was left out. */
export function FiltersChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const got = results(w.f);
  const out = SOURCES.filter((s) => outBecause(s, w.f));
  const more = (["since", "kinds", "region", "open"] as Key[]).filter((k) => !w.chips.includes(k));
  const moreOn = more.filter((k) => isOn(k, w.f)).length;
  const fix = got.length ? null : loosen(w.f);
  return (
    <div data-pattern="filters" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.asked && <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>}
      <section aria-label="Filters" className="flex flex-col gap-2.5 rounded-xl border p-3">
        {w.chips.map((k) => <Control key={k} k={k} f={w.f} a={a} />)}
        <div className="flex flex-wrap items-center gap-1.5">
          {more.length > 0 && (
            <Button type="button" size="sm" variant="ghost" aria-expanded={w.more} aria-controls={`${uid}-more`} data-action="more" onClick={() => a.onMore(!w.more)}>
              More filters{moreOn ? ` (${moreOn} on)` : ""}<ChevronDown aria-hidden className={w.more ? "rotate-180" : ""} />
            </Button>
          )}
          {describe(w.f) !== "No filters" && <Button type="button" size="sm" variant="ghost" data-action="clear" onClick={() => a.onSet(NONE, "Cleared filters")}><X aria-hidden />Clear filters</Button>}
        </div>
        {w.more && more.length > 0 && (
          <div id={`${uid}-more`} data-more tabIndex={-1} className="flex flex-col gap-2.5 border-t pt-2.5 outline-offset-2">
            {more.map((k) => <Control key={k} k={k} f={w.f} a={a} />)}
          </div>
        )}
      </section>
      {w.asked ? (
        <>
          <section data-results tabIndex={-1} aria-label="Results" className="flex flex-col gap-3 outline-offset-2">
            <p className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
              <span className="font-medium text-foreground">{got.length} of {SOURCES.length} sources</span>· Filters: {describe(w.f)}
              {w.last && <span data-change>· {w.last.what}: {w.last.from} → {w.last.to}</span>}
            </p>
            {got.length ? (
              <ul className="flex flex-col gap-2.5">{got.map((s) => <Row key={s.id} s={s} />)}</ul>
            ) : (
              <div data-empty className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
                <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />Nothing matches {describe(w.f)}.{fix && ` Removing ${fix.label} brings back ${fix.count}.`}</p>
                {fix && <Button type="button" size="sm" variant="outline" className="self-start" data-action="loosen" onClick={() => a.onSet(fix.next, `Removed ${fix.label}`)}>Remove {fix.label}</Button>}
              </div>
            )}
            {out.length > 0 && (
              <div className="flex flex-col gap-2 border-t pt-2">
                <Button type="button" size="sm" variant="ghost" className="self-start" aria-expanded={w.showOut} aria-controls={`${uid}-out`} data-action="show-out" onClick={() => a.onShowOut(!w.showOut)}>
                  Left out by your filters ({out.length})<ChevronDown aria-hidden className={w.showOut ? "rotate-180" : ""} />
                </Button>
                {w.showOut && <ul id={`${uid}-out`} data-out className="flex flex-col gap-2.5">{out.map((s) => <Row key={s.id} s={s} why={outBecause(s, w.f)!} />)}</ul>}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 pl-3">
          <span className="text-sm leading-5">{ASK}</span>
          <Button type="button" size="icon" aria-label="Send" data-action="ask" onClick={a.onAsk}><SendHorizontal aria-hidden /></Button>
        </div>
      )}
    </div>
  );
}

const MAYA: Filters = { ...NONE, since: 2020, kinds: ["study"] };

/** Shared UI: Maya's post carries its filters; Jordan sees what they left out and looks without them. */
export function FiltersShared({ w, onAll }: { w: World; onAll: () => void }) {
  const uid = useId();
  const got = results(MAYA);
  const out = SOURCES.filter((s) => outBecause(s, MAYA));
  return (
    <Card size="sm" data-pattern="filters" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#research</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Maya Chen, via Atlas</span>
          <span className="text-sm leading-5">{got.length} sources on the four-day week:</span>
          <ul className="flex flex-col gap-1.5 pl-1">{got.map((s) => <Row key={s.id} s={s} />)}</ul>
          <span className="text-xs leading-4 text-muted-foreground">Filtered: {describe(MAYA)} · {got.length} of {SOURCES.length}</span>
        </li>
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">@Atlas did this leave out the news pieces?</span></li>
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Atlas</span>
          <span className="text-sm leading-5">Yes. Maya's filters left out {out.length}: {out.filter((s) => s.kind === "news").length} news articles, {out.filter((s) => s.kind === "report").length} reports and {out.filter((s) => s.kind === "study").length} older study.</span>
        </li>
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        {w.shared === "all" ? (
          <div data-all tabIndex={-1} className="flex flex-col gap-2 outline-offset-2">
            <p className="flex items-center gap-1.5 text-xs leading-4"><Check aria-hidden className="size-3.5" />Showing Jordan the {out.length} Maya's filters left out. Her post keeps its filters.</p>
            <ul className="flex flex-col gap-1.5">{out.map((s) => <Row key={s.id} s={s} why={outBecause(s, MAYA)!} />)}</ul>
          </div>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="all" onClick={onAll}>Show me the {out.length} left out</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: which filters are chips, and what new searches start with. */
export function FiltersSettings({ w, onChips, onStart }: { w: World; onChips: (k: Key, on: boolean) => void; onStart: (v: World["start"]) => void }) {
  const uid = useId();
  const NAMES: Record<Key, string> = { since: "Date", kinds: "Type", region: "Region", open: "Access" };
  return (
    <Card size="sm" data-pattern="filters" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Show as chips</p>
        <p className="text-xs leading-4 text-muted-foreground">The rest stay under More filters.</p>
      </div>
      <div className="flex flex-col gap-2">
        {(Object.keys(NAMES) as Key[]).map((k) => (
          <label key={k} htmlFor={`${uid}-${k}`} className="flex cursor-pointer items-center gap-2.5 text-sm leading-5">
            <Checkbox id={`${uid}-${k}`} data-setting={`chip-${k}`} checked={w.chips.includes(k)} onCheckedChange={(v) => onChips(k, v === true)} />{NAMES[k]}
          </label>
        ))}
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <span id={`${uid}-s`} className="text-sm leading-5">New searches start with</span>
        <RadioGroup value={w.start} onValueChange={(v) => onStart(v as World["start"])} aria-labelledby={`${uid}-s`} className="gap-2">
          <label htmlFor={`${uid}-n`} className="flex cursor-pointer items-center gap-2.5 text-sm leading-5"><RadioGroupItem id={`${uid}-n`} value="none" data-setting="start-none" />No filters</label>
          <label htmlFor={`${uid}-l`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-l`} value="last" data-setting="start-last" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">My last filters</span><span className="text-xs leading-4 text-muted-foreground">Now: {describe(w.f)}</span></span></label>
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say what filters left out</span><span className="text-xs leading-4 text-muted-foreground">With the count and the reason for each.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
