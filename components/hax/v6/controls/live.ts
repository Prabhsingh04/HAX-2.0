import type { Live } from "../patterns/live";

// Controls' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts). Rebuilt on
// 10 Dec from how Claude, ChatGPT and Codex let people stop, pause and steer an agent while it works.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets people stop, pause or redirect the agent while it works, from where the work is; a stop says exactly what was kept, what was discarded and what never started.",
    solves: [
      "Agents now run for minutes, writing, editing and filing on someone's behalf. Claude, ChatGPT and Codex turn Send into Stop while they work and keep what was already written; Claude Code also stops on Esc; Codex and Claude Code let a message typed mid-run wait for the next step or steer the work from there; ChatGPT's agent can be paused and asks before anything consequential. Done badly, Stop hides in a menu or asks \"Are you sure?\", a pause leaves an item half-done, nobody can tell what a stop kept, a correction silently rewrites work already finished, and anyone in a channel can halt someone else's run without a trace.",
      "Controls puts Stop in the prompt box, where Send was, and on Esc, with no confirmation. Pause waits for the current item, so nothing is left half-done, and Resume carries on from there. A stop lists what's kept, what was discarded and what never started, with Resume and Undo. A correction typed while it works says which item it applies from and can be withdrawn until then. Sending always waits for the person. In a shared run, only the person who started it or an admin can pause or stop it, unless the team allows anyone, and it says who did.",
    ],
    steps: [
      { n: "01", title: "Put Stop where Send was", text: "In the prompt box while it works, and on Esc. No confirmation." },
      { n: "02", title: "Pause at a clean point", text: "After the current item, so nothing is left half-done; then Resume." },
      { n: "03", title: "Say what a stop kept", text: "What's saved, what was discarded and what never started, with Resume and Undo." },
      { n: "04", title: "Take corrections mid-run", text: "Each says which item it applies from, and can be withdrawn until then." },
      { n: "05", title: "Guard shared runs", text: "Only the owner or an admin stops it, unless the team allows anyone; it says who did." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person stops, pauses or corrects the run from the prompt box and the progress beside it." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Others in a channel see the run and can ask its owner to pause; if the team allows it, they can stop it, and the run says who did." },
    ],
    spec: [{ t: "When " }, { t: "the agent is working on someone's behalf, item by item", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "keeps Stop, Pause and corrections where the work is, and says what a stop kept", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who started the run, and anyone watching it", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent exchange, or a shared channel", slot: "level" }, { t: ", through" }, { t: " " }, { t: "the prompt box, the progress in chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to stop, pause, resume, correct, withdraw a correction, undo, or ask the owner to pause", slot: "responses" }, { t: "." }],
    specMore: {
      summary: "See triggers, actions, and spec parts",
      legend: [
        { slot: "trigger", label: "Trigger", text: "The moment that sets it off." },
        { slot: "mode", label: "Mode", text: "What kind of input it is." },
        { slot: "audience", label: "Audience", text: "Who receives it." },
        { slot: "level", label: "Dimension", text: "The participant dimension for the exchange." },
        { slot: "channel", label: "Channel", text: "Chat, settings, shared UI, or a message between agents." },
        { slot: "responses", label: "Responses", text: "What the receiver can do back." },
      ],
      facts: [
        { title: "When it happens", items: ["A reply or task is running", "The person wants to stop, pause or change course", "A correction is typed while it works", "A run in a channel is watched by others"] },
        { title: "What the agent does", text: "It turns Send into Stop and stops on Esc without asking, pauses after the current item, lists what a stop kept, discarded and never started, applies a correction from the next item and lets it be withdrawn until then, never sends without the person, and in a channel limits who can stop a run and says who did." },
        { title: "What the receiver can do", text: "Stop, pause, keep going, resume from where it stopped, undo what the run did, send or withdraw a correction, ask the owner to pause, and choose what a stop does and who can stop shared runs." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "People can interrupt or redirect the agent at any moment, from where the work is." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "A stop says exactly what was kept, discarded and never started." },
    ],
    related: [
      { id: "processing-steps", name: "Processing Steps" },
      { id: "streaming", name: "Streaming" },
      { id: "footprints", name: "Footprints" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- While it works, Send becomes Stop (and Esc stops); a typed message steers from the next item -->
<form class="composer">
  <p class="composer__queued">Applies from email 9: Mention the 5% discount
    <button type="button" aria-label="Withdraw: Mention the 5% discount">×</button></p>
  <textarea aria-label="Correct Atlas while it works" placeholder="Correct Atlas while it works, or press Esc to stop"></textarea>
  <button type="button" aria-label="Stop Atlas">■</button>
</form>

<!-- Pause sits beside the progress, and waits for the current item -->
<div role="group" aria-label="Renewal emails">
  <div role="progressbar" aria-valuemin="0" aria-valuemax="12" aria-valuenow="7" aria-valuetext="7 of 12"></div>
  <p>Writing email 8 of 12: Northwind</p>
  <button type="button">Pause</button>
</div>

<!-- A stop says what it kept, discarded and never started -->
<section aria-label="What the stop kept">
  <p>Stopped by you at email 8.</p>
  <ul>
    <li>7 drafts saved in Gmail. Nothing was sent.</li>
    <li>Email 8 (Northwind) was half-written and is discarded.</li>
    <li>4 emails not started.</li>
  </ul>
  <button type="button">Resume from email 8</button>
  <button type="button">Undo the 7 drafts</button>
</section>`,
    },
  },
};
