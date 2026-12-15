import type { Live } from "../patterns/live";

// Variations' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 13 Dec from how Claude, ChatGPT and Codex offer more than one output: Retry with a menu of
// ways to try again and a “‹ 2 / 3 ›” pager, ChatGPT's “Which response do you prefer?”, an edited message
// that branches the conversation, Codex's best-of-N versions, and several images to pick from.
// components/hax/v6/variations.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Gives more than one version of an output and keeps them all. The version on screen is the one the work continues from.",
    solves: [
      "A first answer is rarely the only one worth seeing. Done badly, a retry quietly replaces an answer the person liked. Versions look the same, with no clue how they differ. A comparison throws away the one not picked, and an edit wipes out the conversation after it.",
      "Variations adds each new version beside the others, never over them. Each says how it was made, such as more concise or another model. A pager shows which one is on screen, and the next message continues from it. A comparison keeps both answers. An edit starts a branch, and the earlier one stays a click away.",
    ],
    steps: [
      { n: "01", title: "Offer ways to try again", text: "Retry opens a menu: try again, more concise, more detailed, or another model." },
      { n: "02", title: "Add, don't replace", text: "Each version joins a “‹ 2 / 3 ›” pager, labelled with how it was made." },
      { n: "03", title: "Compare side by side", text: "“Which response do you prefer?” shows two. Both are kept." },
      { n: "04", title: "Branch on edit", text: "Editing a sent message starts a branch with its own pager. The first stays." },
      { n: "05", title: "Ask for several at once", text: "The prompt box sets 1–4 versions. Pick one and the rest stay." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person asks for other versions, steps between them, and continues from the one on screen." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, teammates say which version they prefer, and the person who asked decides." },
    ],
    spec: [{ t: "When " }, { t: "a person asks for another version, edits a message or asks for several", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "adds each version beside the others under a pager, saying how it was made", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone in the channel", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to compare, pick one, branch, or say which they prefer", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person picks Retry or a way to try again", "The agent offers two answers to compare", "The person edits a sent message", "The next message is set to make several versions", "A version is posted to a channel"] },
        { title: "What the agent does", text: "It adds each new version beside the earlier ones under a pager and labels how each was made. It keeps both answers in a comparison, starts a branch when a message is edited, and continues from the version on screen." },
        { title: "What the receiver can do", text: "Retry in a chosen way, step between versions, pick between two answers, switch between branches, set how many versions to make, and change an image pick later." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "People choose which version to continue from, and nothing they've seen is thrown away." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each version says how it was made, so they're easy to tell apart." },
    ],
    related: [
      { id: "regenerate", name: "Regenerate" },
      { id: "branches", name: "Branches" },
      { id: "preview-output", name: "Preview Output" },
      { id: "streaming", name: "Streaming" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The version on screen says how it was made; the conversation continues from it -->
<article aria-label="Atlas's answer, version 2 of 3">
  <p class="how">Version 2 · More concise · 21 words</p>
  <p><strong>Subject:</strong> Northwind renewal: one year or two?</p>
  <p>Hi Dana, Northwind renews on 14 Feb. One year or two? I can send both prices today.</p>

  <button type="button" aria-haspopup="menu" aria-expanded="false">Retry</button>
  <!-- Retry menu: Try again · More concise · More detailed · With another model › Atlas Pro -->

  <span role="group" aria-label="Versions">
    <button type="button" aria-label="Previous version">‹</button>
    <span>2 / 3</span>
    <button type="button" aria-label="Next version">›</button>
  </span>
</article>

<!-- A comparison keeps both; the pick is shown -->
<section aria-labelledby="pick">
  <h3 id="pick">Which response do you prefer?</h3>
  <article aria-label="Response 1">… <button type="button">I prefer this response</button></article>
  <article aria-label="Response 2">… <button type="button">I prefer this response</button></article>
</section>

<!-- An edited message gets its own pager -->
<span role="group" aria-label="Edits">
  <button type="button" aria-label="Previous edit">‹</button> <span>2 / 2</span> <button type="button" aria-label="Next edit" disabled>›</button>
</span>`,
    },
  },
};
