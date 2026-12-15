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
    summary: "Before a long or costly job, the agent says how long it will take and what it will use, as a range, with cheaper options.",
    solves: [
      "Some agent jobs are long and costly, like deep research that reads 80 sources. Done badly, the job just starts, the limit runs out halfway, an exact \"$1.27\" claims a precision nobody has, and the only way to spend less is to cancel.",
      "Cost Estimates shows the cost before Start: about 8–15 minutes, 6–10% of the weekly limit, 1 of 25 research runs, and what drives it. A Change menu offers cheaper ways, each with its own estimate. While it runs, usage shows against the estimate. At the end, the actual sits next to it.",
    ],
    steps: [
      { n: "01", title: "Estimate before starting", text: "Time, share of the limit and runs, as a range, never one exact number." },
      { n: "02", title: "Say what drives it", text: "How many sources, how long the output, which model." },
      { n: "03", title: "Offer cheaper ways", text: "A Change menu, each option with its own estimate." },
      { n: "04", title: "Show what's used so far", text: "Against the estimate, pausing at the top of the range if asked." },
      { n: "05", title: "Show the actual next to the estimate", text: "Time, share of the limit and runs, when it's done." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees the cost, picks a cheaper way if they want, and sees the actual at the end." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A task on team credits shows its estimate in the channel, and an admin approves it over the threshold." },
    ],
    spec: [{ t: "When " }, { t: "a job is long or uses a real share of the limit, credits or money", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "estimates its time and cost as a range, with what drives it and cheaper ways, before starting", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or the team whose credits it uses", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, the usage meter, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to start it, change its scope or model, stop it, or go past the estimate", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A long job like deep research is about to start", "A job could pass the person's share-of-limit threshold", "A task uses metered credits or money", "A run goes past its estimate", "A job ends and its actual cost is known"] },
        { title: "What the agent does", text: "It estimates time and usage as ranges, says what drives them, and offers cheaper ways. It waits for Start, tracks usage against the estimate, and shows the actual next to it at the end." },
        { title: "What the receiver can do", text: "Start, change the scope or model first, stop and resume, keep going past the estimate or finish with what's done, ask an admin to approve, and set when estimates show and a monthly cap." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing costly starts without Start, and there's always a cheaper way and a way to stop." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Cost comes in the person's own units, as an honest range." },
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
