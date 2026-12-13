"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { AttachChat, AttachSettings, AttachShared, type Acts } from "./Attachments";
import { FILES, POINTS, START, fileOf, type World } from "./model";

// Attachments' live preview on v6 (shadcn/ui). Chat: Maya attaches two contracts, a spreadsheet and a
// scanned addendum, shown as chips in the box; each shows what was read: all of it, 1 of 3 sheets, or nothing (a scan with no text),
// with a way to read the rest. The answer says which file and page each point came from, and says which
// files weren't read; a removed file isn't used again. Shared UI: posting a file in #vendors says everyone,
// including a guest, can open it. Settings panel: how long files are kept, and scanned pages. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Attached, with gaps", "All read", "Answered with sources", "File removed"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.removed.length ? "File removed" : w.asked ? "Answered with sources" : w.attached.every((x) => w.read[x] === "all") ? "All read" : "Attached, with gaps";
const readNow = (w: World) => w.attached.filter((x) => w.read[x] === "all" || w.read[x] === "part");

export function AttachmentsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const set = (p: Partial<World> | ((x: World) => Partial<World>)) => setW((x) => ({ ...x, ...(typeof p === "function" ? p(x) : p) }));
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  // (a tick later, so a closing flyout has let go of focus first)
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const fresh = (ocr: boolean): World => ({ ...START, keep: w.keep, ocr, shared: w.shared, read: { ...START.read, scan: ocr ? "all" : "none" } });
  const chip = (s: State) => {
    if (timer.current) clearTimeout(timer.current);
    const base = fresh(w.ocr);
    const allRead: World["read"] = { old: "all", new: "all", price: "all", scan: "all" };
    if (s === "Attached, with gaps") setW({ ...base, read: { ...START.read } });
    else if (s === "All read") setW({ ...base, read: allRead });
    else if (s === "Answered with sources") setW({ ...base, asked: true, used: readNow(base) });
    else setW({ ...base, read: allRead, asked: true, used: ["old", "new", "price", "scan"], removed: ["price"] });
  };

  const a: Acts = {
    onFix: (id) => {
      set((x) => ({ read: { ...x.read, [id]: "reading" } }));
      setAnnounce(`Reading the rest of ${fileOf(id).name}…`);
      timer.current = setTimeout(() => { set((x) => ({ read: { ...x.read, [id]: "all" } })); setAnnounce(`${fileOf(id).all}.`); }, 900);
    },
    onRemove: (id) => {
      if (w.asked) { want.current = `[data-removed=${id}]`; set({ removed: [...w.removed, id], files: false }); }
      else { want.current = "[data-composer]"; set({ attached: w.attached.filter((x) => x !== id) }); }
      setAnnounce(w.asked ? `Removed ${fileOf(id).name}. Later answers won't use it.` : `Removed ${fileOf(id).name}.`);
    },
    onFiles: (v) => set({ files: v }),
    onAdd: (id) => {
      want.current = `[data-remove=${id}]`;
      const done: World["read"][typeof id] = id === "scan" ? (w.ocr ? "all" : "none") : START.read[id];
      set((x) => ({ attached: [...x.attached, id], read: { ...x.read, [id]: "reading" } }));
      setAnnounce(`Adding ${fileOf(id).name}. Reading it…`);
      timer.current = setTimeout(() => { set((x) => ({ read: { ...x.read, [id]: done } })); setAnnounce(done === "none" ? `${fileOf(id).name}: ${fileOf(id).none}` : `${fileOf(id).name}: ${done === "all" ? fileOf(id).all : fileOf(id).part}.`); }, 900);
    },
    onAsk: () => { want.current = "[data-answer]"; set({ asked: true, used: readNow(w) }); setAnnounce("Answered. Each point says which file and page it came from."); },
  };

  const signal = {
    type: "attachments",
    files: w.attached.map((x) => ({ name: fileOf(x).name, kind: fileOf(x).kind, size: fileOf(x).size, read: w.read[x], used_in_answer: w.used.includes(x), removed: w.removed.includes(x) })),
    answer: w.asked ? POINTS.filter((p) => p.cites.every((c) => w.used.includes(c.file))).map((p) => ({ point: p.text, sources: p.cites.map((c) => `${fileOf(c.file).name}, ${c.where}`) })) : null,
    not_read: w.asked ? w.attached.filter((x) => !w.used.includes(x)).map((x) => fileOf(x).name) : null,
    removed_files_used_later: false,
    settings: { keep_files: w.keep, read_scans_as_images: w.ocr, show_what_was_read: true },
    shared: { channel: "#vendors", can_open: "6 people and 1 guest from Northwind", warned_before_posting: w.shared !== "draft", posted: w.shared === "posted" ? "with file" : w.shared === "posted-nofile" ? "without file" : null },
    all_files: FILES.length,
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <AttachChat w={w} a={a} />}
        {place === "Shared UI" && (
          <AttachShared
            w={w}
            onWarn={() => { want.current = "[data-warn]"; set({ shared: "warn" }); setAnnounce("Everyone in #vendors can open this file, including the guest from Northwind."); }}
            onPost={() => { want.current = "[data-posted]"; set({ shared: "posted" }); setAnnounce("Posted with the file."); }}
            onDrop={() => { want.current = "[data-posted]"; set({ shared: "posted-nofile" }); setAnnounce("Posted without the file. Atlas read it for you only."); }}
          />
        )}
        {place === "Settings panel" && (
          <AttachSettings
            w={w}
            onKeep={(v) => set({ keep: v })}
            onOcr={(v) => set((x) => ({ ocr: v, ...(v && !x.asked && x.read.scan === "none" ? { read: { ...x.read, scan: "all" } } : {}) }))}
          />
        )}
        {place === "State signal" && (
          <pre data-pattern="attachments" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}

