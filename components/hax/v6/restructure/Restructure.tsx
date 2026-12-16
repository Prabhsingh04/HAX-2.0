"use client";
import { useId, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, FileDiff, FileText, ListTodo, Lock, MoreHorizontal, RotateCcw, ShieldCheck, Split, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSwitchItem,
} from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import {
  ASK_CODE, ASK_PASTE, CHANNEL, CODE_ORDERS, FILE, FNS, ORDERS, POINTS, PURPOSE, REPEAT, REPO, SECTIONS, SPLIT, TESTS,
  canMove, check, codeCheck, edge, fnOf, idsOf, orderInfo, ownerOf, pointOf, short, tagOf,
  type Order, type World,
} from "./model";

// Restructure (shadcn/ui): the same content in a better order, nothing added, dropped or reworded.
// As in ChatGPT's canvas and Claude ("reorganise this by priority", "put the decision first"), the
// order is picked from Reorganise in the prompt box, or typed. The new version marks where each point
// came from ("from ¶7"), a check line says what came in and what went out ("Same 14 points, new
// order"), and a merge or a new heading is named. The old and new outline sit side by side on
// Compare outlines. The person moves points herself (drag, the Move menu, or Alt+arrow keys),
// accepts, and undoes one step at a time. Codex's version: functions moved in a file, shown as a diff
// with +0 −0, and the tests still pass.

