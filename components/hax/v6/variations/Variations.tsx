"use client";
import { Fragment, useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Lock, Pencil, RotateCcw, Split, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ASK, ASK_EDITED, ASK_IMAGE, IMAGES, RETRIES, SHARED, VERSIONS, current, words, type Count, type RetryId, type VersionId, type World } from "./model";

// Variations (shadcn/ui): more than one output for a request, kept side by side in time rather than
// swapped. Claude and ChatGPT put Retry under the answer, with a menu of ways to try again, and step
// through the answers with a “‹ 2 / 3 ›” pager; ChatGPT sometimes asks “Which response do you prefer?”;
// editing a sent message branches the conversation; Codex runs a task several times (best of N) and
// image tools return several images to pick from. Here: each version says how it was made, a retry
// option already used shows its version instead of making a copy, a comparison keeps both answers,
// an edit gets its own pager, and the prompt box sets how many versions the next message gets.

export type Acts = {
  onRetry: (id: RetryId) => void; onView: (dir: -1 | 1) => void; onPrefer: (id: VersionId) => void;
  onEdit: (v: boolean) => void; onSendEdit: () => void; onBranch: (dir: -1 | 1) => void;
  onCount: (n: Count) => void; onSendImage: () => void; onPick: (i: number) => void;
};

const quiet = "gap-1 px-2 font-normal text-muted-foreground hover:text-foreground";

/** “‹ 2 / 3 ›”: steps through versions; the one on screen is the one the conversation continues from. */
function Pager({ name, i, n, onStep, unit }: { name: string; i: number; n: number; onStep: (dir: -1 | 1) => void; unit: string }) {
  return (
    <span role="group" aria-label={`${unit}s`} data-pager={name} className="flex items-center text-xs tabular-nums leading-4 text-muted-foreground">
      <Button type="button" size="icon-sm" variant="ghost" aria-label={`Previous ${unit.toLowerCase()}`} data-dir="prev" disabled={i === 0} onClick={() => onStep(-1)}><ChevronLeft aria-hidden /></Button>
      <span aria-label={`${unit} ${i + 1} of ${n}`}>{i + 1} / {n}</span>
      <Button type="button" size="icon-sm" variant="ghost" aria-label={`Next ${unit.toLowerCase()}`} data-dir="next" disabled={i === n - 1} onClick={() => onStep(1)}><ChevronRight aria-hidden /></Button>
    </span>
  );
}

/** Retry, with the ways to try again in a menu; one already used says which version it made. */
function RetryMenu({ w, a }: { w: World; a: Acts }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={280} label="Try again" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" className={quiet} data-action="retry"><RotateCcw aria-hidden />Retry<ChevronDown aria-hidden /></Button>}>
      {RETRIES.map((r) => {
        const made = w.a.indexOf(r.makes);
        const again = r.id === "again" && w.a.includes("a6");
        const note = again ? `Made already: shows your preferred version` : made >= 0 ? `Made already: shows version ${made + 1}` : r.id === "again" && w.settings.compare ? "You may be asked to pick between two" : r.note;
        return (
          <Fragment key={r.id}>
            {r.id === "pro" && <><DropdownMenuSeparator /><DropdownMenuLabel className="text-xs font-normal text-muted-foreground">With another model</DropdownMenuLabel></>}
            <DropdownMenuItem data-retry={r.id} className="items-start py-1.5" onSelect={() => a.onRetry(r.id)}>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm leading-5">{r.label}</span>
                <span data-menu-note className="text-xs leading-4 text-muted-foreground">{note}</span>
              </span>
              {(made >= 0 || again) && <Check aria-hidden className="mt-0.5" />}
            </DropdownMenuItem>
          </Fragment>
        );
      })}
    </FlyoutMenu>
  );
}

