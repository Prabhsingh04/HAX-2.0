"use client";
import { useId, type FormEvent } from "react";
import { AudioLines, Check, Lock, Mic, MicOff, SendHorizontal, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { LANGS, SPOKEN, TALK, UNSURE, UNSURE_ALT, VOICES, clock, type World } from "./model";

// Voice Input (shadcn/ui): speaking instead of typing. Claude, ChatGPT and Codex keep dictation (speech
// into the message box, to read before sending) apart from voice mode (a conversation that talks back);
// ChatGPT shows the words as you speak; Claude Code's /voice puts them in the input for you to send.
// Here: the mic only fills the box and never sends; the words appear as they're heard, with one Atlas is
// unsure of marked to check; Stop keeps the text and Cancel throws it away; Talk is a separate mode that
// says it speaks back; a blocked microphone gets a plain way out; and in a shared huddle everyone sees
// that Atlas is listening and anyone can stop it. Research and spec on the HAX Components board (8 Dec).

export type Acts = {
  onMic: () => void; onStop: () => void; onCancel: () => void; onText: (t: string) => void; onPick: (p: (typeof UNSURE_ALT)[number]) => void; onSend: () => void;
  onTalk: () => void; onMute: () => void; onEnd: () => void; onRetry: () => void; onType: () => void;
};

/** A small level meter while the mic is on; still when motion is reduced. */
function Level() {
  return (
    <span aria-hidden className="flex h-4 items-end gap-0.5">
      {[0, 1, 2, 3].map((i) => <span key={i} className="w-0.5 animate-pulse rounded-full bg-foreground motion-reduce:animate-none" style={{ height: `${[40, 90, 60, 75][i]}%`, animationDelay: `${i * 150}ms` }} />)}
    </span>
  );
}

/** The box: dictation fills it; Send is the only thing that sends. */
function Composer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const on = w.mode === "dictating";
  const unsure = w.mode === "review" && !w.pick && w.heard > UNSURE;
  return (
    <div className="flex flex-col gap-1.5">
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim() && !on) a.onSend(); }} className="flex flex-col gap-2 rounded-xl border p-2">
        <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
        <Textarea id={`${uid}-c`} data-composer value={w.text} readOnly={on} onChange={(e) => a.onText(e.target.value)} placeholder={on ? "Listening…" : "Message Atlas, or press the mic to speak"} aria-describedby={`${uid}-h`} className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
        {unsure && (
          <div data-unsure role="group" aria-label={`Check a word: did you say ${UNSURE_ALT.join(" or ")}?`} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-2 py-1.5">
            <span className="text-xs leading-4">Not sure I heard <strong className="font-medium">“{SPOKEN[UNSURE]}”</strong> right. Did you say:</span>
            {UNSURE_ALT.map((p) => <Button key={p} type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-pick={p} onClick={() => a.onPick(p)}>{p}</Button>)}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {on ? (
            <span data-listening className="flex items-center gap-2 px-1 text-xs leading-4">
              <Level /><span className="font-medium">Listening</span><span className="tabular-nums text-muted-foreground">{clock(w.heard)} · {w.lang.replace(" (beta)", "")}</span>
            </span>
          ) : (
            <p id={`${uid}-h`} className="px-1 text-xs leading-4 text-muted-foreground">{w.mode === "review" ? "Check the words, then press Send." : "The mic fills the box. Nothing sends until you press Send."}</p>
          )}
          <div className="ml-auto flex shrink-0 gap-1.5">
            {on ? (
              <>
                <Button type="button" size="icon" variant="ghost" aria-label="Cancel dictation and clear what was heard" data-action="cancel" onClick={a.onCancel}><X aria-hidden /></Button>
                <Button type="button" size="icon" aria-label="Stop dictating and keep the words" data-action="stop" onClick={a.onStop}><Check aria-hidden /></Button>
              </>
            ) : (
              <>
                <Button type="button" size="icon" variant="ghost" aria-label="Dictate into the box" data-action="mic" onClick={a.onMic}><Mic aria-hidden /></Button>
                <Button type="button" size="icon" variant="ghost" aria-label="Talk with Atlas (it speaks back)" data-action="talk" onClick={a.onTalk}><AudioLines aria-hidden /></Button>
                <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim()}><SendHorizontal aria-hidden /></Button>
              </>
            )}
          </div>
        </div>
      </form>
      {on && <p id={`${uid}-h`} className="text-xs leading-4 text-muted-foreground">Words appear as Atlas hears them. Stop keeps them in the box; Cancel throws them away.</p>}
    </div>
  );
}

