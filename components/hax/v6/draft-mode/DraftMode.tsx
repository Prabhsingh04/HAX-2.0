"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  ArrowDown, ArrowUp, Check, ChevronDown, CircleCheck, FileText, ListTodo, LoaderCircle, Lock, MoreHorizontal, PencilLine, Play,
  RotateCcw, SendHorizontal, Trash2, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASK, CHANNEL, DIRECTIONS, INTRO, SECTIONS, STEER, STRAIGHT, SUGGESTION, TITLE, wordsLabel,
  type Direction, type SectionId, type World,
} from "./model";

// Draft Mode (shadcn/ui): a long reply checked for direction before it is written, as Claude, ChatGPT
// and Codex do. Asked for a long proposal, Atlas first shows an outline, visibly a draft: a Draft label,
// a dashed edge, headings with one-line notes and grey bars where the text will go. The person moves or
// cuts a section from its menu, changes the whole direction from a menu on the draft, or says what to
// change in a message, and sees the revised draft (Draft 2, with Undo). Write it out then produces the
// full proposal section for section, in the order approved; Send becomes Stop while it writes. The
// prompt box's menu writes a long reply straight away instead, for this message.

export type Acts = {
  onSend: (text: string) => void;
  onDraftNow: (v: boolean) => void;
  onMove: (id: SectionId, by: -1 | 1) => void;
  onCut: (id: SectionId) => void;
  onDirect: (d: Direction) => void;
  onUndo: () => void;
  onWrite: () => void;
  onStop: () => void;
  onContinue: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;
/** Grey bars where the text will go: what makes the draft read as a draft. */
const Bars = ({ n = 2 }: { n?: number }) => (
  <span aria-hidden className="flex flex-col gap-1.5 pt-1">
    {Array.from({ length: n }, (_, i) => <span key={i} className="block h-1.5 rounded-full bg-muted-foreground/15" style={{ width: n > 1 && i === n - 1 ? "62%" : "88%" }} />)}
  </span>
);

/** The prompt box's menu: outline a long reply first, or write it straight away (this message only). */
function DraftMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={320} label="Long replies"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="draft-menu" className={toolClass}><ListTodo aria-hidden />{w.draftNow ? "Outline first" : "Write straight away"}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Long replies</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.draftNow ? "outline" : "straight"} onValueChange={(v) => a.onDraftNow(v === "outline")}>
        <DropdownMenuRadioItem value="outline" data-draft-now="outline" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>Outline first</span><span data-menu-note className={quiet}>See the sections before Atlas writes them.</span></span>
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="straight" data-draft-now="straight" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>Write straight away</span><span data-menu-note className={quiet}>The whole reply at once, with no outline.</span></span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** A section's menu on the draft: move it, or cut it. */
function SectionMenu({ id, i, n, a, box }: { id: SectionId; i: number; n: number; a: Acts; box: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const title = SECTIONS[id].title;
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={220} label={`${title}: section options`} returnFocus={false}
      trigger={<Button type="button" size="icon-xs" variant="ghost" aria-label={`${title}: move or cut`} data-section-menu={id} className={toolClass}><MoreHorizontal aria-hidden /></Button>}>
      <DropdownMenuItem data-move="up" disabled={i === 0} onSelect={() => a.onMove(id, -1)}><ArrowUp aria-hidden />Move up</DropdownMenuItem>
      <DropdownMenuItem data-move="down" disabled={i === n - 1} onSelect={() => a.onMove(id, 1)}><ArrowDown aria-hidden />Move down</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-cut={id} disabled={n <= 1} onSelect={() => a.onCut(id)}><Trash2 aria-hidden />Cut section</DropdownMenuItem>
    </FlyoutMenu>
  );
}

/** Change direction: whole-draft moves, from a menu on the draft. */
function DirectionMenu({ a, box }: { a: Acts; box: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={320} label="Change direction" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="outline" data-action="direction">Change direction<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Change direction</DropdownMenuLabel>
      {DIRECTIONS.map((d) => (
        <DropdownMenuItem key={d.id} data-direction={d.id} className="items-start py-1.5" onSelect={() => a.onDirect(d.id)}>
          <span className="flex flex-col gap-0.5"><span>{d.label}</span><span data-menu-note className={quiet}>{d.note}</span></span>
        </DropdownMenuItem>
      ))}
    </FlyoutMenu>
  );
}

