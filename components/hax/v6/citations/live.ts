import type { Live } from "../patterns/live";

// Citations' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 13 Dec from how ChatGPT, Claude and Codex mark where a claim came from, right beside it:
// ChatGPT's source pills ("site +2") with a card that steps through the sources, Claude's quoted
// passage, Codex's path:line. The list of every source for an answer is References.
// components/hax/v6/citations.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Marks each claim with its source, right beside the sentence it supports, and opens to the exact passage, page or line of code.",
    solves: [
      "An answer that mixes facts with the agent's own conclusions looks equally sure of both. Done badly, links sit in a list under the answer, apart from the sentences they support. A sentence with no source borrows the next one's, and a wrong source can't be challenged.",
      "Citations puts a small mark after each claim: the site, \"+2\" when more sources back it, or path:line for code. Opening it shows the exact passage, with arrows through stacked sources. A sentence with no source says so. A source that doesn't support its sentence can be flagged, and the agent checks it again.",
    ],
    steps: [
      { n: "01", title: "Mark the claim, not the answer", text: "A pill after the sentence: the site, \"+2\" for more, or path:line." },
      { n: "02", title: "Open to the passage", text: "Hover or Enter opens a card with the exact words highlighted." },
      { n: "03", title: "Step through stacked sources", text: "\"1 of 3\" with arrows, to read every source behind one claim." },
      { n: "04", title: "Say when there's no source", text: "\"No source\" marks the agent's own inference. It never borrows a nearby citation." },
      { n: "05", title: "Flag a source that doesn't hold", text: "\"Doesn't say this\" sends it back. The agent rechecks, then keeps or drops it." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person checks a sentence's source, flags a wrong one, and asks for one where there's none." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Shared in a channel, citations become numbered footnotes, and a flag shows to everyone." },
    ],
    spec: [{ t: "When " }, { t: "the agent's answer states something it read", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "marks each claim with its source, or says there's none", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to read the source, flag it or ask for one", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["An answer states something the agent read", "A sentence is the agent's own inference", "Someone flags a source", "An answer is shared"] },
        { title: "What the agent does", text: "It marks each cited claim, opens it to the exact passage, marks sentences with no source, rechecks a flagged source, and turns marks into footnotes when shared." },
        { title: "What the receiver can do", text: "Open a mark and step through its sources, open the page or file, flag a source, ask for one, or see the full list in References." },
      ],
    },
    principles: [
      { role: "Primary", name: "Traceability", slug: "traceability", why: "Each claim leads to the passage, page or line it came from." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "A sentence with no source says so, so facts and conclusions never look alike." },
    ],
    related: [
      { id: "references", name: "References" },
      { id: "source-attribution", name: "Source Attribution" },
      { id: "confidence-indicators", name: "Confidence Indicators" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- A claim, then its citation: the site, and +2 when more sources back it -->
<p>
  Churn across B2B software also edged up this autumn,
  <button type="button" aria-haspopup="dialog" aria-expanded="false"
    aria-label="Sources for this sentence: B2B SaaS retention report, saasbenchmarks.org; and 2 more">saasbenchmarks.org +2</button>
  and accounts that lose a feature they rely on tend to leave at their next renewal.
  <!-- A sentence with no source says so -->
  <button type="button" aria-label="No source for this sentence: Atlas's own inference">No source</button>
</p>

<!-- The card it opens (on hover, click, Enter or Space): the passage, and the other sources -->
<div role="dialog" aria-label="Source 1 of 3">
  <p>saasbenchmarks.org · 14 Nov 2026</p>
  <p>B2B SaaS retention report, autumn 2026</p>
  <blockquote>Median monthly logo churn for B2B software <mark>rose from 3.4% to 3.9%</mark> between July and October.</blockquote>
  <button type="button" aria-label="Previous source" disabled>‹</button> 1 of 3 <button type="button" aria-label="Next source">›</button>
  <a href="https://saasbenchmarks.org/reports/autumn-2026">Open page</a>
  <button type="button">Doesn't say this</button>
</div>

<!-- Code is cited by path and line, and opens there -->
<button type="button" aria-label="Source for this sentence: billing/plans.ts, line 42">billing/plans.ts:42</button>`,
    },
  },
};
