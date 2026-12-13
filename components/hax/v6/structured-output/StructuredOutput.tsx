"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { AppWindow, Check, ChevronDown, CircleAlert, Copy, Download, FileCode, FileText, Lock, ShieldCheck, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK, CSV_NAME, FORMATS, INTRO, JSON_NAME, MISSING, ROWS, SCHEMA, SCHEMA_LABEL, SOURCE, TOTAL,
  eur, formatLabel, jsonText, missingCount, ownerOf, records, type Format, type Row, type World,
} from "./model";

// Structured Output (shadcn/ui): a result meant to be reused, not just read. As in Claude, ChatGPT and
// Codex: the format and the schema are picked in the prompt box (a flyout, like the model menu); a
// table is drawn in the answer with Copy and Download on the table itself; JSON comes in a block
// labelled with its language and schema, with Copy, and opens in a panel when it's long (Claude's
// artifacts, ChatGPT's canvas); and the result is checked against the schema the person chose (the
// API's json_schema, Codex's --output-schema): a value the source doesn't have is left empty (null),
// shown as Missing with the reason, and can be filled in by a person. Nothing is made up.

export type Acts = {
  onFormat: (f: Format) => void; onSchema: (v: boolean) => void; onSend: () => void;
  onFill: (name: string) => void; onCopy: (what: "table" | "markdown" | "json") => void;
  onExport: () => void; onPanel: (v: boolean) => void;
};

const RISK: Record<Row["risk"], string> = { high: "High", medium: "Medium", low: "Low" };
const head = "flex items-center gap-1.5 border-b px-3 py-1.5 text-xs leading-4 text-muted-foreground";

