import type { Live } from "../patterns/live";

// Verification's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 14 Dec from how Claude, ChatGPT and Codex stop at one step that can't be taken back and ask
// in the thread: ChatGPT agent's "Confirm before I send" card with the recipient, subject and text;
// Claude's tool-permission prompt (Allow once, Always allow for this chat, Deny); Claude Code's and
// Codex's "Run this command?" with the exact command, Edit and Reject; and the result recorded after,
// with "Sent · Undo" where there's an undo window and a plain "can't be undone" where there isn't.
// components/hax/v6/verification.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Before a step that can't be taken back, the agent shows exactly what will happen and waits for Confirm, Edit or Cancel.",
    solves: [
      "A few agent steps can't be reversed, like a sent email or seats removed from a plan. Done badly, the agent asks \"Are you sure?\" with no detail, or asks so often that people click Yes without reading. Nothing says whether it can be undone.",
      "Verification stops at that step with one card in the thread. It shows the exact email, request or command, says plainly whether it can be undone, and offers Edit, Confirm and Cancel. Afterwards the card records what happened: \"Sent · Undo (10s)\" or \"Can't be undone\". Settings say which actions always ask.",
    ],
    steps: [
      { n: "01", title: "Stop at the step", text: "Do the work up to it, then wait on a card in the thread." },
      { n: "02", title: "Show exactly what will happen", text: "The recipient and text, the tool's request, or the exact command." },
      { n: "03", title: "Say whether it can be undone", text: "\"Undo for 10 seconds after sending\", or \"This can't be undone\"." },
      { n: "04", title: "Let the person change or decide", text: "Edit, then Confirm (once or always) or Cancel. Typing a message cancels too." },
      { n: "05", title: "Record the result", text: "The card shows what happened, with Undo while it's open." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "Atlas stops before sending, billing changes or releases, and Maya confirms, edits or cancels." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "The team sees what Atlas is waiting on, but only Maya can confirm it." },
    ],
    spec: [{ t: "When " }, { t: "the agent reaches a step that can't be taken back, like sending, paying or deleting", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "stops and shows the exact payload and whether it can be undone", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked for the work", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to confirm once or always, edit, cancel, or undo while they can", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Sending an email or message outside the team", "Changing billing, seats or payments", "Deleting data or revoking access", "A command that publishes, deploys or overwrites", "Any action set to always ask"] },
        { title: "What the agent does", text: "It does the work up to the step, then shows one card with the full payload and whether it can be undone. On Confirm it acts on exactly what the card shows, then records the result." },
        { title: "What the receiver can do", text: "Read the full payload, edit it, confirm once or always for this chat or repo, cancel, type what to do instead, undo within the window, and choose which actions always ask." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing irreversible happens until the person confirms exactly what they saw." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The card says in plain words whether it can be undone." },
    ],
    related: [
      { id: "controls", name: "Controls" },
      { id: "consent", name: "Consent" },
      { id: "error-empty-states", name: "Error & Empty States" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The confirm card, in the thread at the step: the full payload, then the decision -->
<section role="group" aria-labelledby="vc-title">
  <h3 id="vc-title">Confirm before I send</h3>
  <dl>
    <dt>To</dt><dd>Dana Ortiz &lt;dana.ortiz@northwind.com&gt;</dd>
    <dt>Subject</dt><dd>Northwind's renewal: two options before 14 Feb</dd>
  </dl>
  <div class="payload">Hi Dana, thanks for the call last week. …</div>
  <p class="undo-note">You can undo for 10 seconds after it's sent. After that it can't be unsent.</p>
  <button type="button">Send</button>
  <button type="button">Edit</button>
  <button type="button">Cancel</button>
</section>

<!-- A tool call that can't be undone: say so on the card -->
<section role="group" aria-label="Allow Atlas to use Stripe?">
  <p>update_subscription · Northwind Ltd · Seats 120 → 90</p>
  <p class="warn">This can't be undone. The 30 people removed lose access today.</p>
  <button type="button">Allow once</button>
  <button type="button">Always allow for this chat</button>
  <button type="button">Deny</button>
</section>

<!-- After confirming: the record, with Undo while the window is open -->
<div role="group" aria-label="Result">
  <p><strong>Sent</strong> to Dana Ortiz · 14:06</p>
  <button type="button">Undo (9s)</button>
</div>
<p role="status" class="sr-only">Sent to Dana Ortiz. Undo is open for 10 seconds.</p>`,
    },
  },
};
