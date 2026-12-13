"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Lock, RotateCcw, SlidersHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, CREATIVITY, DETAIL, LENGTH, change, draft, labelOf, tension, words, type Params, type World } from "./model";

// Parameters (shadcn/ui): generation settings in plain words. ChatGPT pairs a base style with plain
// characteristics instead of temperature; Claude offers styles and Effort; Codex shows reasoning effort as
// Low / Medium / High; the catalog asks for creativity, length and detail, explaining how each changes the
// result. Here: Length, Detail and Creativity each say what they do; a change says what the rewrite will be
// before it runs; settings that pull against each other are named; each draft is labelled with its
// settings and earlier drafts stay; and a shared draft carries its settings so others can reuse them.
// As in Claude's and ChatGPT's style and effort controls, the settings open from a tune button in the
// prompt box; Adjust on the draft makes one-step rewrites, and drafts page like regenerated answers.

export type Acts = { onSet: (p: Params) => void; onWrite: (p?: Params) => void; onShow: (i: number) => void; onPanel: (v: boolean) => void };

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

const short = (p: Params) => `${LENGTH.find((x) => x.id === p.length)!.label} · ${DETAIL.find((x) => x.id === p.detail)!.label}`;

/** The settings panel, from the tune button in the prompt box: the three settings, any tension between
 *  them, and, once there's a draft, what a rewrite would change and Rewrite with these. */
function TunePanel({ w, a, cur, box }: { w: World; a: Acts; cur: Params | null; box: RefObject<HTMLDivElement | null> }) {
  const t = tension(w.next);
  const pending = cur && !same(cur, w.next);
  return (
    <FlyoutPanel open={w.panel} onOpenChange={a.onPanel} box={box} width={560} label="Settings for this draft"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="tune" aria-label={`Settings: ${labelOf(w.next)}. Change`} className={toolClass}><SlidersHorizontal aria-hidden />{short(w.next)}<ChevronDown aria-hidden /></Button>}>
      <div data-settings className="flex flex-col gap-3">
        <p className="text-xs leading-4 text-muted-foreground">{cur ? "For the next rewrite. Drafts already written keep theirs." : "For the first draft."}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Setting k="length" label="Length" items={LENGTH} value={w.next.length} pick={(v) => a.onSet({ ...w.next, length: v })} />
          <Setting k="detail" label="Detail" items={DETAIL} value={w.next.detail} pick={(v) => a.onSet({ ...w.next, detail: v })} />
          <Setting k="creativity" label="Creativity" items={CREATIVITY} value={w.next.creativity} pick={(v) => a.onSet({ ...w.next, creativity: v })} />
        </div>
        {t && <p data-tension className="flex items-start gap-1.5 border-t pt-2.5 text-xs leading-4"><CircleAlert aria-hidden className="size-3.5 shrink-0" />{t}</p>}
        {pending && (
          <div data-pending className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5">
            <span className="text-xs leading-4">The rewrite: {change(cur, w.next)}.</span>
            <Button type="button" size="sm" data-action="rewrite" onClick={() => a.onWrite()}>Rewrite with these</Button>
          </div>
        )}
      </div>
    </FlyoutPanel>
  );
}

/** One step on one setting, for the Adjust menu. */
const nudges = (p: Params): { id: string; label: string; next: Params }[] => {
  const step = <T,>(list: { id: T }[], v: T, d: number) => list[list.findIndex((x) => x.id === v) + d]?.id;
  const out: { id: string; label: string; next: Params }[] = [];
  const s = step(LENGTH, p.length, -1), l = step(LENGTH, p.length, 1);
  const less = step(DETAIL, p.detail, -1), more = step(DETAIL, p.detail, 1);
  const tame = step(CREATIVITY, p.creativity, -1), wild = step(CREATIVITY, p.creativity, 1);
  if (s) out.push({ id: "shorter", label: "Shorter", next: { ...p, length: s } });
  if (l) out.push({ id: "longer", label: "Longer", next: { ...p, length: l } });
  if (more) out.push({ id: "more-detail", label: "More detail", next: { ...p, detail: more } });
  if (less) out.push({ id: "less-detail", label: "Less detail", next: { ...p, detail: less } });
  if (tame) out.push({ id: "plainer", label: "Plainer", next: { ...p, creativity: tame } });
  if (wild) out.push({ id: "livelier", label: "Livelier", next: { ...p, creativity: wild } });
  return out;
};

/** Adjust, on the draft, as ChatGPT's and Claude's quick edits: one step on one setting, saying what the
 *  rewrite will change. The draft is kept. */
function AdjustMenu({ cur, a }: { cur: Params; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={300} label="Adjust this draft" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="adjust" className={toolClass}><RotateCcw aria-hidden />Adjust<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="text-xs font-normal leading-4 text-muted-foreground">Writes a new draft. This one is kept.</DropdownMenuLabel>
      {nudges(cur).map((n) => (
        <DropdownMenuItem key={n.id} data-adjust={n.id} className="items-start py-1.5" onSelect={() => a.onWrite(n.next)}>
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{n.label}</span><span className="text-xs leading-4 text-muted-foreground">{change(cur, n.next)}</span></span>
        </DropdownMenuItem>
      ))}
    </FlyoutMenu>
  );
}

/** Chat: the draft labelled with the settings that made it, earlier drafts a step away, Adjust on the
 *  draft, and the settings in the prompt box. */
export function ParamsChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const cur = w.versions[w.shown] ?? null;
  const d = cur && draft(cur);
  const pending = cur && !same(cur, w.next);
  const n = w.versions.length;
  return (
    <div data-pattern="parameters" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={460}
        composer={cur ? (
          <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" tools={<TunePanel w={w} a={a} cur={cur} box={box} />}
            note={pending && !w.panel ? (
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Settings changed. The rewrite: {change(cur, w.next)}.</span>
                <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs" data-action="rewrite-note" onClick={() => a.onWrite()}>Rewrite with these</Button>
              </span>
            ) : undefined} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={() => a.onWrite()} tools={<TunePanel w={w} a={a} cur={null} box={box} />}
            note={<span data-plan>Atlas will write about {words(w.next)} words: {labelOf(w.next)}.</span>} />
        )}>
        {cur && d ? (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <article data-draft tabIndex={-1} aria-label={`Draft ${w.shown + 1} of ${n}`} className="flex flex-col gap-2 outline-offset-2">
              <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Draft {w.shown + 1}</Badge>{labelOf(cur)} · {words(cur)} words</span>
              <p className="text-sm leading-6">{d.text}</p>
              {d.specs.length > 0 && <ul className="list-disc pl-5 text-sm leading-6">{d.specs.map((s) => <li key={s}>{s}</li>)}</ul>}
              <div className="flex flex-wrap items-center gap-1">
                {n > 1 && (
                  <span role="group" aria-label="Drafts" className="flex items-center text-xs leading-4 text-muted-foreground">
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Earlier draft" data-version-nav="prev" disabled={w.shown === 0} onClick={() => a.onShow(w.shown - 1)}><ChevronLeft aria-hidden /></Button>
                    <span data-version-count>{w.shown + 1} / {n}</span>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Later draft" data-version-nav="next" disabled={w.shown === n - 1} onClick={() => a.onShow(w.shown + 1)}><ChevronRight aria-hidden /></Button>
                  </span>
                )}
                <AdjustMenu cur={cur} a={a} />
              </div>
            </article>
          </>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">What should I write?</p>
        )}
      </ChatShell>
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
