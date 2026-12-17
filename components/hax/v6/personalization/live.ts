import type { Live } from "../patterns/live";

// Personalization's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from how ChatGPT's memory ("Memory updated", Manage memories), Claude's memory
// suggestions and Codex's AGENTS.md rule after a repeated correction learn a preference from use and
// ask before keeping it. components/hax/v6/personalization.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Notices a habit, such as asking for tables again and again, and offers to make it a preference. Nothing changes until the person says yes.",
    solves: [
      "People repeat the same request in chat after chat: put it in a table, use British spelling. Done badly, the agent either never learns, or quietly changes its replies on a guess and the person can't tell why or turn it off.",
      "Personalization offers once, in the chat, after a clear habit. It says why, with links to the chats, and shows the rule it would add. Yes, Not now or Don't suggest this. Every saved preference is listed in Settings, where it can be edited, turned off or deleted. Unlike Saved Styles, the agent proposes it.",
    ],
    steps: [
      { n: "01", title: "Notice a habit", text: "Maya asked for a table three times this week." },
      { n: "02", title: "Offer it once, in the chat", text: "Show numbers as a table by default? With Why? and the rule." },
      { n: "03", title: "Wait for an answer", text: "Yes, Not now or Don't suggest this. Nothing applies before Yes." },
      { n: "04", title: "Confirm with Undo", text: "Preference saved, with Undo and Manage." },
      { n: "05", title: "Say when it's used", text: "The next table says it came from her preferences." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person decides what the agent keeps, and can change it any time." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel only its owner can set a default, and personal preferences aren't used." },
    ],
    spec: [{ t: "When " }, { t: "the person repeats the same request across chats", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "offers once to keep it as a preference, says why and waits for a yes", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person whose habit it is, or a channel's owner", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to accept, decline, stop the suggestion, undo, or edit, turn off or delete it later", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The same request comes up in three chats", "The person corrects the same thing twice", "A channel keeps asking for the same format"] },
        { title: "What the agent does", text: "It offers once, under the answer. It links the chats it learned from and shows the rule it would add. After a yes it confirms with Undo, and later replies say when a preference shaped them." },
        { title: "What the receiver can do", text: "Say yes, not now or don't suggest this. Undo it. Skip it for one reply. In Settings, edit, turn off or delete each preference, or stop suggestions altogether." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing about the agent changes until the person says yes, and every change can be undone." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each preference shows where it came from and when it was used." },
    ],
    related: [
      { id: "saved-styles", name: "Saved Styles" },
      { id: "proactive-suggestions", name: "Proactive Suggestions" },
      { id: "data-ownership", name: "Data Ownership" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The offer, once, under the answer: why, what would change, and the choice -->
<div class="offer" role="group" aria-label="Suggested preference">
  <p><strong>Show numbers as a table by default?</strong></p>
  <p>You've asked for a table 3 times this week.
    <button type="button" aria-haspopup="dialog">Why?</button></p> <!-- links to the 3 chats -->
  <code>+ Show numbers as a table when a reply has three or more</code>
  <button type="button">Yes, use tables</button>
  <button type="button">Not now</button>
  <button type="button">Don't suggest this</button>
</div>

<!-- After Yes -->
<p role="status">Preference saved. Numbers show as a table from now on.
  <button type="button">Undo</button> <a href="/settings/personalization">Manage</a></p>

<!-- Settings: each learned preference, where it came from, on/off, edit and delete -->
<li>
  <span>Show numbers as a table when a reply has three or more</span>
  <span>Suggested after 3 chats · 15 to 17 Dec</span>
  <button role="switch" aria-checked="true" aria-label="Use: Show numbers as a table"></button>
  <button type="button" aria-haspopup="menu" aria-label="More">…</button> <!-- Edit, Delete -->
</li>`,
    },
  },
};
