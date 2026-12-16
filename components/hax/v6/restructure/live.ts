import type { Live } from "../patterns/live";

// Restructure's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's canvas and Claude reorganise text on request ("by priority",
// "group these by owner", "put the decision first", "sections with headings") without rewording it,
// and how Codex reorganises a file: functions moved, shown as a diff with +0 −0, tests still passing.
// Each point says where it came from, and a check line says nothing was added or dropped.
// components/hax/v6/restructure.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Puts content in a better order, such as by priority, by owner or decision first, without adding, dropping or rewording anything.",
    solves: [
      "Notes and drafts often have the right points in the wrong order. Asked to tidy them, an agent may quietly reword, merge or drop points along the way, and the person can't tell what moved, what changed, or whether anything is missing.",
      "Restructure only changes the order. Each point shows where it came from, such as \"from ¶7\", and a check line says \"Same 14 points, new order\", naming any merge or new heading. The person compares old and new outlines, moves points by drag or keyboard, accepts, and can undo.",
    ],
    steps: [
      { n: "01", title: "Start from what's there", text: "Pasted notes, a draft or a code file, in the order it was written." },
      { n: "02", title: "Pick an order", text: "By priority, by owner, decision first, chronological, or sections with headings." },
      { n: "03", title: "Show where each part moved", text: "\"from ¶7\" beside each point, or a diff of moved blocks." },
      { n: "04", title: "Check nothing was lost", text: "Same 14 points, new order. Any merge or heading is named." },
      { n: "05", title: "Fine-tune, accept or undo", text: "Drag or Move up and down, then accept. Undo goes back a step." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person picks the order, checks nothing was lost, and accepts or undoes it." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates see the new order in the channel and can view the original, but only the owner reorders." },
    ],
    spec: [{ t: "When " }, { t: "the person asks to reorganise notes, a draft or a file", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "puts the same content in a new order, marks where each part came from and confirms nothing was added or dropped", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and teammates reading the result", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a code diff, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to compare outlines, move points, accept, or undo", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Notes were written out of order", "A draft needs the decision first", "Points should be grouped by owner", "A long text needs sections", "Functions in a file belong together"] },
        { title: "What the agent does", text: "It changes the order only. Each point shows where it came from, and a check line counts what came in and went out. A merge, a new heading or an added import is named. In code, blocks move and no lines change." },
        { title: "What the receiver can do", text: "Pick or type an order, merge repeats, compare the old and new outlines, move points by drag or keyboard, accept, undo one step at a time, and pick a default order in Settings." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person picks the order, fine-tunes it and can always undo." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every point shows where it came from, and the count proves nothing was lost." },
    ],
    related: [
      { id: "transform", name: "Transform" },
      { id: "restyle", name: "Restyle" },
      { id: "draft-mode", name: "Draft Mode" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The order, picked from the prompt box -->
<button type="button" aria-haspopup="menu">Reorganise</button>
<!-- menu: By priority · By owner · Decision first · Chronological · Sections with headings · Merge repeats -->

<!-- The new version: same words, new order, each point marked with where it came from -->
<section aria-labelledby="notes-title">
  <h3 id="notes-title">Northwind call notes</h3> <span class="badge">By priority</span>
  <button type="button" aria-pressed="false">Compare outlines</button>
  <ul aria-label="Points">
    <li draggable="true">
      Send Dana both options by 7 Feb (Maya). <span class="tag">High</span>
      <span class="from">from ¶2</span>
      <button type="button" aria-haspopup="menu" aria-label="Move ¶2" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown">…</button>
    </li>
    <!-- … one item per point -->
  </ul>
  <p class="check">Same 14 points, new order. ¶12 looks like a repeat of ¶5; both are kept. No wording changed.</p>
  <button type="button">Accept new order</button>
  <button type="button" aria-label="Undo: reorganise by priority">Undo</button>
</section>`,
    },
  },
};
