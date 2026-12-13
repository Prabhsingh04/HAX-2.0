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
    summary: "Lists every source behind one answer, in one place: what the assistant searched, what it read, what it cited, and what it couldn't open, each with its title, where it's from, its date and whose it is.",
    solves: [
      "An answer built from web searches, the person's files and connected apps is hard to check. ChatGPT puts a Sources button under the answer that opens a panel, cited sources first and “More” below; Claude's “Searched the web” opens to each query and its results; Codex lists the files a task read. Done badly, the sources are a bare row of links, nothing says which ones the answer used, the person's own files look like web pages, a page behind a paywall looks read, and an old file looks as current as today's news.",
      "References puts one row above the answer that opens to each search and each file the assistant read, and a Sources button under it that opens a panel in three groups: cited, read but not cited, and couldn't open (with why). Every source has its title, where it's from, its date and what it gave the answer; the person's own files, email and connected apps are labelled as theirs; an old source says how old. Any cited source can be left out, and the answer is written again without it. Shared in a channel, others see the list, but someone's own files stay theirs and their email isn't listed.",
    ],
    steps: [
      { n: "01", title: "Show what it searched and read", text: "One row above the answer opens to each query, its results, and each file or app." },
      { n: "02", title: "Put Sources under the answer", text: "The sites' icons stacked on one button that opens the full list." },
      { n: "03", title: "Group by what the answer used", text: "Cited first, then read but not cited, then couldn't open and why." },
      { n: "04", title: "Say where each one is from", text: "Title, site or app, date; the person's own files and email labelled; old sources flagged." },
      { n: "05", title: "Let people leave one out", text: "Write the answer again without it, and keep a way to put it back." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person opens the sources behind an answer, checks what each gave it, and leaves one out." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared answer lists its sources for everyone, but one person's files stay theirs and their email isn't listed." },
    ],
    spec: [{ t: "When " }, { t: "an answer draws on web searches, the person's files or connected apps", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "lists every source, grouped as cited, read but not cited, and couldn't open, each with title, origin, date and owner", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone the answer is shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open the searches or the sources, open a source, or leave one out and get a new answer", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The assistant searches the web for an answer", "It reads the person's files, email or a connected app", "A source can't be opened (a paywall, an error)", "The answer is shared in a channel"] },
        { title: "What the agent does", text: "It shows what it searched and read above the answer, puts a Sources button under it, lists sources as cited, read but not cited, or couldn't open, gives each its title, origin, date and what it contributed, labels the person's own files, email and apps, flags old sources, and writes the answer again when one is left out." },
        { title: "What the receiver can do", text: "Open the searches, open Sources, open or copy a source, leave a cited source out and put it back, see the tools used in the session, ask for access to someone's file in a shared answer, and choose whether to show searches and uncited sources." },
      ],
    },
    principles: [
      { role: "Primary", name: "Traceability", slug: "traceability", why: "Every claim in the answer can be followed to a source, and every source says what it gave the answer." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Cited, read and couldn't-open are kept apart, and the person's own files are never mistaken for the web." },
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
