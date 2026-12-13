"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ConfidenceChat, ConfidenceSettings, ConfidenceShared, type Acts } from "./ConfidenceIndicators";
import { ALL, AT, BASIS, CHECK_MS, CLAIMS, KIND, START, claimOf, type ClaimId, type World } from "./model";

// Confidence Indicators' live preview on v6 (shadcn/ui). Chat: Atlas's brief on Northwind, where
// sourced claims carry a source chip and four claims are quietly underlined: old data, an estimate,
// no source, and sources that disagree. Each opens to why, in plain words, with Check this; checking
// strikes through what changed and says where the new wording came from. Under the answer: what it
// was based on (and that it didn't search the web), "N to check" with Check all, and the standing
// "can make mistakes" note under the prompt box. Shared UI: the brief in #deals, markers kept. Settings
// panel: mark or check first, the underline, the basis line; never a percentage. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Answered", "Why open", "Checking", "Checked", "All checked", "Checked first"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.before ? "Checked first" : w.checking.length ? "Checking" : w.checked.length === ALL.length ? "All checked" : w.checked.length ? "Checked" : w.reason ? "Why open" : "Answered";

export function ConfidenceIndicatorsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));
  const single = useRef(false); // one claim checked from its own flyout: focus goes back to that claim
  const byUser = useRef(false); // checks started by the person (not by a state chip) move focus when done

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // checks run one at a time, a search or a re-read each
  useEffect(() => {
    const id = w.checking[0];
    if (!id) return;
    const t = window.setTimeout(() => {
      const checking = w.checking.slice(1), checked = [...w.checked, id];
      if (!checking.length) {
        const c = claimOf(id);
        const changed = CLAIMS.filter((k) => checked.includes(k.id) && k.after).length;
        if (byUser.current) want.current = single.current ? `[data-claim=${id}]` : "[data-answer]";
        byUser.current = false;
        setAnnounce(single.current ? `Checked. ${c.after ? `Changed to: ${c.after}.` : "Unchanged."} ${c.found}` : `Checked ${checked.length} of ${ALL.length} claims. ${changed} changed; the earlier wording is struck through.`);
      }
      setW((x) => ({ ...x, checking, checked }));
    }, CHECK_MS);
    return () => window.clearTimeout(t);
  }, [w.checking, w.checked]);

  // the shared copy's check
  useEffect(() => {
    if (!w.shared.checking) return;
    const t = window.setTimeout(() => {
      want.current = "[data-row=seats]";
      setW((x) => ({ ...x, shared: { checking: false, checked: true } }));
      setAnnounce(`Checked. ${claimOf("seats").found} The channel sees the new figure.`);
    }, CHECK_MS);
    return () => window.clearTimeout(t);
  }, [w.shared.checking]);

  const chip = (s: State) => {
    byUser.current = false;
    single.current = false;
    const base: World = { ...START, mark: w.mark, basisLine: w.basisLine };
    if (s === "Answered") setW(base);
    else if (s === "Why open") setW({ ...base, mark: true, reason: "rival" });
    else if (s === "Checking") setW({ ...base, checking: ["rival"] });
    else if (s === "Checked") setW({ ...base, checked: ["rival"] });
    else if (s === "All checked") setW({ ...base, checked: [...ALL], basis: base.basisLine });
    else setW({ ...base, before: true });
  };

  const a: Acts = {
    onReason: (id) => set({ reason: id }),
    onList: (v) => set({ list: v }),
    onBasis: (v) => set({ basis: v }),
    onCheck: (ids) => {
      byUser.current = true;
      single.current = ids.length === 1 && w.reason === ids[0] && !w.checking.length;
      // the flyout that started it closes; focus waits on the answer until the check is done
      if (!single.current) want.current = "[data-answer]";
      setW((x) => ({ ...x, reason: null, list: false, checking: [...x.checking, ...ids.filter((i) => !x.checking.includes(i) && !x.checked.includes(i))] }));
      setAnnounce(ids.length === 1 ? claimOf(ids[0]).checking : `Checking ${ids.length} claims, one at a time.`);
    },
  };

  const status = (id: ClaimId) =>
    w.before || w.checked.includes(id) ? (claimOf(id).after ? "checked_changed" : "checked_unchanged") : w.checking.includes(id) ? "checking" : "needs_check";
  const signal = {
    type: "confidence_indicators",
    answer: { at: AT, score: "none: reasons in words, never a percentage", note_under_prompt_box: "Atlas can make mistakes. Check important info.", checked_before_answering: w.before },
    sourced_claims: [
      { text: "Northwind renews on 14 Feb for €180k a year", source: "Salesforce" },
      { text: "Dana Ito said they'd rather sign for one year", source: "Call notes · 4 Dec" },
    ],
    claims_to_check: CLAIMS.map((c) => {
      const s = status(c.id);
      const done = s.startsWith("checked");
      return {
        id: c.id, reason: c.kind, label: KIND[c.kind].label, why: c.why, status: s,
        text: done && c.after ? c.after : c.text, was: done && c.after ? c.text : null,
        found: done ? c.found : null, source: done ? c.source : null,
      };
    }),
    based_on: [
      ...BASIS.map((b) => ({ read: b.what, as_of: b.by && status(b.by).startsWith("checked") ? b.fresh : b.when })),
      { web_search: status("rival").startsWith("checked") ? "brightwave.com/pricing" : "not run" },
    ],
    settings: { when_a_claim_needs_checking: w.before ? "check before answering" : "mark it", underline: w.mark, say_what_it_was_based_on: w.basisLine, percentage: "never" },
    shared: { channel: "#deals", shared_by: "Maya Chen", markers_kept: true, seats: w.shared.checked ? "checked by Jordan Lee at 10:21" : w.shared.checking ? "checking" : "needs_check (old data)" },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ConfidenceChat w={w} a={a} />}
        {place === "Shared UI" && (
          <ConfidenceShared w={w} onCheck={() => { set({ shared: { checking: true, checked: false } }); setAnnounce(claimOf("seats").checking); }} />
        )}
        {place === "Settings panel" && (
          <ConfidenceSettings w={w}
            onMark={(v) => set({ mark: v, reason: null })}
            onBefore={(v) => { set({ before: v, checking: [], reason: null, list: false }); setAnnounce(v ? "Atlas will check claims before answering. Answers take longer." : "Atlas will mark claims to check and answer straight away."); }}
            onBasisLine={(v) => set({ basisLine: v, basis: v && w.basis })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="confidence-indicators" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
