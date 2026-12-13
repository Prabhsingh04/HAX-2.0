"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { VariationsChat, VariationsSettings, VariationsShared, type Acts } from "./Variations";
import { ASK, ASK_EDITED, IMAGES, RETRIES, SHARED, START, VERSIONS, current, type VersionId, type World } from "./model";

// Variations' live preview on v6 (shadcn/ui). Chat: Atlas drafts the Northwind renewal email; Retry
// opens a menu (try again, more concise, more detailed, Atlas Pro), each try is added under a “‹ 2 / 3 ›”
// pager and says how it was made; Try again may ask “Which response do you prefer?” and keeps both;
// editing the message starts a branch with its own pager; the prompt box sets how many versions the next
// message gets, and banner images come back as that many to pick from. Shared UI: #renewals, where
// teammates say which of two versions they prefer and Maya decides. Settings panel: versions per message,
// the occasional comparison, and keeping every version. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Answered", "Retried", "Comparing", "Preferred", "Branched", "Images to pick", "Image picked"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.imageTurn && w.imageTurn.n > 1 && w.picked !== null ? "Image picked" : w.imageTurn && w.imageTurn.n > 1 ? "Images to pick"
    : w.branches === 2 ? "Branched" : w.comparing ? "Comparing" : w.preferred ? "Preferred" : w.a.length > 1 ? "Retried" : "Answered";

