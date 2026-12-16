import type { Live } from "../patterns/live";

// Restyle's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's canvas changes the reading level and tone of a draft in place,
// how Claude rewrites a draft "warmer" or "more direct" (and its Formal and Concise styles), and how
// Gmail offers Polish and Formalise under a draft. The new version keeps every paragraph in place
// next to the old one, the facts and promises are kept word for word and listed, and a tone that
// would soften a promise is flagged. components/hax/v6/restyle.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Changes the tone or reading level of something already written, keeping its paragraphs, order, facts and promises exactly as they were.",
    solves: [
      "Asking an assistant to make a note \"less blunt\" often changes more than the tone. A date moves, a number rounds, \"I'll send it Friday\" becomes \"I'll try to\", or a paragraph disappears. The person has to reread every line to find out.",
      "Restyle puts Change tone and Reading level on the text itself, as ChatGPT's canvas does. Each paragraph of the new version sits next to the one it replaces. A Kept line lists the facts it didn't touch. If a tone would soften a promise, it keeps the firm wording and says so.",
    ],
    steps: [
      { n: "01", title: "Pick a tone or level", text: "Warmer, More formal, More direct, Simpler words, or one of five reading levels." },
      { n: "02", title: "Keep the shape", text: "Same paragraphs, same order. Unchanged ones say so." },
      { n: "03", title: "Lock the facts", text: "Kept: Dana, 14 Feb, 12%, 90 seats, Friday 7 Feb." },
      { n: "04", title: "Flag a softened promise", text: "Keep yours, or choose the softer line knowingly." },
      { n: "05", title: "Accept or undo", text: "Accept, Undo, or Try another tone from the original." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person picks a tone, compares each paragraph, and accepts or undoes it." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Dana's team reads the accepted version, with the same facts, and can be told it was restyled." },
    ],
    spec: [{ t: "When " }, { t: "someone asks for a different tone or reading level on existing text", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "rewrites it paragraph for paragraph, keeps facts and promises word for word, and flags any softened promise", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the writer, and the readers it's posted to", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to compare, accept, undo, try another tone or keep a promise firm", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A draft reads too blunt or too stiff", "A message goes to a customer", "Text needs simpler words for its readers", "Someone types \"make this warmer\""] },
        { title: "What the agent does", text: "It rewrites each paragraph in place and in order, starting from the original each time. It keeps numbers, dates, names and promises word for word, lists them, and warns when a tone would soften a promise." },
        { title: "What the receiver can do", text: "Compare each paragraph side by side, accept, undo, try another tone or reading level, keep a promise firm or choose the softer line, and label posted messages." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing changes until the person accepts it, and Undo is always there." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Side by side paragraphs and the Kept line show exactly what changed." },
    ],
    related: [
      { id: "restructure", name: "Restructure" },
      { id: "voice-and-tone", name: "Voice & Tone" },
      { id: "saved-styles", name: "Saved Styles" },
      { id: "transform", name: "Transform" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The tone menu and reading level sit on the text itself -->
<section aria-labelledby="note-title">
  <h3 id="note-title">Note to #acme-northwind</h3>
  <button type="button" aria-haspopup="menu">Change tone</button> <!-- Warmer, More formal, More direct, Simpler words -->
  <button type="button" aria-haspopup="dialog">Reading level</button> <!-- Primary … Graduate -->

  <!-- The new version, paragraph for paragraph, next to the text as it is now -->
  <ol aria-label="More formal, next to the note as it is now">
    <li aria-label="Paragraph 1">
      <p><span class="sr-only">Now: </span>Dana, heads up: prices go up <span class="fact">12%</span> on <span class="fact">14 Feb</span>. …</p>
      <p><span class="sr-only">More formal: </span>Dear <span class="fact">Dana</span> and team, please note that our prices will increase by <span class="fact">12%</span> on <span class="fact">14 Feb</span>. …</p>
    </li>
    <!-- … one item per paragraph, in the same order -->
  </ol>
  <p>Kept: Dana, 14 Feb, 12%, 120 seats, 90 seats, two-year term, Friday 7 Feb, Wednesday. Same 3 paragraphs, same order.</p>

  <!-- Only when a tone would soften a promise -->
  <div role="group" aria-label="This tone softens a promise">
    <p>Warmer wording would soften a promise: "the 12% would likely apply". I kept yours.</p>
    <button type="button">Use the softer line</button>
  </div>

  <button type="button">Accept</button>
  <button type="button">Undo</button>
  <button type="button" aria-haspopup="menu">Try another tone</button>
</section>`,
    },
  },
};
