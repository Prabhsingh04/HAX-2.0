"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { VisualChat, VisualSettings, VisualShared, type Acts } from "./VisualInput";
import { AREAS, BIG, READ, SHOT, SPOTTED, START, type World } from "./model";

// Visual Input's live preview on v6 (shadcn/ui). Chat: Maya has a checkout screenshot in the box. Atlas
// spots her email and card digits and offers to blur them; she can mark the part that matters, remove
// it, or capture a window instead. After she sends, Atlas first says what it read and asks if that's
// right, then answers. A video that's too large says why and offers a screenshot instead. Shared UI: the
// image in #support looks the same to everyone, blurred parts included, and Atlas reads it only when
// asked. Settings panel: blur offers, history, window captures and limits. Simulated; nothing uploads.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Attached", "Area marked", "Read back", "Too large"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State => (w.step === "toobig" ? "Too large" : w.step === "sent" ? "Read back" : w.area ? "Area marked" : "Attached");

export function VisualInputPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    (root.current?.querySelector(want.current) as HTMLElement | null)?.focus();
    want.current = null;
  }, [w, place]);

  const keep = () => ({ offerBlur: w.offerBlur, keepImages: w.keepImages });
  const chip = (s: State) => {
    if (s === "Attached") setW({ ...START, ...keep() });
    else if (s === "Area marked") setW({ ...START, ...keep(), area: AREAS[0], blur: "blurred" });
    else if (s === "Read back") setW({ ...START, ...keep(), area: AREAS[0], blur: "blurred", step: "sent" });
    else setW({ ...START, ...keep(), step: "toobig", attached: false });
  };

  const a: Acts = {
    onText: (t) => set({ text: t }),
    onAttach: () => { want.current = "[data-action=mark]"; set({ attached: true, captured: false, blur: "ask", area: null }); setAnnounce(`${SHOT.name} attached.${w.offerBlur ? ` It shows ${SPOTTED.join(" and ")}. Blur them before sending?` : ""}`); },
    onCapture: () => { want.current = "[data-action=mark]"; set({ attached: true, captured: true, blur: "ask", area: null }); setAnnounce("Window captured: Checkout in Safari, the visible part only."); },
    onRemove: () => { want.current = "[data-action=attach]"; set({ attached: false, captured: false, area: null, marking: false, blur: "ask" }); setAnnounce("Image removed."); },
    onBlur: (b) => { want.current = "[data-composer]"; set({ blur: b }); setAnnounce(b === "blurred" ? "2 details blurred. Atlas won't see them." : "Kept as is."); },
    onMarking: () => set({ marking: !w.marking }),
    onArea: (ar) => { want.current = "[data-action=mark]"; set({ area: ar, marking: false }); setAnnounce(`Marked: ${ar.toLowerCase()}.`); },
    onSend: () => { want.current = "[data-read]"; set({ step: "sent", marking: false, readOk: "ask", fix: "" }); setAnnounce(`Sent. Atlas says what it sees: ${READ} Did it read that right?`); },
    onRead: (ok) => { want.current = ok === "yes" ? "[data-answer]" : "[data-fix]"; set({ readOk: ok }); },
    onFix: (t) => set({ fix: t }),
    onSendFix: () => { want.current = "[data-answer]"; set({ readOk: "yes" }); setAnnounce("Corrected. Atlas answers with that in mind."); },
    onStill: () => { want.current = "[data-action=mark]"; set({ step: "attached", attached: true, blur: "ask" }); setAnnounce(`${SHOT.name} attached instead.`); },
  };

  const signal = {
    type: "visual_input",
    state: w.step,
    attachment: w.step === "toobig" ? { name: BIG.name, size: BIG.size, attached: false, reason: `over the ${BIG.limit} limit` } : w.attached ? { kind: w.captured ? "window_capture" : "image", name: w.captured ? "Checkout – Safari (visible part)" : SHOT.name, reads_file_name: false } : null,
    marked_area: w.area,
    personal_details: { spotted: w.offerBlur ? SPOTTED : [], choice: w.blur },
    read_back: w.step === "sent" ? { text: READ, confirmed: w.readOk === "yes", correction: w.fix || null } : null,
    shared: { channel: "#support", same_image_for_everyone: true, reads_only_when_asked: true },
    settings: { offer_blur: w.offerBlur, keep_images: w.keepImages },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <VisualChat w={w} a={a} />}
        {place === "Shared UI" && <VisualShared w={w} onAsk={() => { want.current = "[data-thread]"; set({ asked: true }); setAnnounce("Atlas replied in the thread with what it read."); }} />}
        {place === "Settings panel" && <VisualSettings w={w} onOffer={(v) => set({ offerBlur: v })} onKeep={(v) => set({ keepImages: v })} />}
        {place === "State signal" && (
          <pre data-pattern="visual-input" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
