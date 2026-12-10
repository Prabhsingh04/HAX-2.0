"use client";
import { useId } from "react";
import { Check, CircleAlert, FileText, FileWarning, Lock, LoaderCircle, Paperclip, SendHorizontal, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, POINTS, fileOf, type FileId, type World } from "./model";

// Attachments (shadcn/ui): files attached for the task at hand. ChatGPT's + menu has Add photos & files,
// Add from library and Add browser tabs; Claude's has Upload or add files; Codex mentions workspace files
// with @. Here: each file by name, type and size, with Remove; each says what was read (all, part, or
// nothing and why), with a way to read the rest; answers say which file and page each point came from;
// a removed file isn't used again; and posting a file in a channel says who can open it.

export type Acts = { onFix: (id: FileId) => void; onRemove: (id: FileId) => void; onAsk: () => void };

/** One file: its name, type and size, what was read, and Remove. */
function FileChip({ id, w, a, after }: { id: FileId; w: World; a: Acts; after?: boolean }) {
  const f = fileOf(id);
  const r = w.read[id];
  const line = r === "reading" ? "Reading…" : r === "all" ? f.all : r === "part" ? f.part : f.none;
  const fixable = (r === "part" || r === "none") && !!f.fix;
  return (
    <li data-file={id} data-read={r} className="flex items-start gap-2.5 rounded-lg border p-2.5">
      {r === "none" ? <FileWarning aria-hidden className="mt-0.5 size-4 shrink-0" /> : <FileText aria-hidden className="mt-0.5 size-4 shrink-0" />}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm leading-5">{f.name}</span>
        <span className="text-xs leading-4 text-muted-foreground">{f.kind} · {f.size}</span>
        <span className={`flex items-center gap-1 text-xs leading-4 ${r === "all" ? "text-muted-foreground" : ""}`}>
          {r === "reading" ? <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> : r === "all" ? <Check aria-hidden className="size-3.5" /> : <CircleAlert aria-hidden className="size-3.5" />}{line}
        </span>
        {fixable && !after && (
          <Button type="button" size="sm" variant="outline" className="mt-1 h-7 self-start text-xs" data-fix={id} onClick={() => a.onFix(id)}>{f.fix}</Button>
        )}
      </span>
      <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" aria-label={`Remove ${f.name}`} data-remove={id} onClick={() => a.onRemove(id)}><X aria-hidden /></Button>
    </li>
  );
}

const summary = (w: World) => {
  const ids = w.attached;
  const all = ids.filter((x) => w.read[x] === "all").length;
  const part = ids.filter((x) => w.read[x] === "part").length;
  const none = ids.filter((x) => w.read[x] === "none").length;
  return [all && `${all} in full`, part && `${part} in part`, none && `${none} not read`].filter(Boolean).join(", ");
};

