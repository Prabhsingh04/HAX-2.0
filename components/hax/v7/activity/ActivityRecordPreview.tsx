"use client";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, FileDiff, RotateCcw } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { Answer, NotChecked, RecordActions, RecordLine, RewindMenu, SessionList, TranscriptDialog, type RewindChoice } from "@/components/hax/v7/activity/ActivityRecord";
import { ANSWER, FOLLOW_UP, FOLLOW_UP_ANSWER, FOLLOW_UP_PROMPT, NOT_CHECKED, PROMPT, SESSIONS, TURN } from "@/components/hax/v7/activity/model";

// Activity Record's live preview on v6 (shadcn/ui). Chat: a finished turn, its steps folded under
// the answer, as Claude and Codex keep them. Shared UI: coming back to several sessions, grouped
// by what each needs, as Claude Code's agent view lists them. The side panel jumps to each state
// and follows clicks inside the pattern. Simulated data; nothing runs.

const PLACES = ["Chat", "Shared UI"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Folded", "Steps open", "Step output", "Transcript", "Rewind", "Code restored", "Rewound", "Follow-up", "Sessions", "Session open"] as const;
type State = (typeof STATES)[number];
type Restored = null | "code" | "conversation" | "both";
type FollowUp = "none" | "running" | "done";

const FOLLOW_UP_MS = 1800;

export function ActivityRecordPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [open, setOpen] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [transcript, setTranscript] = useState(false);
  const [rewind, setRewind] = useState(false);
  const [restored, setRestored] = useState<Restored>(null);
  const [follow, setFollow] = useState<FollowUp>("none");
  const [followOpen, setFollowOpen] = useState(false);
  const [followOutput, setFollowOutput] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [peekOpen, setPeekOpen] = useState(false);
  const [peekOutput, setPeekOutput] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const rewindBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (follow !== "running") return;
    const t = window.setTimeout(() => { setFollow("done"); setAnnounce("Done: the EU region failed the same way, and 5s covers it."); }, FOLLOW_UP_MS);
    return () => window.clearTimeout(t);
  }, [follow]);

  const state: State =
    place === "Shared UI" ? (selected ? "Session open" : "Sessions")
    : transcript ? "Transcript"
    : rewind ? "Rewind"
    : restored === "code" ? "Code restored"
    : restored ? "Rewound"
    : follow !== "none" ? "Follow-up"
    : output ? "Step output"
    : open ? "Steps open"
    : "Folded";

  const reset = () => {
    setOpen(false); setOutput(null); setFocus(null); setTranscript(false); setRewind(false); setRestored(null);
    setFollow("none"); setFollowOpen(false); setFollowOutput(null); setSelected(null); setPeekOpen(false); setPeekOutput(null);
  };
  const setState = (s: State) => {
    reset();
    setPlace(s === "Sessions" || s === "Session open" ? "Shared UI" : "Chat");
    if (s === "Steps open") setOpen(true);
    if (s === "Step output") { setOpen(true); setOutput("c1"); }
    if (s === "Transcript") setTranscript(true);
    if (s === "Rewind") setRewind(true);
    if (s === "Code restored") setRestored("code");
    if (s === "Rewound") setRestored("both");
    if (s === "Follow-up") setFollow("done");
    if (s === "Session open") setSelected("timeout");
  };

  // following a citation opens the record at that step and its output
  const cite = (id: string) => { setOpen(true); setOutput(id); setFocus(id); };
  const pick = (c: RewindChoice) => {
    setRewind(false);
    setRestored(c);
    setAnnounce(c === "code" ? "Code restored: config/payment.yaml is back to 2s. The turn and its record stay." : "Rewound to before this turn. Your message is back in the box.");
  };
  const closeRewind = () => { setRewind(false); rewindBtn.current?.focus(); };

  const session = SESSIONS.find((s) => s.id === selected);
  const gone = restored === "conversation" || restored === "both";

  const changed = (
    <Badge variant="outline" className="gap-1.5 font-medium">
      <FileDiff aria-hidden className="size-3.5 text-muted-foreground" />
      config/payment.yaml
      {restored === "code" ? <span className="text-muted-foreground">restored</span> : <><span className="text-success">+1</span><span className="text-destructive">−1</span></>}
    </Badge>
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); setSelected(null); } }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      {place === "Chat" ? (
        <>
          {gone ? (
            <>
              <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground"><RotateCcw aria-hidden className="size-3.5" />Rewound to before this turn{restored === "both" ? ", code included" : ""}. The record of it stays in the transcript.</p>
              <div className="flex flex-col gap-2 rounded-2xl border bg-background p-3">
                <p className="text-sm leading-5">{PROMPT}</p>
                <div className="flex justify-between gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => setTranscript(true)}>Transcript</Button>
                  <Button type="button" size="sm" onClick={() => setRestored(null)}>Send again</Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <UserTurn>{PROMPT}</UserTurn>
              <AgentTurn>
                <RecordLine record={TURN} open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setOutput(null); setFocus(null); } }} output={output} onOutputChange={(id) => { setOutput(id); setFocus(null); }} focus={focus} />
                <Answer claims={ANSWER} record={TURN} onCite={cite} />
                <NotChecked
                  text={NOT_CHECKED}
                  action={follow === "none" && <Button type="button" size="sm" variant="outline" onClick={() => { setFollow("running"); setAnnounce("Checking the EU region."); }}>Check the EU region</Button>}
                />
                {restored === "code" && (
                  <p className="flex items-start gap-2 text-sm leading-5 text-muted-foreground"><RotateCcw aria-hidden className="mt-0.5 size-4 shrink-0" /><span>Code restored to before this turn: config/payment.yaml is back to 2s. The turn and its record stay.</span></p>
                )}
                <RecordActions changed={changed} onTranscript={() => setTranscript(true)} onRewind={restored ? undefined : () => setRewind(!rewind)} rewindOpen={rewind} rewindRef={rewindBtn} />
                {rewind && <RewindMenu onPick={pick} onCancel={closeRewind} />}
              </AgentTurn>
              {follow !== "none" && (
                <>
                  <UserTurn>{FOLLOW_UP_PROMPT}</UserTurn>
                  <AgentTurn>
                    {follow === "running" ? (
                      <p className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-4" />Searching the EU checkout logs…</p>
                    ) : (
                      <>
                        <RecordLine record={FOLLOW_UP} open={followOpen} onOpenChange={setFollowOpen} output={followOutput} onOutputChange={setFollowOutput} />
                        <Answer claims={FOLLOW_UP_ANSWER} record={FOLLOW_UP} onCite={(id) => { setFollowOpen(true); setFollowOutput(id); }} />
                      </>
                    )}
                  </AgentTurn>
                </>
              )}
            </>
          )}
          <TranscriptDialog open={transcript} onClose={() => setTranscript(false)} turns={follow === "done" ? [{ prompt: PROMPT, record: TURN }, { prompt: FOLLOW_UP_PROMPT, record: FOLLOW_UP }] : [{ prompt: PROMPT, record: TURN }]} />
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <SessionList sessions={SESSIONS} selected={selected} onSelect={(id) => { setSelected(id); setPeekOpen(false); setPeekOutput(null); }} />
          {session && (
            <Card asChild className="gap-3 px-4"><section aria-label={`${session.title}: record`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-5">{session.title}</p>
                  <p className="text-xs leading-4 text-muted-foreground">{session.group} · {session.age}</p>
                </div>
                {session.group === "Ready for review" && <CircleCheck aria-hidden className="size-4 shrink-0 text-success" />}
              </div>
              <p className="text-sm leading-5">{session.line}</p>
              <RecordLine record={session.record} open={peekOpen} onOpenChange={setPeekOpen} output={peekOutput} onOutputChange={setPeekOutput} live={session.group === "Working" ? session.line : undefined} />
              {session.id === "timeout" && (
                <div className="flex justify-end">
                  <Button type="button" size="sm" variant="outline" onClick={() => { reset(); setPlace("Chat"); setOpen(true); }}>Open conversation</Button>
                </div>
              )}
            </section></Card>
          )}
        </div>
      )}
    </LiveStage>
  );
}
