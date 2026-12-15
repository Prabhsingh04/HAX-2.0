import type { Live } from "../patterns/live";

// Inline Action's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's canvas and Claude's artifacts show a small bar at a text
// selection ("Ask ChatGPT", quick edits), how Claude's chat quotes a selection into the prompt box,
// and how Codex and IDE agents open a prompt at the cursor (Cmd/Ctrl+K) and show the result as an
// in-place diff to accept or reject. components/hax/v6/inline-action.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Puts AI actions right at the selected text or the cursor, and shows the change in place to accept or discard.",
    solves: [
      "To change one sentence, people copy it into the chat, explain which part they mean, wait for a reply and paste the result back. Done badly, the agent rewrites the whole draft, and nobody can see what changed.",
      "Inline Action shows a small bar above the selected text: Improve, Shorten, Explain, Ask Atlas. Cmd/Ctrl+K opens a prompt at the cursor. The result shows in place as removed and added text, with Accept, Discard and Try again, then Undo. Only the highlighted text changes.",
    ],
    steps: [
      { n: "01", title: "Select text or place the cursor", text: "The bar appears above the selection; Cmd/Ctrl+K opens a prompt there." },
      { n: "02", title: "Pick an action or type an ask", text: "Improve, Shorten, Explain, or your own words." },
      { n: "03", title: "Show the change in place", text: "Removed and added text, only in the highlighted part." },
      { n: "04", title: "Accept, discard or try again", text: "Enter accepts, Esc discards, Try again gives another version." },
      { n: "05", title: "Keep Undo close", text: "Undo under the draft, or Cmd/Ctrl+Z." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person edits a part of the draft in place and decides what to keep." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A teammate's actions on a shared draft are private, and a suggested change waits for the owner." },
    ],
    spec: [{ t: "When " }, { t: "the person selects text or presses Cmd/Ctrl+K at the cursor", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "offers short actions right there and shows its change in place, limited to the highlighted text", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person editing, or a teammate reading a shared draft", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "a draft in chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to accept, discard, try again, undo, or ask in chat instead", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Text is selected in a draft", "Cmd/Ctrl+K is pressed at the cursor", "A teammate selects text in a shared draft"] },
        { title: "What the agent does", text: "It shows three or four short actions above the selection, or a one-line prompt at the cursor. It changes only the highlighted sentences, shows removed and added text in place, and answers Explain beside the text without changing it." },
        { title: "What the receiver can do", text: "Accept with Enter, discard with Esc, try again, undo with Cmd/Ctrl+Z, quote the text into the prompt box instead, choose which actions the bar shows, or have changes made straight away with Undo." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Only the highlighted text changes, and nothing is kept until the person accepts it." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Removed and added text sit side by side where the change happens." },
    ],
    related: [
      { id: "shared-vision", name: "Shared Vision" },
      { id: "transform", name: "Transform" },
      { id: "suggestions", name: "Suggestions" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The bar above the selected text -->
<p>Thanks for the call last week. <mark>Ahead of your renewal on 14 Feb, I wanted to reach out …</mark></p>
<div role="toolbar" aria-label="Atlas actions for the selected text">
  <button type="button">Improve</button>
  <button type="button">Shorten</button>
  <button type="button">Explain</button>
  <button type="button" aria-keyshortcuts="Meta+K Control+K">Ask Atlas</button>
  <button type="button" aria-haspopup="menu" aria-label="More actions">…</button>
</div>

<!-- The change in place: removed and added text, then Accept / Discard / Try again -->
<p>
  <del><span class="sr-only">Removed: </span>Ahead of your renewal on 14 Feb, I wanted to reach out …</del>
  <ins><span class="sr-only">Added: </span>Two options for your 14 Feb renewal:</ins>
</p>
<div role="group" aria-label="Atlas's change. Enter accepts, Escape discards." tabindex="-1">
  <span>Shortened: 31 → 7 words</span>
  <button type="button">Accept</button>
  <button type="button">Discard</button>
  <button type="button">Try again</button>
</div>

<!-- After Accept -->
<p>Shortened: 1 sentence changed. <button type="button" aria-keyshortcuts="Meta+Z Control+Z">Undo</button></p>`,
    },
  },
};
