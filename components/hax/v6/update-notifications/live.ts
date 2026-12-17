import type { Live } from "../patterns/live";

// Update Notifications' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from how ChatGPT announces a new default model in a short banner and dates a model's
// retirement, how Claude shows "New" announcements and the model under an answer, and how Codex's CLI
// prints one "update available" line with its changelog. The notice shows the first time a change
// matters, never mid-answer; changes that need action look different and stay until done; every
// notice is kept in What's new. components/hax/v6/update-notifications.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Tells people, the first time it matters, that a model, feature or behaviour changed, what it means for them, and what they can do.",
    solves: [
      "When the model behind an assistant changes, answers get longer or behave differently and nobody says why. People think it's broken. A feature can disappear with their data in it, and the only warning was a popup they closed.",
      "Update Notifications put a short notice at the top of the chat the first time a change matters, never mid-answer. It says what changed and what you can do, like keeping the old model until it retires. Changes that need action look different and stay until done. What's new keeps every notice with its date.",
    ],
    steps: [
      { n: "01", title: "Wait until it matters", text: "The first message after the change, once the answer is finished." },
      { n: "02", title: "Say what changed, briefly", text: "One line, with What changed for the details." },
      { n: "03", title: "Say what you can do", text: "Keep Atlas Pro 1 until 31 Jan, or dismiss." },
      { n: "04", title: "Label the first new answer", text: "Atlas Pro 2 · New model, once, under the answer." },
      { n: "05", title: "Keep it in What's new", text: "Every notice with its date. Action-needed ones stay until done." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person learns what changed in their own chat and decides what to do." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "The team channel gets one summary post, with who made the change and who has seen it." },
    ],
    spec: [{ t: "When " }, { t: "a model, feature or behaviour changes in a way that affects the person", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows a short, dated notice the first time it matters, and keeps it in What's new", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "each person it affects, and the team channel once", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to read what changed, keep the old way for now, act on it or dismiss it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The default model changes", "An older model is about to retire", "A feature is added or removed", "A data or privacy policy changes", "A new app or CLI version is out"] },
        { title: "What the agent does", text: "It waits until the answer is done, then shows one short notice with its date. It labels the first answer from a new model once. Changes that need action look different, have no Dismiss, and are emailed too." },
        { title: "What the receiver can do", text: "Open What changed, keep the old model until it retires, dismiss a minor notice, act on an urgent one or be reminded tomorrow, and read every notice again in What's new." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "People know why Atlas behaves differently, in one line, when it matters." },
      { role: "Also supports", name: "Control", slug: "control", why: "People can keep the old way for a while, and nothing urgent is lost to a closed popup." },
    ],
    related: [
      { id: "model-management", name: "Model Management" },
      { id: "model-selection", name: "Model Selection" },
      { id: "nudges", name: "Nudges" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- A minor change: at the top of the chat, after the answer is done, with Dismiss -->
<section aria-labelledby="upd-t">
  <p><strong id="upd-t">Atlas now uses Atlas Pro 2.</strong> Answers may be longer, and it reads files faster.</p>
  <button type="button" aria-expanded="false" aria-controls="upd-c">What changed</button>
  <ul id="upd-c" hidden>
    <li>Answers are about 20% longer. Say "shorter" any time.</li>
    <li>Atlas Pro 1 stays in the model menu until 31 Jan.</li>
  </ul>
  <button type="button">Keep Atlas Pro 1 until 31 Jan</button>
  <button type="button" aria-label="Dismiss update">×</button>
</section>

<!-- The first answer from the new model, labelled once -->
<p class="model-label">Atlas Pro 2 <span class="badge">New model</span></p>

<!-- A change that needs action: different look, no Dismiss until it's done -->
<section class="urgent" aria-labelledby="urg-t">
  <p><strong id="urg-t">Atlas Notes closes on 31 Jan</strong> <span class="badge">Action needed</span></p>
  <p>Your 14 notes will be deleted then, unless you move them.</p>
  <button type="button">Move 14 notes to Projects</button>
  <button type="button">Remind me tomorrow</button>
</section>`,
    },
  },
};
