// Activity Record's state: one record of incident INC-2231 that every mode (Live progress,
// Event timeline, Return digest) and every surface (Chat, Shared UI) reads, so they always
// agree on history and on what is still open. Pure and React-free.
//   - events only ever get appended; a correction is a new, linked event and the original
//     assumption stays as it was recorded
//   - naming the sign-off owner is recorded as an answer; the owner's sign-off stays open
//   - the live summary only states an outcome once the result event is in the record
//   - three statuses stay separate: service health, agent execution, review
// All events and evidence are simulated, deterministic demo data. Nothing here is a production
// record and nothing connects to real infrastructure.

export type Kind = "signal" | "assumption" | "action" | "result" | "question" | "answer" | "correction";
export type ActorId = "monitor" | "agent" | "you";
export type Actor = { id: ActorId; name: string; role: string };
export const ACTORS: { [k in ActorId]: Actor } = {
  monitor: { id: "monitor", name: "Telemetry monitor", role: "System" },
  agent: { id: "agent", name: "Rollback agent", role: "Agent" },
  you: { id: "you", name: "You", role: "Reviewer" },
};

export type Evidence = {
  id: string;
  title: string;
  source: string;
  capturedAt?: number;
  rows?: [string, string][];
  unavailable?: string; // why it isn't available; nothing is shown as evidence in its place
};

export type Link = { rel: "based on" | "result of" | "corrects" | "answers" | "follows up"; to: number };
export type Status = "running" | "completed" | "failed" | "open" | "answered" | "planned";

export type Event = {
  id: number;
  t: number; // minutes since 00:00 UTC, 27 Nov 2026
  kind: Kind;
  actor: ActorId;
  title: string;
  detail: string;
  resource: string;
  status?: Status;
  evidence?: string[];
  links?: Link[];
  auth?: string;
  impact?: string; // for corrections: what it changes
  needsReview?: string; // set on an action when an assumption it relied on was corrected
};

export type Submit = { state: "idle" | "submitting" | "failed"; value?: string; error?: string };

export type Run = {
  incident: string;
  run: string;
  resource: string;
  now: number;
  beat: number; // how far the scripted run has got
  events: Event[];
  evidence: { [id: string]: Evidence };
  feed: "live" | "disconnected";
  lastSeenEvent: number; // the person's last visit: events after this one are new to them
  lastVisit: number;
  owner: string | null; // named postmortem owner (not the same as their sign-off)
  submit: Submit;
  failNextSubmit: boolean;
  failAction: boolean;
  autoplay: boolean;
};

export type Action =
  | { type: "tick" }
  | { type: "reset" }
  | { type: "replay" }
  | { type: "disconnect" }
  | { type: "reconnect" }
  | { type: "setFailAction"; on: boolean }
  | { type: "setFailNextSubmit"; on: boolean }
  | { type: "setAutoplay"; on: boolean }
  | { type: "submitAnswer"; value: string }
  | { type: "submitResult" }
  | { type: "correct"; event: number; text: string; effect: "changes-work" | "review-only" };

export const RESOURCE = "edge-router-7";
export const DATE = "27 Nov 2026";
export const hhmm = (t: number) => `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
export const stamp = (t: number) => `${hhmm(t)} UTC · ${DATE}`;
export const span = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`);

const EVIDENCE: Run["evidence"] = {
  "ev-alert": { id: "ev-alert", title: "Telemetry alert TA-5512", source: "Telemetry monitor", capturedAt: 188,
    rows: [["Metric", "5xx rate, edge-router-7"], ["Value", "8.4% of requests"], ["Threshold", "2.0% for 5 minutes"], ["Window", "03:03–03:08 UTC"]] },
  "ev-retries": { id: "ev-retries", title: "Gateway and upstream retry counters", source: "Metrics query", capturedAt: 195,
    rows: [["Gateway retries", "120 → 2,340 per minute"], ["Upstream retries", "95 → 1,980 per minute"], ["Correlation", "0.94 over 10 minutes"], ["Config deploys", "None in the last 24 h"]] },
  "ev-trace": { id: "ev-trace", title: "Upstream trace sample", source: "Tracing",
    unavailable: "Not retained: traces are kept for 2 hours in this demo, so no sample exists for this window." },
  "ev-change": { id: "ev-change", title: "Change CHG-2231", source: "Deploy tool", capturedAt: 224,
    rows: [["Target", "Deployment edge-router-7"], ["Change", "Replicas 3 → 6"], ["Executed by", "Rollback agent, through the deploy tool"], ["Authorization", "Runbook RB-14: scaling up to 8 replicas needs no approval"], ["Started · finished", "03:40 · 03:44 UTC"]] },
  "ev-change-failed": { id: "ev-change-failed", title: "Change CHG-2231 (failed)", source: "Deploy tool", capturedAt: 224,
    rows: [["Target", "Deployment edge-router-7"], ["Change", "Replicas 3 → 6, not applied"], ["Error", "Replica quota exceeded in region eu-west"], ["Authorization", "Runbook RB-14: scaling up to 8 replicas needs no approval"]] },
  "ev-health": { id: "ev-health", title: "Health checks after scaling", source: "Telemetry monitor", capturedAt: 242,
    rows: [["Healthy replicas", "6 of 6"], ["5xx rate", "0.3% (baseline 0.3–0.5%)"], ["Measured", "03:52–04:02 UTC"]] },
};

