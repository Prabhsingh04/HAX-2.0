import type { Page } from "./data";

// v6 patterns whose preview is a live React component instead of the draft's HTML. One component
// serves both kits: the kit switch changes only the design system it draws in (shadcn/ui or
// Material 3, see LiveStage and ../ds), never its layout. `page` replaces the draft's page fields it names,
// the way v3specs.ts does, so the page, llms.txt and the .md page describe what is shown.
// (No React here: PatternPreview, PatternPage and llms.ts read this on every page.)
export type Live = { kit: number; page?: Partial<Page> };

export const LIVE_PREVIEWS: Record<string, Live> = {
  // Activity Record in shadcn/ui, from the Figma kit's "Timeline (HAX)" and "Source Attribution
  // (HAX)" pages (27 Nov): components/hax/v6/activity. 
  "activity-record": {
    kit: 0,
    page: {
      summary: "Keeps a time-ordered, attributed record of an agent's work, so a person can see what happened, what was assumed or verified, what changed, and what still needs them.",
      solves: [
        "When an agent works in the background, the person who comes back to it needs more than a final message. They need to know who did each step, which steps were checked and which were only assumed, what changed, what evidence supports the outcome, and what is still waiting on them. Raw logs hold that, but not in a form anyone can review.",
        "Activity Record keeps one record and shows it three ways: live progress while the work runs, the full event timeline, and a digest of what changed since the person last looked. Every view reads the same events, so they never disagree about history or about what is still open.",
      ],
      steps: [
        { n: "01", title: "Record each event, attributed", text: "Signals, assumptions, actions, results, questions, answers and corrections go into one time-ordered record. Each one names its actor, its time and timezone, the resource it touched, its status, its evidence (or why there is none), and the events it relates to." },
        { n: "02", title: "Show as much as the moment needs", text: "Live progress shows the current step and the last update; the timeline shows everything; the return digest shows what changed while the person was away, which actions mattered, and what is still open. Service health, agent progress and review stay separate, and an outcome is stated only once its result is in the record." },
        { n: "03", title: "Review, correct and answer", text: "Open an event or its evidence, correct an assumption (the original stays, the correction is added and linked, and affected actions are flagged), or answer an open question. Answering names an owner; it doesn't count as their sign-off." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The operator follows one agent's work beside its updates in chat, and reviews its recorded actions, assumptions, evidence and open questions." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply: the record is for a person to review." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The operator reviews a persistent run history in which every event names the agent, system or person that produced it." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
    },
  },
  // Presence Boundary shows Permission Mode (30 Nov): the user narrowed the pattern to the permission
  // mode alone, as Claude Code and Codex show it, and renamed it Permission Mode on the HAX
  // Components board. Its live activity line moved to Stream of Thought and its permission ask to
  // Pre-Action Handshake. components/hax/v6/permission-mode; the page text follows the board spec.
  "presence-boundary": {
    kit: 0,
    page: {
      summary: "Shows which permission mode the agent is working in, meaning what it may do without asking, and lets a person switch modes at any time.",
      solves: [
        "A person can decide how much the agent may do on its own before it starts, and change that mid-task. The current mode is always in view, so they know whether the agent will stop and ask or just act.",
      ],
      steps: [
        { n: "01", title: "Show the mode", text: "Keep the current mode in view next to where the person types, named for what the agent may read and change without asking." },
        { n: "02", title: "Switch", text: "Let the person change the mode with one control at any moment, even mid-task. The new mode applies from the agent's next action." },
        { n: "03", title: "Guard the open end", text: "Keep the mode that skips every check out of the menu until it is turned on, and say plainly what it allows. Some actions still ask in every mode." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sets one agent's mode and sees it while the agent works." },
        { label: "Many agents only", marker: "", applies: true, note: "Peer agents or an orchestrator receive each agent's mode as data, so none acts beyond it." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees each agent's mode and can change one without changing the others." },
        { label: "Many agents + many people", marker: "", applies: true, note: "The team sees each agent's mode and who last changed it." },
      ],
    },
  },
  // Inline Rationale, Structured Finding and Source Attribution in shadcn/ui, built in code from how
  // Claude, Claude Code, ElevenLabs and Lovable show them (27 Nov): components/hax/v6/{rationale,
  // finding,attribution}. Their states and variations switch from a side panel
  // (patterns/LiveStage.tsx). They keep the catalog's page text. 
  "inline-rationale": { kit: 0 },
  "structured-finding": { kit: 0 },
  "source-attribution": { kit: 0 },
  // Collecting Feedback, a general pattern, in shadcn/ui (27 Nov): components/hax/v6/feedback. Only
  // the preview changes: it shows in place of the draft's renderer, and the page keeps the catalog's
  // sections and text.
  "collecting-feedback": { kit: 0 },
  // The remaining behavior patterns in shadcn/ui (27 Nov), each converted from its shadcn draft
  // (public/hax/v6/patterns/authored/<id>/0-*): the draft's layout and copy, built from the repo's
  // shadcn parts, with its states in the side panel. They keep the catalog's page text.
  // Pre-Action Handshake and Stream of Thought were rebuilt on 30 Nov from the AI UX Pattern file
  // the user picked; since the Presence Boundary split they also hold its permission ask and its
  // live activity line, so their steps follow the merged specs on the HAX Components board.
  "pre-action-handshake": {
    kit: 0,
    page: {
      solves: [
        "A person can control what happens next before the agent changes an external system. The context, available actions, and consequences stay visible together so they can make an informed choice and authorize only the action they intend.",
        "When the ask is about an everyday action, such as running tests or editing a file, they can allow it once, for the task or from now on, so the same safe action isn't asked about again and again.",
      ],
      steps: [
        { n: "01", title: "Present the actions", text: "Explain the context and show one proposal, a plan or the available actions, with their consequences. For one concrete action, show exactly what will run: the tool, the command or file, and a one-line description." },
        { n: "02", title: "Choose and authorize", text: "Let the person review or select an action, then authorize it (once, for this task, or always for this exact kind of action), correct the plan, decline, or defer. Any answer can carry a short note to steer the agent." },
        { n: "03", title: "Apply the decision", text: "Perform only the authorized action; keep declined or deferred work stopped and ask again if the proposal changes. Save a longer answer as a rule, with its scope, that the person can see and remove later." },
      ],
    },
  },
  "stream-of-thought": {
    kit: 0,
    page: {
      solves: [
        "A person can follow the agent's reasoning and actions as they happen (what it reads, changes, runs or searches, each with its result) and interrupt before the wrong conclusion lands or a wrong change is made. Stopping keeps the work done so far.",
        "Useful when the task has several steps and the agent's path is not obvious.",
      ],
      steps: [
        { n: "01", title: "Begin", text: "Open a stream marked as ongoing when the task starts, with one live line that says what the agent is doing now (\"Running npm test\"), how long it has run and how to stop it." },
        { n: "02", title: "Reveal", text: "Add each step as it happens, keeping earlier steps visible: a thought, or an action with its result once the result is in (\"3 tests failed\"). Repeated steps fold together and open for details." },
        { n: "03", title: "Yield", text: "Pause on interrupt or acknowledge a redirect, then continue from the new point. Stopping keeps the work done so far, and a long command can move to the background while the conversation goes on." },
      ],
    },
  },
  "follow-up": { kit: 0 },
  "agent-memory": { kit: 0 },
  "task-creation": { kit: 0 },
  "task-assignment": { kit: 0 },
  "deferred-detail": { kit: 0 },
  "certainty-boundary": { kit: 0 },
  "details-dashboard": { kit: 0 },
  "capability-manifest": { kit: 0 },
  "credential-boundary": { kit: 0 },
  "assumption-surface": { kit: 0 },
  "convergence-point": { kit: 0 },
  "review-as-dialogue": { kit: 0 },
  "concurrent-workspace-awareness": { kit: 0 },
  "shared-cognitive-state": { kit: 0 },
  "priority-ranking": { kit: 0 },
  "subtask-generation": { kit: 0 },
  "disclosure-gradient": { kit: 0 },
  "lineage-view": { kit: 0 },
  "co-editing-surface": { kit: 0 },
  "workshop-card": { kit: 0 },
  "decision-record": { kit: 0 },
  "authority-gradient": { kit: 0 },
  "memory-commitment-review": { kit: 0 },
};
