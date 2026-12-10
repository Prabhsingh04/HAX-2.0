import type { Live } from "../patterns/live";

// Processing Steps' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 10 Dec from how Codex and Claude Code keep a plan checklist, and how Claude and ChatGPT show
// the running step as one live line and fold finished steps into one line. components/hax/v6/processing-steps.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Shows the stages of a longer task as a short plan, ticked off as each finishes: the step in progress says what it is doing and for how long, a slow or failed step says why, and the finished steps fold into one line above the result.",
    solves: [
      "Agents now run tasks that take minutes: pulling data, comparing it, writing it up. Codex and Claude Code keep a short plan as a checklist and tick it off; Claude and ChatGPT show the step in progress as one live line (\"Reading 12 sources\") and fold the finished steps into one line when the turn ends. Done badly, a spinner says \"Working…\" for two minutes, a progress bar sits at 90%, a slow service looks like a hang, one failed step throws away everything before it, and a shared channel fills with a message per step.",
      "Processing Steps names the plan up front as a short checklist. The step in progress says what it is doing now, with a count where there is one, and how long it has taken; finished steps keep their time. A slow step says why and about how much longer. A failed step says what failed, keeps the finished steps, and offers Retry step or Skip and continue, saying what skipping costs. When the work ends, the steps fold into one line above the result. In a channel, one message is updated in place, with a single notification when it's done.",
    ],
    steps: [
      { n: "01", title: "Name the plan", text: "A short checklist of the stages, before the work starts." },
      { n: "02", title: "Show the step in progress", text: "What it is doing now, a count where there is one, and its time so far." },
      { n: "03", title: "Say why a step is slow", text: "The cause, and about how much longer." },
      { n: "04", title: "Keep work when a step fails", text: "Say what failed; Retry step, or Skip and continue with what skipping costs." },
      { n: "05", title: "Fold when it's done", text: "One line above the result (\"Done in 1 min 12 s · 4 steps\"), opening to each step." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees the plan ticked off, why a step is slow, and decides what to do when one fails." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, one message is updated in place, and anyone can ask for a single notification when it's done." },
    ],
    spec: [{ t: "When " }, { t: "a task has more than a couple of stages or takes more than a few seconds", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "names a short plan, shows the step in progress with its count and time, says why a step is slow or failed, and folds the steps when done", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone following in a channel", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to wait, stop, retry or skip a failed step, or open the folded steps", slot: "responses" }, { t: "." }],
    specMore: {
      summary: "See triggers, actions, and spec parts",
      legend: [
        { slot: "trigger", label: "Trigger", text: "The moment that sets it off." },
        { slot: "mode", label: "Mode", text: "What kind of input it is." },
        { slot: "audience", label: "Audience", text: "Who receives it." },
        { slot: "level", label: "Dimension", text: "The participant dimension for the exchange." },
        { slot: "channel", label: "Channel", text: "Chat, settings, shared UI, or a message between agents." },
        { slot: "responses", label: "Responses", text: "What the receiver can do back." },
      ],
      facts: [
        { title: "When it happens", items: ["A task starts that has several stages", "A step starts, finishes or slows down", "A step fails", "The task ends, or is stopped"] },
        { title: "What the agent does", text: "It names the plan as a short checklist, shows the step in progress with what it is doing, a count and its time, keeps each finished step's time, says why a step is slow and about how much longer, keeps finished steps when one fails and offers to retry or skip it, and folds the steps into one line above the result." },
        { title: "What the receiver can do", text: "Watch the plan, stop the task, retry or skip a failed step, continue a stopped task, open the folded steps, choose every step or just the current one, and ask for one notification when it's done." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "Each stage is named, the current one says what it is doing, and delays say why." },
      { role: "Also supports", name: "Control", slug: "control", why: "A failed step is retried or skipped by the person, and finished work is never thrown away." },
    ],
    related: [
      { id: "streaming", name: "Streaming" },
      { id: "controls", name: "Controls" },
      { id: "stream-of-thought", name: "Stream of Thought" },
      { id: "activity-record", name: "Activity Record" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The plan as a checklist; the step in progress says what it's doing and for how long -->
<ol aria-label="Atlas's plan">
  <li data-state="done">Load accounts from the CRM <span>6 s</span></li>
  <li data-state="running" aria-current="step">
    Pull usage for 240 accounts
    <p>Pulling usage: 140 of 240 accounts · 21 s</p>
    <p>The CRM is answering slowly, so this step is taking about 10 s longer than usual.</p>
  </li>
  <li data-state="pending">Compare with last quarter</li>
  <li data-state="pending">Write the report</li>
</ol>

<!-- A failed step keeps the finished ones -->
<li data-state="failed">
  Compare with last quarter
  <p>Couldn't open last quarter's numbers: the Q3 churn sheet timed out. Steps 1 and 2 are kept.</p>
  <button type="button">Retry step</button>
  <button type="button">Skip and continue</button>
</li>

<!-- When it's done, the steps fold into one line above the result -->
<button type="button" aria-expanded="false">Done in 1 min 12 s · 4 steps</button>`,
    },
  },
};
