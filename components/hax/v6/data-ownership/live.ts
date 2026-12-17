import type { Live } from "../patterns/live";

// Data Ownership's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from ChatGPT's Data controls ("Improve the model for everyone", Export data, Delete
// all chats), Claude's "Help improve Claude" choice with how long data is kept under each answer, how a
// thumbs rating can send the conversation, and Team / Enterprise plans where training is off and the
// admin's policy is shown. components/hax/v6/data-ownership.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Gives people one plain place to decide if their chats train the model, and to export or delete everything they've shared.",
    solves: [
      "People can't tell if their chats train the model, how long they're kept, or how to get them back. The switch hides under vague words, a thumbs-down quietly sends the whole chat, and turning training off never says what it can't undo.",
      "Data Ownership keeps one dated switch that says what each side means and how long data is kept. Turning it off says what can't be undone. Export and Delete sit beside it. A rating asks before it includes the chat, No by default. Unlike Consent, it's the standing place, not a question per use.",
    ],
    steps: [
      { n: "01", title: "Show one switch, plainly", text: "What's used, what isn't, and how long it's kept under each side." },
      { n: "02", title: "Date the choice", text: "\"On since 3 Nov\", or who set it for the workspace." },
      { n: "03", title: "Say what can't be undone", text: "Turning it off can't pull chats back out of a trained model." },
      { n: "04", title: "Let people take it out", text: "Export with progress and a link; Delete all chats with a confirm." },
      { n: "05", title: "Ask before a rating shares", text: "A thumbs-down includes the chat only if the person ticks it." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person decides how their chats are used, and can export or delete them." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "In a shared channel, each person's choice covers only their own messages; an admin can set it for everyone." },
    ],
    spec: [{ t: "When " }, { t: "a person opens their data controls or rates a reply", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows the dated training choice in plain words, what each side keeps, and ways to export or delete", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person whose data it is, or everyone under a workspace policy", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to turn training on or off, export, delete, or choose what a rating sends", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person opens Data controls", "They turn training on or off", "They rate a reply", "They export or delete their chats", "A workspace admin sets a policy"] },
        { title: "What the agent does", text: "It shows one switch with both sides spelled out (used or not, kept 5 years or 30 days) and the date chosen. It warns what turning off can't undo, and never includes a chat in feedback unless asked." },
        { title: "What the receiver can do", text: "Turn training on or off, keep it on, export a copy and download it, delete all chats, include or leave out a chat when rating, or see who set a workspace policy." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person decides, takes their data out, or deletes it, whenever they like." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each side of the switch says what's used and how long it's kept." },
    ],
    related: [
      { id: "consent", name: "Consent" },
      { id: "incognito-mode", name: "Incognito Mode" },
      { id: "personalization", name: "Personalization" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- One switch, both sides spelled out, the choice dated -->
<label for="improve">Improve Atlas for everyone</label>
<button id="improve" role="switch" aria-checked="true" aria-describedby="improve-sides"></button>
<dl id="improve-sides">
  <dt>On</dt><dd>New and resumed chats may train future models, names and emails removed. Kept up to 5 years.</dd>
  <dt>Off</dt><dd>Chats aren't used for training. Deleted chats are erased within 30 days.</dd>
</dl>
<p>Your choice: On since 3 Nov.</p>

<!-- Turning it off says what it can't undo -->
<div role="group" aria-label="Turn off Improve Atlas">
  <p><strong>Turn it off?</strong> Chats already used to train a model can't be taken back out of it.</p>
  <button type="button">Turn off</button>
  <button type="button">Keep on</button>
</div>

<!-- A workspace policy: locked, with who set it -->
<p>Improve Atlas: Off. Set by Priya Shah (admin) for the Acme workspace on 2 Dec.</p>

<!-- A thumbs-down asks before it includes the chat; off by default -->
<input type="checkbox" id="include"> <label for="include">Include this conversation</label>`,
    },
  },
};
