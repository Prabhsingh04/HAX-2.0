"use client";
import { useId } from "react";
import { Check, CircleAlert, Lock, RotateCcw, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, CREATIVITY, DETAIL, LENGTH, change, draft, labelOf, tension, words, type Params, type World } from "./model";

// Parameters (shadcn/ui): generation settings in plain words. ChatGPT pairs a base style with plain
// characteristics instead of temperature; Claude offers styles and Effort; Codex shows reasoning effort as
// Low / Medium / High; the catalog asks for creativity, length and detail, explaining how each changes the
// result. Here: Length, Detail and Creativity each say what they do; a change says what the rewrite will be
// before it runs; settings that pull against each other are named; each draft is labelled with its
// settings and earlier drafts stay; and a shared draft carries its settings so others can reuse them.

export type Acts = { onSet: (p: Params) => void; onWrite: () => void; onShow: (i: number) => void };

const same = (a: Params, b: Params) => a.length === b.length && a.detail === b.detail && a.creativity === b.creativity;

/** One setting: a radio row per choice, each saying what it does. */
function Setting<T extends string>({ label, items, value, pick, k }: { label: string; items: { id: T; label: string; does: string }[]; value: T; pick: (v: T) => void; k: string }) {
  const uid = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={uid} className="text-xs font-medium leading-4">{label}</span>
      <RadioGroup value={value} onValueChange={(v) => pick(v as T)} aria-labelledby={uid} className="gap-1.5">
        {items.map((x) => (
          <label key={x.id} htmlFor={`${uid}-${x.id}`} className="flex cursor-pointer items-start gap-2">
            <RadioGroupItem id={`${uid}-${x.id}`} value={x.id} data-param={`${k}:${x.id}`} className="mt-0.5" />
            <span className="flex flex-col"><span className="text-sm leading-5">{x.label}</span><span className="text-xs leading-4 text-muted-foreground">{x.does}</span></span>
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}

/** The three settings, plus what a rewrite would change and any tension between them. */
function Controls({ w, a, cur }: { w: World; a: Acts; cur: Params | null }) {
  const t = tension(w.next);
  const pending = cur && !same(cur, w.next);
  return (
    <section aria-label="Settings for this draft" className="flex flex-col gap-3 rounded-xl border p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Setting k="length" label="Length" items={LENGTH} value={w.next.length} pick={(v) => a.onSet({ ...w.next, length: v })} />
        <Setting k="detail" label="Detail" items={DETAIL} value={w.next.detail} pick={(v) => a.onSet({ ...w.next, detail: v })} />
        <Setting k="creativity" label="Creativity" items={CREATIVITY} value={w.next.creativity} pick={(v) => a.onSet({ ...w.next, creativity: v })} />
      </div>
      {t && <p data-tension className="flex items-start gap-1.5 border-t pt-2.5 text-xs leading-4"><CircleAlert aria-hidden className="size-3.5 shrink-0" />{t}</p>}
      {pending && (
        <div data-pending className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5">
          <span className="text-xs leading-4">The rewrite: {change(cur, w.next)}.</span>
          <Button type="button" size="sm" data-action="rewrite" onClick={a.onWrite}>Rewrite with these</Button>
        </div>
      )}
    </section>
  );
}

/** Chat: the settings, the draft labelled with the settings that made it, and earlier drafts kept. */
export function ParamsChat({ w, a }: { w: World; a: Acts }) {
  const cur = w.versions[w.shown] ?? null;
  const d = cur && draft(cur);
  return (
    <div data-pattern="parameters" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {cur && d ? (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
          <article data-draft tabIndex={-1} aria-label={`Draft ${w.shown + 1}`} className="flex flex-col gap-2 outline-offset-2">
            <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Draft {w.shown + 1}</Badge>{labelOf(cur)} · {words(cur)} words</span>
            <p className="text-sm leading-6">{d.text}</p>
            {d.specs.length > 0 && <ul className="list-disc pl-5 text-sm leading-6">{d.specs.map((s) => <li key={s}>{s}</li>)}</ul>}
            {w.versions.length > 1 && (
              <div role="group" aria-label="Drafts" className="flex flex-wrap gap-1.5">
                {w.versions.map((v, i) => (
                  <Button key={i} type="button" size="sm" variant={i === w.shown ? "secondary" : "ghost"} aria-pressed={i === w.shown} data-version={i} onClick={() => a.onShow(i)}>
                    {i === w.shown ? <Check aria-hidden /> : <RotateCcw aria-hidden />}Draft {i + 1}
                  </Button>
                ))}
              </div>
            )}
          </article>
          <Controls w={w} a={a} cur={cur} />
        </>
      ) : (
        <>
          <Controls w={w} a={a} cur={null} />
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 pl-3">
            <span className="text-sm leading-5">{ASK}</span>
            <Button type="button" size="icon" aria-label="Send" data-action="send" onClick={a.onWrite}><SendHorizontal aria-hidden /></Button>
          </div>
        </>
      )}
    </div>
  );
}

const MAYA: Params = { length: "long", detail: "every", creativity: "facts" };

/** Shared UI: Maya's draft carries its settings; Jordan reuses them for his own product. */
export function ParamsShared({ w, onUse }: { w: World; onUse: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="parameters" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#product-pages</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />5 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Maya Chen, via Atlas</span>
          <span className="text-sm leading-5">{draft(MAYA).text}</span>
          <span className="text-xs leading-4 text-muted-foreground">Made with {labelOf(MAYA)}</span>
        </li>
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">This is the format we want. Can I get the same for the Aero chair?</span></li>
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        {w.shared === "used" ? (
          <p data-used tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Jordan's next draft starts with {labelOf(MAYA)}. Maya's settings don't change.</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="use" onClick={onUse}>Use Maya's settings for my draft</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: what new drafts start with, and remembering the last settings. */
export function ParamsSettings({ w, onDef, onRemember }: { w: World; onDef: (p: Params) => void; onRemember: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="parameters" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">New drafts start with</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Setting k="def-length" label="Length" items={LENGTH} value={w.def.length} pick={(v) => onDef({ ...w.def, length: v })} />
        <Setting k="def-detail" label="Detail" items={DETAIL} value={w.def.detail} pick={(v) => onDef({ ...w.def, detail: v })} />
        <Setting k="def-creativity" label="Creativity" items={CREATIVITY} value={w.def.creativity} pick={(v) => onDef({ ...w.def, creativity: v })} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-r`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Start from my last settings instead</span><span className="text-xs leading-4 text-muted-foreground">{w.remember ? "On: the next draft uses whatever you used last." : "Off: every draft starts from the defaults above."}</span></label>
        <Switch id={`${uid}-r`} data-setting="remember" checked={w.remember} onCheckedChange={onRemember} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Label each draft with its settings</span><span className="text-xs leading-4 text-muted-foreground">So anyone can see, and reuse, how it was made.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
