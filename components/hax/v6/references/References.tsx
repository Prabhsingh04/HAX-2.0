"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight, Copy, FileText, Globe, LayoutDashboard, Link2, ListTodo, Lock, Mail, MoreHorizontal, RotateCcw, Search, TriangleAlert, UserRound, Users, X, Ban, Check } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import { ASK, KIND_LABEL, QUERIES, READ_STEPS, SOURCES, USED, answerFor, counts, sourceOf, type Group, type Kind, type Source, type SourceId, type World } from "./model";

// References (shadcn/ui): the whole list of sources behind one answer. ChatGPT puts a Sources button
// under the answer (the sites' icons stacked on it) that opens a side panel, cited sources first and
// then “More” it read; Claude opens “Searched the web” to each query and its results, and lists the
// tools and files it used in “Used in this session”; Codex lists the files it read. Here: a row above
// the answer opens to each search and file; Sources opens a panel in three groups (cited, read but not
// cited, couldn't open), each source with its title, where it's from, its date, what it gave the
// answer, and a label when it's the person's own file, email or connected app; an old source says how
// old; and any cited source can be left out, with the answer written again without it.

export type Acts = {
  onSearches: (v: boolean) => void; onPanel: (v: boolean) => void; onSession: (v: boolean) => void;
  onLeave: (id: SourceId) => void; onRestore: () => void; onNote: (text: string) => void;
};

const KIND_ICON: Record<Kind, ReactNode> = {
  web: <Globe aria-hidden className="size-3" />,
  file: <FileText aria-hidden className="size-3" />,
  app: <LayoutDashboard aria-hidden className="size-3" />,
  email: <Mail aria-hidden className="size-3" />,
};

