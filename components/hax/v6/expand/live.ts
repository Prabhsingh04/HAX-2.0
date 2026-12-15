import type { Live } from "../patterns/live";

// Expand's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's canvas steps a draft longer ("Adjust the length", adding
// detail), how people ask Claude or ChatGPT to "say more about point 2" or "add an example", and how
// Codex fills out a stub into a full function: the person's own text stays, the new material is
// marked, each added fact says where it came from, and there's Stop, Undo and Keep.
// components/hax/v6/expand.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Adds detail or examples to a draft the person already has, marking what's new and where each added fact came from.",
    solves: [
      "A short draft often needs more, but only in places. Done badly, \"make it longer\" rewrites the whole thing, the person's wording changes, the new text can't be told from the old, and an example is quietly made up.",
      "Expand adds after the person's own sentences, never instead of them: the whole draft one step longer, or one point with Say more or Add an example. New sentences are marked, each with its source or a mark to check it. With no source, it asks. Then words before and after, with Undo and Keep.",
    ],
    steps: [
      { n: "01", title: "Pick how much and where", text: "The whole draft a step longer, or one point." },
      { n: "02", title: "Add, don't rewrite", text: "New sentences go after the person's own, which stay as written." },
      { n: "03", title: "Mark what's new", text: "Highlighted until kept, with Stop while it writes." },
      { n: "04", title: "Say where each fact came from", text: "A source, a mark to check it, or a question when there's none." },
      { n: "05", title: "Show the change, then Undo or Keep", text: "Words before and after: 41 → 84." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person says where the draft needs more, checks the added facts, and keeps or undoes them." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A teammate can expand a shared draft for themselves, then suggest the added lines to its owner." },
    ],
    spec: [{ t: "When " }, { t: "the person wants more in a draft they already have", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "adds marked, sourced sentences after their own, for the whole draft or one point", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the draft's owner, and teammates reading it", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to stop it, check the added facts, then undo or keep them", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person picks Longer or Longest", "They ask for an example on each point", "They pick Say more beside one point", "They type \"say more about point 2\""] },
        { title: "What the agent does", text: "It adds sentences after the person's own and never rewrites them. Each new one is marked, with its source or a mark to check it. With no source it asks, or leaves it out and says so." },
        { title: "What the receiver can do", text: "Stop it partway and keep what's finished, give an example of their own, skip one, check the marked facts, then undo or keep the lot." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person picks where the draft grows, and their own wording never changes." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every new sentence is marked and says where it came from." },
    ],
    related: [
      { id: "summary", name: "Summary" },
      { id: "inline-action", name: "Inline Action" },
      { id: "draft-mode", name: "Draft Mode" },
      { id: "citations", name: "Citations" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The person's own sentence stays; the added one is marked, with its source -->
<ol aria-label="Northwind renewal brief">
  <li>
    <strong>Risk:</strong> Active seats are down 38% since March, and two P1 tickets are open.
    <ins class="added"><span class="sr-only">Added: </span>Most of the drop is the support team, which moved to another tool in May.</ins>
    <span class="from"><span class="sr-only">Source: </span>Salesforce · account notes</span>
    <span role="group" aria-label="Expand the Risk point">
      <button type="button">Say more</button>
      <button type="button">Add an example</button>
    </span>
  </li>
  <!-- … -->
</ol>

<!-- No source: ask, never invent -->
<div role="group" aria-label="Atlas needs a source">
  <p>I couldn't find a customer who took this offer, so I haven't written an example. Do you have one I can use?</p>
  <button type="button">I'll give you one</button>
  <button type="button">Skip the example</button>
</div>

<!-- The change: words before and after, then Undo or Keep -->
<div role="group" aria-label="Added 3 sentences, 41 to 84 words">
  <p>Added 3 sentences · 41 → 84 words · 3 with a source</p>
  <button type="button">Undo</button>
  <button type="button">Keep</button>
</div>`,
    },
  },
};
