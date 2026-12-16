import type { Live } from "../patterns/live";

// Describe's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how people ask Claude and ChatGPT "what's in this?" or "explain this chart" about
// an attached image, ask for alt text, and ask Codex to explain a file. The person picks how it's
// described (Short, Detailed, For a screen reader, Explain the trend); the description names what it
// can't read and labels guesses; the person can point at one part and ask about just that; the alt
// text can be copied or inserted where the image is used. components/hax/v6/describe.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Describes an image, chart or file in plain words when asked, at the depth the person picks, and says what it couldn't read.",
    solves: [
      "People ask an agent what a chart shows, for alt text, or what a file means. Done badly, the answer reads values confidently off a cropped axis, fills in tiny text with a guess, and comes in one fixed length that suits nobody.",
      "Describe lets the person pick the kind of description: one line of alt text, detailed, for a screen reader, or the trend. It lists what it couldn't read and labels guesses. The person can point at one part and ask about just that, and copy or insert the alt text.",
    ],
    steps: [
      { n: "01", title: "Take what the person points at", text: "An attached chart, screenshot or file, and their question." },
      { n: "02", title: "Describe it the way they picked", text: "Short alt text, detailed, for a screen reader, or the trend." },
      { n: "03", title: "Name what it can't read", text: "A cropped axis label or tiny text, never filled in. Guesses are labelled." },
      { n: "04", title: "Answer about one part", text: "Click a part or pick it from a menu; the answer covers only that." },
      { n: "05", title: "Put the alt text to use", text: "Copy it, or insert it where the image is used, with Undo." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person picks how it's described, asks about parts, and uses the alt text." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Anyone in a channel can ask for a description of a posted image, shown only to them." },
    ],
    spec: [{ t: "When " }, { t: "a person asks what an image, chart or file shows", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "describes it at the depth they picked and names what it couldn't read", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or a channel member who asked for themselves", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to change the depth, ask about one part, or copy or insert the alt text", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A person attaches a chart or screenshot and asks what's in it", "A person asks for alt text", "A person asks what a file means", "A person points at one part"] },
        { title: "What the agent does", text: "It describes at the picked depth, says what it's sure of, lists what it couldn't read, and labels guesses. Asked about one part, it answers about that part only." },
        { title: "What the receiver can do", text: "Change the depth, open the data, ask about a part by clicking it or from a menu, copy the alt text, or insert it where the image is used and undo." },
      ],
    },
    principles: [
      { role: "Primary", name: "Clarity", slug: "clarity", why: "The description says plainly what is there and what couldn't be read." },
      { role: "Also supports", name: "Control", slug: "control", why: "The person picks the depth and the part, and where the alt text goes." },
    ],
    related: [
      { id: "visual-input", name: "Visual Input" },
      { id: "summary", name: "Summary" },
      { id: "caveat", name: "Caveat" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- How to describe it, in the prompt box -->
<button type="button" aria-haspopup="menu">Describe as: Detailed</button>
<!-- menu: Short (alt text) · Detailed · For a screen reader · Explain the trend -->

<!-- The description: what it shows, then what it couldn't read -->
<section aria-label="Atlas's description: Detailed">
  <p>A line chart titled "Weekly active users, Q4 2026". It climbs from about 4.1 to 6.2, with one dip in the week of 23 Nov.</p>
  <div role="group" aria-label="What I couldn't read">
    <p>The y-axis label is cut off at the left edge, so I can't confirm the unit.</p>
    <p>The note under the chart is too small to read.</p>
  </div>
  <button type="button">Copy alt text</button>
  <button type="button" aria-haspopup="menu">Insert as alt text</button>
</section>

<!-- Point at one part: each region of the image is a button -->
<button type="button" aria-label="Ask about the dip in late November"></button>`,
    },
  },
};