/** Chat: the files above the box with what was read; the answer with where each point came from. */
export function AttachChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const live = w.attached.filter((x) => !w.removed.includes(x));
  const points = POINTS.filter((p) => p.cites.every((c) => w.used.includes(c.file)));
  const missed = w.asked ? w.attached.filter((x) => !w.used.includes(x)) : [];
  return (
    <div data-pattern="attachments" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.asked ? (
        <>
          <div className="flex max-w-[85%] flex-col items-end gap-1.5 self-end">
            <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Paperclip aria-hidden className="size-3.5" />{w.attached.length} files</span>
          </div>
          <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2.5 outline-offset-2">
            <ul className="flex flex-col gap-2.5">
              {points.map((p, i) => (
                <li key={i} className="flex flex-col gap-1">
                  <span className="text-sm leading-5">{p.text}</span>
                  <span className="flex flex-wrap gap-1">
                    {p.cites.map((c, j) => <Badge key={j} variant="outline" data-cite={c.file}>{fileOf(c.file).name} · {c.where}</Badge>)}
                  </span>
                </li>
              ))}
            </ul>
            {missed.map((x) => (
              <p key={x} className="flex items-start gap-1.5 text-xs leading-4"><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{fileOf(x).name} wasn't read, so nothing in it is here.</p>
            ))}
            {w.attached.includes("price") && w.used.includes("price") && w.read.price === "part" && (
              <p className="text-xs leading-4 text-muted-foreground">From pricing.xlsx, only the Renewal sheet was read.</p>
            )}
          </section>
          <div className="flex flex-col gap-1.5 border-t pt-3">
            <span id={`${uid}-u`} className="text-xs font-medium leading-4">Files in this conversation</span>
            <ul aria-labelledby={`${uid}-u`} className="flex flex-col gap-1.5">{live.map((x) => <FileChip key={x} id={x} w={w} a={a} after />)}</ul>
            {w.removed.map((x) => (
              <p key={x} data-removed={x} tabIndex={-1} className="text-xs leading-4 text-muted-foreground outline-offset-2">Removed {fileOf(x).name}. Later answers won't use it; the answer above still says where it came from.</p>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border p-2">
          <ul aria-label="Attached files" className="flex flex-col gap-1.5">{live.map((x) => <FileChip key={x} id={x} w={w} a={a} />)}</ul>
          <p className="px-1 text-sm leading-5">{ASK}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span data-summary className="text-xs leading-4 text-muted-foreground">{live.length ? `Atlas will use ${live.length} files: ${summary({ ...w, attached: live })}.` : "No files attached."}</span>
            <Button type="button" size="icon" aria-label="Send" data-action="ask" disabled={live.some((x) => w.read[x] === "reading")} onClick={a.onAsk}><SendHorizontal aria-hidden /></Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Shared UI: posting a file in #vendors says who can open it. */
export function AttachShared({ w, onPost, onWarn, onDrop }: { w: World; onPost: () => void; onWarn: () => void; onDrop: () => void }) {
  const uid = useId();
  const f = fileOf("new");
  const withFile = w.shared !== "posted-nofile";
  return (
    <Card size="sm" data-pattern="attachments" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#vendors</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people, 1 guest from Northwind</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">Has anyone seen the new Northwind terms?</span></li>
        {(w.shared === "posted" || w.shared === "posted-nofile") && (
          <li data-posted tabIndex={-1} className="flex flex-col gap-1.5 outline-offset-2">
            <span className="text-xs font-medium leading-4">Maya Chen</span>
            <span className="text-sm leading-5">@Atlas what changed in the new draft?</span>
            {withFile ? (
              <span className="flex items-center gap-1.5 self-start rounded-md border px-2 py-1 text-xs leading-4"><FileText aria-hidden className="size-3.5" />{f.name} · {f.size}</span>
            ) : (
              <span className="text-xs leading-4 text-muted-foreground">No file posted. Atlas read it for Maya only, and answers here won't quote it.</span>
            )}
          </li>
        )}
      </ul>
      {(w.shared === "draft" || w.shared === "warn") && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="rounded-md border px-3 py-2 text-sm leading-5">@Atlas what changed in the new draft?</p>
          <span className="flex items-center gap-1.5 self-start rounded-md border px-2 py-1 text-xs leading-4"><FileText aria-hidden className="size-3.5" />{f.name} · {f.size}</span>
          {w.shared === "warn" ? (
            <div data-warn tabIndex={-1} className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5 outline-offset-2">
              <p className="text-xs leading-4">Everyone in #vendors can open this file, including the guest from Northwind.</p>
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" size="sm" data-action="post-file" onClick={onPost}>Post with the file</Button>
                <Button type="button" size="sm" variant="ghost" data-action="post-nofile" onClick={onDrop}>Post without it</Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end"><Button type="button" size="sm" data-action="post" onClick={onWarn}>Post</Button></div>
          )}
        </div>
      )}
    </Card>
  );
}

/** Settings panel: how long files are kept, scanned pages, and what is always shown. */
export function AttachSettings({ w, onKeep, onOcr }: { w: World; onKeep: (v: World["keep"]) => void; onOcr: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="attachments" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Attached files</p>
      <div className="flex flex-col gap-2">
        <span id={`${uid}-k`} className="text-sm leading-5">Keep files I attach</span>
        <RadioGroup value={w.keep} onValueChange={(v) => onKeep(v as World["keep"])} aria-labelledby={`${uid}-k`} className="gap-2">
          <label htmlFor={`${uid}-c`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-c`} value="conversation" data-setting="keep-conversation" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">In that conversation only</span><span className="text-xs leading-4 text-muted-foreground">Other conversations can't use them.</span></span></label>
          <label htmlFor={`${uid}-p`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-p`} value="project" data-setting="keep-project" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">In the project, for everyone in it</span><span className="text-xs leading-4 text-muted-foreground">The 5 people in Vendors can use them in their conversations.</span></span></label>
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-o`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Read scanned pages as images</span><span className="text-xs leading-4 text-muted-foreground">{w.ocr ? "Scans are read automatically. It's slower." : "Off: Atlas asks before reading a scan."}</span></label>
        <Switch id={`${uid}-o`} data-setting="ocr" checked={w.ocr} onCheckedChange={onOcr} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show what was read from each file</span><span className="text-xs leading-4 text-muted-foreground">And which file and page each answer came from.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
