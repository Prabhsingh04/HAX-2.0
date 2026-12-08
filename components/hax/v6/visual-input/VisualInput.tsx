"use client";
import { useId, type FormEvent } from "react";
import { AppWindow, CircleAlert, Eye, EyeOff, ImageIcon, Lock, Paperclip, Scan, SendHorizontal, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ANSWER, AREAS, BIG, READ, SHOT, SPOTTED, type Area, type World } from "./model";

// Visual Input (shadcn/ui): adding images to a request. ChatGPT takes images from +, a drag or a paste,
// doesn't read file names or metadata, and suggests marking the part that matters; Claude takes up to
// 20 files in a chat; Codex attaches screenshots with -i or a paste, and its Appshots attach a whole
// window, maybe only the visible part. Here: attach, paste, drop or capture a window, said plainly; mark
// the part that matters; personal details Atlas spots are offered for blurring before sending; Atlas
// says what it read so a misreading is caught; and a file it can't take says why and what to do.
// Research and spec on the HAX Components board (8 Dec).

export type Acts = {
  onText: (t: string) => void; onAttach: () => void; onCapture: () => void; onRemove: () => void; onBlur: (b: "blurred" | "kept") => void;
  onMarking: () => void; onArea: (a: Area) => void; onSend: () => void; onRead: (ok: "yes" | "fix") => void; onFix: (t: string) => void; onSendFix: () => void; onStill: () => void;
};

/** The simulated screenshot: a checkout page; the marked area outlined; blurred details hidden. */
export function Shot({ w, small }: { w: Pick<World, "area" | "blur">; small?: boolean }) {
  const ring = (a: Area) => (w.area === a ? "outline outline-2 outline-offset-2 outline-foreground" : "");
  const hide = w.blur === "blurred" ? "blur-[3px] select-none" : "";
  return (
    <div role="img" aria-label={`${SHOT.alt}${w.area ? ` Marked: ${w.area.toLowerCase()}.` : ""}${w.blur === "blurred" ? " The email address and card digits are blurred." : ""}`} className={`flex shrink-0 flex-col gap-1.5 overflow-hidden rounded-md border bg-muted/30 p-2 ${small ? "w-40" : "w-full max-w-[260px]"}`}>
      <div aria-hidden className="flex min-w-0 items-center justify-between gap-2 text-[10px] leading-3 text-muted-foreground"><span className="shrink-0">Checkout</span><span className={`min-w-0 truncate ${hide}`}>maya.chen@northwind.co</span></div>
      <div aria-hidden className={`flex flex-col gap-1 rounded-sm border bg-background p-1.5 ${ring("The card form")}`}>
        <span className="h-2 rounded-sm bg-muted" />
        <span className="flex gap-1"><span className="h-2 flex-1 rounded-sm bg-muted" /><span className={`text-[9px] leading-3 ${hide}`}>•••• 4242</span></span>
      </div>
      <p aria-hidden className={`rounded-sm px-1 text-[10px] leading-3 text-destructive ${ring("The error message")}`}>Payment failed: 3-D Secure check timed out.</p>
      <div aria-hidden className={`flex justify-between rounded-sm px-1 text-[10px] leading-3 ${ring("The order summary")}`}><span>Starter plan</span><span>€49</span></div>
    </div>
  );
}

