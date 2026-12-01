"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, Pencil } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Concurrent Workspace Awareness (shadcn/ui): a person edits a shared document while an agent is
// still drafting it. The agent tells the person's feedback or override apart from unrelated edits
// by others, says which it treated as which, and keeps working on its own section. The draft for
// this pattern (public/hax/v6/patterns/authored/concurrent-workspace-awareness/0-*) is only an
// opening ("Let's work on X together", "act jointly"), so the layout follows the pattern's summary:
// the document with its sections, the section being drafted, and the edits the agent has sorted.

export type WorkspaceSection = { id: string; heading: string; text: string; drafting?: boolean };
export type SortedEdit = { id: string; who: string; area: string; kind: "override" | "unrelated"; note: string };

export type ConcurrentWorkspaceAwarenessProps = {
  /** Who is drafting, e.g. "Incident agent". */
  drafter: string;
  sections: WorkspaceSection[];
  /** The section being edited by the person, if any. */
  editing: string | null;
  onEdit: (id: string) => void;
  onSave: (id: string, text: string) => void;
  onCancel: () => void;
  /** Edits the agent has sorted, newest first. */
  edits: SortedEdit[];
  status: string;
  className?: string;
};

export function ConcurrentWorkspaceAwareness({ drafter, sections, editing, onEdit, onSave, onCancel, edits, status, className }: ConcurrentWorkspaceAwarenessProps) {
  const uid = useId();
  const [draft, setDraft] = useState("");
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const returnTo = useRef<string | null>(null);

  // the editor opens with the section's text; focus goes back to the Edit button when it closes
  useEffect(() => {
    if (editing) setDraft(sections.find((s) => s.id === editing)?.text ?? "");
    else if (returnTo.current) { buttons.current[returnTo.current]?.focus(); returnTo.current = null; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const close = (id: string, save: boolean) => {
    returnTo.current = id;
    if (save) onSave(id, draft.trim()); else onCancel();
  };

  return (
    <div data-pattern="concurrent-workspace-awareness" className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-4">
        {sections.map((s) => (
          <section key={s.id} aria-labelledby={`${uid}-${s.id}`} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 id={`${uid}-${s.id}`} className="text-sm font-medium leading-5">{s.heading}</h3>
              {s.drafting ? (
                <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Spinner role="presentation" aria-hidden className="size-3.5" />{drafter} is drafting</span>
              ) : (
                <Button ref={(el) => { buttons.current[s.id] = el; }} type="button" size="sm" variant="ghost" aria-label={`Edit ${s.heading}`} aria-expanded={editing === s.id} disabled={!!editing && editing !== s.id} onClick={() => onEdit(s.id)}><Pencil aria-hidden />Edit</Button>
              )}
            </div>
            {editing === s.id ? (
              <div className="flex flex-col gap-2">
                <Textarea aria-label={`Edit ${s.heading}`} value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} />
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => close(s.id, false)}>Cancel</Button>
                  <Button type="button" size="sm" disabled={!draft.trim()} onClick={() => close(s.id, true)}>Save edit</Button>
                </div>
              </div>
            ) : (
              <p className={cn("text-sm leading-5", s.drafting && "text-muted-foreground")}>{s.text}</p>
            )}
          </section>
        ))}
      </div>

      <div className="flex flex-col gap-2 border-t pt-3">
        <h3 className="text-xs font-medium leading-4 text-muted-foreground">Edits the agent has sorted</h3>
        <ul className="flex flex-col gap-2">
          {edits.map((e) => (
            <li key={e.id} className="flex flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-1.5 text-sm leading-5">
                {e.who} edited {e.area}
                <Badge variant={e.kind === "override" ? "outline" : "secondary"}>{e.kind === "override" ? "Treated as your override" : "Unrelated"}</Badge>
              </span>
              <span className="text-xs leading-4 text-muted-foreground">{e.note}</span>
            </li>
          ))}
        </ul>
      </div>

      <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
        {edits[0]?.kind === "override" && <Check aria-hidden className="size-3.5 text-success" />}
        {status}
      </p>
    </div>
  );
}
