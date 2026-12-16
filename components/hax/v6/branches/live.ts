import type { Live } from "../patterns/live";

// Branches' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's "Branch in new chat" opens a new chat under a "Branched from …"
// line that links back, how ChatGPT and Claude keep edited messages behind a "‹ 1 / 2 ›" pager, and how
// Codex runs a task in its own copy of the repo so main is untouched, then compares and applies only
// what's wanted. Here branches are named, listed, compared, and one answer can be brought back.
// components/hax/v6/branches.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets people try another direction from any message in a separate branch, while the original chat stays exactly as it was.",
    solves: [
      "Trying an idea mid-chat changes the chat. Done badly, a what-if like 15% instead of 12% buries the agreed offer. Or the person copies everything into a new chat and loses track of which version said what.",
      "Branches opens a new path from a chosen message, with a Branched from line that links back. The original never changes. Each branch is named and listed with where it split. Two paths can be compared side by side, and one answer brought back, marked as from the branch.",
    ],
    steps: [
      { n: "01", title: "Branch from a message", text: "“…” on Atlas's message, then Branch in new chat." },
      { n: "02", title: "Say where it came from", text: "Branched from: Pricing for Northwind · message 3, with a link back." },
      { n: "03", title: "Name and list every branch", text: "Where each split, when, and how far it went. Rename any." },
      { n: "04", title: "Compare two paths", text: "Side by side from where they part, with what differs on top." },
      { n: "05", title: "Bring back one answer", text: "Copied into the main chat, marked as from the branch, with Undo." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person tries a what-if in a branch, compares it, and keeps the original intact." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared link shows only the main chat unless the owner shares her branches." },
    ],
    spec: [{ t: "When " }, { t: "the person wants to try another direction from a message", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "opens a named branch that links back, and leaves the original unchanged", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who branched, and anyone they share the chat with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared link and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to rename, switch, compare, or bring one answer back", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A what-if would change an agreed answer", "Two approaches need trying in parallel", "A chat needs a version for another reader", "A task should run without touching main"] },
        { title: "What the agent does", text: "It copies the chat up to the chosen message into a branch that says where it came from. It names the branch after its first answer, lists it, and never changes the original." },
        { title: "What the receiver can do", text: "Open or rename any branch, go back to the original, compare two paths with what differs on top, bring one answer back (or undo it), and choose whether a shared link includes branches." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Trying an idea never changes the chat the person already agreed on." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every branch says where it split, and anything brought back says which branch it came from." },
    ],
    related: [
      { id: "reply", name: "Reply" },
      { id: "regenerate", name: "Regenerate" },
      { id: "variations", name: "Variations" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The branch: where it came from, with a link back; the original is unchanged -->
<header>
  <h3>15% if signed by 31 Jan</h3>
  <p>Branched from: <a href="/chat/pricing-northwind#message-3">Pricing for Northwind</a> · message 3</p>
  <button type="button" aria-haspopup="dialog">Branches</button>
  <button type="button" aria-pressed="false">Compare</button>
</header>
<div role="separator" aria-label="Branch starts after message 3"></div>

<!-- The Branches list: every path, where it split and how far it went -->
<ul aria-label="Branches">
  <li><button type="button">Pricing for Northwind</button> Main chat · 4 messages</li>
  <li><button type="button" aria-current="true">15% if signed by 31 Jan</button>
    From message 3 · goes to message 4 · Today, 2:14 PM
    <button type="button" aria-label="Rename 15% if signed by 31 Jan">✎</button></li>
</ul>

<!-- One answer brought back into the main chat, marked as from the branch -->
<section aria-label="Atlas, message 5, brought back from a branch">
  <p>From branch “15% if signed by 31 Jan” · message 4
    <a href="/chat/pricing-northwind/branch-15">Open branch</a> <button type="button">Undo</button></p>
  <p>At 15% off, 90 seats come to €153k a year, €5k less than the 12% offer.</p>
</section>`,
    },
  },
};
