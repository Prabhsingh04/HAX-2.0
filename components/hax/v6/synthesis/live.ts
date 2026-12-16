import type { Live } from "../patterns/live";

// Synthesis's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's deep research and Claude's Research read many sources (the web,
// Drive, Slack, email, connected apps) and return one combined answer; the best say how many sources
// back each point, show where sources conflict, and name what wasn't covered. One mark per claim is
// Citations; the list of sources is References; one source made shorter is Summary.
// components/hax/v6/synthesis.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Combines many sources into one answer, showing how many back each finding, where they disagree, and what none of them covered.",
    solves: [
      "An answer built from a dashboard, tickets, an email and a call reads as if every source agreed. Done badly, a point from one ticket looks as solid as one from four, two different numbers are averaged into a third, and what nobody looked at goes unmentioned.",
      "Synthesis leads with what most sources say, and each finding shows how many back it (\"4 of 6 sources\") and opens to them. Disagreements sit side by side, never averaged. Gaps are named, with a way to look further. Leave a source out and the answer is combined again.",
    ],
    steps: [
      { n: "01", title: "Pick the sources to read", text: "Apps in the prompt box: dashboard, Zendesk, Gmail, Gong." },
      { n: "02", title: "Show each source as it's read", text: "A list with progress, and Stop." },
      { n: "03", title: "Count the backing for each finding", text: "\"4 of 6 sources\", opening to each source and what it says." },
      { n: "04", title: "Show conflicts side by side", text: "74 seats from the dashboard, about 90 from Dana. The person picks." },
      { n: "05", title: "Name the gaps", text: "\"No data on the EU team\", with Search Slack too." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person checks the backing, settles conflicts, and leaves out sources they don't trust." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Posted in a channel, the account owner can settle a conflict for everyone." },
    ],
    spec: [{ t: "When " }, { t: "a question needs several sources to answer", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "combines them into one answer, counting the backing for each finding, showing conflicts side by side and naming gaps", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and the team the answer is shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open a finding, settle a conflict, leave out a source or search further", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A research question spans several apps", "Sources give different numbers", "Part of the question isn't covered", "The person distrusts one source"] },
        { title: "What the agent does", text: "It reads each source, then answers in one place. Each finding says how many sources back it. Two figures that disagree stay side by side, with why they might differ. Anything no source covered is named." },
        { title: "What the receiver can do", text: "Open a finding to its sources, pick which figure to use, search another app for a gap, leave a source out, hide counts, or leave out findings only one source backs." },
      ],
    },
    principles: [
      { role: "Primary", name: "Traceability", slug: "traceability", why: "Every finding opens to the sources that back it, and to those that don't mention it." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Agreement, conflict and gaps each look different, so none passes for another." },
    ],
    related: [
      { id: "citations", name: "Citations" },
      { id: "references", name: "References" },
      { id: "confidence-indicators", name: "Confidence Indicators" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- One answer from many sources: backing counted, conflicts side by side, gaps named -->
<section aria-label="Atlas's answer">
  <button type="button" aria-haspopup="menu">Combined from 6 sources</button>
  <p><strong>Usage is dropping mainly for two reasons: sign-ins broke after the Okta switch in September, and the reporting team moved to Tableau.</strong></p>

  <ol aria-label="Findings">
    <li>
      <p>Sign-ins broke after Northwind switched to Okta in September.</p>
      <button type="button" aria-expanded="false" aria-controls="f1">4 of 6 sources</button>
      <ul id="f1" hidden>
        <li>Usage dashboard: failed sign-ins up 6× since 14 Sep.</li>
        <!-- … each source that backs it -->
      </ul>
    </li>
  </ol>

  <section aria-label="Sources disagree: active seats">
    <div>Usage dashboard <strong>74 of 120</strong></div>
    <div>Dana's email <strong>About 90</strong></div>
    <p>The dashboard counts sign-ins in the last 30 days. Dana may be counting everyone with a login.</p>
    <button type="button" aria-haspopup="menu">Pick one to use</button>
  </section>

  <section aria-label="Not covered">
    <p>No data on the EU team, about 30 of the 120 seats.</p>
    <button type="button">Search Slack too</button>
  </section>
</section>`,
    },
  },
};
