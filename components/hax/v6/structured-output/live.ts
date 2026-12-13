import type { Live } from "../patterns/live";

// Structured Output's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 13 Dec from how Claude and ChatGPT draw tables and code blocks (Copy, Download, a language
// label), open long results beside the chat (artifacts, canvas), and how structured outputs (the
// OpenAI API's json_schema, Codex's --output-schema) check a result against a schema and leave a
// missing value empty rather than invent it. components/hax/v6/structured-output.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Returns a result in a format people can reuse (a table, JSON, a CSV), checked against the schema they chose, with values the source doesn't have left empty and marked, ready to copy, download or open beside the chat.",
    solves: [
      "People often ask an assistant for something they'll paste somewhere else: rows for a deck, records for a tracker, a config for a tool. Claude and ChatGPT draw tables with Copy and Download on the table and label code blocks with their language; long results open beside the chat as an artifact or a canvas; structured outputs (the API's json_schema, Codex's --output-schema) make the result match a schema. Done badly, a table comes back as prose or a picture, Copy pastes everything into one cell, the JSON is wrapped in chat text, its fields drift from what the next tool expects, and a value the source didn't have is quietly filled with a plausible guess.",
      "Structured Output lets the person pick the format and the schema in the prompt box. The answer says where the data came from, draws the table with Copy (as a table or as Markdown) and Download CSV on the table itself, and puts the JSON in a block labelled with its language and schema, with Copy and Open. The result is checked against the schema in one line. A value the source doesn't have is left empty (null), marked Missing with the reason, and can be filled in by a person, who is named as its source.",
    ],
    steps: [
      { n: "01", title: "Pick the format and the schema", text: "In the prompt box: table, JSON or both, checked against a saved schema." },
      { n: "02", title: "Draw it ready to use", text: "A real table, and JSON in a block labelled json and its schema." },
      { n: "03", title: "Leave out what isn't there", text: "A missing value is empty (null) and marked Missing, with why; never guessed." },
      { n: "04", title: "Check it against the schema", text: "One line: records, fields, and what's missing." },
      { n: "05", title: "Copy, download or open it", text: "Copy as a table or Markdown, Download CSV, or open the whole file beside the chat." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person picks the format, fills in what's missing, and copies or downloads the result." },
      { label: "Many agents only", marker: "", applies: true, note: "One agent's JSON is checked against the schema the next agent reads, so a missing value arrives as null, not a guess." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A table posted in a channel carries its file and schema; the person who owns a missing value can fill it in." },
    ],
    spec: [{ t: "When " }, { t: "a person asks for a result they'll reuse elsewhere", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "returns it in the format and schema they chose, with missing values left empty and marked", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and the tool or people it goes to next", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a side panel, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to copy, download or open it, or fill in what's missing", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A person asks for a table, a list or JSON", "A result goes to another tool or agent", "The source is missing a value the schema needs", "A long result is opened beside the chat"] },
        { title: "What the agent does", text: "It returns the result in the chosen format, says where the data came from, checks it against the chosen schema, leaves a value the source doesn't have empty (null) and marks it Missing with the reason, and offers Copy, Download and Open on the result itself." },
        { title: "What the receiver can do", text: "Pick the format and schema in the prompt box, copy the table as rows or Markdown, download a CSV, copy the JSON, open the whole file in a panel, fill in a missing value (marked as theirs), and set the default format." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "The result comes in the shape the next step needs, labelled with its format and schema." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "It names its source, and marks what was missing and who filled it in." },
    ],
    related: [
      { id: "summary", name: "Summary" },
      { id: "transform", name: "Transform" },
      { id: "streaming", name: "Streaming" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The format and schema, chosen in the prompt box -->
<button type="button" aria-haspopup="menu">Table and JSON</button>

<!-- A table in the answer, with Copy and Download on the table itself -->
<div class="result">
  <div class="result-bar">Table · 5 rows
    <button type="button" aria-haspopup="menu">Copy</button> <!-- as table, as Markdown, Download CSV -->
  </div>
  <table aria-label="January renewals">
    <thead><tr><th>Account</th><th>ARR</th><th>Owner</th></tr></thead>
    <tbody>
      <tr><td>Northwind</td><td>€180k</td><td>Maya Chen</td></tr>
      <!-- Not in the source: left empty and marked, never guessed -->
      <tr><td>Kestrel</td><td>€90k</td><td><button type="button" aria-haspopup="dialog">Missing</button></td></tr>
    </tbody>
  </table>
</div>

<!-- JSON labelled with its language and schema -->
<div class="result">
  <div class="result-bar"><code>json</code> · renewals-tracker v2
    <button type="button">Copy</button> <button type="button">Open</button>
  </div>
  <pre>[{ "account": "Kestrel", "arr_eur": 90000, "owner": null }]</pre>
</div>
<p>Matches renewals-tracker v2: 5 records. 1 value missing: Kestrel's owner is empty (null), not guessed.</p>`,
    },
  },
};
