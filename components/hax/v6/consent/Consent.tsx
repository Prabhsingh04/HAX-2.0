"use client";
import { useId } from "react";
import { Lock, ShieldCheck, ThumbsDown, ThumbsUp } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemContent } from "@/components/ui/item";
import { AGENT, ALREADY_USED, ANSWER_LABEL, NEVER, REPLY, USES, type Answer, type Event, type UseId, type World } from "./model";

// Consent (shadcn/ui): people decide whether their data may be used beyond answering them, and can
// change their mind. Claude asked once in a pop-up, with training on by default beside a large
// Accept button and five-year retention bundled in; ChatGPT keeps one switch in Data controls that
// also covers Codex, with Codex environments set elsewhere and ratings handled by their own rule.
// Here each use is its own question with nothing pre-selected and equal buttons, each answer says
// what it means and how long data is kept, the person can decide later, a rating asks before it
// sends a conversation, and turning a use off says what it can't undo. Every choice is dated.
// Research and spec on the HAX Components board (8 Dec).

/** Two equal choices for one use, nothing pre-selected. */
function Choice({ id, value, onChange }: { id: string; value: Answer; onChange: (a: Answer) => void }) {
  return (
    <div role="group" aria-labelledby={id} className="grid grid-cols-2 gap-2">
      {(["allow", "deny"] as const).map((a) => (
        <Button key={a} type="button" size="sm" variant={value === a ? "default" : "outline"} aria-pressed={value === a} data-choice={a} onClick={() => onChange(a)}>
          {a === "allow" ? "Allow" : "Don't allow"}
        </Button>
      ))}
    </div>
  );
}

