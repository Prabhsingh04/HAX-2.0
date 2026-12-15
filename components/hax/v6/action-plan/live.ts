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
    summary: "Shows the plan for a task before any work starts: each step says what it touches and whether it will ask first; the person edits it inline or by message, then starts it, and the same list becomes the progress checklist.",
    solves: [
      "Agents now take on tasks that send email, edit files and change records across several apps. Claude Code and Codex answer a big request in plan mode with \"Here's my plan… Would you like to proceed?\"; ChatGPT's deep research shows its plan with Edit and Start. Done badly, the agent just starts, or shows a wall of text to approve as one block: the person can't see which steps send something or change a record, can't drop or reorder one without starting over, and finds out what was touched only afterwards.",
      "Action Plan proposes a short numbered list first. Each step names what it touches (the app, file or record, and whether it reads, edits, sends or updates) and says when it will stop to ask. The person rewords, removes, reorders or adds steps in place, or says what to change in a message and gets a revised plan. They pick how the run asks (auto-accept edits, or approve each change) and press Start; nothing runs before that, or before an auto-start countdown they chose ends. Once started, the same list ticks off as progress and pauses on the steps that ask.",
    ],
    steps: [
      { n: "01", title: "Propose before acting", text: "A short numbered list of steps; nothing runs yet." },
      { n: "02", title: "Say what each step touches", text: "The app, file or record, and whether it reads, edits, sends or updates." },
      { n: "03", title: "Mark the steps that ask", text: "Sending and updating always ask; edits ask if the person chose to approve each change." },
      { n: "04", title: "Let the person change it", text: "Reword, remove, reorder or add steps in place, or say what to change in a message." },
      { n: "05", title: "Start, then track the same list", text: "Start runs it; the plan ticks off as progress and pauses where it asks." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person reviews Atlas's plan, edits it, picks how it asks, and starts it." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared plan shows its progress in the channel; only its owner can change or start it, and others can suggest a step." },
    ],
    spec: [{ t: "When " }, { t: "a task has several steps, or any step sends, edits or updates something", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "proposes a plan that says what each step touches and which steps will ask, and waits", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who asked, and anyone the plan is shared with", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to edit the steps, ask for changes, choose how it asks, and start or stop it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A request needs several steps", "A step would send something, edit a file or update a record", "Plan mode is on (always, or only for big tasks)", "The person asks for changes to a proposed plan"] },
        { title: "What the agent does", text: "It proposes a short numbered plan before acting, names what each step touches and whether it reads, edits, sends or updates, marks the steps that will ask first, revises the plan when asked, and runs nothing until Start (or an auto-start countdown the person turned on). Once started, it ticks the same list off and pauses on each step that asks." },
        { title: "What the receiver can do", text: "Reword, remove, reorder or add steps; ask for changes in a message; choose auto-accept edits or approve each change; start, or let the countdown start it; allow or skip a step that asks; stop and resume; suggest a step on a shared plan; and choose when Atlas plans first." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "Nothing runs until the person starts it, and every step can be changed first." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each step says what it touches and whether it will ask, before anything happens." },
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
