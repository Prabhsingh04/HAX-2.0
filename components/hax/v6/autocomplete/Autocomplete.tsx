"use client";
import { useId, useState, type KeyboardEvent } from "react";
import { FileText, Lightbulb, Lock, SendHorizontal, Users } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { GHOST, SOURCE, ghostOf, matches, mentionOf, nextWord, type World } from "./model";

// Autocomplete (shadcn/ui): the rest of a sentence, offered as you type. Gmail's Smart Compose and
// GitHub Copilot show grey text after the caret that Tab takes and Esc drops, and Copilot can take a
// word at a time; @ opens a list of people and files. Here: grey text only at the end of what's typed;
// Tab, Ctrl/⌘+→ and Esc, plus buttons for touch; a fact in a completion says where it's from; @ opens a
// list worked with the keys; in shared places only the writer sees suggestions; and suggestions and
// personal sources can be turned off. Research and spec on the HAX Components board (8 Dec).

export type FieldActs = {
  onText: (t: string) => void;
  onAccept: () => void;
  onWord: () => void;
  onDismiss: () => void;
  onPick: (name: string) => void;
  onActive: (i: number) => void;
  onClose: () => void;
  onSend: () => void;
};

/** The writing field: what's typed, with the suggestion drawn in grey after it. */
export function CompleteField({ w, label, a }: { w: World; label: string; a: FieldActs }) {
  const uid = useId();
  const [atEnd, setAtEnd] = useState(true);
  const q = mentionOf(w.text);
  const list = q !== null && !w.closed ? matches(q) : [];
  const open = list.length > 0;
  const ghost = !open && atEnd ? ghostOf(w) : null;
  const fact = ghost && w.personal && GHOST.endsWith(ghost);

  const keys = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (open) {
      if (e.key === "ArrowDown") { e.preventDefault(); a.onActive((w.active + 1) % list.length); }
      else if (e.key === "ArrowUp") { e.preventDefault(); a.onActive((w.active - 1 + list.length) % list.length); }
      else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); a.onPick(list[Math.min(w.active, list.length - 1)].name); }
      else if (e.key === "Escape") { e.preventDefault(); a.onClose(); }
      return;
    }
    if (!ghost) return;
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); a.onAccept(); }
    else if (e.key === "ArrowRight" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); a.onWord(); }
    else if (e.key === "Escape") { e.preventDefault(); a.onDismiss(); }
  };
  const track = (el: HTMLTextAreaElement) => setAtEnd(el.selectionStart === el.value.length && el.selectionEnd === el.value.length);

  return (
    <div className="relative flex flex-col gap-1.5">
      <div className="relative rounded-xl border focus-within:ring-2 focus-within:ring-ring">
        {/* the mirror draws the text and the grey suggestion; the field on top takes the typing */}
        <div aria-hidden className="min-h-20 whitespace-pre-wrap break-words px-3 py-2 text-sm leading-6">
          {w.text}{ghost && <span data-ghost className="text-muted-foreground">{ghost}</span>}{"​"}
        </div>
        <label htmlFor={`${uid}-f`} className="sr-only">{label}</label>
        <textarea
          id={`${uid}-f`}
          data-field
          value={w.text}
          onChange={(e) => { a.onText(e.target.value); track(e.target); }}
          onSelect={(e) => track(e.currentTarget)}
          onKeyDown={keys}
          role="combobox"
          aria-autocomplete="both"
          aria-expanded={open}
          aria-controls={`${uid}-l`}
          aria-activedescendant={open ? `${uid}-o${Math.min(w.active, list.length - 1)}` : undefined}
          aria-describedby={ghost ? `${uid}-g` : undefined}
          spellCheck={false}
          className="absolute inset-0 resize-none overflow-hidden bg-transparent px-3 py-2 font-[inherit] text-sm leading-6 text-transparent caret-foreground outline-none"
        />
      </div>
      {ghost && <span id={`${uid}-g`} className="sr-only">Suggestion: {ghost} Tab to accept, Control or Command plus Right arrow for one word, Escape to dismiss.</span>}
      <ul id={`${uid}-l`} role="listbox" aria-label="People and docs" className={`${open ? "flex" : "hidden"} flex-col rounded-lg border p-1`}>
        {list.map((p, i) => {
          const I = p.note === "Doc" ? FileText : Users;
          return (
            <li key={p.id} id={`${uid}-o${i}`} role="option" aria-selected={i === w.active} data-option={p.id}
              onMouseDown={(e) => e.preventDefault()} onClick={() => a.onPick(p.name)}
              className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm leading-5 ${i === w.active ? "bg-muted" : ""}`}>
              <I aria-hidden className="size-4 text-muted-foreground" />{p.name}<span className="ml-auto text-xs text-muted-foreground">{p.note}</span>
            </li>
          );
        })}
      </ul>
      {ghost && (
        <div data-hint className="flex flex-col gap-1.5">
          {fact && <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Lightbulb aria-hidden className="mt-px size-3.5 shrink-0" />{SOURCE} Check it before you send.</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="hidden flex-wrap items-center gap-1 text-xs leading-4 text-muted-foreground sm:flex"><Kbd>Tab</Kbd> accept · <Kbd>Ctrl/⌘ →</Kbd> one word · <Kbd>Esc</Kbd> dismiss</span>
            <span className="flex gap-1.5 sm:ml-auto">
              <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="accept" onMouseDown={(e) => e.preventDefault()} onClick={a.onAccept}>Accept</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="word" onMouseDown={(e) => e.preventDefault()} onClick={a.onWord}>Next word</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="dismiss" onMouseDown={(e) => e.preventDefault()} onClick={a.onDismiss}>Dismiss</Button>
            </span>
          </div>
        </div>
      )}
      <div className="flex justify-end">
        <Button type="button" size="sm" data-action="send" disabled={!w.text.trim()} onClick={a.onSend}><SendHorizontal aria-hidden />Send</Button>
      </div>
    </div>
  );
}

function Sent({ w }: { w: World }) {
  return w.sent ? <p data-sent tabIndex={-1} className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5 outline-offset-2">{w.sent}</p> : null;
}

/** Chat: Maya's direct messages with Priya, with Atlas completing as she types. */
export function CompleteChat({ w, a }: { w: World; a: FieldActs }) {
  return (
    <div data-pattern="autocomplete" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><span aria-hidden className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">PS</span><span className="text-sm font-medium leading-5">Priya Shah</span></div>
      <p className="max-w-[85%] rounded-2xl border px-4 py-2.5 text-sm leading-5">Sent you the staging logs for the EU payments timeouts. Does the launch date still hold?</p>
      <Sent w={w} />
      <CompleteField w={w} label="Message Priya Shah" a={a} />
    </div>
  );
}

/** Shared UI: in a channel, only the writer sees suggestions; the channel sees what's sent. */
export function CompleteShared({ w, a }: { w: World; a: FieldActs }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="autocomplete" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#payments · thread</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />9 members</p>
      </div>
      <div className="flex flex-col gap-1 border-t pt-3">
        <span className="text-sm font-medium leading-5">Priya Shah</span>
        <p className="text-sm leading-5">Staging logs for the EU timeouts are in the drive. Does the launch date still hold?</p>
      </div>
      <Sent w={w} />
      <p className="flex items-center gap-1 border-t pt-3 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only you see suggestions. The channel sees what you send.</p>
      <CompleteField w={w} label="Reply in thread" a={a} />
    </Card>
  );
}

/** Settings panel: suggestions on or off, and whether they use your own mail and docs. */
export function CompleteSettings({ w, onOn, onPersonal }: { w: World; onOn: (v: boolean) => void; onPersonal: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="autocomplete" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Suggestions as you type</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-o`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Suggest the rest of a sentence</span><span className="text-xs leading-4 text-muted-foreground">Grey text after what you type. Nothing is added until you accept it.</span></label>
        <Switch id={`${uid}-o`} data-setting="on" checked={w.on} onCheckedChange={onOn} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-p`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Use my mail, calendar and docs</span><span className="text-xs leading-4 text-muted-foreground">For names, dates and facts, always with where they&apos;re from. Off: general wording only.</span></label>
        <Switch id={`${uid}-p`} data-setting="personal" checked={w.personal} disabled={!w.on} onCheckedChange={onPersonal} />
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p className="text-xs font-medium leading-4">Keys</p>
        <ul className="flex flex-col gap-1 text-sm leading-5">
          <li className="flex flex-wrap items-center gap-2"><Kbd>Tab</Kbd>Accept the whole suggestion</li>
          <li className="flex flex-wrap items-center gap-2"><Kbd>Ctrl/⌘ →</Kbd>Accept the next word</li>
          <li className="flex flex-wrap items-center gap-2"><Kbd>Esc</Kbd>Dismiss it</li>
          <li className="flex flex-wrap items-center gap-2"><Kbd>@</Kbd>Mention a person or doc</li>
        </ul>
        <p className="text-xs leading-4 text-muted-foreground">On touch screens, Accept, Next word and Dismiss sit under the field.</p>
      </div>
    </Card>
  );
}

