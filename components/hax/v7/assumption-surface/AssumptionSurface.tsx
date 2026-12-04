"use client";
import { useId, type Ref } from "react";
import { CircleHelp, EyeOff, FileText, LoaderCircle, MessageSquare, RefreshCw, Split } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AGENTS, ANSWERS, CASE, CLARIFY, CONCLUSIONS, QUESTIONS, SHARED, wrongAgent, type AgentId, type Answer, type Basis, type World } from "@/components/hax/v7/assumption-surface/model";

// Assumption Surface (shadcn/ui): two agents' assumptions lined up against the same questions, each
// with where it came from (a named source, inferred with no source, or context the agent couldn't
// see), and the question where they differ marked as the reason their answers split. The person
// settles it, or asks the customer (ChatGPT deep research asks clarifying questions; Claude has
// AskUserQuestion). The conclusion built on the wrong assumption is marked stale, not rewritten,
// and re-runs on request, keeping the old one in view. Research on the HAX Components board.

export type SurfaceActions = {
  onSettle: (a: Answer) => void;
  onAsk: () => void;
  onRerun: () => void;
  onReset: () => void;
};

const IDS: AgentId[] = ["refund", "subs"];

export function BasisTag({ b }: { b: Basis }) {
  const I = b.kind === "source" ? FileText : b.kind === "inferred" ? CircleHelp : EyeOff;
  return (
    <span className={cn("flex items-start gap-1 text-xs leading-4", b.kind === "inferred" ? "text-warning" : "text-muted-foreground")}>
      <I aria-hidden className="mt-px size-3.5 shrink-0" />
      <span>{b.kind === "source" ? "From " : ""}{b.label}</span>
    </span>
  );
}

const conclusionOf = (id: AgentId, w: World) => {
  const c = CONCLUSIONS[id];
  const s = w.settled;
  const contradicted = !!s && wrongAgent(s.answer) === id;
  const stale = contradicted && !w.rerun;
  const now = s && w.rerun ? c.after[s.answer] : c.before;
  return { text: now, stale, was: contradicted && w.rerun ? c.before : null };
};

// the question that splits them, and the ways to settle it
export function Settle({ w, a, headingRef }: { w: World; a: SurfaceActions; headingRef?: Ref<HTMLHeadingElement> }) {
  const id = useId();
  const q = QUESTIONS.find((x) => x.splits)!;
  if (w.settled) {
    return (
      <Item variant="muted" size="sm" className="px-3 py-2.5">
        <ItemContent><p ref={headingRef as Ref<HTMLParagraphElement>} tabIndex={-1} className="text-sm leading-5 outline-none">
          <span className="font-medium">Settled by {w.settled.by === "you" ? "you" : `${CASE.customer}'s reply`}, {w.settled.at}:</span> {ANSWERS[w.settled.answer].text}.
          {w.settled.by === "customer" && <span className="mt-1 block text-muted-foreground">{CASE.customer}: &ldquo;{CLARIFY.reply}&rdquo;</span>}
        </p></ItemContent>
        <ItemActions><Button type="button" size="sm" variant="ghost" data-action="reset" onClick={a.onReset}>Undo</Button></ItemActions>
      </Item>
    );
  }
  return (
    <Card asChild size="sm" className="gap-2.5 border-warning/50 px-3"><section aria-labelledby={`${id}-h`}>
      <h4 id={`${id}-h`} ref={headingRef} tabIndex={-1} className="text-sm font-semibold leading-5 outline-none">{q.text}</h4>
      {w.asked ? (
        <div className="flex flex-col gap-2">
          <Item variant="muted" size="sm" className="flex-nowrap items-start gap-2 px-3 py-2"><MessageSquare aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><span><span className="font-medium">Asked {CASE.customer}:</span> {CLARIFY.question}</span></Item>
          <p role="status" className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Waiting for the reply. The agents hold their conclusions until then.</p>
        </div>
      ) : (
        <>
          <p className="text-sm leading-5 text-muted-foreground">This is the one assumption the agents differ on. Answer it, or ask the customer.</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ANSWERS) as Answer[]).map((k) => (
              <Button key={k} type="button" size="sm" variant="outline" data-action={`settle-${k}`} onClick={() => a.onSettle(k)}>{ANSWERS[k].label}</Button>
            ))}
            <Button type="button" size="sm" variant="ghost" data-action="ask" onClick={a.onAsk} className="gap-1.5"><MessageSquare aria-hidden className="size-3.5" />Ask the customer</Button>
          </div>
        </>
      )}
    </section></Card>
  );
}