/** The answer on screen: how it was made, the email lines, and Copy · Retry · the pager. */
function Answer({ w, a }: { w: World; a: Acts }) {
  const { list, view } = current(w);
  const v = VERSIONS[list[view]];
  const other = w.preferred && w.a.includes("a5") && w.a.includes("a6") ? (w.preferred === "a5" ? "a6" : "a5") : null;
  return (
    <article data-answer={v.id} tabIndex={-1} aria-label={`Atlas's answer, version ${view + 1} of ${list.length}`} className="flex flex-col gap-2 outline-offset-2">
      {list.length > 1 && (
        <p data-version-how className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
          <span>Version {view + 1} · {v.how} · {words(v)} words</span>
          {w.preferred === v.id && <Badge variant="secondary" className="gap-1"><Check aria-hidden className="size-3" />You preferred this</Badge>}
          {other === v.id && <span>· Not picked in the comparison, kept</span>}
        </p>
      )}
      <p className="text-sm leading-6"><span className="font-medium">Subject:</span> {v.subject}</p>
      <p className="text-sm leading-6">{v.body}</p>
      <div className="flex flex-wrap items-center gap-1">
        <Button type="button" size="sm" variant="ghost" className={quiet} data-action="copy"><Copy aria-hidden />Copy</Button>
        {w.branch === 0 ? <RetryMenu w={w} a={a} /> : <Button type="button" size="sm" variant="ghost" className={quiet} disabled title="Retry is shown on the first branch in this example"><RotateCcw aria-hidden />Retry</Button>}
        {list.length > 1 && <Pager name="answer" unit="Version" i={view} n={list.length} onStep={a.onView} />}
      </div>
      {list.length > 1 && <p className="text-xs leading-4 text-muted-foreground">Your next message continues from the version on screen.</p>}
    </article>
  );
}

/** “Which response do you prefer?”: two answers side by side; both are kept, the pick is shown. */
function Compare({ a }: { a: Acts }) {
  const uid = useId();
  return (
    <section data-compare tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-2.5 outline-offset-2">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Which response do you prefer?</p>
        <p className="text-xs leading-4 text-muted-foreground">Both are kept as versions. The one you pick is shown, and your next message continues from it.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["a5", "a6"] as VersionId[]).map((id, k) => (
          <Card key={id} size="sm" className="gap-2 px-3" aria-label={`Response ${k + 1}`}>
            <span className="text-xs font-medium leading-4 text-muted-foreground">Response {k + 1}</span>
            <p className="text-sm leading-5"><span className="font-medium">Subject:</span> {VERSIONS[id].subject}</p>
            <p className="text-sm leading-5">{VERSIONS[id].body}</p>
            <Button type="button" size="sm" variant="outline" className="mt-auto self-start" data-prefer={id} onClick={() => a.onPrefer(id)}>I prefer this response</Button>
          </Card>
        ))}
      </div>
    </section>
  );
}

