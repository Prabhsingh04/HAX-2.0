import type { Page } from "./data";

// v6 patterns whose preview is a live React component instead of the draft's HTML. One component
// serves both kits: the kit switch changes only the design system it draws in (shadcn/ui or
// Material 3, see LiveStage and ../ds), never its layout. `page` replaces the draft's page fields it names,
// the way v3specs.ts does, so the page, llms.txt and the .md page describe what is shown.
// (No React here: PatternPreview, PatternPage and llms.ts read this on every page.)
// `places` replaces the draft's "Appears in" list (the .md page and the catalog card) when the live
// preview shows places the draft didn't.
// `m3` (3 Dec): the live component also draws in Material 3 when the page's kit switch is on
// Material, with the same layout (LiveStage's StageKitContext, ../ds/material.css); otherwise
// Material keeps the draft's HTML.
export type Live = { kit: number; page?: Partial<Page>; places?: string[]; m3?: boolean };

export const LIVE_PREVIEWS: Record<string, Live> = {
  // Activity Record rebuilt on 1 Dec from how Claude, Codex and ChatGPT keep the record of an agent's
  // work (research and spec on the HAX Components board): the steps fold under the answer, the
  // answer cites them, the transcript and Rewind sit under the turn, and a session list holds work
  // until someone reviews it. components/hax/v6/activity; the page text follows the board spec.
  "activity-record": {
    kit: 0,
    m3: true,
    page: {
      summary: "Keeps a lasting record of an agent's work, so a person can come back to check it, follow up or undo it.",
      solves: [
        "Agents now work for minutes or hours, often while the person is elsewhere. Afterwards the answer alone isn't enough: the person needs to see what the agent read, ran and changed, what each claim rests on, what it didn't check, and what still needs them, without replaying every step.",
        "Activity Record keeps that record. In the chat it folds into one line under the answer and opens to the steps and their output. Across sessions, it waits in a list until someone reviews it.",
      ],
      steps: [
        { n: "01", title: "Record each step", text: "Every read, search, command, edit, ask and answer goes into the record with its time, its result and its output." },
        { n: "02", title: "Fold when the turn ends", text: "The steps collapse into one line under the answer, with how long the work took and how many steps it had. The answer says what changed, links each claim to the step it rests on, and names what wasn't checked." },
        { n: "03", title: "Open as far as needed", text: "The line opens to the steps, with repeats grouped (\"Searched logs 3 times\"). A step opens to its output, and the full transcript adds the time of every step." },
        { n: "04", title: "Come back to it", text: "Finished work, and work waiting on the person, stays in a session list with a one-line summary until someone opens it." },
        { n: "05", title: "Act on it", text: "Follow up in the same chat, or rewind the code, the conversation or both to before the turn. The record of what happened stays." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the record under the agent's answer, opens the steps they doubt, and follows up or rewinds." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees one row per session, grouped by what each needs, and opens one session's record at a time." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a turn ends, or the person comes back to work that ran without them", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "signals", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to review the record, follow up or rewind", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent finishes a turn, and its steps fold into one line", "A background session finishes, fails or stops to ask, and moves to that group in the session list", "The person opens a step, the transcript, or a session from the list", "The person rewinds to before a turn"]}, {"title": "What the agent does", "text": "It records every step with its result and output, folds them under its answer when the turn ends, links the step behind each claim, and names what it didn't check. It never reports a result that isn't in the record."}, {"title": "What the receiver can do", "text": "Open the steps and any step's output, read the full transcript, open a session that is waiting, follow up in the same chat, or rewind the code, the conversation or both."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every claim in the answer can be traced to the step that produced it." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "The record stays one line until the person wants more." },
      ],
      related: [
        { id: "stream-of-thought", name: "Stream of Thought", summary: "The same steps while they happen; this record is what remains." },
        { id: "source-attribution", name: "Source Attribution", summary: "Shows what a claim is based on so a person or another agent can verify it." },
        { id: "disclosure-gradient", name: "Disclosure Gradient", summary: "Leads with the result, then opens why, who did what and the full trace, one depth at a time." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
        { id: "lineage-view", name: "Lineage View", summary: "When an agent's output is disputed, shows everything that used it and follows the correction through." },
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
  // Inline Rationale, rebuilt 1 Dec from how Claude, Codex and ChatGPT explain one result (research on
  // the HAX Components board): components/hax/v6/rationale. The page text follows the board's spec.
  "inline-rationale": {
    kit: 0,
    m3: true,
    page: {
      summary: "Puts the reason for a result or a blocked action right beside it, with what the agent checked, so a person can judge it.",
      solves: [
        "An agent's result is only as good as the reason behind it, and a person decides whether to trust it at the moment they read it. A long reasoning trace is too much at that moment, and no reason at all leaves the person guessing.",
        "Inline Rationale gives one result its own reason: a folded line beside it that opens to a sentence or two and to what the agent checked. The person can say the reason helped or didn't, correct it, or, when the agent was stopped, allow the action once.",
      ],
      steps: [
        { n: "01", title: "Attach it to one thing", text: "A rationale belongs to one result, finding or blocked action, never to the whole answer." },
        { n: "02", title: "Fold it", text: "One line names what it explains (\"Why this was flagged\", \"Why it was blocked\"). It stays closed until opened, and appears only when the reasoning was recorded; otherwise the result says no reason was recorded." },
        { n: "03", title: "Give the reason and the checks", text: "One or two sentences, then what the agent checked, each with its file, test or rule. No confidence number unless the agent reports one." },
        { n: "04", title: "Answer it there", text: "Mark the reason useful or not, correct it, or, for a blocked action, allow it once. A correction goes back to the agent, which answers beside the same result." },
        { n: "05", title: "Keep it with the result", text: "The reason, and any correction, stays where the result is. The full trace is in Activity Record." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person reads why beside the result, marks it useful or not, corrects it, or allows a blocked action once." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "Each finding from each agent carries its own reason, and the person answers them one at a time." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "it delivers a result, flags an issue, or is blocked from an action", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person using it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to judge the reason, correct it, or allow the action once", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent delivers a result that rests on a choice the person may question", "A review flags an issue in the person's work", "An action is blocked by a rule or a reviewing agent", "The person opens the reason, or answers it"]}, {"title": "What the agent does", "text": "It gives one result one reason, folded beside it, with what it checked and where. It shows the reason only when it was recorded, says so when it wasn't, and never adds a confidence number it didn't measure. When corrected, it answers beside the same result: it changes the result and the reason, or keeps them and shows why."}, {"title": "What the receiver can do", "text": "Open the reason, mark it useful or not, correct it or reply, resolve the finding, or allow a blocked action once."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The reason for a result sits beside that result, folded to one line until the person wants it." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Each reason names what was checked, so the person can check it too." },
      ],
      related: [
        { id: "source-attribution", name: "Source Attribution", summary: "Shows what a claim is based on so a person or another agent can verify it." },
        { id: "structured-finding", name: "Structured Finding", summary: "The finding, with its severity, that a reason is attached to." },
        { id: "activity-record", name: "Activity Record", summary: "The full record of the work; the rationale is one reason from it." },
        { id: "review-as-dialogue", name: "Review as Dialogue", summary: "Each review comment gets an answer in its thread: a revision, a question or a reason." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
      ],
    },
  },
  // Structured Finding, rebuilt 1 Dec from how Claude, Codex and ChatGPT report findings (research on
  // the HAX Components board): components/hax/v6/finding. The page text follows the board's spec.
  "structured-finding": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI"],
    page: {
      summary: "Lists what an agent found, most severe first, each with its evidence and whether it was verified, ready to fix or dismiss.",
      solves: [
        "When an agent reviews code, scans for vulnerabilities or investigates a problem, its answer is a set of separate problems, not one conclusion. As a paragraph, the person has to dig out which problems matter, where each one is and whether the agent actually checked it.",
        "Structured Finding lists them most severe first. Each finding is one line: its severity, a one-sentence claim and its location. It opens to what happens, the evidence and how to fix it, and the person answers each one: fix it, dismiss it with a reason, or leave it open.",
      ],
      steps: [
        { n: "01", title: "List the findings, most severe first", text: "A header counts them by severity. Each finding is one line: severity, a one-sentence claim, and its file and line. No findings is said plainly." },
        { n: "02", title: "Show how sure the agent is", text: "Each finding says whether it was verified (reproduced or confirmed) or still needs review, apart from its severity." },
        { n: "03", title: "Open as far as needed", text: "A finding opens to what happens, the evidence by file and line, and how to fix it." },
        { n: "04", title: "Answer each finding", text: "Fix it, dismiss it with a reason (false positive, accepted risk, duplicate or another) and a note, or leave it open. A dismissed finding can be reopened." },
        { n: "05", title: "Report the outcome", text: "After a fix, the list is reported again, with each finding marked fixed, skipped (and why) or no change needed." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the list under the agent's answer, opens the findings that matter, and fixes or dismisses each one." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "Findings from several agents, such as a code review and a security scan, land in one list ranked by severity, each saying which agent found it." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a review, scan or investigation finishes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to fix, dismiss or check each finding", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A code review or security scan finishes", "An investigation finds more than one problem", "The person fixes or dismisses a finding, and the list updates", "The agent rechecks findings after a change and reports each outcome"]}, {"title": "What the agent does", "text": "It lists each problem as its own finding, most severe first, with its location, whether it was verified, and the evidence. It keeps severity and verification apart, reports nothing it can't point to in the code, and after a fix reports each finding as fixed, skipped or no change needed."}, {"title": "What the receiver can do", "text": "Open a finding, fix it, dismiss it with a reason and a note, reopen a dismissed finding, or ask for the findings to be fixed together."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each problem is its own finding, ranked, so the most severe one is read first." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every finding names the file and lines it rests on, and keeps its status." },
      ],
      related: [
        { id: "inline-rationale", name: "Inline Rationale", summary: "Why one finding was flagged, folded under it." },
        { id: "source-attribution", name: "Source Attribution", summary: "Shows what a claim is based on so a person or another agent can verify it." },
        { id: "certainty-boundary", name: "Certainty Boundary", summary: "Shows which workflow steps follow fixed rules and which rely on agent judgment or generated content." },
        { id: "activity-record", name: "Activity Record", summary: "The full record of the work that produced the findings." },
      ],
    },
  },
  // Source Attribution, rebuilt 1 Dec from how Claude, Codex and ChatGPT cite sources (research on the
  // HAX Components board): components/hax/v6/attribution. The page text follows the board's spec.
  "source-attribution": {
    kit: 0,
    m3: true,
    page: {
      summary: "Cites each claim where it's made, down to the exact passage, so a person or another agent can check it before relying on it.",
      solves: [
        "An agent's answer mixes what it read with what it concluded, and a person can't tell which is which. A list of links under the answer doesn't say which sentence each link supports, and a link alone doesn't show the passage.",
        "Source Attribution puts a citation right after the claim it supports. The citation opens to the source and the exact passage, so the person can see whether it really says that. Every source used is also listed in one place, apart from results the agent found but didn't cite, and a source that can no longer be opened says so.",
      ],
      steps: [
        { n: "01", title: "Cite each claim where it is made", text: "A citation follows the sentence or part of a sentence it supports, named by its source. Two sources on one claim read \"+1\"." },
        { n: "02", title: "Open to the passage", text: "A citation opens to the source's name, where it is, and the exact passage the claim rests on, with a link to the source itself." },
        { n: "03", title: "List every source in one place", text: "One control under the answer lists the sources cited, apart from other results the agent found but didn't use." },
        { n: "04", title: "Say when a source can't be opened", text: "A removed page, a file that changed or a source the reader can't access is still listed, with the reason." },
        { n: "05", title: "Pass it on with the claim", text: "Another agent receives each claim with its citations as data: the cited text and its location in the source, so it can check the claim before using it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person opens a citation to see the passage behind a claim, and opens the full list to see everything the agent read." },
        { label: "Many agents only", marker: "", applies: true, note: "A receiving agent gets each claim with its cited text and location, checks the quote against the source, and leaves out claims with no citation." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees which agent cited what, and checks the claims they rely on." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a claim rests on something the agent read, searched or ran", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to open the source and check that it supports the claim", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent answers from web search, documents, files or command output", "A person opens a citation or the list of sources", "An agent passes a claim to another agent", "A cited source can no longer be opened"]}, {"title": "What the agent does", "text": "It cites each claim right after it, with the passage it rests on, and lists every source it used apart from what it found but didn't use. It never cites a source for something the source doesn't say, leaves its own conclusions uncited, and says when a source can't be opened."}, {"title": "What the receiver can do", "text": "Open a citation to read the passage, follow it to the source, open the list of every source, or, as an agent, check the cited text against the source and drop claims with no citation."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every sourced claim leads to the exact passage it rests on." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "The citation sits on the claim it supports, so the reader knows which source backs which sentence." },
      ],
      related: [
        { id: "inline-rationale", name: "Inline Rationale", summary: "Why the agent concluded something, where this pattern says what it read." },
        { id: "structured-finding", name: "Structured Finding", summary: "Findings whose evidence is a set of citations." },
        { id: "activity-record", name: "Activity Record", summary: "The record of everything the agent read and ran." },
        { id: "certainty-boundary", name: "Certainty Boundary", summary: "Shows which workflow steps follow fixed rules and which rely on agent judgment or generated content." },
      ],
    },
  },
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
  // Follow Up rebuilt on 4 Dec from how agent tools ask when a request is unclear (Claude Code's
  // multiple-choice questions with an "Other" answer, ChatGPT deep research's questions before it
  // starts, Codex asking mostly in Plan mode and otherwise guessing): the agent does what doesn't
  // depend on the answer, asks the one question that changes the outcome, says what each answer
  // leads to with its recommendation and why, goes ahead on its guess only where that can still be
  // changed, and offers to remember the answer. components/hax/v6/follow-up.
  "follow-up": {
    kit: 0,
    m3: true,
    places: ["Chat", "State signal"],
    page: {
      summary: "When one fact the agent can't infer changes the outcome, it does what it can, then asks for that fact once: each answer says what it leads to, its recommendation says why, and its guess is used only where it can still be changed.",
      solves: [
        "Agents handle an unclear request in one of two ways: they stop and ask, sometimes several questions before doing anything, or they pick an interpretation and go on without saying so. When they ask, the options don't say what each leads to, and the same question comes back the next time.",
        "Follow Up has the agent do everything that doesn't depend on the answer first, then ask the one question that changes the outcome, with why it's asking. Each answer says what it leads to, the recommended one says why, and the person can write their own. If they'd rather not decide, the agent goes ahead on its guess only where that can still be changed, and says it's a guess. A given answer can be remembered for the same request next time.",
      ],
      steps: [
        { n: "01", title: "Do what doesn't depend on it", text: "The agent does everything it can without the answer, and shows it, so the question is only about what's left." },
        { n: "02", title: "Ask one question, with why", text: "The one fact it can't infer that changes the outcome, and what makes it unclear." },
        { n: "03", title: "Say what each answer leads to", text: "Each answer shows what it leads to (who it reaches, what changes); the recommended one says why. A free answer is always possible." },
        { n: "04", title: "Go on a guess only if it can change", text: "If the person would rather not decide, the agent uses its guess only where it can still be changed, says it's a guess, and how to change it." },
        { n: "05", title: "Offer to remember", text: "After an answer, the agent offers to use it for the same request next time, and says what would make it ask again." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The agent asks the person it works for the one thing it can't infer." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "An agent asks the person on behalf of the others, so they aren't asked the same thing twice." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "one fact the agent can't infer would change the outcome", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "requests", "slot": "mode"}, {"t": " "}, {"t": "from"}, {"t": " "}, {"t": "the person who made the request", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "an answer, their own answer, or to let it go on its guess", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request leaves out a fact that changes the outcome", "The agent has done what doesn't depend on it", "The person answers, writes their own answer, or lets the agent guess"]}, {"title": "What the agent does", "text": "It does what it can first, asks the one question with why, says what each answer leads to and why it recommends one, goes on its guess only where that can still be changed, and offers to remember the answer."}, {"title": "What the receiver can do", "text": "Pick an answer, write their own, let the agent go with its guess and change it before it lands, and choose whether the answer is remembered."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The agent asks only about what changes the outcome, and each answer says what it leads to." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing goes out on a guess that can't be changed, and a remembered answer is the person's choice." },
      ],
      related: [
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it acts." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Lines up what agents assumed and where it came from." },
        { id: "memory-commitment-review", name: "Memory Commitment Review", summary: "Nothing from a session is remembered until the person saves it." },
      ],
    },
  },
  // Agent Memory (Memory) rebuilt on 4 Dec from how agent tools show memory at the moment they use
  // it (ChatGPT's Sources under an answer, Claude's past-chat search with links and its editable
  // memory topics, Codex's Memories switched on or off per chat): each part of the answer is marked
  // with the memory behind it, a memory that may be stale says why, correcting it or setting it
  // aside redoes the answer, and memory can be switched off for the chat. Deciding what to save at
  // the end of a session is Memory Commitment Review. components/hax/v6/agent-memory.
  "agent-memory": {
    kit: 0,
    m3: true,
    places: ["Chat", "Settings panel", "State signal"],
    page: {
      summary: "When an answer uses what the agent remembers, marks which part each memory changed, flags a memory that may be out of date, and redoes the answer when the person corrects it, sets it aside, or turns memory off for the chat.",
      solves: [
        "Agents that remember use it quietly. At best an answer lists the memories behind it somewhere underneath, without saying what each one changed. A memory that has gone out of date keeps shaping answers until the person notices, and correcting it happens in a menu or in Settings, after which the answer that used it stays wrong.",
        "Memory shows, with the answer, which memories it used and which part of the answer each one changed. A memory that may be out of date says why the agent thinks so. The person can correct a memory right there, which changes it everywhere and redoes the answer; set one aside for this chat; or turn memory off for the chat. The settings list shows the same memories with where each was learned, when it was last used, and what was corrected.",
      ],
      steps: [
        { n: "01", title: "Mark what memory changed", text: "Each part of the answer shows the memories behind it; each memory says what it changed here." },
        { n: "02", title: "Flag what may be stale", text: "A memory that newer information contradicts says so, and what the agent saw." },
        { n: "03", title: "Correct it where it's used", text: "The person corrects the memory in place; it changes everywhere, the answer is redone, and the correction can be undone." },
        { n: "04", title: "Set aside, or switch off", text: "A memory can be left out of this chat only, or memory turned off for the chat: then nothing remembered is used, and nothing from it is saved." },
        { n: "05", title: "Keep the list honest", text: "Settings lists every memory with where it was learned, when it was last used, what may be stale and what was corrected; any can be forgotten." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees and corrects what the agent remembers about them, where it's used." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Agents that share a memory mark when they use it, so a correction reaches all of them." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "an answer uses what the agent remembers", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it remembers", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to correct a memory, set it aside for the chat, turn memory off, or forget it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An answer uses a memory", "Newer information contradicts a memory", "The person corrects, sets aside or forgets a memory, or turns memory off"]}, {"title": "What the agent does", "text": "It marks which part of the answer each memory changed, flags a memory that may be stale and why, redoes the answer after a correction or when a memory is set aside, and uses no memory, and saves nothing, when memory is off for the chat."}, {"title": "What the receiver can do", "text": "See which memory changed what, correct a memory where it's used, set one aside for this chat, turn memory off for the chat, and review or forget any memory in Settings."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person corrects, sets aside or switches off memory at the moment it's used." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every part of the answer can be traced to the memory behind it, and every memory to where it was learned." },
      ],
      related: [
        { id: "memory-commitment-review", name: "Memory Commitment Review", summary: "Nothing from a session is remembered until the person saves it." },
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim where it's made, down to the exact passage." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Lines up what agents assumed and where it came from." },
      ],
    },
  },
  // Task Creation rebuilt on 4 Dec from how agent tools turn requests into tracked work (Claude
  // Code's Tasks for the agent's own work, ChatGPT's scheduled tasks created when asked, Codex's cloud
  // task from an @codex mention): a commitment made in conversation is proposed as a task with its
  // done-when, owner, sign-off and due date, each traced to where it came from; a similar task on
  // the board is found; and the person accepts, edits, adds it to the existing task or declines.
  // components/hax/v6/task-creation; the page text follows the board spec.
  "task-creation": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "When a conversation produces a commitment, proposes it as a task with what done means, who owns it, who signs off and when it's due, each traced to where it came from, and checks the board for the same task first.",
      solves: [
        "Commitments get made in conversation (\"get it ready for Friday, Omar signs it off\") and then live only in the chat. Agent tools track the agent's own steps, or create a task only when asked, without saying what done means or who signs off, and nobody checks whether the team already has the same task, so work is duplicated or dropped.",
        "Task Creation has the agent notice the commitment and propose a task: its name, what done means, the owner, who signs off and the due date, each with where it came from (the message, the team's template, a suggestion). It finds a similar task already on the board and offers to add to it instead. Nothing is added until the person accepts; they can edit any field first, or not track it.",
      ],
      steps: [
        { n: "01", title: "Notice the commitment", text: "A request with a result, a deadline or a sign-off becomes a proposed task, not just a reply." },
        { n: "02", title: "Fill it in from what was said", text: "Name, done-when, owner, sign-off and due date, each with where it came from; anything the agent filled in itself says so." },
        { n: "03", title: "Check the board", text: "A similar task already on the board is shown, with the option to add to it rather than create a second one." },
        { n: "04", title: "Accept, edit or decline", text: "Nothing is added until the person accepts. They can change any field first, or not track it." },
        { n: "05", title: "Track it with the team", text: "The task appears on the team's board with its owner, sign-off and due date, marked as new or updated; the agent starts its part." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The agent turns a commitment in the person's chat into a task for them to accept." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person accepts, edits or declines the task, and chooses which agent or person owns it." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "The team sees the task on its board with who proposed it and who signs off, and an existing task is updated instead of duplicated." },
      ],
      spec: [{"t": "When "}, {"t": "a conversation produces a commitment with a result, deadline or sign-off", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who made it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to accept, edit, add it to an existing task, or decline", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request carries a result, a deadline or a sign-off", "A similar task is already on the board", "The person accepts, edits, merges or declines"]}, {"title": "What the agent does", "text": "It proposes the task with each field traced to where it came from, points to a similar task on the board, adds nothing until the person accepts, and starts its part once it owns the task."}, {"title": "What the receiver can do", "text": "Accept the task, change any field first, add it to the existing task instead, decline it, and undo."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "A commitment made in conversation becomes a task the team can see, with an owner and a sign-off." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing is tracked until the person accepts, and every field can be changed first." },
      ],
      related: [
        { id: "task-assignment", name: "Task Assignment", summary: "Hands a task to the peer best placed to do it, in view of the person, with who owns it at each step." },
        { id: "subtask-generation", name: "Subtask Generation", summary: "Breaks a big task into subtasks in stages, with owners, what each waits on, and where it stops for the person." },
        { id: "workshop-card", name: "Workshop Card", summary: "Keeps a group session current after the invite: who each item needs, and whether it can still run." },
      ],
    },
  },
  // Task Assignment rebuilt on 4 Dec from how agents hand work to each other (Claude Code's
  // subagents chosen by description, OpenAI Agents SDK handoffs that pass the whole conversation by
  // default, A2A's Agent Cards and accepted / rejected / input-required tasks): the handoff shows
  // who could take it and why one was chosen, what was sent and kept back, the receiver's question,
  // acceptance or decline and the re-route, and who owns the task now; the person can reassign it or
  // take it. components/hax/v6/task-assignment; the page text follows the board spec.
  "task-assignment": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "Agent message"],
    page: {
      summary: "When an agent hands a task to a peer, shows who could take it and why one was chosen, what was sent and what was kept back, the peer's answer, and who owns the task now, and lets the person reassign it or take it.",
      solves: [
        "Agents hand work to each other by matching a description: a subagent, a transfer to another agent, a task sent to an agent that advertises the skill. The person doesn't see why that agent and not another, the receiving agent may get the whole conversation, including what it doesn't need, and when it asks a question or declines, the task can stall or quietly bounce. Afterwards, nobody is sure who is accountable.",
        "Task Assignment makes the handoff visible. It lists who could take the task, what each can do and how busy it is, and why one was chosen. It shows what was sent and what was kept back. The receiver can accept, decline with a reason, or ask a question the sender answers. A decline re-routes to the next best. Ownership is explicit at every step, and the person can reassign the task or take it.",
      ],
      steps: [
        { n: "01", title: "Find who could take it", text: "The agents (and the person) who could do the task, with what each can do, how busy it is, and why it is or isn't the best fit." },
        { n: "02", title: "Send only what's needed", text: "The handoff carries what the receiver needs to decide and act, and says what was kept back and why." },
        { n: "03", title: "Let the receiver answer", text: "The receiver accepts, declines with a reason, or asks a question; the sender answers what it can, and asks the person only what it can't." },
        { n: "04", title: "Re-route on decline", text: "A decline goes to the next best candidate, and the person sees both the decline and the re-route." },
        { n: "05", title: "Keep ownership explicit", text: "Until the receiver accepts, the sender owns the task; then the receiver does. The person can reassign it, or take it themselves, at any point." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "primary setting", applies: true, note: "Agents hand tasks to each other by what each can do, and accept, decline or ask in a structured way." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "The person sees each handoff and why, and can reassign it or take it." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a task is beyond an agent, or matches a peer better", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "delegates", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the peer best placed to do it, in view of the person overseeing", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a message to another agent and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "the peer to accept, decline or ask, and the person to reassign if needed", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A task is beyond the agent, or a peer matches it better", "The receiver accepts, declines or asks", "The person reassigns the task or takes it"]}, {"title": "What the agent does", "text": "It lists the candidates and why it chose one, sends only what's needed and says what it kept back, answers the receiver's question, re-routes on decline, and keeps the owner explicit."}, {"title": "What the receiver can do", "text": "The peer accepts, declines with a reason or asks a question; the person sees the handoff and reassigns it or takes it."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Agents hand work to the one best placed to do it, and answer each other in a structured way." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every handoff shows why it went where it did, what was sent, and who owns the task at each step." },
      ],
      related: [
        { id: "task-creation", name: "Task Creation", summary: "Proposes a commitment from the conversation as a task, with its owner, sign-off and due date." },
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now: each tool allowed, asking first or blocked." },
        { id: "credential-boundary", name: "Credential Boundary", summary: "Keeps each agent inside its own scope and settles conflicts without pooling access." },
      ],
    },
  },
  // Deferred Detail, rebuilt 1 Dec from how Claude, Codex and ChatGPT plan work and ask for decisions
  // (research on the HAX Components board): components/hax/v6/deferred-detail. The page text follows
  // the board's spec.
  "deferred-detail": {
    kit: 0,
    m3: true,
    page: {
      summary: "Separates what the agent decided now, what waits on evidence and what's the person's call, so work can start before everything is known.",
      solves: [
        "An agent given a real task meets decisions it can't make well yet: some need evidence the work hasn't produced, and some belong to the person. If it decides them all up front, it guesses. If it asks about all of them up front, the person answers questions they can't judge yet.",
        "Deferred Detail splits them in the plan: decided now, with the reason; deferred, with what the agent assumes meanwhile and the step that will settle it; and the person's call, asked when it's needed. As the work produces evidence, deferred decisions are settled and shown with that evidence, and a question the person leaves unanswered becomes a stated assumption, asked again before it matters.",
      ],
      steps: [
        { n: "01", title: "Split the decisions in the plan", text: "Each decision is decided now (with the reason), deferred (with the step that will settle it and what the agent assumes meanwhile) or the person's call (with when it's needed)." },
        { n: "02", title: "Approve the plan", text: "The person approves the plan, or keeps planning, before the agent changes anything." },
        { n: "03", title: "Settle deferred decisions with evidence", text: "When a step produces the evidence, the agent decides and shows the evidence beside the decision." },
        { n: "04", title: "Ask when it's needed", text: "The person's call is asked as a multiple-choice question when the work reaches it, recommended option first, with room for their own answer." },
        { n: "05", title: "Carry on without an answer", text: "If nobody answers, the agent goes on under a stated assumption and asks again before the decision matters." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what the agent decided, what it is leaving until evidence arrives, and the one call that is theirs." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees each session's open decisions, grouped by what each waits on, and answers the ones that are theirs." },
        { label: "Many agents + many people", marker: "", applies: true, note: "Each decision names who it waits on, so the right person answers it." },
      ],
      spec: [{"t": "When "}, {"t": "a plan is made, a step produces evidence, or the work reaches a decision that isn't the agent's", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "signals", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to approve the plan, answer their call, or let the agent go on under its assumption", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent writes a plan and splits its decisions", "A step produces the evidence a deferred decision was waiting for", "The work reaches a decision that is the person's", "A question goes unanswered and the agent goes on under an assumption"]}, {"title": "What the agent does", "text": "It decides what it can with the reason, defers what needs evidence and names the step that will settle it, and asks the person only for what is theirs, when it is needed. It never presents an assumption as a decision, shows the evidence when it settles a deferred decision, and asks again before an assumption would matter."}, {"title": "What the receiver can do", "text": "Approve the plan or keep planning, see why a decision waits and what unlocks it, answer a question or give their own answer, or leave it and let the agent go on under its stated assumption."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person's calls stay theirs, asked when they matter, and the agent never decides them by default." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each decision says whether it is made, waiting on evidence or waiting on the person, and why." },
      ],
      related: [
        { id: "activity-record", name: "Activity Record", summary: "Keeps the lasting record of an agent's work, including who decided what." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "What the agent assumes while it waits." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "The approval before the agent acts." },
        { id: "follow-up", name: "Follow Up", summary: "What still needs the person." },
      ],
    },
  },
  // Certainty Boundary, rebuilt 1 Dec from how Claude Code and Codex separate enforced rules from
  // instructions (research on the HAX Components board): components/hax/v6/certainty-boundary. The
  // page text follows the board's spec; Chat joins the draft's two places.
  "certainty-boundary": {
    kit: 0,
    m3: true,
    places: ["Chat", "Settings panel", "State signal"],
    page: {
      summary: "Marks each step as enforced by the tool, decided by the agent or generated, so a person knows what's guaranteed and what to review.",
      solves: [
        "People write instructions for agents (\"run the tests before you finish\") and assume they always happen. They don't: an instruction file is read by the model, which usually follows it but isn't forced to. Only what the tool itself runs (a hook, a permission rule, a sandbox rule) happens every time.",
        "Certainty Boundary marks every step with how it runs: always runs, because the tool enforces it; the agent decides, from an instruction or its own judgment; or generated, so it varies from run to run and needs review. A step that must always happen can be moved across the line, from an instruction to a rule.",
      ],
      steps: [
        { n: "01", title: "Mark each step by how it runs", text: "Always runs (a hook, permission rule or sandbox rule), the agent decides (from an instruction file or its judgment), or generated (output that varies and needs review)." },
        { n: "02", title: "Show where each step is set", text: "A step opens to the file and line that sets it, what is guaranteed, and where a person reviews." },
        { n: "03", title: "Split the run the same way", text: "In the run, each line says whether a rule, the agent or the model produced it, and the summary says what was guaranteed and what to review." },
        { n: "04", title: "Move a step across the line", text: "A step that must always happen can be turned from an instruction into a rule, and the workflow shows the change." },
        { n: "05", title: "Pass the boundary on", text: "Another agent or tool receives each step's kind, source and review point as data." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees which steps are guaranteed, which depend on the agent, and which to review, and turns a must-happen instruction into a rule." },
        { label: "Many agents only", marker: "", applies: true, note: "A receiving agent gets each step's kind and review point, and doesn't treat generated output as checked." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees which agent's steps are enforced and which hand over generated work for review." },
        { label: "Many agents + many people", marker: "", applies: true, note: "The team shares one set of rules, and sees who reviews each generated step." },
      ],
      spec: [{"t": "When "}, {"t": "a workflow is set up, a run reaches a step, or a step's kind changes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to review generated steps, or turn an instruction into a rule", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A workflow, hook, rule or instruction file is set up or changed", "A run reaches a step that a rule enforces, the agent decides or the model generates", "A run ends and its summary separates what was guaranteed from what to review", "A person turns an instruction into a rule"]}, {"title": "What the agent does", "text": "It declares how each step runs and where it is set, marks each line of a run the same way, and never presents an instruction it followed as a guarantee. Generated work is marked for review, and a step's kind changes only when its rule or instruction changes."}, {"title": "What the receiver can do", "text": "Open a step to see where it is set and what it guarantees, review generated work at its review point, turn an instruction into a rule, or read the same boundary as data."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each step says whether it is enforced, decided by the agent or generated." },
        { role: "Also supports", name: "Control", slug: "control", why: "A person can make a must-happen step certain by turning it into a rule." },
      ],
      related: [
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows an agent's capabilities, limits, alerts, and connection status so people know what it can do before using it." },
        { id: "authority-gradient", name: "Authority Gradient", summary: "Sets how much an agent decides alone in each area of work, matched to its risk." },
        { id: "structured-finding", name: "Structured Finding", summary: "Generated work flagged for review." },
        { id: "activity-record", name: "Activity Record", summary: "The run, line by line." },
      ],
    },
  },
  // Details Dashboard, rebuilt 2 Dec from how the Claude Code desktop app keeps a session's PR and CI
  // checks in cards beside the chat, how its status line refreshes, and how Codex keeps a goal's
  // progress above the composer (research on the HAX Components board). Replaces a KPI-dashboard
  // version (61b709e, reverted). components/hax/v6/details-dashboard; page text follows the board spec.
  "details-dashboard": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "Pins the one thing the work is about beside the chat and keeps its state current, so nobody has to ask \"is it fixed yet?\".",
      solves: [
        "When an agent works on something that keeps changing (a service in an incident, a pull request waiting on CI, a long task), the conversation scrolls past its state. The person asks \"is it fixed yet?\", the agent re-reads it, and the answer is stale a minute later.",
        "Details Dashboard pins that one thing beside the chat: its status, the few measures that matter with what they were before, what is running now and what changed. It updates on every change, says how fresh it is, and never shows stale data as current. The actions on it sit in the panel too, and do the same as in the chat.",
      ],
      steps: [
        { n: "01", title: "Pin the subject", text: "When the work centres on one thing, the agent pins it beside the chat and says where its data comes from." },
        { n: "02", title: "Show the few measures that matter", text: "Status first, then two or three measures, each against its limit and against what it was before the work started." },
        { n: "03", title: "Keep it current", text: "It updates whenever the thing changes and says how fresh it is. If data stops arriving, it shows the last values as of a time and the status as unknown." },
        { n: "04", title: "Show what's running and what changed", text: "What is running now, with progress, and each change with who made or approved it." },
        { n: "05", title: "Act from it", text: "Approve, stop or keep watching from the panel or the chat; both do the same. On a narrow screen the panel folds into one line above the composer." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person follows the pinned thing while chatting with the agent, and approves or stops its actions from either place." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "Several agents act on the same thing; the panel shows each change with the agent that made it." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "the work centres on one thing whose state keeps changing", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "signals", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI beside the chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to follow its state, act on it, or step in", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent starts working on one service, pull request or task", "The thing changes: a measure moves, a check finishes, a step of the work completes", "An action on it waits for approval, runs, or is stopped", "Data stops arriving, and the panel marks it stale", "The work ends, and the agent keeps watching or unpins it"]}, {"title": "What the agent does", "text": "It pins the subject, keeps its status and measures current with how fresh they are, shows what it changed and what is running, and never shows stale data as current or claims a state it can't see."}, {"title": "What the receiver can do", "text": "Read the state at a glance, open the panel from the line above the composer, approve or stop an action from the panel or the chat, retry a stalled data source, or keep watching."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The current state of the thing being worked on is one glance away, with how fresh it is." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person can act on it, or stop the agent's action on it, from where they are looking." },
      ],
      related: [
        { id: "stream-of-thought", name: "Stream of Thought", summary: "What the agent is doing now." },
        { id: "activity-record", name: "Activity Record", summary: "What the agent changed, with times." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Approving an action on the pinned thing before it runs." },
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows an agent's capabilities, limits, alerts, and connection status so people know what it can do before using it." },
      ],
    },
  },
  // Capability Manifest, rebuilt 2 Dec from how Claude Code (/mcp, permission rules), claude.ai
  // connectors, Codex (/mcp, /status, sandbox and approval policy) and ChatGPT apps show which tools
  // an agent has and what it may do with them (research on the HAX Components board):
  // components/hax/v6/capability-manifest. The page text follows the board's spec.
  "capability-manifest": {
    kit: 0,
    m3: true,
    places: ["Settings panel", "Chat", "State signal"],
    page: {
      summary: "Shows what an agent can do now: its tools, whether each is allowed, asks first or is blocked, and what's out of reach and why.",
      solves: [
        "An agent's abilities aren't fixed. They come from the tools and servers it's connected to, and each of those can be signed out, failing, switched off or limited, while each tool can be allowed, set to ask first, or blocked. A person who assumes the agent \"can export to Drive\" finds out mid-task that it can't.",
        "Capability Manifest lists what the agent can do now, grouped by where each ability comes from: each server's status, each tool's permission and whether it only reads or changes things, how many tools are actually available, and for every one that isn't, why and how to fix it. When anything changes, the agent's answers change with it.",
      ],
      steps: [
        { n: "01", title: "Group by source", text: "List the servers and built-in tools the agent has, each with its status: connected (with how many tools), needs sign-in, failed to connect, or turned off." },
        { n: "02", title: "Mark each tool", text: "Say whether it only reads or changes things, and whether it is always allowed, asks first, or is blocked." },
        { n: "03", title: "Count what's usable", text: "Say how many tools are available now, and for each one that isn't, why (signed out, failing, off, blocked) and the one action that fixes it." },
        { n: "04", title: "Qualify", text: "Show limits that affect use now, such as a rate limit, with when it ends." },
        { n: "05", title: "Change it, and say so", text: "Signing in, reconnecting, turning a server off or changing a permission updates the manifest at once and applies from the agent's next call. The agent's answers use the same manifest and note what changed." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "A person sees what one agent can do now, fixes what's out of reach, and sets each tool's permission." },
        { label: "Many agents only", marker: "", applies: true, note: "A peer agent reads which tools are available and which ask first before it hands work over." },
        { label: "Many agents + one person", marker: "", applies: true, note: "A person compares what each agent can reach before assigning work." },
        { label: "Many agents + many people", marker: "", applies: true, note: "A team shares one set of servers and rules, and sees who changed one." },
      ],
      spec: [{"t": "When "}, {"t": "an agent starts, a person asks what it can do, or one of its tools or servers changes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to rely on what's available, fix what's out of reach, or change a tool's permission", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent starts and connects to its servers", "A person asks what the agent can do", "A server connects, fails, needs sign-in or is turned off", "A tool's permission changes, or a limit such as a rate limit starts or ends"]}, {"title": "What the agent does", "text": "It declares each tool with its source, whether it reads or changes things, and its permission, counts what is available, and names the reason and fix for everything that isn't. It never claims a tool it can't reach, and it applies a change from its next call."}, {"title": "What a person can do", "text": "Sign in to a server, reconnect it, turn it off or on, set a tool to always allowed, ask first or blocked, and ask the agent what it can do."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "A person sets what each tool may do, and fixes what's out of reach." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "What the agent can and can't do now, and why, is visible before work starts." },
      ],
      related: [
        { id: "certainty-boundary", name: "Certainty Boundary", summary: "Marks each step as enforced by the tool, decided by the agent or generated, so a person knows what's guaranteed and what to review." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "What happens when the agent reaches a tool that asks first." },
        { id: "details-dashboard", name: "Details Dashboard", summary: "A server's live connection status, pinned beside the chat." },
      ],
    },
  },
  // Credential Boundary, rebuilt 2 Dec from how Claude Code scopes tools and servers per subagent and
  // keeps credentials from sandboxed commands, how Codex removes secrets before the agent runs, and
  // how the OpenAI Agents SDK filters what a handoff passes on (research on the HAX Components board):
  // components/hax/v6/credential-boundary. The page text follows the board's spec.
  "credential-boundary": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "Shared record"],
    page: {
      summary: "Keeps each agent inside its own scope when no single agent should hold everything, lets only conclusions cross, and settles conflicts without pooling access.",
      solves: [
        "Some work needs data no one agent should hold: a loan review needs both crime signals and credit records, but one agent with both is a single point of leakage, and pooling them breaks the separation the rules require. Splitting the work keeps each agent inside its scope, but then their answers can conflict and neither can see why.",
        "Credential Boundary shows each agent's scope (what it reads, what it never sees, and that its credentials stay with the broker), lets only conclusions cross, and records what crossed, what was withheld and every blocked reach. When the agents disagree, the person settles it without pooling: ask a question each agent answers in its own scope, grant one narrow, approved piece of access that expires, or send the case to a person who may see both.",
      ],
      steps: [
        { n: "01", title: "Scope each agent", text: "Each agent lists what it reads and what it never sees, and which agent holds that. Its credentials stay with the broker; the agent never holds them." },
        { n: "02", title: "Let only conclusions cross", text: "An agent shares a finding and its reason through the broker. The record shows what crossed and names what was withheld." },
        { n: "03", title: "Block reaches outside a scope", text: "If an agent tries to read something outside its scope, the call is blocked, logged, and turned into a question for the agent that holds it." },
        { n: "04", title: "Show the conflict", text: "When conclusions disagree, say so, and that neither agent can resolve it alone." },
        { n: "05", title: "Settle it without pooling", text: "Ask a question each agent answers in its own scope; request one read-only, time-limited piece of access that compliance approves and that expires; or send the case to a person allowed to see both." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "", applies: true, note: "Agents reason inside separate scopes and exchange conclusions through the broker; anything they can't settle goes to a person." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees each agent's scope and what crossed, and settles a conflict by asking across the boundary, granting one approved piece of access, or sending the case to manual review." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a task needs data or credentials no single agent may hold", "slot": "trigger"}, {"t": ", the agents"}, {"t": " "}, {"t": "coordinate", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "each other and the person operating them", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared record", "slot": "channel"}, {"t": ", and expect"}, {"t": " "}, {"t": "the person to settle conflicts without pooling access", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A task is split across agents with separate scopes", "An agent shares a conclusion through the broker", "An agent reaches outside its scope and is blocked", "The agents' conclusions conflict", "Access is requested, approved, used and expires"]}, {"title": "What the agent does", "text": "It works only inside its scope, shares conclusions and never raw records or credentials, names what it withheld, and turns a blocked reach into a question for the agent that holds the data. It never asks to merge scopes."}, {"title": "What the receiver can do", "text": "Read each agent's scope and the audit trail, ask a question across the boundary, request one narrow piece of access for a set time (approved by compliance) and revoke it, or send the case to manual review."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Access stays split; any extra access is narrow, approved and time-limited." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every crossing, withheld field, blocked reach and grant is recorded with who did it." },
      ],
      related: [
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now: its tools, whether each is allowed, asks first or is blocked, and what's out of reach and why." },
        { id: "convergence-point", name: "Convergence Point", summary: "When agents reach different answers, shows what they agreed, ruled out and still disagree on." },
        { id: "shared-cognitive-state", name: "Shared Cognitive State", summary: "Keeps what a cross-team effort holds true in one place, with owners, agreement and the version each agent works from." },
      ],
    },
  },
  // Assumption Surface, rebuilt 2 Dec from how Claude Code's plan mode, ChatGPT deep research's
  // clarifying questions and editable plan, Claude's visible thinking and Codex's /plan let a person
  // see and change what an agent assumes (research on the HAX Components board):
  // components/hax/v6/assumption-surface. The page text follows the board's spec.
  "assumption-surface": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "When agents reach different answers, lines up what each assumed and where it came from, and points to the one assumption that splits them.",
      solves: [
        "Two agents read the same case and give opposite answers. Reading both answers doesn't show why: the difference usually comes from one assumption, often one the agent guessed rather than read.",
        "Assumption Surface lines up what each agent assumed against the same questions, says where each came from (a named source, or inferred with no source), and marks the question where they differ as the reason their answers split. The person answers it, or asks the customer, and the conclusion built on the wrong assumption is marked stale, not silently rewritten, until the agent runs again.",
      ],
      steps: [
        { n: "01", title: "Line up the assumptions", text: "For each question the answers depend on, show what each agent assumed, side by side, and what context each could see." },
        { n: "02", title: "Say where each came from", text: "A named source, or \"inferred, no source\". An agent that couldn't see the context for a question says so." },
        { n: "03", title: "Point to the split", text: "Mark the question where the agents differ as the reason their answers differ, and link each conclusion to the assumptions it rests on." },
        { n: "04", title: "Settle it", text: "The person picks the right assumption, or asks the customer; a clarifying question waits for the reply." },
        { n: "05", title: "Mark stale, then re-run", text: "The conclusion built on the wrong assumption is marked stale with the reason. Re-running gives a new conclusion, and the old one stays visible." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees which assumption splits the agents, settles it or asks, and re-runs the agent whose conclusion went stale." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "agents reach different answers, before anyone adopts one", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to settle the assumption that splits them, or ask, and re-run what went stale", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Two agents reach different answers on the same case", "An assumption is corrected, by the person or by a reply", "A conclusion becomes stale, and is re-run"]}, {"title": "What the agent does", "text": "It states each assumption against a shared question with its source, or says it guessed, or that it couldn't see the context. It names the assumption its conclusion rests on, marks its conclusion stale when that assumption changes, and runs again only when asked."}, {"title": "What the receiver can do", "text": "Compare the assumptions, settle the one that splits the agents, ask the customer, re-run a stale conclusion, and see the old one in the record."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The one assumption behind a disagreement is visible, with where it came from." },
        { role: "Also supports", name: "Collaboration", slug: "collaboration", why: "The person supplies what the agents couldn't know, and the agents redo only what it changes." },
      ],
      related: [
        { id: "convergence-point", name: "Convergence Point", summary: "When agents reach different answers, shows what they agreed, ruled out and still disagree on." },
        { id: "source-attribution", name: "Source Attribution", summary: "Shows what a claim is based on so a person or another agent can verify it." },
        { id: "follow-up", name: "Follow Up", summary: "Asks for the one fact that changes the outcome, after doing what it can." },
      ],
    },
  },
  // Convergence Point, rebuilt 2 Dec from how Claude Code agent teams debate competing hypotheses
  // and how Codex and ChatGPT leave the pick between differing answers to the person (research on
  // the HAX Components board): components/hax/v6/convergence-point. The page text follows the
  // board's spec; Chat and State signal join the draft's shared record.
  "convergence-point": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared record", "State signal"],
    page: {
      summary: "When agents reach different answers, shows what they agreed, ruled out and still disagree on, so a person can adopt a side or send another round.",
      solves: [
        "A single agent tends to find one plausible explanation and stop looking. Running several agents on the same question fixes that, but leaves the person with several answers. A merged summary hides the disagreement; a pile of transcripts hides the result.",
        "Convergence Point shows the outcome of the debate in three parts: what every agent agreed on and why, what was ruled out and by whom, and what is still split, with each side's backers, evidence and risk, and the lead agent's recommendation. The person adopts a side, sends another round, or leaves it open, and the shared record keeps the choice.",
      ],
      steps: [
        { n: "01", title: "Investigate apart", text: "Each agent works its own theory in its own context, and states it with evidence." },
        { n: "02", title: "Challenge each other", text: "Agents try to disprove each other's theories. Each challenge records who made it, what it rests on, and whether the theory held up or was withdrawn." },
        { n: "03", title: "Show where they landed", text: "Agreed points with how many agents back them, ruled-out theories with who ruled them out, and what is still split, each side with its backers, evidence and risk, and the lead's recommendation." },
        { n: "04", title: "Decide", text: "The person adopts a side, sends the agents another round, or leaves it open. Any agent's theory and challenges open first." },
        { n: "05", title: "Keep the record", text: "The findings doc records the consensus, what was ruled out, and the decision with who made it. A decision can be reopened." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "", applies: true, note: "Agents challenge each other's theories and write the consensus to the findings doc; anything still split is recorded as open." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees what the agents agreed, ruled out and still disagree on, opens any agent's work, and adopts a side, sends another round or leaves it open." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "agents working on the same question reach different answers", "slot": "trigger"}, {"t": ", the lead agent"}, {"t": " "}, {"t": "resolves", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "its peer agents and the person operating them", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared record", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "the person to adopt a side, send another round, or leave it open", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Agents finish investigating and their theories differ", "One agent challenges another's theory, and it holds up, is disproved or is withdrawn", "The debate ends with points agreed and a question still split", "The person adopts a side, sends another round, leaves it open, or reopens a decision"]}, {"title": "What the agent does", "text": "The lead keeps agreed points, ruled-out theories and open questions apart, never merges a split into one answer, and names who backs each side and what it rests on. It recommends a side and says why, but waits for the person before acting on it."}, {"title": "What the receiver can do", "text": "Open an agent's theory, evidence and challenges, read the debate, adopt a side, send another round, leave the question open, or reopen a decision."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Agents test each other's answers, and the person settles what they couldn't." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every agreed point, ruled-out theory and decision shows who made it and what it rests on." },
      ],
      related: [
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows what each agent observed, assumed, and concluded so a person can understand why their answers differ." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Adopting a side is a choice the person makes before the agents act on it." },
        { id: "source-attribution", name: "Source Attribution", summary: "Each agreed point and each side cites what it rests on." },
        { id: "activity-record", name: "Activity Record", summary: "The record of each agent's work." },
      ],
    },
  },
  // Review as Dialogue rebuilt on 3 Dec from how agent tools take review feedback (Codex's inline
  // comments and "@codex fix", ChatGPT canvas's Suggest edits, Apply, Show changes and version
  // history, "@claude" in a pull request): each comment becomes a thread the agent answers by
  // revising, asking one question, or keeping a line with its reason; the reviewer settles each, and
  // the next version is built from the settled threads. components/hax/v6/review-as-dialogue.
  "review-as-dialogue": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "Turns review comments on an agent's draft into short threads: the agent revises, asks, or explains, and the next version is built from what the reviewer settles.",
      solves: [
        "When a person reviews an agent's draft, each comment usually goes in as an instruction and comes back as a rewrite. A comment that was a question gets a guess, a comment that breaks a rule gets carried out anyway, and the person has to reread the whole draft to see what changed.",
        "Review as Dialogue answers each comment in its own thread. The agent revises and shows the line before and after, asks one question when the comment could mean two things, or keeps a line and says what it rests on. The person settles each thread, and the next version is built from those answers, with its changes marked and an approval of its own.",
      ],
      steps: [
        { n: "01", title: "Comment on the draft", text: "The reviewer leaves comments on specific lines and sends them together." },
        { n: "02", title: "Answer each comment", text: "In each thread the agent revises (before and after), asks one question, or keeps a line and names the rule or source it rests on." },
        { n: "03", title: "Settle each thread", text: "The reviewer resolves a revision, answers the question, or accepts or overrules the agent's reason. Any answer can be undone." },
        { n: "04", title: "Build the next version", text: "Once every thread is settled, the next version is built from the answers, with additions and removals marked against the last one." },
        { n: "05", title: "Approve that version", text: "The new version is approved on its own; the earlier one stays available to compare." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The agent that wrote the draft answers the reviewer's comments." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The reviewer settles each thread; the drafting agent may check a rule or a price with another agent before it answers." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a reviewer comments on an agent's draft", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the reviewer", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI or chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to settle each thread, then approve the next version", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A reviewer sends comments on a draft", "The agent answers each comment in its thread", "The reviewer settles the last thread, and the next version is built"]}, {"title": "What the agent does", "text": "It answers every comment where it was left: it revises and shows the line before and after, asks one question when the comment is ambiguous, or keeps a line and names what it rests on. It builds the next version only from settled threads, and marks what changed."}, {"title": "What the receiver can do", "text": "Send comments, resolve a revision, answer the agent's question, accept or overrule its reason, undo an answer, compare versions with changes shown, and approve the new version."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Each comment gets an answer, a question or a reason, not just a rewrite." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing reaches the next version until the reviewer settles the thread it came from." },
      ],
      related: [
        { id: "co-editing-surface", name: "Co-Editing Surface", summary: "One document a person and agents write together, each section held by one of them." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
        { id: "follow-up", name: "Follow Up", summary: "Asks for the one fact that changes the outcome, after doing what it can." },
      ],
    },
  },
  // Concurrent Workspace Awareness rebuilt on 3 Dec from how agent tools notice edits made while they
  // work (Claude Code re-reads a file "modified since read" but can't tell a person from a formatter;
  // Codex's worktree doesn't see them until merge; ChatGPT canvas rewrites unless text is selected):
  // the agent stops before writing again, lists each change with who made it, says how it reads it
  // (the person's call, feedback, or unrelated), lets the person change that, and asks when it can't
  // tell. components/hax/v6/concurrent-workspace-awareness.
  "concurrent-workspace-awareness": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "When people edit a document while an agent is writing it, the agent stops, lists each change with who made it, says how it reads it, and asks when it can't tell.",
      solves: [
        "People don't wait for an agent to finish: they edit the same document while it writes. Agent tools notice that a file changed, but not who changed it or why. A person's deliberate fix, a formatter's line breaks and a colleague's edit elsewhere look the same, so the agent may revert the fix, copy the formatting, or treat someone else's edit as an instruction.",
        "Concurrent Workspace Awareness has the agent stop before writing again and list every change since it last read, with who made it. For each it says how it reads it: the person's call (kept, never reverted), feedback (applied elsewhere too), or unrelated (left alone). The person can change any reading, and a change the agent can't read, such as a removed step, is asked about before it carries on.",
      ],
      steps: [
        { n: "01", title: "Notice before writing", text: "Before it writes again, the agent checks what changed since it last read the document, and stops if anything did." },
        { n: "02", title: "Say who changed what", text: "Each change shows who made it (a person or a tool), where, and the text before and after." },
        { n: "03", title: "Say how it reads each one", text: "The person's call (kept, never put back), feedback (applied to similar places too), or unrelated (left alone), with the reason." },
        { n: "04", title: "Ask when it can't tell", text: "A change with more than one meaning, such as a removed step, is asked about before the agent goes on." },
        { n: "05", title: "Carry on from the current version", text: "With the readings settled, the agent writes from the document as it is now, keeping every change it was told to keep." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The agent and one person editing the same document at once." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person's edits are read as their call or as feedback; tools' and other agents' changes are kept apart from them." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Each person's change is attributed to them, and an edit by someone else isn't taken as the operator's instruction." },
      ],
      spec: [{"t": "When "}, {"t": "the document changed while the agent was writing it", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person editing with it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to correct how it read a change, answer its question, and let it resume", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The document changed since the agent last read it", "A change could mean more than one thing", "The person changes how the agent reads a change"]}, {"title": "What the agent does", "text": "It stops before writing again, lists every change with who made it, says whether it treats each as the person's call, feedback or unrelated and why, asks about a change it can't read, and writes on from the current version. It never puts back a person's change."}, {"title": "What the receiver can do", "text": "See every change since the agent last read, change how the agent reads any of them, answer its question, and let it resume."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "A person can edit while the agent writes, and the agent works from their changes, not over them." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person sees how each change was read and can correct it before the agent goes on." },
      ],
      related: [
        { id: "co-editing-surface", name: "Co-Editing Surface", summary: "One document a person and several agents write together, each section held by one of them." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Lines up what agents assumed and where it came from." },
        { id: "follow-up", name: "Follow Up", summary: "Asks for the one fact that changes the outcome, after doing what it can." },
      ],
    },
  },
  // Shared Cognitive State rebuilt on 4 Dec from how agent tools keep a shared picture across people
  // and agents (ChatGPT shared projects' instructions, files and memory, and group chats; Claude
  // Code agent teams' separate contexts, messages and task list; Codex's AGENTS.md): what the effort
  // holds true now, each item with its owner, who agreed and the agents that use it; an agent raises
  // a conflict; a change lands when the owning teams agree; and each agent shows the version it
  // works from. components/hax/v6/shared-cognitive-state; the page text follows the board spec.
  "shared-cognitive-state": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "Keeps what a cross-team effort holds true in one place, each goal, decision, assumption and question with its owner, who agreed and which agents use it, and shows which version each agent works from.",
      solves: [
        "When several teams and their agents work on one effort, each agent works from its own context and each team from its own plan. Agent tools share instructions and files, which anyone with edit access can change, but not what the effort currently believes: who decided it, who agreed, and which agents are relying on it. Two teams' decisions can contradict each other, and an agent can keep working from a belief that changed an hour ago.",
        "Shared Cognitive State keeps the effort's goal, decisions, assumptions and open questions in one place, each with its owner, the teams that agreed and the agents that use it. An agent that finds two items in conflict raises it with both. A change lands as a new version only when the teams that own it agree, and every agent shows the version it works from, so anyone can see who hasn't caught up.",
      ],
      steps: [
        { n: "01", title: "Hold one picture", text: "The effort's goal, decisions, assumptions and open questions, in one place for every team and agent." },
        { n: "02", title: "Say whose each item is", text: "Each item names the team that owns it, the teams that agreed, and the agents that use it. An assumption no one has confirmed says so." },
        { n: "03", title: "Raise conflicts", text: "An agent that finds two items in conflict raises it with both owners, shows both items and pauses the work that depends on them." },
        { n: "04", title: "Change by agreement", text: "One owner proposes a change; it lands as a new version when the other owner agrees. Until then both items stay as they are, and the proposal can be withdrawn." },
        { n: "05", title: "Show who has caught up", text: "Each agent shows the version it works from and what that means for its work, until every agent is on the new version." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "Agents work from the same shared state, raise conflicts they find in it, and pick up each new version." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "One person owns the shared state and settles what the agents raise." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Each team owns its items; a change to one needs the teams it affects to agree, and every team sees which agents have caught up." },
      ],
      spec: [{"t": "When "}, {"t": "work spans teams and their agents, or an agent finds two items in conflict", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "the teams that own those items", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system shared by several teams", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "one to propose a change and the other to agree before it lands", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Work spans several teams and their agents", "An agent finds two items in the shared state in conflict", "A change is agreed and the agents pick up the new version"]}, {"title": "What the agent does", "text": "It works from the shared state, names the version it works from, raises a conflict with both owners and pauses the work that depends on it, and picks up the new version once both have agreed."}, {"title": "What the receiver can do", "text": "See each item's owner, who agreed and which agents use it, propose a change for their team or agree to one, withdraw a proposal, and see which agents haven't caught up."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Teams and agents work from one picture, and change it only by agreement." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each item shows whose it is and who relies on it, and each agent shows the version it works from." },
      ],
      related: [
        { id: "assumption-surface", name: "Assumption Surface", summary: "Lines up what agents assumed and where it came from." },
        { id: "lineage-view", name: "Lineage View", summary: "When an agent's output is disputed, shows everything that used it and follows the correction through." },
        { id: "credential-boundary", name: "Credential Boundary", summary: "Keeps each agent inside its own scope and settles conflicts without pooling access." },
      ],
    },
  },
  // Priority Ranking rebuilt on 4 Dec from how agent tools order the work waiting for them (Claude
  // Code queuing what's typed while it works, Codex's steer-or-queue with queued items run in order,
  // ChatGPT Pulse learning from thumbs without saying what it learned): each task shows the factors
  // behind its place; a move asks why and becomes a named rule, or stays one-off; the rules are
  // listed and removable; new urgent work says what it pushed down. components/hax/v6/priority-ranking.
  "priority-ranking": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "Shows the order the agent will work in, with the factors behind each place; when the person moves a task it asks why and keeps the answer as a rule they can see, and when urgent work arrives it says what it pushed down.",
      solves: [
        "Agents mostly work in the order things arrived, or the order the person happened to type them. Nothing says why one task comes before another. When the person reorders, the agent either forgets it next time or learns something it never states, and when urgent work turns up, other work slides down without anyone being told.",
        "Priority Ranking shows the queue with a reason and the factors behind each task's place (who's affected, the deadline, the effort), and the rules the agent ranks by. When the person moves a task, the agent asks why: the answer becomes a named rule added to that list, which they can remove, or stays a one-off. When urgent work arrives, the agent places it, says what it pushed down and why, and lets the person keep it there or put it last.",
      ],
      steps: [
        { n: "01", title: "Rank with reasons", text: "Each task shows why it's where it is: who's affected, when it's due, how long it takes. The first is marked as in progress." },
        { n: "02", title: "Show the rules", text: "The rules the agent ranks by are listed under the queue, in order." },
        { n: "03", title: "Ask why a task moved", text: "When the person moves a task, the agent asks why, with likely answers and “just this time”." },
        { n: "04", title: "Learn in the open", text: "An answer becomes a named rule in the list, marked as learned from the person, and can be removed; “just this time” changes nothing else." },
        { n: "05", title: "Say what new work displaced", text: "Urgent work is placed with its reason, and the agent says which task moved down and whether its deadline is still safe; the person can keep it there or put it last." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The person sees the order one agent will work in and teaches it by moving tasks." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees each agent's queue, why it's ordered that way, and what a new task pushed down." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A team sees one ranking, with each move and each learned rule attributed to the person who made it." },
      ],
      spec: [{"t": "When "}, {"t": "several tasks are waiting, the person reorders them, or urgent work arrives", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to reorder, say why, and keep or move new work", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Several tasks are waiting", "The person moves a task", "Urgent work arrives and changes the order"]}, {"title": "What the agent does", "text": "It ranks the tasks with the factors behind each place and lists its rules, asks why a task was moved and keeps the answer as a named rule or a one-off, and says what new work pushed down and whether its deadline is still safe."}, {"title": "What the receiver can do", "text": "Move any task, say why or keep it to this time, remove a learned rule, and keep new work where it was placed or put it last."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Every place in the queue has a reason, and every rule the agent ranks by is listed." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person reorders, decides whether a move becomes a rule, and can remove any rule." },
      ],
      related: [
        { id: "task-creation", name: "Task Creation", summary: "Proposes a commitment from the conversation as a task, with its owner, sign-off and due date." },
        { id: "authority-gradient", name: "Authority Gradient", summary: "Sets how much an agent decides alone in each area of work, matched to its risk." },
        { id: "subtask-generation", name: "Subtask Generation", summary: "Breaks a big task into subtasks in stages, with owners, what each waits on, and where it stops for the person." },
      ],
    },
  },
  // Subtask Generation rebuilt on 4 Dec from how agent tools break big work into pieces (Claude
  // Code's plan mode approved as a whole, Codex's old Ask mode with a Start button per suggested
  // task, ChatGPT deep research's editable plan): subtasks in stages, each with its owner, done-when,
  // what it waits on and an optional go-ahead; removing one says what it costs and what depended on
  // it; accepting starts the first stage only. components/hax/v6/subtask-generation.
  "subtask-generation": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "Breaks a task too big for one step into subtasks laid out in stages: what runs together, who does each, what done means, what each waits on, and where the agent will stop for the person's go-ahead.",
      solves: [
        "A big task gets handed over as one job, or broken into a plan that's approved as a single block of text. The person can't see which parts run at the same time and which wait, who does each part, or where the work will stop for them, and if they cut a step, nothing says what depended on it.",
        "Subtask Generation lays the subtasks out in stages. Each has an owner, what done means, an estimate, what it waits on, and whether it needs the person's go-ahead before it starts, which they can switch on or off. Removing a subtask says what that costs and which subtasks depended on it, with undo. Accepting starts only the first stage; the rest wait for what they depend on and for any go-ahead.",
      ],
      steps: [
        { n: "01", title: "Split into stages", text: "Subtasks are grouped by what they wait on: those in the same stage run at the same time." },
        { n: "02", title: "Give each an owner and a finish", text: "Each subtask names who does it, what done means and roughly how long it takes." },
        { n: "03", title: "Mark the stops", text: "A subtask that should wait for the person's go-ahead says so; the person can add or remove that stop on any subtask." },
        { n: "04", title: "Show what a cut costs", text: "Removing a subtask says what that costs and which subtasks waited on it; it can be undone." },
        { n: "05", title: "Start the first stage", text: "Accepting starts only the first stage; later stages start as what they wait on finishes, and stop where the person asked." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "Each agent takes its subtasks and starts when what it waits on is done." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person reviews the breakdown, sets where the work stops for them, and starts it." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Teams see who does each subtask and which stage it's in." },
      ],
      spec: [{"t": "When "}, {"t": "a task is too big for one step", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who owns the task", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to remove subtasks, set where it stops for them, and start it or keep it as one task", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A task is too big for one step", "The person removes a subtask or changes where it stops", "The person starts the work or keeps it as one task"]}, {"title": "What the agent does", "text": "It lays the subtasks out in stages with owner, done-when, estimate and what each waits on, marks where it will stop for the person, says what removing a subtask costs, and starts only the first stage."}, {"title": "What the receiver can do", "text": "Remove a subtask (and undo), switch the go-ahead on or off for any subtask, start the first stage, or keep it as one task."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The breakdown shows what runs together, who does each part, and what each waits on." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person decides where the work stops for them, and cutting a step shows what it costs." },
      ],
      related: [
        { id: "task-creation", name: "Task Creation", summary: "Proposes a commitment from the conversation as a task, with its owner, sign-off and due date." },
        { id: "task-assignment", name: "Task Assignment", summary: "Hands a task to the peer best placed to do it, in view of the person, with who owns it at each step." },
        { id: "priority-ranking", name: "Priority Ranking", summary: "Shows the order the agent will work in and why, and learns from the person's reordering in the open." },
      ],
    },
  },
  // Disclosure Gradient rebuilt on 3 Dec from how agent tools layer the detail behind a result
  // (Claude Code's condensed view and Ctrl+O transcript with subagents folded to a line; ChatGPT deep
  // research's step-and-source sidebar; Claude Research's lead agent and subagents): four depths, each
  // adding to the last (outcome, why, who did what, full trace), with what's new marked after the
  // result changes. components/hax/v6/disclosure-gradient.
  "disclosure-gradient": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "Leads with a team of agents' result, then opens why it holds, who did what and the full trace, one depth at a time, marking what's new when the result changes.",
      solves: [
        "When several agents work on something, the person wants the result first. But when they need to check it, agent tools offer two depths: the answer, or the whole transcript, with each helper agent's run folded into one line. What's missing is the middle: why the result holds, and what each agent was asked and gave back.",
        "Disclosure Gradient keeps the result on top and puts the detail in four depths the person moves through: the outcome, the reasons with their evidence, the handoffs between agents, and the full trace. Each depth adds to the one before. When the result changes, the outcome says what it was, and each depth marks what's new until the person has looked.",
      ],
      steps: [
        { n: "01", title: "Lead with the outcome", text: "The status, what happened, and whether anything is needed from the person. No agents or steps by default." },
        { n: "02", title: "Why it holds", text: "Each reason the result holds, with the evidence it rests on." },
        { n: "03", title: "Who did what", text: "Each handoff between agents: what the lead asked, what came back, when, and in how many steps." },
        { n: "04", title: "The full trace", text: "Every event in order, filterable by agent, for a deeper check or a postmortem." },
        { n: "05", title: "Mark what changed", text: "When the result changes, the outcome shows what it was, and new reasons, handoffs and events are marked until the person has looked at them." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here: with one agent there are no handoffs to show." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The operator reads the outcome and opens the reasons, handoffs or trace only when they need to check." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Someone reviewing later, as in a postmortem, starts from the trace; the operator stays on the outcome." },
      ],
      spec: [{"t": "When "}, {"t": "a team of agents reports a result, or the result changes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the operator", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to read the outcome, and open why, who did what or the full trace when they need to", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A team of agents reports a result", "The person asks why, or who did what", "The result changes after it was reported"]}, {"title": "What the agent does", "text": "It leads with the outcome and whether anything is needed, keeps the reasons, handoffs and trace one depth each, says what the result was when it changes, and marks what's new in each depth until the person has looked."}, {"title": "What the receiver can do", "text": "Read the outcome, open why it holds, see what each agent was asked and gave back, filter the full trace by agent, and go back to the outcome at any time."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The result leads; the reasons, handoffs and trace are one step deeper each." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every result can be followed down to what each agent was asked, what it gave back and every event." },
      ],
      related: [
        { id: "activity-record", name: "Activity Record", summary: "Keeps the lasting record of one agent's steps under its answer." },
        { id: "inline-rationale", name: "Inline Rationale", summary: "One result's reason, folded beside it." },
        { id: "source-attribution", name: "Source Attribution", summary: "Shows what a claim is based on so a person or another agent can verify it." },
      ],
    },
  },
  // Lineage View rebuilt on 4 Dec from how agent tools show where a result came from and what rests
  // on it (ChatGPT deep research's sources and activity history, Claude's citations, Codex's cited
  // logs and test output, Claude Code agent teams' task dependencies, and data tools' downstream
  // impact analysis): a disputed output shows its source and every piece of work that used it,
  // directly or through other work; what leaves the company is held; once the correction is
  // accepted, agents redo their work and the person gets the decisions that are theirs.
  // components/hax/v6/lineage-view; the page text follows the board spec.
  "lineage-view": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "When an agent's output is disputed, shows where it came from and everything that used it, directly or through other work, holds what would reach customers, and follows the correction through.",
      solves: [
        "Agent tools point upstream: an answer cites its sources, a task shows the logs and tests behind it. None points the other way. When an agent's figure turns out to be wrong, nobody can see which decisions, drafts and forecasts used it, so a promotion goes out on stock that isn't there, and each team finds out separately.",
        "Lineage View shows a disputed output with where it came from and what disputes it, and lists every piece of work that used it, directly or through other work, with what each assumed. Anything that would reach customers is held while it's disputed. Once the person accepts the correction, the agents redo what they can, and the decisions that were a person's go back to that person; what was held waits for them.",
      ],
      steps: [
        { n: "01", title: "Show both sides of the dispute", text: "The reported figure, who produced it and from what, next to the figure that disputes it, who found it and why." },
        { n: "02", title: "List what used it", text: "Every decision, reservation, forecast or draft that used the figure, with its agent, its path to the figure (directly or through other work) and what it assumed." },
        { n: "03", title: "Hold what goes out", text: "Work that would reach customers or other systems is held while the figure is disputed, and says so." },
        { n: "04", title: "Follow the correction", text: "When the person accepts the correction, each agent redoes the work that's its own and says what changed; the old figure is kept as an earlier version." },
        { n: "05", title: "Return decisions to people", text: "A decision a person made on the old figure goes back to them; work that depends on it waits until they decide, then follows." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "Agents that used the figure redo their work from the correction, and pass the change on to work built on theirs." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "The person accepts the correction and makes the decisions that were theirs; the agents redo the rest." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Sales, fulfillment, finance and marketing see what used the same figure, and each decision goes back to the person who made it." },
      ],
      spec: [{"t": "When "}, {"t": "an agent's output is disputed or corrected", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "every team whose work used it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system shared by several teams", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to accept the correction, then decide what was theirs while the agents redo the rest", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An agent's output is disputed by a newer or better source", "The person accepts the correction", "A decision made on the old output goes back to a person"]}, {"title": "What the agent does", "text": "It shows both figures and where each came from, lists every piece of work that used the output with its path and what it assumed, holds what would reach customers, and after the correction redoes its own work, says what changed and keeps the old figure as an earlier version."}, {"title": "What the receiver can do", "text": "Compare the two figures, see what used the output and how, accept the correction or undo it, decide again on what was theirs, and change that decision before anything goes out."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every piece of work can be traced to the figure it used, and a correction can be followed to everything it changes." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing reaches customers on a disputed figure, and decisions a person made come back to them." },
      ],
      related: [
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim where it's made, down to the exact passage." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Lines up what agents assumed and where it came from." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
      ],
    },
  },
  // Co-Editing Surface rebuilt on 3 Dec from how agent tools handle several writers on one artifact
  // (Claude Code agent teams lock task claims, not files, and advise one owner per file; Codex gives
  // each task its own worktree; ChatGPT canvas rewrites the whole piece unless text is selected): each
  // section has a holder who alone writes in it, the person can take a section over and hand it back
  // with their text kept, and an agent suggests changes to sections it doesn't hold.
  // components/hax/v6/co-editing-surface.
  "co-editing-surface": {
    kit: 0,
    m3: true,
    places: ["Shared UI", "Chat", "State signal"],
    page: {
      summary: "One document a person and several agents write together: each section shows who holds it, the person can take a section over and hand it back with their text kept, and agents suggest changes to sections they don't hold.",
      solves: [
        "When several agents and a person write one document, agent tools either keep the writers apart (one owner per file, or each agent in its own copy until a merge) or let an agent rewrite the whole piece. Either way the person can't step into a section an agent is writing without their words being overwritten later, and nobody can see who wrote what.",
        "Co-Editing Surface shares one document and gives each section a holder, shown on the section. Only the holder writes in it. The person can take over an agent's section, which stops the agent there, and hand it back: the agent finishes around the person's text, never over it. An agent that wants to change a section it doesn't hold suggests the change to the holder. Every paragraph keeps its author.",
      ],
      steps: [
        { n: "01", title: "Show who holds each section", text: "Each section names its holder, a person or an agent, and whether it is being written now." },
        { n: "02", title: "Write only where you hold", text: "Agents write only in the sections they hold; every paragraph keeps its author." },
        { n: "03", title: "Take over, hand back", text: "The person can take over an agent's section; the agent stops there. Handed back, it finishes around the person's text, which it doesn't rewrite." },
        { n: "04", title: "Suggest across sections", text: "An agent that wants to change a section it doesn't hold suggests it to the holder, with why; the holder accepts or dismisses it." },
        { n: "05", title: "Mark it ready", text: "Once no one is writing and no suggestion waits, the person marks the document ready for review." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here: one agent and one person don't need section holders." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person and several agents write one document, each section held by one of them." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Several people hold sections too; suggestions go to whoever holds the section." },
      ],
      spec: [{"t": "When "}, {"t": "several agents and a person write one document", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the operator", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to take over or hand back a section, and accept or dismiss suggestions", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Several agents and a person write one document", "The person takes over a section an agent is writing, or hands it back", "An agent wants to change a section it doesn't hold"]}, {"title": "What the agent does", "text": "It writes only in the sections it holds, stops when the person takes one over, finishes around the person's text when it's handed back, and suggests changes to other sections instead of making them. Every paragraph keeps its author."}, {"title": "What the receiver can do", "text": "See who holds each section and who wrote each paragraph, take over a section, add to it, hand it back, accept or dismiss a suggestion, and mark the document ready for review."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "A person and several agents write one document without overwriting each other." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person can step into any section, and their text stays theirs when they hand it back." },
      ],
      related: [
        { id: "concurrent-workspace-awareness", name: "Concurrent Workspace Awareness", summary: "When people edit while an agent writes, the agent says how it read each change." },
        { id: "review-as-dialogue", name: "Review as Dialogue", summary: "Each review comment gets an answer in its thread: a revision, a question or a reason." },
        { id: "disclosure-gradient", name: "Disclosure Gradient", summary: "Leads with the result, then opens why, who did what and the full trace, one depth at a time." },
      ],
    },
  },
  // Workshop Card rebuilt on 4 Dec from how agent tools schedule a session for a group (Claude's
  // calendar connector finds free time; ChatGPT's reads events; Copilot in Outlook reschedules only
  // one-to-ones, can't tell what a decline means and doesn't tell attendees; Codex doesn't schedule):
  // each agenda item names the person it needs, the card says whether the session can run, and when
  // someone it needs can't come the agent brings the organiser options and tells everyone why.
  // components/hax/v6/workshop-card; the page text follows the board spec.
  "workshop-card": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "Keeps a group session current after the invite: each agenda item names who it needs, the card says whether the session can still run, and when someone it needs can't come, the agent brings the organiser options and tells everyone what changed.",
      solves: [
        "Agents can find a free slot and send an invite, then stop. The replies come back as yes, no or maybe, with nothing saying whether the session can still do its job. When the one person an item needs declines, nobody notices until the meeting, and a decline doesn't say whether the time is the problem. Tools that move meetings do it quietly, or only for one-to-ones.",
        "Workshop Card ties each agenda item to the person it needs and says, as answers come in, whether the session can run: waiting, at risk or ready. A decline says whether the time is the problem. When someone the session needs can't come, the agent brings the organiser times when everyone needed is free, or the option to run without that item, then tells everyone invited what changed and why, and asks again only the people it affects.",
      ],
      steps: [
        { n: "01", title: "Schedule with a purpose", text: "The card shows when and where, and the agenda with the person each item needs; anyone else is optional." },
        { n: "02", title: "Say whether it can run", text: "As people answer, the card says whether every item has the person it needs: waiting on a reply, at risk, or ready." },
        { n: "03", title: "Make declines useful", text: "A decline says whether the time is the problem, with a note, so the agent knows whether to look for another time." },
        { n: "04", title: "Bring the organiser options", text: "When someone an item needs can't come, the agent offers times when everyone needed is free, with who else can make each, or running without that item and how it'll be covered." },
        { n: "05", title: "Tell everyone why", text: "The change goes to everyone invited with the reason; only the people it affects are asked again. The organiser can undo it." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "One agent schedules the session for an organiser and keeps it current as people answer." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "A scheduling agent and a note-taking agent work for one organiser, who decides when the session is at risk." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Everyone invited sees the same card: who each item needs, who's coming, and why anything moved." },
      ],
      spec: [{"t": "When "}, {"t": "it schedules a session for a group, or someone the session needs can't come", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "the organiser and everyone invited", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system shared by several people", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to answer, and the organiser to choose a new time or to run without an item", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent schedules a session for a group", "Someone answers, and the session's readiness changes", "Someone an agenda item needs can't make the time"]}, {"title": "What the agent does", "text": "It ties each agenda item to the person it needs, says whether the session can run, asks whether a decline is about the time, offers the organiser times when everyone needed is free or running without the item, and tells everyone what changed and why."}, {"title": "What the receiver can do", "text": "Answer with a note, see who each item needs and who's coming, and, as the organiser, move the session, keep it without an item, or undo the change."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Everyone invited sees the same session and whether it can still do its job." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each agenda item says who it needs, and every change says why." },
      ],
      related: [
        { id: "shared-cognitive-state", name: "Shared Cognitive State", summary: "Keeps what a cross-team effort holds true in one place, with owners, agreement and the version each agent works from." },
        { id: "task-assignment", name: "Task Assignment", summary: "Hands a task to the peer best placed to do it, in view of the person, with who owns it at each step." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
      ],
    },
  },
  // Decision Record rebuilt on 3 Dec from how agent tools keep a decision once it's made (Claude
  // Code's "don't ask again" rules and hook reasons, Codex auto-review's rationale and /approve,
  // ChatGPT agent's confirmations): one sealed record per decision, with who decided (a person, a
  // standing rule or a reviewer agent), both sides' reasons, and corrections added, never edited in.
  // components/hax/v6/decision-record; the page text follows the board spec.
  "decision-record": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "Keeps each decision with the action it allowed or stopped: who decided, why, and what it rested on, sealed so it can be trusted later.",
      solves: [
        "Agents ask before actions that matter, and the answer comes from a person, a standing rule or another agent. Afterwards the why is scattered: an approval in a chat, a rule in a settings file, a reviewer's rationale in a session log. When someone later asks why the refund went out, or why it didn't, nobody can show it in one place.",
        "Decision Record keeps the decision with the action. It holds what was proposed and why it needed a decision, who decided and their reason, the agent's reason, what else it considered and what it rested on. Once made, the record is sealed: a correction is added under it with who and when, never edited in.",
      ],
      steps: [
        { n: "01", title: "Ask with the case", text: "The agent asks with the action, why it needs a decision (over a limit, a flagged account), its reason, what else it considered and what that rests on." },
        { n: "02", title: "Decide with a reason", text: "The person approves, with an optional note, or declines, with a reason the agent passes on. A standing rule or a reviewer agent decides the same way and is named as the decider." },
        { n: "03", title: "Seal it", text: "The decision, both reasons and the result are sealed into one record, reached from the action in the chat and listed with the team's other decisions." },
        { n: "04", title: "Correct by adding", text: "Anyone who learns more adds a correction under the record, with their name and the time. The original stays as it was." },
        { n: "05", title: "Find and export", text: "The log filters by who decided and exports the sealed records with their corrections for an audit." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "A reviewer agent decides for another agent; its rationale is kept the same way." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person approves or declines with a reason, and later reads or corrects the record." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "The team reads who decided each action and why, and an auditor exports the records." },
      ],
      spec: [{"t": "When "}, {"t": "an agent's action needs a decision before it runs", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "commits", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who decides, and whoever reviews it later", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to approve or decline with a reason, and later read, correct or export the record", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An action is over the agent's limit, or hits a rule or a reviewer", "A person, a standing rule or a reviewer agent approves or declines it", "Someone adds a correction, or exports the records for an audit"]}, {"title": "What the agent does", "text": "It asks with its reason, the options it considered and the evidence and policy it rests on, acts only on the decision, passes a decline's reason on, and seals the decision with the result. It never edits a sealed record."}, {"title": "What the receiver can do", "text": "Approve with an optional note, decline with a reason, open the sealed record from the chat or the log, filter by who decided, add a correction, and export the records."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every action that needed a decision can be traced to who decided, why, and what it rested on." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person's reason travels with the decision, and a correction is added without rewriting what happened." },
      ],
      related: [
        { id: "activity-record", name: "Activity Record", summary: "Keeps the full record of the agent's work; a decision is one entry in it." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it acts." },
        { id: "authority-gradient", name: "Authority Gradient", summary: "Sets how much an agent decides alone in each area of work, matched to its risk." },
      ],
    },
  },
  // Authority Gradient rebuilt on 4 Dec from how agent tools let people set how much an agent decides
  // alone (Claude Code's allow / ask / deny rules and managed settings, Claude connectors' Always
  // allow / Needs approval / Blocked under an organisation role, Codex's approval policy and the
  // narrow rules it proposes at an approval, ChatGPT agent's fixed confirmations): a level per area
  // of work, grouped by risk, with who set it and the organisation's limits, and at the boundary a
  // narrower rule the person scopes. components/hax/v6/authority-gradient; the page text follows the
  // board spec.
  "authority-gradient": {
    kit: 0,
    m3: true,
    places: ["Settings panel", "Chat", "State signal"],
    page: {
      summary: "Sets how much an agent decides on its own in each area of work, matched to its risk and within the organisation's limits, and turns repeated approvals into narrow rules the person scopes.",
      solves: [
        "One switch for how much an agent may do is either too loose for refunds or too tight for lookups. Agent tools let people allow, ask or block each tool, but in tool names rather than the work (refunds up to $1,000), without saying who set a level or where an admin's limit stops them. And the same safe request gets approved again and again, or waved through with a rule broader than intended.",
        "Authority Gradient sets a level for each area of work, grouped by its risk: Act alone, Act then tell me, Ask first, or Not allowed. Each shows who set it and when; an organisation's limit is shown where it applies, and looser levels can't be chosen there. When the agent reaches an Ask first area it stops and asks, and after a run of approvals it can offer a narrower rule, which the person scopes before it's added and can remove any time.",
      ],
      steps: [
        { n: "01", title: "Group the work by risk", text: "Areas of work are named in the work's terms (refunds up to $1,000, replies to customers) and grouped by risk: looking things up, changes that can be undone, money out or what can't be undone." },
        { n: "02", title: "Set a level per area", text: "Each area is Act alone, Act then tell me, Ask first or Not allowed, with what that level means and who set it, when." },
        { n: "03", title: "Respect the limits above", text: "Where the organisation sets a limit, it's shown on the area and looser levels can't be chosen. A narrower setting applies before a broader one; a limit always applies." },
        { n: "04", title: "Stop at the boundary", text: "In an Ask first area the agent stops with the action, why it needs a yes and which setting made it ask. The person approves once or declines." },
        { n: "05", title: "Offer a narrower rule", text: "After repeated approvals, the agent offers a rule for just that kind of action. The person sets how far it reaches before it's added, and can remove it from the settings later." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The person sets how much one agent decides alone in each area of its work." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sets each agent's level per area, sees which agent acted at which level, and answers the agent that reaches an Ask first area." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "An admin sets limits for the organisation; each person sets levels within them, and everyone sees who set each one." },
      ],
      spec: [{"t": "When "}, {"t": "work is set up, or an agent reaches an area where it must ask first", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who sets its authority", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the settings panel and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to set or change a level, approve once or decline, and scope a rule before it's added", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Work is set up, or the person reviews what the agents may do", "An agent reaches an area set to Ask first", "The same kind of action has been approved again and again"]}, {"title": "What the agent does", "text": "It acts alone, acts and reports, asks first or doesn't act, as each area is set; stops at an Ask first area with the action and the setting that made it ask; and offers a narrower rule after repeated approvals. It never goes past an organisation's limit."}, {"title": "What the receiver can do", "text": "Set or change the level of any area within the limits, see who set each and when, approve once or decline at the boundary, scope a proposed rule before adding it, and remove it later."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person decides, area by area, how much the agent does without them, and narrows any rule before it's added." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every level says what it means, who set it, and where an organisation's limit applies." },
      ],
      related: [
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now: each tool allowed, asking first or blocked." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it acts." },
      ],
    },
  },
  // Memory Commitment Review rebuilt on 3 Dec from how agent tools decide what to remember (ChatGPT
  // saves memories without asking and says "Memory updated"; Claude keeps per-project memory you can
  // edit in Settings; Claude Code's auto memory and Codex memories are written by the agent in the
  // background). Here nothing from a session is kept until the person saves it, each memory with its
  // source, who sees it, and what it replaces. components/hax/v6/memory-commitment-review.
  "memory-commitment-review": {
    kit: 0,
    m3: true,
    places: ["Chat", "Settings panel", "State signal"],
    page: {
      summary: "Before anything from a session becomes long-term memory, shows what the agent would remember, where it learned it, who will see it and what it replaces, and keeps only what the person saves.",
      solves: [
        "Agents now remember across sessions, and most decide for themselves what to keep: a note that memory was updated, a file the agent writes, a summary made in the background. The person finds out afterwards, if at all. A one-off detail gets kept, a sensitive one is shared with the wrong people, and when a fact changes, the old memory and the new one can both stay.",
        "Memory Commitment Review asks first. At the end of a session the agent lists what it would remember, each with where it learned it, who would see it, and the memory it replaces or what it believed earlier in the session. It says when it would leave something out. The person keeps, edits, rescopes or drops each one, and nothing is kept until they save. Anything saved can be forgotten later.",
      ],
      steps: [
        { n: "01", title: "List what it would remember", text: "At the end of a session, the agent lists each thing it would keep, with the message or document it came from and when." },
        { n: "02", title: "Show what it changes", text: "A memory that replaces an older one shows the old one; a belief that changed during the session shows what the agent assumed before and why it changed." },
        { n: "03", title: "Say what to leave out", text: "The agent marks what it would not keep (one-off, sensitive or soon out of date) and why, switched off by default." },
        { n: "04", title: "Decide each one", text: "The person keeps or drops each memory, edits its wording, and sets who sees it: just them, the project or the team." },
        { n: "05", title: "Save, then manage", text: "Nothing is kept until the person saves. Saved memories appear by who sees them, with their source, and each can be forgotten." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person decides what the agent keeps from a session, and who it's kept for." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "A project or team memory is used by every agent in it, so the person sees that scope before saving." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A memory saved for the team reaches everyone on it; the review says who before it's saved." },
      ],
      spec: [{"t": "When "}, {"t": "a session ends and the agent would keep something from it", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person whose memory it is", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to keep, edit, rescope or drop each memory, then save", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A session ends and the agent has something it would remember", "A belief changed during the session, or a new fact replaces a saved memory", "The person saves, saves nothing, or later forgets a memory"]}, {"title": "What the agent does", "text": "It lists each memory it would keep with its source, time and scope, shows the memory it replaces or what it believed earlier, says what it would leave out and why, and keeps nothing until the person saves."}, {"title": "What the receiver can do", "text": "Keep or drop each memory, edit its wording, choose who sees it, save or save nothing, undo the save, and forget any saved memory later."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing from a session becomes memory until the person saves it, and anything saved can be forgotten." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every memory keeps where it was learned and what it replaced." },
      ],
      related: [
        { id: "agent-memory", name: "Agent Memory", summary: "Marks which memory shaped an answer, and lets the person correct it there." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Lines up what agents assumed and where it came from." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps each decision with the action: who decided, why, and what it rested on." },
      ],
    },
  },
};
