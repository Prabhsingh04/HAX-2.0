"use client";
import { useEffect, useId, useRef, useState } from "react";
import { CircleCheck } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/hax/v7/vendor/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { Draft, SendBar, Threads } from "@/components/hax/v7/review-as-dialogue/ReviewAsDialogue";
import { DOC, optionOf, settled, THREADS, V1, v2, type Answers, type ThreadId } from "@/components/hax/v7/review-as-dialogue/model";

// Review as Dialogue's live preview on v6 (shadcn/ui). Shared UI: the comms agent's fee notice with
// three of your comments; send them, and the agent answers each in its thread: it revises one, asks
// about one and keeps a line for one, with its reason. Settle each and version 2 is built from your
// answers, with what changed; approve it. Chat: the same exchange in a conversation. State signal:
// the same as data. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Comments ready", "Agent answered", "Version 2", "Approved"] as const;
type World = { sent: boolean; working: boolean; answers: Answers; approved: boolean };
const START: World = { sent: false, working: false, answers: {}, approved: false };
const ALL: Answers = { c1: "resolve", c2: "add", c3: "keep" };
const APPROVED_AT = "14:26";

export function ReviewAsDialoguePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<World>(START);
  const [view, setView] = useState<"1" | "2">("2");
  const [changes, setChanges] = useState(true);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const focusAfter = useRef<string | null>(null);
  const switchId = useId();

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });
  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };

  const done = settled(w.answers);
  const version = done ? v2(w.answers) : V1;
  const open = THREADS.filter((t) => !w.answers[t.id]);

  const send = () => {
    setW({ ...START, sent: true, working: true });
    setAnnounce(`Sent ${THREADS.length} comments to the ${DOC.agent.toLowerCase()}.`);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      focusAfter.current = `[data-thread="${THREADS[0].id}"] [data-reply]`;
      setW((x) => ({ ...x, working: false }));
      setAnnounce(`The ${DOC.agent.toLowerCase()} answered: revised one, asks you about one, kept a line for one.`);
    }, 1600);
  };
  const answer = (id: ThreadId, option: string) => {
    const answers = { ...w.answers, [id]: option };
    const next = THREADS.find((t) => !answers[t.id]);
    focusAfter.current = next ? `[data-thread="${next.id}"] [data-reply]` : '[data-action="approve"]';
    setW((x) => ({ ...x, answers }));
    setView("2");
    const t = THREADS.find((x) => x.id === id)!;
    setAnnounce(`Comment ${THREADS.indexOf(t) + 1} settled: ${optionOf(t, answers)!.label}.${next ? "" : " Version 2 is ready, built from your answers."}`);
  };
  const undo = (id: ThreadId) => {
    focusAfter.current = `[data-answer^="${id}-"]`;
    setW((x) => { const answers = { ...x.answers }; delete answers[id]; return { ...x, answers, approved: false }; });
    setAnnounce("Answer undone. Version 2 waits until every comment is settled.");
  };
  const approve = () => { focusAfter.current = '[data-action="unapprove"]'; setW((x) => ({ ...x, approved: true })); setAnnounce("Approved version 2. Ready to send."); };
  const unapprove = () => { focusAfter.current = '[data-action="approve"]'; setW((x) => ({ ...x, approved: false })); setAnnounce("Approval undone."); };

  const state = w.approved ? "Approved" : done ? "Version 2" : w.sent ? "Agent answered" : "Comments ready";
  const setState = (s: string) => {
    stop();
    setView("2");
    setW(s === "Agent answered" ? { ...START, sent: true } : s === "Version 2" ? { ...START, sent: true, answers: ALL } : s === "Approved" ? { ...START, sent: true, answers: ALL, approved: true } : START);
  };

  const threads = <Threads sent={w.sent} working={w.working} answers={w.answers} onAnswer={answer} onUndo={undo} />;
  const showing = done && view === "2" ? 2 : 1;

  // what the person does next, at the foot of the draft
  const foot = !w.sent ? (
    <SendBar onSend={send} />
  ) : w.approved ? (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <p role="status" className="flex items-center gap-1.5 text-sm leading-5"><CircleCheck aria-hidden className="size-4 text-success" />Version 2 approved by you at {APPROVED_AT}. Ready to send.</p>
      <Button type="button" size="sm" variant="ghost" data-action="unapprove" onClick={unapprove}>Undo</Button>
    </div>
  ) : done ? (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <p className="text-xs leading-4 text-muted-foreground">Version 2 is built from your answers to all {THREADS.length} comments.</p>
      <Button type="button" size="sm" data-action="approve" onClick={approve}>Approve version 2</Button>
    </div>
  ) : (
    <p className="text-xs leading-4 text-muted-foreground">{w.working ? `The ${DOC.agent.toLowerCase()} is answering your comments…` : `Settle each comment to get version 2 · ${THREADS.length - open.length} of ${THREADS.length} settled`}</p>
  );

  const draftCard = (
    <Card className="gap-3 has-[>[data-slot=card-footer]]:pb-0">
      <CardHeader>
        <CardTitle>{DOC.title}</CardTitle>
        <CardDescription>Drafted by the {DOC.agent.toLowerCase()} · version {showing}{done && showing === 1 ? " (earlier)" : ""}</CardDescription>
        <CardAction>
          {w.approved ? <Badge variant="success">Approved</Badge> : done ? <Badge variant="secondary">Version 2 ready</Badge> : w.sent ? <Badge variant="warning">{open.length} to settle</Badge> : <Badge variant="outline">In review</Badge>}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {done && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Select value={view} onValueChange={(v) => setView(v as "1" | "2")}>
              <SelectTrigger size="sm" aria-label="Version" className="w-[9.5rem]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="2">Version 2 (latest)</SelectItem>
                <SelectItem value="1">Version 1</SelectItem>
              </SelectContent>
            </Select>
            {showing === 2 && (
              <label htmlFor={switchId} className="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
                <Switch id={switchId} checked={changes} onCheckedChange={setChanges} />Show changes
              </label>
            )}
          </div>
        )}
        <Draft version={showing} paragraphs={showing === 2 ? version : V1} showChanges={changes} />
      </CardContent>
      <CardFooter>{foot}</CardFooter>
    </Card>
  );

  const signal = {
    type: "review-as-dialogue",
    draft: { title: DOC.title, by: DOC.agent, version: done ? 2 : 1, approved: w.approved },
    threads: THREADS.map((t) => ({
      id: t.id, on: V1.find((p) => p.id === t.on)!.text, comment: t.comment,
      reply: w.sent && !w.working ? { kind: t.kind, text: t.reply, proposes: t.after ?? null, rests_on: t.rests ?? null } : null,
      settled: optionOf(t, w.answers)?.id ?? null,
    })),
    expects: !w.sent ? ["send_comments"] : w.working ? ["wait"] : !done ? ["settle_each_thread"] : w.approved ? ["send"] : ["approve_version_2", "compare_versions", "undo_an_answer"],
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
        {place === "Shared UI" && (
          <div className="flex flex-col gap-4">
            {draftCard}
            <section aria-label="Comments" className="flex flex-col gap-2">
              <h3 className="text-xs font-medium leading-4 text-muted-foreground">Comments · {THREADS.length}</h3>
              {threads}
            </section>
          </div>
        )}

        {place === "Chat" && (
          <>
            <AgentTurn>
              <p className="text-sm leading-5">Here&apos;s the fee notice for Monday. Comment on anything before it goes out.</p>
              {!w.sent && <Draft version={1} paragraphs={V1} showChanges={false} className="rounded-xl border p-4" />}
            </AgentTurn>
            {!w.sent ? (
              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium leading-4 text-muted-foreground">Your comments</p>
                {threads}
                <SendBar onSend={send} />
              </div>
            ) : (
              <>
                <UserTurn>{THREADS.length} comments on the fee notice: {THREADS.map((t, i) => `${i + 1}. ${t.comment}`).join(" ")}</UserTurn>
                <AgentTurn>
                  <p className="text-sm leading-5">{w.working ? "Reading your comments…" : "I changed one, I need you on one, and I kept a line for one. Here's why, comment by comment."}</p>
                  {threads}
                  {done && <>{<p className="text-sm leading-5">Here&apos;s version 2, built from your answers.</p>}{draftCard}</>}
                </AgentTurn>
              </>
            )}
          </>
        )}

        {place === "State signal" && (
          <pre data-pattern="review-as-dialogue" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
