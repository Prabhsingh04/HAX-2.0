import type { Live } from "../patterns/live";

// Model Management's page text for the live preview (merged into LIVE_PREVIEWS in ../patterns/live.ts).
// Built on 17 Dec from how teams manage models today: the ChatGPT Enterprise and Claude Team /
// Enterprise admin consoles (which models members may use, the default, usage per group, spend caps),
// model retirement notices with a date and a replacement, and Codex projects that set their model in
// config.toml. Members see the result in their model menu, and each change is posted to them.
// components/hax/v6/model-management.
export const LIVE: Live = {
  kit: 0,
  m3: true,
  places: ["Chat", "Shared UI", "Settings panel", "State signal"],
  page: {
    summary: "Lets an admin decide which models a team can use, the default, each team's budget, and when an old model goes.",
    solves: [
      "Without it, everyone picks any model, costly ones drain the budget by mid-month, and an old model disappears overnight. Members see a model greyed out with no reason, and nobody knows which projects still use it.",
      "Model Management gives the admin one place to turn models on or off, set the default, and cap each team's monthly spend. A retiring model gets a date, a replacement and a planned move, tried by one team first. Members see only allowed models, with the reason for the rest and a way to ask.",
    ],
    steps: [
      { n: "01", title: "Choose the allowed models", text: "Turn each model on or off, with its cost and status." },
      { n: "02", title: "Set the default", text: "The model new chats start on. Members can still switch." },
      { n: "03", title: "Cap each team's spend", text: "At the cap, Pro models pause and Atlas Lite answers." },
      { n: "04", title: "Plan the move off an old model", text: "A date, the replacement, one team first, and the projects that still use it." },
      { n: "05", title: "Tell members, and let them ask", text: "Post each change, and show why a model can't be picked." },
    ],
    who: [
      { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
      { label: "Many agents + many people", marker: "primary setting", applies: true, note: "One admin sets the models, default and budgets for a whole workspace, and members see the result in their model menu." },
    ],
    spec: [{ t: "When " }, { t: "an admin changes the models a workspace can use, a team nears its budget, or a model is retiring", slot: "trigger" }, { t: ", the agent" }, { t: " " }, { t: "applies the admin's choices to every member's model menu, explains what's off, and posts the change", slot: "mode" }, { t: " " }, { t: "to" }, { t: " " }, { t: "the admin and every member of the workspace", slot: "audience" }, { t: " in" }, { t: " " }, { t: "a many-agents, many-people workspace", slot: "level" }, { t: ", through" }, { t: " " }, { t: "admin settings, each member's model menu and a shared channel", slot: "channel" }, { t: ", and expects" }, { t: " " }, { t: "the admin to allow models, set the default and caps, and schedule a move; members to pick or ask", slot: "responses" }, { t: "." }],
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
        { title: "When it happens", items: ["A new model arrives", "A model is set to retire", "A team nears or hits its monthly cap", "A member asks for a model that's off", "The admin changes the default"] },
        { title: "What the agent does", text: "It shows members only the allowed models and says why the rest are off. It moves teams to Lite at their cap, follows the move plan, and posts each change." },
        { title: "What the receiver can do", text: "The admin turns models on or off, sets the default and caps, schedules or cancels a move. Members pick an allowed model or ask for one." },
      ],
    },
    principles: [
      { role: "Primary", name: "Control", slug: "control", why: "The admin decides what the workspace uses and spends, and when an old model goes." },
      { role: "Also supports", name: "Clarity", slug: "clarity", why: "Members always see why a model is off, when one retires, and what replaces it." },
    ],
    related: [
      { id: "model-selection", name: "Model Selection" },
      { id: "cost-estimates", name: "Cost Estimates" },
      { id: "update-notifications", name: "Update Notifications" },
    ],
    code: {
      intro: "An optional starting point to adapt to your product.",
      html: `<!-- Admin: which models the workspace can use -->
<table aria-label="Models in this workspace">
  <tr><th>Model</th><th>Cost</th><th>Allowed</th></tr>
  <tr><td>Atlas Pro 2 <span class="badge">New</span></td><td>High</td>
    <td><button role="switch" aria-checked="true" aria-label="Allow Atlas Pro 2"></button></td></tr>
  <tr><td>Atlas Pro 1 <span class="badge">Default</span> <span class="badge">Retires 31 Jan</span>
    <br><small>Replaced by Pro 2 · 31 people use it</small></td><td>High</td>
    <td><button role="switch" aria-checked="true" disabled aria-describedby="why"></button>
      <span id="why" hidden>The default can't be turned off.</span></td></tr>
</table>

<!-- Admin: a team's budget this month -->
<p>Sales · $1,440 of $2,000 <button type="button" aria-haspopup="menu">Cap $2,000</button></p>
<progress value="1440" max="2000" aria-label="Sales: $1,440 of $2,000"></progress>

<!-- Admin: the move off a retiring model -->
<label><input type="checkbox" role="switch" checked> Test with Sales first, from 5 Jan</label>
<button type="button">Move everyone to Pro 2 on 15 Jan</button>

<!-- Member: the model menu shows only what's allowed, and says why -->
<div role="menu" aria-label="Model">
  <div role="menuitemradio" aria-checked="true">Atlas Pro 1 <small>Retires 31 Jan · replaced by Pro 2</small></div>
  <div role="menuitemradio" aria-checked="false" aria-disabled="true">Atlas Research <small>Not enabled by your admin · Ask Priya</small></div>
  <div role="menuitem">Ask Priya to turn on Atlas Research</div>
</div>`,
    },
  },
};
