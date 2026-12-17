"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { WatermarkChat, WatermarkSettings, WatermarkShared, type Acts } from "./Watermark";
import { CREDENTIALS, EMAIL, FILE, LABEL_TEXT, RESULT, SAMPLES, START, TRAILER, foundFor, type Found, type Scene, type World } from "./model";

// Watermark's live preview on v6 (shadcn/ui). Chat: Atlas made the Northwind cover, and Maya recoloured
// its sky. A CR pin on the image opens its Content Credentials (made with Atlas on 16 Dec, edited by
// Maya on 17 Dec, the invisible watermark), as C2PA viewers show ChatGPT's images. Download keeps the
// credentials by default, can add a visible "Made with AI" label, and says plainly that removing the
// metadata doesn't remove the watermark. Check an image (in the + menu) reads a dropped file and says
// what it found: credentials, only the watermark (a screenshot), or nothing, which it never takes as
// proof a person made it. Draft an email shows the text case: an optional "Drafted with Atlas" line.
// Shared UI: #brand reads the file and labels the post "AI info". Settings panel: what Atlas's work
// carries by default, with the watermark always on and a commit co-author line. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Image made", "Credentials open", "Download menu", "Check an image", "Credentials found", "Watermark only", "None found", "Email draft"];
const FOUND_CHIP: Record<Found, string> = { found: "Credentials found", watermark: "Watermark only", none: "None found" };

function stateOf(w: World): string {
  if (w.scene === "email") return "Email draft";
  if (w.scene === "check") return w.check && !w.check.reading ? FOUND_CHIP[w.check.found] : "Check an image";
  return w.open === "credentials" ? "Credentials open" : w.open === "download" ? "Download menu" : "Image made";
}

