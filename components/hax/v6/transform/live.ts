import type { Live } from "../patterns/live";

// Transform's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT turns a reply into a table and ports canvas code to another
// language, how Claude turns a long answer into an artifact (a table, slides, a small app) and reads
// replies aloud, NotebookLM's audio overview of a document, and Codex's language ports shown as a diff.
// The original never changes; the new version says where it came from and what didn't carry over.
// components/hax/v6/transform.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Turns something already written into another format, such as a table, slides, an email, audio or another language, without changing the original.",
    solves: [
      "People often need the same content in another shape: notes as slides, a reply as an email, Python as TypeScript. Done badly, the agent rewrites the original in place, quietly drops parts that don't fit, and leaves no way back.",
      "Transform puts Turn into on the original. The result opens as a new version marked \"From: Call notes\", streams in with Stop, and says what didn't carry over. The original never changes, so the person can switch back, try another format, keep both, or discard it.",
    ],
    steps: [
      { n: "01", title: "Start from what's written", text: "Notes, a reply or code that already exists." },
      { n: "02", title: "Pick a format", text: "Turn into a table, slides, an email, a checklist, audio or another language." },
      { n: "03", title: "Make it as a new version", text: "It streams in beside the original, with Stop." },
      { n: "04", title: "Say what didn't carry over", text: "Side comments, internal notes, or code with no equivalent." },
      { n: "05", title: "Keep both or discard", text: "The original is unchanged. Switch back or try another format." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person picks the format, checks what was left out, and keeps or discards it." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A teammate turns a shared table into their own copy, and the owner's stays as it is." },
    ],
    spec: [{ t: "When " }, { t: "a person wants something already written in another format", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "makes a new version linked to the original and says what didn't carry over", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or a teammate making their own copy", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to keep both, discard it, switch back or try another format", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Notes are needed as slides or a table", "A reply should go out as an email", "Someone would rather listen than read", "Code is needed in another language"] },
        { title: "What the agent does", text: "It makes the new format as a separate version, part by part, linked to the original. It says what didn't carry over and why. The original is never changed." },
        { title: "What the receiver can do", text: "Pick a format, stop and continue, see what was left out, switch back to the original, keep both, discard, or try another format." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The original stays as it was, and the person decides whether the new version stays." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each result says where it came from and what was left out." },
    ],
    related: [
      { id: "structured-output", name: "Structured Output" },
      { id: "multimodal-output", name: "Multi-modal Output" },
      { id: "restructure", name: "Restructure" },
      { id: "summary", name: "Summary" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The original and its conversions, as tabs in one card -->
<section aria-label="Northwind call notes">
  <div role="tablist" aria-label="The original and its conversions">
    <button role="tab" aria-selected="false">Call notes</button>
    <button role="tab" aria-selected="true">Table <span>New</span></button>
  </div>
  <button type="button" aria-haspopup="menu">Turn into</button> <!-- Table, Slides, Email, Checklist, Audio -->

  <section role="tabpanel" aria-label="Northwind call: table" aria-busy="false">
    <h3>Northwind call: table</h3>
    <button type="button">From: Call notes</button>
    <table>…</table>
    <p>2 side comments left out of the table.
      <button type="button" aria-haspopup="dialog">See what</button></p>
    <button type="button">Keep both</button>
    <button type="button">Discard</button>
  </section>
</section>

<!-- While it streams, Send becomes Stop; stopping keeps what's made -->
<p role="status">Stopped after 2 of 4 slides. What's made is kept, and the call notes are unchanged.</p>
<button type="button">Continue</button>`,
    },
  },
};
