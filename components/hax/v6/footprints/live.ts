import type { Live } from "../patterns/live";

// Footprints' page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 10 Dec from how ChatGPT's agent (“Worked for …”), Codex (a task's changes to keep or undo)
// and Claude Code (checkpoints and /rewind) keep what an assistant changed. components/hax/v6/footprints.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Keeps a time-ordered record of what the assistant changed (sent, created, edited, deleted), each with before and after, so people can check it, undo it one change at a time, and export it.",
    solves: [
      "Once an assistant acts through connected tools, one request can move a meeting, send an email, update a CRM record and post in a channel. ChatGPT's agent ends a task with “Worked for 4m 12s”, which opens to every action; Codex shows a task's changes to keep or undo; Claude Code keeps a checkpoint before each change, and /rewind puts it back. Done badly, the answer says “Done” and nothing else, changes are buried among dozens of reads, nobody can tell what a change replaced, undo is all or nothing (or missing), an email that can't be unsent looks like it could be, and in a shared space anyone can undo anyone's work.",
      "Footprints ends the answer with one line that opens to each change in time order: when, which tool, on what, before → after, and whether it can be undone. Each change undoes on its own, and says what the undo will do before it runs; the undo is recorded too. What can't be undone says so. Reads stay hidden until asked for. History in the prompt box holds the whole session and exports it. In a shared channel anyone can see who the assistant acted for, but only that person or an admin can undo.",
    ],
    steps: [
      { n: "01", title: "Record every change", text: "When, which tool, on what, and before → after." },
      { n: "02", title: "Fold it under the answer", text: "“Worked for 4 min · 5 changes” opens to each one in time order." },
      { n: "03", title: "Undo one change at a time", text: "Say what the undo will do first; record the undo too." },
      { n: "04", title: "Say what can't be undone", text: "A sent email says so, and how to follow up." },
      { n: "05", title: "Keep the session, and share it safely", text: "History exports the log; in a channel only the owner or an admin can undo." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person opens what the agent changed, checks before and after, and undoes a change on its own." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A channel shows who the agent acted for and what it changed; only that person or an admin can undo." },
    ],
    spec: [{ t: "When " }, { t: "the assistant sends, creates, edits or deletes something", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "records each change with its time, tool, target, before and after, and whether it can be undone", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person it acted for, and anyone who can see the shared space", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, History, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to open the changes, undo one, show the reads, or export the session", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The assistant finishes a task that changed something", "Someone undoes a change", "Someone opens History or exports it", "A change shows in a shared channel"] },
        { title: "What the agent does", text: "It records each change with time, tool, target, before and after, folds them into one line under the answer, says what an undo will do before it runs, records the undo, says what can't be undone, keeps reads hidden until asked for, and limits undo in shared spaces to the person it acted for or an admin." },
        { title: "What the receiver can do", text: "Open the changes, undo one at a time, show the reads, open History for the whole session, export it as CSV, ask the owner of a shared change to undo it, and choose how long footprints are kept." },
      ],
    },
    principles: [
      { role: "Primary", name: "Traceability", slug: "traceability", why: "Every change the agent made is listed with what it replaced, and every undo is recorded too." },
      { role: "Also supports", name: "Control", slug: "control", why: "Each change can be undone on its own, and the undo says what it will do first." },
    ],
    related: [
      { id: "activity-record", name: "Activity Record" },
      { id: "controls", name: "Controls" },
      { id: "processing-steps", name: "Processing Steps" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- One line under the answer, opening to each change in time order -->
<button type="button" aria-expanded="true" aria-controls="changes">Worked for 4 min · 5 changes</button>
<ol id="changes" aria-label="What the assistant changed, in order">
  <li>
    <time>10:02</time> Updated event <span>Calendar</span>
    <p>Northwind renewal: <s>Thu 9 Jan, 10:00</s> → Tue 14 Jan, 10:00</p>
    <!-- Undo says what it will do before it runs -->
    <button type="button" aria-haspopup="dialog">Undo</button>
  </li>
  <li>
    <time>10:03</time> Sent email <span>Gmail</span>
    <p>To Dana Ito: "Renewal call moved to 14 Jan"</p>
    <p>Sent emails can't be unsent. Ask for a correction.</p>
  </li>
</ol>
<button type="button" aria-pressed="false">Show reads (14)</button>`,
    },
  },
};