/** The first message: Edit opens it in place; sending an edit starts a branch with its own pager. */
function Ask({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const [text, setText] = useState(ASK_EDITED);
  if (w.editing) return (
    <div data-editing className="flex w-[85%] flex-col gap-2 self-end rounded-2xl bg-muted p-3">
      <label htmlFor={`${uid}-e`} className="sr-only">Edit your message</label>
      <textarea id={`${uid}-e`} data-edit-box value={text} onChange={(e) => setText(e.target.value)} rows={3}
        className="resize-none rounded-lg border bg-background px-2.5 py-2 text-sm leading-5 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--foreground)]" />
      <p className="text-xs leading-4 text-muted-foreground">Sending starts a new branch from here. This one stays, with its answers.</p>
      <div className="flex justify-end gap-1.5">
        <Button type="button" size="sm" variant="ghost" data-action="cancel-edit" onClick={() => a.onEdit(false)}>Cancel</Button>
        <Button type="button" size="sm" data-action="send-edit" disabled={!text.trim()} onClick={a.onSendEdit}>Send</Button>
      </div>
    </div>
  );
  return (
    <div className="flex flex-col items-end gap-1">
      <p data-ask tabIndex={-1} className="max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.branch === 0 ? ASK : ASK_EDITED}</p>
      <span className="flex items-center gap-1">
        {w.branches === 1 && <Button type="button" size="sm" variant="ghost" className={quiet} data-action="edit" onClick={() => a.onEdit(true)}><Pencil aria-hidden />Edit</Button>}
        {w.branches === 2 && <Pager name="branch" unit="Edit" i={w.branch} n={2} onStep={a.onBranch} />}
      </span>
    </div>
  );
}

/** Banner images, as many as the prompt box asked for; one is picked for the email, the rest stay. */
function Images({ w, a }: { w: World; a: Acts }) {
  const n = w.imageTurn!.n;
  const shown = IMAGES.slice(0, n);
  return (
    <>
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK_IMAGE}</p>
      <section data-images tabIndex={-1} aria-label={`${n} banner ${n === 1 ? "image" : "images"}`} className="flex flex-col gap-2.5 outline-offset-2">
        <p className="text-sm leading-6">{n === 1 ? "Here's a banner for the email." : `Here are ${n} banners, made at the same time. Pick one for the email; the others stay here.`}</p>
        <div className={`grid gap-2 ${n === 1 ? "max-w-[260px]" : "grid-cols-2"}`}>
          {shown.map((img, i) => {
            const on = w.picked === i;
            return (
              <button key={img.id} type="button" data-image={i} aria-pressed={n === 1 ? undefined : on} disabled={n === 1}
                aria-label={`Image ${i + 1}: ${img.alt}${on ? ". In the email." : ""}`} onClick={() => a.onPick(i)}
                className={`group relative flex flex-col gap-1 rounded-xl p-1 text-left outline-offset-2 ${on ? "ring-2 ring-[color:var(--foreground)]" : "ring-1 ring-[color:var(--border)] hover:ring-[color:var(--foreground)]/40"} disabled:cursor-default`}>
                <span aria-hidden className="flex h-20 items-end rounded-lg p-2 text-xs font-medium text-white" style={{ background: `linear-gradient(135deg, ${img.from}, ${img.to})` }}>{img.mark}</span>
                <span className="flex items-center justify-between px-1 pb-0.5 text-xs leading-4">
                  <span>Image {i + 1}</span>
                  {on && <span className="flex items-center gap-1 font-medium"><Check aria-hidden className="size-3.5" />In the email</span>}
                </span>
              </button>
            );
          })}
        </div>
        {n > 1 && (
          <p data-picked className="text-xs leading-4 text-muted-foreground">
            {w.picked === null ? "Nothing is used until you pick one." : `Image ${w.picked + 1} is in the email draft. The other ${n - 1} stay in this chat; pick another any time.`}
          </p>
        )}
      </section>
    </>
  );
}