/** The prompt box's format flyout: what shape the result takes, and the schema it is checked against. */
function FormatMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={320} side="bottom" flip={false} className="max-h-none" label="Result format"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="format" className={toolClass}><FileCode aria-hidden />{formatLabel(w.format)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Format</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.format} onValueChange={(v) => a.onFormat(v as Format)}>
        {FORMATS.map((f) => (
          <DropdownMenuRadioItem key={f.id} value={f.id} data-format={f.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{f.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{f.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Check against</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.schema ? "schema" : "none"} onValueChange={(v) => a.onSchema(v === "schema")}>
        <DropdownMenuRadioItem value="schema" data-schema="on" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>{SCHEMA_LABEL}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Saved by you · {SCHEMA.fields.length} fields: {SCHEMA.fields.join(", ")}</span></span>
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="none" data-schema="off" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>No schema</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Atlas picks the columns.</span></span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** A value the source doesn't have: Missing, why, and a way for a person to fill it in. */
function MissingCell({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const uid = useId();
  if (w.filled) return <span data-filled tabIndex={-1} className="flex flex-col outline-offset-2"><span>{w.filled}</span><span className="text-xs leading-4 text-muted-foreground">added by you</span></span>;
  return (
    <FlyoutPanel open={open} onOpenChange={setOpen} side="bottom" width={300} label={`${MISSING.account}'s owner is missing`} returnFocus={false}
      trigger={<Button type="button" size="xs" variant="outline" data-missing className="border-dashed text-muted-foreground"><CircleAlert aria-hidden />Missing</Button>}>
      <form className="flex flex-col gap-2.5" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { setOpen(false); a.onFill(name.trim()); } }}>
        <p className="text-sm leading-5">{MISSING.why}</p>
        <label htmlFor={`${uid}-o`} className="text-xs leading-4 text-muted-foreground">Who owns {MISSING.account}?</label>
        <Input id={`${uid}-o`} data-fill-input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        <div className="flex flex-wrap gap-1.5">
          <Button type="submit" size="sm" data-action="fill" disabled={!name.trim()}>Fill in</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Leave empty</Button>
        </div>
      </form>
    </FlyoutPanel>
  );
}

/** The table, with Copy and Download on the table itself, as ChatGPT and Claude draw them. */
function TableBlock({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <div data-block="table" className="flex flex-col overflow-hidden rounded-xl border">
      <div className={head}>
        <FileText aria-hidden className="size-3.5" />Table · {ROWS.length} rows · {eur(TOTAL)} in all
        <span className="ml-auto">
          <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={260} label="Copy or download the table"
            trigger={<Button type="button" size="xs" variant="ghost" data-action="table-copy" className={toolClass}><Copy aria-hidden />Copy<ChevronDown aria-hidden /></Button>}>
            <DropdownMenuItem data-copy="table" className="items-start py-1.5" onSelect={() => a.onCopy("table")}>
              <Copy aria-hidden className="mt-0.5" /><span className="flex flex-col gap-0.5"><span>Copy as table</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Pastes into Sheets, Excel or Docs as rows and columns.</span></span>
            </DropdownMenuItem>
            <DropdownMenuItem data-copy="markdown" className="items-start py-1.5" onSelect={() => a.onCopy("markdown")}>
              <FileCode aria-hidden className="mt-0.5" /><span className="flex flex-col gap-0.5"><span>Copy as Markdown</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">For a README, an issue or a chat.</span></span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-export="csv" onSelect={() => a.onExport()}><Download aria-hidden />Download {CSV_NAME}</DropdownMenuItem>
          </FlyoutMenu>
        </span>
      </div>
      <Table data-table aria-label="January renewals">
        <TableHeader>
          <TableRow><TableHead>Account</TableHead><TableHead className="text-right">ARR</TableHead><TableHead>Renews</TableHead><TableHead>Owner</TableHead><TableHead>Risk</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {ROWS.map((r) => (
            <TableRow key={r.account}>
              <TableCell className="font-medium">{r.account}</TableCell>
              <TableCell className="text-right tabular-nums">{eur(r.arr)}</TableCell>
              <TableCell className="tabular-nums">{r.renewsLabel}</TableCell>
              <TableCell>{r.owner ?? <MissingCell w={w} a={a} />}</TableCell>
              <TableCell>{RISK[r.risk]}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** JSON in a block labelled with its language and schema, with Copy, and Open for the whole thing. */
function JsonBlock({ w, a }: { w: World; a: Acts }) {
  const copied = w.copied === "json";
  return (
    <div data-block="json" className="flex flex-col overflow-hidden rounded-xl border">
      <div className={head}>
        <FileCode aria-hidden className="size-3.5" /><span className="font-mono">json</span>{w.schema && <> · {SCHEMA_LABEL}</>}
        <span className="ml-auto flex items-center gap-0.5">
          <Button type="button" size="xs" variant="ghost" data-action="json-copy" className={toolClass} onClick={() => a.onCopy("json")}>{copied ? <><Check aria-hidden />Copied</> : <><Copy aria-hidden />Copy</>}</Button>
          <Button type="button" size="xs" variant="ghost" data-action="open" className={toolClass} onClick={() => a.onPanel(true)}><AppWindow aria-hidden />Open</Button>
        </span>
      </div>
      <pre aria-label={`${JSON_NAME}, the first 2 of ${ROWS.length} records`} tabIndex={0} className="max-h-56 overflow-auto bg-muted/40 p-3 font-mono text-xs leading-5">{jsonText(w.filled, 2).replace(/\n\]$/, ",\n  …\n]")}</pre>
      <p className="border-t px-3 py-1.5 text-xs leading-4 text-muted-foreground">{ROWS.length - 2} more records. Open shows all {ROWS.length}.</p>
    </div>
  );
}

/** One line under the result: does it match the schema, and what's missing. */
function SchemaLine({ w }: { w: World }) {
  const n = missingCount(w.filled);
  if (!w.schema) return <p data-schema-line className="text-xs leading-4 text-muted-foreground">No schema chosen: Atlas picked the columns.</p>;
  return (
    <p data-schema-line className="flex items-start gap-1.5 text-xs leading-4">
      {n ? <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" /> : <ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" />}
      <span>Matches {SCHEMA_LABEL}: {ROWS.length} records, {SCHEMA.fields.length} fields each. {n ? `1 value missing: ${MISSING.account}'s ${MISSING.field} is empty (null), not guessed.` : `Nothing missing${w.filled ? `; ${MISSING.account}'s owner was filled in by you` : ""}.`}</span>
    </p>
  );
}

/** What Copy or Download just did, in words (focus stays where it was). */
function DoneLine({ w }: { w: World }) {
  const lines: string[] = [];
  if (w.copied === "table") lines.push(`Copied ${ROWS.length} rows as a table. They paste into Sheets, Excel or Docs as rows and columns.`);
  if (w.copied === "markdown") lines.push(`Copied ${ROWS.length} rows as Markdown.`);
  if (w.copied === "json") lines.push(`Copied ${ROWS.length} records as JSON${w.schema ? `, in ${SCHEMA_LABEL}` : ""}.`);
  if (w.exported) lines.push(`Saved ${CSV_NAME}: ${ROWS.length} rows, ${SCHEMA.fields.length} columns.${missingCount(w.filled) ? ` ${MISSING.account}'s owner is empty.` : ""}`);
  if (!lines.length) return null;
  return <div data-done tabIndex={-1} className="flex flex-col gap-1 outline-offset-2">{lines.map((l) => <p key={l} className="flex items-start gap-1.5 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" />{l}</p>)}</div>;
}

/** The JSON open beside the chat (Claude's artifact, ChatGPT's canvas); on a narrow screen it takes the whole view. */
function JsonPanel({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <section data-panel aria-labelledby={`${uid}-t`} className="flex min-h-[480px] flex-col overflow-hidden rounded-xl border">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <FileCode aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} data-panel-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{JSON_NAME}</h3>
        <Badge variant="outline" className="font-mono font-normal">JSON</Badge>
        <span className="ml-auto flex items-center gap-0.5">
          <Button type="button" size="xs" variant="ghost" className={toolClass} data-action="panel-copy" onClick={() => a.onCopy("json")}>{w.copied === "json" ? <><Check aria-hidden />Copied</> : <><Copy aria-hidden />Copy</>}</Button>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Close the panel" data-action="close-panel" onClick={() => a.onPanel(false)}><X aria-hidden /></Button>
        </span>
      </div>
      <p className="border-b px-3 py-1.5 text-xs leading-4 text-muted-foreground">{ROWS.length} records from {SOURCE}{w.schema ? ` · checked against ${SCHEMA_LABEL}` : ""}</p>
      <pre aria-label={`${JSON_NAME}, all ${ROWS.length} records`} tabIndex={0} className="flex-1 overflow-auto bg-muted/40 p-3 font-mono text-xs leading-5">{jsonText(w.filled)}</pre>
      <div className="border-t px-3 py-2"><SchemaLine w={w} /></div>
    </section>
  );
}

/** Chat: the format in the prompt box; the answer with the table, the JSON and the schema check. */
export function StructuredOutputChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  if (w.panel) return <div data-pattern="structured-output"><JsonPanel w={w} a={a} /></div>;
  return (
    <div data-pattern="structured-output" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={0}
        composer={w.sent
          ? <Composer box={box} value={reply} onChange={setReply} onSend={() => setReply("")} placeholder="Reply to Atlas" tools={<FormatMenu w={w} a={a} box={box} />} />
          : <Composer box={box} value={text} onChange={setText} onSend={a.onSend} tools={<FormatMenu w={w} a={a} box={box} />}
              note={w.schema ? `Atlas checks the result against ${SCHEMA_LABEL}, and leaves empty what the source doesn't have.` : undefined} />}>
        {!w.sent ? (
          <p className="text-sm leading-5 text-muted-foreground">What should I put together?</p>
        ) : (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-3 outline-offset-2">
              <p className="text-sm leading-6">{INTRO}{missingCount(w.filled) ? ` ${MISSING.account} has no owner in the export, so I left it empty.` : ""}</p>
              {w.format !== "json" && <TableBlock w={w} a={a} />}
              {w.format !== "table" && <JsonBlock w={w} a={a} />}
              <SchemaLine w={w} />
              <DoneLine w={w} />
            </section>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #renewals, where the table is posted with its file; the account's owner can fill the gap. */
export function StructuredOutputShared({ w, onFill, onDownload }: { w: World; onFill: () => void; onDownload: () => void }) {
  const uid = useId();
  const missing = !w.shared.filled;
  return (
    <Card size="sm" data-pattern="structured-output" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#renewals · Atlas, for Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people · you're Jordan Lee</p>
      </div>
      <p className="text-sm leading-5">January renewals for the board deck, in {SCHEMA_LABEL}. {missing ? "One owner is missing from the export." : "All owners are filled in."}</p>
      <div className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2">
        <FileText aria-hidden className="size-4" />
        <span className="flex flex-col"><span className="text-sm leading-5">{CSV_NAME}</span><span className="text-xs leading-4 text-muted-foreground">{ROWS.length} rows · {SCHEMA.fields.length} columns · CSV</span></span>
        <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-download" onClick={onDownload}>{w.shared.downloaded ? <><Check aria-hidden />Downloaded</> : <><Download aria-hidden />Download</>}</Button>
      </div>
      <ul className="flex flex-col gap-1.5 border-t pt-3 text-xs leading-4">
        {records(w.shared.filled ? "Jordan Lee" : null).map((r) => (
          <li key={r.account} className="flex flex-wrap items-center gap-x-2">
            <span className="w-24 font-medium">{r.account}</span><span className="w-12 tabular-nums">{eur(r.arr_eur)}</span>
            {r.owner ? <span>{r.owner}{w.shared.filled && r.account === MISSING.account ? <span className="text-muted-foreground"> · added by you</span> : null}</span> : <span className="flex items-center gap-1 text-muted-foreground"><CircleAlert aria-hidden className="size-3.5" />Owner missing</span>}
          </li>
        ))}
      </ul>
      {missing ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="text-xs leading-4 text-muted-foreground">The CRM lists you as {MISSING.account}'s account manager.</span>
          <Button type="button" size="sm" variant="outline" data-action="shared-fill" onClick={onFill}>I own {MISSING.account}</Button>
        </div>
      ) : (
        <p data-shared-filled tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />You're now {MISSING.account}'s owner in this table. Maya's copy and the JSON show it too, marked as added by you.</p>
      )}
    </Card>
  );
}

/** Settings panel: the format lists start in, how tables copy, and what happens to a missing value. */
export function StructuredOutputSettings({ w, onFormat, onCopyAs }: { w: World; onFormat: (f: World["settings"]["format"]) => void; onCopyAs: (c: World["settings"]["copyAs"]) => void }) {
  const uid = useId();
  const opts: { id: World["settings"]["format"]; label: string }[] = [{ id: "table", label: "Table" }, { id: "json", label: "JSON" }, { id: "both", label: "Table and JSON" }, { id: "ask", label: "Ask each time" }];
  return (
    <Card size="sm" data-pattern="structured-output" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">When a result is a list, start with</p>
      <RadioGroup value={w.settings.format} onValueChange={(v) => onFormat(v as World["settings"]["format"])} aria-labelledby={`${uid}-h`} className="gap-2">
        {opts.map((o) => (
          <label key={o.id} htmlFor={`${uid}-${o.id}`} className="flex cursor-pointer items-center gap-2.5">
            <RadioGroupItem id={`${uid}-${o.id}`} value={o.id} data-setting={`format-${o.id}`} /><span className="text-sm leading-5">{o.label}</span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-c`} className="text-sm leading-5">Copy tables as</p>
        <RadioGroup value={w.settings.copyAs} onValueChange={(v) => onCopyAs(v as World["settings"]["copyAs"])} aria-labelledby={`${uid}-c`} className="gap-2">
          <label htmlFor={`${uid}-ct`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-ct`} value="table" data-setting="copy-table" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">A table</span><span className="text-xs leading-4 text-muted-foreground">Rows and columns in Sheets, Excel and Docs.</span></span></label>
          <label htmlFor={`${uid}-cm`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-cm`} value="markdown" data-setting="copy-markdown" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Markdown</span><span className="text-xs leading-4 text-muted-foreground">Pipes and dashes, for READMEs and issues.</span></span></label>
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Saved schemas</span><span className="text-xs leading-4 text-muted-foreground">{SCHEMA_LABEL}: {SCHEMA.fields.join(", ")}. Pick one in the prompt box.</span></div>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">When the source doesn't have a value</span><span className="text-xs leading-4 text-muted-foreground">Atlas leaves it empty (null in JSON), marks it Missing and says why. It never fills it with a guess.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
