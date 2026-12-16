"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, Copy, FileText, Lock, Paperclip, PencilLine, Plus, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSwitchItem,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ASKS, ASK_MORE, BUILT_IN, PREVIEW_ASK, SAMPLES, SAMPLE_TITLES, TEAM, TEAM_STYLE, answerOf, previewAfter, previewBefore, seenOf, styleName,
  type StyleId, type World,
} from "./model";

// Saved Styles (shadcn/ui): a way of writing kept and reused on every answer, as Claude's styles,
// ChatGPT's custom instructions and Codex's AGENTS.md do. The style menu sits in the prompt box with
// the person's, the team's and the built-in styles, the active one checked; "Create & edit styles"
// takes pasted samples, drafts plain rules the person can edit, and shows a before and after on a
// sample before saving. Every answer says which style it used; the mark opens the style's own
// controls: rename, default, share with the team, edit rules. Off for the next message leaves the
// style on for the rest.

export type Acts = {
  onMenu: (open: boolean) => void;
  onPick: (s: StyleId) => void;
  onOffOnce: (v: boolean) => void;
  onCreate: () => void;
  onAddSample: (text: string) => void;
  onRemoveSample: (i: number) => void;
  onDraft: () => void;
  onName: (v: string) => void;
  onRule: (i: number, text: string) => void;
  onRemoveRule: (i: number) => void;
  onAddRule: (text: string) => void;
  onSave: () => void;
  onBack: () => void;
  onCancel: () => void;
  onSend: (text: string) => void;
  onRename: (v: string) => void;
  onDefault: (v: boolean) => void;
  onShare: (v: boolean) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const note = (t: string) => <span data-menu-note className="text-xs leading-4 text-muted-foreground">{t}</span>;

/** The style menu in the prompt box: yours, the team's and the built-in ones; the active one checked. */
function StyleMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  return (
    <FlyoutMenu open={w.menu} onOpenChange={a.onMenu} box={box} width={320} label="Style"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="style-menu" className={toolClass}><PencilLine aria-hidden />{w.offOnce ? "No style, once" : styleName(w.active, w)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuRadioGroup value={w.active} onValueChange={(v) => a.onPick(v as StyleId)}>
        {w.saved && <>
          <DropdownMenuLabel>Your styles</DropdownMenuLabel>
          <DropdownMenuRadioItem value="mine" data-style="mine" className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{w.name}</span>{note(`${w.rules.length} rules${w.settings.defaultStyle === "mine" ? " · Default" : ""}${w.shared ? " · Shared" : ""}`)}</span>
          </DropdownMenuRadioItem>
        </>}
        <DropdownMenuLabel>{TEAM.name}</DropdownMenuLabel>
        <DropdownMenuRadioItem value="team" data-style="team" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>{TEAM_STYLE.name}</span>{note(`By ${TEAM_STYLE.owner}. Only she edits it.`)}</span>
        </DropdownMenuRadioItem>
        <DropdownMenuLabel>Built-in</DropdownMenuLabel>
        {BUILT_IN.map((b) => <DropdownMenuRadioItem key={b.id} value={b.id} data-style={b.id}>{b.label}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuSwitchItem checked={w.offOnce} disabled={w.active === "normal"} data-action="off-once" onSelect={(e) => e.preventDefault()} onCheckedChange={(v) => a.onOffOnce(!!v)}>
        Off for the next message
      </DropdownMenuSwitchItem>
      <DropdownMenuItem data-action="create-styles" onSelect={a.onCreate}><Plus aria-hidden />Create &amp; edit styles</DropdownMenuItem>
    </FlyoutMenu>
  );
}

/** The mark under an answer: which style it used. Your own style's mark opens its controls. */
function StyleMark({ w, a, style, last, box }: { w: World; a: Acts; style: StyleId | "off"; last: boolean; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(w.name);
  const uid = useId();
  if (!w.settings.mark) return null;
  if (style === "off") return <p data-style-mark className={cn(quiet, "flex items-center gap-1.5")}><PencilLine aria-hidden className="size-3.5" />No style, for this message only.{last && w.saved ? ` Your next one uses ${w.name}.` : ""}</p>;
  if (style !== "mine") return <p data-style-mark className={cn(quiet, "flex items-center gap-1.5")}><PencilLine aria-hidden className="size-3.5" />Style: {styleName(style, w)}</p>;
  return (
    <FlyoutPanel open={open} onOpenChange={(o) => { setOpen(o); if (o) setName(w.name); }} box={box} side="top" width={320} label={`Style: ${w.name}`}
      trigger={<Button type="button" size="xs" variant="ghost" data-style-mark data-action="style-mark" className={cn(toolClass, "w-fit px-1.5")}><PencilLine aria-hidden />Style: {w.name}<ChevronDown aria-hidden /></Button>}>
      <div className="flex flex-col gap-3">
        <form className="flex flex-col gap-1.5" onSubmit={(e) => { e.preventDefault(); if (name.trim() && name.trim() !== w.name) a.onRename(name.trim()); }}>
          <label htmlFor={`${uid}-n`} className={quiet}>Name</label>
          <div className="flex gap-1.5">
            <Input id={`${uid}-n`} data-rename-input value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" size="sm" variant="outline" data-action="rename" disabled={!name.trim() || name.trim() === w.name}>Rename</Button>
          </div>
        </form>
        <label htmlFor={`${uid}-d`} className="flex cursor-pointer items-start justify-between gap-3 border-t pt-3">
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Default for new chats</span><span className={quiet}>Instead of Normal.</span></span>
          <Switch id={`${uid}-d`} data-action="set-default" checked={w.settings.defaultStyle === "mine"} onCheckedChange={a.onDefault} />
        </label>
        <label htmlFor={`${uid}-s`} className="flex cursor-pointer items-start justify-between gap-3 border-t pt-3">
          <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Share with {TEAM.name}</span><span className={quiet}>{TEAM.people} people can use it. Only you edit it.</span></span>
          <Switch id={`${uid}-s`} data-action="share" checked={w.shared} onCheckedChange={a.onShare} />
        </label>
        <div className="border-t pt-3">
          <Button type="button" size="sm" variant="outline" data-action="edit-rules" onClick={() => { setOpen(false); a.onCreate(); }}><PencilLine aria-hidden />Edit rules</Button>
        </div>
      </div>
    </FlyoutPanel>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end whitespace-pre-line rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Chat: the conversation, each answer marked with its style, and the style menu in the prompt box. */
export function SavedStylesChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const n = w.turns.length;
  const [text, setText] = useState(w.scene === "chat" ? (ASKS[n] ?? ASK_MORE) : n ? "" : ASKS[0]);
  if (w.scene === "create" || w.scene === "review") return <div data-pattern="saved-styles"><Editor w={w} a={a} /></div>;
  const shown = w.turns.map((t, i) => ({ t, i })).slice(-2);
  return (
    <div ref={frame} data-pattern="saved-styles" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={410}
        composer={
          <Composer box={box} value={text} onChange={setText} onSend={() => a.onSend(text)}
            top={w.offOnce ? (
              <Badge variant="outline" data-off-once className="gap-1 font-normal">No style for this message
                <button type="button" aria-label="Keep the style on" data-action="off-once-undo" className="rounded-sm opacity-70 hover:opacity-100" onClick={() => a.onOffOnce(false)}><X aria-hidden className="size-3" /></button>
              </Badge>
            ) : undefined}
            tools={<StyleMenu w={w} a={a} box={box} />} />
        }>
        {!n && <p className="text-sm leading-5 text-muted-foreground">{w.saved ? `${w.name} is on. Ask for an email and it'll sound like yours.` : "What should we write today, Maya?"}</p>}
        {shown.map(({ t, i }) => {
          const last = i === n - 1;
          return (
            <div key={i} className="flex flex-col gap-3">
              <User>{t.ask}</User>
              <section data-answer={last ? "" : undefined} tabIndex={-1} aria-label="Atlas's draft" className="flex flex-col gap-2 outline-offset-2">
                <div className="flex flex-col gap-2 text-sm leading-6">{answerOf(i, t, w.rules).map((p, k) => <p key={k}>{p}</p>)}</div>
                <StyleMark w={w} a={a} style={t.style} last={last} box={frame} />
              </section>
            </div>
          );
        })}
        {w.scene === "menu" && n > 0 && (
          <div data-tip className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed px-3 py-2">
            <span className="text-sm leading-5">Want drafts to sound like you? Make a style from your own emails.</span>
            <Button type="button" size="xs" variant="outline" className="ml-auto" data-action="create-tip" onClick={a.onCreate}><Plus aria-hidden />Create a style</Button>
          </div>
        )}
      </ChatShell>
    </div>
  );
}

/** Create & edit styles: samples in, plain rules out, a before and after on a sample, then Save. */
function Editor({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const next = SAMPLES[w.samples.length] ?? "";
  const [paste, setPaste] = useState(next);
  const [rule, setRule] = useState("");
  const review = w.scene === "review";
  const title = w.editing ? `Edit ${w.name}` : "Create a style";
  return (
    <section data-editor aria-labelledby={`${uid}-t`} className="flex flex-col overflow-hidden rounded-xl border">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <PencilLine aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} data-editor-title tabIndex={-1} className="text-sm font-medium leading-5 outline-offset-2">{title}</h3>
        {!w.editing && <span className={quiet}>{review ? "2 of 2 · Check the rules" : "1 of 2 · Add samples"}</span>}
        <Button type="button" size="icon-sm" variant="ghost" className="ml-auto" aria-label="Close without saving" data-action="cancel" onClick={a.onCancel}><X aria-hidden /></Button>
      </div>
      {!review ? (
        <div className="flex flex-col gap-3 p-3">
          <p className="text-sm leading-5">Paste or upload writing that sounds like you. Atlas drafts a style from it, as rules you can read and change.</p>
          {w.samples.length > 0 && (
            <ul aria-label="Samples" className="flex flex-col gap-1.5">
              {w.samples.map((s, i) => (
                <li key={i} data-sample className="flex items-center gap-2 rounded-lg border px-3 py-2">
                  <FileText aria-hidden className="size-4 shrink-0" />
                  <span className="flex min-w-0 flex-col"><span className="text-sm leading-5">{SAMPLE_TITLES[i] ?? `Sample ${i + 1}`}</span><span className={cn(quiet, "truncate")}>{s.split("\n").slice(1).join(" ")}</span></span>
                  <Button type="button" size="icon-sm" variant="ghost" className="ml-auto" aria-label={`Remove ${SAMPLE_TITLES[i] ?? `sample ${i + 1}`}`} onClick={() => a.onRemoveSample(i)}><X aria-hidden /></Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-p`} className={quiet}>Paste an email you wrote</label>
            <Textarea id={`${uid}-p`} data-paste value={paste} onChange={(e) => setPaste(e.target.value)} rows={4} className="text-sm leading-5" />
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="outline" data-action="add-sample" disabled={!paste.trim()} onClick={() => { a.onAddSample(paste.trim()); setPaste(SAMPLES[w.samples.length + 1] ?? ""); }}><Plus aria-hidden />Add sample</Button>
              <Button type="button" size="sm" variant="ghost" data-action="upload" disabled={!next} onClick={() => { a.onAddSample(next); setPaste(SAMPLES[w.samples.length + 1] ?? ""); }}><Paperclip aria-hidden />Upload a file</Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <span className={quiet}>{w.samples.length ? `${w.samples.length} sample${w.samples.length > 1 ? "s" : ""}. Two or three work best.` : "Add at least one sample."}</span>
            <Button type="button" size="sm" className="ml-auto" data-action="draft" disabled={!w.samples.length} onClick={a.onDraft}>Draft style</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-n`} className={quiet}>Name</label>
            <Input id={`${uid}-n`} data-name value={w.name} onChange={(e) => a.onName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <p id={`${uid}-r`} className={quiet}>{w.editing ? "Rules" : `Rules Atlas drew from your ${w.samples.length} email${w.samples.length > 1 ? "s" : ""}. Change any of them.`}</p>
            <ol aria-labelledby={`${uid}-r`} className="flex flex-col gap-2">
              {w.rules.map((r, i) => (
                <li key={r.id} data-rule={r.id} className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <Input aria-label={`Rule ${i + 1}`} value={r.text} onChange={(e) => a.onRule(i, e.target.value)} className="h-8 text-sm" />
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove rule ${i + 1}: ${r.text}`} data-action="remove-rule" onClick={() => a.onRemoveRule(i)}><X aria-hidden /></Button>
                  </div>
                  <span className={cn(quiet, "pl-1")}>{seenOf(r.id)}</span>
                </li>
              ))}
            </ol>
            <form className="flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); if (rule.trim()) { a.onAddRule(rule.trim()); setRule(""); } }}>
              <Input aria-label="New rule" data-new-rule value={rule} onChange={(e) => setRule(e.target.value)} placeholder="Add a rule, e.g. Use first names only" className="h-8 text-sm" />
              <Button type="submit" size="sm" variant="outline" data-action="add-rule" disabled={!rule.trim()}><Plus aria-hidden />Add</Button>
            </form>
          </div>
          <div data-preview className="flex flex-col gap-2 border-t pt-3">
            <p className={quiet}>Preview on a sample: &ldquo;{PREVIEW_ASK}&rdquo;</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 rounded-lg bg-muted/50 p-2.5">
                <span className={quiet}>Before · Normal</span>
                {previewBefore().map((p, i) => <p key={i} className="text-xs leading-5">{p}</p>)}
              </div>
              <div data-after aria-live="polite" className="flex flex-col gap-1.5 rounded-lg border p-2.5">
                <span className={quiet}>After · {w.name || "this style"}</span>
                {previewAfter(w.rules).map((p, i) => <p key={i} className="text-xs leading-5">{p}</p>)}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            {!w.editing && <Button type="button" size="sm" variant="ghost" data-action="back" onClick={a.onBack}>Back to samples</Button>}
            <Button type="button" size="sm" className="ml-auto" data-action="save" disabled={!w.name.trim() || !w.rules.length} onClick={a.onSave}>{w.editing ? "Save changes" : "Save style"}</Button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Shared UI: the team's styles, seen by Jordan; Maya's appears once she shares it, and only she edits it. */
export function SavedStylesShared({ w, onUse, onCopy }: { w: World; onUse: () => void; onCopy: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="saved-styles" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{TEAM.name} · Styles</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />{TEAM.people} people · you&apos;re Jordan Lee</p>
      </div>
      {w.saved && w.shared ? (
        <div data-team-style="mine" className="flex flex-col gap-2 rounded-xl border px-3 py-2.5">
          <p className="flex flex-wrap items-center gap-x-2 text-sm leading-5"><span className="font-medium">{w.name}</span><span className={quiet}>Maya Chen · {w.rules.length} rules</span></p>
          <ul className="flex list-disc flex-col gap-0.5 pl-5 text-xs leading-5">{w.rules.map((r) => <li key={r.id}>{r.text}</li>)}</ul>
          <p className={cn(quiet, "flex items-center gap-1")}><Lock aria-hidden className="size-3.5" />Only Maya edits it. Changes she makes reach everyone using it.</p>
          {w.team.used && w.rules.some((r) => r.id === "signoff") && <p data-team-used tabIndex={-1} className="text-xs leading-4 outline-offset-2">On in your chats. It signs off &ldquo;Best, Maya&rdquo;, so make a copy to use your own name.</p>}
          {w.team.used && !w.rules.some((r) => r.id === "signoff") && <p data-team-used tabIndex={-1} className="text-xs leading-4 outline-offset-2">On in your chats. Your answers say &ldquo;Style: {w.name}&rdquo;.</p>}
          {w.team.copied && <p data-team-copied tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Saved as &ldquo;Jordan&apos;s client emails&rdquo; in your styles, signing off &ldquo;Best, Jordan&rdquo;. You edit your copy; Maya&apos;s stays hers.</p>}
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" variant="outline" data-action="team-use" aria-pressed={w.team.used} onClick={onUse}>{w.team.used ? <><Check aria-hidden />Using it</> : "Use in my chats"}</Button>
            <Button type="button" size="sm" variant="ghost" data-action="team-copy" disabled={w.team.copied} onClick={onCopy}><Copy aria-hidden />{w.team.copied ? "Copied" : "Make a copy"}</Button>
          </div>
        </div>
      ) : (
        <p data-team-private className={cn(quiet, "flex items-center gap-1.5 rounded-xl border border-dashed px-3 py-2.5")}><Lock aria-hidden className="size-3.5 shrink-0" />{w.saved ? `${w.name} is private to Maya. It shows here if she shares it.` : "Maya hasn't saved a style yet."}</p>
      )}
      <div className="flex flex-col gap-1 border-t pt-3">
        <p className="flex flex-wrap items-center gap-x-2 text-sm leading-5"><span className="font-medium">{TEAM_STYLE.name}</span><span className={quiet}>{TEAM_STYLE.owner}</span></p>
        <p className={quiet}>{TEAM_STYLE.note} Only Priya edits it.</p>
      </div>
    </Card>
  );
}

/** Settings panel: the default style, your styles and who they're shared with, and the mark on answers. */
export function SavedStylesSettings({ w, onDefault, onShare, onMark }: { w: World; onDefault: (s: StyleId) => void; onShare: (v: boolean) => void; onMark: (v: boolean) => void }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const row = "flex items-start justify-between gap-3 border-t pt-3";
  const options: StyleId[] = [...(w.saved ? ["mine" as const] : []), "team", ...BUILT_IN.map((b) => b.id)];
  return (
    <Card size="sm" data-pattern="saved-styles" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Styles</p>
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Default for new chats and tasks</span><span className={quiet}>You can still pick another in the prompt box.</span></span>
        <FlyoutMenu open={open} onOpenChange={setOpen} side="bottom" width={240} label="Default style"
          trigger={<Button type="button" size="sm" variant="outline" data-setting="default" className="shrink-0 gap-1 font-normal">{styleName(w.settings.defaultStyle, w)}<ChevronDown aria-hidden /></Button>}>
          <DropdownMenuRadioGroup value={w.settings.defaultStyle} onValueChange={(v) => onDefault(v as StyleId)}>
            {options.map((s) => <DropdownMenuRadioItem key={s} value={s} data-default={s}>{styleName(s, w)}</DropdownMenuRadioItem>)}
          </DropdownMenuRadioGroup>
        </FlyoutMenu>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-sm leading-5">Your styles</p>
        {w.saved ? (
          <label htmlFor={`${uid}-s`} className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border px-3 py-2">
            <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{w.name}</span><span className={quiet}>{w.rules.length} rules · {w.shared ? `Shared with ${TEAM.name}` : "Only you"}</span></span>
            <span className="flex shrink-0 items-center gap-2"><span className={quiet}>Share</span><Switch id={`${uid}-s`} data-setting="share" checked={w.shared} onCheckedChange={onShare} /></span>
          </label>
        ) : <p data-no-styles className={quiet}>None yet. Use Create &amp; edit styles in the prompt box&apos;s style menu.</p>}
      </div>
      <label htmlFor={`${uid}-m`} className={cn(row, "cursor-pointer")}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Say which style each answer used</span><span className={quiet}>A line under the answer, such as &ldquo;Style: {w.saved ? w.name : "Concise"}&rdquo;.</span></span>
        <Switch id={`${uid}-m`} data-setting="mark" checked={w.settings.mark} onCheckedChange={onMark} />
      </label>
      <div className={row}>
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Project instructions come first</span><span className={quiet}>A project&apos;s own rules, such as a repo&apos;s AGENTS.md, apply before your style.</span></span>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
