import type { Live } from "../patterns/live";

// Watermark's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from how AI tools mark what they make: the C2PA Content Credentials in ChatGPT's
// images (shown behind a "CR" pin), invisible watermarks such as Google's SynthID, the "Made with AI"
// and "AI info" labels social platforms read from the file, and the "Generated with" and
// "Co-authored-by" lines Codex and Claude Code add to text and commits. components/hax/v6/watermark.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Builds a record of how AI-made work was made into the file itself, so anyone can check it later.",
    solves: [
      "A label in the chat stays behind when the work leaves it. Once an image is downloaded, posted or screenshotted, nobody can tell an AI made it, or who edited it. Checkers that find nothing then imply a person made it.",
      "Watermark puts the record in the file: Content Credentials say what made it and who edited it, and an invisible watermark survives screenshots. Downloads keep both by default. A checker reads any image and says what it found, never that silence proves a person made it. Unlike Disclosure, it's about the file, not the chat.",
    ],
    steps: [
      { n: "01", title: "Attach credentials when it's made", text: "Made with Atlas, 16 Dec, in the image's metadata." },
      { n: "02", title: "Add each edit to the record", text: "Edited by Maya Chen: sky recoloured." },
      { n: "03", title: "Show them behind a small pin", text: "A CR pin on the image opens the record." },
      { n: "04", title: "Keep them on download", text: "Optional visible label. Removing metadata leaves the invisible watermark." },
      { n: "05", title: "Check any image honestly", text: "Credentials, watermark only, or nothing found, which proves nothing." },
    ],
    who: [
      { label: "One agent", marker: "applies", applies: true, note: "The person sees what their image carries and chooses what a download keeps." },
      { label: "Many agents only", marker: "applies", applies: true, note: "Another agent can read the credentials before reusing the image." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "primary setting", applies: true, note: "A channel reads the file and labels the post, whoever shares it." },
    ],
    spec: [{ t: "When " }, { t: "the agent makes or edits an image, or drafts text for someone", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "attaches a signed record and an invisible watermark that travel with the file", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "anyone who later sees, downloads or checks the work", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a multi-agent system with many people", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, downloads, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open the record, choose what a download keeps, or check an image", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The agent makes an image", "A person edits it", "Someone downloads or shares it", "Someone asks where an image came from", "The agent drafts an email or a commit"] },
        { title: "What the agent does", text: "It signs the file with who made it and each edit, and adds an invisible watermark. It keeps both on download unless asked, adds a visible label on request, and reports what it finds when checking." },
        { title: "What the receiver can do", text: "Open the record from the CR pin or AI info, keep or drop credentials and add a label on download, check any image, and keep or remove a \"Drafted with Atlas\" line." },
      ],
    },
    principles: [
      { role: "Primary", name: "Traceability", slug: "traceability", why: "The record of who made and edited the work stays in the file." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "A check says what it found and never claims more than that." },
    ],
    related: [
      { id: "disclosure", name: "Disclosure" },
      { id: "inpainting", name: "Inpainting" },
      { id: "caveat", name: "Caveat" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The image, with a pin that opens its Content Credentials -->
<figure class="ai-image">
  <img src="northwind-cover.png" alt="A lighthouse over a calm harbour at dusk">
  <button type="button" aria-label="Content Credentials" aria-haspopup="dialog">CR</button>
</figure>
<div role="dialog" aria-label="Content Credentials">
  <ol>
    <li>Made with Atlas · 16 Dec</li>
    <li>Edited by Maya Chen · sky recoloured · 17 Dec</li>
    <li>Invisible watermark · in the pixels</li>
  </ol>
</div>

<!-- Download: credentials kept by default, an optional visible label -->
<div role="menu" aria-label="Download">
  <div role="menuitemcheckbox" aria-checked="true">Keep Content Credentials</div>
  <div role="menuitemcheckbox" aria-checked="false">Add a visible "Made with AI" label</div>
  <p>Removing the credentials doesn't remove the invisible watermark.</p>
  <div role="menuitem">Download PNG</div>
</div>

<!-- A check that finds nothing says so, and no more -->
<p role="status"><strong>No credentials found.</strong> That doesn't prove a person made it.</p>`,
    },
  },
};
