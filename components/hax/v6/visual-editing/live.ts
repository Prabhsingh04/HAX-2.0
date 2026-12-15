import type { Live } from "../patterns/live";

// Visual Editing's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 16 Dec from how Claude's artifacts and design tools' visual edit modes (v0's Design Mode,
// Lovable's Visual Edits) let people click an element on a generated page and change its text,
// colour, size, spacing or order directly, with no AI round-trip; how ChatGPT's canvas uses sliders
// and keeps the code in step; and how "ask about this element" scopes a prompt to one element.
// components/hax/v6/visual-editing.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets the person click a part of a page the agent made and change it directly, at once, without another prompt.",
    solves: [
      "A generated page is close but not right: one heading too long, a button the wrong colour, two sections in the wrong order. Done badly, each fix is a new prompt. The agent rewrites the whole page, takes time, and may change parts that were fine.",
      "Visual Editing adds an Edit mode. A click selects an element; a second click edits its text in place. A slider sets size or spacing, and sections move by drag or Move up / Move down. Edits show at once, with no AI. Each is marked, with Undo and Reset, and the code keeps up.",
    ],
    steps: [
      { n: "01", title: "Turn on Edit", text: "The page Atlas built becomes something you can point at." },
      { n: "02", title: "Select an element", text: "Click it, or Tab to it and press Enter." },
      { n: "03", title: "Change it directly", text: "Text in place, colour, size or spacing, or move a section." },
      { n: "04", title: "See what changed", text: "A mark on each edit, the list of changes, Undo, Redo and Reset." },
      { n: "05", title: "Ask Atlas about one part", text: "Only that element is sent, and only it changes." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person fixes the agent's page by hand and asks it only about one part." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates see the edited page and can compare it with the agent's version." },
    ],
    spec: [{ t: "When " }, { t: "a generated page or artifact needs small changes", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "lets the person select an element and change it directly, without a new prompt", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked for it, and teammates it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to edit, move, undo or reset, or ask about one element", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The agent built a page, slide or artifact", "A word, colour or size is off", "Sections are in the wrong order", "One part needs the agent, the rest doesn't"] },
        { title: "What the agent does", text: "It shows the page with an Edit mode. Direct edits apply at once and never call the agent. Each is marked and listed, the code follows, and Ask Atlas sends only the selected element." },
        { title: "What the receiver can do", text: "Select, edit text in place, pick a colour, set size or spacing on a slider, drag or move sections, undo, redo, reset to the agent's version, or ask about one element." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Small fixes are the person's own, exact and instant, with no prompt." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every change is marked and listed, so the person sees what differs from the agent's version." },
    ],
    related: [
      { id: "inpainting", name: "Inpainting" },
      { id: "shared-vision", name: "Shared Vision" },
      { id: "parameters", name: "Parameters" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- The page the agent built, with Preview / Code and Edit -->
<section aria-label="Northwind renewal page">
  <div role="group" aria-label="View">
    <button type="button" aria-pressed="true">Preview</button>
    <button type="button" aria-pressed="false">Code</button>
  </div>
  <button type="button" aria-pressed="true">Edit</button>

  <!-- The selection: what's selected and what can be done to it -->
  <div role="toolbar" aria-label="Heading selected">
    <button type="button">Edit text</button>
    <button type="button" aria-haspopup="dialog">Size</button> <!-- a slider; changes show as it moves -->
    <button type="button">Ask Atlas</button> <!-- attaches only this element to the prompt box -->
  </div>

  <!-- Each element is a button in Edit: Enter selects, Enter again edits the text in place -->
  <button type="button" data-el="headline" aria-pressed="true">Dana, let's plan Northwind's next year</button>

  <!-- A section's handle: drag it, or Alt+Up / Alt+Down -->
  <button type="button" aria-pressed="false" aria-describedby="move-hint">Options section</button>

  <!-- What changed, with Undo, Redo and Reset -->
  <button type="button" aria-haspopup="dialog">4 changes</button>
  <button type="button">Undo</button>
  <button type="button" disabled>Redo</button>
  <button type="button">Reset to Atlas's version</button>
</section>`,
    },
  },
};
