"use client";
import { useId } from "react";
import { CircleAlert, CircleCheck, SendHorizontal, ShieldCheck } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemContent } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { AGENT, AUDIENCE, CLAIMS, FOOTNOTE, LINES, TITLE, claim, lineText, unchecked, type ClaimId, type Status, type World } from "./model";

// Caveat (shadcn/ui): people know which parts of an answer may be wrong and how to check them.
// ChatGPT and Claude keep one generic line under the prompt box; Gemini's "Double-check response"
// highlights each statement green or orange after a Google search. Here the quiet line stays, the
// agent marks the specific claims it isn't sure of with why and how to check, can check one itself
// and say what it found or changed, and before the work goes out it lists what is still unchecked,
// without blocking the send. Research and spec on the HAX Components board (8 Dec).

const BADGE: Record<Status, { label: string; variant: "warning" | "success" | "secondary" | "outline" }> = {
  open: { label: "Check this", variant: "warning" },
  checking: { label: "Checking…", variant: "outline" },
  matched: { label: `Checked by ${AGENT}`, variant: "success" },
  changed: { label: "Corrected", variant: "success" },
  marked: { label: "You checked it", variant: "secondary" },
};

function StatusBadge({ s }: { s: Status }) {
  const b = BADGE[s];
  return <Badge variant={b.variant}>{s === "checking" ? <Spinner aria-hidden /> : s === "open" ? <CircleAlert aria-hidden /> : <CircleCheck aria-hidden />}{b.label}</Badge>;
}

/** The work, line by line; the claims the agent isn't sure of are marked and open their caveat. */
export function ReportBody({ w, onOpen }: { w: World; onOpen: (id: ClaimId) => void }) {
  return (
    <ul data-part="report" className="flex list-disc flex-col gap-1.5 pl-4 text-sm leading-5">
      {LINES.map((l) => (
        <li key={l.text}>
          {l.claim ? (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
              <button type="button" data-claim={l.claim} aria-expanded={w.open === l.claim} onClick={() => onOpen(l.claim!)} className={cn("rounded-sm text-left underline decoration-dotted underline-offset-4", w.status[l.claim] === "open" ? "decoration-warning" : "decoration-muted-foreground/50")}>
                {lineText(w, l)}
              </button>
              <StatusBadge s={w.status[l.claim]} />
            </span>
          ) : lineText(w, l)}
        </li>
      ))}
    </ul>
  );
}

/** One claim's caveat: why it may be wrong, how to check it, and the agent's check. */
export function ClaimCaveat({ w, id, onVerify, onMark }: { w: World; id: ClaimId; onVerify: () => void; onMark: () => void }) {
  const uid = useId();
  const c = claim(id);
  const s = w.status[id];
  const done = s === "matched" || s === "changed" || s === "marked";
  return (
    <Card size="sm" data-pattern="caveat" data-caveat={id} aria-labelledby={`${uid}-h`} className={cn("gap-2.5 px-3", s === "open" && "border-warning/50")}>
      <p id={`${uid}-h`} tabIndex={-1} data-caveat-head className="text-sm font-medium leading-5 outline-none">“{c.text}”</p>
      <dl className="flex flex-col gap-1 text-sm leading-5">
        <div><dt className="inline font-medium">Why it may be wrong: </dt><dd className="inline text-muted-foreground">{c.why}</dd></div>
        <div><dt className="inline font-medium">How to check: </dt><dd className="inline text-muted-foreground">{c.how}</dd></div>
      </dl>
      {done ? (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent><p tabIndex={-1} data-result className="text-sm leading-5 outline-none">{s === "marked" ? "Marked as checked by you." : c.result.note}</p></ItemContent>
        </Item>
      ) : (
        <div className="flex flex-wrap gap-2 border-t pt-2.5">
          <Button type="button" size="sm" data-action="verify" disabled={s === "checking"} onClick={onVerify}>{s === "checking" ? <><Spinner aria-hidden />Checking</> : "Check it for me"}</Button>
          <Button type="button" size="sm" variant="outline" data-action="mark" disabled={s === "checking"} onClick={onMark}>I&apos;ve checked it</Button>
        </div>
      )}
    </Card>
  );
}

/** The one quiet line under the chat, kept short and shown once. */
export function ChatFootnote() {
  return <p className="text-center text-xs leading-4 text-muted-foreground">{FOOTNOTE}</p>;
}

/** Chat summary line: how many claims are marked, and how many are still open. */
export function ClaimSummary({ w }: { w: World }) {
  const n = unchecked(w).length;
  return (
    <p data-summary tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground outline-none">
      <ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" />
      {n === 0 ? "Everything I wasn't sure of has been checked." : `I marked ${CLAIMS.length} lines I'm not sure of. ${n} still ${n === 1 ? "needs" : "need"} checking; select one to see why.`}
    </p>
  );
}

/** Shared UI: the update before it goes to the board; what's unchecked is listed at the send, not hidden. */
export function SendReview({ w, onOpen, onSend, children }: { w: World; onOpen: (id: ClaimId) => void; onSend: () => void; children?: React.ReactNode }) {
  const uid = useId();
  const open = unchecked(w);
  return (
    <Card size="sm" data-pattern="caveat" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{TITLE}</p>
        {w.sent ? <Badge variant="success">Sent 14:10</Badge> : <Badge variant="outline">Draft · to {AUDIENCE.name}</Badge>}
      </div>
      <ReportBody w={w} onOpen={onOpen} />
      {children}
      {w.sent ? (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p tabIndex={-1} data-sent className="text-sm leading-5 outline-none">
              Sent to {AUDIENCE.name} ({AUDIENCE.count} people).{open.length ? ` ${open.length} ${open.length === 1 ? "line" : "lines"} went out unchecked, and ${open.length === 1 ? "stays" : "stay"} marked in the sent copy.` : " Everything marked was checked first."}
            </p>
          </ItemContent>
        </Item>
      ) : (
        <div className="flex flex-col gap-2 border-t pt-3">
          {open.length > 0 ? (
            <div data-part="unchecked" className="flex flex-col gap-1">
              <p className="text-sm font-medium leading-5">{open.length} {open.length === 1 ? "line isn't" : "lines aren't"} checked yet</p>
              <ul className="flex flex-col gap-0.5">
                {open.map((c) => <li key={c.id}><Button type="button" variant="link" size="sm" className="h-auto whitespace-normal p-0 text-left text-xs" onClick={() => onOpen(c.id)}>{c.text}</Button></li>)}
              </ul>
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-sm leading-5"><CircleCheck aria-hidden className="size-4 text-success" />Everything marked has been checked.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant={open.length ? "outline" : "default"} data-action="send" onClick={onSend}><SendHorizontal aria-hidden />{open.length ? "Send anyway" : `Send to ${AUDIENCE.name}`}</Button>
            {open.length > 0 && <span className="text-xs leading-4 text-muted-foreground">Goes to {AUDIENCE.count} people.</span>}
          </div>
        </div>
      )}
    </Card>
  );
}
