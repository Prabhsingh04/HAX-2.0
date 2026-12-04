"use client";
import { useEffect, useId, useRef, useState } from "react";
import { CircleCheck } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { AuthorMark, DocSection, HolderBadge, TakeOver } from "@/components/hax/v7/co-editing-surface/CoEditingSurface";
import { AUTHORS, DOC, SECTIONS, SUGGESTION, TIMELINE_REST, YOUR_TIMELINE, type Author, type Para } from "@/components/hax/v7/co-editing-surface/model";

// Co-Editing Surface's live preview on v6 (shadcn/ui). Shared UI: a postmortem three agents and the
// person write together. The logs agent is still writing the timeline; take it over (the agent stops
// there), add a line, and hand it back: the agent finishes around your line. The payments agent
// suggests an action item for the section you hold; accept or dismiss it. Mark it ready once no one
// is writing. Chat: the lead agent's note of who holds what. State signal: the same as data. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Drafting", "You took over", "Handed back", "Ready"] as const;
type Timeline = "agent" | "you" | "back" | "done";
type World = { timeline: Timeline; yourLine: Para | null; suggestion: "pending" | "accepted" | "dismissed"; ready: boolean };
const START: World = { timeline: "agent", yourLine: null, suggestion: "pending", ready: false };
const READY_AT = "14:58";

