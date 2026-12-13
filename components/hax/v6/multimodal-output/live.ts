import type { Live } from "../patterns/live";

// Multi-modal Output's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 13 Dec from how ChatGPT, Claude and Codex answer in more than text: ChatGPT's image that
// sharpens as it renders, then Edit (select an area) and Download; Claude's artifacts and ChatGPT's
// charts drawn from data; Read aloud under the answer; Codex's screenshots and diagrams attached to a
// task's result. components/hax/v6/multimodal-output.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Answers in text, charts, images and sound together, with every non-text part labelled as generated and given a text version that says what it shows.",
    solves: [
      "Some answers are clearer as a chart, a picture or something to listen to. ChatGPT draws images in the reply and charts from data, Claude builds charts and diagrams as artifacts, both read answers aloud, and Codex attaches screenshots and diagrams to a task's result. Done badly, the chart has no numbers behind it, the image has no description, nothing says what was generated, an edit overwrites the first version, and a person who can't see or hear a part gets nothing from it.",
      "Multi-modal Output keeps text as the spine of the answer and puts each other part where it helps. The image sharpens as it renders, and Stop keeps the text and the chart. Edit selects an area and makes a new version, keeping the first; Download saves it marked as generated. A chart switches to the data it was drawn from. Read aloud sits under the answer, with play, pause, and the voice and speed in a menu. Every non-text part is labelled as generated and has a text version: the chart its data, the image its description, the audio the text it reads. In a channel, anyone can view the whole answer as text.",
    ],
    steps: [
      { n: "01", title: "Lead with text", text: "The answer reads on its own; each chart, image or clip adds to it." },
      { n: "02", title: "Show parts as they render", text: "The image sharpens with a progress label; Stop keeps the parts already finished." },
      { n: "03", title: "Label and describe each part", text: "\"Generated image\", a caption, the chart's data, the text the audio reads." },
      { n: "04", title: "Let people change it", text: "Edit an area to make version 2, keeping version 1; switch the chart to its data." },
      { n: "05", title: "Offer other ways in", text: "Read aloud with voice and speed in a menu; anyone can view the answer as text." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the answer, checks the chart's data, edits or downloads the image, and listens to it on the go." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Shared in a channel, every part keeps its label, and anyone can switch the answer to text." },
    ],
    spec: [{ t: "When " }, { t: "an answer is clearer with a chart, an image or sound", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "puts them in the answer, each labelled as generated with a text version", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to read, check the data, edit, download or listen", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Numbers are easier to compare as a chart", "The person asks for an image or a diagram", "A task's result is easier to check with a screenshot", "The person wants to listen rather than read", "The answer is shared in a channel"] },
        { title: "What the agent does", text: "It writes the answer as text first, draws the chart from data it names, renders the image with a progress label, labels every non-text part as generated, gives each a caption and a text version (data, description, transcript), keeps earlier versions when editing, and reads the answer aloud in the chosen voice, describing charts and images if asked." },
        { title: "What the receiver can do", text: "Switch a chart to its data, stop an image while it renders, select an area and edit it, page between versions, download, copy, read aloud, pause, pick the voice and speed, and view a shared answer as text." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "Each part says what it is, that it was generated, and what it shows in words." },
      { role: "Also supports", name: "Control", slug: "control", why: "People stop, edit, version, download and choose how they take the answer in." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "A chart names its data, and an edited image keeps the version it came from." },
    ],
    related: [
      { id: "structured-output", name: "Structured Output" },
      { id: "streaming", name: "Streaming" },
      { id: "variations", name: "Variations" },
      { id: "citations", name: "Citations" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- One answer: text first, then each part with a label, a caption and a text version -->
<article aria-label="Atlas's answer">
  <p>Q1 sign-ups grew every month, from 1,240 in January to 2,180 in March.</p>

  <figure aria-labelledby="chart-cap">
    <span class="badge">Generated chart</span> from signups_q1.csv
    <div role="group" aria-label="Show the chart or its data">
      <button aria-pressed="true">Chart</button> <button aria-pressed="false">Data</button>
    </div>
    <svg role="img" aria-label="Bar chart of Q1 sign-ups: January 1,240, February 1,610, March 2,180."></svg>
    <figcaption id="chart-cap">Q1 sign-ups by month.</figcaption>
  </figure>

  <!-- aria-busy while it renders; announced once, when it's done -->
  <figure aria-labelledby="img-cap" aria-busy="false">
    <img src="cover-v1.png" alt="A standing desk with a light oak top in a sunlit office.">
    <span class="badge">Generated image</span>
    <button>Edit</button> <button>Download</button>
    <figcaption id="img-cap">A standing desk with a light oak top in a sunlit office.</figcaption>
  </figure>
</article>

<!-- Under the answer: Read aloud, with the voice and speed in a menu -->
<button aria-pressed="false">Read aloud</button>
<button aria-haspopup="menu" aria-label="Voice and speed: Breeze, 1×">▾</button>`,
    },
  },
};