/** The voice conversation: it speaks back, the words are shown as captions, and it ends into the chat. */
function TalkPanel({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const lines = TALK.slice(0, w.talked);
  const speaking = w.talked < TALK.length && TALK[w.talked]?.who === "Atlas";
  return (
    <section data-talk aria-labelledby={`${uid}-h`} className="flex flex-col gap-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={`${uid}-h`} data-talk-h tabIndex={-1} className="flex items-center gap-2 text-sm font-medium leading-5 outline-offset-2"><AudioLines aria-hidden className="size-4" />Talking with Atlas</h4>
        <span className="text-xs leading-4 text-muted-foreground">Atlas speaks back · {w.voice} voice</span>
      </div>
      <ol aria-label="Captions" className="flex max-h-48 flex-col gap-2 overflow-auto">
        {lines.map((l, i) => <li key={i} className="text-sm leading-5"><span className="font-medium">{l.who === "Atlas" ? "Atlas" : "You"}: </span>{l.text}</li>)}
        {lines.length === 0 && <li className="text-sm leading-5 text-muted-foreground">Say what you need. Atlas answers out loud.</li>}
      </ol>
      <p className="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
        {w.muted ? <><MicOff aria-hidden className="size-3.5" />You&apos;re muted. Atlas can&apos;t hear you.</> : speaking ? "Atlas is speaking. Start talking to interrupt." : <><Level />Listening</>}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" aria-pressed={w.muted} data-action="mute" onClick={a.onMute}>{w.muted ? <MicOff aria-hidden /> : <Mic aria-hidden />}{w.muted ? "Unmute" : "Mute"}</Button>
        <Button type="button" size="sm" data-action="end" onClick={a.onEnd}>End voice chat</Button>
      </div>
      <p className="text-xs leading-4 text-muted-foreground">The conversation is kept in this chat as text when you end it.</p>
    </section>
  );
}

/** The microphone is blocked: say why, and how to carry on. */
function Blocked({ a }: { a: Acts }) {
  return (
    <section data-blocked role="alert" className="flex flex-col gap-2 rounded-xl border p-3">
      <p className="flex items-center gap-2 text-sm font-medium leading-5"><MicOff aria-hidden className="size-4" />Atlas can&apos;t hear you</p>
      <p className="text-sm leading-5 text-muted-foreground">Microphone access is off for this site. Turn it on in your browser&apos;s site settings, then try again. Nothing was recorded.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" data-action="retry" onClick={a.onRetry}>Try again</Button>
        <Button type="button" size="sm" variant="ghost" data-action="type" onClick={a.onType}>Type instead</Button>
      </div>
    </section>
  );
}

/** Chat: dictate into the box, check the words, send; or talk it through out loud. */
export function VoiceChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="voice-input" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.transcript && (
        <details data-transcript className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer text-sm leading-5"><AudioLines aria-hidden className="mr-1.5 inline size-4 align-[-3px]" />Voice chat · {TALK.length} lines</summary>
          <ol className="mt-2 flex flex-col gap-1.5">{TALK.map((l, i) => <li key={i} className="text-sm leading-5"><span className="font-medium">{l.who === "Atlas" ? "Atlas" : "You"}: </span>{l.text}</li>)}</ol>
        </details>
      )}
      {w.sent ? (
        <>
          <p data-sent tabIndex={-1} className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.sent}</p>
          <p className="text-sm leading-5 text-muted-foreground">Moving the review to Thursday and adding {w.pick ?? "Dana"} from finance…</p>
        </>
      ) : !w.transcript && w.mode !== "talking" && (
        <p className="text-sm leading-5">Hi Maya. Type, or press the mic and say what you need. You&apos;ll see the words before anything is sent.</p>
      )}
      {w.mode === "talking" ? <TalkPanel w={w} a={a} /> : w.mode === "blocked" ? <><Blocked a={a} /><Composer w={{ ...w, mode: "ready" }} a={a} /></> : <Composer w={w} a={a} />}
    </div>
  );
}

