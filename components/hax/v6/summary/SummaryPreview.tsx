"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SummaryChat, SummarySettings, SummaryShared, type Acts } from "./Summary";
import { DOC, LEFT_OUT, LENGTH_LABEL, LEAD, PAGES_PER_TICK, POINTS, START, adjust, followOf, pointsOf, versionLabel, wordsOf, type Version, type World } from "./model";

// Summary's live preview on v6 (shadcn/ui). Chat: Maya drops the 42-page Q4 Customer Health Report in
// the prompt box and asks for a summary for Thursday's review; one live line counts the pages while
// Send is Stop; the summary leads with the main point, then the key points, each with its page, which
// opens the passage; a note says pages 31–34 couldn't be read and the appendix was left out; Adjust
// writes a shorter, longer or prose version and keeps the first (1 / 2); follow-up chips dig into a
// section. Shared UI: the summary posted in #cs-leads, where Jordan asks in the thread. Settings panel:
// what new summaries start as. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["File attached", "Reading", "Summary", "Page open", "Made shorter", "Followed up"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.phase === "attached" || w.phase === "stopped" ? "File attached" : w.phase === "reading" ? "Reading"
  : w.asked.length ? "Followed up" : w.source !== null ? "Page open" : w.versions.length > 1 ? "Made shorter" : "Summary";

const first = (x: World): Version => ({ length: x.length, format: x.format });

export function SummaryPreview({ name }: { name: string }) {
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

  // reading: a few pages a tick, then the summary (the Reading chip starts part-way and carries on)
  const reading = w.phase === "reading";
  useEffect(() => {
    if (!reading) return;
    const id = window.setInterval(() => {
      setW((x) => {
        if (x.phase !== "reading") return x;
        const read = x.read + PAGES_PER_TICK;
        if (read < DOC.pages) return { ...x, read };
        return { ...x, read: DOC.pages, phase: "done", versions: [first(x)], shown: 0 };
      });
    }, 380);
    return () => window.clearInterval(id);
  }, [reading]);

  // when the summary lands, say so once; if focus was lost (Stop is gone), put it on the summary
  const prev = useRef(w.phase);
  useEffect(() => {
    if (prev.current === "reading" && w.phase === "done") {
      setAnnounce(`Atlas read all ${DOC.pages} pages. ${LEAD}`);
      const id = window.setTimeout(() => {
        const a = document.activeElement;
        if (!a || a === document.body) (root.current?.querySelector("[data-answer]") as HTMLElement | null)?.focus();
      }, 0);
      prev.current = w.phase;
      return () => window.clearTimeout(id);
    }
    prev.current = w.phase;
  }, [w.phase]);

  const chip = (s: State) => {
    const base: World = { ...START, length: w.length, format: w.format, pages: w.pages, thread: w.thread };
    const v = first(base);
    const done: World = { ...base, phase: "done", read: DOC.pages, versions: [v] };
    if (s === "File attached") setW(base);
    else if (s === "Reading") setW({ ...base, phase: "reading", read: 18 });
    else if (s === "Summary") setW(done);
    else if (s === "Page open") setW({ ...done, pages: true, source: 0 }); // a page can only open when pages show
    else if (s === "Made shorter") setW({ ...done, versions: [v, v.length === "short" ? { ...v, format: v.format === "prose" ? "bullets" : "prose" } : adjust(v, "shorter")], shown: 1 });
    else setW({ ...done, asked: ["northwind"] });
  };

  const a: Acts = {
    onSend: () => { want.current = "[data-composer]"; set({ phase: "reading", read: 0, versions: [], shown: 0, source: null, asked: [] }); setAnnounce(`Reading ${DOC.name}, ${DOC.pages} pages.`); },
    onStop: () => { want.current = "[data-stopped]"; set({ phase: "stopped" }); setAnnounce(`Stopped at page ${w.read}. Nothing was summarized.`); },
    onAgain: () => { want.current = "[data-composer]"; set({ phase: "reading", read: 0 }); setAnnounce(`Reading ${DOC.name} again.`); },
    onSource: (i) => set({ source: i }),
    onOpenPage: (page) => setAnnounce(`Opened ${DOC.name} at page ${page}.`),
    onAdjust: (how) => {
      const cur = w.versions[w.shown];
      if (!cur) return;
      const n = adjust(cur, how);
      want.current = "[data-answer]";
      set({ versions: [...w.versions, n], shown: w.versions.length, source: null });
      setAnnounce(`Version ${w.versions.length + 1}: ${versionLabel(n)}, ${wordsOf(n)} words. Version ${w.shown + 1} is kept.`);
    },
    onShow: (i) => {
      // the pager's button stays put unless it is now disabled: then focus the other one
      want.current = i === 0 ? "[data-pager=next]" : i === w.versions.length - 1 ? "[data-pager=prev]" : null;
      set({ shown: i, source: null });
      setAnnounce(`Version ${i + 1} of ${w.versions.length}: ${versionLabel(w.versions[i])}.`);
    },
    onFollow: (id) => { want.current = `[data-follow=${id}]`; set({ asked: [...w.asked, id], source: null }); setAnnounce(followOf(id).answer); },
    onCopy: () => setAnnounce("Copied the summary, with its pages."),
  };

  const v = w.versions[w.shown];
  const signal = {
    type: "summary",
    source: { name: DOC.name, pages: DOC.pages, read: Math.min(w.read, DOC.pages), unreadable: `pp. ${LEFT_OUT.scanned} (scanned images, no text)`, left_out: `pp. ${LEFT_OUT.appendix} (appendix usage tables)` },
    phase: w.phase,
    summary: v ? {
      version: `${w.shown + 1} of ${w.versions.length}`, kept: w.versions.map(versionLabel), length: v.length, format: v.format, words: wordsOf(v),
      main_point: LEAD,
      key_points: pointsOf(v).map((p) => ({ text: p.text, page: w.pages ? p.page : "hidden" })),
      page_open: w.source !== null ? POINTS[w.source].page : null,
    } : null,
    follow_ups: w.asked.map((id) => ({ asked: followOf(id).label, from_pages: followOf(id).pages })),
    settings: { new_summaries: LENGTH_LABEL[w.length], format: w.format, show_pages: w.pages, lead_with_main_point: "always", say_what_was_left_out: "always" },
    shared: { channel: "#cs-leads", posted: "Short · 3 points", viewer: "Jordan Lee", asked_in_thread: w.thread },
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
        {place === "Chat" && <SummaryChat w={w} a={a} />}
        {place === "Shared UI" && (
          <SummaryShared w={w}
            onAsk={() => { want.current = "[data-thread]"; set({ thread: true }); setAnnounce("Atlas answered in the thread: Northwind renews first, on 14 Feb."); }}
            onOpen={() => setAnnounce(`Opened ${DOC.name}.`)} />
        )}
        {place === "Settings panel" && (
          <SummarySettings w={w}
            onLength={(l) => { set({ length: l }); setAnnounce(`New summaries start ${LENGTH_LABEL[l].toLowerCase()}.`); }}
            onFormat={(f) => set({ format: f })}
            onPages={(p) => set({ pages: p })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="summary" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