// each agent's conclusion, what it rests on, and whether it's stale
export function Conclusions({ w, a }: { w: World; a: SurfaceActions }) {
  const agree = !!w.settled && w.rerun;
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {IDS.map((id) => {
          const c = conclusionOf(id, w);
          return (
            <Card key={id} asChild size="sm" className={cn("gap-1.5 px-3", c.stale && "border-destructive/40")}><section aria-label={`${AGENTS[id].name}'s conclusion`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium leading-4 text-muted-foreground">{AGENTS[id].name}</p>
                {c.stale && <Badge variant="destructive">Stale</Badge>}
                {c.was && <Badge variant="success">Re-run</Badge>}
              </div>
              <p className={cn("text-sm leading-5", c.stale && "text-muted-foreground")}>{c.text}</p>
              {c.stale && (
                <>
                  <p className="text-xs leading-4 text-destructive">Rests on &ldquo;{QUESTIONS[0].cells[id].text}&rdquo;, which {w.settled!.by === "you" ? "you" : "the customer"} corrected.</p>
                  <Button type="button" size="sm" variant="outline" data-action="rerun" onClick={a.onRerun} className="mt-1 gap-1.5 self-start"><RefreshCw aria-hidden className="size-3.5" />Re-run with the answer</Button>
                </>
              )}
              {c.was && <p className="text-xs leading-4 text-muted-foreground">Was: <span className="line-through">{c.was}</span></p>}
              {!c.stale && !c.was && <p className="text-xs leading-4 text-muted-foreground">Rests on: {CONCLUSIONS[id].restsOn.map((q) => QUESTIONS.find((x) => x.id === q)!.text.toLowerCase().replace("?", "")).join("; ")}</p>}
            </section></Card>
          );
        })}
      </div>
      {agree && <p className="text-sm font-medium leading-5 text-success">Both agents now agree. Nothing was adopted yet.</p>}
    </div>
  );
}

// the shared UI: context, assumptions lined up by question, the split, and the conclusions
export function AssumptionSurface({ w, a, headingRef }: { w: World; a: SurfaceActions; headingRef?: Ref<HTMLHeadingElement> }) {
  const id = useId();
  return (
    <Card asChild className="gap-4 px-4"><article data-pattern="assumption-surface" aria-labelledby={`${id}-t`}>
      <header className="flex flex-col gap-0.5">
        <h3 id={`${id}-t`} className="text-base font-semibold leading-6">Dispute {CASE.id} · two agents, two answers</h3>
        <p className="text-xs leading-4 text-muted-foreground">{CASE.customer} · opened {CASE.opened} · they differ on 1 of {QUESTIONS.length} assumptions</p>
      </header>

      <div className="flex flex-col gap-1 text-xs leading-4">
        <p><span className="font-medium">Both read:</span> <span className="text-muted-foreground">{SHARED.join(", ")}</span></p>
        {IDS.map((x) => <p key={x}><span className="font-medium">Only the {AGENTS[x].name.toLowerCase()} read:</span> <span className="text-muted-foreground">{AGENTS[x].own.join(", ")}</span></p>)}
      </div>

      {/* phones: one block per question, each agent's assumption under it */}
      <ul aria-label="What each agent assumed" className="flex flex-col gap-2 sm:hidden">
        {QUESTIONS.map((q) => {
          const settled = q.splits && w.settled;
          return (
            <Card key={q.id} asChild size="sm" className={cn("gap-2 px-3", q.splits && !settled && "border-warning/50 bg-warning-soft")}><li>
              <p className="font-medium">{q.text}</p>
              {q.splits && !settled && <p className="flex items-center gap-1 text-xs font-medium leading-4 text-warning"><Split aria-hidden className="size-3.5" />Why their answers differ</p>}
              {settled && <p className="text-xs leading-4 text-success">Settled: {ANSWERS[w.settled!.answer].label}</p>}
              {IDS.map((x) => {
                const cell = q.cells[x];
                const wrong = settled && wrongAgent(w.settled!.answer) === x;
                return (
                  <div key={x} className="flex flex-col gap-0.5 border-t pt-2">
                    <p className="text-xs leading-4 text-muted-foreground">{AGENTS[x].name}</p>
                    <p className={cn(wrong && "text-muted-foreground line-through")}>{cell.text}</p>
                    {wrong && <p className="text-xs leading-4 text-destructive">Corrected</p>}
                    <BasisTag b={cell.basis} />
                  </div>
                );
              })}
            </li></Card>
          );
        })}
      </ul>

      <Table className="hidden table-fixed sm:table">
        <TableCaption className="sr-only">What each agent assumed</TableCaption>
        <TableHeader>
          <TableRow className="text-xs leading-4 hover:bg-transparent">
            <TableHead scope="col" className="w-[34%] text-muted-foreground">Question</TableHead>
            {IDS.map((x) => <TableHead key={x} scope="col" className="text-muted-foreground">{AGENTS[x].name}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {QUESTIONS.map((q) => {
            const settled = q.splits && w.settled;
            return (
              <TableRow key={q.id} className={cn(q.splits && !settled && "bg-warning-soft hover:bg-warning-soft")}>
                <TableHead scope="row" className="h-auto whitespace-normal py-2.5 align-top">
                  <span className="flex flex-col gap-1">
                    {q.text}
                    {q.splits && !settled && <span className="flex items-center gap-1 text-xs font-medium leading-4 text-warning"><Split aria-hidden className="size-3.5" />Why their answers differ</span>}
                    {settled && <span className="text-xs font-normal leading-4 text-success">Settled: {ANSWERS[w.settled!.answer].label}</span>}
                  </span>
                </TableHead>
                {IDS.map((x) => {
                  const cell = q.cells[x];
                  const wrong = settled && wrongAgent(w.settled!.answer) === x;
                  return (
                    <TableCell key={x} className="whitespace-normal py-2.5 align-top">
                      <span className="flex flex-col gap-1">
                        <span className={cn(wrong && "text-muted-foreground line-through")}>{cell.text}</span>
                        {wrong && <span className="text-xs leading-4 text-destructive">Corrected</span>}
                        <BasisTag b={cell.basis} />
                      </span>
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Settle w={w} a={a} headingRef={headingRef} />
      <Conclusions w={w} a={a} />
    </article></Card>
  );
}