export type Move = "up" | "down" | "top" | "bottom" | "drag";
export type Acts = {
  onOrder: (o: Order) => void;
  onSend: (text: string) => void;
  onMerge: (v: boolean) => void;
  onMove: (id: number, to: number, how: Move) => void;
  onCompare: () => void;
  onAccept: () => void;
  onUndo: () => void;
  onCodeOrder: (o: World["code"]["order"]) => void;
  onCodeApply: () => void;
  onCodeUndo: () => void;
  onCodeCompare: () => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const pressed = "aria-pressed:bg-[var(--accent)] aria-pressed:text-[var(--foreground)]";
const User = ({ children }: { children: ReactNode }) => <div className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</div>;

/** Reorganise, in the prompt box: the orders, and whether repeats are merged (or, in code, how to move). */
function ReorganiseMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const code = w.scene === "code";
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={340} label="Reorganise"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="reorganise" className={toolClass}><ListTodo aria-hidden />Reorganise<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>{code ? `Reorganise ${FILE}` : "Put the notes in order"}</DropdownMenuLabel>
      {code ? (
        <DropdownMenuRadioGroup value={w.code.order} onValueChange={(v) => a.onCodeOrder(v as World["code"]["order"])}>
          {CODE_ORDERS.map((o) => (
            <DropdownMenuRadioItem key={o.id} value={o.id} data-code-order={o.id} className="items-start py-1.5">
              <span className="flex flex-col gap-0.5"><span>{o.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{o.note}</span></span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      ) : (
        <>
          <DropdownMenuRadioGroup value={w.order ?? ""} onValueChange={(v) => a.onOrder(v as Order)}>
            {ORDERS.map((o) => (
              <DropdownMenuRadioItem key={o.id} value={o.id} data-order={o.id} className="items-start py-1.5">
                <span className="flex flex-col gap-0.5"><span>{o.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{o.note}</span></span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSwitchItem checked={w.merge} data-merge className="items-start py-1.5" onCheckedChange={(v) => a.onMerge(v === true)} onSelect={(e) => e.preventDefault()}>
            <span className="flex min-w-0 flex-col"><span className="text-sm leading-5">Merge repeats</span><span className="text-xs leading-4 text-muted-foreground">One point for two that say the same thing. Both texts kept.</span></span>
          </DropdownMenuSwitchItem>
        </>
      )}
    </FlyoutMenu>
  );
}

/** Move, on each point: up, down, top, bottom. Alt+arrow keys on the button do the same. */
function MoveMenu({ id, ids, w, a, box }: { id: number; ids: number[]; w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const i = ids.indexOf(id);
  const up = canMove(ids, id, -1, w.order), down = canMove(ids, id, 1, w.order);
  const top = edge(ids, id, "top", w.order), bottom = edge(ids, id, "bottom", w.order);
  const where = w.order === "sections" ? " of its section" : "";
  const onKey = (e: KeyboardEvent) => {
    if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    if (e.key === "ArrowUp" && up) a.onMove(id, i - 1, "up");
    if (e.key === "ArrowDown" && down) a.onMove(id, i + 1, "down");
  };
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={240} label={`Move ¶${id}`}
      trigger={<Button type="button" size="icon-xs" variant="ghost" data-move={id} aria-label={`Move ¶${id}: ${short(id)}`} aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" onKeyDown={onKey} className="shrink-0 text-muted-foreground"><MoreHorizontal aria-hidden /></Button>}>
      <DropdownMenuLabel>Move ¶{id}</DropdownMenuLabel>
      <DropdownMenuItem data-move-to="up" disabled={!up} onSelect={() => a.onMove(id, i - 1, "up")}><ArrowUp aria-hidden />Move up<DropdownMenuShortcut>Alt ↑</DropdownMenuShortcut></DropdownMenuItem>
      <DropdownMenuItem data-move-to="down" disabled={!down} onSelect={() => a.onMove(id, i + 1, "down")}><ArrowDown aria-hidden />Move down<DropdownMenuShortcut>Alt ↓</DropdownMenuShortcut></DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-move-to="top" disabled={top === i} onSelect={() => a.onMove(id, top, "top")}>Move to the top{where}</DropdownMenuItem>
      <DropdownMenuItem data-move-to="bottom" disabled={bottom === i} onSelect={() => a.onMove(id, bottom, "bottom")}>Move to the bottom{where}</DropdownMenuItem>
    </FlyoutMenu>
  );
}

/** One point: its words as written, why it sits here, and where it came from. */
function Row({ id, ids, w, a, box, drag, setDrag }: { id: number; ids: number[]; w: World; a: Acts; box: RefObject<HTMLDivElement | null>; drag: number | null; setDrag: (id: number | null) => void }) {
  const p = pointOf(id);
  const merged = !!w.order && w.merge && id === REPEAT.keep;
  const tag = tagOf(id, w.order, w.merge && !!w.order);
  const movable = !!w.order && !w.accepted;
  const mine = w.moved.includes(id);
  const droppable = movable && drag !== null && drag !== id && (w.order !== "sections" || pointOf(drag).kind === p.kind);
  const onDrop = (e: DragEvent) => { e.preventDefault(); if (droppable && drag !== null) a.onMove(drag, ids.indexOf(id), "drag"); setDrag(null); };
  return (
    <li data-row={id} draggable={movable} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(id)); setDrag(id); }}
      onDragEnd={() => setDrag(null)} onDragOver={(e) => { if (droppable) e.preventDefault(); }} onDrop={onDrop}
      className={cn("flex items-start gap-2 rounded-md px-2 py-1 text-sm leading-5", movable && "cursor-grab hover:bg-muted/50", drag === id && "opacity-50", droppable && "hover:bg-muted")}>
      {!w.order && <span className="w-7 shrink-0 pt-px text-xs leading-5 tabular-nums text-muted-foreground">¶{id}</span>}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span>{p.text}{tag && <Badge variant="outline" className="ml-1.5 align-[1px] font-normal">{tag}</Badge>}</span>
        {merged && <span data-merged className={quiet}>Merged with ¶{REPEAT.drop}: &ldquo;{pointOf(REPEAT.drop).text}&rdquo;</span>}
        {!!w.order && !w.merge && id === REPEAT.drop && <span className={quiet}>Looks like a repeat of ¶{REPEAT.keep}. Kept.</span>}
      </span>
      {!!w.order && w.settings.markers && (
        <span data-from={id} className={cn(quiet, "shrink-0 pt-0.5 text-right")}>{merged ? `from ¶${id} + ¶${REPEAT.drop}` : `from ¶${id}`}{mine && <><br /><span className="text-foreground">moved by you</span></>}</span>
      )}
      {movable && <MoveMenu id={id} ids={ids} w={w} a={a} box={box} />}
    </li>
  );
}

/** The points, in their current order; in Sections, under their new headings. */
function Points({ ids, w, a, box }: { ids: number[]; w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [drag, setDrag] = useState<number | null>(null);
  const row = (id: number) => <Row key={id} id={id} ids={ids} w={w} a={a} box={box} drag={drag} setDrag={setDrag} />;
  if (w.order === "sections") {
    return (
      <div className="flex flex-col gap-2">
        {SECTIONS.map((s) => (
          <div key={s.kind} className="flex flex-col gap-0.5">
            <h4 className="flex items-baseline gap-2 px-2 text-sm font-medium leading-5">{s.title}<span className={cn(quiet, "font-normal")}>new heading</span></h4>
            <ul aria-label={s.title} className="flex flex-col">{ids.filter((id) => pointOf(id).kind === s.kind).map(row)}</ul>
          </div>
        ))}
      </div>
    );
  }
  return <ul aria-label="Points" className="flex flex-col">{ids.map(row)}</ul>;
}

/** Compare outlines: as pasted on the left, the new order on the right; pointing at one lights up its pair. */
function Outline({ ids, w }: { ids: number[]; w: World }) {
  const [hot, setHot] = useState<number | null>(null);
  const item = (id: number, label: ReactNode) => (
    <li key={id} onMouseEnter={() => setHot(id)} onMouseLeave={() => setHot(null)} title={pointOf(id).text}
      className={cn("flex items-baseline gap-1.5 rounded px-1.5 py-0.5", hot === id && "bg-muted")}>{label}</li>
  );
  const after: ReactNode[] = [];
  let kind: string | null = null;
  ids.forEach((id, i) => {
    if (w.order === "sections" && pointOf(id).kind !== kind) {
      kind = pointOf(id).kind;
      after.push(<li key={`h-${kind}`} className="px-1.5 pt-1 font-medium">{SECTIONS.find((s) => s.kind === kind)!.title} <span className="font-normal text-muted-foreground">(new)</span></li>);
    }
    after.push(item(id, <><span className="w-4 shrink-0 tabular-nums text-muted-foreground">{i + 1}</span><span className="min-w-0 flex-1 truncate">{short(id)}</span><span className="shrink-0 tabular-nums text-muted-foreground">¶{id}{w.merge && id === REPEAT.keep ? `+${REPEAT.drop}` : ""}</span></>));
  });
  return (
    <div data-outline className="grid grid-cols-2 gap-3 text-xs leading-5">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="px-1.5 font-medium">Before · as pasted</p>
        <ol aria-label="Before, as pasted" className="flex flex-col">{POINTS.map((p) => item(p.id, <><span className="w-6 shrink-0 tabular-nums text-muted-foreground">¶{p.id}</span><span className="min-w-0 flex-1 truncate">{short(p.id)}</span></>))}</ol>
      </div>
      <div className="flex min-w-0 flex-col gap-1 border-l pl-3">
        <p className="px-1.5 font-medium">After · {orderInfo(w.order!).label.toLowerCase()}</p>
        <ol aria-label={`After, ${orderInfo(w.order!).done}`} className="flex flex-col">{after}</ol>
      </div>
    </div>
  );
}

/** The notes as one document that changes in place, as in ChatGPT's canvas. */
function NotesDoc({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const ids = idsOf(w);
  const c = check(w);
  const last = w.past[w.past.length - 1];
  return (
    <section data-answer data-doc tabIndex={-1} aria-labelledby={`${uid}-t`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <FileText aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">Northwind call notes</h3>
        <Badge variant="secondary" data-version>{!w.order ? "As pasted" : `${orderInfo(w.order).label}${w.accepted ? " · accepted" : ""}`}</Badge>
        {w.order && (
          <Button type="button" size="xs" variant="ghost" data-action="compare" aria-pressed={w.compare} onClick={a.onCompare} className={cn(toolClass, pressed, "ml-auto")}><Split aria-hidden />Compare outlines</Button>
        )}
      </div>
      <div className="px-1 py-2">{w.compare && w.order ? <Outline ids={ids} w={w} /> : <Points ids={ids} w={w} a={a} box={box} />}</div>
      {w.order && (
        <div className="flex flex-col gap-2 border-t px-3 py-2.5">
          <p data-check className="flex items-start gap-1.5 text-xs leading-4"><ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" /><span>{c}</span></p>
          {!w.accepted && !w.compare && <p className={quiet}>Drag a point, or use its Move menu (Alt+↑ / Alt+↓ on the button), to fine-tune the order.</p>}
          <div className="flex flex-wrap items-center gap-2">
            {w.accepted
              ? <span data-accepted tabIndex={-1} className="flex items-center gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="size-3.5" />Your notes use this order now.</span>
              : <Button type="button" size="sm" data-action="accept" onClick={a.onAccept}><Check aria-hidden />Accept new order</Button>}
            {last && <Button type="button" size="sm" variant="ghost" data-action="undo" aria-label={`Undo: ${last.label}`} onClick={a.onUndo}><RotateCcw aria-hidden />Undo {last.label.split(" ")[0]}</Button>}
          </div>
        </div>
      )}
    </section>
  );
}

const MOVED_BG = "color-mix(in srgb, var(--primary) 6%, transparent)";

/** One function in Codex's diff: its first line, the rest folded, and where it moved from. */
function FnBlock({ name, pos, file }: { name: string; pos: number; file: string }) {
  const f = fnOf(name);
  const from = FNS.indexOf(f);
  const moved = file !== FILE || from !== pos;
  return (
    <li data-fn={name} className={cn("flex items-start gap-2 border-l-2 px-3 py-1.5", moved ? "border-primary" : "border-transparent")} style={moved ? { background: MOVED_BG } : undefined}>
      <span className="flex min-w-0 flex-1 flex-col">
        <code className="truncate font-mono text-[11px] leading-5">{f.sig}</code>
        <span className="font-mono text-[11px] leading-4 text-muted-foreground">    … {f.lines - 1} more {f.lines - 1 === 1 ? "line" : "lines"}, unchanged</span>
      </span>
      <span className={cn(quiet, "shrink-0 pt-0.5")}>{moved ? <>moved from {file !== FILE ? `${FILE} ` : ""}line {f.line}</> : "not moved"}</span>
    </li>
  );
}

/** Codex: the file reorganised, as a diff of moved blocks, with Apply and Undo. */
function CodeCard({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const split = w.code.order === "split";
  const files = split ? SPLIT.files : [{ name: FILE, fns: PURPOSE, isNew: false }];
  const after = files.flatMap((f) => f.fns.map((n) => ({ n, file: f.name })));
  return (
    <section data-answer data-code tabIndex={-1} aria-labelledby={`${uid}-t`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <FileDiff aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">{split ? `${FILE}, support.py` : FILE}</h3>
        <span className={quiet}>{REPO}</span>
        <Badge variant="outline" className="font-mono font-normal">{split ? "+1 −0" : "+0 −0"}</Badge>
        <Button type="button" size="xs" variant="ghost" data-action="code-compare" aria-pressed={w.code.compare} onClick={a.onCodeCompare} className={cn(toolClass, pressed, "ml-auto")}><Split aria-hidden />Compare outlines</Button>
      </div>
      {w.code.compare ? (
        <div data-outline className="grid grid-cols-2 gap-3 px-3 py-2.5 font-mono text-[11px] leading-5">
          <div className="flex min-w-0 flex-col"><p className="font-sans text-xs font-medium leading-5">Before · {FILE}</p><ol aria-label="Before">{FNS.map((f) => <li key={f.name} className="truncate"><span className="text-muted-foreground">L{f.line}</span> {f.name}</li>)}</ol></div>
          <div className="flex min-w-0 flex-col border-l pl-3"><p className="font-sans text-xs font-medium leading-5">After</p><ol aria-label="After">{after.map((x) => <li key={x.n} className="truncate">{split && <span className="text-muted-foreground">{x.file} · </span>}{x.n}</li>)}</ol></div>
        </div>
      ) : (
        <div className="flex flex-col">
          {files.map((f) => (
            <div key={f.name} className="flex flex-col">
              {split && <p className="border-b bg-muted/40 px-3 py-1 font-mono text-[11px] leading-5">{f.name}{f.isNew && <span className="font-sans text-muted-foreground"> · new file</span>}</p>}
              <ul aria-label={f.name} className="flex flex-col py-1">
                {split && f.name === FILE && (
                  <li data-added-line className="flex items-center gap-2 px-3 py-0.5 font-mono text-[11px] leading-5" style={{ background: "color-mix(in srgb, var(--success, #15803d) 12%, transparent)" }}>
                    <span aria-hidden>+</span><span className="sr-only">Added: </span><code>{SPLIT.added}</code><span className={cn(quiet, "ml-auto font-sans")}>added line</span>
                  </li>
                )}
                {f.fns.map((n) => <FnBlock key={n} name={n} file={f.name} pos={after.findIndex((x) => x.n === n)} />)}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2 border-t px-3 py-2.5">
        <p data-check className="flex items-start gap-1.5 text-xs leading-4"><ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" /><span>{codeCheck(w.code.order)} {TESTS}</span></p>
        <div className="flex flex-wrap items-center gap-2">
          {w.code.applied
            ? <span data-applied tabIndex={-1} className="flex items-center gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="size-3.5" />Applied to {split ? "2 files" : FILE}.</span>
            : <Button type="button" size="sm" data-action="code-apply" onClick={a.onCodeApply}><Check aria-hidden />Apply</Button>}
          {w.code.applied && <Button type="button" size="sm" variant="ghost" data-action="code-undo" onClick={a.onCodeUndo}><RotateCcw aria-hidden />Undo</Button>}
        </div>
      </div>
    </section>
  );
}

/** Chat: the pasted notes (or the file), the request, and the new version with its check line. */
export function RestructureChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const code = w.scene === "code";
  const reply = code
    ? (w.code.order === "split" ? "Moved the two support helpers to support.py and added the one import pricing.py needs. No other lines changed, and the tests still pass." : "Moved 4 functions so related ones sit together. No lines changed, and the tests still pass.")
    : w.askWhich ? "Which order? By priority, by owner, decision first, chronological, or sections with headings. They're all under Reorganise in the prompt box."
    : !w.order ? `Here are your ${POINTS.length} points as pasted, numbered ¶1 to ¶${POINTS.length} so you can see where each one goes. Pick an order from Reorganise in the prompt box, or tell me.`
    : `Here they are ${orderInfo(w.order).done}. Each point says where it came from, and I didn't change any wording${w.merge ? `. ¶${REPEAT.drop} said the same as ¶${REPEAT.keep}, so I merged them and kept both texts` : ""}.`;
  return (
    <div ref={frame} data-pattern="restructure" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={400}
        composer={<Composer box={box} value={text} onChange={setText} onSend={() => { a.onSend(text); setText(""); }} placeholder={code ? "Ask Codex to change the file" : "Reply to Atlas"} tools={<ReorganiseMenu w={w} a={a} box={box} />} />}>
        {code ? <User>{ASK_CODE}</User> : (
          <User>
            <span className="flex flex-col gap-1.5">
              <span>{ASK_PASTE}</span>
              <span className="flex w-fit items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs leading-4"><FileText aria-hidden className="size-3.5" />Pasted text · {POINTS.length} points</span>
            </span>
          </User>
        )}
        {!code && w.asked && <User>{w.asked}</User>}
        <p className="text-sm leading-6">{reply}</p>
        {code ? <CodeCard w={w} a={a} /> : <NotesDoc w={w} a={a} box={frame} />}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the reorganised notes posted in the team's channel; Jordan can change his own view only. */
export function RestructureShared({ w, onOriginal, onMine }: { w: World; onOriginal: () => void; onMine: () => void }) {
  const uid = useId();
  const order: Order = w.order ?? "owner";
  const merged = w.merge && !!w.order;
  const base = w.shared.original ? POINTS.map((p) => p.id) : w.order ? idsOf(w) : idsOf({ order, merge: false, custom: null });
  const ids = w.shared.mine ? base.filter((id) => ownerOf(id, merged && !w.shared.original) === "Jordan") : base;
  return (
    <Card size="sm" data-pattern="restructure" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL} · Atlas, for Maya Chen</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />5 people · you&apos;re Jordan Lee</p>
      </div>
      <p className="text-sm leading-5">Maya&apos;s notes from the Northwind call, {orderInfo(order).done}. {merged ? "13 points from her 14: one repeat merged, both texts kept." : "Same 14 points she wrote."} Nothing reworded.</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="xs" variant="outline" data-action="shared-original" aria-pressed={w.shared.original} onClick={onOriginal} className="aria-pressed:bg-muted">{w.shared.original && <Check aria-hidden />}Show the order Maya wrote them in</Button>
        <Button type="button" size="xs" variant="outline" data-action="shared-mine" aria-pressed={w.shared.mine} onClick={onMine} className="aria-pressed:bg-muted">{w.shared.mine && <Check aria-hidden />}Only my points</Button>
      </div>
      <ul data-shared-list tabIndex={-1} aria-label={w.shared.original ? "As Maya wrote them" : `Maya's notes, ${orderInfo(order).done}`} className="flex flex-col gap-1 border-t pt-3 text-sm leading-5 outline-offset-2">
        {ids.map((id) => {
          const tag = w.shared.original ? null : tagOf(id, order, merged);
          return (
            <li key={id} className="flex items-start gap-2">
              <span className="flex-1">{pointOf(id).text}{tag && <Badge variant="outline" className="ml-1.5 align-[1px] font-normal">{tag}</Badge>}</span>
              <span className={cn(quiet, "shrink-0 pt-0.5")}>¶{id}{merged && !w.shared.original && id === REPEAT.keep ? ` + ¶${REPEAT.drop}` : ""}</span>
            </li>
          );
        })}
      </ul>
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />Only Maya can change the order. These buttons change your view, not her notes.</p>
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: the order to use when none is named, the markers, merging, and what never changes. */
export function RestructureSettings({ w, onSet, onMerge }: { w: World; onSet: SetS; onMerge: (v: boolean) => void }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const opts: { id: World["settings"]["fallback"]; label: string }[] = [{ id: "ask", label: "Ask me which order" }, { id: "priority", label: "By priority" }, { id: "decision", label: "Decision first" }, { id: "owner", label: "By owner" }];
  return (
    <Card size="sm" data-pattern="restructure" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Reorganising</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-f`} className="text-sm leading-5">When I ask to reorganise without saying how</p>
        <RadioGroup value={w.settings.fallback} onValueChange={(v) => onSet({ fallback: v as World["settings"]["fallback"] })} aria-labelledby={`${uid}-f`} className="gap-2">
          {opts.map((o) => (
            <label key={o.id} htmlFor={`${uid}-${o.id}`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-${o.id}`} value={o.id} data-setting={`fallback-${o.id}`} /><span className="text-sm leading-5">{o.label}</span></label>
          ))}
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-m`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show where each point came from</span><span className={quiet}>&ldquo;from ¶7&rdquo; beside each point in the new version.</span></span>
        <Switch id={`${uid}-m`} data-setting="markers" checked={w.settings.markers} onCheckedChange={(v) => onSet({ markers: v })} />
      </label>
      <label htmlFor={`${uid}-r`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Merge points that say the same thing</span><span className={quiet}>Both texts are kept and the merge is named. Off: the repeat is marked.</span></span>
        <Switch id={`${uid}-r`} data-setting="merge" checked={w.merge} onCheckedChange={onMerge} />
      </label>
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Never add, drop or reword a point</span><span className={quiet}>A merge, a new heading or an added import line is always named in the check line.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className={row}>
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">In code, move whole functions</span><span className={quiet}>Never edit a line while moving. The tests run before and after.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
