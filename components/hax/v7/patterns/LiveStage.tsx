"use client";
import "@/components/hax/v1/tokens.css";
import "@/components/hax/v7/vendor/components/hax/v1/library/kit/kit.css";
import "@/components/hax/v1/library/kit/ds-shadcn.css";
import "@/components/hax/v7/vendor/components/ui/shadcn.css";
import "@/components/hax/v7/ds/material.css";
import { useContext, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { DSContext, DSFonts } from "@/components/hax/v7/vendor/components/hax/v1/library/kit/ds";
import { StageKitContext } from "@/components/hax/v7/patterns/stageKit";

// The frame for a live shadcn/ui preview (issue #16), kept as plain as Claude's and Codex's own
// screens: one row with where it appears (tabs) and the variant (a dropdown), the preview on white,
// and the states as a short list on the right (above the preview on narrow screens). Selection is
// shown in grey, never in colour, and there are no labels in capitals, notes or captions. The row
// and the list are the site's, not the pattern's; each preview keeps the list in step with clicks
// inside the pattern.

export type Choice = { label: string; options: readonly string[]; value: string; onChange: (value: string) => void };

// The kit comes from the page's shadcn / Material switch (stageKit.ts). In Material the same
// pattern components keep their layout; the stage swaps shadcn's tokens for Material 3's roles,
// type and shapes (../ds/material.css), and every icon from ../ds/icons becomes its Material Symbol.

const tab = "h6-tab -mb-px border-b-2 border-transparent px-[2px] pb-[10px] pt-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--text-3)] aria-[selected=true]:border-[var(--link)] aria-[selected=true]:text-[color:var(--text)]";

// where the pattern appears: tabs, as on every pattern page
function Tabs({ c, id, panel }: { c: Choice; id: string; panel: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = c.options.length;
    const k = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (k < 0) return;
    e.preventDefault();
    c.onChange(c.options[k]);
    refs.current[k]?.focus();
  };
  return (
    <div role="tablist" aria-label={c.label} className="flex flex-wrap gap-[20px]">
      {c.options.map((o, i) => (
        <button key={o} ref={(el) => { refs.current[i] = el; }} id={`${id}-tab-${i}`} type="button" role="tab" aria-selected={c.value === o} aria-controls={panel} tabIndex={c.value === o ? 0 : -1} className={tab} onClick={() => c.onChange(o)} onKeyDown={(e) => onKey(e, i)}>{o}</button>
      ))}
    </div>
  );
}

// the variant: a quiet dropdown at the end of the same row
function Variant({ c }: { c: Choice }) {
  return (
    <label className="relative mb-[6px] flex items-center">
      <span className="sr-only">{c.label}</span>
      <select value={c.value} onChange={(e) => c.onChange(e.target.value)} className="h6-field cursor-pointer appearance-none rounded-[8px] bg-transparent py-[4px] pl-[8px] pr-[28px] text-[14px] font-medium leading-[20px] text-[color:var(--text)] hover:bg-[var(--panel)]">
        {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-[8px] size-[14px] text-[color:var(--text-3)]" />
    </label>
  );
}

// the states: a short list; the current one in grey
function States({ c }: { c: Choice }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[6px] lg:col-start-2 lg:row-start-1">
      <span id={id} className="px-[10px] text-[13px] leading-[20px] text-[color:var(--text-3)]">{c.label}</span>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-[2px] lg:flex-col">
        {c.options.map((o) => (
          <button key={o} type="button" aria-pressed={c.value === o} onClick={() => c.onChange(o)} className="h6-side rounded-[8px] px-[10px] py-[6px] text-left text-[14px] leading-[20px] text-[color:var(--text-2)] hover:bg-[var(--panel)] aria-[pressed=true]:bg-[var(--panel)] aria-[pressed=true]:font-medium aria-[pressed=true]:text-[color:var(--text)]">{o}</button>
        ))}
      </div>
    </div>
  );
}

export function LiveStage({ name, places, variant, state, width = 560, announce, children }: { name: string; places?: Choice; variant?: Choice; state: Choice; width?: number; announce?: string; children: ReactNode }) {
  const kit = useContext(StageKitContext);
  const tabsId = useId();
  const panel = useId();
  return (
    <div className="flex flex-col gap-[20px]">
      {(places || variant) && (
        <div className="flex flex-wrap items-end justify-between gap-x-[24px] gap-y-[8px] border-b border-[var(--edge)]">
          {places ? <Tabs c={places} id={tabsId} panel={panel} /> : <span />}
          {variant && <Variant c={variant} />}
        </div>
      )}
      <div className="grid items-start gap-[16px] lg:grid-cols-[minmax(0,1fr)_184px] lg:gap-[32px]">
        <States c={state} />
        <div
          id={panel}
          role={places ? "tabpanel" : undefined}
          aria-labelledby={places ? `${tabsId}-tab-${Math.max(0, places.options.indexOf(places.value))}` : undefined}
          aria-label={places ? undefined : `${name} preview`}
          className="hax-v1 min-w-0 overflow-hidden rounded-[16px] border border-[var(--edge)] bg-white lg:col-start-1 lg:row-start-1"
        >
          <DSContext.Provider value={kit}>
            <div className="hk">
              {/* shadcn's focus ring (ring/50) is too faint on white for WCAG 1.4.11; add a solid
                  outline in the foreground colour on every focused control, as Presence Boundary does */}
              <div data-ds="shadcn" data-kit={kit} className="flex flex-col [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[color:var(--foreground)]">
                <DSFonts ds={kit} />
                <div className="px-4 py-10 sm:px-10 sm:py-12">
                  <div className="mx-auto flex w-full flex-col gap-4" style={{ maxWidth: width }}>{children}</div>
                </div>
                <p aria-live="polite" role="status" className="sr-only">{announce}</p>
              </div>
            </div>
          </DSContext.Provider>
        </div>
      </div>
    </div>
  );
}

// the chat around a pattern, as Claude shows it: the person's message in a light bubble on the
// right, the agent's reply as plain text with no avatar, name or time
export function UserTurn({ children }: { children: ReactNode }) {
  return <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;
}

export function AgentTurn({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-3">{children}</div>;
}
