import type { Live } from "../patterns/live";

// Streaming's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 10 Dec from how Claude, ChatGPT and Codex show an answer while it's written: words as they
// come, Send turned into Stop, structured parts held until whole, a stopped answer kept with Continue and
// Retry, and messages typed meanwhile queued (Codex, Claude Code). components/hax/v6/streaming.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Shows an answer while it's being written, with Stop always at hand. Stopping keeps what was written.",
    solves: [
      "Answers can take a minute to write. Done badly, people stare at a spinner, a table draws half its rows and reshuffles, the page scrolls away while they read, and Stop throws away everything so far.",
      "Streaming shows the words as they come and turns Send into Stop. A table waits behind a placeholder until every row is in. The page never scrolls on its own, and screen readers hear the answer once, when it's done. Stop keeps the words so far, with Continue and Retry. A message typed meanwhile waits and goes when the answer ends.",
    ],
    steps: [
      { n: "01", title: "Show words as they come", text: "Send becomes Stop while the agent writes." },
      { n: "02", title: "Hold tables and charts", text: "A labelled placeholder shows until the part is whole." },
      { n: "03", title: "Let people keep reading", text: "No forced scrolling. Screen readers hear the answer once, when it's done." },
      { n: "04", title: "Keep what Stop leaves", text: "\"Stopped by you · 21 words\", with Continue and Retry." },
      { n: "05", title: "Queue the next message", text: "Typed while it writes, it goes when the answer ends." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reads along, stops it, and continues, retries or queues a message." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Everyone in the channel sees it form, and the channel is notified once." },
    ],
    spec: [{ t: "When " }, { t: "the agent starts writing an answer", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows the words as they come and keeps Stop at hand", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone in the channel", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to read along, stop, continue, retry or queue their next message", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["An answer takes a while to write", "It includes a table, chart or code", "The person types while it writes", "The person stops it part-way", "It's written in a shared channel"] },
        { title: "What the agent does", text: "It shows words as they come, keeps Stop in the prompt box, holds tables behind a placeholder, never scrolls the page, keeps the words so far when stopped, and queues a message typed meanwhile." },
        { title: "What the receiver can do", text: "Read along, stop, continue, retry (keeping the stopped answer), remove a queued message, and choose to see answers as they come or when done." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Stop is always at hand and keeps what was written." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "People see the answer forming and know what's still coming." },
    ],
    related: [
      { id: "processing-steps", name: "Processing Steps" },
      { id: "controls", name: "Controls" },
      { id: "stream-of-thought", name: "Stream of Thought" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The answer forming: announced once when finished (aria-busy while it writes), never per word -->
<article aria-label="Atlas's answer" aria-busy="true">
  <p>Q1 churn risk sits mostly in three accounts, together worth €410k a year.</p>
  <p>Northwind and Bluefin have each cut active seats<span class="caret" aria-hidden="true"></span></p>
  <!-- A table waits until every row is in -->
  <div class="placeholder">Building the table… It appears when all 3 rows are complete.</div>
</article>

<!-- Send becomes Stop while it writes; a message typed meanwhile waits -->
<form class="composer">
  <p class="queued">Sends when Atlas finishes: Also draft a note to Dana <button type="button" aria-label="Don't send this message">×</button></p>
  <textarea aria-label="Message Atlas"></textarea>
  <button type="button" aria-label="Stop writing">■</button>
</form>

<!-- After Stop: what was kept, and what you can do -->
<p>Stopped by you · 21 words</p>
<button type="button">Continue</button> <button type="button">Retry</button>`,
    },
  },
};
