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
    summary: "Gives more than one version of an output and keeps them all: each says how it was made, a pager steps between them, and the one on screen is the one the work continues from.",
    solves: [
      "A first answer is rarely the only one worth seeing. Claude and ChatGPT put Retry under every answer, with a menu to try again shorter, longer or with another model, and a “‹ 2 / 3 ›” pager to step back; ChatGPT sometimes shows two answers and asks which you prefer; editing a message starts a branch; Codex runs a task several times and shows the attempts as versions; image tools return several to pick from. Done badly, a retry silently replaces an answer you liked, versions look identical with no clue how they differ, a comparison throws away the one you didn't pick, and an edit wipes out the conversation after it.",
      "Variations adds each new version beside the others, never over them. Each says how it was made (more concise, more detailed, another model) and how long it is. The pager shows which one is on screen, and the next message continues from that one. A retry option already used shows its version instead of making a copy. A comparison keeps both answers and marks the preferred one. An edit gets its own pager, so the earlier branch is one click away. The prompt box sets how many versions the next message gets, and picking an image keeps the rest. In a channel, teammates can say which version they prefer, but the person who asked decides.",
    ],
    steps: [
      { n: "01", title: "Offer ways to try again", text: "Retry opens a menu: try again, more concise, more detailed, or another model." },
      { n: "02", title: "Add, don't replace", text: "Each version joins a “‹ 2 / 3 ›” pager, labelled with how it was made and its length." },
      { n: "03", title: "Compare side by side", text: "“Which response do you prefer?” shows two; the pick is shown and the other is kept." },
      { n: "04", title: "Branch on edit", text: "Editing a sent message starts a branch with its own pager; the first branch stays." },
      { n: "05", title: "Ask for several at once", text: "The prompt box sets 1–4 versions for the next message; pick one, the rest stay." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person asks for other versions, steps between them, says which they prefer, branches by editing, and continues from the version on screen." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, versions are posted side by side; teammates say which they prefer, and the person who asked decides which is used." },
    ],
    spec: [{ t: "When " }, { t: "a person asks for another version, edits a message or asks for several at once", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "adds each version beside the others, labelled with how it was made, under a pager", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone in the channel", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to compare, pick one to continue from, branch, or say which they prefer", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person picks Retry, or a way to try again from its menu", "The agent offers two answers to compare", "The person edits a message they already sent", "The next message is set to make several versions", "A version is posted to a shared channel"] },
        { title: "What the agent does", text: "It adds each new version beside the earlier ones under a pager, labels each with how it was made and its length, shows an existing version instead of repeating a retry, keeps both answers in a comparison and marks the one preferred, starts a branch when a message is edited, makes as many versions as the prompt box asks for, and continues from the version on screen." },
        { title: "What the receiver can do", text: "Retry in a chosen way, step between versions, say which of two they prefer, edit a message and switch between branches, set how many versions the next message gets, pick an image and change the pick later, and, in a channel, say which version they prefer." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "People choose how to try again, which version to continue from, and how many to ask for; nothing they've seen is thrown away." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each version says how it was made and where it sits in the pager, so they're easy to tell apart." },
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