/** Shared UI: in a huddle, everyone sees that Atlas is listening, for whom, and can stop it. */
export function VoiceShared({ w, onStopHuddle, onStartHuddle }: { w: World; onStopHuddle: () => void; onStartHuddle: () => void }) {
  const uid = useId();
  const on = w.huddle === "listening";
  return (
    <Card size="sm" data-pattern="voice-input" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#launch · huddle</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />Maya Chen, Jordan Lee, Priya Shah</p>
      </div>
      <div data-huddle tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-offset-2">
        {on ? (
          <>
            <p className="flex items-center gap-2 text-sm font-medium leading-5"><Level />Atlas is listening and taking notes</p>
            <p className="text-xs leading-4 text-muted-foreground">Started by Maya Chen at 10:32. Everyone in the huddle sees this, and anyone can stop it.</p>
            <ul aria-label="Notes so far" className="flex flex-col gap-1 rounded-lg bg-muted/40 p-2">
              <li className="text-sm leading-5">· EU payments fix is with Priya, due Tuesday.</li>
              <li className="text-sm leading-5">· Pricing copy needs Jordan&apos;s review.</li>
            </ul>
            <Button type="button" size="sm" variant="outline" className="self-start" data-action="stop-huddle" onClick={onStopHuddle}><MicOff aria-hidden />Stop Atlas listening</Button>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 text-sm font-medium leading-5"><MicOff aria-hidden className="size-4" />Atlas stopped listening</p>
            <p className="text-xs leading-4 text-muted-foreground">Stopped by {w.stoppedBy ?? "Maya Chen"} at 10:42. Nothing said after that was heard. The notes so far stay in #launch.</p>
            <Button type="button" size="sm" variant="outline" className="self-start" data-action="start-huddle" onClick={onStartHuddle}><Mic aria-hidden />Ask Atlas to listen again</Button>
          </>
        )}
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Atlas only listens in a huddle when someone turns it on, and it shows that to everyone.</p>
    </Card>
  );
}

/** Settings panel: language, what happens to the audio, the speaking voice, and what the mic never does. */
export function VoiceSettings({ w, onLang, onKeep, onVoice }: { w: World; onLang: (v: World["lang"]) => void; onKeep: (v: boolean) => void; onVoice: (v: World["voice"]) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="voice-input" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Voice</p>
      <div className="flex flex-col gap-1.5">
        <p id={`${uid}-l`} className="text-xs font-medium leading-4">Dictation language</p>
        <ToggleGroup type="single" data-field="lang" value={w.lang} onValueChange={(v) => v && onLang(v as World["lang"])} aria-labelledby={`${uid}-l`} className="h-auto flex-wrap self-start">
          {LANGS.map((l) => <ToggleGroupItem key={l} value={l} className="px-3">{l}</ToggleGroupItem>)}
        </ToggleGroup>
        <p className="text-xs leading-4 text-muted-foreground">Beta languages may get more words wrong. Check them before sending.</p>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-k`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep my recordings to improve dictation</span><span className="text-xs leading-4 text-muted-foreground">{w.keepAudio ? "Recordings are kept and may be reviewed. Turn off to stop." : "Off: the audio is deleted once it's text. The text stays in the chat."}</span></label>
        <Switch id={`${uid}-k`} data-setting="keep" checked={w.keepAudio} onCheckedChange={onKeep} />
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p id={`${uid}-v`} className="text-xs font-medium leading-4">Atlas&apos;s voice when you talk</p>
        <ToggleGroup type="single" data-field="voice" value={w.voice} onValueChange={(v) => v && onVoice(v as World["voice"])} aria-labelledby={`${uid}-v`} className="h-auto flex-wrap self-start">
          {VOICES.map((v) => <ToggleGroupItem key={v} value={v} className="px-3">{v}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">The mic never sends</span><span className="text-xs leading-4 text-muted-foreground">Dictation only fills the box. You press Send.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