/** Chat, first run: one question per use, each answer explained, nothing used until the person decides. */
export function ConsentAsk({ w, onAnswer, onDone, onLater }: { w: World; onAnswer: (id: UseId, a: Answer) => void; onDone: () => void; onLater: () => void }) {
  const uid = useId();
  const done = USES.every((u) => w.answers[u.id] !== "unset");
  return (
    <Card size="sm" data-pattern="consent" aria-labelledby={`${uid}-h`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Before we start: how {AGENT} may use your data</p>
        <p className="text-xs leading-4 text-muted-foreground">Two separate choices. Nothing is used for training until you answer.</p>
      </div>
      {USES.map((u) => (
        <div key={u.id} data-use={u.id} className="flex flex-col gap-2 rounded-lg border px-3 py-2.5">
          <p id={`${uid}-${u.id}`} className="text-sm font-medium leading-5">{u.title}</p>
          <dl className="flex flex-col gap-1 text-xs leading-4">
            <div><dt className="inline font-medium">If you allow: </dt><dd className="inline text-muted-foreground">{u.allow}</dd></div>
            <div><dt className="inline font-medium">If you don&apos;t: </dt><dd className="inline text-muted-foreground">{u.deny}</dd></div>
          </dl>
          <Choice id={`${uid}-${u.id}`} value={w.answers[u.id]} onChange={(a) => onAnswer(u.id, a)} />
        </div>
      ))}
      <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />{NEVER}</p>
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button type="button" size="sm" data-action="done" disabled={!done} onClick={onDone}>Save my choices</Button>
        <Button type="button" size="sm" variant="ghost" data-action="later" onClick={onLater}>Decide later</Button>
      </div>
      <p className="text-xs leading-4 text-muted-foreground">{done ? "You can change either one any time in Settings, Data use." : "Answer both, or decide later: until then, neither is used."}</p>
    </Card>
  );
}

/** Chat: the reply with ratings; a rating asks before it sends the conversation when chats aren't allowed. */
export function RatedReply({ w, onRate, onSend, onSettings }: { w: World; onRate: (t: "up" | "down") => void; onSend: (withChat: boolean) => void; onSettings: () => void }) {
  const uid = useId();
  const chats = w.answers.chats;
  return (
    <div data-pattern="consent" className="flex flex-col gap-3">
      <ul className="flex list-disc flex-col gap-1 pl-4 text-sm leading-5">{REPLY.map((l) => <li key={l}>{l}</li>)}</ul>
      <div className="flex items-center gap-1">
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Good reply" data-action="rate-up" aria-pressed={w.thumb === "up"} onClick={() => onRate("up")}><ThumbsUp aria-hidden /></Button>
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Bad reply" data-action="rate-down" aria-pressed={w.thumb === "down"} onClick={() => onRate("down")}><ThumbsDown aria-hidden /></Button>
      </div>
      {w.rating === "asking" && (
        <Card size="sm" aria-labelledby={`${uid}-r`} className="gap-3 border-warning/50 px-3">
          <p id={`${uid}-r`} className="text-sm font-medium leading-5">Send this conversation with your rating?</p>
          <p className="text-sm leading-5 text-muted-foreground">{chats === "unset" ? `You haven't decided whether ${AGENT} may use your chats.` : `You don't let ${AGENT} use your chats.`} A rating on its own still helps; the conversation goes only if you say so, and only this one.</p>
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Button type="button" size="sm" data-action="rating-only" onClick={() => onSend(false)}>Send rating only</Button>
            <Button type="button" size="sm" variant="outline" data-action="with-chat" onClick={() => onSend(true)}>Send this conversation too</Button>
          </div>
        </Card>
      )}
      {(w.rating === "rating-only" || w.rating === "with-chat") && (
        <p tabIndex={-1} data-result className="text-xs leading-4 text-muted-foreground outline-none">
          {w.rating === "with-chat" ? "Thanks. Your rating and this one conversation were sent. Your other chats stay out." : chats === "allow" ? "Thanks. Rating sent with this conversation, as your settings allow." : "Thanks. Only the rating was sent."}
        </p>
      )}
      <p tabIndex={-1} data-status className="flex flex-wrap items-center gap-x-1 text-xs leading-4 text-muted-foreground outline-none">
        <ShieldCheck aria-hidden className="size-3.5" />
        {chats === "allow" ? "Your chats can be used to improve Atlas." : chats === "deny" ? "Your chats aren't used for training." : "You haven't decided how your chats may be used; they aren't used until you do."}
        <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" data-action="open-settings" onClick={onSettings}>Change</Button>
      </p>
    </div>
  );
}

const tone = (a: Answer) => (a === "allow" ? "success" : a === "deny" ? "secondary" : "outline") as "success" | "secondary" | "outline";

/** Settings panel: each use with its answer and date, a way to change it, and what changing can't undo. */
export function DataUseSettings({ w, onSet, onAskOff, onCancelOff, history }: { w: World; onSet: (id: UseId, a: Answer) => void; onAskOff: (id: UseId) => void; onCancelOff: () => void; history: Event[] }) {
  const uid = useId();
  const dated = (id: UseId) => [...history].reverse().find((e) => e.text.startsWith(USES.find((u) => u.id === id)!.title))?.at;
  return (
    <Card size="sm" data-pattern="consent" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-h`} className="text-sm font-medium leading-5">Data use</p>
        <p className="text-xs leading-4 text-muted-foreground">What {AGENT} may do with your data beyond answering you.</p>
      </div>
      {USES.map((u) => {
        const a = w.answers[u.id];
        const confirming = w.confirmOff === u.id;
        return (
          <div key={u.id} data-use={u.id} className="flex flex-col gap-2 border-t pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id={`${uid}-${u.id}`} className="text-sm font-medium leading-5">{u.title}</p>
              <Badge variant={tone(a)}>{ANSWER_LABEL[a]}{dated(u.id) ? ` · ${dated(u.id)}` : ""}</Badge>
            </div>
            <p className="text-xs leading-4 text-muted-foreground">{a === "allow" ? u.allow : a === "deny" ? u.deny : "Not used until you decide."}</p>
            {confirming ? (
              <Item variant="muted" size="sm" className="px-2.5 py-2">
                <ItemContent className="gap-2">
                  <p tabIndex={-1} data-confirm className="text-sm leading-5 outline-none">
                    {u.id === "chats"
                      ? `From now on, new chats aren't used. ${ALREADY_USED} chats already used in training stay in models trained on them; the rest are deleted within 30 days.`
                      : "From now on, code isn't used. Code already used in training stays in models trained on it."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" data-action="confirm-off" onClick={() => onSet(u.id, "deny")}>Turn off</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={onCancelOff}>Keep it on</Button>
                  </div>
                </ItemContent>
              </Item>
            ) : a === "allow" ? (
              <div><Button type="button" size="sm" variant="outline" data-action={`off-${u.id}`} onClick={() => onAskOff(u.id)}>Turn off</Button></div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" data-action={`allow-${u.id}`} onClick={() => onSet(u.id, "allow")}>Allow</Button>
                {a === "unset" && <Button type="button" size="sm" variant="outline" data-action={`deny-${u.id}`} onClick={() => onSet(u.id, "deny")}>Don&apos;t allow</Button>}
              </div>
            )}
          </div>
        );
      })}
      <p className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="mt-px size-3.5 shrink-0" />{NEVER}</p>
      {history.length > 0 && (
        <div className="flex flex-col gap-1 border-t pt-3">
          <p className="text-xs font-medium leading-4">Your choices</p>
          <ol className="flex flex-col gap-0.5 text-xs leading-4 text-muted-foreground">
            {[...history].reverse().map((e, i) => <li key={i}><span className="tabular-nums">{e.at}</span> · {e.text}</li>)}
          </ol>
        </div>
      )}
    </Card>
  );
}
