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
    summary: "Lets people connect steps into a visible workflow they can run again: a trigger, then steps that each name their tool and what they use from the step before, run one at a time, stopping where a step fails.",
    solves: [
      "Much of what people ask an agent is the same few steps every week: find the accounts at risk, read their tickets, draft a check-in, tell the team. Claude already chains tools within a turn (search, read, draft, send), ChatGPT runs scheduled tasks, and Codex chains commands that stop at the first failure. Done badly, the steps stay hidden in one long reply, the person can't see what each step takes from the one before, can't change the order or hold back the step that sends, and when one step fails the whole run vanishes or carries on with a gap.",
      "Chained Action shows the work as a chain the person owns: a trigger, then numbered steps joined by a line, each with its tool and what it uses (\"uses the 5 accounts from step 1\"). They add steps from a menu or by describing them, move or remove them, and set a step to Ask me first. A step that needs a later step's result says so, and the chain won't run until the order is fixed. Run lights each step in turn with its output; a failed step stops the chain there and keeps what ran. Save names the chain and schedules it.",
    ],
    steps: [
      { n: "01", title: "Turn the steps into a chain", text: "From what the agent just did, or step by step from a menu." },
      { n: "02", title: "Show what each step uses", text: "Its tool, and the result it takes from an earlier step." },
      { n: "03", title: "Let the person shape it", text: "Add, move, remove, or set a step to Ask me first." },
      { n: "04", title: "Run it step by step", text: "Each step lights up with its output; a failure stops the chain and keeps the rest." },
      { n: "05", title: "Save and schedule it", text: "A name and when it runs: on demand, every Monday, every weekday." },
    ],
    who: [
      { label: "One agent", marker: "primary setting", applies: true, note: "The person builds, runs and schedules a chain of steps the agent carries out with their connected tools." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "applies", applies: true, note: "A chain that posts in a team channel shows its steps there; teammates can't edit it, but can save their own copy." },
    ],
    spec: [{ t: "When " }, { t: "a person wants the same steps run again, or turns a chat's steps into a workflow", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "shows a chain of steps, each with its tool and what it uses from the step before, and runs them in turn", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the person who owns the chain, and the channel it posts in", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a one-agent, one-person exchange", slot: "level" }, { t: ", through" }, { t: " " }, { t: "chat, a shared channel and settings", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "them to add, move or remove steps, set Ask me first, run, stop, retry, and save or schedule it", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["The person asks to turn a chat's steps into a workflow", "The same steps are needed every week or every day", "A step's result has to feed the next one", "A step sends, posts or updates and should ask first"] },
        { title: "What the agent does", text: "It shows a trigger and numbered steps joined by a line, each with its tool and what it uses from earlier steps. It flags a step that needs a result from a later or removed step and won't run until that's fixed. It runs the steps one at a time, shows each output, pauses at Ask me first, and stops at a failed step, keeping what ran before it." },
        { title: "What the receiver can do", text: "Add a step from a menu or by describing it, move or remove steps, set Ask me first, run or stop the chain, run or stop at a step that asks, reconnect and retry from the failed step, save it with a name and a schedule, and, in a shared channel, save their own copy." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The person owns the order of the steps, which ones ask first, when it runs, and can stop it at any step." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each step says which tool it uses and what it takes from the one before, so the flow of data is visible." },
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