/** What's attached, before sending: the image, a blur offer, and the part that matters. */
function Attachment({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <div data-attachment className="flex flex-col gap-2 rounded-lg border p-2">
      <div className="flex flex-wrap items-start gap-3">
        <Shot w={w} small />
        <div className="flex min-w-[10rem] flex-1 flex-col gap-1">
          <span className="break-words text-sm leading-5">{w.captured ? "Window capture · Checkout – Safari" : SHOT.name}</span>
          <span className="text-xs leading-4 text-muted-foreground">{w.captured ? "Only the visible part of the window was taken." : `${SHOT.size} · Atlas sees the picture, not the file name.`}</span>
          <span className="mt-1 flex flex-wrap gap-1">
            <Button type="button" size="sm" variant={w.marking ? "secondary" : "ghost"} className="h-7 px-2 text-xs" aria-expanded={w.marking} aria-controls={`${uid}-areas`} data-action="mark" onClick={a.onMarking}><Scan aria-hidden />{w.area ? "Change marked part" : "Mark what matters"}</Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" aria-label={`Remove ${w.captured ? "window capture" : SHOT.name}`} data-action="remove" onClick={a.onRemove}><X aria-hidden />Remove</Button>
          </span>
        </div>
      </div>
      {w.marking && (
        <div id={`${uid}-areas`} role="group" aria-label="Mark the part that matters" className="flex flex-wrap gap-1.5 border-t pt-2">
          {AREAS.map((ar) => <Button key={ar} type="button" size="sm" variant={w.area === ar ? "secondary" : "outline"} className="h-7 px-2 text-xs" aria-pressed={w.area === ar} data-area={ar} onClick={() => a.onArea(ar)}>{ar}</Button>)}
        </div>
      )}
      {w.area && !w.marking && <p className="text-xs leading-4 text-muted-foreground">Marked: {w.area.toLowerCase()}. Atlas looks there first.</p>}
      {w.offerBlur && w.blur === "ask" && (
        <div data-blur-offer role="group" aria-label="Personal details in this image" className="flex flex-col gap-1.5 rounded-md bg-muted/50 p-2">
          <p className="flex items-start gap-1.5 text-xs leading-4"><Eye aria-hidden className="mt-px size-3.5 shrink-0" />This image shows {SPOTTED.join(" and ")}. Blur them before sending?</p>
          <span className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="blur" onClick={() => a.onBlur("blurred")}><EyeOff aria-hidden />Blur them</Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="keep" onClick={() => a.onBlur("kept")}>Send as is</Button>
          </span>
        </div>
      )}
      {w.blur === "blurred" && <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />2 details blurred. Atlas never sees them.</p>}
    </div>
  );
}

/** A file Atlas can't take: say why, and what to do instead. */
function TooBig({ a }: { a: Acts }) {
  return (
    <div data-toobig role="alert" className="flex flex-col gap-2 rounded-lg border p-2">
      <p className="flex items-start gap-1.5 text-sm leading-5"><CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">{BIG.name} wasn&apos;t attached.</span> It&apos;s {BIG.size}, and the limit is {BIG.limit}. Nothing was uploaded.</span></p>
      <span className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" variant="outline" data-action="still" onClick={a.onStill}><ImageIcon aria-hidden />Attach a screenshot instead</Button>
      </span>
    </div>
  );
}

function Composer({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (w.text.trim() || w.attached) a.onSend(); }} className="flex flex-col gap-2 rounded-xl border p-2">
      {w.step === "toobig" ? <TooBig a={a} /> : w.attached && <Attachment w={w} a={a} />}
      <label htmlFor={`${uid}-c`} className="sr-only">Message Atlas</label>
      <Textarea id={`${uid}-c`} data-composer value={w.text} onChange={(e) => a.onText(e.target.value)} placeholder="Message Atlas, or paste or drop an image" aria-describedby={`${uid}-h`} className="max-h-40 min-h-10 resize-none border-0 px-1 py-1 shadow-none focus-visible:ring-0" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="px-1 text-xs leading-4 text-muted-foreground">PNG, JPEG or GIF, up to 20 MB. Paste or drop works too.</p>
        <div className="ml-auto flex shrink-0 gap-1.5">
          <Button type="button" size="icon" variant="ghost" aria-label="Attach an image" data-action="attach" disabled={w.attached} onClick={a.onAttach}><Paperclip aria-hidden /></Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Capture a window" data-action="capture" disabled={w.attached} onClick={a.onCapture}><AppWindow aria-hidden /></Button>
          <Button type="submit" size="icon" aria-label="Send" data-action="send" disabled={!w.text.trim() && !w.attached}><SendHorizontal aria-hidden /></Button>
        </div>
      </div>
    </form>
  );
}