/** How many versions the next message gets (Codex's best of N), from the prompt box. */
function CountMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={280} label="Versions for the next message"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="count" className={toolClass}><Split aria-hidden />{w.count} {w.count === 1 ? "version" : "versions"}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
        <span className="text-sm leading-5">Versions for the next message</span>
        <span className="text-xs leading-4 text-muted-foreground">Made at the same time; you pick one. Each uses as much of your limit as one answer.</span>
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup value={String(w.count)} onValueChange={(v) => a.onCount(Number(v) as Count)}>
        {([1, 2, 3, 4] as Count[]).map((n) => (
          <DropdownMenuRadioItem key={n} value={String(n)} data-count={n}>{n} {n === 1 ? "version" : "versions"}</DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

/** Chat: the email lines with Retry and a pager, a comparison when asked, an edit that branches, and images. */
export function VariationsChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [reply, setReply] = useState(ASK_IMAGE);
  const asked = !!w.imageTurn;
  const imagesHere = w.imageTurn && w.imageTurn.branch === w.branch;
  return (
    <div data-pattern="variations" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={520}
        composer={<Composer box={box} value={asked ? "" : reply} onChange={setReply} onSend={a.onSendImage} canSend={!asked && !w.comparing && !w.editing && !!reply.trim()}
          placeholder="Reply to Atlas" tools={<CountMenu w={w} a={a} box={box} />}
          note={w.comparing ? "Pick a response above to continue." : undefined} />}>
        <Ask w={w} a={a} />
        {!w.editing && (w.comparing && w.branch === 0 ? <Compare a={a} /> : <Answer w={w} a={a} />)}
        {w.branches === 2 && w.imageTurn && !imagesHere && !w.editing && (
          <p className="text-xs leading-4 text-muted-foreground">The banner request is on the other branch.</p>
        )}
        {imagesHere && !w.editing && <Images w={w} a={a} />}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #renewals, where Maya posted two versions; teammates say which they prefer, Maya decides. */
export function VariationsShared({ w, onVote }: { w: World; onVote: (k: 0 | 1) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="variations" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{SHARED.channel} · thread</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people · you're {SHARED.viewer}</p>
      </div>
      <p className="border-t pt-3 text-sm leading-5"><span className="font-medium">{SHARED.poster}:</span> Two versions of the Northwind email from Atlas. Which should go to Dana?</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SHARED.options.map((id, k) => {
          const v = VERSIONS[id];
          const mine = w.shared.vote === k;
          const votes = SHARED.votes[k] + (mine ? 1 : 0);
          return (
            <div key={id} data-shared-version={k} tabIndex={-1} className="flex flex-col gap-2 rounded-xl border p-3 outline-offset-2">
              <span className="text-xs leading-4 text-muted-foreground">Version {k + 1} · Retry › {v.how} · {words(v)} words</span>
              <p className="text-sm leading-5"><span className="font-medium">Subject:</span> {v.subject}</p>
              <p className="text-xs leading-5">{v.body}</p>
              <span className="mt-auto flex items-center justify-between gap-2">
                <Button type="button" size="sm" variant={mine ? "secondary" : "outline"} aria-pressed={mine} data-vote={k} onClick={() => onVote(k as 0 | 1)}>{mine ? <><Check aria-hidden />Your pick</> : "Prefer this"}</Button>
                <span className="text-xs tabular-nums leading-4 text-muted-foreground">{votes} {votes === 1 ? "person prefers" : "people prefer"}</span>
              </span>
            </div>
          );
        })}
      </div>
      <p data-vote-note className="flex items-start gap-1 border-t pt-3 text-xs leading-4 text-muted-foreground">
        <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
        {w.shared.vote === null ? "Maya decides which one is sent; a vote sends nothing. Both versions stay in the thread." : `You prefer version ${w.shared.vote + 1}. Maya decides which one is sent; both stay in the thread.`}
      </p>
    </Card>
  );
}

/** Settings panel: versions per message, the occasional comparison, and keeping every version. */
export function VariationsSettings({ w, onCount, onCompare }: { w: World; onCount: (n: 1 | 2 | 4) => void; onCompare: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="variations" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm leading-5">Versions for each new message</p>
        <p className="text-xs leading-4 text-muted-foreground">You can change it for one message from the prompt box.</p>
      </div>
      <RadioGroup value={String(w.settings.count)} onValueChange={(v) => onCount(Number(v) as 1 | 2 | 4)} aria-labelledby={`${uid}-h`} className="gap-2">
        {([1, 2, 4] as const).map((n) => (
          <label key={n} htmlFor={`${uid}-${n}`} className="flex cursor-pointer items-start gap-2.5">
            <RadioGroupItem id={`${uid}-${n}`} value={String(n)} data-setting={`count-${n}`} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm leading-5">{n} {n === 1 ? "version" : "versions"}</span>
              <span className="text-xs leading-4 text-muted-foreground">{n === 1 ? "One answer; Retry for more." : `${n} at once to pick from; uses ${n}× your limit.`}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-c`} className="flex flex-col gap-0.5">
          <span className="text-sm leading-5">Sometimes ask which of two answers I prefer</span>
          <span className="text-xs leading-4 text-muted-foreground">{w.settings.compare ? "On: Try again may show two answers side by side. Both are kept." : "Off: Try again always adds one answer."}</span>
        </label>
        <Switch id={`${uid}-c`} data-setting="compare" checked={w.settings.compare} onCheckedChange={onCompare} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep every version</span><span className="text-xs leading-4 text-muted-foreground">Versions you didn't pick stay in the pager, and earlier branches stay a click away, until the chat is deleted.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
