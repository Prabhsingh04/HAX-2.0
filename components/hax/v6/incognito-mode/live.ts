import type { Live } from "../patterns/live";

// Incognito Mode's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from how ChatGPT's Temporary Chat and Claude's incognito chat work: a toggle at the
// top of a new chat; once on, the chat is clearly marked the whole time; it isn't in history, doesn't
// use or create memories and isn't used for training; it's kept up to 30 days for safety, then deleted;
// a workspace's retention policy still applies. An ongoing chat can't switch over, and connected apps
// ask again. components/hax/v6/incognito-mode.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets the person start a chat that isn't kept: no history, no memory, clearly marked, with one line saying what's stored and for how long.",
    solves: [
      "Some questions are private, like asking for a raise. Done badly, the chat lands in history, the agent remembers it, and nobody says what's still stored. Or the private mode looks like any other chat, so the person forgets they're in it.",
      "Incognito Mode is a toggle on a new chat, as in ChatGPT's Temporary Chat. Once on, a marker stays on the header and the prompt box, with a line saying what's kept and for how long. Memory is off and apps ask again. Leaving warns first, with Copy.",
    ],
    steps: [
      { n: "01", title: "Offer it on a new chat", text: "A toggle at the top. An ongoing chat can't switch over." },
      { n: "02", title: "Mark the chat clearly", text: "On the header and the prompt box, for the whole chat." },
      { n: "03", title: "Say what's kept", text: "Not in history, no memory. Kept 30 days for safety, then deleted." },
      { n: "04", title: "Leave memory and apps out", text: "Memories aren't used or saved. Connected apps ask again." },
      { n: "05", title: "Warn before it's gone", text: "\"This chat won't be saved\", with Copy. Then it's not in History." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person chooses a chat that isn't kept and always sees that it's on." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A workspace admin sets retention, and members see in each incognito chat that it applies." },
    ],
    spec: [{ t: "When " }, { t: "the person turns on Incognito for a new chat", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "keeps the chat out of history and memory, marks it the whole time and says what's stored", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person in the chat, under any workspace policy", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, workspace data controls and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to chat, allow an app for this chat only, copy what they need, and leave", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person turns on Incognito for a new chat", "They try it on an ongoing chat (they're told to start a new one)", "A connected app is needed", "They leave the chat"] },
        { title: "What the agent does", text: "It keeps the chat out of history, doesn't use or save memories, and asks again before using apps. A marker and one line about storage stay visible. A workspace's retention policy is named, not hidden." },
        { title: "What the receiver can do", text: "Turn it on before the first message, allow an app for this chat only, copy the chat, leave or stay, and set the leave warning and app access in Settings." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person decides, before the first message, whether a chat is kept." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The marker and the storage line never leave, so nobody forgets which chat they're in." },
    ],
    related: [
      { id: "data-ownership", name: "Data Ownership" },
      { id: "personalization", name: "Personalization" },
      { id: "disclosure", name: "Disclosure" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- On a new chat only: the toggle -->
<button type="button" aria-pressed="true">Incognito on</button>

<!-- Once on: a marker on the header and the prompt box, and one line about storage -->
<header><span class="marker">Incognito chat</span></header>
<form aria-label="Message Atlas, incognito">
  <span class="marker">Incognito · memory off</span>
  <textarea placeholder="Ask anything. This chat won't be saved."></textarea>
</form>
<p>Not in your history, no memory, not used for training. Kept 30 days for safety, then deleted.</p>
<!-- In a workspace: "Acme's retention policy still applies: chats are kept 1 year." -->

<!-- A connected app asks again -->
<div role="group" aria-label="Allow Google Drive?">
  <p>Allow Atlas to read Google Drive in this chat?</p>
  <button type="button">Allow for this chat</button>
  <button type="button">Don't allow</button>
</div>

<!-- Leaving -->
<div role="dialog" aria-label="Leave incognito chat">
  <p><strong>This chat won't be saved.</strong> Once you leave, it's gone from your history. Copy anything you need first.</p>
  <button type="button">Copy chat</button>
  <button type="button">Leave chat</button>
  <button type="button">Stay</button>
</div>`,
    },
  },
};