// The scripted run, one beat per tick. Each beat changes the record the way the real feed would.
type Beat = (r: Run) => Run;
// append only, and never out of time order: an event is never earlier than the one before it
const add = (r: Run, e: Omit<Event, "id">): Run => {
  const last = r.events[r.events.length - 1];
  const t = Math.max(e.t, last?.t ?? 0);
  return { ...r, now: Math.max(r.now, t), events: [...r.events, { ...e, t, id: last ? last.id + 1 : 1 }] };
};
const find = (r: Run, kind: Kind) => r.events.find((e) => e.kind === kind);
const BEATS: Beat[] = [
  (r) => add(r, { t: 188, kind: "signal", actor: "monitor", title: "5xx rate rose above the incident threshold", detail: "8.4% of requests to edge-router-7 failed with 5xx, above the 2% threshold.", resource: RESOURCE, evidence: ["ev-alert"] }),
  (r) => add(r, { t: 196, kind: "assumption", actor: "agent", title: "Likely a retry storm, not a configuration regression", detail: "Recorded as an interpretation, not a confirmed cause: gateway and upstream retries rose together, and no configuration was deployed in the last 24 hours.", resource: RESOURCE, evidence: ["ev-retries", "ev-trace"], links: [{ rel: "based on", to: find(r, "signal")!.id }] }),
  (r) => add(r, { t: 220, kind: "action", actor: "agent", title: "Scaling replicas from 3 to 6", detail: "Adds capacity to absorb the retries while they drain.", resource: `${RESOURCE} deployment`, status: "running", auth: "Runbook RB-14 allows scaling up to 8 replicas without approval.", evidence: [], links: [{ rel: "based on", to: find(r, "assumption")!.id }] }),
  (r) => {
    const a = find(r, "action")!;
    const ok = !r.failAction;
    return { ...r, now: Math.max(r.now, 224), events: r.events.map((e) => (e.id === a.id ? { ...e, status: ok ? "completed" : "failed", title: ok ? "Scaled replicas from 3 to 6" : "Scaling replicas from 3 to 6 failed", detail: ok ? "Adds capacity to absorb the retries while they drain." : "The deploy tool rejected the change: replica quota exceeded. Nothing was changed.", evidence: [ok ? "ev-change" : "ev-change-failed"] } : e)) };
  },
  (r) => (find(r, "action")?.status === "failed" ? r : add(r, { t: 242, kind: "result", actor: "monitor", title: "Error rate returned to baseline", detail: "Measured after the scale-up: 0.3% 5xx, with all 6 replicas passing health checks.", resource: RESOURCE, evidence: ["ev-health"], links: [{ rel: "result of", to: find(r, "action")!.id }] })),
  (r) => (find(r, "action")?.status === "failed" ? r : add(r, { t: 245, kind: "question", actor: "agent", title: "Which team owns the postmortem sign-off for INC-2231?", detail: "The postmortem draft waits for this answer. Naming an owner doesn't sign off the postmortem; that owner still has to approve it.", resource: "INC-2231 postmortem", status: "open" })),
];
export const BEAT_COUNT = BEATS.length;

const fresh = (): Run => ({
  incident: "INC-2231", run: "Run 1842", resource: RESOURCE, now: 185, beat: 0, events: [], evidence: EVIDENCE,
  feed: "live", lastSeenEvent: 2, lastVisit: 200, owner: null, submit: { state: "idle" }, failNextSubmit: false, failAction: false, autoplay: true,
});
const play = (r: Run, n: number) => { let x = r; for (let i = 0; i < n && x.beat < BEATS.length; i++) x = { ...BEATS[x.beat](x), beat: x.beat + 1 }; return x; };

/** The demo's starting point: the agent is part-way through scaling edge-router-7. */
export const initialRecord = () => play(fresh(), 3);
/** The demo from the very start: nothing recorded yet. */
export const emptyRecord = () => fresh();