/** The draft: an outline, visibly low-fidelity, that the person steers before anything is written. */
function DraftOutline({ w, a }: { w: World; a: Acts }) {
  const card = useRef<HTMLElement>(null);
  const uid = useId();
  const d = w.draft;
  return (
    <section ref={card} data-draft tabIndex={-1} aria-labelledby={`${uid}-t`} className="flex flex-col rounded-xl border border-dashed bg-muted/30 outline-offset-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-dashed px-3 py-2">
        <Badge variant="outline" data-draft-label className="gap-1 font-normal"><PencilLine aria-hidden />Draft {d.version}</Badge>
        <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">{TITLE}</h3>
        {d.tone === "formal" && <Badge variant="secondary" className="font-normal">Formal</Badge>}
        <span className={cn(quiet, "ml-auto")}>Outline · {d.sections.length} sections · {wordsLabel(d.sections)}</span>
      </div>
      <ol aria-label="Sections" className="flex flex-col">
        {d.sections.map((id, i) => (
          <li key={id} data-section={id} className="flex items-start gap-2.5 border-b border-dashed px-3 py-2 last:border-b-0">
            <span aria-hidden className="mt-px w-4 shrink-0 text-sm leading-5 tabular-nums text-muted-foreground">{i + 1}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium leading-5"><span className="sr-only">{i + 1}. </span>{SECTIONS[id].title}</span>
              <span className={quiet}>{SECTIONS[id].note}</span>
              <Bars n={1} />
            </span>
            <SectionMenu id={id} i={i} n={d.sections.length} a={a} box={card} />
          </li>
        ))}
      </ol>
      {d.changes.length > 0 && (
        <div data-changes tabIndex={-1} className="flex flex-wrap items-start gap-x-2 gap-y-1 border-t border-dashed px-3 py-2 outline-offset-2">
          <p className="flex flex-1 items-start gap-1.5 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" /><span>Draft {d.version}: {d.changes.join(". ")}.</span></p>
          {w.prev && <Button type="button" size="xs" variant="ghost" data-action="undo" className={toolClass} onClick={a.onUndo}><RotateCcw aria-hidden />Undo</Button>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-dashed px-3 py-2.5">
        <Button type="button" size="sm" data-action="write" onClick={a.onWrite}><Play aria-hidden />Write it out</Button>
        <DirectionMenu a={a} box={card} />
        <span className={cn(quiet, "ml-auto")}>Nothing is written until you say so.</span>
      </div>
    </section>
  );
}

/** The outline that was approved, folded away above the full version. */
function Approved({ w }: { w: World }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" aria-expanded={open} aria-controls={id} data-action="approved" onClick={() => setOpen(!open)}
        className="flex w-fit items-center gap-1.5 text-xs leading-4 text-muted-foreground underline-offset-2 hover:underline">
        <PencilLine aria-hidden className="size-3.5" />Draft {w.draft.version} approved · {w.draft.sections.length} sections
        <ChevronDown aria-hidden className={cn("size-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ol id={id} className="flex flex-col gap-0.5 rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-xs leading-5 text-muted-foreground">
          {w.draft.sections.map((s, i) => <li key={s}>{i + 1}. {SECTIONS[s].title}</li>)}
        </ol>
      )}
    </div>
  );
}

/** The full version: written section for section, in the order of the approved draft. */
function Final({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const s = w.draft.sections;
  const writing = w.phase === "writing";
  const shown = writing ? w.written : s.length;
  return (
    <>
      <article data-final tabIndex={-1} aria-labelledby={`${uid}-t`} aria-busy={writing && !w.stopped} className="flex flex-col overflow-hidden rounded-xl border bg-background outline-offset-2">
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <FileText aria-hidden className="size-4" />
          <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">{TITLE}</h3>
          <span className={cn(quiet, "ml-auto")}>{writing ? (w.stopped ? `Stopped · ${shown} of ${s.length} sections` : `Writing section ${Math.min(shown + 1, s.length)} of ${s.length}`) : wordsLabel(s)}</span>
        </div>
        <div className="flex flex-col gap-3 px-4 py-3">
          {s.slice(0, shown).map((id, i) => (
            <section key={id} data-written={id} className="flex flex-col gap-1">
              <h4 className="text-sm font-semibold leading-5">{i + 1}. {SECTIONS[id].title}</h4>
              <p className="text-sm leading-6">{SECTIONS[id].body}</p>
            </section>
          ))}
          {writing && !w.stopped && shown < s.length && (
            <div aria-hidden className="flex flex-col gap-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold leading-5 text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin" />{shown + 1}. {SECTIONS[s[shown]].title}</p>
              <Bars />
            </div>
          )}
        </div>
      </article>
      {writing && w.stopped && (
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn(quiet, "flex-1")}>Stopped after {shown} of {s.length} sections. What&apos;s written is kept; the rest follows draft {w.draft.version} when you continue.</p>
          <Button type="button" size="xs" variant="outline" data-action="continue" onClick={a.onContinue}><Play aria-hidden />Continue writing</Button>
        </div>
      )}
      {!writing && (
        <p data-follows className={cn(quiet, "flex items-start gap-1.5")}>
          <CircleCheck aria-hidden className="mt-px size-3.5 shrink-0" />
          {w.drafted ? `Follows draft ${w.draft.version} section for section: ${s.length} sections, in the order you approved.` : "Written straight away, with no outline first. Pick Outline first in the prompt box to check the direction before a long reply."}
        </p>
      )}
    </>
  );
}

/** Chat: the request, the outline to steer, then the full version; the prompt box at the bottom. */
export function DraftModeChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [ask, setAsk] = useState(ASK);
  const [steer, setSteer] = useState(STEER);
  const [reply, setReply] = useState("");
  const busy = w.phase === "writing" && !w.stopped;
  const composer = w.phase === "asking"
    ? <Composer box={box} value={ask} onChange={setAsk} onSend={() => a.onSend(ask)} placeholder="Ask Atlas anything" tools={<DraftMenu w={w} a={a} box={box} />} />
    : w.phase === "draft"
      ? <Composer box={box} value={steer} onChange={setSteer} onSend={() => { a.onSend(steer); setSteer(""); }} label="Tell Atlas what to change" placeholder="Tell Atlas what to change in the outline" />
      : <Composer box={box} value={reply} onChange={setReply} onSend={() => { a.onSend(reply); setReply(""); }} placeholder="Reply to Atlas" busy={busy} onStop={a.onStop} />;
  return (
    <div data-pattern="draft-mode" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={w.phase === "asking" ? 240 : 200} composer={composer}>
        {w.phase === "asking" ? (
          <p className="text-sm leading-5 text-muted-foreground">What should we write?</p>
        ) : (
          <>
            <User>{ASK}</User>
            <p className="text-sm leading-6">{w.drafted ? INTRO : STRAIGHT}</p>
            {w.said && (
              <>
                <User>{w.said}</User>
                <p className="text-sm leading-6">Done. I&apos;ve updated the outline.</p>
              </>
            )}
            {w.phase === "draft" ? <DraftOutline w={w} a={a} /> : (
              <>
                {w.drafted && <Approved w={w} />}
                <Final w={w} a={a} />
              </>
            )}
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #deals, where Maya asked the team to check the direction before Atlas writes it out. */
export function DraftModeShared({ w, onApprove, onSuggest }: { w: World; onApprove: () => void; onSuggest: (text: string) => void }) {
  const uid = useId();
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(SUGGESTION);
  const out = w.phase === "writing" || w.phase === "written";
  return (
    <Card ref={card} size="sm" data-pattern="draft-mode" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL} · Atlas, for Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people · you&apos;re Jordan Lee</p>
      </div>
      <p className="text-sm leading-5">{out && !w.drafted ? "Maya had Atlas write the Northwind proposal straight away, so there was no draft to check." : "Maya would like a check on the direction before Atlas writes the Northwind proposal out."}</p>
      {(!out || w.drafted) && <div className="flex flex-col rounded-lg border border-dashed bg-muted/30">
        <div className="flex items-center gap-2 border-b border-dashed px-3 py-1.5">
          <Badge variant="outline" className="gap-1 font-normal"><PencilLine aria-hidden />Draft {w.draft.version}</Badge>
          <span className={cn(quiet, "ml-auto")}>{w.draft.sections.length} sections · {wordsLabel(w.draft.sections)}</span>
        </div>
        <ol aria-label="Sections" className="flex flex-col gap-2 px-3 py-2.5">
          {w.draft.sections.map((id, i) => (
            <li key={id} className="flex items-start gap-2 text-xs leading-4">
              <span aria-hidden className="w-3 shrink-0 tabular-nums text-muted-foreground">{i + 1}</span>
              <span className="flex flex-1 flex-col gap-0.5"><span className="font-medium"><span className="sr-only">{i + 1}. </span>{SECTIONS[id].title}</span><Bars n={1} /></span>
            </li>
          ))}
        </ol>
      </div>}
      {out ? (
        <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4"><CircleCheck aria-hidden className="mt-px size-3.5 shrink-0" />{w.drafted ? `Maya approved draft ${w.draft.version}; Atlas writes it out in this order.` : "Next time, Maya can share an outline here first."}</p>
      ) : w.shared.approved || w.shared.suggestion ? (
        <p data-shared-done tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2">
          <Check aria-hidden className="mt-px size-3.5 shrink-0" />
          {w.shared.suggestion ? `You suggested: “${w.shared.suggestion}”. Maya sees it on her draft and decides.` : "You said the direction looks right. Maya decides when Atlas writes it out."}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can write it out.</span>
          <span className="ml-auto flex flex-wrap gap-1.5">
            <FlyoutPanel open={open} onOpenChange={setOpen} box={card} side="top" width={320} label="Suggest a change" returnFocus={false}
              trigger={<Button type="button" size="sm" variant="ghost" data-action="shared-suggest">Suggest a change</Button>}>
              <form className="flex flex-col gap-2.5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { setOpen(false); onSuggest(text.trim()); } }}>
                <label htmlFor={`${uid}-s`} className="text-sm leading-5">What should change in the outline?</label>
                <Input id={`${uid}-s`} data-suggest-input value={text} onChange={(e) => setText(e.target.value)} />
                <div className="flex flex-wrap gap-1.5">
                  <Button type="submit" size="sm" data-action="shared-send" disabled={!text.trim()}><SendHorizontal aria-hidden />Send to Maya</Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                </div>
              </form>
            </FlyoutPanel>
            <Button type="button" size="sm" variant="outline" data-action="shared-approve" onClick={onApprove}><Check aria-hidden />Direction looks right</Button>
          </span>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: which long replies start as a draft, and what Write it out keeps. */
export function DraftModeSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex cursor-pointer items-start justify-between gap-3 border-t pt-3";
  const rows: { key: keyof World["settings"]; label: string; note: string }[] = [
    { key: "draftFirst", label: "Outline long replies first", note: "When a reply will run past about 500 words, Atlas shows its sections before writing them." },
    { key: "wireframe", label: "Wireframe pages and apps first", note: "Grey boxes for the layout before the polished build." },
    { key: "approach", label: "Propose the approach before code changes", note: "The files and steps first, before Atlas edits the repo." },
  ];
  return (
    <Card size="sm" data-pattern="draft-mode" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Drafts</p>
      {rows.map((r, i) => (
        <label key={r.key} htmlFor={`${uid}-${r.key}`} className={cn(row, i === 0 && "border-t-0 pt-0")}>
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{r.label}</span><span className={quiet}>{r.note}</span></span>
          <Switch id={`${uid}-${r.key}`} data-setting={r.key} checked={w.settings[r.key]} onCheckedChange={(v) => onSet({ [r.key]: v })} />
        </label>
      ))}
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">When you write it out</span><span className={quiet}>The full version follows the approved draft section for section, in its order.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
