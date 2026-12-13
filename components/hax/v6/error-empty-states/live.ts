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
    summary: "Says, where it happened and in plain words, that something failed or that there's nothing to show, keeps whatever was already done, and offers one next step, with the technical code under Details.",
    solves: [
      "Agents fail in more ways than other software: a reply cuts off when the connection drops, a model is busy or a usage limit runs out, a connected app's sign-in expires, a task's environment is missing a tool, or a search simply finds nothing. Claude, ChatGPT and Codex show these in the thread: the partial reply stays with a red line and Retry, the limit says when it resets, the failed step names the tool, the failed task shows its log line. Done badly, a dialog says \"Something went wrong\" with a code, the half-written reply disappears, the typed message is lost, the answer quietly fills the gap the tool left, and an empty screen gives no idea what to do.",
      "Error & Empty States put each one where it happened: under the cut-off reply, on the failed step, above the prompt box, on the task. Each says what happened, what was kept (the partial text, the typed message, the files untouched), and one next step (Retry, Continue, Reconnect, another model, widen the search, open the environment's settings). The code is under Details, for reporting it. An empty chat greets and suggests; an empty search says what it looked through and how to widen it.",
    ],
    steps: [
      { n: "01", title: "Show it where it happened", text: "Under the reply, on the step, above the box or on the task, never in a dialog." },
      { n: "02", title: "Say what happened in plain words", text: "Network error, sign-in expired, limit until 3:00 PM, npm not installed." },
      { n: "03", title: "Keep what was done", text: "The partial reply, the typed message, the answer from the other sources." },
      { n: "04", title: "Offer one next step", text: "Retry or Continue, Reconnect, another model, widen the search, environment settings." },
      { n: "05", title: "Put the code under Details", text: "For reporting the problem; never the only thing shown." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what failed in their chat or task, keeps their work and picks the next step." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A scheduled post that fails says so in the channel; only the connection's owner can fix it, and others can ask them." },
    ],
    spec: [{ t: "When " }, { t: "a reply, tool, limit or task fails, or there's nothing to show", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "says what happened where it happened, keeps what was done and offers one next step", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or the channel a scheduled post was for", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a task, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to retry, continue, reconnect, switch model, widen the search or fix the environment", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A reply stops partway (network, overload, maximum length)", "A usage limit runs out", "A tool or connected app fails", "A task can't run in its environment", "A chat, a list or a search is empty"] },
        { title: "What the agent does", text: "It shows the state inline where it happened, says what happened in plain words, keeps the partial reply, the typed message and the rest of the answer, names what's missing instead of filling it, offers one next step, and keeps the code under Details. When it's busy, it says so and keeps the message to send again." },
        { title: "What the receiver can do", text: "Retry or continue a reply, reconnect a tool, send with another model or be reminded when the limit resets, widen a search, open the task's environment settings and retry, clear an empty search, ask a connection's owner to fix it, and choose whether details show." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing done is lost, and every state offers a next step the person chooses." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Plain words say what happened and what's missing; the code is there only for reporting." },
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
