import type { Live } from "../patterns/live";

// Cost Estimates' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 14 Dec from how Claude, ChatGPT and Codex say what a long job will take: ChatGPT's deep
// research ("this can take 5 to 30 minutes", the runs left this month), the usage meters in Claude's
// and ChatGPT's settings, Claude Code's /cost and context-left indicator, Codex's task usage and team
// credits, and API-style estimates that are always a range. components/hax/v6/cost-estimates.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Says, before a long or expensive job starts, about how long it will take and how much of the plan's limit, credits or money it will use, always as a range, with what drives the cost and cheaper ways to do it; then shows what's used so far, and the actual next to the estimate at the end.",
    solves: [
      "Some agent jobs are long and costly: deep research that reads 80 sources, a cloud coding task that runs the test suite five times, a batch over a large file. ChatGPT's deep research says it can take up to half an hour and counts the runs left in the month; Claude and ChatGPT show how much of the plan's limit is used and when it resets; Claude Code has /cost; Codex tasks spend a team's credits. Done badly, the job just starts, the limit runs out halfway through, the bill arrives later, a single exact number (\"$1.27\") promises a precision nobody has, and the only way to spend less is to cancel.",
      "Cost Estimates puts the cost in front of the person before the job starts: about 8–15 minutes, 6–10% of the weekly limit and 1 of 25 research runs, what drives it (60–90 sources, a long report), with Start, and a Change menu of cheaper ways, each with its own estimate (fewer sources, one competitor first, a smaller model). While it runs, what's used so far shows against the estimate, and it pauses at the top of the range if the person asked it to. At the end, the actual sits next to the estimate. Settings say when to ask (above a share of the limit) and cap any extra usage.",
    ],
    steps: [
      { n: "01", title: "Estimate before starting", text: "Time, share of the limit or credits, and runs, as a range, never one exact number." },
      { n: "02", title: "Say what drives it", text: "How many sources or files, how long the output, which model." },
      { n: "03", title: "Offer cheaper ways", text: "In a Change menu, each with its own estimate: fewer sources, a sample first, a smaller model." },
      { n: "04", title: "Show what's used so far", text: "Against the estimate while it runs, and pause at the top of the range if asked to." },
      { n: "05", title: "Show the actual next to the estimate", text: "Time, share of the limit, runs and sources, when it's done." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees the cost before starting, picks a cheaper way if they want, and sees the actual at the end." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A task paid from a team's credits shows its estimate in the channel; over the team's threshold, the admin approves it." },
    ],
    spec: [{ t: "When " }, { t: "a job is long or uses a noticeable share of the plan, credits or money", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "estimates its time and cost as a range, says what drives it and offers cheaper ways, before starting", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or the team whose credits it uses", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, the usage meter, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to start it, change its scope or model, stop it, or keep going past the estimate", slot: "responses" }, { t: "." }],
    specMore: {
      summary: "See triggers, actions, and spec parts",
      legend: [
        { slot: "trigger", label: "Trigger", text: "The moment that sets it off." },
        { slot: "mode", label: "Mode", text: "What kind of output it is." },
        { slot: "audience", label: "Audience", text: "Who receives it." },
        { slot: "level", label: "Dimension", text: "The participant dimension for the exchange." },
        { slot: "channel", label: "Channel", text: "Chat, settings, shared UI, or a message between agents." },
        { slot: "responses", label: "Responses", text: "What the receiver can do back." },
      ],
      facts: [
        { title: "When it happens", items: ["Deep research or another long job is about to start", "A job could use more than the person's threshold of their limit", "A task is paid from metered credits or money", "A run goes past the top of its estimate", "A job ends and its actual cost is known"] },
        { title: "What the agent does", text: "It estimates time, share of the limit, runs and sources as ranges, says what drives the cost, lists cheaper ways with their own estimates, waits for Start, shows usage so far against the estimate, pauses at the top of the range if asked, and puts the actual next to the estimate at the end." },
        { title: "What the receiver can do", text: "Start the job, change the scope or the model before starting, check the usage meter, stop and resume, keep going past the estimate or finish with what's done, ask an admin to approve a team task, and set when estimates show, the pause, and a monthly cap on extra usage." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing costly starts without the person's Start, and there's always a cheaper way and a way to stop." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Cost is said in the units the person has (time, share of the limit, runs, credits), as an honest range." },
    ],
    related: [
      { id: "parameters", name: "Parameters" },
      { id: "sample-response", name: "Sample Response" },
      { id: "controls", name: "Controls" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- Before a long job starts: the estimate, as a range, with Start and Change -->
<section aria-label="Estimate before starting">
  <p><strong>Before I start</strong> · Full research with Atlas Pro</p>
  <dl>
    <dt>Time</dt><dd>About 8–15 min. You can leave; Atlas tells you when it's done.</dd>
    <dt>Usage</dt><dd>6–10% of your weekly limit, and 1 of your 25 deep research runs this month.
      <span>41% used now, 47–51% after. Resets Thu 9:00.</span></dd>
    <dt>Why</dt><dd>60–90 sources across three competitors, then a report of about 2,500 words.</dd>
  </dl>
  <button type="button">Start research</button>
  <button type="button" aria-haspopup="menu">Change</button>
  <!-- menu: Quick research · 3–5 min · 2–3% | One competitor first · 2–4 min · 1–2% | Atlas Lite · 3–5% -->
</section>

<!-- While it runs: used so far against the estimate -->
<section aria-label="Research in progress">
  <p>Researching · Reading Halcyon's partner pricing</p>
  <p>Time 7 min (estimate 8–15) · Sources 46 (estimate 60–90) · Used so far 4% (estimate 6–10%)</p>
</section>

<!-- At the end: the actual next to the estimate -->
<table aria-label="Estimate and actual">
  <tr><th></th><th>Estimate</th><th>Actual</th></tr>
  <tr><td>Time</td><td>8–15 min</td><td>12 min</td></tr>
  <tr><td>Weekly limit</td><td>6–10%</td><td>8%</td></tr>
</table>`,
    },
  },
};
