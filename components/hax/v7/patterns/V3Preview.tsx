"use client";
import "@/components/hax/v1/tokens.css";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { KIT } from "@/components/hax/v7/vendor/components/hax/v1/library/kit";
import { DSContext, DSFonts } from "@/components/hax/v7/vendor/components/hax/v1/library/kit/ds";
import { defaults, type Props } from "@/components/hax/v7/vendor/components/hax/v1/library/kit/ui";
import type { V3Spec } from "@/components/hax/v7/patterns/v3specs";

// v3's live component inside a v6 pattern page (see v3specs.ts).
const tab = "h6-tab -mb-px border-b-2 border-transparent px-[2px] pb-[10px] pt-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--text-3)] aria-[selected=true]:border-[var(--link)] aria-[selected=true]:text-[color:var(--text)]";
const label = "font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase leading-[16px] tracking-[0.96px] text-[color:var(--text-3)]";

// scales the component down when the column is narrower than it (phones), as v3's stage does
function Fit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ s: 1, h: 0 });
  useLayoutEffect(() => {
    const a = outer.current, b = inner.current;
    if (!a || !b) return;
    const measure = () => {
      const s = Math.min(1, a.clientWidth / Math.max(1, b.offsetWidth));
      setFit((f) => (Math.abs(f.s - s) < 0.005 && Math.abs(f.h - b.offsetHeight * s) < 1 ? f : { s, h: b.offsetHeight * s }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(a); ro.observe(b); measure();
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className="flex w-full justify-center" style={fit.s < 1 ? { height: fit.h } : undefined}>
      <div ref={inner} className="w-max shrink-0" style={fit.s < 1 ? { transform: `scale(${fit.s})`, transformOrigin: "top center" } : undefined}>{children}</div>
    </div>
  );
}

export function V3Preview({ name, spec }: { name: string; spec: V3Spec }) {
  const e = KIT[spec.component];
  const [p, setP] = useState(0);
  if (!e) return null;
  const o: Props = { ...defaults(e.opts), ...spec.places[p].set };
  return (
    <div className="flex flex-col gap-[20px]">
      <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px] border-b border-[var(--edge)]">
        <span className={`${label} pb-[12px]`}>Appears in</span>
        <div role="tablist" aria-label="Appears in" className="flex flex-wrap gap-[20px]">
          {spec.places.map((x, k) => <button key={x.label} type="button" role="tab" aria-selected={p === k} className={tab} onClick={() => setP(k)}>{x.label}</button>)}
        </div>
      </div>
      <div className="hax-v1 overflow-hidden rounded-[20px] border border-[var(--edge-2)] bg-white" role="img" aria-label={`${name} preview: ${spec.places[p].label}`}>
        <DSContext.Provider value="shadcn">
          <div className="hk">
            <div className="hk-stage hk-page !min-h-0 px-[24px] py-[48px]" data-ds="shadcn">
              <DSFonts ds="shadcn" />
              <Fit><e.C o={o} /></Fit>
            </div>
          </div>
        </DSContext.Provider>
      </div>
      {e.refs.length > 0 && <p className="text-[13px] leading-[20px] text-[color:var(--text-3)]">Studied: {e.refs.join(" · ")}</p>}
    </div>
  );
}
