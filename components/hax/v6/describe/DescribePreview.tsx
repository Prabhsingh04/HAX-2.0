"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { DescribeChat, DescribeSettings, DescribeShared, type Acts } from "./Describe";
import {
  ALT, CHART, FILE, FILE_TEXT, FILE_UNCLEAR, IMAGE, TREND_GUESS, UNREADABLE, destLabel, lc, modeLabel, partOf, partsOf, START,
  type Mode, type Subject, type World,
} from "./model";

// Describe's live preview on v6 (shadcn/ui). Chat: Maya attaches a cropped screenshot of the Q4 usage
// chart and asks "What's in this chart?". Describe as, in the prompt box, picks Short (one line of alt
// text), Detailed, For a screen reader (with the values as a table) or Explain the trend (a guess is
// labelled Guess). Every description lists what Atlas couldn't read: the y-axis label is cut off and
// the note under the chart is too small. Maya can click a part of the chart, or pick it from Ask about
// a part, and get an answer about only that part; she can copy the alt text or insert it into the Q4
// deck or her #q4-review post, with Undo. File explained: the CSV behind the chart, column by column,
// saying what the file doesn't (its flag codes have no key). Shared UI: #q4-review, where Priya asks
// Atlas to describe the posted chart for her. Settings panel: the default description, alt text,
// screen-reader data, and the locked rule to name what can't be read. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Attached", "Described", "Alt text", "Part asked", "Alt text inserted", "File explained"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  !w.sent ? "Attached" : w.subject === "file" ? "File explained" : w.inserted ? "Alt text inserted" : w.part ? "Part asked" : w.mode === "short" ? "Alt text" : "Described";

// a typed follow-up that names a part is answered as one
const KEYS: Record<Subject, [RegExp, string][]> = {
  chart: [[/dip|drop|fall|novem/i, "dip"], [/target|dash/i, "target"], [/axis|unit|label/i, "yaxis"], [/note|footnote|small|source/i, "footnote"]],
  file: [[/flag|b2/i, "flag"], [/wau|users|count/i, "wau"], [/region|eu/i, "region"], [/week|date/i, "week"]],
};

