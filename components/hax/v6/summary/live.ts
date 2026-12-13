import type { Live } from "../patterns/live";

// Summary's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 13 Dec from how Claude and ChatGPT summarize an attached PDF (main point first, the page or
// passage each point came from, a note on what couldn't be read, shorter / longer from the answer's menu)
// and how Codex ends a task with a summary of what changed. components/hax/v6/summary.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Presents the main point of a long source first, then the key points, each linked to where it came from, and says what was left out, so people can decide whether to read the whole thing.",
    solves: [
      "People drop long reports, transcripts and threads into an assistant and ask what matters. Claude and ChatGPT read an attached PDF and answer with the main point first, cite the passage a point came from, and say when pages couldn't be read; ChatGPT's answer menu rewrites a reply shorter or longer and keeps the first; Codex ends a task with a summary of what changed before the diff. Done badly, a summary paraphrases the table of contents, buries the conclusion, can't be checked against the source, silently skips scanned pages, and comes in one fixed length.",
      "Summary shows the file as a chip with its page count, and one live line while it reads (Send becomes Stop). The answer leads with one sentence that says what the source means, then 3 to 5 key points, each with its page, which opens the passage in place. A note under it says what couldn't be read and what was left out. Adjust on the answer writes a shorter, longer or paragraph version and keeps the first. Follow-up chips dig into a section, and a summary shared in a channel keeps its pages and its gaps.",
    ],
    steps: [
      { n: "01", title: "Read the whole source first", text: "Show the file and its page count; one live line while it reads, with Stop." },
      { n: "02", title: "Lead with the main point", text: "One sentence that says what the source means, before the key points." },
      { n: "03", title: "Tie each point to its place", text: "Each key point carries its page, which opens the passage it came from." },
      { n: "04", title: "Say what was left out", text: "Pages that couldn't be read, and parts skipped, under every summary." },
      { n: "05", title: "Let people reshape and dig in", text: "Shorter, longer or as prose, keeping the first; follow-ups into a section." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person attaches a long file, reads the main point and key points, checks a page, and asks for a shorter version or more on one section." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A summary posted in a channel keeps its pages and what was left out; anyone can open the report or ask about it in the thread." },
    ],
    spec: [{ t: "When " }, { t: "someone asks for the main points of a long file, transcript or thread", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "reads all of it, leads with the main point, lists key points with the page each came from, and says what it left out", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone it is shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open a page, make it shorter or longer, switch to prose, or ask about a section", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Someone attaches a long file and asks what matters", "A meeting transcript or long thread needs catching up on", "A task ends and the agent sums up what it did", "A summary is shared in a channel"] },
        { title: "What the agent does", text: "It reads the whole source before answering, leads with one sentence that says what it means, lists the key points with the page each came from, says which pages it couldn't read and what it left out, and writes a shorter, longer or prose version on request while keeping the first." },
        { title: "What the receiver can do", text: "Stop the reading, open the passage behind a point, make the summary shorter or longer, switch between key points and a paragraph, page between versions, ask about one section, copy it, and set how new summaries start." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "The main point comes first, in one sentence, before the key points that support it." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "Each key point opens the passage it came from, and the summary says what it couldn't read or left out." },
    ],
    related: [
      { id: "citations", name: "Citations" },
      { id: "structured-output", name: "Structured Output" },
      { id: "variations", name: "Variations" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<section aria-label="Summary of Q4 Customer Health Report.pdf">
  <p class="summary__source">Read all 42 pages</p>
  <!-- The main point first, in one sentence -->
  <p class="summary__lead">Churn risk is concentrated: three accounts hold €320k of the €410k at risk.</p>
  <ul aria-label="Key points">
    <li>Northwind and Bluefin cut active seats by more than 30% since November.
      <!-- Each point opens the passage it came from -->
      <button type="button" aria-haspopup="dialog">p. 6</button>
    </li>
    <li>Kestrel's champion left in January, and no new sponsor is named.
      <button type="button" aria-haspopup="dialog">p. 9</button>
    </li>
  </ul>
  <!-- Say what was left out or couldn't be read -->
  <p class="summary__gaps">I couldn't read pages 31–34: they're scanned images with no text.</p>
  <!-- Rewrites keep the first version -->
  <button type="button" aria-haspopup="menu">Adjust</button>
  <span>1 / 2</span>
</section>`,
    },
  },
};
