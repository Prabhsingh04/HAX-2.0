"use client";
import { useId, useState } from "react";
import { Check, CircleDashed, CircleX, Eye, Globe, Hand, LoaderCircle, Lock, MessageSquare, Pencil, RotateCcw, SendHorizontal, Sparkle, Trash2, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { KEY, REQUEST, STATUS_KEY, STEPS, type IconId, type StatusId, type World, statuses } from "./model";

// Iconography (shadcn/ui): icons that say what the agent's work does. The sparkle marks AI entry
// points across Gemini, Copilot and Notion, and loses meaning when it's everywhere; agent tools list
// each read, edit and command. Here the sparkle appears only on controls that start AI work, each
// step's icon says whether it reads, changes your work or sends something out, status has its own
// icons, the same icons appear in the chat, the doc and the permission settings, and every icon
// comes with words. Research and spec on the HAX Components board (8 Dec).

const ICON: Record<IconId, typeof Eye> = { sparkle: Sparkle, read: Eye, search: Globe, edit: Pencil, send: SendHorizontal, delete: Trash2 };

/** An effect icon in a fixed-size tile; always next to its words, so it never stands alone. */
export function EffectIcon({ id, size = "md" }: { id: IconId; size?: "sm" | "md" }) {
  const I = ICON[id];
  const loud = id === "send" || id === "delete";
  return (
    <span aria-hidden data-icon={id} className={cn("inline-flex shrink-0 items-center justify-center rounded-md border", size === "md" ? "size-7" : "size-5", loud ? "border-foreground/40 bg-background" : "bg-muted")}>
      <I className={size === "md" ? "size-4" : "size-3"} />
    </span>
  );
}

const STATUS_ICON: Record<StatusId, typeof Eye> = { pending: CircleDashed, working: LoaderCircle, needs: Hand, done: Check, failed: CircleX, skipped: CircleX };
const STATUS_TEXT: Record<StatusId, string> = { pending: "Not started", working: "Working", needs: "Needs you", done: "Done", failed: "Didn't work", skipped: "Not sent" };

/** A status, in words with its own icon set, kept apart from the effect icons. */
export function StatusTag({ s }: { s: StatusId }) {
  const I = STATUS_ICON[s];
  return (
    <span data-status={s} className={cn("flex shrink-0 items-center gap-1 text-xs leading-4", s === "needs" ? "text-warning" : s === "failed" ? "text-destructive" : "text-muted-foreground")}>
      <I aria-hidden className={cn("size-3.5", s === "working" && "motion-safe:animate-spin")} />{STATUS_TEXT[s]}
    </span>
  );
}

function IconKey({ id }: { id: string }) {
  return (
    <div id={id} data-key className="flex flex-col gap-2 rounded-lg border p-3">
      <ul className="flex flex-col gap-1.5" aria-label="What the icons mean">
        {KEY.map((k) => (
          <li key={k.id} className="flex items-start gap-2 text-xs leading-4"><EffectIcon id={k.id} size="sm" /><span><span className="font-medium">{k.label}.</span> <span className="text-muted-foreground">{k.meaning}</span></span></li>
        ))}
      </ul>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-2" aria-label="Status">
        {STATUS_KEY.map((s) => <li key={s.id}><StatusTag s={s.id} /></li>)}
      </ul>
    </div>
  );
}

/** Chat: each step with an icon for what it does, words for what it touches, and a separate status. */
export function IconChat({ w, onSend, onSkip, onRetry }: { w: World; onSend: () => void; onSkip: () => void; onRetry: () => void }) {
  const uid = useId();
  const [key, setKey] = useState(false);
  const st = statuses(w);
  return (
    <div data-pattern="iconography" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <span className="flex items-center gap-2"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></span>
        <Button type="button" variant="ghost" size="sm" aria-expanded={key} aria-controls={`${uid}-k`} data-action="key" onClick={() => setKey((k) => !k)}>{key ? "Hide" : "What the icons mean"}</Button>
      </div>
      {key && <IconKey id={`${uid}-k`} />}
      <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{REQUEST}</p>
      <ol className="flex flex-col gap-2" aria-label="Atlas's steps">
        {STEPS.map((s) => (
          <li key={s.id} data-step={s.id} tabIndex={-1} className="flex flex-col gap-2 rounded-lg border p-2.5 outline-offset-2">
            <div className="flex items-start gap-2.5">
              <EffectIcon id={s.icon} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-sm leading-5">{s.title}</p>
                <p className="text-xs leading-4 text-muted-foreground">{s.effect}</p>
              </div>
              <StatusTag s={st[s.id]} />
            </div>
            {s.id === "news" && st.news === "failed" && (
              <div className="flex flex-wrap items-center gap-2 pl-[38px]">
                <p className="text-xs leading-4 text-muted-foreground">Couldn&apos;t open northwindsupply.com/news. Nothing was changed.</p>
                <Button type="button" size="sm" variant="outline" data-action="retry" onClick={onRetry}><RotateCcw aria-hidden />Try again</Button>
              </div>
            )}
            {s.id === "email" && st.email === "needs" && (
              <div className="flex flex-wrap gap-2 pl-[38px]">
                <Button type="button" size="sm" data-action="send" onClick={onSend}><SendHorizontal aria-hidden />Send to Jordan</Button>
                <Button type="button" size="sm" variant="outline" data-action="skip" onClick={onSkip}>Don&apos;t send</Button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {w.step === "done" && <p data-outcome tabIndex={-1} className="text-sm leading-5 outline-offset-2">{w.sent === false ? "The renewal draft is ready. I didn't email Jordan." : "The renewal draft is ready, and Jordan has the summary."}</p>}
    </div>
  );
}

const AI_ACTIONS: { icon: IconId; label: string; effect: string }[] = [
  { icon: "read", label: "Summarize this doc", effect: "Only reads" },
  { icon: "edit", label: "Fix it against the contract", effect: "Changes this doc" },
  { icon: "send", label: "Email the summary to Jordan", effect: "Sends to Northwind Supply, after you OK it" },
];
const LINES: { text: string; edited: boolean }[] = [
  { text: "Term: 12 months from 1 February", edited: true },
  { text: "Price: $42,000 a year, up 4% as the contract allows", edited: true },
  { text: "Contact: Jordan Lee, Head of Procurement", edited: false },
  { text: "Notice to cancel: 60 days", edited: true },
];

/** Shared UI: the sparkle only on the control that starts AI work; edits carry the same pencil as the chat. */
export function IconDoc({ w, onAsk }: { w: World; onAsk: (open: boolean) => void }) {
  const uid = useId();
  const [picked, setPicked] = useState<string | null>(null);
  const st = statuses(w);
  const edits = st.draft === "working" || st.draft === "done";
  return (
    <Card size="sm" data-pattern="iconography" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">Northwind renewal</p>
        <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Doc tools">
          <Button type="button" size="sm" variant="ghost"><MessageSquare aria-hidden />Comment</Button>
          <Button type="button" size="sm" variant="ghost"><Users aria-hidden />Share</Button>
          <Button type="button" size="sm" variant="outline" aria-expanded={w.ask} aria-controls={`${uid}-a`} data-action="ask" onClick={() => { setPicked(null); onAsk(!w.ask); }}><Sparkle aria-hidden />Ask Atlas</Button>
        </div>
      </div>
      {w.ask && (
        <div id={`${uid}-a`} data-ai-actions className="flex flex-col gap-1 rounded-lg border p-2">
          <p className="px-1 text-[11px] font-medium leading-4 text-muted-foreground">Atlas can</p>
          {AI_ACTIONS.map((a) => (
            <Button key={a.label} type="button" variant="ghost" size="sm" className="h-auto justify-start gap-2.5 py-1.5 text-left whitespace-normal" onClick={() => setPicked(a.label)}>
              <EffectIcon id={a.icon} size="sm" />
              <span className="flex flex-col"><span className="text-sm leading-5">{a.label}</span><span className="text-xs font-normal leading-4 text-muted-foreground">{a.effect}</span></span>
            </Button>
          ))}
          {picked && <p role="status" className="px-1 pt-1 text-xs leading-4">Atlas will start “{picked}” in your chat, with each step shown there.</p>}
        </div>
      )}
      <ul className="flex flex-col gap-1.5 border-t pt-3" aria-label="Renewal terms">
        {LINES.map((l) => (
          <li key={l.text} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm leading-5">
            <span>{l.text}</span>
            {l.edited && edits && <span data-edit className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Pencil aria-hidden className="size-3.5" />{st.draft === "working" ? "Atlas is changing this" : "Changed by Atlas"}</span>}
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-1.5 border-t pt-3" aria-label="Activity">
        <li className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><EffectIcon id="read" size="sm" />Atlas read the Northwind contract · 10:02</li>
        {st.draft === "done" && <li className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><EffectIcon id="edit" size="sm" />Atlas changed 3 lines · 10:04</li>}
        {st.email === "done" && <li className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><EffectIcon id="send" size="sm" />Atlas emailed the summary to Jordan Lee for Maya Chen · 10:06</li>}
      </ul>
    </Card>
  );
}

/** Settings panel: the same icons say what Atlas may do without asking. */
export function IconPermissions({ allow, onAllow }: { allow: Record<string, boolean>; onAllow: (id: IconId, on: boolean) => void }) {
  const uid = useId();
  const rows: { icon: IconId; label: string }[] = [
    { icon: "read", label: "Read files and mail" },
    { icon: "search", label: "Search the web" },
    { icon: "edit", label: "Edit drafts" },
    { icon: "send", label: "Send email" },
    { icon: "delete", label: "Delete files" },
  ];
  return (
    <Card size="sm" data-pattern="iconography" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">What Atlas can do without asking</p>
        <p className="text-xs leading-4 text-muted-foreground">The same icons as in the chat and in your docs.</p>
      </div>
      <ul className="flex flex-col">
        {rows.map((r) => {
          const fixed = r.icon === "delete";
          const on = !fixed && allow[r.icon];
          return (
            <li key={r.icon} className="flex items-center gap-2.5 border-t py-2.5 first:border-t-0">
              <EffectIcon id={r.icon} />
              <div className="flex min-w-0 flex-1 flex-col">
                {fixed ? <span className="text-sm leading-5">{r.label}</span> : <label htmlFor={`${uid}-${r.icon}`} className="text-sm leading-5">{r.label}</label>}
                <span className="text-xs leading-4 text-muted-foreground">{KEY.find((k) => k.id === r.icon)!.meaning}{!on && !fixed && " Asks you first."}</span>
              </div>
              {fixed ? <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always asks</span> : <Switch id={`${uid}-${r.icon}`} data-allow={r.icon} checked={on} onCheckedChange={(v) => onAllow(r.icon, v)} />}
            </li>
          );
        })}
      </ul>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Steps that send or delete have an outlined icon, in every place, so they stand out from steps that only read or change a draft.</p>
    </Card>
  );
}
