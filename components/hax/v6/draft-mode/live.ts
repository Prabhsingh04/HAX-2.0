import type { Live } from "../patterns/live";

// Draft Mode's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 15 Dec from how Claude and ChatGPT propose an outline before a long document ("Here's an
// outline. Want me to write it out?"), how ChatGPT's canvas starts from an outline, how Claude's
// artifacts lay out a rough wireframe before the polished page, and how Codex proposes its approach
// before writing code. The draft is visibly low-fidelity and labelled; the person steers it, then the
// full version follows the approved structure section for section. components/hax/v6/draft-mode.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Shows a low-fidelity version first, an outline, a wireframe or an approach, so people can check and steer the direction before the full result is written, which then follows the approved structure section for section.",
    solves: [
      "A long reply costs time to generate and more time to read, and most of the problems in it are about direction, not wording: the wrong sections, the wrong order, the wrong audience. Claude and ChatGPT handle this by proposing an outline first (\"Here's an outline. Want me to write it out?\"), ChatGPT's canvas can start a document from its outline, Claude's artifacts can lay out a rough wireframe of a page before the polished build, and Codex proposes its approach before it edits the code. Done badly, 1,200 finished words arrive in the wrong shape, the person rewrites them by hand or asks again from scratch, and the second version drifts from what they agreed.",
      "Draft Mode shows the structure first and makes it look unfinished on purpose: a Draft label, a dashed edge, headings with one-line notes and grey bars where the text will go, with the length it will run to. The person moves or cuts a section from its menu, changes the whole direction from a menu on the draft, or says what to change in a message, and each change makes a new numbered draft they can undo. Nothing long is written until they choose Write it out; the full version then follows the approved draft section for section, in its order, and can be stopped with what's written kept.",
    ],
    steps: [
      { n: "01", title: "Spot a long result", text: "A reply that will run long, a page or an app, or a code change." },
      { n: "02", title: "Show a draft, marked as one", text: "An outline, wireframe or approach: Draft label, grey bars, the length it will run to." },
      { n: "03", title: "Let the person steer it", text: "Move or cut a section, change the direction from a menu, or say it in a message." },
      { n: "04", title: "Revise it as a new draft", text: "Draft 2 lists what changed, with Undo." },
      { n: "05", title: "Write it out as approved", text: "Section for section, in the approved order, with Stop while it writes." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person checks the outline, steers it, and decides when the agent writes it out." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A draft shared in a channel lets teammates confirm the direction or suggest a change; only its owner writes it out." },
    ],
    spec: [{ t: "When " }, { t: "a result will be long or costly to produce", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows a labelled low-fidelity draft of its structure first, and writes the full version only when approved, following that structure", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and teammates checking the direction", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to move, cut or redirect sections, undo a change, then write it out or stop it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A reply will run past about 500 words", "A page or an app is about to be built", "A code change spans several files", "The person picked Outline first in the prompt box"] },
        { title: "What the agent does", text: "It shows the structure as a draft: a Draft label and number, headings with one-line notes, grey bars for the text, and the length it will run to. It applies moves, cuts, direction changes and messages as a new draft listing what changed, keeps the previous one for Undo, writes nothing long until asked, and then writes the full version section for section in the approved order." },
        { title: "What the receiver can do", text: "Move or cut a section, change the direction (lead with an offer, one page, more formal), say what to change in a message, undo the last change, write it out, stop and continue the writing, write straight away for one message, and choose which kinds of work start as a draft. Teammates can confirm the direction or suggest a change." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person sets the direction before anything long is produced, and the full version keeps to it." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The draft looks unfinished on purpose, so nobody mistakes it for the result." },
    ],
    related: [
      { id: "preview-output", name: "Preview Output" },
      { id: "sample-response", name: "Sample Response" },
      { id: "shared-vision", name: "Shared Vision" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The draft: labelled, low-fidelity, steerable; nothing long is written yet -->
<section class="draft" aria-labelledby="draft-title">
  <header>
    <span class="badge">Draft 2</span>
    <h3 id="draft-title">Northwind renewal proposal</h3>
    <span>Outline · 6 sections · about 1,180 words</span>
  </header>
  <ol aria-label="Sections">
    <li>
      <strong>Where Northwind is today</strong>
      <p>120 seats, active use down 38% since March, two P1 tickets open.</p>
      <span class="bars" aria-hidden="true"></span>
      <button type="button" aria-haspopup="menu" aria-label="Where Northwind is today: move or cut">…</button>
    </li>
    <!-- … one item per section -->
  </ol>
  <p>Draft 2: Cut “About Acme”. Added “Dana's questions from the call”.
    <button type="button">Undo</button></p>
  <button type="button">Write it out</button>
  <button type="button" aria-haspopup="menu">Change direction</button>
</section>

<!-- The full version follows the approved draft, section for section -->
<article aria-labelledby="final-title" aria-busy="false">
  <h3 id="final-title">Northwind renewal proposal</h3>
  <h4>1. Where Northwind is today</h4>
  <p>Northwind has 120 seats on the Team plan …</p>
</article>
<p>Follows draft 2 section for section: 6 sections, in the order you approved.</p>`,
    },
  },
};
