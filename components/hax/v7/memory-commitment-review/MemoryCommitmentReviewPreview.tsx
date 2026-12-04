"use client";
import { useEffect, useRef, useState } from "react";
import { CircleCheck } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { initialChoices, MemoryList, MemoryReview, type Choices } from "@/components/hax/v7/memory-commitment-review/MemoryCommitmentReview";
import { AGENT, EXISTING, PROPOSALS, SAVED_AT, SCOPE_LABEL, type Memory } from "@/components/hax/v7/memory-commitment-review/model";

// Memory Commitment Review's live preview on v6 (shadcn/ui). Chat: at the end of a reconciliation
// session the agent lists what it would remember: a new preference, a fact that replaces an older
// memory, a belief that changed during the session, and one it would leave out. Keep, edit, rescope
// or drop each, then save; nothing is kept before that. Settings panel: the agent's memory by who
// sees it, with the review on top while it waits, and Forget on every memory. State signal: the
// same as data. Simulated.

const PLACES = ["Chat", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["To review", "Saved", "Nothing saved", "Forgot one"] as const;
type World = { decided: "pending" | "saved" | "skipped"; choices: Choices; forgotten: string[] };
const fresh = (): World => ({ decided: "pending", choices: initialChoices(), forgotten: [] });

export function MemoryCommitmentReviewPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(fresh);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });

  const kept = PROPOSALS.filter((p) => w.choices[p.id].keep);
  // a saved memory that replaces an older one takes its place
  const replaced = new Set(w.decided === "saved" ? kept.filter((p) => p.kind === "replaces").map((p) => EXISTING.find((m) => m.text === p.before)?.id) : []);
  const saved: Memory[] = w.decided === "saved" ? kept.map((p) => ({ id: p.id, text: w.choices[p.id].text, scope: w.choices[p.id].scope, source: `${p.source}, today ${p.at}`, replaces: p.kind === "replaces" ? p.before : undefined })) : [];
  const memories = [...EXISTING.filter((m) => !replaced.has(m.id)), ...saved].filter((m) => !w.forgotten.includes(m.id));
  const scopes = [...new Set(kept.map((p) => SCOPE_LABEL[w.choices[p.id].scope].toLowerCase()))].join(", ");

  const save = () => {
    focusAfter.current = '[data-saved] [role="status"]';
    setW((x) => ({ ...x, decided: "saved" }));
    setAnnounce(`Saved ${kept.length} memories. Nothing else from this session is kept.`);
  };
  const skip = () => { focusAfter.current = '[data-saved] [role="status"]'; setW((x) => ({ ...x, decided: "skipped" })); setAnnounce("Saved nothing from this session."); };
  const undo = () => { focusAfter.current = '[data-action="save"]'; setW((x) => ({ ...x, decided: "pending", forgotten: [] })); setAnnounce("Undone. The memories are back for review, not saved."); };
  const forget = (id: string) => {
    const m = memories.find((x) => x.id === id);
    focusAfter.current = '[data-forgot] [role="status"]';
    setW((x) => ({ ...x, forgotten: [...x.forgotten, id] }));
    setAnnounce(`Forgot: ${m?.text ?? "memory"}`);
  };
  const unforget = () => { focusAfter.current = null; setW((x) => ({ ...x, forgotten: x.forgotten.slice(0, -1) })); setAnnounce("Memory restored."); };

  const state = w.forgotten.length ? "Forgot one" : w.decided === "saved" ? "Saved" : w.decided === "skipped" ? "Nothing saved" : "To review";
  const setState = (s: string) => setW(s === "Saved" ? { ...fresh(), decided: "saved" } : s === "Nothing saved" ? { ...fresh(), decided: "skipped" } : s === "Forgot one" ? { ...fresh(), decided: "saved", forgotten: ["p1"] } : fresh());

  const review = <MemoryReview choices={w.choices} onChange={(id, c) => setW((x) => ({ ...x, choices: { ...x.choices, [id]: c } }))} onSave={save} onSkip={skip} session={AGENT.session} />;
  const outcome = w.decided !== "pending" && (
    <div data-saved>
      <Item variant="muted" size="sm" className="px-3">
        <ItemContent>
          <p role="status" tabIndex={-1} className="flex items-start gap-2 text-sm leading-5 outline-none">
            <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
            <span>{w.decided === "saved" ? <>Saved {kept.length} {kept.length === 1 ? "memory" : "memories"} at {SAVED_AT} ({scopes}). Nothing else from this session is kept.</> : <>Nothing from this session was saved. Next month starts from what I already remembered.</>}</span>
          </p>
        </ItemContent>
        <ItemActions><Button type="button" size="sm" variant="ghost" data-action="undo" onClick={undo}>Undo</Button></ItemActions>
      </Item>
    </div>
  );
  const lastForgot = w.forgotten.length ? [...EXISTING, ...saved].find((m) => m.id === w.forgotten[w.forgotten.length - 1]) : null;

  const signal = {
    type: "memory-commitment-review",
    agent: AGENT.name,
    session: AGENT.session,
    status: w.decided,
    proposed: PROPOSALS.map((p) => ({ id: p.id, kind: p.kind, text: w.choices[p.id].text, edited: w.choices[p.id].text !== p.text, source: p.source, at: p.at, keep: w.choices[p.id].keep, scope: w.choices[p.id].scope, agent_suggested: { keep: p.keep, scope: p.scope }, ...(p.before ? { before: p.before } : {}) })),
    memory: memories.map((m) => ({ id: m.id, text: m.text, scope: m.scope, source: m.source })),
    forgotten: w.forgotten,
    expects: w.decided === "pending" ? ["keep_or_drop_each", "edit", "set_scope", "save", "save_nothing"] : ["undo", "forget"],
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
        {place === "Chat" && (
          <>
            <UserTurn>That&apos;s everything for November. Close it out.</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">Done. 214 transactions matched, the 3 variances under $50 are grouped into one line, and nothing is left open.</p>
              {w.decided === "pending" ? (
                <>
                  <p className="text-sm leading-5">Before I close the session, here&apos;s what I&apos;d remember for next month. I&apos;ll keep only what you save.</p>
                  {review}
                </>
              ) : outcome}
              {w.decided === "saved" && <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setPlace("Settings panel")}>Manage memory</Button>}
            </AgentTurn>
          </>
        )}

        {place === "Settings panel" && (
          <div className="flex flex-col gap-4">
            {w.decided === "pending" ? review : outcome}
            <Card className="gap-3">
              <CardHeader>
                <CardTitle>Memory</CardTitle>
                <CardDescription>{AGENT.name} · what it brings to every session in {AGENT.project}</CardDescription>
                <CardAction><Badge variant="secondary">{memories.length} memories</Badge></CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {lastForgot && (
                  <div data-forgot>
                    <Item variant="muted" size="sm" className="px-3">
                      <ItemContent><p role="status" tabIndex={-1} className="text-sm leading-5 outline-none">Forgot &ldquo;{lastForgot.text.replace(/\.$/, "")}&rdquo;. It won&apos;t be used again; the chat it came from is unchanged.</p></ItemContent>
                      <ItemActions><Button type="button" size="sm" variant="ghost" onClick={unforget}>Undo</Button></ItemActions>
                    </Item>
                  </div>
                )}
                <MemoryList memories={memories} fresh={saved.map((m) => m.id)} onForget={forget} />
              </CardContent>
            </Card>
          </div>
        )}

        {place === "State signal" && (
          <pre data-pattern="memory-commitment-review" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
