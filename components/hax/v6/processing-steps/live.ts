import type { Live } from "../patterns/live";

// Processing Steps' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 10 Dec from how Codex and Claude Code keep a plan checklist, and how Claude and ChatGPT show
// the running step as one live line and fold finished steps into one line. components/hax/v6/processing-steps.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Shows a longer task as a short plan, ticked off step by step. When the work ends, the steps fold into one line above the result.",
    solves: [
      "Agents now run tasks that take minutes. Done badly, a spinner says \"Working…\" for two minutes, a progress bar sits at 90%, a slow service looks like a hang, one failed step throws away everything before it, and a channel fills with a message per step.",
      "Processing Steps shows the plan up front as a short checklist. The current step says what it is doing and for how long. A slow step says why. A failed step keeps the finished work and offers Retry step or Skip and continue. When the work ends, the steps fold into one line.",
    ],
    steps: [
      { n: "01", title: "Name the plan", text: "A short checklist of the stages, before the work starts." },
      { n: "02", title: "Show the step in progress", text: "What it is doing now, with a count and its time so far." },
      { n: "03", title: "Say why a step is slow", text: "The cause, and about how much longer." },
      { n: "04", title: "Keep work when a step fails", text: "Say what failed. Offer Retry step, or Skip and continue." },
      { n: "05", title: "Fold when it's done", text: "\"Done in 1 min 12 s · 4 steps\", which opens to each step." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person watches the plan and decides what to do when a step fails." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "One channel message updates in place, and anyone can ask to be notified when it's done." },
    ],
    spec: [{ t: "When " }, { t: "a task has more than a couple of stages or takes more than a few seconds", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows a short plan, says what each step is doing and why one is slow or failed, and folds the steps when done", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone following in a channel", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to wait, stop, retry or skip a failed step, or open the folded steps", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A task with several stages starts", "A step starts, finishes or slows down", "A step fails", "The task ends or is stopped"] },
        { title: "What the agent does", text: "It shows the plan as a checklist, says what the current step is doing and for how long, says why a step is slow, keeps finished work when one fails, and folds the steps when done." },
        { title: "What the receiver can do", text: "Watch the plan, stop or continue the task, retry or skip a failed step, open the folded steps, and ask to be notified when it's done." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "Each step is named, and delays say why." },
      { role: "Also supports", name: "Control", slug: "control", why: "The person decides what happens to a failed step, and finished work is kept." },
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
