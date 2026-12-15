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
    summary: "Before a batch job, the agent finishes one item, says why it stands for the rest, and waits for approval before doing the others.",
    solves: [
      "Batch jobs repeat one decision many times, like 40 renewal emails. If the tone is wrong, it's wrong 40 times. Done badly, the agent runs all 40 at once, shows a sample without saying which item it is, or ignores changes to it in the rest.",
      "Sample Response finishes one real item and asks: does this look right before I do the other 39? It says why that item was picked (the most common case, not the easiest). The person adjusts it until it's right. The rest then follow the approved version, with progress, flags for items that don't fit, and Stop.",
    ],
    steps: [
      { n: "01", title: "Finish one item first", text: "One real item from the batch, done in full." },
      { n: "02", title: "Say which and why", text: "Northwind: seats down and open tickets, like 24 of the 40." },
      { n: "03", title: "Ask before the rest", text: "Approve it, or adjust it. Each change makes a new version." },
      { n: "04", title: "Run the rest, visibly", text: "Progress, the latest items, the sample they follow, and Stop." },
      { n: "05", title: "Flag what didn't fit", text: "Items that don't fit are skipped or flagged, never forced." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person checks one finished item, adjusts it, and approves the rest." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "The team sees the sample and progress, but only the person who asked can change or stop it." },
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
        { title: "When it happens", items: ["A batch of personalised messages or documents", "The same change across many files", "Any batch over the person's sample-first setting", "Any batch that changes code"] },
        { title: "What the agent does", text: "It finishes one typical item, says why, and asks before the rest. It makes a new version for each change, then runs the rest with progress, flags items that don't fit, and keeps what's done on Stop." },
        { title: "What the receiver can do", text: "Approve the sample, adjust it by message or quick edits, go back to an earlier version, stop and resume the batch, and set when a sample comes first." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing past the first item happens until the person approves." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The sample says which item it is and why, so the person knows what they approve." },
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
