import type { Live } from "../patterns/live";

// Inpainting's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how ChatGPT's image editor works: open a generated image, paint over a part with
// Select (with a brush size and Clear selection), describe the change for that part only, and get it back
// as a new version to compare, page between and undo; the rest of the image stays the same. A named-area
// menu does the same from the keyboard. components/hax/v6/inpainting.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets the person select one part of an image and describe a change for it. Only that part is redrawn; the rest stays the same.",
    solves: [
      "An image is nearly right, but one part is wrong: the boat, the sky, a colour. Done badly, the only fix is a new prompt. The whole image is redrawn, and the parts that were fine change or disappear.",
      "Inpainting lets the person paint over the part to change, or pick it by name, then say what to change there. Only that area is redrawn, as in ChatGPT's image editor. The edit comes back as a new version to compare with the one before, with Undo. Unlike Variations, it never makes a whole new image.",
    ],
    steps: [
      { n: "01", title: "Open the image to edit", text: "Edit opens it with the Select brush on." },
      { n: "02", title: "Select the part to change", text: "Paint over it, set the brush size, or pick an area by name." },
      { n: "03", title: "Describe the change", text: "The prompt box shows what's selected and edits only that." },
      { n: "04", title: "Redraw only that area", text: "Only the selection changes while it works. Stop leaves the image as it was." },
      { n: "05", title: "Keep it as a new version", text: "Compare with the one before, page between versions, or Undo." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person selects a part, says what to change, and keeps or undoes the edit." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates see which part was edited, can view the original, and can ask for a part to change." },
    ],
    spec: [{ t: "When " }, { t: "one part of a generated image needs to change", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "redraws only the selected area as described and keeps it as a new version", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person editing the image, and teammates it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "an image editor in chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to select an area, describe the change, stop, compare, page between versions or undo", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["One part of an image is wrong", "Something should be added in one place", "Something should be removed", "A teammate asks for one part to change"] },
        { title: "What the agent does", text: "It redraws only inside the selection and keeps everything outside it. The edit is a new version, and earlier ones are kept. An edit it won't make is refused in plain words, and the image stays as it was." },
        { title: "What the receiver can do", text: "Paint or pick an area, change the brush size, clear the selection, describe the change, stop it, compare before and after, page between versions, undo and redo." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person decides exactly which part changes, and every version is kept." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "The selection, the edit and the before and after are all on screen." },
    ],
    related: [
      { id: "visual-editing", name: "Visual Editing" },
      { id: "variations", name: "Variations" },
      { id: "regenerate", name: "Regenerate" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The editor: a brush, its size, a named-area menu for the keyboard, and Clear -->
<div role="group" aria-label="Selection tools">
  <button type="button" aria-pressed="true">Select</button>
  <button type="button" aria-haspopup="dialog">Size</button> <!-- a slider -->
  <button type="button" aria-haspopup="menu">Select an area</button> <!-- Sky, Lighthouse, Boat, Sea -->
  <button type="button">Clear selection</button>
</div>
<svg role="img" aria-label="Version 1, the original cover. Selected: Boat">…</svg>

<!-- The prompt box edits only the selection -->
<form>
  <span>Selected: Boat <button type="button" aria-label="Clear selection">×</button></span>
  <label for="edit" class="sr-only">Describe the edit</label>
  <textarea id="edit" placeholder="Describe the change"></textarea>
  <button type="submit" aria-label="Edit the selected area">↑</button>
  <p>Only the selected area changes. The rest stays as it is.</p>
</form>

<!-- The result: a new version, with the one before kept -->
<div role="group" aria-label="Versions">
  <button type="button" aria-label="Previous version">‹</button> Version 2 of 2
  <button type="button" aria-label="Next version" disabled>›</button>
</div>
<button type="button" aria-pressed="false">Compare</button>
<button type="button" aria-label="Undo edit">Undo</button>`,
    },
  },
};
