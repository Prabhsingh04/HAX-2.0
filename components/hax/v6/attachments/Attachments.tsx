"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, CircleAlert, FileText, FileWarning, Folder, Lock, LoaderCircle, Paperclip, Plus, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, FILES, POINTS, fileOf, type FileId, type World } from "./model";

// Attachments (shadcn/ui): files attached for the task at hand. ChatGPT's + menu has Add photos & files,
// Add from library and Add browser tabs; Claude's has Upload or add files; Codex mentions workspace files
// with @. Here: each file by name, type and size, with Remove; each says what was read (all, part, or
// nothing and why), with a way to read the rest; answers say which file and page each point came from;
// a removed file isn't used again; and posting a file in a channel says who can open it. As in Claude and
// ChatGPT, files are chips in the prompt box, + opens Add from library, a gap in what was read opens a
// popover from the chip, and the conversation's files are a flyout from the box.

export type Acts = { onFix: (id: FileId) => void; onRemove: (id: FileId) => void; onAsk: () => void; onAdd: (id: FileId) => void; onFiles: (v: boolean) => void };

const statusOf = (w: World, id: FileId) => {
  const f = fileOf(id);
  const r = w.read[id];
  return { r, short: r === "reading" ? "Reading…" : r === "all" ? "Read in full" : r === "part" ? "Read in part" : "Not read", line: r === "reading" ? "Reading…" : r === "all" ? f.all : r === "part" ? f.part! : f.none! };
};

/** A file in the box, as Claude and ChatGPT show one: its name, type and size, what was read, and Remove.
 *  When not all of it was read, the status opens a popover that says why, with a way to read the rest. */
function BoxFile({ id, w, a }: { id: FileId; w: World; a: Acts }) {
  const f = fileOf(id);
  const st = statusOf(w, id);
  const [open, setOpen] = useState(false);
  const gap = st.r === "part" || st.r === "none";
  const Icon = st.r === "reading" ? LoaderCircle : st.r === "all" ? Check : CircleAlert;
  return (
    <span data-file={id} data-read={st.r} className="flex w-[calc(50%-3px)] min-w-0 items-center gap-2 rounded-lg border bg-background p-1.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">{st.r === "none" ? <FileWarning aria-hidden className="size-4" /> : <FileText aria-hidden className="size-4" />}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-xs font-medium leading-4">{f.name}</span>
        {gap ? (
          <FlyoutPanel open={open} onOpenChange={setOpen} width={280} label={`What Atlas read in ${f.name}`}
            trigger={<button type="button" data-status={id} className="flex items-center gap-1 self-start rounded text-xs leading-4 underline decoration-dotted underline-offset-2"><Icon aria-hidden className="size-3" />{st.short}</button>}>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium leading-5">{f.name}</span>
              <span className="text-xs leading-4 text-muted-foreground">{f.kind} · {f.size}</span>
              <span className="text-sm leading-5">{st.line}</span>
              {f.fix && <Button type="button" size="sm" variant="outline" className="self-start" data-fix={id} onClick={() => { setOpen(false); a.onFix(id); }}>{f.fix}</Button>}
            </div>
          </FlyoutPanel>
        ) : (
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Icon aria-hidden className={`size-3 ${st.r === "reading" ? "animate-spin" : ""}`} />{st.short} · {f.size}</span>
        )}
      </span>
      <Button type="button" size="icon" variant="ghost" className="size-6 shrink-0" aria-label={`Remove ${f.name}`} data-remove={id} onClick={() => a.onRemove(id)}><X aria-hidden /></Button>
    </span>
  );
}

const summary = (w: World) => {
  const ids = w.attached;
  const all = ids.filter((x) => w.read[x] === "all").length;
  const part = ids.filter((x) => w.read[x] === "part").length;
  const none = ids.filter((x) => w.read[x] === "none").length;
  return [all && `${all} in full`, part && `${part} in part`, none && `${none} not read`].filter(Boolean).join(", ");
};

