import type { Live } from "../patterns/live";

// Sample Response's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 14 Dec from how Claude, ChatGPT and Codex handle a batch: the agent does one item first
// and asks "Does this look right before I do the other 39?" (ChatGPT's and Claude's agent modes
// checking in; Codex doing one file first), says which item it picked and why, takes changes by
// message or quick edits as a new version, then runs the rest with visible progress, following the
// approved version, with Stop. components/hax/v6/sample-response.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Before a batch job, the agent finishes one item, says which one and why it stands for the rest, and asks before doing the others; the rest then follow the sample the person approved.",
    solves: [
      "Batch jobs repeat one decision many times: 40 renewal emails, tests for 12 modules, a summary of every ticket. If the tone, length or test style is wrong, it's wrong 40 times, and redoing it costs the whole batch. Claude's and ChatGPT's agent modes check in before a long, repetitive job, and Codex does one file first. Done badly, the agent runs all 40 straight away, or shows a sample without saying which item it is or what it covers, and a change to the sample isn't carried into the rest.",
      "Sample Response finishes one real item and puts it in front of the person with the question: does this look right before I do the other 39? It says why that item was picked (the most common case, not the easiest), takes changes by message or quick edits (tone, length, what to include) and comes back with a new version, then runs the rest with visible progress, following the version approved. Items that don't fit the sample are skipped or flagged, and Stop keeps what's done.",
    ],
    steps: [
      { n: "01", title: "Finish one item first", text: "A real item from the batch, done in full, before any of the others." },
      { n: "02", title: "Say which and why", text: "Northwind: seats down and open tickets, like 24 of the 40." },
      { n: "03", title: "Ask before the rest", text: "Approve, or adjust by message or quick edits; each change is a new version." },
      { n: "04", title: "Run the rest, visibly", text: "Progress, the latest items, what they follow, and Stop." },
      { n: "05", title: "Mark what didn't fit", text: "Skipped or flagged items are listed for the person, never forced." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person checks one finished item, adjusts it until it's right, and approves the rest." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "The team channel shows the batch, the approved sample and its progress; only the person who asked can change or stop it." },
    ],
    spec: [{ t: "When " }, { t: "a request repeats the same work over many items", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "finishes one item, says why it was picked and asks before doing the rest", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to approve, adjust the sample, or stop the batch", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A batch of personalised messages or documents", "The same change across many files or modules", "Any batch over the person's sample-first setting", "A batch that changes code, whatever its size"] },
        { title: "What the agent does", text: "It finishes one representative item and says why it was picked, asks before doing the rest, rewrites the sample as a new version when asked, then works through the rest with a progress bar, the latest items and what they follow. It skips or flags items that don't fit the sample, and keeps what's done if stopped." },
        { title: "What the receiver can do", text: "Approve the sample, adjust it by message or quick edits (tone, length, what to include), step back through versions and approve any of them, stop and resume the batch, see the approved sample from the team channel, and set when a sample comes first." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing past the first item happens until the person approves, and Stop keeps what's done." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The sample says which item it is and why it stands for the rest, so the person knows what they're approving." },
    ],
    related: [
      { id: "preview-output", name: "Preview Output" },
      { id: "draft-mode", name: "Draft Mode" },
      { id: "action-plan", name: "Action Plan" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- One finished item, which one and why, and the question before the rest -->
<section aria-label="Sample: Northwind, version 2 of 2">
  <header>Northwind · Dana Ruiz <span>Sample · 1 of 40</span>
    <button type="button" aria-label="Previous version">‹</button> 2 / 2
  </header>
  <p><strong>Why this one:</strong> seats down and open support tickets, like 24 of the 40.</p>
  <article>Hi Dana, your plan renews on 14 Feb. Two options: …</article>
  <p>Changed from version 1: Length: shorter · Adds their open tickets</p>
  <p>Does this look right before I write the other 39?</p>
  <button type="button">Write the other 39 like version 2</button>
  <button type="button" aria-haspopup="dialog">Adjust</button> <!-- tone, length, include -->
</section>

<!-- The rest, following the approved sample -->
<section aria-label="Batch progress">
  <p>Writing emails: 17 of 40</p>
  <progress max="40" value="17">17 of 40</progress>
  <p>Following the approved sample: Length: shorter · Adds their open tickets</p>
  <ul><li>Orbit Labs · Skipped: told us they won't renew</li></ul>
  <button type="button" aria-label="Stop the batch">Stop</button>
</section>`,
    },
  },
};