export function CoEditingSurfacePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>(START);
  const [authors, setAuthors] = useState(true);
  const [draft, setDraft] = useState(YOUR_TIMELINE.text);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const focusAfter = useRef<string | null>(null);
  const switchId = useId();
  const draftId = useId();

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });
  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };

  const take = () => { stop(); focusAfter.current = "textarea"; setW((x) => ({ ...x, timeline: "you", ready: false })); setAnnounce("You hold Timeline. The logs agent stopped writing there."); };
  const add = () => {
    if (!draft.trim()) return;
    focusAfter.current = '[data-action="hand-back"]';
    setW((x) => ({ ...x, yourLine: { ...YOUR_TIMELINE, text: draft.trim() } }));
    setAnnounce("Added your line to Timeline.");
  };
  const handBack = () => {
    setW((x) => ({ ...x, timeline: "back" }));
    setAnnounce("Handed Timeline back. The logs agent is finishing it around your line.");
    timer.current = window.setTimeout(() => { timer.current = null; setW((x) => ({ ...x, timeline: "done" })); setAnnounce("The logs agent finished Timeline. Your line is unchanged."); }, 1600);
  };
  const accept = () => { focusAfter.current = '[data-action="ready"]'; setW((x) => ({ ...x, suggestion: "accepted" })); setAnnounce("Accepted the payments agent's action item."); };
  const dismiss = () => { focusAfter.current = '[data-action="ready"]'; setW((x) => ({ ...x, suggestion: "dismissed" })); setAnnounce("Dismissed the suggestion."); };
  const ready = () => { focusAfter.current = '[data-ready] [role="status"]'; setW((x) => ({ ...x, ready: true })); setAnnounce("Marked ready for review."); };

  const state = w.ready ? "Ready" : w.timeline === "you" ? "You took over" : w.timeline === "back" || (w.timeline === "done" && w.yourLine) ? "Handed back" : "Drafting";
  const setState = (s: string) => {
    stop();
    setDraft(YOUR_TIMELINE.text);
    setW(s === "You took over" ? { ...START, timeline: "you" }
      : s === "Handed back" ? { ...START, timeline: "done", yourLine: YOUR_TIMELINE }
      : s === "Ready" ? { timeline: "done", yourLine: YOUR_TIMELINE, suggestion: "accepted", ready: true }
      : START);
  };

  // the sections as they stand
  const timelineParas = [...SECTIONS[1].paras, ...(w.yourLine ? [w.yourLine] : []), ...(w.timeline === "done" ? [TIMELINE_REST] : [])];
  const actionParas = [...SECTIONS[3].paras, ...(w.suggestion === "accepted" ? [{ id: "a2", by: SUGGESTION.by, text: SUGGESTION.text, note: "Suggested by the payments agent, accepted by you" } as Para] : [])];
  const timelineHolder: Author = w.timeline === "you" ? "you" : "logs";
  const writing = w.timeline === "agent" || w.timeline === "back";
  const canReady = !writing && w.timeline !== "you" && w.suggestion !== "pending";
  const holders: { title: string; holder: Author; writing?: boolean }[] = [
    { title: "Summary", holder: "triage" }, { title: "Timeline", holder: timelineHolder, writing }, { title: "Root cause", holder: "payments" }, { title: "Action items", holder: "you" },
  ];

  const suggestion = w.suggestion === "pending" && (
    <Item variant="outline" size="sm" className="items-start px-3" data-suggestion>
      <ItemContent className="gap-1">
        <ItemTitle className="w-auto gap-2"><AuthorMark by={SUGGESTION.by} />{AUTHORS[SUGGESTION.by].name} suggests adding</ItemTitle>
        <p className="text-sm leading-5">{SUGGESTION.text}</p>
        <ItemDescription className="text-xs leading-4">{SUGGESTION.why} You hold this section, so it&apos;s your call.</ItemDescription>
      </ItemContent>
      <ItemActions className="w-full sm:w-auto">
        <Button type="button" size="sm" data-action="accept" onClick={accept}>Accept</Button>
        <Button type="button" size="sm" variant="ghost" onClick={dismiss}>Dismiss</Button>
      </ItemActions>
    </Item>
  );

  const doc = (
    <Card data-pattern="co-editing-surface" className="gap-4 has-[>[data-slot=card-footer]]:pb-0">
      <CardHeader>
        <CardTitle>{DOC.title}</CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-1.5">
          <span>{DOC.where} · edited {DOC.edited} ·</span>
          <span className="flex items-center gap-0.5" aria-label="Writers: Maya Chen, Triage agent, Logs agent, Payments agent">{(Object.keys(AUTHORS) as Author[]).map((a) => <AuthorMark key={a} by={a} className="ring-2 ring-card" />)}</span>
        </CardDescription>
        <CardAction>
          <label htmlFor={switchId} className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><Switch id={switchId} checked={authors} onCheckedChange={setAuthors} />Authors</label>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <DocSection title="Summary" holder="triage" paras={SECTIONS[0].paras} showAuthors={authors} />
        <DocSection title="Timeline" holder={timelineHolder} writing={writing} paras={timelineParas} showAuthors={authors}
          action={w.timeline === "agent" ? <TakeOver agent="logs" onClick={take} /> : w.timeline === "you" ? <Button type="button" size="sm" variant="outline" data-action="hand-back" onClick={handBack}>Hand back to the logs agent</Button> : undefined}>
          {w.timeline === "you" && (
            <div className="flex flex-col gap-2">
              <p className="text-xs leading-4 text-muted-foreground">The logs agent stopped here. Its lines stay; add yours, then hand it back.</p>
              <label htmlFor={draftId} className="sr-only">Add a line to the timeline</label>
              <Textarea id={draftId} value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} className="min-h-0 text-sm" />
              <Button type="button" size="sm" className="self-start" onClick={add} disabled={!draft.trim()}>{w.yourLine ? "Replace your line" : "Add line"}</Button>
            </div>
          )}
        </DocSection>
        <DocSection title="Root cause" holder="payments" paras={SECTIONS[2].paras} showAuthors={authors} />
        <DocSection title="Action items" holder="you" paras={actionParas} showAuthors={authors}>{suggestion}</DocSection>
      </CardContent>
      <CardFooter className="flex-wrap justify-between">
        {w.ready ? (
          <div data-ready className="flex w-full flex-wrap items-center justify-between gap-2">
            <p role="status" tabIndex={-1} className="flex items-center gap-1.5 text-sm leading-5 outline-none"><CircleCheck aria-hidden className="size-4 text-success" />Ready for review, marked by you at {READY_AT}.</p>
            <Button type="button" size="sm" variant="ghost" onClick={() => setW((x) => ({ ...x, ready: false }))}>Undo</Button>
          </div>
        ) : (
          <>
            <p className="text-xs leading-4 text-muted-foreground">{writing ? "The logs agent is still writing Timeline." : w.timeline === "you" ? "You hold Timeline." : w.suggestion === "pending" ? "One suggestion waits for you." : "No one is writing."}</p>
            <Button type="button" size="sm" data-action="ready" disabled={!canReady} onClick={ready}>Mark ready for review</Button>
          </>
        )}
      </CardFooter>
    </Card>
  );

  const signal = {
    type: "co-editing-surface",
    document: DOC.title,
    sections: holders.map((h) => ({ section: h.title, holder: h.holder === "you" ? AUTHORS.you.name : AUTHORS[h.holder].name, writing: !!h.writing })),
    authors: [...SECTIONS[0].paras, ...timelineParas, ...SECTIONS[2].paras, ...actionParas].map((p) => ({ id: p.id, by: AUTHORS[p.by].name, ...(p.kept ? { kept_by_holder: true } : {}) })),
    suggestion: { from: AUTHORS[SUGGESTION.by].name, to_section: "Action items", status: w.suggestion },
    ready_for_review: w.ready,
    expects: w.timeline === "agent" ? ["take_over", "accept_or_dismiss"] : w.timeline === "you" ? ["add_line", "hand_back"] : canReady && !w.ready ? ["mark_ready"] : ["wait"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      <div ref={root} className="contents">
        {place === "Shared UI" && doc}

        {place === "Chat" && (
          <>
            <UserTurn>Where are we on the INC-2291 postmortem?</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">It&apos;s in the shared doc. Here&apos;s who holds each section; only the holder writes in it.</p>
              <ul aria-label="Sections" className="flex flex-col gap-1.5">
                {holders.map((h) => (
                  <li key={h.title}>
                    <Item variant="outline" size="sm" className="px-3">
                      <ItemContent><ItemTitle className="w-auto">{h.title}</ItemTitle></ItemContent>
                      <ItemActions><HolderBadge holder={h.holder} writing={h.writing} />{h.title === "Timeline" && w.timeline === "agent" && <TakeOver agent="logs" onClick={take} />}</ItemActions>
                    </Item>
                  </li>
                ))}
              </ul>
              {suggestion}
              {w.timeline === "you" && <p className="text-sm leading-5 text-muted-foreground">You hold Timeline now. Add your line in the doc, then hand it back.</p>}
              <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setPlace("Shared UI")}>Open the doc</Button>
            </AgentTurn>
          </>
        )}

        {place === "State signal" && (
          <pre data-pattern="co-editing-surface" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
