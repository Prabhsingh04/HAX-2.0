import type { Live } from "../patterns/live";

// Reply's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how Claude, ChatGPT and Codex take follow-ups: select part of an answer and
// Reply (ChatGPT's "Ask ChatGPT", Claude's quote) puts it as a quote above the prompt box; Edit on
// your own message starts a new branch with a "‹ 2 / 2 ›" pager and keeps the old one; Codex takes a
// follow-up on the same task, and Claude Code queues a message typed while it works.
// components/hax/v6/reply.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets people refine an answer with follow-up messages: about one quoted part, by editing what they asked, or queued while the agent writes.",
    solves: [
      "Most answers are nearly right. Done badly, a follow-up about one sentence makes the agent rewrite everything. Fixing a typo in your question loses the old answer, and a message typed mid-answer is lost or cuts the agent off.",
      "Reply lets the person select a sentence and quote it above the prompt box. The agent changes only that part and says what changed. Editing a message starts a new branch with a pager, so nothing is lost. A message sent mid-answer waits and goes after.",
    ],
    steps: [
      { n: "01", title: "Select the part to ask about", text: "A Reply button appears above the selected sentence." },
      { n: "02", title: "Quote it above the prompt box", text: "The follow-up is about that part. × removes the quote." },
      { n: "03", title: "Change only that part", text: "The answer says what changed; the rest still stands." },
      { n: "04", title: "Edit a message as a new branch", text: "Cancel or Send, then a “‹ 2 / 2 ›” pager. The old branch is kept." },
      { n: "05", title: "Queue messages sent mid-answer", text: "They wait and go after, with Send now and ×." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person quotes a part, edits a message or queues a follow-up, and keeps every branch." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a shared thread a reply says who it's for, so only the agent or person mentioned answers." },
    ],
    spec: [{ t: "When " }, { t: "the person follows up on an answer, about one part or the whole", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "changes only what was asked about and says what changed", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or whoever a thread reply is for", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared thread and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to quote a part, edit a message, page between branches, or queue a message", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["One part of an answer needs work", "The question itself was off", "A thought comes while the agent is still writing", "A teammate asks about a post in a thread"] },
        { title: "What the agent does", text: "It answers about the quoted part only, says what changed and that the rest stands. An edited message gets a new answer on a new branch, and a queued message is answered after the current one." },
        { title: "What the receiver can do", text: "Quote a part or remove the quote, edit and cancel, page between branches, queue, send now or remove a message, and say who a thread reply is for." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person points at exactly what to change, and no branch or message is lost." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each refined answer says what changed, so the rest can be trusted as it was." },
    ],
    related: [
      { id: "regenerate", name: "Regenerate" },
      { id: "inline-action", name: "Inline Action" },
      { id: "branches", name: "Branches" },
      { id: "streaming", name: "Streaming" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- Select part of the answer: Reply appears above it -->
<p>… <mark>Offer 90 seats on a two-year term at 12% off …</mark> …</p>
<button type="button" aria-label="Reply to: Offer 90 seats on a two-year term at 12% off">Reply</button>

<!-- The quote above the prompt box, removable -->
<form>
  <div class="quote">
    <span class="sr-only">Replying to:</span> Offer 90 seats on a two-year term at 12% off …
    <button type="button" aria-label="Remove quote">×</button>
  </div>
  <label for="msg" class="sr-only">Message Atlas</label>
  <textarea id="msg">Could we go to 15% if they sign by 31 Jan?</textarea>
  <button type="submit" aria-label="Send">↑</button>
</form>

<!-- The answer changes only that part and says what changed -->
<p>Offer 90 seats on a two-year term at 15% off if they sign by 31 Jan. …</p>
<p><strong>What changed:</strong> the offer went from 12% to 15%. The rest of the answer still stands.</p>

<!-- An edited message: a new branch, the old one kept -->
<div role="group" aria-label="Versions of your message">
  <button type="button" aria-label="Previous version">‹</button>
  <span aria-label="Version 2 of 2">2 / 2</span>
  <button type="button" aria-label="Next version" disabled>›</button>
</div>

<!-- Sent while the agent writes: it waits and goes after -->
<div role="group" aria-label="Queued message">
  Queued · goes when Atlas finishes: Also mention the two open P1 tickets
  <button type="button">Send now</button>
  <button type="button" aria-label="Remove queued message">×</button>
</div>`,
    },
  },
};
