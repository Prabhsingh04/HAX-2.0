import type { Live } from "../patterns/live";

// Saved Styles' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from Claude's style menu (Normal, Concise, Formal, Explanatory, and Create & edit
// styles from a writing sample, previewed and edited before saving), ChatGPT's custom instructions and
// personality presets, and Codex's AGENTS.md conventions applied to every task. A style is drawn from
// the person's own writing as plain rules, stays on in the prompt box, marks every answer it shaped,
// and can be shared with a team that can use it but not edit it. components/hax/v6/saved-styles.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Keeps the way a person likes to write as a named style, and applies it to every answer until they change it.",
    solves: [
      "Without saved styles, people repeat the same instructions in every chat: keep it short, no exclamation marks, sign off \"Best, Maya\". They forget one, the email sounds wrong, and nobody can tell which instructions shaped an answer.",
      "Saved Styles draws a style from the person's own writing as plain rules they can read and edit, with a before and after on a sample. The style menu in the prompt box keeps it on. Every answer says which style it used. Unlike Restyle, it changes every new answer, not one finished text.",
    ],
    steps: [
      { n: "01", title: "Add samples", text: "Paste or upload two or three emails you wrote." },
      { n: "02", title: "Draft plain rules", text: "Lead with the decision, short paragraphs, sign off \"Best, Maya\"." },
      { n: "03", title: "Preview, edit, save", text: "Before and after on a sample, updated as rules change." },
      { n: "04", title: "Keep it on", text: "Picked in the prompt box. Each answer says \"Style: Maya's client emails\"." },
      { n: "05", title: "Adjust or share", text: "Rename, make default, skip once, or share with the team." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person makes a style from their writing and Atlas applies it to every answer." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates can use a shared style or copy it, but only its owner edits it." },
    ],
    spec: [{ t: "When " }, { t: "someone saves a way of writing they want reused", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "drafts it as plain rules, applies it to every answer and says which style each answer used", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who made it, and teammates it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "the prompt box's style menu, a team's styles and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to edit rules, switch styles, skip it once, make it default or share it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person creates a style from their writing", "A saved or built-in style is picked in the prompt box", "A style is the default for new chats", "A teammate shares a style"] },
        { title: "What the agent does", text: "It turns samples into short rules, each saying where it saw it, and previews them on a sample. It applies the active style to every answer, marks the answer with its name, and puts project instructions first." },
        { title: "What the receiver can do", text: "Edit, add or remove rules, rename the style, make it the default, turn it off for one message, share it with the team, or use and copy a teammate's style." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The style is plain rules the person reads, edits and can switch off." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every answer says which style shaped it." },
    ],
    related: [
      { id: "restyle", name: "Restyle" },
      { id: "voice-and-tone", name: "Voice & Tone" },
      { id: "templates", name: "Templates" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The style menu in the prompt box: yours, the team's, built-in; the active one checked -->
<button type="button" aria-haspopup="menu" aria-expanded="false">Maya's client emails</button>
<div role="menu" aria-label="Style">
  <div role="group" aria-label="Your styles">
    <div role="menuitemradio" aria-checked="true">Maya's client emails <span>4 rules · Default</span></div>
  </div>
  <div role="group" aria-label="Northwind account team">
    <div role="menuitemradio" aria-checked="false">Support replies <span>By Priya Shah. Only she edits it.</span></div>
  </div>
  <div role="group" aria-label="Built-in">
    <div role="menuitemradio" aria-checked="false">Normal</div>
    <div role="menuitemradio" aria-checked="false">Concise</div>
  </div>
  <div role="menuitemcheckbox" aria-checked="false">Off for the next message</div>
  <div role="menuitem">Create &amp; edit styles</div>
</div>

<!-- The drafted style: plain rules, each editable, with where Atlas saw it -->
<ol aria-label="Rules">
  <li><input aria-label="Rule 1" value="Lead with the decision or the answer."> <small>Both emails open with it.</small>
    <button type="button" aria-label="Remove rule 1">×</button></li>
  <li><input aria-label="Rule 4" value="Sign off &quot;Best, Maya&quot;."> <small>Both emails end this way.</small></li>
</ol>

<!-- Every answer says which style it used; the line opens the style's controls -->
<button type="button" aria-haspopup="dialog">Style: Maya's client emails</button>`,
    },
  },
};
