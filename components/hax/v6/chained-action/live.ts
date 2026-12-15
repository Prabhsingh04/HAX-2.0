import type { Live } from "../patterns/live";

// Chained Action's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 15 Dec from how Claude, ChatGPT and Codex chain steps: Claude's multi-tool turns (search →
// read → draft → send) and "turn this chat into a workflow", ChatGPT's scheduled tasks and agent
// workflows (a trigger, steps, "ask first" on steps that send), and Codex / Claude Code chaining
// commands, where a failed step stops the chain and keeps what ran. components/hax/v6/chained-action.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets people join steps into a visible workflow they can save and run again. Each step shows its tool and what it uses from earlier steps.",
    solves: [
      "Many requests are the same few steps every week: find at-risk accounts, draft a check-in, tell the team. Done badly, the steps hide in one long reply. The person can't reorder them or hold back the one that sends, and a failed step breaks the whole run.",
      "Chained Action shows a trigger and numbered steps, each with its tool and what it uses (\"uses the 5 accounts from step 1\"). The person adds, moves or removes steps and sets Ask me first. Run goes step by step and stops at a failure, keeping what ran. Save names and schedules the chain.",
    ],
    steps: [
      { n: "01", title: "Turn the steps into a chain", text: "From what the agent just did, or step by step from a menu." },
      { n: "02", title: "Show what each step uses", text: "Its tool, and the result it takes from an earlier step." },
      { n: "03", title: "Let the person shape it", text: "Add, move, remove, or set a step to Ask me first." },
      { n: "04", title: "Run it step by step", text: "Each step shows its output. A failure stops the chain and keeps what ran." },
      { n: "05", title: "Save and schedule it", text: "A name and when it runs: on demand, every Monday, every weekday." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person builds, runs and schedules a chain the agent carries out with their tools." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates see the chain's steps in the channel and can save their own copy, not edit it." },
    ],
    spec: [{ t: "When " }, { t: "someone wants steps run again, or turns a chat's steps into a workflow", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows a chain of steps, each with its tool and input, and runs them in turn", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who owns the chain, and the channel it posts in", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to shape the chain, set Ask me first, run, retry, and save or schedule it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person turns a chat's steps into a workflow", "The same steps are needed every week or day", "A step's result feeds the next one", "A step sends or updates and should ask first"] },
        { title: "What the agent does", text: "It shows numbered steps, each with its tool and input, and won't run if one needs a later step's result. It runs steps in turn, pauses at Ask me first, and stops at a failure." },
        { title: "What the receiver can do", text: "Add steps from a menu or in words, move or remove them, set Ask me first, run or stop, retry from a failed step, save and schedule it, or copy a shared one." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person owns the order, which steps ask first, and when it runs." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each step shows its tool and what it takes from the one before." },
    ],
    related: [
      { id: "action-plan", name: "Action Plan" },
      { id: "processing-steps", name: "Processing Steps" },
      { id: "connectors", name: "Connectors" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<section aria-labelledby="wf-title">
  <h3 id="wf-title">Monday renewals at risk</h3>
  <p>Trigger: every Monday at 9:00</p>
  <ol aria-label="Steps">
    <li data-status="done">
      <strong>Find renewals at risk</strong> · Salesforce
      <p>5 accounts: Northwind, Kestrel, Brightline, Halcyon, Orca</p>
    </li>
    <li data-status="running" aria-current="step">
      <strong>Read their open support tickets</strong> · Zendesk
      <span>uses the 5 accounts from step 1</span>
    </li>
    <li>
      <strong>Draft a check-in email to each contact</strong> · Gmail
      <span>uses the 5 accounts from step 1, the 14 tickets from step 2</span>
    </li>
    <li>
      <strong>Post a summary in #renewals</strong> · Slack <span>Asks you first</span>
      <button type="button" aria-haspopup="menu" aria-label="Step 4 options">…</button>
    </li>
  </ol>
  <p role="status">Running step 2 of 4…</p>
  <button type="button" aria-haspopup="menu">Add step</button>
  <button type="button" aria-haspopup="dialog">Save</button>
  <button type="button">Stop</button>
</section>`,
    },
  },
};