export function VariationsPreview({ name }: { name: string }) {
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

  const chip = (s: State) => {
    const base: World = { ...START, settings: w.settings, count: w.settings.count, shared: w.shared };
    if (s === "Answered") setW(base);
    else if (s === "Retried") setW({ ...base, a: ["a1", "a2"], viewA: 1 });
    else if (s === "Comparing") setW({ ...base, a: ["a1", "a2"], viewA: 1, comparing: true });
    else if (s === "Preferred") setW({ ...base, a: ["a1", "a2", "a5", "a6"], viewA: 3, preferred: "a6" });
    else if (s === "Branched") setW({ ...base, a: ["a1", "a2"], viewA: 1, branches: 2, branch: 1, b: ["b1"] });
    else if (s === "Images to pick") setW({ ...base, a: ["a1", "a2"], viewA: 1, imageTurn: { n: 4, branch: 0 } });
    else setW({ ...base, a: ["a1", "a2"], viewA: 1, imageTurn: { n: 4, branch: 0 }, picked: 1 });
  };

  /** Show a version that's already in the list, or add it and show it. */
  const showOrAdd = (id: VersionId, made: string) => {
    const at = w.a.indexOf(id);
    want.current = "[data-answer]";
    if (at >= 0) { set({ viewA: at, branch: 0 }); setAnnounce(`Showing version ${at + 1} of ${w.a.length}, made earlier. No new answer was made.`); return; }
    const a = [...w.a, id];
    set({ a, viewA: a.length - 1, branch: 0 });
    setAnnounce(`Version ${a.length} of ${a.length}: ${made}. The earlier versions are kept; use the arrows to see them.`);
  };

  const acts: Acts = {
    onRetry: (id) => {
      const r = RETRIES.find((x) => x.id === id)!;
      if (id !== "again") return showOrAdd(r.makes, r.label);
      if (w.a.includes("a6")) return showOrAdd(w.preferred ?? "a6", "Tried again");
      if (w.settings.compare) {
        want.current = "[data-compare]";
        set({ comparing: true });
        setAnnounce("Two new responses side by side. Pick the one you prefer; both are kept.");
        return;
      }
      showOrAdd(w.a.includes("a5") ? "a6" : "a5", "Tried again");
    },
    onView: (dir) => {
      const { list, view } = current(w);
      const v = Math.max(0, Math.min(list.length - 1, view + dir));
      // the arrow you pressed turns off at either end; focus moves to the one still on
      want.current = v === 0 ? "[data-pager=answer] [data-dir=next]" : v === list.length - 1 ? "[data-pager=answer] [data-dir=prev]" : null;
      set(w.branch === 0 ? { viewA: v } : { viewB: v });
      setAnnounce(`Version ${v + 1} of ${list.length}: ${VERSIONS[list[v]].how}.`);
    },
    onPrefer: (id) => {
      const a = [...w.a.filter((x) => x !== "a5" && x !== "a6"), "a5", "a6"] as VersionId[];
      const other = id === "a5" ? "a6" : "a5";
      want.current = "[data-answer]";
      set({ a, viewA: a.indexOf(id), comparing: false, preferred: id });
      setAnnounce(`Kept response ${id === "a5" ? 1 : 2} as version ${a.indexOf(id) + 1}. The other is kept too, as version ${a.indexOf(other) + 1}.`);
    },
    onEdit: (v) => { want.current = v ? "[data-edit-box]" : "[data-action=edit]"; set({ editing: v }); },
    onSendEdit: () => {
      want.current = "[data-answer]";
      set({ editing: false, branches: 2, branch: 1, b: ["b1"], viewB: 0, comparing: false });
      setAnnounce("Sent your edit as a new branch, edit 2 of 2. The first branch and its answers are kept; use the arrows on your message to go back.");
    },
    onBranch: (dir) => {
      const b = (dir < 0 ? 0 : 1) as 0 | 1;
      want.current = b === 0 ? "[data-pager=branch] [data-dir=next]" : "[data-pager=branch] [data-dir=prev]";
      set({ branch: b });
      setAnnounce(`Edit ${b + 1} of 2: “${b === 0 ? ASK : ASK_EDITED}”. ${b === 0 ? `${w.a.length} ${w.a.length === 1 ? "version" : "versions"} of the answer` : "1 answer"} on this branch.`);
    },
    onCount: (n) => { set({ count: n }); setAnnounce(`Your next message gets ${n} ${n === 1 ? "version" : "versions"}.`); },
    onSendImage: () => {
      want.current = "[data-images]";
      set({ imageTurn: { n: w.count, branch: w.branch }, picked: w.count === 1 ? 0 : null, comparing: false, count: w.settings.count });
      setAnnounce(w.count === 1 ? "One banner image, added to the email." : `${w.count} banner images. Pick one for the email; the others stay.`);
    },
    onPick: (i) => {
      set({ picked: i });
      setAnnounce(`Image ${i + 1} is in the email draft. The other ${w.imageTurn!.n - 1} stay in this chat.`);
    },
  };

  const { list, view } = current(w);
  const signal = {
    type: "variations",
    request: w.branch === 0 ? ASK : ASK_EDITED,
    branch: { on_screen: w.branch + 1, of: w.branches, others_kept: w.branches > 1 },
    versions: list.map((id, i) => ({ n: i + 1, made_by: VERSIONS[id].how, subject: VERSIONS[id].subject, on_screen: i === view && !w.comparing, preferred: w.preferred === id })),
    comparison: w.comparing ? { asking: "Which response do you prefer?", responses: 2, both_kept: true } : w.preferred ? { picked: w.preferred === "a5" ? 1 : 2, other_kept: true } : null,
    continues_from: w.comparing ? "waiting for a pick" : `version ${view + 1}`,
    next_message_versions: w.count,
    images: w.imageTurn ? { made: w.imageTurn.n, in_email: w.picked === null ? null : w.picked + 1, kept: w.imageTurn.n, alts: IMAGES.slice(0, w.imageTurn.n).map((x) => x.alt) } : null,
    settings: { versions_per_message: w.settings.count, ask_which_preferred: w.settings.compare, keep_every_version: "always" },
    shared: { channel: SHARED.channel, viewer: SHARED.viewer, decides: SHARED.poster, your_vote: w.shared.vote === null ? null : `version ${w.shared.vote + 1}` },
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
        {place === "Chat" && <VariationsChat w={w} a={acts} />}
        {place === "Shared UI" && (
          <VariationsShared w={w} onVote={(k) => {
            set({ shared: { vote: w.shared.vote === k ? null : k } });
            setAnnounce(w.shared.vote === k ? "Vote removed." : `You prefer version ${k + 1}. Maya decides which one is sent.`);
          }} />
        )}
        {place === "Settings panel" && (
          <VariationsSettings w={w}
            onCount={(n) => { set({ settings: { ...w.settings, count: n }, count: n }); setAnnounce(`Each new message gets ${n} ${n === 1 ? "version" : "versions"}.`); }}
            onCompare={(v) => set({ settings: { ...w.settings, compare: v } })} />
        )}
        {place === "State signal" && (
          <pre data-pattern="variations" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
