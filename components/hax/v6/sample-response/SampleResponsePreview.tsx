"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { SampleResponseChat, SampleResponseSettings, SampleResponseShared, type Acts } from "./SampleResponse";
import {
  JOBS, SHARED, START, VARIANTS, askedBecause, changes, following, fromMessage, jobOfVariant, sampleOf, startOf, type Adj, type Version, type World,
} from "./model";

// Sample Response's live preview on v6 (shadcn/ui). Chat: Maya asks Atlas for a batch (40 renewal
// emails, or, Codex-style, tests for 12 modules). Atlas does ONE item first, says which and why it
// stands for the rest, and asks "Does this look right before I do the other 39?". She approves, or
// adjusts it by message or the Adjust panel (tone, length, what to include) and gets a new version
// (‹ 2 / 2 ›). Approving runs the rest with a progress bar, following the approved version; Send
// becomes Stop; items that don't fit the sample are skipped or flagged. Shared UI: the team channel
// sees the batch, the approved sample and its progress; only Maya can change or stop it. Settings
// panel: when a sample comes first, what changed between versions, and the finish note. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Sample ready", "Adjusted", "Running", "Stopped", "Done"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.phase === "sample" ? (w.versions.length > 1 ? "Adjusted" : "Sample ready") : w.phase === "running" ? "Running" : w.phase === "stopped" ? "Stopped" : "Done";
const TICK = 420;
const made = (j: (typeof JOBS)[keyof typeof JOBS]) => j.total - Object.values(j.odd).filter((o) => o.kind === "skipped").length;

