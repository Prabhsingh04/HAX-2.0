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
    summary: "Says in plain words which claims need checking and why, and lets people check one with a click.",
    solves: [
      "An answer reads as equally sure from start to finish, even when one figure is a week old and another is a guess. A percentage doesn't help. The model can't measure its own accuracy that well, so a score looks more exact than it is.",
      "Confidence Indicators quietly underlines the claims that need checking. Each opens to why, in plain words: old data, an estimate, no source, or sources that disagree. Check this looks again and strikes through what changed. A line under the answer says what wasn't checked.",
    ],
    steps: [
      { n: "01", title: "Chip what has a source", text: "A claim from a document, a system or the web ends with its source." },
      { n: "02", title: "Underline what needs checking", text: "A quiet dotted line that opens to why. No colour scale." },
      { n: "03", title: "Say why in words", text: "\"From the 3 Dec export, 7 days old\". Never a percentage." },
      { n: "04", title: "Check it on request", text: "Check this looks again and strikes through the old wording." },
      { n: "05", title: "Say what it was based on", text: "What was read, and what wasn't (\"didn't search the web\")." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees which claims to check before acting, and checks them in place." },
      { label: "Many agents only", marker: "", applies: true, note: "A receiving agent gets each claim's status as data, so an estimate isn't passed on as fact." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared answer keeps its markers, and anyone's check updates it for everyone, with who and when." },
    ],
    spec: [{ t: "When " }, { t: "claims rest on old data, an estimate, no source, or sources that disagree", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "marks those claims and says why in words, not a score", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person reading, and anyone it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to read why, check one or all, or leave them", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A claim rests on data that may be out of date", "A figure is an estimate", "A claim has no source", "Two sources disagree"] },
        { title: "What the agent does", text: "It chips sourced claims, underlines the ones to check and says why, checks a claim when asked, and says what it didn't check. It never shows a percentage." },
        { title: "What the receiver can do", text: "Read why a claim needs checking, check one or all, see what changed, and choose whether claims are marked or checked before answering." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "People see which claims to rely on and which to check." },
      { role: "Also supports", name: "Traceability", slug: "traceability", why: "A checked claim shows what it said before and its new source." },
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
