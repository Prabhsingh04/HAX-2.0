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
    summary: "Keeps a time-ordered, speaker-labelled record of a conversation; notes point back to the lines they came from, the transcript can be searched, unknown speakers and unsure words are marked until someone fixes them, and a shared copy shows what was removed.",
    solves: [
      "Calls and voice conversations now end as text. ChatGPT's record mode turns a meeting into notes and keeps the transcript beside them; voice chats in ChatGPT and Claude leave a written transcript in the conversation. Done badly, the notes can't be traced back to who said what, the transcript is a wall of text nobody can search, a voice it didn't know is guessed or left as a number forever, a misheard number quietly becomes a fact in the notes, people aren't told they're being recorded, and a shared copy is trimmed without anyone knowing.",
      "Transcript keeps every line with its speaker and time. Each note carries the time of the lines it came from, and opens them in place. The transcript is one step away, searchable, with matches counted. A voice it doesn't know shows as Speaker 2 until someone names it, and the name changes everywhere at once. A word it wasn't sure of says what it was heard as and what it could be, and the notes say so until someone checks. Everyone is told when recording starts, and a shared copy shows which lines were removed, and by whom.",
    ],
    steps: [
      { n: "01", title: "Tell everyone it's recording", text: "When recording starts, and at the top of the transcript." },
      { n: "02", title: "Label each line", text: "Speaker and time; an unknown voice is Speaker 2 until named." },
      { n: "03", title: "Point notes to their lines", text: "Each note carries the time of what was said, and opens it." },
      { n: "04", title: "Mark what's unsure", text: "A word it wasn't sure of says what it could be; the notes say so too." },
      { n: "05", title: "Show what was removed", text: "A shared copy marks removed lines and who removed them." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the notes, opens the lines behind each one, searches the transcript, names a speaker and fixes an unsure word." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared transcript says who recorded it and that everyone was told, and shows which lines were removed and by whom; answers use only what was shared." },
    ],
    spec: [{"t": "When "}, {"t": "a call or voice conversation is recorded and written down", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "keeps a time-ordered, speaker-labelled transcript, and notes that point to the lines they came from", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who recorded it, and anyone it's shared with", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to open the lines behind a note, search, name a speaker, fix an unsure word, ask about the call, or share it", "slot": "responses"}, {"t": "."}],
    specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of output it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A call or voice conversation is recorded", "Someone reads the notes and wants to know who said it", "A voice isn't recognised", "A word wasn't heard clearly", "The transcript is shared with others"]}, {"title": "What the agent does", "text": "It tells everyone when recording starts, labels each line with its speaker and time, points each note to the lines it came from, counts search matches, shows unknown voices as Speaker 2 until named, marks unsure words with what they could be, answers questions about the call with times, and marks removed lines in shared copies."}, {"title": "What the receiver can do", "text": "Open the lines behind a note, search the transcript and step through matches, name a speaker everywhere at once, keep or fix an unsure word, ask about the call, copy or download the transcript, and ask the sharer for removed lines."}]},
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "Every line says who said it and when, and every note shows where it came from." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "Unsure words, unknown speakers and removed lines are shown, never guessed or hidden." },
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