/** Atlas's reply: what it read first, to confirm, then the answer. */
function Reply({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  return (
    <div className="flex flex-col gap-3">
      <section data-read tabIndex={-1} aria-labelledby={`${uid}-r`} className="flex flex-col gap-2 rounded-lg border p-3 outline-offset-2">
        <p id={`${uid}-r`} className="text-xs font-medium leading-4 text-muted-foreground">What I see{w.area ? `, starting with ${w.area.toLowerCase()}` : ""}</p>
        <p className="text-sm leading-5">{READ}</p>
        {w.blur === "blurred" && <p className="text-xs leading-4 text-muted-foreground">2 details were blurred before I saw the image.</p>}
        {w.readOk === "ask" && (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs leading-4">Did I read that right?</span>
            <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" data-action="read-yes" onClick={() => a.onRead("yes")}>Yes</Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" data-action="read-fix" onClick={() => a.onRead("fix")}>Not quite</Button>
          </span>
        )}
        {w.readOk === "fix" && (
          <form onSubmit={(e) => { e.preventDefault(); if (w.fix.trim()) a.onSendFix(); }} className="flex flex-wrap items-center gap-1.5">
            <label htmlFor={`${uid}-f`} className="sr-only">What did Atlas get wrong?</label>
            <Input id={`${uid}-f`} data-fix value={w.fix} onChange={(e) => a.onFix(e.target.value)} placeholder="What did I get wrong?" className="h-8 min-w-0 flex-1" />
            <Button type="submit" size="sm" data-action="send-fix" disabled={!w.fix.trim()}>Correct it</Button>
          </form>
        )}
      </section>
      {w.readOk === "yes" && <p data-answer tabIndex={-1} className="text-sm leading-5 outline-offset-2">{w.fix ? <span className="text-muted-foreground">Got it: {w.fix.trim()}{/[.!?]$/.test(w.fix.trim()) ? "" : "."} </span> : null}{ANSWER}</p>}
    </div>
  );
}

/** Chat: attach, mark, blur, send, and confirm what Atlas read. */
export function VisualChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="visual-input" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.step === "sent" ? (
        <>
          <div data-sent className="flex max-w-[85%] flex-col items-end gap-2 self-end">
            {w.attached && <Shot w={w} small />}
            {w.text.trim() && <p className="rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.text}</p>}
          </div>
          <Reply w={w} a={a} />
        </>
      ) : (
        <>
          <p className="text-sm leading-5">Hi Maya. Add a screenshot or a window and ask about it. I&apos;ll say what I see before I answer.</p>
          <Composer w={w} a={a} />
        </>
      )}
    </div>
  );
}

/** Shared UI: the image as posted, the same for everyone, and Atlas's reading in the thread. */
export function VisualShared({ w, onAsk }: { w: World; onAsk: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="visual-input" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#support</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />12 members</p>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p className="text-sm leading-5"><span className="font-medium">Maya Chen</span> · Checkout is failing for EU customers again.</p>
        <Shot w={{ area: "The error message", blur: "blurred" }} />
        <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />2 details blurred by Maya before posting. They stay blurred for everyone, Atlas included.</p>
      </div>
      <div data-thread tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-offset-2">
        {w.asked ? (
          <>
            <p className="text-sm leading-5"><span className="font-medium">Jordan Lee</span> · @Atlas what&apos;s going on here?</p>
            <div className="flex flex-col gap-1 rounded-lg bg-muted/40 p-2">
              <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><AgentMark agent={AGENTS.atlas} />Atlas<Badge variant="secondary">AI</Badge></p>
              <p className="text-xs leading-4 text-muted-foreground">Read from Maya&apos;s screenshot, starting with the marked error:</p>
              <p className="text-sm leading-5">{READ}</p>
              <p className="text-sm leading-5">{ANSWER}</p>
            </div>
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="ask" onClick={onAsk}>Ask Atlas about this image</Button>
        )}
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Atlas reads an image in a channel only when someone asks, and says whose image it read.</p>
    </Card>
  );
}

/** Settings panel: blurring, window captures, history and what Atlas can take. */
export function VisualSettings({ w, onOffer, onKeep }: { w: World; onOffer: (v: boolean) => void; onKeep: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="visual-input" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Images</p>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={`${uid}-o`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Offer to blur personal details</span><span className="text-xs leading-4 text-muted-foreground">Before sending, Atlas points out emails, card numbers and faces it spots, and offers to blur them.</span></label>
        <Switch id={`${uid}-o`} data-setting="offer" checked={w.offerBlur} onCheckedChange={onOffer} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-k`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Keep images in chat history</span><span className="text-xs leading-4 text-muted-foreground">{w.keepImages ? "Images stay with the chat until you delete it." : "Images are removed when you close the chat. The text stays."}</span></label>
        <Switch id={`${uid}-k`} data-setting="keep" checked={w.keepImages} onCheckedChange={onKeep} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Window captures</span><span className="text-xs leading-4 text-muted-foreground">Only the visible part of the window you pick, shown to you before sending.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Atlas takes PNG, JPEG and still GIF images up to 20 MB, up to 20 in a chat. It reads the picture, not the file name.</p>
    </Card>
  );
}
