import type { Live } from "../patterns/live";

// Error & Empty States' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 13 Dec from how Claude, ChatGPT and Codex show failures and empty views inside the
// conversation: a cut-off reply kept with a red "Network error" line and Retry (Claude adds Continue
// at the maximum length), the usage limit with its reset time and the message kept, a failed tool
// step with Reconnect, Codex's failed task with its log line, Retry and environment settings, and new
// chats, empty searches and no-result answers that say what to try next. components/hax/v6/error-empty-states.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Says in plain words, right where it happened, that something failed or there's nothing to show. It keeps what was done and offers one next step.",
    solves: [
      "Agents fail in many ways: a reply cuts off, a usage limit runs out, an app's sign-in expires, a task's setup is missing a tool, or a search finds nothing. Done badly, a dialog says \"Something went wrong\", the half-written reply and typed message are lost, and an empty screen gives no hint what to do.",
      "Error & Empty States show each one where it happened: under the reply, on the step, above the prompt box or on the task. Each says what happened, what was kept, and one next step, such as Retry, Continue or Reconnect. The error code sits under Details. An empty view says what to try next.",
    ],
    steps: [
      { n: "01", title: "Show it where it happened", text: "Under the reply, on the step or on the task, never in a dialog." },
      { n: "02", title: "Say it in plain words", text: "Network error, sign-in expired, limit until 3:00 PM, npm not installed." },
      { n: "03", title: "Keep what was done", text: "The partial reply, the typed message, the rest of the answer." },
      { n: "04", title: "Offer one next step", text: "Retry, Continue, Reconnect, another model, or widen the search." },
      { n: "05", title: "Put the code under Details", text: "For reporting the problem, never the only thing shown." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what failed, keeps their work and picks the next step." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A failed scheduled post says so in the channel, and others can ask the connection's owner to fix it." },
    ],
    spec: [{ t: "When " }, { t: "a reply, tool, limit or task fails, or there's nothing to show", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "says what happened where it happened and offers one next step", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or the channel a scheduled post was for", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a task, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to retry, continue, reconnect, switch model or widen the search", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A reply stops partway", "A usage limit runs out", "A tool or connected app fails", "A task can't run in its setup", "A chat, list or search is empty"] },
        { title: "What the agent does", text: "It shows the state where it happened, in plain words. It keeps the partial reply and the typed message, names what's missing instead of filling the gap, offers one next step, and keeps the code under Details." },
        { title: "What the receiver can do", text: "Retry or continue, reconnect a tool, try another model or get a reminder when the limit resets, widen a search, fix the task's settings, or ask a connection's owner for help." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing done is lost, and the person picks the next step." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Plain words say what happened, and the code is only for reporting." },
    ],
    related: [
      { id: "controls", name: "Controls" },
      { id: "regenerate", name: "Regenerate" },
      { id: "connectors", name: "Connectors" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- A reply cut off partway: the text is kept, the error sits under it -->
<p>Hi Dana, thanks for the call last week. Ahead of your renewal, here are two ways we could …</p>
<div class="error" role="group" aria-label="Network error">
  <p><strong>Network error.</strong> The reply stopped partway because the connection dropped. What came through is kept above.</p>
  <button type="button">Retry</button>
  <button type="button">Continue</button>
  <button type="button" aria-expanded="false">Details</button> <!-- ERR_NETWORK_CHANGED · req_8f2c41 -->
</div>

<!-- A failed tool step: which tool, why, and Reconnect; the answer names the gap -->
<li><span class="failed">Couldn't reach Google Drive</span> · pricing-2027.xlsx
  <button type="button" aria-haspopup="dialog">Reconnect</button></li>
<p>I couldn't open the pricing sheet, so I've left the offer out rather than guess one.</p>

<!-- The usage limit: when it resets, the message kept in the box -->
<div role="group" aria-label="Limit reached">
  <p><strong>You've reached your Atlas Pro limit.</strong> It resets at 3:00 PM. Your message is kept in the box.</p>
  <button type="button">Send with Atlas Lite</button>
</div>

<!-- An empty search -->
<p role="status">No chats match "renewl"</p>
<button type="button">Clear search</button>`,
    },
  },
};
