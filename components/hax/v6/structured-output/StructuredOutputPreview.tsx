"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { StructuredOutputChat, StructuredOutputSettings, StructuredOutputShared, type Acts } from "./StructuredOutput";
import { CSV_NAME, JSON_NAME, MISSING, ROWS, SCHEMA, SCHEMA_LABEL, SOURCE, START, formatLabel, missingCount, records, type World } from "./model";

// Structured Output's live preview on v6 (shadcn/ui). Chat: the person asks for January's renewals as a
// table for the board deck and as JSON for the tracker; the format and the schema sit in a flyout in
// the prompt box. The answer draws the table (Copy as table / Markdown, Download CSV on the table
// itself) and a JSON block labelled json · renewals-tracker v2 with Copy and Open; Open puts the whole
// file in a panel, as Claude's artifacts and ChatGPT's canvas do. Kestrel's owner isn't in the export,
// so it is Missing (null), says why, and a person can fill it in. Shared UI: #renewals with the CSV,
// where Kestrel's account manager fills the gap. Settings panel: the default format, how tables copy,
// and that a missing value is never guessed. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Answered", "Value filled in", "Open in panel", "Copied and saved"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.sent ? "Asking" : w.panel ? "Open in panel" : w.copied || w.exported ? "Copied and saved" : w.filled ? "Value filled in" : "Answered";

export function StructuredOutputPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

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

  const chip = (s: State) => {
    const base: World = { ...START, format: w.format, schema: w.schema, settings: w.settings, shared: w.shared };
    if (s === "Asking") setW(base);
    else if (s === "Answered") setW({ ...base, sent: true });
    else if (s === "Value filled in") setW({ ...base, sent: true, filled: "Jordan Lee" });
    else if (s === "Open in panel") setW({ ...base, sent: true, panel: true });
    else setW({ ...base, sent: true, copied: "table", exported: true });
  };

  const a: Acts = {
    onFormat: (f) => { set({ format: f }); setAnnounce(w.sent ? `Showing the result as ${formatLabel(f)}.` : `Format: ${formatLabel(f)}.`); },
    onSchema: (v) => { set({ schema: v }); setAnnounce(v ? `Checking against ${SCHEMA_LABEL}.` : "No schema: Atlas picks the columns."); },
    onSend: () => {
      want.current = "[data-answer]";
      set({ sent: true });
      setAnnounce(`Atlas answered with ${ROWS.length} renewals${w.schema ? `, matching ${SCHEMA_LABEL}` : ""}. 1 value is missing.`);
    },
    onFill: (n) => { want.current = "[data-filled]"; set({ filled: n }); setAnnounce(`${MISSING.account}'s owner is now ${n}, marked as added by you. The JSON shows it too.`); },
    onCopy: (what) => {
      set({ copied: what });
      setAnnounce(what === "json" ? `Copied ${ROWS.length} records as JSON.` : what === "markdown" ? `Copied ${ROWS.length} rows as Markdown.` : `Copied ${ROWS.length} rows as a table.`);
    },
    onExport: () => { set({ exported: true }); setAnnounce(`Saved ${CSV_NAME}.`); },
    onPanel: (v) => {
      want.current = v ? "[data-panel-title]" : "[data-action=open]";
      set({ panel: v });
      setAnnounce(v ? `Opened ${JSON_NAME} in the panel.` : "Panel closed.");
    },
  };

  const signal = {
    type: "structured-output",
    request: { asked: w.sent, format: w.format, source: SOURCE },
    schema: w.schema ? { name: SCHEMA.name, version: SCHEMA.version, fields: SCHEMA.fields, valid: w.sent ? true : null } : null,
    result: w.sent ? {
      records: ROWS.length,
      missing: missingCount(w.filled) ? [{ record: MISSING.account, field: MISSING.field, value: null, reason: `not in ${SOURCE}` }] : [],
      filled_by_person: w.filled ? [{ record: MISSING.account, field: MISSING.field, value: w.filled, by: "you" }] : [],
      data: records(w.filled),
    } : null,
    view: { panel_open: w.panel, copied: w.copied, exported: w.exported ? CSV_NAME : null },
    settings: { default_format: w.settings.format, copy_tables_as: w.settings.copyAs, missing_values: "left empty (null) and marked; never guessed" },
    shared: { channel: "#renewals", viewer: "Jordan Lee", owner_filled: w.shared.filled, downloaded: w.shared.downloaded },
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
        {place === "Chat" && <StructuredOutputChat w={w} a={a} />}
        {place === "Shared UI" && (
          <StructuredOutputShared w={w}
            onFill={() => { want.current = "[data-shared-filled]"; set({ shared: { ...w.shared, filled: true } }); setAnnounce(`You're now ${MISSING.account}'s owner in the table.`); }}
            onDownload={() => { set({ shared: { ...w.shared, downloaded: true } }); setAnnounce(`Downloaded ${CSV_NAME}.`); }} />
        )}
        {place === "Settings panel" && (
          <StructuredOutputSettings w={w}
            onFormat={(f) => { set({ settings: { ...w.settings, format: f } }); setAnnounce(f === "ask" ? "Atlas will ask which format each time." : `Lists start as ${formatLabel(f)}.`); }}
            onCopyAs={(c) => set({ settings: { ...w.settings, copyAs: c } })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="structured-output" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
