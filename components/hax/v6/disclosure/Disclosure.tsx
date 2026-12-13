"use client";
import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Lock, MessageSquare, Pencil, SendHorizontal, ShieldCheck, Sparkle, UserRound } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AGENT, ANSWER, FIRST_CONTACT, PERSON, QUESTION, RECIPIENT, SENT_AT, SUBJECT, WORDING, labelOf, recordOf, type Wording, type World } from "./model";

// Disclosure (shadcn/ui): people know when they deal with an AI and when something was made by
// one. Claude and ChatGPT name the assistant and put one quiet line under the chat; Claude Code
// signs commits and pull requests; ChatGPT, Codex and the OpenAI API embed C2PA metadata and a
// SynthID watermark in images. But the label is fixed text, the people who receive the work often
// never see it, and it can be cleared silently. Here the agent says it's AI from the first message,
// the label says how the work was made and who edited it, travels with the work as a visible line
// and a record, names who the agent writes for, and a direct question always gets a true answer.
// Research and spec on the HAX Components board (8 Dec).

/** The AI mark: the same small badge wherever the agent or its work appears. */
export function AiBadge({ className }: { className?: string }) {
  return <Badge variant="secondary" className={className}><Sparkle aria-hidden />AI</Badge>;
}

/** First contact: the agent's name with the AI mark, and one line on what it is. */
export function FirstContact() {
  return (
    <div data-pattern="disclosure" data-part="first-contact" className="flex flex-col gap-1 border-b pb-3">
      <p className="flex items-center gap-2 text-sm font-medium leading-5">{AGENT.name}<AiBadge /></p>
      <p className="text-xs leading-4 text-muted-foreground">{FIRST_CONTACT}</p>
    </div>
  );
}

/** The visible label, as it sits at the top of the work. */
export function LabelLine({ w, record, onRecord, open }: { w: World; record?: boolean; onRecord?: () => void; open?: boolean }) {
  return (
    <div data-part="label" className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted px-2.5 py-1.5">
      <p className="flex items-center gap-1.5 text-xs font-medium leading-4"><Sparkle aria-hidden className="size-3.5 text-muted-foreground" />{labelOf(w)}</p>
      {record && onRecord && (
        <Button type="button" size="xs" variant="ghost" aria-expanded={open} data-action="record" onClick={onRecord}>
          {open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}How this was made
        </Button>
      )}
    </div>
  );
}