/** The + menu: files from your library that aren't on this message (one removed from it can come back). */
function PlusMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const left = FILES.filter((f) => !w.attached.includes(f.id));
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={280} label="Add"
      trigger={<Button type="button" size="icon-sm" variant="ghost" data-action="plus" aria-label="Add files" className={toolClass}><Plus aria-hidden /></Button>}>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger data-action="library"><Folder aria-hidden />Add from library</DropdownMenuSubTrigger>
        <DropdownMenuSubContent sideOffset={6} className="w-64">
          <DropdownMenuLabel>Your files</DropdownMenuLabel>
          {left.length ? left.map((f) => (
            <DropdownMenuItem key={f.id} data-add={f.id} className="items-start py-1.5" onSelect={() => a.onAdd(f.id)}>
              <FileText aria-hidden className="mt-0.5" />
              <span className="flex min-w-0 flex-col"><span className="truncate text-sm leading-5">{f.name}</span><span className="text-xs leading-4 text-muted-foreground">{f.kind} · {f.size}</span></span>
            </DropdownMenuItem>
          )) : <p className="px-2 py-1.5 text-xs leading-4 text-muted-foreground">Every file in your library is on this message.</p>}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </FlyoutMenu>
  );
}

/** After the answer: the files in this conversation, in a flyout from the box, each with Remove. */
function FilesMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const live = w.attached.filter((x) => !w.removed.includes(x));
  return (
    <FlyoutPanel open={w.files} onOpenChange={a.onFiles} box={box} width={320} label="Files in this conversation"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="files" className={toolClass}><Paperclip aria-hidden />{live.length} files<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium leading-4 text-muted-foreground">Files in this conversation</span>
        <ul className="flex flex-col gap-1">
          {live.map((x) => {
            const st = statusOf(w, x);
            return (
              <li key={x} data-file={x} className="flex items-center gap-2 rounded-md px-1 py-1">
                <FileText aria-hidden className="size-4 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-sm leading-5">{fileOf(x).name}</span><span className="text-xs leading-4 text-muted-foreground">{st.line}</span></span>
                <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" aria-label={`Remove ${fileOf(x).name}`} data-remove={x} onClick={() => a.onRemove(x)}><X aria-hidden /></Button>
              </li>
            );
          })}
        </ul>
        <p className="border-t pt-2 text-xs leading-4 text-muted-foreground">A removed file isn't used in later answers. Answers above still say where they came from.</p>
      </div>
    </FlyoutPanel>
  );
}

/** Chat: the files in the box with what was read; the answer with where each point came from. */
export function AttachChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const live = w.attached.filter((x) => !w.removed.includes(x));
  const points = POINTS.filter((p) => p.cites.every((c) => w.used.includes(c.file)));
  const missed = w.asked ? w.attached.filter((x) => !w.used.includes(x)) : [];
  const busy = live.some((x) => w.read[x] === "reading");
  return (
    <div data-pattern="attachments" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={460}
        composer={w.asked ? (
          <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas"
            tools={<FilesMenu w={w} a={a} box={box} />} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={a.onAsk} sendAction="ask" canSend={!busy && !!text.trim()}
            top={live.length ? live.map((x) => <BoxFile key={x} id={x} w={w} a={a} />) : undefined}
            tools={<PlusMenu w={w} a={a} box={box} />}
            note={<span data-summary>{live.length ? `Atlas will use ${live.length} files: ${summary({ ...w, attached: live })}.` : "No files attached."}</span>} />
        )}>
        {w.asked ? (
          <>
            <div className="flex max-w-[85%] flex-col items-end gap-1.5 self-end">
              <span className="flex flex-wrap justify-end gap-1">
                {w.attached.map((x) => <span key={x} className="flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs leading-4"><FileText aria-hidden className="size-3" />{fileOf(x).name}</span>)}
              </span>
              <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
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
            {w.removed.map((x) => (
              <p key={x} data-removed={x} tabIndex={-1} className="flex items-center gap-1.5 self-center rounded-full border px-3 py-1 text-xs leading-4 text-muted-foreground outline-offset-2"><X aria-hidden className="size-3" />Removed {fileOf(x).name}. Later answers won't use it.</p>
            ))}
          </>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">What should I look at?</p>
        )}
      </ChatShell>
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
