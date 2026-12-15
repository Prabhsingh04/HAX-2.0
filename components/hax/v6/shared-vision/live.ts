import type { Live } from "../patterns/live";

// Shared Vision's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 14 Dec from how Claude, ChatGPT and Codex keep the conversation and the work on screen
// together: Claude's artifacts beside the chat (a "v3 ▾" version picker, Code / Preview, a card in each
// reply that opens the version it made), ChatGPT's canvas (select text and ask about just that, edits
// highlighted, version arrows and restore, a shortcuts menu) and Codex's chat with the diff beside it.
// components/hax/v6/shared-vision.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Keeps the chat and the work side by side. A selection in the work scopes the next message, and every edit is a linked version.",
    solves: [
      "When an agent writes something long in the chat, each change adds a new copy further down. The person scrolls between versions, can't point at the one sentence to change, and the agent rewrites the whole thing to fix a line.",
      "Shared Vision puts the work in a canvas beside the chat, as Claude's artifacts and ChatGPT's canvas do. Selecting text offers Ask Atlas, so the next message changes only that part. Each edit is a new version that shows what changed, linked from the reply that made it. Old versions can be viewed or restored.",
    ],
    steps: [
      { n: "01", title: "Put the work beside the chat", text: "The canvas is the larger pane, and the chat stays readable." },
      { n: "02", title: "Let a selection scope the message", text: "Select text, Ask Atlas, and only that part changes." },
      { n: "03", title: "Show each edit in the canvas", text: "Removed and added text, in Preview or as a diff in Code." },
      { n: "04", title: "Link each version from the chat", text: "Each reply carries a card, and arrows step back through versions." },
      { n: "05", title: "Close and open without losing anything", text: "The chat keeps the cards. Restoring an old version adds a new one." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "One person and their agent see the chat and the work together, and point at the part to change." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "The canvas can be shared read-only without the chat, and others copy it to edit." },
    ],
    spec: [{ t: "When " }, { t: "the agent writes or edits something longer than a reply", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows it in a canvas beside the chat, each edit a linked version", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person working on it", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat with a canvas, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to select a part and ask, step through or restore versions, or close the canvas", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The agent drafts a document, email or code", "The person selects a part and asks about it", "The agent edits it", "The person looks at an earlier version", "The person closes or opens the canvas"] },
        { title: "What the agent does", text: "It opens the work in a canvas beside the chat. With a selection, it changes only that part. Every edit is a new version that shows what changed, linked from its reply. Restoring keeps every version." },
        { title: "What the receiver can do", text: "Select text and Ask Atlas, switch between Preview and Code, show or hide changes, step through and restore versions, close and reopen the canvas, and share it without the chat." },
      ],
    },
    principles: [
      { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Both look at the same work and point at the same part." },
      { role: "Also supports", name: "Control", slug: "control", why: "A selection limits what changes, and any version can be restored." },
    ],
    related: [
      { id: "co-editing-surface", name: "Co-Editing Surface" },
      { id: "inline-action", name: "Inline Action" },
      { id: "preview-output", name: "Preview Output" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The chat as a column, the canvas as the larger pane beside it -->
<div class="split">
  <section aria-label="Conversation">
    <p>Changed only the second option, as you asked. The rest is as it was.</p>
    <!-- each reply links to the version it made -->
    <button type="button" aria-pressed="true">Northwind renewal email · v2 · Changed the second option</button>

    <form>
      <!-- the selection from the canvas scopes the next message -->
      <span class="quote">2. Move to 90 seats on a two-year term, at 12% off.
        <button type="button" aria-label="Remove the selection">×</button></span>
      <label for="msg" class="sr-only">Ask Atlas about the selected second option</label>
      <textarea id="msg" placeholder="Ask about the selection"></textarea>
      <button type="submit" aria-label="Send">↑</button>
    </form>
  </section>

  <section aria-labelledby="canvas-title">
    <h3 id="canvas-title" tabindex="-1">Northwind renewal email</h3>
    <div role="group" aria-label="Show as">
      <button type="button" aria-pressed="true">Preview</button>
      <button type="button" aria-pressed="false">Code</button>
    </div>
    <div role="document">
      <p><del>2. Move to 90 seats on a two-year term, at 12% off.</del>
         <ins>2. Move to 90 seats on a two-year term at 12% off: €158k a year, fixed for both years.</ins></p>
    </div>
    <button type="button" aria-label="Previous version">‹</button>
    <button type="button" aria-haspopup="menu">v2</button>
    <button type="button" aria-pressed="true">Show changes</button>
    <button type="button" aria-label="Close the canvas">×</button>
  </section>
</div>`,
    },
  },
};
