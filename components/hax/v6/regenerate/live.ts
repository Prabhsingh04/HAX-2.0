import type { Live } from "../patterns/live";

// Regenerate's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how Claude, ChatGPT and Codex ask again from the same prompt: ChatGPT's "Try
// again" menu (Try again, Add details, More concise, Switch model), Claude's Retry "with no changes" or
// with another model, both writing the new attempt live with Stop and keeping every attempt behind a
// "‹ 2 / 3 ›" pager; ChatGPT's "Which response do you prefer?"; and Codex re-running a task to compare
// attempts. components/hax/v6/regenerate.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Asks for another answer to the same prompt, as is or with one change, and keeps every attempt to page through.",
    solves: [
      "A first answer can miss: too long, the wrong tone, or just not quite right. Done badly, asking again means retyping the prompt, the new answer replaces the old one, and nothing says what was different this time.",
      "Regenerate puts Retry under the answer. It tries again with no changes, and its arrow offers more concise, add details or another model. The new attempt is written live with Stop. Every attempt stays behind a “‹ 2 / 3 ›” pager, labelled with what changed. The one on screen is what the chat continues from.",
    ],
    steps: [
      { n: "01", title: "Put Retry under the answer", text: "One click tries again with no changes. It is always allowed." },
      { n: "02", title: "Offer one change", text: "The arrow opens: more concise, add details, or another model." },
      { n: "03", title: "Write it live, with Stop", text: "A stopped attempt is kept as it is." },
      { n: "04", title: "Keep every attempt", text: "A “‹ 2 / 3 ›” pager, each labelled with what changed." },
      { n: "05", title: "Continue from the one on screen", text: "The next message builds on that version, and stays with it." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person asks again, pages through attempts and picks the one to continue from." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a shared channel everyone sees every version, but only the person who asked can regenerate." },
    ],
    spec: [{ t: "When " }, { t: "the person wants another answer to the same prompt", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "writes a new attempt, as is or with one change, and keeps every earlier one", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone reading the same thread", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to stop it, page between attempts, pick a preferred one and continue", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The answer misses the mark", "It's too long or too thin", "Another model might do better", "The person just wants another take"] },
        { title: "What the agent does", text: "It reuses the same prompt, writes the new attempt live with Stop, labels it with what changed, and adds it to the pager. No attempt is ever replaced or deleted, a stopped one included." },
        { title: "What the receiver can do", text: "Try again as is, make it more concise, add details, switch model, stop it, page between versions, pick between two side by side, and continue from the one on screen." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person decides when to ask again and which version the chat builds on." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each version says what changed, so attempts are easy to tell apart." },
    ],
    related: [
      { id: "variations", name: "Variations" },
      { id: "reply", name: "Reply" },
      { id: "model-selection", name: "Model Selection" },
      { id: "streaming", name: "Streaming" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The answer on screen, labelled with what changed -->
<section aria-label="Atlas's answer, version 3 of 3">
  <p>Version 3 · More concise · Atlas Pro</p>
  <p>Northwind will likely renew at 90 seats (from 120) for two years. …</p>

  <!-- Retry: the main half tries again with no changes; the arrow offers one change -->
  <button type="button" aria-label="Retry with no changes">Retry</button>
  <button type="button" aria-haspopup="menu" aria-label="More ways to retry">▾</button>
  <!-- menu: Try again · More concise · Add details · Switch model: Atlas Lite, Atlas Max -->

  <!-- Every attempt kept -->
  <div role="group" aria-label="Versions">
    <button type="button" aria-label="Previous version">‹</button>
    <span aria-label="Version 3 of 3">3 / 3</span>
    <button type="button" aria-label="Next version" disabled>›</button>
  </div>
</section>

<!-- While a new attempt is written, Send becomes Stop -->
<button type="button" aria-label="Stop">■</button>

<!-- Now and then: two at once; both are kept -->
<section aria-label="Which response do you prefer?">
  <button type="button">I prefer this response</button> <!-- Response 1 -->
  <button type="button">I prefer this response</button> <!-- Response 2 -->
  <button type="button">Skip</button>
</section>`,
    },
  },
};
