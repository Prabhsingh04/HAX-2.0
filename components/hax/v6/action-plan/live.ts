import type { Live } from "../patterns/live";

// Action Plan's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 14 Dec from how Claude Code and Codex propose a plan in plan mode ("Would you like to
// proceed?" with auto-accept edits, approve each change, or keep planning), how ChatGPT's deep research
// shows a plan to Edit or Start with a countdown, and how Cursor and Codex tick the same to-do list off
// as the work runs. components/hax/v6/action-plan.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Shows the steps of a task before any work starts, so the person can edit them and press Start. The same list then tracks progress.",
    solves: [
      "Agents now send email, edit files and change records across apps. Done badly, the agent just starts, or shows a wall of text to approve as one block. The person can't see which steps send or change something, or drop one without starting over.",
      "Action Plan proposes a short numbered list first. Each step names what it touches and whether it will stop to ask. The person edits steps in place or by message, picks how the run asks, and presses Start. Nothing runs before that. Then the same list ticks off as progress.",
    ],
    steps: [
      { n: "01", title: "Propose before acting", text: "A short numbered list of steps; nothing runs yet." },
      { n: "02", title: "Say what each step touches", text: "The app, file or record, and whether it reads, edits, sends or updates." },
      { n: "03", title: "Mark the steps that ask", text: "Sending and updating always ask. Edits ask if the person chose that." },
      { n: "04", title: "Let the person change it", text: "Reword, remove, reorder or add steps, or ask in a message." },
      { n: "05", title: "Start, then track the same list", text: "The plan ticks off as progress and pauses where it asks." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reviews Atlas's plan, edits it, and starts it." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Others see the plan's progress and can suggest a step, but only its owner changes or starts it." },
    ],
    spec: [{ t: "When " }, { t: "a task has several steps, or a step sends, edits or updates something", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "proposes a plan showing what each step touches and which will ask, then waits", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone it's shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to edit the steps, choose how it asks, and start or stop it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A request needs several steps", "A step would send, edit or update something", "Plan mode is on", "The person asks to change a proposed plan"] },
        { title: "What the agent does", text: "It proposes a numbered plan showing what each step touches and which steps ask. It runs nothing until Start, or a countdown the person chose. Then the same list ticks off, pausing at steps that ask." },
        { title: "What the receiver can do", text: "Edit steps in place or by message, choose auto-accept edits or approve each change, start it, allow or skip a step that asks, stop and resume, and choose when Atlas plans first." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing runs until the person starts it, and every step can be changed first." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each step says what it touches and whether it will ask." },
    ],
    related: [
      { id: "subtask-generation", name: "Subtask Generation" },
      { id: "processing-steps", name: "Processing Steps" },
      { id: "controls", name: "Controls" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- A plan proposed before any work starts -->
<section aria-label="Plan: Northwind renewal, 5 steps">
  <h3>Plan · Northwind renewal</h3>
  <p>5 steps · touches Salesforce, Google Drive, Google Sheets, Gmail · 2 ask you first</p>
  <ol>
    <li>Read Northwind's account, seats and open tickets
      <small>Salesforce · Northwind account · Reads</small></li>
    <li>Add Northwind's offer to the renewals tracker
      <small>Google Sheets · renewals-q1.xlsx · Edits</small></li>
    <li>Send Dana the renewal email with both options
      <small>Gmail · dana@northwind.com · Sends · <strong>Asks you first</strong></small></li>
  </ol>
  <p>Would you like to start?</p>
  <button type="button">Start</button>
  <button type="button" aria-haspopup="menu">Auto-accept edits</button> <!-- or: Approve each change -->
  <button type="button">Edit</button>
  <button type="button">Keep planning</button>
</section>

<!-- Once started, the same list is the progress checklist; a step that asks waits inline -->
<li aria-current="step">Send Dana the renewal email with both options
  <div role="group" aria-label="Send this email to Dana?">
    <p>Subject: Northwind's renewal: two options before 14 Feb</p>
    <button type="button">Send</button>
    <button type="button">Skip this step</button>
  </div>
</li>`,
    },
  },
};
