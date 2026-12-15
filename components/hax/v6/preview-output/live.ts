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
    summary: "Shows a quick, cheap preview of the output first, clearly labelled, so the person can pick and adjust it before paying for the full render.",
    solves: [
      "Some outputs, like a high-res image or a video, take long or cost real credits to make. Made in full straight away, one wrong guess wastes the whole render. Done badly, the preview looks final, the full result comes out different, or its cost is a surprise.",
      "Preview Output draws the same output cheaply first: low-res, labelled Preview, about 4 s and 1 credit. The person picks a draft and adjusts it, and each change is a new cheap preview. Generate full shows its time and credits before it starts, can be stopped without charge, and keeps the preview's framing and light.",
    ],
    steps: [
      { n: "01", title: "Render a cheap preview first", text: "Low-res drafts in seconds, for a credit." },
      { n: "02", title: "Label it as a preview", text: "Marked Preview, so nobody takes it for the final result." },
      { n: "03", title: "Let the person pick and adjust", text: "Pick a draft, then change it by message or from the Adjust menu." },
      { n: "04", title: "Show the full render's cost", text: "1920×1080, about 40 s, 8 credits, on Generate full." },
      { n: "05", title: "Keep what the preview showed", text: "The full result keeps the preview's composition, light and framing." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person adjusts the preview in chat and starts the full render when it's right." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates can approve a preview in the channel before the full render spends team credits." },
    ],
    spec: [{ t: "When " }, { t: "an output takes long or costs real credits to make in full", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows a cheap, labelled preview of the same output first, with the full render's cost", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, or the team approving it", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to pick, adjust, approve, generate in full, stop or skip the preview", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["An image, video or other slow render", "A generation that costs more than a credit or two", "A change to files (a diff first)", "The person asks to see it first"] },
        { title: "What the agent does", text: "It renders the same output cheaply and labels it Preview. Each change makes a new cheap preview. Generate full states the size, time and credits, is charged only when it finishes, and keeps the preview's look." },
        { title: "What the receiver can do", text: "Pick a draft, adjust it by menu or message, generate in full, stop without charge, skip the preview, approve or ask for a change in a shared channel, and set when previews come first." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing costly starts until the person has seen a cheap version and said go." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The preview is labelled as one, and the full render shows its cost before it starts." },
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
