import type { Live } from "../patterns/live";

// Confidence Indicators' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Rebuilt on 13 Dec from how Claude, ChatGPT and Codex say how sure they are: in words, never as a
// score; a source chip after each searched claim; the standing "can make mistakes" line under the
// prompt box; and, in Codex, what was checked and what wasn't. components/hax/v6/confidence-indicators.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Says in plain words which claims in an answer need checking and why (old data, an estimate, no source, sources that disagree), lets people check one with a click, and shows what changed.",
    solves: [
      "An answer reads as equally sure from start to finish, even when one figure is a week old and another is a guess. A percentage doesn't help: the model can't measure its own accuracy that precisely, so a score looks more exact than it is. Claude, ChatGPT and Codex don't show one; they hedge in words, chip the claims that came from a source, and say what they checked.",
      "Confidence Indicators leaves sourced claims with their source and quietly underlines the ones that need checking. Each opens to why, in plain words, with Check this, which searches or re-reads the source and strikes through what changed. A line under the answer says what it was based on and what wasn't checked.",
    ],
    steps: [
      { n: "01", title: "Chip what has a source", text: "A claim from a document, a system or the web ends with its source, as in search answers." },
      { n: "02", title: "Underline what needs checking", text: "A quiet dotted line, no colour scale. It opens to why: old data, an estimate, no source, or sources that disagree." },
      { n: "03", title: "Say why in words", text: "\"From the 3 Dec export, 7 days old\". Never a percentage." },
      { n: "04", title: "Check it on request", text: "Check this searches or re-reads; the old wording is struck through, with where the new one came from." },
      { n: "05", title: "Say what it was based on", text: "What was read and when, and what wasn't checked (\"didn't search the web\"), as Codex reports its checks." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees which claims to check before acting on the answer, and checks them in place." },
      { label: "Many agents only", marker: "", applies: true, note: "A receiving agent gets each claim's status and reason as data, so it doesn't pass an estimate on as a fact." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared answer keeps its markers; a check by anyone updates it for everyone, with who checked and when." },
    ],
    spec: [{ t: "When " }, { t: "an answer includes claims from old data, an estimate, no source, or sources that disagree", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "marks those claims and says why in plain words, with no score", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person reading the answer, and anyone it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open the reason, check a claim or all of them, or leave it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A claim comes from data that may be out of date", "A figure is an estimate, not something anyone said", "A claim has no source the agent read", "Two sources say different things"] },
        { title: "What the agent does", text: "It chips sourced claims with their source, underlines the ones that need checking, says why in plain words, checks a claim when asked and strikes through what changed, lists what the answer was based on and what it didn't check, keeps markers on shared copies, and never shows a percentage." },
        { title: "What the receiver can do", text: "Open why a claim needs checking, check it or check them all, see what changed and where the new wording came from, see what the answer was based on, and choose whether claims are marked or checked before answering." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "People see which claims to rely on and which to check, and why, in words rather than a score." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every checked claim shows what it said before and where the new wording came from." },
    ],
    related: [
      { id: "citations", name: "Citations" },
      { id: "caveat", name: "Caveat" },
      { id: "certainty-boundary", name: "Certainty Boundary" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<article aria-label="Atlas's answer">
  <!-- A sourced claim ends with its source -->
  <p>Northwind renews on 14 Feb for €180k a year <a class="source-chip" href="#crm">Salesforce</a>.
    <!-- A claim that needs checking: a quiet underline that opens to why, in words, never a score -->
    <button type="button" class="needs-check" aria-haspopup="dialog" aria-expanded="false"
      aria-description="Old data: needs checking">Active seats are down 38% since November</button>.</p>
</article>

<div role="dialog" aria-label="Why to check: Old data" hidden>
  <p>Was right on 3 Dec; may have moved since.</p>
  <p>From the usage export of 3 Dec, which is 7 days old.</p>
  <button type="button">Check this</button>
</div>

<!-- After checking: the old wording struck through, the new one with its source -->
<p><s>Active seats are down 38% since November</s> Active seats are down 39% since November
  <a class="source-chip" href="#usage">Usage · today</a></p>

<!-- What the answer was based on, and what it didn't check -->
<button type="button" aria-expanded="false" aria-controls="basis">Based on 5 sources · didn't search the web</button>

<p class="composer-note">Atlas can make mistakes. Check important info.</p>`,
    },
  },
};