export function SampleResponsePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));
  const job = JOBS[w.job];
  const rest = job.rest.length;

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

  // the rest of the batch, one item at a time; the end is announced, and focus stays where it is
  useEffect(() => {
    if (w.phase !== "running") return;
    const id = window.setTimeout(() => {
      // if the person is on the progress block or Stop when the batch ends, keep them on the result
      // rather than dropping focus to the page (Stop and the block go away)
      const ae = document.activeElement;
      if (w.done + 1 >= rest && ae && root.current?.contains(ae) && ae.closest("[data-progress], [data-action=stop]")) want.current = "[data-done]";
      setW((x) => {
        if (x.phase !== "running") return x;
        const n = x.done + 1;
        const all = JOBS[x.job].rest.length;
        if (n >= all) {
          setAnnounce(`Done. ${JOBS[x.job].doneText(made(JOBS[x.job]))} ${Object.keys(JOBS[x.job].odd).length} didn't fit the sample.`);
          return { ...x, done: all, phase: "done" };
        }
        return { ...x, done: n };
      });
    }, TICK);
    return () => window.clearTimeout(id);
  }, [w.phase, w.done]);

  // the states as they first appear: the settings and the channel carry over
  const adjusted = (jobId: World["job"]): Version[] => {
    const j = JOBS[jobId];
    return [{ adj: j.base, via: "first" }, { adj: fromMessage(j, j.base, j.suggestion).adj, via: "message", said: j.suggestion }];
  };
  const stateWorld = (s: State, jobId: World["job"] = w.job): World => {
    const base = startOf(jobId, w.settings, { ...w.shared, open: false });
    if (s === "Sample ready") return base;
    const versions = adjusted(jobId);
    if (s === "Adjusted") return { ...base, versions, view: 1 };
    const n = JOBS[jobId].rest.length;
    const phase = s === "Running" ? "running" : s === "Stopped" ? "stopped" : "done";
    const done = s === "Running" ? Math.floor(n * 0.35) : s === "Stopped" ? Math.floor(n * 0.42) : n;
    return { ...base, versions, view: 1, approved: 1, phase, done };
  };

  const newVersion = (v: Version) => {
    const versions = [...w.versions, v];
    want.current = "[data-sample]";
    setW({ ...w, versions, view: versions.length - 1 });
    const diff = changes(job, w.versions[w.versions.length - 1].adj, v.adj);
    setAnnounce(`Sample rewritten as version ${versions.length}${diff.length ? `: ${diff.join(", ")}` : `. Your note is kept for all ${job.total}`}.`);
  };

  const a: Acts = {
    onApprove: () => {
      want.current = "[data-progress]";
      set({ phase: "running", approved: w.view, done: 0 });
      setAnnounce(`Approved${w.versions.length > 1 ? ` version ${w.view + 1}` : ""}. Atlas is doing the other ${rest} ${job.unit[1]} the same way.`);
    },
    onAdjust: (adj: Adj) => newVersion({ adj, via: "menu" }),
    onMessage: (text) => {
      if (!text.trim()) return;
      const { adj, matched } = fromMessage(job, w.versions[w.versions.length - 1].adj, text);
      newVersion({ adj, via: "message", said: text, note: matched ? undefined : text });
    },
    onView: (i) => { set({ view: i }); setAnnounce(`Version ${i + 1} of ${w.versions.length}.`); },
    onStop: () => {
      want.current = "[data-stopped]";
      set({ phase: "stopped" });
      setAnnounce(`Stopped at ${w.done + 1} of ${job.total}. What's done is kept.`);
    },
    onResume: () => { want.current = "[data-progress]"; set({ phase: "running" }); setAnnounce(`Resumed: ${rest - w.done} left.`); },
    onSend: () => setAnnounce("Sent."),
  };

  const ap = w.approved;
  const signal = {
    type: "sample-response",
    state: stateOf(w),
    job: { ask: job.ask, items: job.total, unit: job.unit[0] },
    asked_first_because: askedBecause(job, w.settings.threshold),
    sample: {
      item: job.sampled,
      why_this_one: job.why,
      showing_version: `${w.view + 1} of ${w.versions.length}`,
      shown: sampleOf(job, w.versions[w.view].adj).title,
      versions: w.versions.map((v, i) => ({
        n: i + 1, via: v.via, ...(v.said ? { message: v.said } : {}),
        changes: i ? changes(job, w.versions[i - 1].adj, v.adj) : [], ...(v.note ? { kept_as_instruction: v.note } : {}),
      })),
    },
    approved_version: ap === null ? null : ap + 1,
    batch: w.phase === "sample" ? { status: "waiting for approval", done: 1, of: job.total } : {
      status: w.phase, done: w.phase === "done" ? job.total : w.done + 1, of: job.total,
      follows: following(job, w.versions, ap ?? 0),
      did_not_fit: Object.entries(job.odd).filter(([k]) => w.phase === "done" || job.rest.indexOf(k) < w.done).map(([k, o]) => ({ item: k, [o.kind]: o.why })),
    },
    settings: { sample_first_for: w.settings.threshold === "all" ? "every batch" : `batches of ${w.settings.threshold}+`, say_what_changed: w.settings.showChanges, notify_when_done: w.settings.notify },
    shared: { channel: SHARED[w.job].channel, viewer: "Jordan Lee", can_change_or_stop: false, sees_approved_sample: ap !== null, follow: w.shared.follow },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      variant={{ label: "Batch", options: VARIANTS, value: job.variant, onChange: (v) => { const j = jobOfVariant(v); setW(stateWorld(stateOf(w), j)); setAnnounce(`Showing the ${JOBS[j].unit[0]} batch.`); } }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => setW(stateWorld(s as State)) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <SampleResponseChat key={`${w.job}-${w.phase === "sample" ? "s" : "r"}`} w={w} a={a} />}
        {place === "Shared UI" && (
          <SampleResponseShared w={w}
            onFollow={() => { set({ shared: { ...w.shared, follow: !w.shared.follow } }); setAnnounce(w.shared.follow ? "You won't be told." : "You'll be told when the batch is done."); }}
            onOpen={() => set({ shared: { ...w.shared, open: !w.shared.open } })} />
        )}
        {place === "Settings panel" && (
          <SampleResponseSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.threshold) setAnnounce(p.threshold === "all" ? "A sample comes first for every batch." : `A sample comes first for batches of ${p.threshold} or more.`);
            if (p.showChanges !== undefined) setAnnounce(p.showChanges ? "Revised samples say what changed." : "Revised samples don't say what changed.");
            if (p.notify !== undefined) setAnnounce(p.notify ? "You'll be told when a batch finishes." : "No notification when a batch finishes.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="sample-response" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
