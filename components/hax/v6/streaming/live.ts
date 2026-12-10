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
    summary: "Shows an answer while it's being written, with Stop always at hand: words appear as they come, structured parts wait until they're whole, and stopping keeps what was written.",
    solves: [
      "Answers take seconds to minutes to write. Claude, ChatGPT and Codex show the words as they come and turn Send into Stop for as long as the agent is writing; Codex and Claude Code let you type the next message meanwhile and queue it. Done badly, people stare at a spinner, a table draws half its rows and then reshuffles, the page drags them down while they read, a screen reader reads out every word, and Stop throws away everything written so far.",
      "Streaming shows the text as it's written (a sentence at a time when the system asks for less motion) and keeps Stop in the message box. A table waits behind a labelled placeholder until every row is in. The page never scrolls on its own, and screen readers hear the answer once, when it's finished. Stop keeps the words so far and says how far it got, with Continue and Retry. A message typed while it writes waits in the box and goes when the answer ends. In a channel, everyone can watch it form, but the channel is notified once.",
    ],
    steps: [
      { n: "01", title: "Show words as they come", text: "Send becomes Stop while the agent writes; with less motion, a sentence at a time." },
      { n: "02", title: "Hold structured parts", text: "A table, chart or code block shows a labelled placeholder until it's whole." },
      { n: "03", title: "Let people keep reading", text: "No forced scrolling; screen readers hear the answer once, when it's finished." },
      { n: "04", title: "Keep what Stop leaves", text: "\"Stopped by you · 21 words\", with Continue and Retry; a retry keeps the stopped answer." },
      { n: "05", title: "Queue the next message", text: "Typed while it writes, it waits in the box and goes when the answer ends." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reads along, stops when they've seen enough or it's going wrong, and continues, retries or queues their next message." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel everyone sees the answer forming in the thread, and the channel is notified once, when it's finished." },
    ],
    spec: [{ t: "When " }, { t: "the agent starts writing an answer", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows the words as they're written, holds tables until they're whole and keeps Stop at hand", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone in the channel", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to read along, stop, continue, retry or queue their next message", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["An answer takes more than a moment to write", "The answer includes a table, chart or code", "The person types while the agent is writing", "The person stops the answer part-way", "The answer is written in a shared channel"] },
        { title: "What the agent does", text: "It shows the words as they're written (a sentence at a time with less motion), keeps Stop in the message box, holds structured parts behind a labelled placeholder until they're whole, never scrolls the page on its own, announces the answer once when finished, keeps the words so far when stopped and says how far it got, queues a message typed meanwhile, and notifies a channel once." },
        { title: "What the receiver can do", text: "Read along, stop, continue from where it stopped, retry (keeping the stopped answer), queue or remove a waiting message, and choose to see answers as they're written or when they're finished." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Stop is always at hand, keeps what was written, and the next message can wait its turn." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "People see the answer forming, a placeholder says what's coming, and a stopped answer says how far it got." },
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
