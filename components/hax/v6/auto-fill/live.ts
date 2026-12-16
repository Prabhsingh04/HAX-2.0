import type { Live } from "../patterns/live";

// Auto-fill's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT agent and Claude in Chrome fill web forms in the person's tab and
// stop before anything sensitive or final, how Codex fills a config or PR description from the repo,
// and how browser autofill greys a suggested value in the field until it's picked. Each value is marked
// as the agent's with its source, unsure fields stay empty with a question, payment details and
// signatures are never filled, typed fields are never overwritten, and only the person saves.
// components/hax/v6/auto-fill.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Fills a form's fields from what the agent knows, each marked as a suggestion with its source, for the person to accept, edit or clear.",
    solves: [
      "Filling a form from a call or a thread is slow copy work. Done badly, an agent fills every field silently: a guessed date looks like a fact, a value someone typed is replaced, and the form is submitted before anyone checks it.",
      "Auto-fill puts each value in greyed and marked as the agent's, with its source on hover. The person accepts all, or accepts, edits or clears one. Unsure fields stay empty with a short question, typed fields and payment details are left alone, and nothing is saved until the person saves.",
    ],
    steps: [
      { n: "01", title: "Read the sources asked for", text: "The 3 Dec call, the Salesforce account, and emails if allowed." },
      { n: "02", title: "Fill only empty fields", text: "Greyed and marked as Atlas's, with the source on hover or focus." },
      { n: "03", title: "Ask where unsure", text: "Close date stays empty: 14 Feb or end of quarter?" },
      { n: "04", title: "Leave sensitive fields alone", text: "Payment details and signatures are never filled, and say so." },
      { n: "05", title: "Let the person save", text: "Accept all, or one by one, then Save. Atlas never submits." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reviews each suggested value and saves the form themselves." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates see only saved values, and who entered each one." },
    ],
    spec: [{ t: "When " }, { t: "the person asks the agent to fill a form from what it knows", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "puts in suggested values, each marked with its source, and asks where it isn't sure", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person filling the form", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "the form in their open tab, chat and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to accept, edit or clear each value, answer the question, then save", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person asks to fill an open form", "A record or config needs values from a call, thread or repo", "A source the person allows has the answer"] },
        { title: "What the agent does", text: "It fills only empty fields, greyed and marked as its suggestions, each with a source. It leaves unsure fields empty with a question, never fills payment details or signatures, and never saves or submits." },
        { title: "What the receiver can do", text: "Accept all, accept, edit or clear one value, pick an answer to the question, keep their own typed value or take the source's, add a source, and save." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing counts until the person accepts it, and only they save." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every value says it came from the agent, and from where." },
    ],
    related: [
      { id: "autocomplete", name: "Autocomplete" },
      { id: "structured-input", name: "Structured Input" },
      { id: "connectors", name: "Connectors" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- A field the agent filled: greyed until accepted, with its source -->
<label for="seats">Seats</label>
<input id="seats" value="90" data-suggested aria-describedby="seats-src">
<p id="seats-src" role="tooltip">Atlas's suggestion · From the 3 Dec call</p>
<button type="button" aria-label="Accept Seats: 90">✓</button>
<button type="button" aria-label="Clear Atlas's suggestion for Seats">✕</button>

<!-- A field the agent isn't sure of: empty, with a short question -->
<label for="close">Close date *</label>
<input id="close" required aria-describedby="close-q">
<div id="close-q">
  <p><strong>14 Feb or end of quarter?</strong> Dana mentioned both on the call.</p>
  <button type="button">14 Feb 2027</button>
  <button type="button">31 Mar 2027</button>
</div>

<!-- Sensitive: never filled, and says so -->
<label for="payment">Payment details</label>
<input id="payment" aria-describedby="payment-note">
<p id="payment-note">Atlas never fills payment details.</p>

<!-- Only the person saves -->
<p id="save-help">Accept or clear 6 suggestions and pick a close date to save.</p>
<button type="submit" disabled aria-describedby="save-help">Save</button>`,
    },
  },
};
