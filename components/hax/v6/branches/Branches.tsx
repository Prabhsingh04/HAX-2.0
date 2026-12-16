"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ArrowRight, Check, ChevronDown, Copy, FileDiff, Lock, MessageSquare, MoreHorizontal, Pencil, Split, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { UserTurn } from "../patterns/LiveStage";
import { BRANCHABLE, CHAT_TITLE, FACT_ROWS, MAIN, byId, factsOf, path, splitOf, type Branch, type Turn, type World } from "./model";

// Branches (shadcn/ui): a separate path through the conversation that leaves the original as it was,
// as ChatGPT's "Branch in new chat" and Codex's tasks in their own worktree do.
//   · "…" on Atlas's message → Branch in new chat. The branch opens with the history up to there and a
//     "Branched from: Pricing for Northwind · message 3" line that links back. The original is unchanged;
//     a quiet line under message 3 there links to its branches.
//   · Branches, in the header: the main chat and every branch, where it split, when, and how far it
//     went. Each can be opened or renamed (Enter saves, Esc cancels).
//   · Compare: two paths side by side from where they part, with what differs (discount, price,
//     approval) on top.
//   · Bring this back: copies one answer from a branch into the main chat, marked with where it came
//     from, with Undo. Nothing else is merged.

export type Acts = {
  onBranch: (n: number) => void;
  onOpen: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onList: (open: boolean) => void;
  onDraft: (v: string) => void;
  onSend: () => void;
  onCopy: (n: number) => void;
  onBring: (id: string, n: number) => void;
  onUndoBring: (n: number) => void;
  onCompare: (open: boolean) => void;
  onPick: (side: 0 | 1, id: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const link = "rounded-sm font-medium text-foreground underline underline-offset-2 hover:no-underline";
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Where a branch split and how far it went, for the list and the shared view. */
export function reach(w: World, b: Branch) {
  const n = path(w, b.id).length;
  if (b.id === MAIN) return `Main chat · ${plural(n, "message")}`;
  return `From message ${b.from} · ${b.turns.length ? `goes to message ${n}` : "nothing asked yet"} · ${b.when}`;
}

/** Already copied into the main chat? */
const broughtAt = (w: World, id: string, n: number) => byId(w, MAIN).turns.findIndex((t) => t.from?.branch === id && t.from.n === n);

/** "…" on Atlas's message in the main chat: Branch in new chat, as ChatGPT has it. */
function MoreMenu({ n, a, box }: { n: number; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={280} label={`Message ${n}`} returnFocus={false}
      trigger={<Button type="button" size="icon-sm" variant="ghost" aria-label={`More for message ${n}`} data-action="more" data-n={n} className="text-muted-foreground"><MoreHorizontal aria-hidden /></Button>}>
      <DropdownMenuItem data-action="branch" data-n={n} className="items-start py-1.5" onSelect={() => a.onBranch(n)}>
        <Split aria-hidden className="mt-0.5" />
        <span className="flex flex-col gap-0.5"><span>Branch in new chat</span><span className="text-xs leading-4 text-muted-foreground">Goes on from message {n}. This chat stays as it is.</span></span>
      </DropdownMenuItem>
    </FlyoutMenu>
  );
}

/** One of Maya's messages and Atlas's answer, with what can be done with it here. */
function TurnView({ w, a, t, n, b, box }: { w: World; a: Acts; t: Turn; n: number; b: Branch; box: RefObject<HTMLDivElement | null> }) {
  const isMain = b.id === MAIN;
  const own = !isMain && n > b.from;
  const splits = isMain && w.settings.showSplits ? w.branches.filter((x) => x.id !== MAIN && x.from === n) : [];
  const src = t.from ? w.branches.find((x) => x.id === t.from!.branch) : undefined;
  const at = own ? broughtAt(w, b.id, n) : -1;
  return (
    <>
      {t.ask && <UserTurn>{t.ask}</UserTurn>}
      <section data-msg={n} tabIndex={-1} aria-label={`Atlas, message ${n}${t.from ? ", brought back from a branch" : ""}`} className="flex flex-col gap-1.5 outline-offset-2">
        {t.from && src && (
          <p data-brought className={cn(quiet, "flex flex-wrap items-center gap-x-1.5 gap-y-1")}>
            <Split aria-hidden className="size-3.5" />
            <span>From branch &ldquo;{src.name}&rdquo; · message {t.from.n}</span>
            <span aria-hidden>·</span>
            <button type="button" data-action="open-source" className={link} onClick={() => a.onOpen(src.id)}>Open branch</button>
            <span aria-hidden>·</span>
            <button type="button" data-action="undo-bring" className={link} onClick={() => a.onUndoBring(n)}>Undo</button>
          </p>
        )}
        <div className={cn("flex flex-col gap-1.5 text-sm leading-6", t.from && "border-l-2 border-primary/40 pl-3")}>
          {t.answer.map((p, i) => <p key={i} className={i === 0 && t.answer.length > 2 ? "font-medium" : undefined}>{p}</p>)}
        </div>
        <div className="-ml-1.5 flex flex-wrap items-center gap-0.5">
          <Button type="button" size="icon-sm" variant="ghost" aria-label={`Copy message ${n}`} data-action="copy" className="text-muted-foreground" onClick={() => a.onCopy(n)}><Copy aria-hidden /></Button>
          {isMain && !t.from && BRANCHABLE.includes(n) && <MoreMenu n={n} a={a} box={box} />}
          {own && (at < 0
            ? <Button type="button" size="xs" variant="ghost" data-action="bring" data-n={n} className="text-muted-foreground hover:text-foreground" onClick={() => a.onBring(b.id, n)}><ArrowRight aria-hidden />Bring this back</Button>
            : <span data-brought-note className={cn(quiet, "flex items-center gap-1 px-1.5")}><Check aria-hidden className="size-3.5" />In the main chat as message {at + 1}</span>)}
          <span className={cn(quiet, "ml-1")}>Message {n}</span>
        </div>
        {splits.length > 0 && (
          <p data-splits className={cn(quiet, "flex flex-wrap items-center gap-x-1.5 gap-y-1")}>
            <Split aria-hidden className="size-3.5" />
            <span>{splits.length === 1 ? "1 branch" : `${splits.length} branches`} from here:</span>
            {splits.map((s, i) => (
              <span key={s.id} className="flex items-center gap-1.5">
                <button type="button" data-action="open-split" data-id={s.id} className={link} onClick={() => a.onOpen(s.id)}>{s.name}</button>
                {i < splits.length - 1 && <span aria-hidden>·</span>}
              </span>
            ))}
          </p>
        )}
      </section>
    </>
  );
}

/** The messages before the ones on screen, folded so the chat stays short. */
function Earlier({ turns, children }: { turns: Turn[]; children: (t: Turn, n: number) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!turns.length) return null;
  const label = turns.length === 1 ? "message 1" : `messages 1–${turns.length}`;
  return (
    <div className="flex flex-col gap-4">
      <button type="button" aria-expanded={open} aria-controls={id} data-action="earlier" onClick={() => setOpen(!open)}
        className="flex w-fit items-center gap-1 self-center rounded-full border px-3 py-1 text-xs leading-4 text-muted-foreground hover:text-foreground">
        {open ? "Hide" : "Show"} {label}<ChevronDown aria-hidden className={cn("size-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && <div id={id} className="flex flex-col gap-4">{turns.map((t, i) => children(t, i + 1))}</div>}
    </div>
  );
}

/** Branches, in the header: every path of this chat, opened or renamed from here. */
function BranchList({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [name, setName] = useState("");
  const back = useRef<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (renaming || !back.current) return;
    const sel = back.current;
    back.current = null;
    (list.current?.querySelector(sel) as HTMLElement | null)?.focus();
  }, [renaming]);
  const order = [byId(w, MAIN), ...w.branches.filter((b) => b.id !== MAIN).sort((x, y) => x.from - y.from)];
  const save = (id: string) => { if (name.trim()) a.onRename(id, name.trim()); back.current = `[data-branch-row="${id}"]`; setRenaming(null); };
  const cancel = (id: string) => { back.current = `[data-rename="${id}"]`; setRenaming(null); };
  const onKey = (e: KeyboardEvent<HTMLInputElement>, id: string) => {
    if (e.key === "Enter") { e.preventDefault(); save(id); }
  };
  return (
    <FlyoutPanel open={w.listOpen} onOpenChange={(o) => { if (!o) setRenaming(null); a.onList(o); }} box={box} side="bottom" width={340} label="Branches" returnFocus
      trigger={<Button type="button" size="xs" variant="ghost" data-action="branches" className={toolClass}><Split aria-hidden />Branches<Badge variant="secondary" className="ml-0.5 h-4 px-1.5 text-[10px]">{w.branches.length}</Badge></Button>}>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium leading-5">Branches of this chat</p>
        <ul ref={list} aria-label="Branches" className="flex flex-col gap-0.5">
          {order.map((b) => {
            const current = b.id === w.current;
            return (
              <li key={b.id} className={cn("flex items-start gap-1", b.id !== MAIN && "ml-3 border-l pl-2")}>
                {renaming === b.id ? (
                  <div className="flex min-w-0 flex-1 items-center gap-1 py-0.5">
                    <Input data-rename-input aria-label={`New name for ${b.name}`} value={name} autoFocus onChange={(e) => setName(e.target.value)} onKeyDown={(e) => onKey(e, b.id)} className="h-7 text-sm" />
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Save name" data-action="rename-save" onClick={() => save(b.id)}><Check aria-hidden /></Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancel renaming" data-action="rename-cancel" onClick={() => cancel(b.id)}><X aria-hidden /></Button>
                  </div>
                ) : (
                  <>
                    <button type="button" data-branch-row={b.id} aria-current={current ? "true" : undefined} onClick={() => a.onOpen(b.id)}
                      className="flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md px-1.5 py-1 text-left hover:bg-muted aria-[current=true]:bg-muted">
                      <span className="flex w-full items-center gap-1.5 text-sm leading-5">
                        {b.id === MAIN ? <MessageSquare aria-hidden className="size-3.5 shrink-0" /> : <Split aria-hidden className="size-3.5 shrink-0" />}
                        <span className="truncate">{b.name}</span>
                        {current && <span className="ml-auto flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="size-3" />Open</span>}
                      </span>
                      <span className={quiet}>{reach(w, b)}</span>
                    </button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Rename ${b.name}`} data-rename={b.id} className="text-muted-foreground" onClick={() => { setName(b.name); setRenaming(b.id); }}><Pencil aria-hidden /></Button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-2 border-t pt-2">
          <span className={cn(quiet, "mr-auto")}>Branching never changes the original.</span>
          <Button type="button" size="xs" variant="outline" data-action="list-compare" disabled={w.branches.length < 2} onClick={() => a.onCompare(true)}><FileDiff aria-hidden />Compare two</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

/** The path shown on one side of Compare, picked from a menu. */
function PickMenu({ w, side, a, box }: { w: World; side: 0 | 1; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const id = w.compare[side];
  const label = side === 0 ? "Left side" : "Right side";
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={260} label={label}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="pick" data-side={side} aria-label={`${label}: ${byId(w, id).name}. Change`} className={cn(toolClass, "-ml-2 h-auto max-w-full justify-start py-1 text-sm font-medium text-foreground")}>
        {id === MAIN ? <MessageSquare aria-hidden /> : <Split aria-hidden />}<span className="truncate">{byId(w, id).name}</span><ChevronDown aria-hidden />
      </Button>}>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={id} onValueChange={(v) => a.onPick(side, v)}>
        {w.branches.map((b) => (
          <DropdownMenuRadioItem key={b.id} value={b.id} data-pick={b.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{b.name}</span><span className="text-xs leading-4 text-muted-foreground">{b.id === MAIN ? "Main chat" : `From message ${b.from}`}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** Compare: two paths side by side from where they part, with what differs on top. */
function Compare({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const [l, r] = w.compare;
  const s = splitOf(w, l, r);
  const base = Number.isFinite(s) ? byId(w, MAIN).turns[s - 1] : undefined;
  const fl = factsOf(w, l), fr = factsOf(w, r);
  const diffs = FACT_ROWS.filter((x) => fl[x.key] !== fr[x.key]);
  return (
    <section data-compare aria-labelledby={`${uid}-h`} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h4 id={`${uid}-h`} data-compare-title tabIndex={-1} className="flex items-center gap-1.5 text-sm font-medium leading-5 outline-offset-2"><FileDiff aria-hidden className="size-4" />Compare branches</h4>
        <Button type="button" size="xs" variant="ghost" data-action="compare-close" className="ml-auto" onClick={() => a.onCompare(false)}><X aria-hidden />Close</Button>
      </div>
      {base && <p className={quiet}>Both start from message {s}: &ldquo;{base.answer[0]}&rdquo;</p>}
      {diffs.length ? (
        <table data-diffs className="w-full border-separate border-spacing-0 overflow-hidden rounded-lg border text-left text-xs leading-4">
          <caption className="sr-only">What differs</caption>
          <thead className="bg-muted/60">
            <tr><th scope="col" className="px-2.5 py-1.5 font-medium">What differs</th><th scope="col" className="px-2.5 py-1.5 font-medium">{byId(w, l).name}</th><th scope="col" className="px-2.5 py-1.5 font-medium">{byId(w, r).name}</th></tr>
          </thead>
          <tbody>
            {diffs.map((d) => (
              <tr key={d.key}><th scope="row" className="border-t px-2.5 py-1.5 font-normal text-muted-foreground">{d.label}</th><td className="border-t px-2.5 py-1.5">{fl[d.key]}</td><td className="border-t px-2.5 py-1.5">{fr[d.key]}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p className={cn(quiet, "rounded-lg border px-2.5 py-1.5")}>Same terms on both sides so far.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {([0, 1] as const).map((side) => {
          const id = w.compare[side];
          const b = byId(w, id);
          const p = path(w, id);
          const after = p.slice(Number.isFinite(s) ? s : 0);
          const first = (Number.isFinite(s) ? s : 0) + 1;
          return (
            <div key={side} role="group" aria-label={`${side === 0 ? "Left" : "Right"}: ${b.name}`} data-side={side} className="flex min-w-0 flex-col gap-2 rounded-xl border p-3">
              <PickMenu w={w} side={side} a={a} box={box} />
              <p className={quiet}>{id === MAIN ? "Main chat" : "Branch"} · {after.length ? (after.length === 1 ? `message ${first}` : `messages ${first}–${p.length}`) : `nothing after message ${first - 1}`}</p>
              {after.map((t, k) => {
                const n = first + k;
                const own = id !== MAIN && n > b.from;
                const at = own ? broughtAt(w, id, n) : -1;
                return (
                  <div key={k} className="flex flex-col gap-1.5">
                    {t.ask && <p className="w-fit max-w-full self-end rounded-xl bg-muted px-2.5 py-1.5 text-xs leading-4">{t.ask}</p>}
                    {t.from && <p className={cn(quiet, "flex items-center gap-1")}><Split aria-hidden className="size-3" />Brought back from a branch</p>}
                    <div className="flex flex-col gap-1 text-sm leading-5">{t.answer.map((x, i) => <p key={i}>{x}</p>)}</div>
                    {own && (at < 0
                      ? <Button type="button" size="xs" variant="outline" data-action="bring" data-n={n} className="w-fit" onClick={() => a.onBring(id, n)}><ArrowRight aria-hidden />Bring this back</Button>
                      : <span className={cn(quiet, "flex items-center gap-1")}><Check aria-hidden className="size-3.5" />In the main chat as message {at + 1}</span>)}
                  </div>
                );
              })}
              <Button type="button" size="xs" variant="ghost" data-action="compare-open" data-id={id} className="mt-auto w-fit text-muted-foreground" onClick={() => a.onOpen(id)}>Open {id === MAIN ? "the main chat" : "this branch"}</Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Chat: the chat or branch on screen, its header (Branches, Compare), and the prompt box. */
export function BranchesChat({ w, a }: { w: World; a: Acts }) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const b = byId(w, w.current);
  const isMain = b.id === MAIN;
  const p = path(w, b.id);
  const start = isMain ? Math.min(2, p.length) : Math.max(0, b.from - 1);
  const turn = (t: Turn, n: number) => <TurnView key={n} w={w} a={a} t={t} n={n} b={b} box={frame} />;
  return (
    <div ref={frame} data-pattern="branches" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5 border-b pb-3">
        <div className="flex items-center gap-2">
          <AgentMark agent={AGENTS.atlas} />
          <h3 data-chat-title tabIndex={-1} className="flex min-w-0 items-center gap-1.5 text-sm font-medium leading-5 outline-offset-2">
            {!isMain && <Split aria-hidden className="size-4 shrink-0" />}<span className="truncate">{b.name}</span>
            {!isMain && <span className="sr-only">, a branch</span>}
          </h3>
          <span className="ml-auto flex shrink-0 items-center gap-1">
            <BranchList w={w} a={a} box={frame} />
            <Button type="button" size="xs" variant="ghost" data-action="compare" aria-pressed={w.view === "compare"} disabled={w.branches.length < 2} className={toolClass} onClick={() => a.onCompare(w.view !== "compare")}><FileDiff aria-hidden />Compare</Button>
          </span>
        </div>
        {!isMain && (
          <p data-branched-from className={cn(quiet, "flex flex-wrap items-center gap-x-1.5 pl-9")}>
            <span>Branched from:</span>
            <button type="button" data-action="back" className={link} onClick={() => a.onOpen(MAIN)}>{CHAT_TITLE}</button>
            <span>· message {b.from}</span>
          </p>
        )}
      </div>
      {w.view === "compare" ? <Compare w={w} a={a} box={frame} /> : (
        <ChatShell minHeight={380}
          composer={
            <Composer box={box} value={w.draft} onChange={a.onDraft} onSend={a.onSend}
              placeholder={isMain ? "Reply to Atlas" : "Reply in this branch"}
              tools={!isMain ? <span className={cn(quiet, "flex items-center gap-1 px-2")}><Split aria-hidden className="size-3.5" />In this branch only</span> : undefined} />
          }>
          <Earlier turns={p.slice(0, start)}>{turn}</Earlier>
          {p.slice(start).map((t, i) => {
            const n = start + i + 1;
            return (
              <div key={n} className="flex flex-col gap-4">
                {turn(t, n)}
                {!isMain && n === b.from && (
                  <div data-split-line role="separator" aria-label={`Branch starts after message ${n}`} className="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /><Split aria-hidden className="size-3.5" />Branch starts here<span className="h-px flex-1 bg-border" />
                  </div>
                )}
              </div>
            );
          })}
          {!isMain && !b.turns.length && <p data-branch-empty className={cn(quiet, "text-center")}>Ask something to take this branch another way. The original stays as it was.</p>}
        </ChatShell>
      )}
    </div>
  );
}

/** Shared UI: Jordan opens Maya's shared link. He sees the main chat; branches only if she shares them. */
export function BranchesShared({ w, onAsk }: { w: World; onAsk: () => void }) {
  const uid = useId();
  const main = byId(w, MAIN);
  const others = w.branches.filter((b) => b.id !== MAIN);
  const shown = main.turns.slice(-2);
  return (
    <Card size="sm" data-pattern="branches" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHAT_TITLE} · shared chat</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Shared by Maya Chen · you&apos;re Jordan Lee · read only</p>
      </div>
      <p className={quiet}>The main chat · {plural(main.turns.length, "message")}. Showing the last {shown.length}.</p>
      <div className="flex flex-col gap-3">
        {shown.map((t, i) => {
          const src = t.from ? w.branches.find((x) => x.id === t.from!.branch) : undefined;
          return (
            <div key={i} className="flex flex-col gap-1.5">
              {t.ask && <p className="max-w-[85%] self-end rounded-2xl bg-muted px-3 py-2 text-sm leading-5">{t.ask}</p>}
              {src && <p data-shared-brought className={cn(quiet, "flex items-center gap-1.5")}><Split aria-hidden className="size-3.5" />From Maya&apos;s branch &ldquo;{src.name}&rdquo;</p>}
              <div className={cn("flex flex-col gap-1 text-sm leading-6", src && "border-l-2 border-primary/40 pl-3")}>{t.answer.map((x, k) => <p key={k}>{x}</p>)}</div>
            </div>
          );
        })}
      </div>
      {w.settings.shareBranches ? (
        <div className="flex flex-col gap-1.5 border-t pt-3">
          <p className="text-xs leading-4 text-muted-foreground">Maya shared her branches too:</p>
          <ul aria-label="Shared branches" className="flex flex-col gap-1">
            {others.map((b) => <li key={b.id} className="flex items-center gap-1.5 text-sm leading-5"><Split aria-hidden className="size-3.5 shrink-0" /><span className="truncate">{b.name}</span><span className={cn(quiet, "ml-auto shrink-0")}>{b.turns.length ? `message ${b.from} → ${path(w, b.id).length}` : `from message ${b.from}`}</span></li>)}
          </ul>
        </div>
      ) : w.shared.asked ? (
        <p data-shared-asked tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya. Her branches show here if she shares them.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />{others.length === 1 ? "Maya's branch is" : `Maya's ${others.length} branches are`} private to her.</span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-ask" onClick={onAsk}>Ask Maya to share them</Button>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: naming, where splits show, and whether branches go with a shared link. */
export function BranchesSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  return (
    <Card size="sm" data-pattern="branches" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Branches</p>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep the original as it was</span><span className={quiet}>A branch copies the chat up to that message. Answers brought back say which branch they came from.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <label htmlFor={`${uid}-n`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Name branches for me</span><span className={quiet}>Atlas names a branch after its first answer. You can rename it.</span></span>
        <Switch id={`${uid}-n`} data-setting="auto-name" checked={w.settings.autoName} onCheckedChange={(v) => onSet({ autoName: v })} />
      </label>
      <label htmlFor={`${uid}-s`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show where branches split off</span><span className={quiet}>A line under the message in the main chat links to its branches.</span></span>
        <Switch id={`${uid}-s`} data-setting="show-splits" checked={w.settings.showSplits} onCheckedChange={(v) => onSet({ showSplits: v })} />
      </label>
      <label htmlFor={`${uid}-sh`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Include branches when I share a chat</span><span className={quiet}>Off: people with the link see only the main chat.</span></span>
        <Switch id={`${uid}-sh`} data-setting="share-branches" checked={w.settings.shareBranches} onCheckedChange={(v) => onSet({ shareBranches: v })} />
      </label>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">To keep two versions of one message, edit it instead: they stay in place behind a ‹ 1 / 2 › pager, with no name or list.</p>
    </Card>
  );
}
