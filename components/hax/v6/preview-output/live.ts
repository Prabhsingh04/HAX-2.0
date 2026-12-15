import type { Live } from "../patterns/live";

// Preview Output's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 14 Dec from how Claude, ChatGPT and Codex show a cheap, fast render of the same output before
// the expensive full one: ChatGPT and Sora's quick low-res drafts, thumbnails and storyboards, with the
// full render's time and cost on its button; Claude's quick preview of an artifact before the full
// build; Codex's diff before it's applied. components/hax/v6/preview-output.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Shows a quick, low-cost render of the same output, clearly labelled as a preview, so the person can pick and adjust it before starting the full generation, whose time and cost are on its button.",
    solves: [
      "Some outputs take a long time or cost real money to make: a high-resolution image, a video, a long document, a change across a codebase. Generated in full straight away, a wrong guess about the framing, the light or the shape costs the whole render, and the person only finds out at the end. ChatGPT and Sora show quick low-res drafts or a storyboard first, Claude previews an artifact before building it, and Codex shows the diff before applying it. Done badly, the preview looks like the final result, the full one comes out different, or the full render starts with no word of how long it takes or what it costs.",
      "Preview Output draws the same output cheaply first: low-res, labelled Preview, with what it took (about 4 s, 1 credit). The person picks a draft and changes it by message or from a menu, each change a new preview at the same small cost. Generate full says the size, the time and the credits before it starts; the render sharpens over the picked preview, can be stopped without charge, and the full result keeps the preview's composition, light and framing.",
    ],
    steps: [
      { n: "01", title: "Render a cheap preview first", text: "Low-res drafts in seconds, for a credit, before anything costly." },
      { n: "02", title: "Label it as a preview", text: "Marked Preview and low-res, never taken for the final result." },
      { n: "03", title: "Let the person pick and adjust", text: "Pick a draft; change it by message or from the Adjust menu." },
      { n: "04", title: "Say the full render's time and cost", text: "1920×1080, about 40 s, 8 credits, on Generate full itself." },
      { n: "05", title: "Keep what the preview showed", text: "The full result matches the preview's composition, light and framing." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person sees the preview in their chat, adjusts it, and starts the full render when it's right." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A preview posted in a team channel lets others approve it or ask for a change before the full render spends the team's credits." },
    ],
    spec: [{ t: "When " }, { t: "an output takes long or costs real credits to generate in full", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "renders a cheap, labelled preview of the same output first, with the full render's time and cost", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or the team asked to approve it", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to pick, adjust, approve, generate in full, stop or skip the preview", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["Before an image, video or other render that takes more than a few seconds", "Before a generation that costs more than a credit or two", "Before a change is applied to files (a diff first)", "Whenever the person asks to see it first"] },
        { title: "What the agent does", text: "It renders the same output cheaply (low-res, without fine detail), labels it Preview, says what the preview took, and offers drafts to pick from. Each change by message or from the Adjust menu makes a new preview at the same small cost. Generate full says the size, time and credits; the render sharpens over the picked preview, is charged only when it finishes, and keeps the preview's composition, light and framing." },
        { title: "What the receiver can do", text: "Pick a draft, change the shape or light from the menu or by message, generate in full, stop the full render without charge, compare the full result with its preview, skip the preview from the prompt box, approve or ask for a change in a shared channel, and choose when previews come first and how many drafts they show." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing costly starts until the person has seen it cheaply and chosen to go ahead." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The preview says it's a preview, and the full render says its time and cost before it starts." },
    ],
    related: [
      { id: "draft-mode", name: "Draft Mode" },
      { id: "sample-response", name: "Sample Response" },
      { id: "cost-estimates", name: "Cost Estimates" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- Low-res previews of the same image, labelled as previews -->
<div role="group" aria-label="Previews, round 1">
  <p>Preview · low-res drafts, not the final image</p>
  <div role="group" aria-label="Pick a preview">
    <button type="button" aria-pressed="true" aria-label="Preview 1: lighthouse on the right cliff, a boat in the harbour">…</button>
    <button type="button" aria-pressed="false" aria-label="Preview 2: lighthouse on the left, low sun over open water">…</button>
  </div>
  <button type="button" aria-haspopup="menu">Adjust</button> <!-- shape, light: each makes new previews, 1 credit -->
  <span>1920×1080 · about 40 s · 8 credits</span>
  <button type="button">Generate full: Preview 1</button>
  <p>This round took 4 s and 1 credit</p>
</div>

<!-- The full render: it sharpens over the picked preview, and can be stopped without charge -->
<section aria-label="Full image" aria-busy="true">
  <div role="progressbar" aria-label="Full image progress" aria-valuenow="45" aria-valuemin="0" aria-valuemax="100"></div>
  <p>About 22 s left · 8 credits when it finishes. Stopping costs nothing.</p>
</section>
<button type="button" aria-label="Stop the full image">■</button>

<!-- Done: it matches the preview -->
<p>Matches Preview 1: the same composition, light and framing, at full detail.</p>`,
    },
  },
};