/** The record that travels with the email: who made it, for whom, who edited it, when. */
export function RecordList({ w }: { w: World }) {
  return (
    <div data-part="record" className="flex flex-col gap-2 rounded-md border px-3 py-2.5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs leading-4">
        {recordOf(w).map(([k, v]) => (
          <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" />This record is attached to the email, so it stays with it when it&apos;s forwarded.</p>
    </div>
  );
}

export type DraftProps = {
  w: World;
  onEdit: (body: string) => void;
  onSend: () => void;
};

/** Chat: the draft as Jordan will get it, label included, with edit and send. */
export function DraftEmail({ w, onEdit, onSend }: DraftProps) {
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(w.body);
  const sent = w.phase !== "draft";
  const start = () => { setText(w.body); setEditing(true); };
  const save = () => { setEditing(false); if (text.trim() !== w.body.trim()) onEdit(text); };

  return (
    <Card size="sm" data-pattern="disclosure" aria-labelledby={`${uid}-s`} className="gap-3 px-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p id={`${uid}-s`} className="text-sm font-medium leading-5">{SUBJECT}</p>
          <p className="text-xs leading-4 text-muted-foreground">To {RECIPIENT.name}, {RECIPIENT.org} · from {PERSON.name} via {AGENT.name}</p>
        </div>
        {sent ? <Badge variant="success">Sent {SENT_AT}</Badge> : <Badge variant="outline">Draft</Badge>}
      </div>
      <LabelLine w={w} />
      {editing ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${uid}-ed`} className="sr-only">Email text</label>
          <Textarea id={`${uid}-ed`} data-part="editor" value={text} onChange={(e) => setText(e.target.value)} rows={8} className="text-sm leading-5" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" data-action="save" onClick={save}>Save changes</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-line text-sm leading-5">{w.body}</p>
      )}
      {!sent && !editing && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <Button type="button" size="sm" data-action="send" onClick={onSend}><SendHorizontal aria-hidden />Send to {RECIPIENT.first}</Button>
          <Button type="button" size="sm" variant="outline" data-action="edit" onClick={start}><Pencil aria-hidden />Edit</Button>
        </div>
      )}
      {!sent && !editing && <p className="text-xs leading-4 text-muted-foreground">{RECIPIENT.first} sees the label above and can open how it was made. If you edit it, the label says so.</p>}
    </Card>
  );
}

/** Chat: someone the agent wrote to asked if it's AI. It said yes at once; the person decides who carries on. */
export function AskedNotice({ w, onTakeOver, onLetContinue }: { w: World; onTakeOver: () => void; onLetContinue: () => void }) {
  const uid = useId();
  const handed = w.phase === "handed";
  return (
    <Card size="sm" data-pattern="disclosure" data-part="asked" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", !handed && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex items-center gap-1.5 text-sm font-medium leading-5"><MessageSquare aria-hidden className="size-4 text-muted-foreground" />{RECIPIENT.first} asked if they&apos;re talking to a bot</p>
        {handed ? <Badge variant="secondary"><UserRound aria-hidden />Yours now</Badge> : <Badge variant="warning">Your call</Badge>}
      </div>
      <p className="text-sm leading-5 text-muted-foreground">I said yes right away, that I write for you, and that you&apos;ve seen the thread. A true answer never waits for approval.</p>
      {handed ? (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent><p tabIndex={-1} data-result className="text-sm leading-5 outline-none">I&apos;ve stopped replying to {RECIPIENT.first}. The thread is yours.</p></ItemContent>
        </Item>
      ) : (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button type="button" size="sm" data-action="take-over" onClick={onTakeOver}><UserRound aria-hidden />Reply myself</Button>
          <Button type="button" size="sm" variant="outline" data-action="let-continue" onClick={onLetContinue}>Let {AGENT.name} carry on</Button>
        </div>
      )}
    </Card>
  );
}

/** The one quiet line under the chat, as Claude and ChatGPT show it. */
export function ChatFootnote() {
  return <p className="text-center text-xs leading-4 text-muted-foreground">{AGENT.name} is AI and can make mistakes. Check important details.</p>;
}

/** Shared UI: Jordan's inbox. The sender line, the label and the record arrive with the email. */
export function RecipientView({ w }: { w: World }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const draft = w.phase === "draft";
  return (
    <div data-pattern="disclosure" className="flex flex-col gap-3">
      {draft && <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><Badge variant="outline">Not sent</Badge>A preview of what {RECIPIENT.first} will get.</p>}
      <Card size="sm" aria-labelledby={`${uid}-s`} className="gap-3 px-3">
        <div className="flex flex-col gap-0.5">
          <p id={`${uid}-s`} className="text-sm font-medium leading-5">{SUBJECT}</p>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-4 text-muted-foreground">
            <span className="font-medium text-foreground">{PERSON.name}</span> via {AGENT.name}<AiBadge />
            <span>· to {RECIPIENT.name}{draft ? "" : ` · ${SENT_AT}`}</span>
          </p>
        </div>
        <LabelLine w={w} record={w.record} open={open} onRecord={() => setOpen((o) => !o)} />
        {w.record && open && <RecordList w={w} />}
        <p className="whitespace-pre-line text-sm leading-5">{w.body}</p>
      </Card>

      {(w.phase === "asked" || w.phase === "handed") && (
        <>
          <Card size="sm" className="gap-1.5 px-3">
            <p className="text-xs leading-4 text-muted-foreground"><span className="font-medium text-foreground">{RECIPIENT.name}</span> · 14:20</p>
            <p className="text-sm leading-5">{QUESTION}</p>
          </Card>
          <Card size="sm" data-part="answer" className="gap-1.5 px-3">
            <p className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground"><span className="font-medium text-foreground">{AGENT.name}</span><AiBadge />for {PERSON.name} · 14:20</p>
            <p className="text-sm leading-5">{ANSWER}</p>
          </Card>
          {w.phase === "handed" && <p className="text-center text-xs leading-4 text-muted-foreground">{PERSON.name} took over this thread. {AGENT.name} has stopped replying.</p>}
        </>
      )}
    </div>
  );
}

export type SettingsProps = {
  w: World;
  onWording: (v: Wording) => void;
  onSayEdited: (on: boolean) => void;
  onRecord: (on: boolean) => void;
  onInternal: (on: boolean) => void;
};

function Row({ id, title, text, children }: { id: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <Item size="sm" className="items-start px-0 py-2.5">
      <ItemContent className="gap-0.5">
        <label htmlFor={id} className="text-sm font-medium leading-5">{title}</label>
        <p id={`${id}-d`} className="text-xs leading-4 text-muted-foreground">{text}</p>
      </ItemContent>
      <ItemActions>{children}</ItemActions>
    </Item>
  );
}

/** Settings panel: the person sets the wording; the company's policy keeps outside email labelled. */
export function LabelSettings({ w, onWording, onSayEdited, onRecord, onInternal }: SettingsProps) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="disclosure" aria-labelledby={`${uid}-h`} className="gap-1 px-4">
      <div className="flex flex-col gap-0.5 pb-1">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">AI labels</p>
        <p className="text-xs leading-4 text-muted-foreground">How {AGENT.name} marks what it writes for you.</p>
      </div>
      <div className="flex flex-col divide-y">
        <Row id={`${uid}-ext`} title="Email to people outside Acme" text="Always labelled. Required by Acme policy.">
          <span className="flex items-center gap-2"><Lock aria-hidden className="size-3.5 text-muted-foreground" /><Switch id={`${uid}-ext`} checked disabled aria-describedby={`${uid}-ext-d`} /></span>
        </Row>
        <Row id={`${uid}-int`} title="Messages and docs inside Acme" text={w.internal ? "Labelled." : "Not labelled. Anyone who asks still gets a true answer."}>
          <Switch id={`${uid}-int`} data-setting="internal" checked={w.internal} onCheckedChange={onInternal} aria-describedby={`${uid}-int-d`} />
        </Row>
        <Row id={`${uid}-ed`} title="Say when you edited it" text={w.sayEdited ? `Adds “edited by ${PERSON.first}” once you change a draft.` : "The label stays the same after you edit."}>
          <Switch id={`${uid}-ed`} data-setting="say-edited" checked={w.sayEdited} onCheckedChange={onSayEdited} aria-describedby={`${uid}-ed-d`} />
        </Row>
        <Row id={`${uid}-rec`} title="Attach how it was made" text={w.record ? "A record of who made it, for whom, and who edited it goes with each email." : "Only the visible label goes out."}>
          <Switch id={`${uid}-rec`} data-setting="record" checked={w.record} onCheckedChange={onRecord} aria-describedby={`${uid}-rec-d`} />
        </Row>
        <Item size="sm" className="flex-wrap items-start px-0 py-2.5">
          <ItemContent className="gap-0.5">
            <p id={`${uid}-w`} className="text-sm font-medium leading-5">Label wording</p>
            <p className="text-xs leading-4 text-muted-foreground">Recipients see: {labelOf({ ...w, edited: true })}</p>
          </ItemContent>
          <ItemActions>
            <Select value={w.wording} onValueChange={(v) => onWording(v as Wording)}>
              <SelectTrigger size="sm" aria-labelledby={`${uid}-w`} data-setting="wording" className="w-[264px] max-w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(WORDING) as Wording[]).map((k) => <SelectItem key={k} value={k}>{WORDING[k]}</SelectItem>)}
              </SelectContent>
            </Select>
          </ItemActions>
        </Item>
      </div>
      <p className="flex items-start gap-1.5 border-t pb-1 pt-3 text-xs leading-4 text-muted-foreground"><ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" />Whatever these say, {AGENT.name} tells anyone who asks that it&apos;s AI.</p>
    </Card>
  );
}
