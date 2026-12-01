"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, MessageSquare } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Co-editing Surface (shadcn/ui): one document that a person and several agents revise together.
// An agent drafts it; the person edits any editable part or comments on a part; the next agent then
// continues from the document with the person's edits and comments kept attached to it.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/co-editing-surface/0-*): the
// document header with its status, the byline, the document with editable parts and a comment
// button on each, the continue button with its hint, and the activity line.

export type CoEditSection = { id: string; label: string; text: string; editable?: boolean; addedBy?: string };

export type CoEditingSurfaceProps = {
  title: string;
  /** Under the title, e.g. "Payments API · shared document". */
  meta: string;
  byline: string;
  /** The line above the document title, e.g. "INC-2231 · Payments API · Working document". */
  reference: string;
  documentTitle: string;
  sections: CoEditSection[];
  onTextChange: (id: string, text: string) => void;
  comments: Record<string, string[]>;
  /** The section a comment is being written on. */
  commenting: string | null;
  onCommentingChange: (id: string | null) => void;
  onComment: (id: string, text: string) => void;
  nextAgent: string;
  canContinue: boolean;
  continued: boolean;
  onContinue: () => void;
  activity: string[];
  className?: string;
};

export function CoEditingSurface({ title, meta, byline, reference, documentTitle, sections, onTextChange, comments, commenting, onCommentingChange, onComment, nextAgent, canContinue, continued, onContinue, activity, className }: CoEditingSurfaceProps) {
  const uid = useId();
  const [draft, setDraft] = useState("");
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const returnTo = useRef<string | null>(null);

  // the comment box opens empty; focus goes back to its button when it closes
  useEffect(() => {
    if (commenting) setDraft("");
    else if (returnTo.current) { buttons.current[returnTo.current]?.focus(); returnTo.current = null; }
  }, [commenting]);

  const close = (id: string, text?: string) => {
    returnTo.current = id;
    if (text) onComment(id, text); else onCommentingChange(null);
  };

  return (
    <section data-pattern="co-editing-surface" aria-labelledby={`${uid}-title`} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 id={`${uid}-title`} className="text-base font-semibold leading-6">{title}</h3>
          <p className="text-xs leading-4 text-muted-foreground">{meta}</p>
        </div>
        <Badge variant="outline">Current draft</Badge>
      </div>
      <p className="text-xs leading-4 text-muted-foreground">{byline}</p>

      <article aria-label={`Editable ${title.toLowerCase()} document`} className="flex flex-col gap-4 rounded-lg border p-3">
        <p className="text-xs leading-4 text-muted-foreground">{reference}</p>
        <h4 className="text-sm font-semibold leading-5">{documentTitle}</h4>
        {sections.map((s) => (
          <div key={s.id} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {s.editable ? <label htmlFor={`${uid}-${s.id}`} className="text-sm font-medium leading-5">{s.label}</label> : <h5 className="text-sm font-medium leading-5">{s.label}</h5>}
              {s.addedBy && <Badge variant="secondary">Added by {s.addedBy}</Badge>}
            </div>
            {s.editable ? (
              <Textarea id={`${uid}-${s.id}`} rows={3} value={s.text} onChange={(e) => onTextChange(s.id, e.target.value)} />
            ) : (
              <p className="text-sm leading-5">{s.text}</p>
            )}
            {(comments[s.id] ?? []).map((c, i) => (
              <p key={i} className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><MessageSquare aria-hidden className="mt-0.5 size-3.5 shrink-0" /><span><span className="font-medium text-foreground">You</span> · {c}</span></p>
            ))}
            {commenting === s.id ? (
              <div className="flex flex-col gap-2">
                <Input aria-label={`Comment on ${s.label}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a comment" />
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => close(s.id)}>Cancel</Button>
                  <Button type="button" size="sm" variant="outline" disabled={!draft.trim()} onClick={() => close(s.id, draft.trim())}>Post comment</Button>
                </div>
              </div>
            ) : (
              <Button ref={(el) => { buttons.current[s.id] = el; }} type="button" size="sm" variant="ghost" className="self-start text-muted-foreground" aria-label={`Comment on ${s.label}`} disabled={!!commenting} onClick={() => onCommentingChange(s.id)}><MessageSquare aria-hidden />Add comment</Button>
            )}
          </div>
        ))}
      </article>

      {continued ? (
        <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs leading-4 text-success"><Check aria-hidden className="size-3.5" />{nextAgent} continued from your edits and comments. They stay attached to the document.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button type="button" size="sm" disabled={!canContinue} onClick={onContinue}>Ask {nextAgent} to continue</Button>
          <span role="status" aria-live="polite" className="text-xs leading-4 text-muted-foreground">{canContinue ? "Your contribution is attached. Ready to continue." : "Edit or comment on the document to continue"}</span>
        </div>
      )}

      <ol aria-label="Activity" className="flex flex-col gap-1.5">
        {activity.map((a, i) => (
          <li key={a} className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><span aria-hidden className="w-3 font-medium text-foreground">{i + 1}</span>{a}</li>
        ))}
      </ol>
    </section>
  );
}