export function reduce(r: Run, a: Action): Run {
  switch (a.type) {
    case "reset": return initialRecord();
    case "replay": return emptyRecord();
    case "tick":
      if (r.feed !== "live" || r.beat >= BEATS.length) return r;
      return play(r, 1);
    case "disconnect": return r.feed === "live" ? { ...r, feed: "disconnected" } : r;
    case "reconnect": return r.feed === "disconnected" ? { ...r, feed: "live" } : r;
    case "setFailAction": return { ...r, failAction: a.on };
    case "setFailNextSubmit": return { ...r, failNextSubmit: a.on };
    case "setAutoplay": return { ...r, autoplay: a.on };
    case "submitAnswer": {
      if (r.submit.state === "submitting" || !valid(a.value) || !openQuestion(r)) return r;
      return { ...r, submit: { state: "submitting", value: a.value.trim() } };
    }
    case "submitResult": {
      if (r.submit.state !== "submitting") return r;
      const q = openQuestion(r);
      if (!q) return { ...r, submit: { state: "idle" } };
      if (r.failNextSubmit) return { ...r, failNextSubmit: false, submit: { state: "failed", value: r.submit.value, error: "The answer wasn't saved (simulated network error). Your text is kept, so you can try again." } };
      const owner = r.submit.value ?? "";
      const t = Math.max(r.now, q.t) + 3;
      const answered = { ...r, owner, submit: { state: "idle" as const }, events: r.events.map((e) => (e.id === q.id ? { ...e, status: "answered" as const } : e)) };
      return add(answered, { t, kind: "answer", actor: "you", title: `Named ${owner} as the postmortem owner`, detail: `Recorded as the owner of the postmortem sign-off. ${owner} hasn't signed off yet.`, resource: "INC-2231 postmortem", links: [{ rel: "answers", to: q.id }] });
    }
    case "correct": {
      const target = r.events.find((e) => e.id === a.event && e.kind === "assumption");
      if (!target || a.text.trim().length < 5 || correctionOf(r, target.id)) return r;
      const t = r.now + 2;
      const changes = a.effect === "changes-work";
      let x = add(r, { t, kind: "correction", actor: "you", title: a.text.trim(), detail: changes ? "The agent will act on this correction in its next steps." : "Recorded for review. The agent's next steps don't change.", resource: target.resource, links: [{ rel: "corrects", to: target.id }],
        impact: changes ? "Changes subsequent work" : "Requires review" });
      // the action that relied on the corrected assumption is flagged for review, never rewritten
      x = { ...x, events: x.events.map((e) => (e.kind === "action" && e.links?.some((l) => l.to === target.id) ? { ...e, needsReview: "Based on an assumption that was later corrected." } : e)) };
      if (changes) {
        const c = x.events[x.events.length - 1];
        x = add(x, { t: t + 1, kind: "action", actor: "agent", title: `Compare ${RESOURCE}'s configuration with the last release`, detail: "Planned because of your correction. It will run before the incident is closed.", resource: RESOURCE, status: "planned", links: [{ rel: "follows up", to: c.id }] });
      }
      return x;
    }
  }
}

export const valid = (v: string) => v.trim().length >= 2;
export const openQuestion = (r: Run) => r.events.find((e) => e.kind === "question" && e.status === "open");
export const correctionOf = (r: Run, id: number) => r.events.find((e) => e.kind === "correction" && e.links?.some((l) => l.rel === "corrects" && l.to === id));
export const byId = (r: Run, id: number) => r.events.find((e) => e.id === id);
/** Events that point at this one (its result, its correction, its answer, a follow-up). */
export const linkedFrom = (r: Run, id: number) => r.events.filter((e) => e.links?.some((l) => l.to === id));

export type OpenItem = { id: string; kind: "question" | "signoff" | "review" | "planned"; title: string; detail: string; event?: number };
/** Everything still waiting on a person or on follow-up work, the same for every mode. */
export function openItems(r: Run): OpenItem[] {
  const items: OpenItem[] = [];
  const q = r.events.find((e) => e.kind === "question");
  if (q?.status === "open") items.push({ id: "q", kind: "question", title: "Name the postmortem owner", detail: q.title, event: q.id });
  if (q) items.push({ id: "signoff", kind: "signoff", title: "Postmortem sign-off", detail: r.owner ? `Waiting for ${r.owner} to sign off. Naming them isn't their approval.` : "Waiting until an owner is named, then for their sign-off.", event: q.id });
  for (const e of r.events) if (e.needsReview) items.push({ id: `review-${e.id}`, kind: "review", title: `Re-review: ${e.title}`, detail: e.needsReview, event: e.id });
  for (const e of r.events) if (e.status === "planned") items.push({ id: `planned-${e.id}`, kind: "planned", title: e.title, detail: "Follow-up work the agent hasn't started yet.", event: e.id });
  return items;
}

