import type { Live } from "../patterns/live";

// Transcript's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 10 Dec from ChatGPT's record mode (notes with the transcript kept beside them), the written
// transcripts ChatGPT and Claude leave after a voice conversation, and how meeting tools label speakers,
// times and unsure words. components/hax/v6/transcript.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Keeps a searchable record of a call, with each line's speaker and time. Notes point back to the lines they came from.",
    solves: [
      "Calls and voice chats now end as text and notes. Done badly, notes can't be traced to who said what, the transcript is an unsearchable wall of text, a misheard number becomes a fact, people aren't told they're recorded, and a shared copy is quietly trimmed.",
      "Transcript keeps every line with its speaker and time, and it can be searched. Each note carries the time of its lines and opens them. An unknown voice shows as Speaker 2 until named. An unsure word says what it could be. Everyone is told when recording starts, and a shared copy shows what was removed.",
    ],
    steps: [
      { n: "01", title: "Tell everyone it's recording", text: "When recording starts, and at the top of the transcript." },
      { n: "02", title: "Label each line", text: "Speaker and time. An unknown voice is Speaker 2 until named." },
      { n: "03", title: "Point notes to their lines", text: "Each note carries the time of what was said." },
      { n: "04", title: "Mark what's unsure", text: "An unsure word says what it could be, in the notes too." },
      { n: "05", title: "Show what was removed", text: "A shared copy marks removed lines and who removed them." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the notes, checks the lines behind them, and fixes names and words." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared copy says who recorded it and which lines were removed, and by whom." },
    ],
    spec: [{"t": "When "}, {"t": "a call or voice conversation is recorded and written down", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "keeps a transcript with speakers and times, and notes that point to their lines", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who recorded it, and anyone it's shared with", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to check a note's lines, search, name a speaker, fix a word, or share it", "slot": "responses"}, {"t": "."}],
    specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of output it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A call or voice chat is recorded", "Someone wants to know who said a note", "A voice isn't recognised", "A word wasn't heard clearly", "The transcript is shared"]}, {"title": "What the agent does", "text": "It tells everyone when recording starts, labels each line with speaker and time, points notes to their lines, marks unknown voices and unsure words, and marks removed lines in shared copies."}, {"title": "What the receiver can do", "text": "Open the lines behind a note, search, name a speaker everywhere at once, fix an unsure word, ask about the call, download the transcript, and ask for removed lines."}]},
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "Every line says who said it, and every note shows where it came from." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "Unsure words and removed lines are shown, never hidden." },
    ],
    related: [
      { id: "streaming", name: "Streaming" },
      { id: "footprints", name: "Footprints" },
      { id: "activity-record", name: "Activity Record" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- Each note carries the time of the lines it came from -->
<ul aria-label="Notes from the Northwind renewal call">
  <li>They offered 15% off for the one-year term.
    <button type="button" aria-label="From 01:45: show what was said">01:45</button>
    <button type="button">one word unsure</button>
  </li>
</ul>

<!-- The transcript: searchable, every line with its speaker and time -->
<label for="tq" class="sr-only">Search the transcript</label>
<input id="tq" type="search" value="EU">
<span role="status">1 of 3</span>
<ol aria-label="Transcript of the Northwind renewal call">
  <li aria-label="00:19, Speaker 2">
    <button type="button" aria-label="Speaker 2. Rename">Speaker 2</button> <time>00:19</time>
    <p>Sure. Our board would like a two-year term if the price works.</p>
  </li>
  <li aria-label="01:45, Speaker 2">
    <p>We can offer
      <button type="button" aria-label="fifteen: Atlas wasn't sure of this word. Check it">fifteen</button>
      percent off for the one-year term.</p>
  </li>
</ol>

<!-- In a shared copy, a removed line says so -->
<li>02:10 · Line removed by Maya before sharing</li>`,
    },
  },
};