/** The source's little icon: the site's letter for the web, the app's icon for the person's own things. */
function Mark({ s, className = "" }: { s: Source; className?: string }) {
  return (
    <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border bg-background text-[10px] font-semibold leading-none text-muted-foreground ${className}`}>
      {s.kind === "web" ? s.mark : KIND_ICON[s.kind]}
    </span>
  );
}

/** Web sources say nothing extra; the person's own files, email and apps are labelled as theirs. */
function KindBadge({ kind }: { kind: Kind }) {
  if (kind === "web") return null;
  return <Badge variant="outline" className="gap-1 font-normal"><UserRound aria-hidden className="size-3" />{KIND_LABEL[kind]}</Badge>;
}

/** Claude's “Searched the web” row: each search with what it found, then each file and app it read. */
function SearchesRow({ w, a, uid }: { w: World; a: Acts; uid: string }) {
  const web = SOURCES.filter((s) => s.kind === "web");
  return (
    <div className="flex flex-col gap-2">
      <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-expanded={w.searches} aria-controls={`${uid}-searches`} data-action="searches" onClick={() => a.onSearches(!w.searches)}>
        <Search aria-hidden />Searched the web, read {READ_STEPS.length} of your files and apps
        {w.searches ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
      </Button>
      {w.searches && (
        <ol id={`${uid}-searches`} aria-label="What Atlas searched and read, in order" className="flex flex-col divide-y rounded-xl border">
          {QUERIES.map((q) => (
            <li key={q.id} className="flex flex-col gap-1.5 px-3 py-2.5">
              <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4"><span className="text-muted-foreground">Searched the web</span><span className="font-medium">{q.text}</span><span className="text-muted-foreground">· {web.filter((s) => s.via === q.id).length} results</span></span>
              <ul className="flex flex-col gap-1">
                {web.filter((s) => s.via === q.id).map((s) => (
                  <li key={s.id} className="flex items-center gap-2 text-xs leading-4">
                    <Mark s={s} className="size-4 text-[9px]" />
                    <span className="min-w-0 flex-1 truncate">{s.title}</span>
                    <span className="shrink-0 text-muted-foreground">{s.group === "failed" ? "couldn't open" : s.site}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {READ_STEPS.map((r) => {
            const s = sourceOf(r.id);
            return (
              <li key={r.id} className="flex items-center gap-2 px-3 py-2 text-xs leading-4">
                <Mark s={s} className="size-4" />
                <span className="text-muted-foreground">{r.what}</span><span className="min-w-0 flex-1 truncate font-medium">{s.title}</span>
                <span className="shrink-0 text-muted-foreground">{r.tool}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** One source in the panel: what it is, where from, when, whose, what it gave the answer, and its menu. */
function SourceItem({ s, a }: { s: Source; a: Acts }) {
  const [open, setOpen] = useState(false);
  const where = s.kind === "web" ? s.site : s.kind === "app" ? "Salesforce" : s.kind === "email" ? "Gmail" : "Drive";
  return (
    <li data-source={s.id} className="flex gap-2.5">
      <Mark s={s} className="mt-0.5" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm font-medium leading-5">{s.title}</span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">{s.site} · {s.date}<KindBadge kind={s.kind} /></span>
        {s.old && <span className="flex items-start gap-1 text-xs leading-4"><TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{s.old}</span>}
        {s.used && <span className="text-xs leading-4"><span className="text-muted-foreground">Used for: </span>{s.used}</span>}
        {s.failed && <span className="flex items-start gap-1 text-xs leading-4"><Ban aria-hidden className="mt-px size-3.5 shrink-0" />{s.failed}</span>}
      </div>
      <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={250} label={`${s.title}: actions`}
        trigger={<Button type="button" size="icon-sm" variant="ghost" className="shrink-0" aria-label={`More for ${s.title}`} data-menu={s.id}><MoreHorizontal aria-hidden /></Button>}>
        <DropdownMenuItem data-open={s.id} onSelect={() => a.onNote(s.group === "failed" ? `Opens ${s.site} in a new tab. It may ask you to sign in.` : `Opens “${s.title}” in ${where}, in a new tab.`)}><Link2 aria-hidden />Open in {where}</DropdownMenuItem>
        <DropdownMenuItem data-copy={s.id} onSelect={() => a.onNote("Link copied.")}><Copy aria-hidden />Copy link</DropdownMenuItem>
        {s.group === "cited" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-leave={s.id} className="items-start py-1.5" onSelect={() => a.onLeave(s.id)}>
              <RotateCcw aria-hidden className="mt-0.5" />
              <span className="flex flex-col gap-0.5"><span>Leave out and answer again</span><span className="text-xs leading-4 text-muted-foreground">Atlas writes the answer again without it. You can put it back.</span></span>
            </DropdownMenuItem>
          </>
        )}
      </FlyoutMenu>
    </li>
  );
}

const GROUP_TITLE: Record<Group, string> = { cited: "Cited in the answer", more: "More: read, not cited", failed: "Couldn't open" };

/** ChatGPT's Sources panel: cited first, then what it read but didn't cite, then what it couldn't open. */
function SourcesPanel({ w, a, uid }: { w: World; a: Acts; uid: string }) {
  const c = counts(w);
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); a.onPanel(false); } };
  const groups: Group[] = w.showMore ? ["cited", "more", "failed"] : ["cited", "failed"];
  return (
    <aside role="dialog" aria-modal={false} aria-labelledby={`${uid}-src`} data-sources-panel onKeyDown={onKey}
      className="absolute inset-y-0 right-0 z-10 flex w-[min(360px,100%)] flex-col border-l bg-background shadow-lg">
      <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <h3 id={`${uid}-src`} data-sources-heading tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">Sources</h3>
          <p className="text-xs leading-4 text-muted-foreground">Behind Atlas's answer to “{ASK}”</p>
        </div>
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Close sources" data-action="close-sources" onClick={() => a.onPanel(false)}><X aria-hidden /></Button>
      </div>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-3">
        {groups.map((g) => {
          const list = SOURCES.filter((s) => s.group === g && s.id !== w.leftOut);
          return (
            <section key={g} aria-label={`${GROUP_TITLE[g]}, ${list.length}`} className="flex flex-col gap-2.5">
              <h4 className="text-xs font-medium leading-4 text-muted-foreground">{GROUP_TITLE[g]} · {list.length}</h4>
              <ul className="flex flex-col gap-3">{list.map((s) => <SourceItem key={s.id} s={s} a={a} />)}</ul>
            </section>
          );
        })}
        {!w.showMore && <p className="text-xs leading-4 text-muted-foreground">{c.more} more that Atlas read but didn't cite are hidden. Settings can list them.</p>}
        {w.leftOut && (
          <section aria-label="Left out by you, 1" className="flex flex-col gap-2 border-t pt-3">
            <h4 className="text-xs font-medium leading-4 text-muted-foreground">Left out by you · 1</h4>
            <div className="flex items-start gap-2.5">
              <Mark s={sourceOf(w.leftOut)} className="mt-0.5" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-sm leading-5 text-muted-foreground line-through">{sourceOf(w.leftOut).title}</span>
                <Button type="button" size="sm" variant="outline" className="h-7 self-start px-2 text-xs" data-action="restore-panel" onClick={a.onRestore}><RotateCcw aria-hidden />Put it back</Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}

/** Claude's “Used in this session”, from the conversation's header. */
function SessionButton({ w, a }: { w: World; a: Acts }) {
  return (
    <FlyoutPanel open={w.session} onOpenChange={a.onSession} side="bottom" width={300} label="Used in this session"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="session" className={`ml-auto ${toolClass}`}><ListTodo aria-hidden />Used in this session</Button>}>
      <div data-session className="flex flex-col gap-2.5">
        <p className="text-sm font-medium leading-5">Used in this session</p>
        <ul className="flex flex-col gap-2">
          {USED.map((u) => (
            <li key={u.tool} className="flex items-center justify-between gap-3 text-xs leading-4"><span className="font-medium">{u.tool}</span><span className="text-muted-foreground">{u.detail}</span></li>
          ))}
        </ul>
        <p className="border-t pt-2 text-xs leading-4 text-muted-foreground">Sources under each answer list exactly what that answer used.</p>
      </div>
    </FlyoutPanel>
  );
}

/** Chat: the searches row above the answer, the Sources button under it, and the panel it opens. */
export function ReferencesChat({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [reply, setReply] = useState("");
  const c = counts(w);
  const stack = SOURCES.filter((s) => s.group === "cited" && s.id !== w.leftOut).slice(0, 3);
  const text = answerFor(w.leftOut);
  return (
    <div data-pattern="references" className="relative flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
        <SessionButton w={w} a={a} />
      </div>
      <ChatShell minHeight={500}
        composer={<Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" />}>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
        {w.showSearches && <SearchesRow w={w} a={a} uid={uid} />}
        <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2.5 outline-offset-2">
          {w.leftOut && (
            <p data-left-out className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted px-3 py-2 text-xs leading-4">
              <span>Answered again without “{sourceOf(w.leftOut).title}”.</span>
              <Button type="button" size="sm" variant="ghost" className="h-6 px-1.5 text-xs" data-action="restore" onClick={a.onRestore}><RotateCcw aria-hidden />Put it back</Button>
            </p>
          )}
          {text.map((p, i) => <p key={i} className="text-sm leading-6">{p}</p>)}
          <div className="flex flex-wrap items-center gap-1">
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Copy answer" onClick={() => a.onNote("Answer copied, with its sources listed at the end.")}><Copy aria-hidden /></Button>
            <Button type="button" size="sm" variant="ghost" className={`rounded-full ${toolClass}`} aria-expanded={w.panel} aria-haspopup="dialog"
              aria-label={`Sources: ${c.cited} cited, ${w.showMore ? `${c.more} more read, ` : ""}${c.failed} couldn't open`} data-action="sources" onClick={() => a.onPanel(!w.panel)}>
              <span aria-hidden className="flex -space-x-1.5">{stack.map((s) => <Mark key={s.id} s={s} className="ring-2 ring-background" />)}</span>
              Sources
            </Button>
          </div>
        </section>
      </ChatShell>
      {w.panel && <SourcesPanel w={w} a={a} uid={uid} />}
    </div>
  );
}