export type Tone = "neutral" | "ok" | "warn" | "bad";
/** Service health, agent execution and review, kept apart. */
export function statuses(r: Run): { service: [string, Tone]; execution: [string, Tone]; review: [string, Tone] } {
  const action = find(r, "action");
  const result = find(r, "result");
  const signal = find(r, "signal");
  const q = find(r, "question");
  const service: [string, Tone] = !signal ? ["Service: no alerts yet", "neutral"] : result ? ["Service stable", "ok"] : ["Service degraded", "bad"];
  let execution: [string, Tone];
  if (!r.events.length) execution = ["Agent not started", "neutral"];
  else if (action?.status === "failed") execution = ["Mitigation failed", "bad"];
  else if (!result) execution = ["Mitigation running", "neutral"];
  else if (q?.status === "open") execution = ["Mitigation complete · postmortem waiting on an answer", "warn"];
  else if (q) execution = ["Mitigation complete · drafting postmortem", "ok"];
  else execution = ["Mitigation complete", "ok"];
  const reviews = r.events.filter((e) => e.needsReview).length;
  let review: [string, Tone] = !q ? ["No review items yet", "neutral"] : r.owner ? [`Owner named (${r.owner}) · sign-off not received`, "warn"] : ["Owner sign-off unresolved", "warn"];
  if (reviews) review = [`${review[0]} · ${reviews} action to re-review`, "warn"];
  return { service, execution, review };
}

/** The one-line "now" for live progress. It never states an outcome the record doesn't hold yet. */
export function current(r: Run): { label: string; tone: "idle" | "running" | "waiting" | "done" | "failed" } {
  const last = r.events[r.events.length - 1];
  if (!last) return { label: "Waiting for the first event", tone: "idle" };
  const running = r.events.find((e) => e.status === "running");
  if (running) return { label: running.title, tone: "running" };
  if (find(r, "action")?.status === "failed") return { label: "Scaling failed. Service is still degraded.", tone: "failed" };
  if (openQuestion(r)) return { label: "Waiting for an answer: who owns the postmortem sign-off?", tone: "waiting" };
  if (find(r, "result")) return { label: r.owner ? "Drafting the postmortem" : "Mitigation complete", tone: "done" };
  if (find(r, "action")?.status === "completed") return { label: "Measuring the outcome of the scale-up", tone: "running" };
  return { label: `${KIND_LABEL[last.kind]}: ${last.title}`, tone: "running" };
}

/** The agent's chat message for the current record; it doesn't get ahead of the events. */
export function agentMessage(r: Run): string {
  if (!r.events.length) return "Starting on INC-2231. I'll record each step here as it happens.";
  if (find(r, "action")?.status === "failed") return "The scale-up of edge-router-7 failed, so the service is still degraded. The record has the error.";
  if (!find(r, "result")) return find(r, "action") ? "I'm scaling edge-router-7 to 6 replicas. I'll report the measured outcome before calling it fixed." : "I'm looking into elevated errors on edge-router-7.";
  if (openQuestion(r)) return "The error rate on edge-router-7 is back to baseline after scaling. One question is open before I draft the postmortem.";
  if (!r.owner) return "The error rate on edge-router-7 is back to baseline after scaling. Mitigation is complete.";
  return `Recorded ${r.owner} as the postmortem owner. I'm drafting the postmortem; it still needs their sign-off.`;
}

export const KIND_LABEL: { [k in Kind]: string } = { signal: "Signal", assumption: "Assumption", action: "Action", result: "Result", question: "Question", answer: "Answer", correction: "Correction" };

/** For the return digest: what is new since the person's last visit, and the durations, each named. */
export function digest(r: Run) {
  const since = r.events.filter((e) => e.id > r.lastSeenEvent);
  const first = r.events[0], last = r.events[r.events.length - 1];
  const action = find(r, "action"), result = find(r, "result");
  const changes: string[] = [];
  if (action?.status === "completed") changes.push(`${RESOURCE}: replicas 3 → 6`);
  if (action?.status === "failed") changes.push(`${RESOURCE}: replica change rejected, still 3 replicas`);
  if (result) changes.push("5xx rate: 8.4% → 0.3% (measured)");
  for (const e of r.events) if (e.kind === "correction") changes.push(`Assumption corrected by you: "${e.title}"`);
  return {
    since,
    changes,
    consequential: r.events.filter((e) => e.kind === "action"),
    timeAway: r.now - r.lastVisit,
    runDuration: first && last ? last.t - first.t : 0,
    first, last,
  };
}
