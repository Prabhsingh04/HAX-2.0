import type { Live } from "../patterns/live";

// References' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 13 Dec from how ChatGPT (a Sources button and side panel, cited then “More”), Claude
// (“Searched the web” opening to each query; “Used in this session”) and Codex (the files a task read)
// list the sources behind one answer. components/hax/v6/references.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lists every source behind an answer in one place: what the agent searched, read and cited, and what it couldn't open.",
    solves: [
      "An answer built from web searches, the person's files and connected apps is hard to check. Done badly, the sources are a bare row of links. Nothing says which ones the answer used. The person's own files look like web pages, and a page behind a paywall looks read.",
      "References gathers every source for the whole answer. A row above it opens to what the agent searched and read. A Sources button under it groups them as cited, read but not cited, or couldn't open. Each shows its title and date, and the person's own files are marked as theirs. Leaving a cited source out rewrites the answer.",
    ],
    steps: [
      { n: "01", title: "Show what it searched and read", text: "One row above the answer opens to each query, file or app." },
      { n: "02", title: "Put Sources under the answer", text: "Site icons stacked on one button that opens the full list." },
      { n: "03", title: "Group by what the answer used", text: "Cited first, then read but not cited, then couldn't open and why." },
      { n: "04", title: "Say where each one is from", text: "Title, site or app, and date, with the person's files and old sources marked." },
      { n: "05", title: "Let people leave one out", text: "The answer is written again without it, with a way to put it back." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person opens the sources behind an answer, sees what each gave, and leaves one out." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Everyone sees the sources, but one person's files stay theirs and their email isn't listed." },
    ],
    spec: [{ t: "When " }, { t: "an answer draws on searches, the person's files or connected apps", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "lists every source in one place, grouped as cited, read but not cited, and couldn't open", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open the searches or a source, or leave one out", slot: "responses" }, { t: "." }],
    specMore: {
      summary: "See triggers, actions, and spec parts",
      legend: [
        { slot: "trigger", label: "Trigger", text: "The moment that sets it off." },
        { slot: "mode", label: "Mode", text: "What kind of input it is." },
        { slot: "audience", label: "Audience", text: "Who receives it." },
        { slot: "level", label: "Dimension", text: "The participant dimension for the exchange." },
        { slot: "channel", label: "Channel", text: "Chat, settings, shared UI, or a message between agents." },
        { slot: "responses", label: "Responses", text: "What the receiver can do back." },
      ],
      facts: [
        { title: "When it happens", items: ["The agent searches the web", "It reads the person's files, email or a connected app", "A source can't be opened", "The answer is shared in a channel"] },
        { title: "What the agent does", text: "It shows what it searched and read, groups every source as cited, read, or couldn't open, marks the person's own files and old sources, and rewrites the answer when one is left out." },
        { title: "What the receiver can do", text: "Open the searches or Sources, open a source, leave one out and put it back, and ask for access to someone's file in a shared answer." },
      ],
    },
    principles: [
      { role: "Primary", name: "Traceability", slug: "traceability", why: "Every source in the list says what it gave the answer." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Cited, read and couldn't-open stay apart, and the person's files never look like the web." },
    ],
    related: [
      { id: "citations", name: "Citations" },
      { id: "processing-steps", name: "Processing Steps" },
      { id: "footprints", name: "Footprints" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- Above the answer: what was searched and read -->
<button type="button" aria-expanded="false" aria-controls="searched">Searched the web, read 4 of your files and apps</button>
<ol id="searched" hidden>
  <li>Searched the web: <b>Northwind Logistics news December 2026</b> · 3 results</li>
  <li>Read <b>Northwind renewal notes</b> · Drive</li>
</ol>

<!-- Under the answer: one button for the full list -->
<button type="button" aria-haspopup="dialog" aria-expanded="false"
  aria-label="Sources: 5 cited, 2 more read, 1 couldn't open">Sources</button>

<aside role="dialog" aria-labelledby="sources-title">
  <h3 id="sources-title">Sources</h3>
  <section aria-label="Cited in the answer, 5">
    <h4>Cited in the answer · 5</h4>
    <ul>
      <li>
        <b>Northwind renewal notes</b>
        <span>Google Drive · Doc · Edited 4 Dec 2026</span> <span>Your file</span>
        <p>Used for: Dana wants a one-year term.</p>
        <button type="button" aria-haspopup="menu" aria-label="More for Northwind renewal notes">…</button>
      </li>
    </ul>
  </section>
  <section aria-label="More: read, not cited, 2">…</section>
  <section aria-label="Couldn't open, 1">
    <li><b>Freight forwarders squeeze software budgets</b> <span>ft.com</span>
      <p>Paywall: nothing in the answer comes from it.</p></li>
  </section>
</aside>`,
    },
  },
};
