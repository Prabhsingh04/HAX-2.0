import type { Live } from "../patterns/live";

// Contextual Resize's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from how ChatGPT opens canvas and Claude opens an artifact beside the chat when a
// reply turns into a long document, how Claude's artifact goes full screen or folds back into a card,
// how Codex shows its diff panel only while it matters, and how these split views drag to a new width,
// remember it, and become a full-screen view with Back on a narrow window. components/hax/v6/contextual-resize.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Offers a better layout when a reply turns into something long, like opening a document beside the chat, and remembers how the person likes it.",
    solves: [
      "A long document squeezed into a chat reply is hard to read while you keep talking. But a layout that jumps on its own is worse: the chat shrinks, the panel is too narrow, and nothing says why or how to put it back.",
      "Contextual Resize offers the change first and says why, as ChatGPT's canvas opens beside the chat. When the layout changes, a one-line reason comes with Undo. The person can drag the divider, pick 1/3, 1/2 or 2/3, go full width, or fold the panel into a card. The choice and the width are remembered.",
    ],
    steps: [
      { n: "01", title: "Notice the reply got long", text: "A proposal of about 1,100 words is hard to read in the chat." },
      { n: "02", title: "Offer the new layout", text: "Open it side by side? Say why, and let the person say no." },
      { n: "03", title: "Say why it changed", text: "One line above the panel, with Undo and Always do this." },
      { n: "04", title: "Hand over the size", text: "Drag the divider, use arrow keys, pick a size, full width or collapse." },
      { n: "05", title: "Remember the choice", text: "Next time, open long documents side by side at the same width." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person accepts or refuses the new layout, sizes it, and sets what happens next time." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Layouts are personal: a teammate opens a shared document in their own layout." },
    ],
    spec: [{ t: "When " }, { t: "a reply turns into a long document, or the window is too narrow for two panes", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "offers a layout change with its reason, or makes it as the person chose, with Undo", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person reading the reply", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a side panel, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to accept or refuse it, resize, go full width, collapse it, or undo", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A reply turns into a long document or code", "The person has opened similar replies side by side before", "The window is too narrow for two panes", "A panel is no longer needed"] },
        { title: "What the agent does", text: "It offers the change and says why, or makes it as the person chose, with a one-line reason and Undo. On a narrow window it opens full screen with Back. It remembers the width." },
        { title: "What the receiver can do", text: "Open side by side or keep it in the chat, undo, drag or key the divider, pick 1/3, 1/2 or 2/3, go full width, fold it into a card, and choose what happens next time." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The layout only changes when the person agrees or chose it before, and Undo puts it back." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "One line says why the screen changed, so it never feels random." },
    ],
    related: [
      { id: "shared-vision", name: "Shared Vision" },
      { id: "personalization", name: "Personalization" },
      { id: "controls", name: "Controls" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The offer under a long reply: what would change and why; nothing moves until picked -->
<div role="group" aria-label="Open the proposal side by side?">
  <p><strong>Open the proposal side by side?</strong> It's long, and you opened your last 3 long documents beside the chat.</p>
  <button type="button">Open side by side</button>
  <button type="button">Keep in chat</button>
</div>

<!-- The split: chat, a divider you can drag or key, and the panel -->
<div class="split">
  <div class="chat" style="width: 50%">…</div>
  <div role="separator" aria-orientation="vertical" aria-label="Resize the document panel"
       aria-controls="doc-panel" aria-valuemin="33" aria-valuemax="67" aria-valuenow="50"
       aria-valuetext="Document 1/2 of the window" tabindex="0"></div>
  <section id="doc-panel" aria-labelledby="doc-title" style="width: 50%">
    <header>
      <h3 id="doc-title">Northwind renewal proposal</h3>
      <button type="button" aria-haspopup="menu" aria-label="Panel width, 1/2">1/2</button> <!-- 1/3, 1/2, 2/3, Full width -->
      <button type="button" aria-pressed="false" aria-label="Full width"></button>
      <button type="button" aria-label="Collapse into the chat"></button>
    </header>
    <p>Opened beside the chat because the proposal is long.
      <button type="button">Undo</button>
      <button type="button">Always do this</button></p>
    …
  </section>
</div>

<!-- Divider keys: ← → 5%, Home 1/3, End 2/3, Enter next size. On a narrow window: full screen, with Back. -->`,
    },
  },
};