export function WatermarkPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // checking a file takes a moment; then the result shows (focused, since the person picked the file)
  const reading = w.check?.reading ? w.check.found : null;
  useEffect(() => {
    if (!reading) return;
    const id = window.setTimeout(() => {
      want.current = "[data-answer]";
      setW((x) => (x.check ? { ...x, check: { ...x.check, reading: false } } : x));
      setAnnounce(`${RESULT[reading].title}. ${RESULT[reading].note}`);
    }, 1100);
    return () => window.clearTimeout(id);
  }, [reading]);

  // a scene as it first appears: the settings carry over, and the download menu starts from them
  const sceneWorld = (scene: Scene): World => ({
    ...START, scene, settings: w.settings, downloaded: w.downloaded,
    download: { keep: w.settings.keep, label: w.settings.label }, footer: w.settings.footer,
  });

  const chip = (s: string) => {
    if (s === "Credentials open") { setW({ ...sceneWorld("image"), open: "credentials" }); return; }
    if (s === "Download menu") { setW({ ...sceneWorld("image"), open: "download" }); return; }
    if (s === "Email draft") { setW(sceneWorld("email")); return; }
    if (s === "Check an image") { setW(sceneWorld("check")); return; }
    const found = (Object.keys(FOUND_CHIP) as Found[]).find((k) => FOUND_CHIP[k] === s);
    if (found) { setW({ ...sceneWorld("check"), check: { file: SAMPLES.find((x) => x.found === found)!.file, reading: false, found } }); return; }
    setW(sceneWorld("image"));
  };

  const toScene = (s: Scene) => {
    want.current = s === "check" ? "[data-dropzone]" : "[data-answer]";
    setW(sceneWorld(s));
    setAnnounce(s === "check" ? "Check an image: drop one, choose a file, or try a sample." : s === "email" ? "Atlas drafted the email to Dana." : "Atlas made the cover.");
  };

  const a: Acts = {
    onOpen: (o) => set({ open: o }),
    onKeep: (v) => { set({ download: { ...w.download, keep: v } }); setAnnounce(v ? "Content Credentials kept." : "Content Credentials will be removed from this copy. The invisible watermark stays."); },
    onLabel: (v) => { set({ download: { ...w.download, label: v } }); setAnnounce(v ? `A visible "${LABEL_TEXT}" label will be added.` : "No visible label."); },
    onDownload: () => {
      want.current = "[data-downloaded]";
      set({ open: null, downloaded: { ...w.download } });
      setAnnounce(`Downloaded ${FILE} ${w.download.keep ? "with its Content Credentials" : "without its Content Credentials; the invisible watermark is still in it"}${w.download.label ? `, with a "${LABEL_TEXT}" label` : ""}.`);
    },
    onScene: toScene,
    onPick: (file) => { set({ check: { file, reading: true, found: foundFor(file) } }); setAnnounce(`Checking ${file}.`); },
    onAgain: () => { want.current = "[data-dropzone]"; set({ check: null }); setAnnounce("Check another image."); },
    onFooter: () => { set({ footer: !w.footer }); setAnnounce(w.footer ? `"${EMAIL.footer}" removed from this draft.` : `"${EMAIL.footer}" added to this draft.`); },
    onCopy: () => setAnnounce(`Email copied${w.footer ? `, with "${EMAIL.footer}"` : ""}.`),
    onSend: (text) => {
      const t = text.toLowerCase();
      if (/check|who made|where.*from|credential/.test(t)) { toScene("check"); return; }
      if (/email|dana|note/.test(t)) { toScene("email"); return; }
      if (/image|cover|picture/.test(t)) { toScene("image"); return; }
      setAnnounce("Sent.");
    },
  };

  const copy = w.downloaded ?? { keep: w.settings.keep, label: w.settings.label };
  const signal = {
    type: "watermark",
    state: stateOf(w),
    image: {
      file: FILE,
      content_credentials: { made_with: "Atlas", made: "16 Dec", edits: CREDENTIALS.edits.map((e) => `${e.label}: ${e.detail}`), signed: true },
      invisible_watermark: "always",
      open: w.open,
    },
    download: w.scene === "image" ? { keep_credentials: w.download.keep, visible_label: w.download.label ? LABEL_TEXT : null, watermark_stays: true, last_download: w.downloaded } : undefined,
    check: w.scene === "check" ? (w.check ? { file: w.check.file, reading: w.check.reading, found: w.check.reading ? null : w.check.found, proves_human_made: false } : { waiting_for: "an image" }) : undefined,
    email: w.scene === "email" ? { subject: EMAIL.subject, footer: w.footer ? EMAIL.footer : null, attachment: { file: FILE, content_credentials: true } } : undefined,
    settings: { keep_credentials: w.settings.keep, visible_label: w.settings.label, email_footer: w.settings.footer, commit_trailer: w.settings.trailer ? TRAILER : null },
    shared: { channel: "#brand", posted_by: "Maya Chen", viewer: "Jordan Lee", label: "AI info", read_from: copy.keep ? "content_credentials" : "invisible_watermark", visible_label: copy.label },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <WatermarkChat key={w.scene} w={w} a={a} />}
        {place === "Shared UI" && <WatermarkShared w={w} />}
        {place === "Settings panel" && (
          <WatermarkSettings w={w} onSet={(p) => {
            setW((x) => {
              const settings = { ...x.settings, ...p };
              return { ...x, settings, download: { keep: settings.keep, label: settings.label }, footer: p.footer ?? x.footer };
            });
            if (p.keep !== undefined) setAnnounce(p.keep ? "Downloads keep their Content Credentials." : "Downloads drop their Content Credentials. The watermark stays.");
            if (p.label !== undefined) setAnnounce(p.label ? `Downloads get a visible "${LABEL_TEXT}" label.` : "No visible label on downloads.");
            if (p.footer !== undefined) setAnnounce(p.footer ? `Emails end with "${EMAIL.footer}".` : `Emails don't add "${EMAIL.footer}".`);
            if (p.trailer !== undefined) setAnnounce(p.trailer ? "Commits get a co-author line for Atlas." : "No co-author line on commits.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="watermark" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