export function DescribePreview({ name }: { name: string }) {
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

  // a fresh attachment, described the way Settings says; settings and the shared thread carry over
  const fresh = (subject: Subject): World => ({
    ...START, subject, settings: w.settings, shared: w.shared,
    mode: subject === "file" && w.settings.mode === "reader" ? "detailed" : w.settings.mode,
  });

  const chip = (s: State) => {
    if (s === "Attached") setW(fresh("chart"));
    else if (s === "Described") setW({ ...fresh("chart"), sent: true, mode: w.settings.mode === "short" ? "detailed" : w.settings.mode });
    else if (s === "Alt text") setW({ ...fresh("chart"), sent: true, mode: "short" });
    else if (s === "Part asked") setW({ ...fresh("chart"), sent: true, mode: "detailed", part: "dip" });
    else if (s === "Alt text inserted") setW({ ...fresh("chart"), sent: true, mode: "short", inserted: "deck" });
    else setW({ ...fresh("file"), sent: true, mode: "detailed" });
  };

  const what = w.subject === "chart" ? "chart" : "file";
  const a: Acts = {
    onMode: (m: Mode) => {
      set({ mode: m, data: false });
      setAnnounce(w.sent ? `Atlas described the ${what} again: ${modeLabel(m)}.` : `Describe as: ${modeLabel(m)}.`);
    },
    onSend: () => {
      want.current = "[data-answer]";
      set({ sent: true });
      setAnnounce(w.subject === "chart"
        ? `Atlas described the chart: ${modeLabel(w.mode)}. It couldn't read 2 parts: the y-axis label and the note under the chart.`
        : `Atlas explained ${FILE.name} in plain words. The file has no key for its flag codes.`);
    },
    onPart: (id) => {
      const p = partOf(w.subject, id)!;
      want.current = "[data-part-answer]";
      set({ part: id });
      setAnnounce(`You asked about ${lc(p.label)}. Atlas answered about that part only.`);
    },
    onReply: (text) => {
      const hit = KEYS[w.subject].find(([re]) => re.test(text));
      if (hit) { a.onPart(hit[1]); return; }
      setAnnounce("Sent.");
    },
    onCopy: () => { set({ copied: true }); setAnnounce(w.subject === "chart" ? `Copied the alt text, ${ALT.length} characters.` : "Copied the explanation."); },
    onInsert: (d) => { want.current = "[data-inserted]"; set({ inserted: d }); setAnnounce(`Added as alt text on ${destLabel(d)}.`); },
    onUndoInsert: () => { want.current = "[data-action=insert]"; setAnnounce(`Removed the alt text from ${destLabel(w.inserted!)}.`); set({ inserted: null }); },
    onData: (v) => set({ data: v }),
  };

  const chart = w.subject === "chart";
  const mode: Mode = !chart && w.mode === "reader" ? "detailed" : w.mode;
  const p = partOf(w.subject, w.part);
  const signal = {
    type: "describe",
    state: stateOf(w),
    subject: chart ? { kind: "image", name: IMAGE.name, size: IMAGE.size } : { kind: "file", name: FILE.name, size: FILE.size },
    request: { asked: w.sent, describe_as: modeLabel(mode) },
    description: w.sent ? {
      text: chart ? CHART[mode] : FILE_TEXT[mode as Exclude<Mode, "reader">],
      could_not_read: (chart ? UNREADABLE : FILE_UNCLEAR).map((u) => ({ part: u.part, why: u.text })),
      guesses: chart ? [mode === "trend" ? TREND_GUESS : null, "y-axis ticks read as thousands of users"].filter(Boolean) : [],
      data_table: chart && mode === "reader" && w.settings.readerData ? { open: w.data, rows: 13 } : null,
    } : null,
    pointed_at: p ? { part: p.id, label: p.label, answered_about: "that part only" } : null,
    parts_available: partsOf(w.subject).map((x) => x.id),
    alt_text: chart ? { text: ALT, characters: ALT.length, copied: w.copied, inserted_into: w.inserted ? destLabel(w.inserted) : null } : null,
    settings: { describe_images_as: modeLabel(w.settings.mode), offer_alt_text: w.settings.alt, screen_reader_data: w.settings.readerData, name_what_cannot_be_read: "always" },
    shared: { channel: "#q4-review", viewer: "Priya Shah", post_alt_text: w.inserted === "post" ? ALT : null, described_for_viewer: w.shared.described, visible_to: "the viewer only", asked_for_uncropped: w.shared.asked },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (pl) => setPlace(pl as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <DescribeChat key={w.subject} w={w} a={a} />}
        {place === "Shared UI" && (
          <DescribeShared w={w}
            onDescribe={() => { want.current = "[data-shared-described]"; set({ shared: { ...w.shared, described: true } }); setAnnounce("Atlas described the chart for you only. It couldn't read the y-axis label."); }}
            onAsk={() => { want.current = "[data-shared-asked]"; set({ shared: { ...w.shared, asked: true } }); setAnnounce("Asked Maya for the uncropped chart."); }} />
        )}
        {place === "Settings panel" && (
          <DescribeSettings w={w} onSet={(s) => {
            set({ settings: { ...w.settings, ...s } });
            if (s.mode) setAnnounce(`New images are described as ${modeLabel(s.mode)}.`);
            if (s.alt !== undefined) setAnnounce(s.alt ? "Alt text is offered with every description." : "Alt text is offered only with Short descriptions.");
            if (s.readerData !== undefined) setAnnounce(s.readerData ? "Screen-reader descriptions include the data." : "Screen-reader descriptions leave the data out.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="describe" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