/** Shared UI: Maya shares the answer in #deals; Jordan sees its sources, but Maya's files stay hers. */
export function ReferencesShared({ w, onAsk }: { w: World; onAsk: () => void }) {
  const uid = useId();
  const shown = SOURCES.filter((s) => s.kind !== "email" && s.id !== w.leftOut && (w.showMore || s.group !== "more"));
  const own = shown.filter((s) => s.kind === "file");
  return (
    <Card size="sm" data-pattern="references" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#deals · Maya Chen shared an answer from Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people can see this · you're Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p className="text-xs leading-4 text-muted-foreground">{ASK}</p>
        {answerFor(w.leftOut).map((p, i) => <p key={i} className="text-sm leading-5">{p}</p>)}
      </div>
      <section aria-label="Sources, as you see them" className="flex flex-col gap-2.5 border-t pt-3">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Sources · as you see them</h4>
        <ul className="flex flex-col gap-2.5">
          {shown.map((s) => (
            <li key={s.id} className="flex gap-2.5">
              <Mark s={s} className="mt-0.5" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm leading-5">{s.title}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
                  {s.site} · {s.date}
                  {s.kind === "file" && <Badge variant="outline" className="gap-1 font-normal"><Lock aria-hidden className="size-3" />Maya's file · no access</Badge>}
                  {s.kind === "app" && <Badge variant="outline" className="gap-1 font-normal"><UserRound aria-hidden className="size-3" />Connected app · you can open it</Badge>}
                  {s.group === "failed" && <span>· couldn't open</span>}
                  {s.group === "more" && <span>· read, not cited</span>}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />1 private email Atlas read for Maya isn't listed here.</p>
        {w.asked ? (
          <p data-asked tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Asked Maya for access to {own.length} {own.length === 1 ? "file" : "files"}. Nothing is shared until she says yes.</p>
        ) : own.length > 0 && (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="ask-access" onClick={onAsk}>Ask Maya for access to {own.length} {own.length === 1 ? "file" : "files"}</Button>
        )}
      </section>
    </Card>
  );
}

/** Settings panel: show the searches, list what it read but didn't cite; own things always labelled. */
export function ReferencesSettings({ w, onSearches, onMore }: { w: World; onSearches: (v: boolean) => void; onMore: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="references" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Sources</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-s`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show what Atlas searched above each answer</span><span className="text-xs leading-4 text-muted-foreground">{w.showSearches ? "On: one row that opens to each search and each file it read." : "Off: only the Sources button under the answer."}</span></label>
        <Switch id={`${uid}-s`} data-setting="searches" checked={w.showSearches} onCheckedChange={onSearches} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-m`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">List sources Atlas read but didn't cite</span><span className="text-xs leading-4 text-muted-foreground">{w.showMore ? "On: they're under “More” in Sources." : "Off: Sources lists only what the answer cites, and what it couldn't open."}</span></label>
        <Switch id={`${uid}-m`} data-setting="more" checked={w.showMore} onCheckedChange={onMore} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Your files, email and connected apps are labelled</span><span className="text-xs leading-4 text-muted-foreground">So you can tell them from the web. In a shared answer, others see your files but can't open them, and your email isn't listed.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Sources Atlas couldn't open are listed</span><span className="text-xs leading-4 text-muted-foreground">With why (a paywall, an error), so nothing looks read that wasn't.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
