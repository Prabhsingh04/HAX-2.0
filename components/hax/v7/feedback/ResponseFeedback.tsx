"use client";
import { useEffect, useId, useState } from "react";
import { Flag, MoreHorizontal, ThumbsDown, ThumbsUp } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/hax/v7/vendor/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Suggestion } from "@/components/ui/suggestion";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Collecting Feedback (shadcn/ui): the actions row under an output, as Claude and ChatGPT place it.
// Thumbs up and thumbs down record a rating at once and open a dialog to say more (a few labelled
// reasons and a note, both optional). Pressing a pressed thumb again takes the rating back. The ⋯
// menu holds Report, for content that is harmful or breaks policy rather than just unhelpful; it
// opens its own dialog with a required reason.

export type FeedbackRating = "up" | "down" | null;
export type FeedbackDialog = "up" | "down" | "report" | null;
export type FeedbackDetails = { rating: "up" | "down"; reasons: string[]; comment: string };
export type FeedbackReport = { reason: string; comment: string };

export type ResponseFeedbackProps = {
  rating: FeedbackRating;
  onRatingChange: (rating: FeedbackRating) => void;
  /** Which dialog is open. */
  dialog: FeedbackDialog;
  onDialogChange: (dialog: FeedbackDialog) => void;
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  /** Three to five short reasons for each thumb. */
  reasons: { up: readonly string[]; down: readonly string[] };
  reportReasons: readonly string[];
  /** The rating's details were sent. */
  sent?: boolean;
  /** The output was reported. */
  reported?: boolean;
  onSubmit: (details: FeedbackDetails) => void;
  onReport: (report: FeedbackReport) => void;
  /** What is being rated, for the dialog titles: "response", "task". */
  noun?: string;
  /** The question beside the thumbs. Defaults to "Was this response helpful?". */
  prompt?: string;
  className?: string;
};

const thumb = "text-muted-foreground hover:text-foreground aria-pressed:border-foreground aria-pressed:bg-accent aria-pressed:text-foreground";

export function ResponseFeedback({ rating, onRatingChange, dialog, onDialogChange, menuOpen, onMenuOpenChange, reasons, reportReasons, sent, reported, onSubmit, onReport, noun = "response", prompt, className }: ResponseFeedbackProps) {
  const ids = { ask: useId(), fb: useId(), fbDesc: useId(), rp: useId(), rpDesc: useId(), rpReasons: useId() };
  const [picked, setPicked] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  // every dialog opens empty
  useEffect(() => { setPicked([]); setComment(""); setReason(""); setNote(""); }, [dialog]);

  const press = (next: "up" | "down") => {
    if (rating === next) { onRatingChange(null); return; }
    onRatingChange(next);
    onDialogChange(next);
  };
  const toggle = (r: string) => setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
  const ratingDialog = dialog === "up" || dialog === "down" ? dialog : null;
  const ready = picked.length > 0 || comment.trim().length > 0;

  return (
    <div data-pattern="collecting-feedback" className={cn("flex flex-wrap items-center gap-x-2 gap-y-1.5", className)}>
      <div role="group" aria-labelledby={ids.ask} className="flex items-center gap-2">
        <span id={ids.ask} className="mr-1 text-sm leading-5 text-muted-foreground">{prompt ?? `Was this ${noun} helpful?`}</span>
        <Button type="button" variant="outline" size="icon" aria-label="Good response" aria-pressed={rating === "up"} title="Good response" className={thumb} onClick={() => press("up")}>
          <ThumbsUp aria-hidden className={cn("size-[18px]", rating === "up" && "fill-current")} />
        </Button>
        <Button type="button" variant="outline" size="icon" aria-label="Bad response" aria-pressed={rating === "down"} title="Bad response" className={thumb} onClick={() => press("down")}>
          <ThumbsDown aria-hidden className={cn("size-[18px]", rating === "down" && "fill-current")} />
        </Button>
      </div>
      <DropdownMenu open={menuOpen} onOpenChange={onMenuOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label="More actions" title="More actions" className="text-muted-foreground hover:text-foreground">
            <MoreHorizontal aria-hidden className="size-[18px]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
          <DropdownMenuItem disabled={reported} onSelect={() => onDialogChange("report")}>
            <Flag aria-hidden />{reported ? "Reported" : "Report"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {(rating || reported) && !dialog && (
        <span className="ml-2 text-xs leading-4 text-muted-foreground">{reported ? "Reported. Thanks, the team will review it." : sent ? "Thanks, your feedback was sent." : "Thanks for your feedback."}</span>
      )}

      {/* the rating's dialog: optional reasons and note */}
      <Dialog open={!!ratingDialog} onOpenChange={(o) => { if (!o) onDialogChange(null); }} aria-labelledby={ids.fb} aria-describedby={ids.fbDesc}>
        {ratingDialog && (
          <>
            <DialogHeader>
              <DialogTitle id={ids.fb} className="flex items-center gap-2">
                {ratingDialog === "up" ? <ThumbsUp aria-hidden className="size-4" /> : <ThumbsDown aria-hidden className="size-4" />}
                {ratingDialog === "up" ? "What did you like?" : "What went wrong?"}
              </DialogTitle>
              <DialogDescription id={ids.fbDesc}>Your rating is saved. A reason or a note is optional and helps improve future {noun}s.</DialogDescription>
            </DialogHeader>
            <div role="group" aria-label="Reasons" className="flex flex-wrap gap-2">
              {reasons[ratingDialog].map((r) => (
                <Suggestion key={r} aria-pressed={picked.includes(r)} className="aria-pressed:border-foreground aria-pressed:bg-accent" onClick={() => toggle(r)}>{r}</Suggestion>
              ))}
            </div>
            <Textarea aria-label="Tell us more" placeholder={ratingDialog === "up" ? "What was helpful about this?" : "What should it have done instead?"} value={comment} onChange={(e) => setComment(e.target.value)} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onDialogChange(null)}>Skip</Button>
              <Button type="button" disabled={!ready} onClick={() => onSubmit({ rating: ratingDialog, reasons: picked, comment: comment.trim() })}>Submit</Button>
            </DialogFooter>
          </>
        )}
      </Dialog>

      {/* the report dialog: a required reason and an optional note */}
      <Dialog open={dialog === "report"} onOpenChange={(o) => { if (!o) onDialogChange(null); }} aria-labelledby={ids.rp} aria-describedby={ids.rpDesc}>
        {dialog === "report" && (
          <>
            <DialogHeader>
              <DialogTitle id={ids.rp}>Report this {noun}</DialogTitle>
              <DialogDescription id={ids.rpDesc}>Reports go to the team that runs this agent. For a {noun} that just wasn't helpful, use the thumbs instead.</DialogDescription>
            </DialogHeader>
            <div role="group" aria-labelledby={ids.rpReasons} className="flex flex-col gap-2">
              <span id={ids.rpReasons} className="text-sm font-medium leading-5">Why are you reporting it?</span>
              <RadioGroup value={reason} onValueChange={setReason} className="gap-0">
                {reportReasons.map((r) => (
                  <label key={r} className="flex cursor-pointer items-center gap-3 rounded-md py-1.5 text-sm leading-5">
                    <RadioGroupItem value={r} />{r}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <Textarea aria-label="Add details" placeholder="Add details (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onDialogChange(null)}>Cancel</Button>
              <Button type="button" variant="destructive" disabled={!reason} onClick={() => onReport({ reason, comment: note.trim() })}>Report</Button>
            </DialogFooter>
          </>
        )}
      </Dialog>
    </div>
  );
}
