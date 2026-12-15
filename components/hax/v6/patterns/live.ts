import type { Page } from "./data";
import { LIVE as STRUCTUREDOUTPUT_LIVE } from "../structured-output/live";
import { LIVE as VARIATIONS_LIVE } from "../variations/live";
import { LIVE as SUMMARY_LIVE } from "../summary/live";
import { LIVE as MULTIMODALOUTPUT_LIVE } from "../multimodal-output/live";
import { LIVE as CITATIONS_LIVE } from "../citations/live";
import { LIVE as CONFIDENCEINDICATORS_LIVE } from "../confidence-indicators/live";
import { LIVE as REFERENCES_LIVE } from "../references/live";
import { LIVE as ERROREMPTYSTATES_LIVE } from "../error-empty-states/live";
import { LIVE as PREVIEWOUTPUT_LIVE } from "../preview-output/live";
import { LIVE as SAMPLERESPONSE_LIVE } from "../sample-response/live";
import { LIVE as VERIFICATION_LIVE } from "../verification/live";
import { LIVE as COSTESTIMATES_LIVE } from "../cost-estimates/live";
import { LIVE as ACTIONPLAN_LIVE } from "../action-plan/live";
import { LIVE as SHAREDVISION_LIVE } from "../shared-vision/live";
import { LIVE as CHAINEDACTION_LIVE } from "../chained-action/live";
import { LIVE as DRAFTMODE_LIVE } from "../draft-mode/live";
import { LIVE as STREAMING_LIVE } from "../streaming/live";
import { LIVE as TRANSCRIPT_LIVE } from "../transcript/live";
import { LIVE as PROCESSINGSTEPS_LIVE } from "../processing-steps/live";
import { LIVE as FOOTPRINTS_LIVE } from "../footprints/live";
import { LIVE as CONTROLS_LIVE } from "../controls/live";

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
  // PreviewOutput (14 Dec), its page text in ../preview-output/live.ts
  "preview-output": PREVIEWOUTPUT_LIVE,
  // SampleResponse (14 Dec), its page text in ../sample-response/live.ts
  "sample-response": SAMPLERESPONSE_LIVE,
  // Verification (14 Dec), its page text in ../verification/live.ts
  "verification": VERIFICATION_LIVE,
  // CostEstimates (14 Dec), its page text in ../cost-estimates/live.ts
  "cost-estimates": COSTESTIMATES_LIVE,
  // ActionPlan (14 Dec), its page text in ../action-plan/live.ts
  "action-plan": ACTIONPLAN_LIVE,
  // SharedVision (14 Dec), its page text in ../shared-vision/live.ts
  "shared-vision": SHAREDVISION_LIVE,
  // ChainedAction (14 Dec), its page text in ../chained-action/live.ts
  "chained-action": CHAINEDACTION_LIVE,
  // DraftMode (14 Dec), its page text in ../draft-mode/live.ts
  "draft-mode": DRAFTMODE_LIVE,
  // StructuredOutput (13 Dec), its page text in ../structured-output/live.ts
  "structured-output": STRUCTUREDOUTPUT_LIVE,
  // Variations (13 Dec), its page text in ../variations/live.ts
  "variations": VARIATIONS_LIVE,
  // Summary (13 Dec), its page text in ../summary/live.ts
  "summary": SUMMARY_LIVE,
  // MultimodalOutput (13 Dec), its page text in ../multimodal-output/live.ts
  "multimodal-output": MULTIMODALOUTPUT_LIVE,
  // Citations (13 Dec), its page text in ../citations/live.ts
  "citations": CITATIONS_LIVE,
  // ConfidenceIndicators (13 Dec), its page text in ../confidence-indicators/live.ts
  "confidence-indicators": CONFIDENCEINDICATORS_LIVE,
  // References (13 Dec), its page text in ../references/live.ts
  "references": REFERENCES_LIVE,
  // Streaming (10 Dec), its page text in ../streaming/live.ts
  "streaming": STREAMING_LIVE,
  // ErrorEmptyStates (13 Dec), its page text in ../error-empty-states/live.ts
  "error-empty-states": ERROREMPTYSTATES_LIVE,
  // Transcript (10 Dec), its page text in ../transcript/live.ts
  "transcript": TRANSCRIPT_LIVE,
  // ProcessingSteps (10 Dec), its page text in ../processing-steps/live.ts
  "processing-steps": PROCESSINGSTEPS_LIVE,
  // Footprints (10 Dec), its page text in ../footprints/live.ts
  "footprints": FOOTPRINTS_LIVE,
  // Controls (10 Dec), its page text in ../controls/live.ts
  "controls": CONTROLS_LIVE,
  // Activity Record rebuilt on 1 Dec from how Claude, Codex and ChatGPT keep the record of an agent's
  // work (research and spec on the HAX Components board): the steps fold under the answer, the
  // answer cites them, the transcript and Rewind sit under the turn, and a session list holds work
  // until someone reviews it. components/hax/v6/activity; the page text follows the board spec.
  "activity-record": {
    kit: 0,
    m3: true,
    page: {
      summary: "A lasting record of the agent's work, to check later, follow up or undo.",
      solves: [
        "Agents work for minutes or hours while the person is away. The answer alone isn't enough: they need what the agent read, ran and changed, and what it didn't check.",
        "Activity Record folds the steps into one line under the answer, opening to each step and its output. Sessions wait in a list until reviewed.",
      ],
      steps: [
        { n: "01", title: "Record each step", text: "Every read, search, command, edit and question is saved with its time and output." },
        { n: "02", title: "Fold when the turn ends", text: "Steps fold into one line. The answer links claims to steps and names what wasn't checked." },
        { n: "03", title: "Open as far as needed", text: "The line opens to grouped steps (\"Searched logs 3 times\"); each step opens to its output." },
        { n: "04", title: "Come back to it", text: "Finished or waiting work stays in a session list with a one-line summary." },
        { n: "05", title: "Act on it", text: "Follow up, or rewind the code, the conversation or both. The record stays." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the record, opens doubtful steps, and follows up or rewinds." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "One row per session, grouped by need; the person opens one at a time." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a turn ends, or the person returns to unattended work", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "signals", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to review the record, follow up or rewind", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A turn ends and its steps fold", "A background session finishes, fails or asks", "The person opens a step, transcript or session", "The person rewinds to before a turn"]}, {"title": "What the agent does", "text": "It records every step, folds them under the answer, links each claim to its step, and names what it didn't check. It reports nothing outside the record."}, {"title": "What the receiver can do", "text": "Open steps and outputs, read the transcript, open a waiting session, follow up, or rewind."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every claim traces to the step that produced it." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "The record stays one line until the person wants more." },
      ],
      related: [
        { id: "stream-of-thought", name: "Stream of Thought", summary: "Shows the agent's steps live so a person can interrupt." },
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
        { id: "disclosure-gradient", name: "Disclosure Gradient", summary: "Result first, then why, who did what and the full trace." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
        { id: "lineage-view", name: "Lineage View", summary: "Shows what used a disputed output and follows the correction through." },
      ],
    },
  },
  // Presence Boundary is back to its 26 Nov version (9 Dec): the draft's shadcn and Material
  // previews and the catalog's page text. Permission Mode (components/hax/v6/permission-mode)
  // no longer shows on any page.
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
      summary: "Puts the reason for a result or blocked action beside it, with what the agent checked.",
      solves: [
        "People decide whether to trust a result as they read it. A full reasoning trace is too much then; no reason leaves them guessing.",
        "Inline Rationale folds one reason beside one result, opening to a sentence or two and what was checked. The person can rate it, correct it, or allow a blocked action once.",
      ],
      steps: [
        { n: "01", title: "Attach it to one thing", text: "A reason belongs to one result, finding or blocked action, never the whole answer." },
        { n: "02", title: "Fold it", text: "One line (\"Why this was flagged\") opens on demand. If none was recorded, it says so." },
        { n: "03", title: "Give the reason and checks", text: "One or two sentences, then each check with its file, test or rule. No invented confidence." },
        { n: "04", title: "Answer it there", text: "Mark it useful or not, correct it, or allow a blocked action once. The agent replies in place." },
        { n: "05", title: "Keep it with the result", text: "The reason and any correction stay with the result. The full trace is in Activity Record." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person reads why, rates or corrects it, or allows a blocked action once." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "Each agent's finding has its own reason; the person answers one at a time." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "it delivers a result, flags an issue, or is blocked", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person using it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to judge or correct the reason, or allow the action once", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A result rests on a questionable choice", "A review flags an issue", "A rule or agent blocks an action", "The person opens or answers the reason"]}, {"title": "What the agent does", "text": "It gives one result one folded reason and its checks. It says when none was recorded and never invents confidence. Corrected, it updates both or explains why not."}, {"title": "What the receiver can do", "text": "Open the reason, rate it, correct it, resolve the finding, or allow a blocked action once."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The reason sits beside its result, folded until wanted." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Each reason names what was checked, so the person can check too." },
      ],
      related: [
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
        { id: "structured-finding", name: "Structured Finding", summary: "An agent's findings, ranked by severity, each with evidence to act on." },
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
        { id: "review-as-dialogue", name: "Review as Dialogue", summary: "Answers each review comment in its own thread." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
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
      summary: "Lists an agent's findings, most severe first, each with evidence and whether it was verified, ready to fix or dismiss.",
      solves: [
        "A review, scan or investigation finds several separate problems. In a paragraph, the person must dig out which matter, where each is, and whether it was checked.",
        "Structured Finding ranks them by severity, one line each: claim and location. Each opens to the evidence and a fix. The person fixes, dismisses with a reason, or leaves it open.",
      ],
      steps: [
        { n: "01", title: "List findings, most severe first", text: "A header counts them by severity. Each is one line: severity, claim, file and line." },
        { n: "02", title: "Show how sure it is", text: "Each finding says verified or needs review, separate from severity." },
        { n: "03", title: "Open as far as needed", text: "A finding opens to what happens, the evidence and how to fix it." },
        { n: "04", title: "Answer each finding", text: "Fix it, dismiss it with a reason, or leave it open. Dismissed findings can be reopened." },
        { n: "05", title: "Report the outcome", text: "After a fix, each finding is marked fixed, skipped (with why) or no change needed." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person reads the list, opens what matters, and fixes or dismisses each." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "Findings from review and security agents share one ranked list, each naming its agent." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a review, scan or investigation finishes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to fix, dismiss or check each finding", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A code review or security scan finishes", "An investigation finds several problems", "The person fixes or dismisses a finding", "The agent rechecks after a change"]}, {"title": "What the agent does", "text": "It lists each problem as its own finding, most severe first, with location, evidence and verification. It reports nothing it can't point to in the code."}, {"title": "What the receiver can do", "text": "Open, fix or dismiss a finding with a reason, reopen it, or fix several together."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each problem is its own ranked finding, so the worst comes first." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every finding names its file and lines, and keeps its status." },
      ],
      related: [
        { id: "inline-rationale", name: "Inline Rationale", summary: "Shows the reason for one result right beside it." },
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
        { id: "certainty-boundary", name: "Certainty Boundary", summary: "Shows which steps are guaranteed, agent-decided or generated." },
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
      ],
    },
  },
  // Source Attribution, rebuilt 1 Dec from how Claude, Codex and ChatGPT cite sources (research on the
  // HAX Components board): components/hax/v6/attribution. The page text follows the board's spec.
  "source-attribution": {
    kit: 0,
    m3: true,
    page: {
      summary: "Cites each claim where it's made, down to the exact passage, so it can be checked.",
      solves: [
        "An answer mixes what the agent read with what it concluded. A list of links underneath doesn't show which sentence each supports, or the passage.",
        "Source Attribution puts a citation right after each claim, opening to the exact passage. All cited sources are listed together, and a source that won't open says so.",
      ],
      steps: [
        { n: "01", title: "Cite where the claim is", text: "A citation follows the sentence or phrase it supports. Two sources on one claim read \"+1\"." },
        { n: "02", title: "Open to the passage", text: "A citation opens to the source, its location and the exact passage, with a link." },
        { n: "03", title: "List all sources together", text: "One control lists cited sources, apart from results found but not used." },
        { n: "04", title: "Flag sources that won't open", text: "A removed page or changed file stays listed, with the reason." },
        { n: "05", title: "Pass citations with the claim", text: "Another agent gets each claim with its cited text and location, to check before use." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person opens a citation to see its passage, or the full source list." },
        { label: "Many agents only", marker: "", applies: true, note: "A receiving agent checks each quote against its source and drops uncited claims." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees which agent cited what, and checks what they rely on." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a claim rests on something the agent read, searched or ran", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to open the source and check it supports the claim", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent answers from search, files or command output", "A person opens a citation or the list", "An agent passes a claim to another", "A cited source can no longer open"]}, {"title": "What the agent does", "text": "It cites each claim with its passage, lists every source used, and leaves its own conclusions uncited. It flags sources that won't open."}, {"title": "What the receiver can do", "text": "Open a citation, follow it to the source, or open the list. An agent checks cited text and drops uncited claims."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every sourced claim leads to the exact passage it rests on." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "The citation sits on its claim, so it's clear which source backs which sentence." },
      ],
      related: [
        { id: "inline-rationale", name: "Inline Rationale", summary: "Shows the reason for one result right beside it." },
        { id: "structured-finding", name: "Structured Finding", summary: "An agent's findings, ranked by severity, each with evidence to act on." },
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
        { id: "certainty-boundary", name: "Certainty Boundary", summary: "Shows which steps are guaranteed, agent-decided or generated." },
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
        "Before the agent changes an outside system, the person sees the context, options and consequences together, and approves only what they intend.",
        "Everyday actions, like running tests, can be allowed once, for the task or always, so they aren't asked again.",
      ],
      steps: [
        { n: "01", title: "Present the actions", text: "Show the context and the plan or options, with consequences. For one action, show the exact command." },
        { n: "02", title: "Choose and authorize", text: "Allow once, for this task or always; correct the plan; decline; or defer. Add a note if needed." },
        { n: "03", title: "Apply the decision", text: "Do only what was allowed; ask again if it changes. A standing answer becomes a rule the person can remove." },
      ],
    },
  },
  "stream-of-thought": {
    kit: 0,
    page: {
      solves: [
        "A person watches what the agent reads, changes, runs or searches, with each result, as it happens. They can interrupt before a wrong change lands, and stopping keeps the work so far.",
        "Useful for multi-step tasks where the agent's path isn't obvious.",
      ],
      steps: [
        { n: "01", title: "Begin", text: "A live line shows what the agent is doing (\"Running npm test\"), for how long, and how to stop." },
        { n: "02", title: "Reveal", text: "Each step is added as it happens: a thought, or an action with its result (\"3 tests failed\"). Repeats fold." },
        { n: "03", title: "Yield", text: "Pause on interrupt, or take a redirect and continue. Stopping keeps work done; long commands can run in the background." },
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
      summary: "The agent does what it can, then asks once for the one fact that changes the outcome.",
      solves: [
        "With an unclear request, agents either ask many questions upfront or quietly guess. Options don't say where they lead, and the same question returns next time.",
        "Follow Up does what it can first, then asks the one question that matters, and why. Each answer says where it leads. If the person won't decide, the agent guesses only where that can change. Answers can be remembered.",
      ],
      steps: [
        { n: "01", title: "Do the independent work first", text: "The agent does and shows what it can, so the question covers only what's left." },
        { n: "02", title: "Ask one question, with why", text: "The one fact it can't infer, and what makes it unclear." },
        { n: "03", title: "Say what each leads to", text: "Each answer shows where it leads; the recommended one says why. A free answer is allowed." },
        { n: "04", title: "Guess where it can change", text: "If the person won't decide, the agent guesses only where it can change, and says how." },
        { n: "05", title: "Offer to remember", text: "The agent offers to reuse the answer next time, and says what would make it ask again." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The agent asks its person the one thing it can't infer." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "One agent asks for all, so the person isn't asked twice." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "one fact the agent can't infer would change the outcome", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "requests", "slot": "mode"}, {"t": " "}, {"t": "from"}, {"t": " "}, {"t": "the person who made the request", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "an answer, their own, or to let it go on its guess", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request lacks a fact that changes the outcome", "The agent has done what it can", "The person answers or lets it guess"]}, {"title": "What the agent does", "text": "It does what it can, asks one question with why, says where each answer leads, guesses only where that can change, and offers to remember."}, {"title": "What the receiver can do", "text": "Pick or write an answer, or let the agent guess and change it later. Choose whether it's remembered."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The agent asks only what changes the outcome, and says where each answer leads." },
        { role: "Also supports", name: "Control", slug: "control", why: "No guess goes out that can't change, and remembering is the person's choice." },
      ],
      related: [
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it changes anything." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
        { id: "memory-commitment-review", name: "Memory Commitment Review", summary: "The person reviews what the agent would remember before it's saved." },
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
      summary: "Shows which memories shaped an answer, flags stale ones, and redoes the answer when the person corrects one.",
      solves: [
        "Agents use memory quietly, without saying what each memory changed. An out-of-date memory shapes answers until noticed, and fixing it in Settings leaves the old answer wrong.",
        "Memory marks which part of an answer each memory changed, and flags stale ones. The person can correct one in place, which redoes the answer, set it aside for the chat, or turn memory off.",
      ],
      steps: [
        { n: "01", title: "Mark what memory changed", text: "Each part of the answer shows the memories behind it." },
        { n: "02", title: "Flag what may be stale", text: "A memory contradicted by newer information says so, and why." },
        { n: "03", title: "Correct it where it's used", text: "A correction changes the memory everywhere and redoes the answer. It can be undone." },
        { n: "04", title: "Set aside, or switch off", text: "Skip a memory for this chat, or turn memory off: nothing used, nothing saved." },
        { n: "05", title: "Keep the list honest", text: "Settings lists each memory with where it was learned and when last used. Any can be forgotten." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees and corrects what the agent remembers, where it's used." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Agents sharing a memory mark its use, so one correction reaches all." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "an answer uses what the agent remembers", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it remembers", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to correct a memory, set it aside, turn memory off, or forget it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An answer uses a memory", "Newer information contradicts a memory", "The person corrects, sets aside, forgets or turns off memory"]}, {"title": "What the agent does", "text": "It marks what each memory changed, flags stale ones, redoes the answer after a correction or set-aside, and uses and saves nothing when memory is off."}, {"title": "What the receiver can do", "text": "See what each memory changed, correct or set it aside, turn memory off, or forget memories in Settings."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person corrects, sets aside or switches off memory where it's used." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Each answer part traces to its memory, and each memory to its origin." },
      ],
      related: [
        { id: "memory-commitment-review", name: "Memory Commitment Review", summary: "The person reviews what the agent would remember before it's saved." },
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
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
      summary: "Turns a commitment made in chat into a proposed task with owner, sign-off and due date, checking for duplicates first.",
      solves: [
        "Commitments like \"get it ready for Friday, Omar signs it off\" stay in the chat. Nobody records what done means or checks the board, so work is duplicated or dropped.",
        "Task Creation has the agent propose a task: name, what done means, owner, sign-off and due date, each with its source. It points to a similar task first. Nothing is added until the person accepts.",
      ],
      steps: [
        { n: "01", title: "Notice the commitment", text: "A request with a result, deadline or sign-off becomes a proposed task." },
        { n: "02", title: "Fill it from the chat", text: "Each field shows where it came from; fields the agent guessed say so." },
        { n: "03", title: "Check the board", text: "A similar task is shown, with the option to add to it instead." },
        { n: "04", title: "Accept, edit or decline", text: "Nothing is added until the person accepts. Any field can be edited first." },
        { n: "05", title: "Track it with the team", text: "The task joins the team's board with owner, sign-off and due date; the agent starts its part." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The agent turns a commitment in chat into a task to accept." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person accepts, edits or declines, and picks the owner." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "The team sees who proposed it and who signs off, without duplicates." },
      ],
      spec: [{"t": "When "}, {"t": "a conversation produces a commitment with a result, deadline or sign-off", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who made it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to accept, edit, add it to an existing task, or decline", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request includes a result, deadline or sign-off", "A similar task is already on the board", "The person accepts, edits, merges or declines"]}, {"title": "What the agent does", "text": "It proposes the task with each field's source, points to similar tasks, adds nothing until accepted, then starts its part."}, {"title": "What the receiver can do", "text": "Accept, edit any field, add to the existing task, decline, or undo."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "A commitment from conversation becomes a visible task with an owner and sign-off." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing is tracked until the person accepts, and every field can be edited first." },
      ],
      related: [
        { id: "task-assignment", name: "Task Assignment", summary: "Hands a task to the best-placed agent, with clear ownership." },
        { id: "subtask-generation", name: "Subtask Generation", summary: "Breaks a big task into staged subtasks with owners and stops." },
        { id: "workshop-card", name: "Workshop Card", summary: "A group session card that says whether it can still run." },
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
      summary: "Shows why a task went to a peer agent, what was sent, and who owns it now.",
      solves: [
        "Agents hand off work by matching skill descriptions. The person can't see why one was picked or what it was sent, and a decline can stall the task. Nobody knows who owns it.",
        "Task Assignment shows the candidates, why one was chosen, and what was sent or kept back. The receiver accepts, declines with a reason, or asks; a decline re-routes to the next best. The owner is always clear, and the person can reassign it.",
      ],
      steps: [
        { n: "01", title: "Find who could take it", text: "List the candidates with their skills, workload and fit." },
        { n: "02", title: "Send only what's needed", text: "Send what the receiver needs, and say what was kept back and why." },
        { n: "03", title: "Let the receiver answer", text: "It accepts, declines with a reason, or asks; the sender answers or asks the person." },
        { n: "04", title: "Re-route on decline", text: "A decline goes to the next best candidate, and the person sees both." },
        { n: "05", title: "Keep ownership explicit", text: "The sender owns it until the receiver accepts; the person can reassign or take it anytime." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "primary setting", applies: true, note: "Agents hand off by skill and accept, decline or ask in a structured way." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "The person sees each handoff and why, and can reassign it." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a task is beyond an agent, or a peer fits better", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "delegates", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the best-placed peer, with the person watching", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a message to another agent and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "the peer to accept, decline or ask, and the person to reassign", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A task is beyond the agent, or suits a peer", "The receiver accepts, declines or asks", "The person reassigns or takes the task"]}, {"title": "What the agent does", "text": "It picks a candidate and says why, sends only what's needed, names what it kept back, re-routes on decline, and keeps the owner clear."}, {"title": "What the receiver can do", "text": "The peer accepts, declines or asks; the person reassigns or takes the task."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Work goes to the best-placed agent, with structured replies." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Each handoff shows why, what was sent, and who owns it." },
      ],
      related: [
        { id: "task-creation", name: "Task Creation", summary: "Turns a commitment in chat into a task to accept." },
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now, and what it can't." },
        { id: "credential-boundary", name: "Credential Boundary", summary: "Keeps agents in separate scopes; only conclusions cross." },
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
      summary: "Sorts decisions into decided now, waiting on evidence, or the person's call, so work starts sooner.",
      solves: [
        "Some decisions in a task can't be made yet: some need evidence, some belong to the person. Deciding them all up front means guessing. Asking them all up front means questions nobody can judge yet.",
        "Deferred Detail sorts the plan's decisions: decided now, with a reason; deferred, with an assumption and the step that settles it; or the person's call, asked when needed. Unanswered questions become stated assumptions, asked again before they matter.",
      ],
      steps: [
        { n: "01", title: "Split the decisions", text: "Decided now (with a reason), deferred (with an assumption and settling step), or the person's call." },
        { n: "02", title: "Approve the plan", text: "The person approves or keeps planning before the agent changes anything." },
        { n: "03", title: "Settle with evidence", text: "When a step produces evidence, the agent decides and shows it." },
        { n: "04", title: "Ask when it's needed", text: "A multiple-choice question, recommended option first, with room for their own answer." },
        { n: "05", title: "Carry on without an answer", text: "The agent goes on under a stated assumption and asks again before it matters." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what's decided, what waits on evidence, and their own call." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees open decisions across sessions, grouped by what they wait on." },
        { label: "Many agents + many people", marker: "", applies: true, note: "Each decision names who it waits on." },
      ],
      spec: [{"t": "When "}, {"t": "a plan is made, evidence arrives, or a decision is the person's", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "signals", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to approve the plan, answer their call, or let it assume", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent plans and splits its decisions", "A step produces evidence a deferred decision needs", "The work reaches the person's decision", "A question goes unanswered; the agent assumes"]}, {"title": "What the agent does", "text": "It decides what it can with a reason, defers what needs evidence, and asks the person only when needed. It never presents an assumption as a decision."}, {"title": "What the receiver can do", "text": "Approve the plan, see what a decision waits on, answer in their own words, or let the agent assume."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person's calls stay theirs, asked when they matter." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each decision shows whether it's made or what it waits on." },
      ],
      related: [
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it changes anything." },
        { id: "follow-up", name: "Follow Up", summary: "Asks once for the one fact that changes the outcome." },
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
      summary: "Marks each step as enforced, agent-decided or generated, so a person knows what's guaranteed and what to review.",
      solves: [
        "People write agent instructions (\"run the tests before you finish\") and assume they always happen. But the model can skip them. Only what the tool runs, like a hook or permission rule, is certain.",
        "Certainty Boundary marks each step: always runs (the tool enforces it), the agent decides (from an instruction or judgment), or generated (varies, needs review). A must-happen step can move across the line, from instruction to rule.",
      ],
      steps: [
        { n: "01", title: "Mark how each step runs", text: "Always runs (a hook or rule), the agent decides (instruction or judgment), or generated (needs review)." },
        { n: "02", title: "Show where it's set", text: "Each step opens to the file and line that sets it, and where to review." },
        { n: "03", title: "Split the run too", text: "Each run line says if a rule, the agent or the model produced it." },
        { n: "04", title: "Move it across the line", text: "Turn a must-happen instruction into a rule; the workflow shows the change." },
        { n: "05", title: "Pass the boundary on", text: "Other agents and tools get each step's kind and review point as data." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what's guaranteed and what to review, and turns instructions into rules." },
        { label: "Many agents only", marker: "", applies: true, note: "A receiving agent doesn't treat generated output as checked." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees which agents' steps are enforced and which need review." },
        { label: "Many agents + many people", marker: "", applies: true, note: "The team shares one set of rules and sees who reviews what." },
      ],
      spec: [{"t": "When "}, {"t": "a workflow is set up or run, or a step's kind changes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to review generated steps, or turn an instruction into a rule", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A workflow, hook, rule or instruction changes", "A run reaches a step", "A run ends and lists what to review", "An instruction becomes a rule"]}, {"title": "What the agent does", "text": "It declares how each step runs and where it's set, never presents a followed instruction as a guarantee, and marks generated work for review."}, {"title": "What the receiver can do", "text": "See where a step is set, review generated work, turn an instruction into a rule, or read it as data."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each step says if it's enforced, agent-decided or generated." },
        { role: "Also supports", name: "Control", slug: "control", why: "A person makes a must-happen step certain by making it a rule." },
      ],
      related: [
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now, and what it can't." },
        { id: "authority-gradient", name: "Authority Gradient", summary: "Sets how much an agent decides alone in each area of work." },
        { id: "structured-finding", name: "Structured Finding", summary: "An agent's findings, ranked by severity, each with evidence to act on." },
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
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
      summary: "Pins the thing being worked on beside the chat, kept live, so nobody asks \"is it fixed yet?\".",
      solves: [
        "When an agent works on something that keeps changing, like a service in an incident or a pull request on CI, its state scrolls away. The person asks \"is it fixed yet?\" and the answer soon goes stale.",
        "Details Dashboard pins that thing beside the chat: status, key measures against before, what's running and what changed. It updates live, shows how fresh it is, and never shows stale data as current. Panel actions match the chat.",
      ],
      steps: [
        { n: "01", title: "Pin the subject", text: "The agent pins the one thing beside the chat and names its data source." },
        { n: "02", title: "Show the measures that matter", text: "Status, then two or three measures against their limits and starting values." },
        { n: "03", title: "Keep it current", text: "It updates on change and shows freshness. If data stops, status shows unknown." },
        { n: "04", title: "Show running work and changes", text: "Running work with progress; each change with who made or approved it." },
        { n: "05", title: "Act from it", text: "Approve, stop or keep watching from panel or chat. On phones it folds above the composer." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person follows it while chatting and acts from either place." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: true, note: "Several agents act on it; each change names its agent." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "the work centres on one thing whose state keeps changing", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "signals", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI beside the chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to follow its state, act on it, or step in", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent starts on a service, pull request or task", "A measure moves or a check or step finishes", "An action waits, runs, or is stopped", "Data stops, and the panel marks it stale", "The work ends; the agent keeps watching or unpins"]}, {"title": "What the agent does", "text": "It pins the subject, keeps it current with timestamps, shows changes and running work, and never shows stale data as current."}, {"title": "What the receiver can do", "text": "Read the state at a glance, approve or stop actions, retry a stalled source, or keep watching."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The current state is one glance away, with its freshness." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person acts from where they're looking." },
      ],
      related: [
        { id: "stream-of-thought", name: "Stream of Thought", summary: "Shows the agent's steps live so a person can interrupt." },
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it changes anything." },
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now, and what it can't." },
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
      summary: "Shows what an agent can do now, each tool's permission, and what's out of reach and why.",
      solves: [
        "An agent's abilities depend on its connected servers and tools. Servers can be signed out, failing or off; tools can be allowed, ask first or blocked. A person who assumes it \"can export to Drive\" finds out mid-task it can't.",
        "Capability Manifest lists what the agent can do now, by source: each server's status, and each tool's permission and whether it reads or changes things. For anything unavailable, it says why and how to fix it.",
      ],
      steps: [
        { n: "01", title: "Group by source", text: "List servers and built-in tools with status: connected, needs sign-in, failed, or off." },
        { n: "02", title: "Mark each tool", text: "Reads or changes things; allowed, asks first, or blocked." },
        { n: "03", title: "Count what's usable", text: "Say how many tools work, and for each that doesn't, why and the fix." },
        { n: "04", title: "Qualify", text: "Show current limits, like a rate limit, and when they end." },
        { n: "05", title: "Change it, and say so", text: "Sign-ins and permission changes update the manifest at once and apply from the next call." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "A person sees what one agent can do, fixes gaps and sets permissions." },
        { label: "Many agents only", marker: "", applies: true, note: "A peer agent checks which tools work before handing work over." },
        { label: "Many agents + one person", marker: "", applies: true, note: "A person compares what each agent can reach before assigning work." },
        { label: "Many agents + many people", marker: "", applies: true, note: "A team shares servers and rules, and sees who changed them." },
      ],
      spec: [{"t": "When "}, {"t": "an agent starts, is asked what it can do, or a tool changes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to use what's available, fix what isn't, or change permissions", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent starts and connects to servers", "A person asks what it can do", "A server connects, fails, needs sign-in or turns off", "A permission or rate limit changes"]}, {"title": "What the agent does", "text": "It declares each tool's source, effect and permission, counts what's available, and gives the reason and fix for the rest. It never claims a tool it can't reach."}, {"title": "What a person can do", "text": "Sign in, reconnect or turn off a server, set each tool's permission, or ask what the agent can do."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "A person sets what each tool may do and fixes gaps." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "What the agent can and can't do is clear before work starts." },
      ],
      related: [
        { id: "certainty-boundary", name: "Certainty Boundary", summary: "Shows which steps are guaranteed, agent-decided or generated." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it changes anything." },
        { id: "details-dashboard", name: "Details Dashboard", summary: "Pins the live state of the thing being worked on." },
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
      summary: "Keeps each agent in its own scope, lets only conclusions cross, and settles conflicts without pooling access.",
      solves: [
        "Some work needs data no single agent should hold, like crime signals and credit records in a loan review. Pooling them risks leaks and breaks required separation. Split agents can conflict, and neither sees why.",
        "Credential Boundary keeps each agent in its scope; the broker holds the credentials. Only conclusions cross, and the record shows what was withheld or blocked. The person settles conflicts by asking across the boundary, granting one narrow, expiring access, or manual review.",
      ],
      steps: [
        { n: "01", title: "Scope each agent", text: "Each agent lists what it reads and never sees. The broker holds its credentials." },
        { n: "02", title: "Let only conclusions cross", text: "Agents share findings and reasons via the broker; the record notes what was withheld." },
        { n: "03", title: "Block reaches outside a scope", text: "An out-of-scope read is blocked, logged, and turned into a question for the holder." },
        { n: "04", title: "Show the conflict", text: "When conclusions disagree, say so, and that neither agent can resolve it alone." },
        { n: "05", title: "Settle it without pooling", text: "Ask across the boundary, grant one read-only, expiring access compliance approves, or send it to manual review." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "", applies: true, note: "Agents reason in separate scopes and share conclusions via the broker." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees scopes and crossings, and settles conflicts without pooling access." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a task needs data or credentials no single agent may hold", "slot": "trigger"}, {"t": ", the agents"}, {"t": " "}, {"t": "coordinate", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "each other and the person operating them", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared record", "slot": "channel"}, {"t": ", and expect"}, {"t": " "}, {"t": "the person to settle conflicts without pooling access", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A task splits across agents with separate scopes", "An agent shares a conclusion via the broker", "An agent reaches outside its scope and is blocked", "The agents' conclusions conflict", "Access is requested, approved, used and expires"]}, {"title": "What the agent does", "text": "It works only in its scope, shares conclusions but never raw records or credentials, and turns a blocked reach into a question. It never asks to merge scopes."}, {"title": "What the receiver can do", "text": "Read scopes and the audit trail, ask across the boundary, grant and revoke narrow access, or send the case to manual review."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Access stays split; extra access is narrow, approved and time-limited." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every crossing, blocked reach and grant is recorded with who did it." },
      ],
      related: [
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now, and what it can't." },
        { id: "convergence-point", name: "Convergence Point", summary: "Shows how several agents reached an answer so a person can review the evidence and resolve any remaining disagreement." },
        { id: "shared-cognitive-state", name: "Shared Cognitive State", summary: "One shared picture of what a cross-team effort holds true." },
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
      summary: "When agents disagree, lines up each one's assumptions and sources, and points to the one that splits them.",
      solves: [
        "Two agents read the same case and disagree. Their answers don't show why. Usually one assumption splits them, often a guess.",
        "Assumption Surface lines up each agent's assumptions against shared questions, with a source or \"inferred, no source\", and marks the one that splits them. The person settles it or asks the customer. The conclusion built on the wrong one is marked stale, not rewritten, until re-run.",
      ],
      steps: [
        { n: "01", title: "Line up the assumptions", text: "Show each agent's assumption per question, side by side, with what it could see." },
        { n: "02", title: "Say where each came from", text: "A named source or \"inferred, no source\". Missing context is stated." },
        { n: "03", title: "Point to the split", text: "Mark where they differ as the reason, and link each conclusion to its assumptions." },
        { n: "04", title: "Settle it", text: "The person picks the right assumption, or asks the customer and waits." },
        { n: "05", title: "Mark stale, then re-run", text: "Its conclusion is marked stale. A re-run replaces it; the old one stays visible." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees the split, settles it or asks, and re-runs what went stale." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "agents reach different answers, before anyone adopts one", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person operating it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to settle or ask about the splitting assumption, then re-run", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Two agents disagree on the same case", "An assumption is corrected by the person or a reply", "A conclusion goes stale and is re-run"]}, {"title": "What the agent does", "text": "It states each assumption with its source, or says it guessed. It marks its conclusion stale when an assumption changes, and re-runs only when asked."}, {"title": "What the receiver can do", "text": "Compare assumptions, settle the splitting one, ask the customer, and re-run a stale conclusion."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The assumption behind a disagreement is visible, with its source." },
        { role: "Also supports", name: "Collaboration", slug: "collaboration", why: "The person adds what agents couldn't know; agents redo only what changes." },
      ],
      related: [
        { id: "convergence-point", name: "Convergence Point", summary: "Shows how several agents reached an answer so a person can review the evidence and resolve any remaining disagreement." },
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
        { id: "follow-up", name: "Follow Up", summary: "Asks once for the one fact that changes the outcome." },
      ],
    },
  },
  // Convergence Point is back to its 26 Nov version (9 Dec): the draft's shadcn and Material
  // previews and the catalog's page text. The 2 Dec rebuild (components/hax/v6/convergence-point)
  // no longer shows on any page.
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
      summary: "Turns review comments on an agent's draft into threads where it revises, asks or explains before the next version.",
      solves: [
        "Review comments usually go in as instructions and come back as rewrites. A question gets a guess, a rule-breaking comment gets done anyway, and the person rereads everything to find changes.",
        "Review as Dialogue answers each comment in its own thread: the agent revises with before and after, asks one question, or keeps the line and says why. The person settles each thread, and the next version is built from the answers.",
      ],
      steps: [
        { n: "01", title: "Comment on the draft", text: "The reviewer comments on specific lines and sends them together." },
        { n: "02", title: "Answer each comment", text: "The agent revises (before and after), asks one question, or keeps the line and cites why." },
        { n: "03", title: "Settle each thread", text: "The reviewer resolves, answers, or accepts or overrules the reason. Any answer can be undone." },
        { n: "04", title: "Build the next version", text: "Once all threads are settled, the next version is built, with changes marked." },
        { n: "05", title: "Approve that version", text: "The new version gets its own approval; the old one stays for comparison." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The drafting agent answers the reviewer's comments." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The reviewer settles threads; the agent may check a rule or price with a peer." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
      spec: [{"t": "When "}, {"t": "a reviewer comments on an agent's draft", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the reviewer", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI or chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to settle each thread, then approve the next version", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A reviewer sends comments on a draft", "The agent answers each in its thread", "The last thread settles; the next version is built"]}, {"title": "What the agent does", "text": "It answers each comment in place: revises with before and after, asks one question, or keeps the line and says why. It builds the next version only from settled threads."}, {"title": "What the receiver can do", "text": "Send comments, settle each thread, undo an answer, compare versions, and approve the new one."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Each comment gets a revision, a question or a reason." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing reaches the next version until its thread is settled." },
      ],
      related: [
        { id: "co-editing-surface", name: "Co-Editing Surface", summary: "One shared document where each section has a holder." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
        { id: "follow-up", name: "Follow Up", summary: "Asks once for the one fact that changes the outcome." },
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
      summary: "When people edit while an agent writes, it stops, shows who changed what and how it reads each, and asks if unsure.",
      solves: [
        "People edit a document while an agent writes it. The agent sees that it changed, not who or why. So it may revert a person's fix, copy a formatter's line breaks, or obey someone else's edit.",
        "Concurrent Workspace Awareness has the agent stop, list every change with who made it, and read each as the person's call (kept), feedback (applied elsewhere too) or unrelated (left alone). The person can correct any reading; unclear changes are asked about first.",
      ],
      steps: [
        { n: "01", title: "Notice before writing", text: "Before writing again, the agent checks what changed since its last read, and stops." },
        { n: "02", title: "Say who changed what", text: "Each change shows who made it, where, and the text before and after." },
        { n: "03", title: "Say how it reads each", text: "The person's call (never put back), feedback (applied elsewhere too), or unrelated (left alone)." },
        { n: "04", title: "Ask when it can't tell", text: "An ambiguous change, like a removed step, is asked about first." },
        { n: "05", title: "Continue from the current version", text: "The agent writes from the document as it is now, keeping every change." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The agent and one person edit the same document at once." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person's edits are their call or feedback; tool and agent changes stay separate." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Each change is credited to its author; others' edits aren't the operator's instructions." },
      ],
      spec: [{"t": "When "}, {"t": "the document changed while the agent was writing it", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person editing with it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to correct a reading, answer its question, and let it resume", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The document changed since the agent's last read", "A change could mean more than one thing", "The person corrects how a change was read"]}, {"title": "What the agent does", "text": "It stops before writing, lists each change and its author, says how it reads each, asks about unclear ones, and never reverts a person's change."}, {"title": "What the receiver can do", "text": "See every change, correct how it was read, answer the agent's question, and let it resume."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "The agent builds on a person's edits, not over them." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person sees how each change was read and can correct it." },
      ],
      related: [
        { id: "co-editing-surface", name: "Co-Editing Surface", summary: "One shared document where each section has a holder." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
        { id: "follow-up", name: "Follow Up", summary: "Asks once for the one fact that changes the outcome." },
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
      summary: "Keeps a cross-team effort's goals, decisions and assumptions in one place, with owners, and shows which version each agent uses.",
      solves: [
        "Teams and their agents share one effort, but each works from its own context. Nothing shows who decided what, who agreed or who relies on it. Decisions clash, and agents act on beliefs that changed an hour ago.",
        "Shared Cognitive State holds the goal, decisions, assumptions and open questions in one place, each with its owner, who agreed and which agents use it. Agents raise conflicts with both owners. Changes land as a new version only by agreement, and each agent shows its version.",
      ],
      steps: [
        { n: "01", title: "Hold one picture", text: "Goal, decisions, assumptions and open questions, shared by every team and agent." },
        { n: "02", title: "Name each owner", text: "Each item shows its owner, who agreed and which agents use it. Unconfirmed assumptions say so." },
        { n: "03", title: "Raise conflicts", text: "An agent that finds a conflict tells both owners and pauses dependent work." },
        { n: "04", title: "Change by agreement", text: "One owner proposes; it lands as a new version once the other agrees." },
        { n: "05", title: "Show who caught up", text: "Each agent shows which version it works from." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "Agents share one state, raise conflicts and pick up new versions." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "One person owns the state and settles what agents raise." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Each team owns its items and agrees to changes that affect them." },
      ],
      spec: [{"t": "When "}, {"t": "teams and agents share one effort, or an agent finds a conflict", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "the teams that own those items", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system shared by several teams", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "one owner to propose and the other to agree", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Teams and their agents share one effort", "An agent finds two items in conflict", "Owners agree and agents pick up the new version"]}, {"title": "What the agent does", "text": "It names its version, raises conflicts with both owners, pauses dependent work, and picks up new versions once agreed."}, {"title": "What the receiver can do", "text": "See who owns, agreed to and uses each item; propose, agree to or withdraw changes."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Everyone works from one picture and changes it only by agreement." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each item shows its owner and users; each agent shows its version." },
      ],
      related: [
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
        { id: "lineage-view", name: "Lineage View", summary: "Shows what used a disputed output and follows the correction through." },
        { id: "credential-boundary", name: "Credential Boundary", summary: "Keeps agents in separate scopes; only conclusions cross." },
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
      summary: "Shows the agent's work order and why, turns the person's moves into visible rules, and says what urgent work pushed down.",
      solves: [
        "Agents work in the order tasks arrived, with no reason given. When the person reorders, the agent forgets or learns silently. When urgent work arrives, other tasks slide down and nobody is told.",
        "Priority Ranking shows each task's place with its factors (who's affected, deadline, effort) and the agent's rules. When the person moves a task, the agent asks why and saves the answer as a removable rule or a one-off. Urgent work says what it pushed down.",
      ],
      steps: [
        { n: "01", title: "Rank with reasons", text: "Each task shows who's affected, when it's due and how long it takes." },
        { n: "02", title: "Show the rules", text: "The agent's ranking rules are listed under the queue, in order." },
        { n: "03", title: "Ask why a task moved", text: "A moved task makes the agent ask why, offering “just this time”." },
        { n: "04", title: "Learn in the open", text: "An answer becomes a named, removable rule; “just this time” changes nothing else." },
        { n: "05", title: "Say what urgent work displaced", text: "Urgent work shows its reason, which task it pushed down and whether that deadline holds." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The person sees one agent's order and teaches it by moving tasks." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sees each agent's queue and what new work pushed down." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A team shares one ranking; each move and rule names who made it." },
      ],
      spec: [{"t": "When "}, {"t": "tasks are waiting, the person reorders them, or urgent work arrives", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to reorder, say why, and keep or move new work", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Several tasks are waiting", "The person moves a task", "Urgent work arrives and changes the order"]}, {"title": "What the agent does", "text": "It ranks tasks with their factors, lists its rules, asks why a task moved, and says what urgent work pushed down."}, {"title": "What the receiver can do", "text": "Move any task, keep the reason as a rule or one-off, remove rules, and place urgent work."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Every place in the queue has a reason; every rule is listed." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person reorders and decides which moves become rules." },
      ],
      related: [
        { id: "task-creation", name: "Task Creation", summary: "Turns a commitment in chat into a task to accept." },
        { id: "authority-gradient", name: "Authority Gradient", summary: "Sets how much an agent decides alone in each area of work." },
        { id: "subtask-generation", name: "Subtask Generation", summary: "Breaks a big task into staged subtasks with owners and stops." },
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
      summary: "Breaks a big task into staged subtasks, each with an owner, what done means, what it waits on and any stop for the person.",
      solves: [
        "Big tasks get handed over whole, or as a plan approved as one block of text. The person can't see what runs in parallel, who does what or where work stops for them.",
        "Subtask Generation lays subtasks out in stages. Each has an owner, what done means, an estimate, what it waits on and an optional stop for the person's go-ahead. Cutting one shows what depended on it, with undo. Accepting starts only the first stage.",
      ],
      steps: [
        { n: "01", title: "Split into stages", text: "Subtasks in the same stage run together; later stages wait on earlier ones." },
        { n: "02", title: "Give each an owner", text: "Each subtask names who does it, what done means and roughly how long." },
        { n: "03", title: "Mark the stops", text: "Subtasks needing the person's go-ahead say so; any stop can be added or removed." },
        { n: "04", title: "Show what a cut costs", text: "Removing a subtask shows what depended on it. It can be undone." },
        { n: "05", title: "Start the first stage", text: "Accepting starts stage one. Later stages start as what they wait on finishes, pausing at stops." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "Each agent starts its subtasks once what they wait on is done." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person reviews the breakdown, sets the stops and starts it." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Teams see who does each subtask and its stage." },
      ],
      spec: [{"t": "When "}, {"t": "a task is too big for one step", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who owns the task", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to cut subtasks, set stops, and start it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A task is too big for one step", "The person cuts a subtask or changes a stop", "The person starts the work or keeps it whole"]}, {"title": "What the agent does", "text": "It stages subtasks with owners, done-when, estimates and what each waits on, marks stops, and starts only stage one."}, {"title": "What the receiver can do", "text": "Cut a subtask and undo it, set stops, start the first stage, or keep it as one task."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "It shows what runs together, who does it and what it waits on." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person sets the stops, and every cut shows its cost." },
      ],
      related: [
        { id: "task-creation", name: "Task Creation", summary: "Turns a commitment in chat into a task to accept." },
        { id: "task-assignment", name: "Task Assignment", summary: "Hands a task to the best-placed agent, with clear ownership." },
        { id: "priority-ranking", name: "Priority Ranking", summary: "Shows the agent's work order and why, and learns from reordering." },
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
      summary: "Leads with the agents' result, then opens why, who did what and the full trace one depth at a time.",
      solves: [
        "With several agents at work, the person wants the result first. To check it, they get the answer or the whole transcript. The middle is missing: why the result holds and what each agent did.",
        "Disclosure Gradient keeps the result on top, with four depths below: outcome, reasons with evidence, handoffs between agents, and the full trace. Each adds to the last. When the result changes, the outcome says what it was, and new detail is marked until seen.",
      ],
      steps: [
        { n: "01", title: "Lead with the outcome", text: "Status, what happened, and whether the person needs to act. No agents or steps." },
        { n: "02", title: "Why it holds", text: "Each reason, with the evidence it rests on." },
        { n: "03", title: "Who did what", text: "Each handoff: what the lead agent asked, what came back, and when." },
        { n: "04", title: "The full trace", text: "Every event in order, filterable by agent, for a postmortem." },
        { n: "05", title: "Mark what changed", text: "A changed result shows what it was; new detail is marked until the person looks." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here: one agent has no handoffs to show." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The operator reads the outcome and opens deeper levels only to check." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A postmortem reviewer starts from the trace." },
      ],
      spec: [{"t": "When "}, {"t": "a team of agents reports a result, or the result changes", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the operator", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to read the outcome and open deeper detail when needed", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A team of agents reports a result", "The person asks why, or who did what", "The result changes after it was reported"]}, {"title": "What the agent does", "text": "It leads with the outcome, keeps reasons, handoffs and trace one depth each, and marks what changed until seen."}, {"title": "What the receiver can do", "text": "Read the outcome, open the reasons, handoffs or trace, filter by agent, and return to the outcome."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The result leads; each layer of detail is one step deeper." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Any result can be followed down to each handoff and event." },
      ],
      related: [
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
        { id: "inline-rationale", name: "Inline Rationale", summary: "Shows the reason for one result right beside it." },
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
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
      summary: "When an agent's output is disputed, shows everything that used it, holds what would reach customers, and follows the correction through.",
      solves: [
        "Agent tools trace an answer back to its sources, never forward. When a figure is wrong, nobody sees which decisions, drafts and forecasts used it, so a promotion runs on stock that isn't there.",
        "Lineage View shows the disputed output, its source and the dispute, plus all work that used it, directly or through other work, and what each assumed. Work that would reach customers is held. Once the correction is accepted, agents redo their work and people's decisions go back to them.",
      ],
      steps: [
        { n: "01", title: "Show both sides", text: "The reported figure and its source, beside the disputing figure, who found it and why." },
        { n: "02", title: "List what used it", text: "Every decision, forecast or draft that used it, directly or through other work, and what each assumed." },
        { n: "03", title: "Hold what goes out", text: "Work that would reach customers or other systems is held while the figure is disputed." },
        { n: "04", title: "Follow the correction", text: "Once accepted, each agent redoes its work and says what changed; the old figure is kept." },
        { n: "05", title: "Return decisions to people", text: "Decisions people made on the old figure go back to them." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "Agents redo work that used the figure and pass the change on." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "The person accepts the correction and remakes their own decisions." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Sales, fulfillment, finance and marketing see what used the same figure." },
      ],
      spec: [{"t": "When "}, {"t": "an agent's output is disputed or corrected", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "explains", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "every team whose work used it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system shared by several teams", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to accept the correction and remake their own decisions", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A newer source disputes an agent's output", "The person accepts the correction", "A decision on the old output returns to a person"]}, {"title": "What the agent does", "text": "It compares both figures, lists what used the output, holds customer-facing work, and redoes its own work."}, {"title": "What the receiver can do", "text": "Compare the figures, see what used the output, accept or undo the correction, and remake their own decisions."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "All work traces to the figure it used, and corrections follow through." },
        { role: "Also supports", name: "Control", slug: "control", why: "Nothing reaches customers on a disputed figure, and people keep their decisions." },
      ],
      related: [
        { id: "source-attribution", name: "Source Attribution", summary: "Cites each claim with the exact passage it rests on." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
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
      summary: "A person and several agents share one document: each section has one holder, and the person can take any over.",
      solves: [
        "When agents and a person write one document, tools either split the writers until a merge or let an agent rewrite everything. The person's edits get overwritten, and nobody sees who wrote what.",
        "Co-Editing Surface gives each section one holder, and only the holder writes there. The person can take over an agent's section and hand it back; the agent writes around their text, never over it. Agents suggest changes elsewhere. Every paragraph keeps its author.",
      ],
      steps: [
        { n: "01", title: "Show each section's holder", text: "Each section names its holder and whether it's being written now." },
        { n: "02", title: "Write only where you hold", text: "Agents write only in their own sections. Every paragraph keeps its author." },
        { n: "03", title: "Take over, hand back", text: "Taking over stops the agent. Handed back, it writes around the person's text." },
        { n: "04", title: "Suggest across sections", text: "Agents suggest changes to other sections, with why; the holder accepts or dismisses." },
        { n: "05", title: "Mark it ready", text: "Once nothing is being written or waiting, the person marks it ready." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here: one agent and one person need no holders." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person and several agents share one document, each holding sections." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "People hold sections too; suggestions go to the holder." },
      ],
      spec: [{"t": "When "}, {"t": "several agents and a person write one document", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the operator", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "a shared UI and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to take over or hand back sections, and handle suggestions", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Agents and a person write one document", "The person takes over or hands back a section", "An agent wants to change a section it doesn't hold"]}, {"title": "What the agent does", "text": "It writes only in its sections, stops when taken over, writes around the person's text, and suggests changes elsewhere."}, {"title": "What the receiver can do", "text": "See holders and authors, take over or hand back a section, accept or dismiss suggestions, and mark it ready."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "A person and agents write together without overwriting each other." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person can step in anywhere, and their text stays theirs." },
      ],
      related: [
        { id: "concurrent-workspace-awareness", name: "Concurrent Workspace Awareness", summary: "Notices edits made while the agent writes, and who made them." },
        { id: "review-as-dialogue", name: "Review as Dialogue", summary: "Answers each review comment in its own thread." },
        { id: "disclosure-gradient", name: "Disclosure Gradient", summary: "Result first, then why, who did what and the full trace." },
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
      summary: "Keeps a group session on track: each agenda item names who it needs, and the agent offers options when they can't come.",
      solves: [
        "Agents can send an invite, then stop. Replies say yes, no or maybe, not whether the session still works. If the one person an item needs declines, nobody notices until the meeting.",
        "Workshop Card ties each agenda item to the person it needs and shows if the session can run: waiting, at risk or ready. When someone needed can't come, the agent offers the organiser new times or running without that item, then tells everyone why.",
      ],
      steps: [
        { n: "01", title: "Schedule with a purpose", text: "The card shows time, place and the person each agenda item needs." },
        { n: "02", title: "Say whether it can run", text: "As answers come in, it says waiting, at risk or ready." },
        { n: "03", title: "Make declines useful", text: "A decline says whether the time is the problem." },
        { n: "04", title: "Bring the organiser options", text: "Times when everyone needed is free, or running without that item." },
        { n: "05", title: "Tell everyone why", text: "Everyone gets the change and the reason; only those affected are asked again. It can be undone." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "One agent schedules for an organiser and tracks the answers." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Scheduling and note-taking agents serve one organiser, who judges the risk." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Everyone invited sees one card: who's needed, who's coming, what moved." },
      ],
      spec: [{"t": "When "}, {"t": "it schedules a group session, or someone needed can't come", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "coordinates", "slot": "mode"}, {"t": " "}, {"t": "with"}, {"t": " "}, {"t": "the organiser and everyone invited", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system shared by several people", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to answer, and the organiser to move it or run without an item", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent schedules a group session", "Someone answers and readiness changes", "Someone an agenda item needs can't come"]}, {"title": "What the agent does", "text": "It ties items to people, says if the session can run, offers the organiser options, and tells everyone what changed."}, {"title": "What the receiver can do", "text": "Answer with a note. The organiser can move the session, run without an item, or undo the change."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Everyone sees the same session and whether it can still run." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each agenda item says who it needs, and every change says why." },
      ],
      related: [
        { id: "shared-cognitive-state", name: "Shared Cognitive State", summary: "One shared picture of what a cross-team effort holds true." },
        { id: "task-assignment", name: "Task Assignment", summary: "Hands a task to the best-placed agent, with clear ownership." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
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
      summary: "Keeps each decision with its action: who decided, why, and what it rested on, sealed against edits.",
      solves: [
        "Agents ask before actions that matter, and a person, rule or agent answers. Afterwards the why is scattered across chats, settings and logs. Nobody can show in one place why a refund went out.",
        "Decision Record keeps the decision with the action: what was proposed, why it needed a decision, who decided and why, and what the agent weighed. The record is sealed; corrections are added under it, never edited in.",
      ],
      steps: [
        { n: "01", title: "Ask with the case", text: "The agent gives the action, why it needs a decision (over a limit, a flagged account) and its reason." },
        { n: "02", title: "Decide with a reason", text: "Approve with a note or decline with a reason. Rules and reviewer agents can decide too." },
        { n: "03", title: "Seal it", text: "Decision, reasons and result are sealed in one record, linked from chat and log." },
        { n: "04", title: "Correct by adding", text: "Corrections go under the record with name and time; the original never changes." },
        { n: "05", title: "Find and export", text: "Filter the log by who decided and export sealed records for an audit." },
      ],
      who: [
        { label: "One agent", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents only", marker: "applies", applies: true, note: "A reviewer agent decides for another; its reason is kept too." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person decides with a reason and can later correct the record." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "The team sees who decided what; an auditor exports the records." },
      ],
      spec: [{"t": "When "}, {"t": "an agent's action needs a decision before it runs", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "commits", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who decides, and whoever reviews it later", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and a shared UI", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to decide with a reason, and later correct or export it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An action goes over a limit or hits a rule", "A person, rule or reviewer agent decides", "Someone adds a correction or exports for an audit"]}, {"title": "What the agent does", "text": "It asks with its reason, options and evidence, acts only on the decision, and seals the record. It never edits one."}, {"title": "What the receiver can do", "text": "Decide with a reason, open or correct the record, filter by who decided, and export."}]},
      principles: [
        { role: "Primary", name: "Traceability", slug: "traceability", why: "Every decided action traces to who decided, why, and on what." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person's reason travels with the decision; corrections never rewrite history." },
      ],
      related: [
        { id: "activity-record", name: "Activity Record", summary: "A lasting record of agent work to check, follow up or undo." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it changes anything." },
        { id: "authority-gradient", name: "Authority Gradient", summary: "Sets how much an agent decides alone in each area of work." },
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
      summary: "Sets how much an agent decides alone in each area of work, by risk and within the organisation's limits.",
      solves: [
        "One switch for what an agent may do is too loose for refunds and too tight for lookups. Per-tool settings use tool names, not the work, and hide who set them. Safe requests get approved over and over.",
        "Authority Gradient sets a level per area of work, grouped by risk: Act alone, Act then tell me, Ask first or Not allowed. Each shows who set it. Organisation limits block looser levels. After repeated approvals, the agent offers a narrow rule the person scopes and can remove.",
      ],
      steps: [
        { n: "01", title: "Group the work by risk", text: "Areas use the work's terms (refunds up to $1,000), grouped from lookups to money out." },
        { n: "02", title: "Set a level per area", text: "Act alone, Act then tell me, Ask first or Not allowed, with who set it and when." },
        { n: "03", title: "Respect the limits above", text: "An organisation limit shows on its area and blocks looser levels." },
        { n: "04", title: "Stop at the boundary", text: "In an Ask first area, the agent stops and shows why. Approve once or decline." },
        { n: "05", title: "Offer a narrower rule", text: "After repeat approvals, the agent offers a narrow rule the person scopes and can remove." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The person sets how much one agent decides alone per area." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "The person sets each agent's levels and answers when one asks." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "An admin sets limits; people set levels within them." },
      ],
      spec: [{"t": "When "}, {"t": "work is set up, or an agent reaches an Ask first area", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who sets its authority", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the settings panel and chat", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to set levels, approve once or decline, and scope new rules", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Work is set up or levels are reviewed", "An agent reaches an area set to Ask first", "The same kind of action is approved repeatedly"]}, {"title": "What the agent does", "text": "It acts as each area is set, stops at Ask first, offers narrow rules, and never passes a limit."}, {"title": "What the receiver can do", "text": "Set levels within the limits, see who set each, approve once or decline, and scope or remove rules."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person decides, area by area, how much the agent does alone." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every level says what it means, who set it and any limit." },
      ],
      related: [
        { id: "capability-manifest", name: "Capability Manifest", summary: "Shows what an agent can do now, and what it can't." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
        { id: "pre-action-handshake", name: "Pre-Action Handshake", summary: "Agrees what the agent will do before it changes anything." },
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
      summary: "Before anything becomes memory, shows what the agent would keep, its source and who sees it, and keeps only what's saved.",
      solves: [
        "Agents now remember across sessions and mostly decide for themselves what to keep. The person finds out later, if at all. One-off details stick, sensitive ones spread, and old and new facts both stay.",
        "Memory Commitment Review asks first. At session end, the agent lists what it would remember, with its source, who would see it and what it replaces. It flags what it would leave out. The person keeps, edits, rescopes or drops each; nothing is kept until they save.",
      ],
      steps: [
        { n: "01", title: "List what it would remember", text: "Each item shows the message or document it came from, and when." },
        { n: "02", title: "Show what it changes", text: "A replacement shows the old memory; a changed belief shows the earlier one and why." },
        { n: "03", title: "Say what to leave out", text: "One-off, sensitive or soon-outdated items are marked with why, switched off by default." },
        { n: "04", title: "Decide each one", text: "Keep, drop or edit each, and share it with just the person, the project or team." },
        { n: "05", title: "Save, then manage", text: "Nothing is kept until saved. Saved memories show source and audience, and can be forgotten." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person decides what the agent keeps and who it's kept for." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Project or team memory reaches every agent in it, shown before saving." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Team memory reaches everyone on it; the review says who before saving." },
      ],
      spec: [{"t": "When "}, {"t": "a session ends and the agent would keep something from it", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "proposes", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person whose memory it is", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a single-agent setup", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and the settings panel", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to keep, edit, rescope or drop each memory, then save", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A session ends with something worth remembering", "A belief changed, or a fact replaces a memory", "The person saves, saves nothing, or forgets one"]}, {"title": "What the agent does", "text": "It lists each memory with source and scope, shows what it replaces, flags what to skip, and waits for a save."}, {"title": "What the receiver can do", "text": "Keep, drop, edit or rescope each memory, save or undo, and forget any memory later."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing becomes memory until saved, and anything saved can be forgotten." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every memory keeps its source and what it replaced." },
      ],
      related: [
        { id: "agent-memory", name: "Agent Memory", summary: "Shows which memories shaped an answer, and lets the person correct them." },
        { id: "assumption-surface", name: "Assumption Surface", summary: "Shows the one assumption that splits agents' answers." },
        { id: "decision-record", name: "Decision Record", summary: "Keeps who decided an action, why, and on what evidence." },
      ],
    },
  },
  // Disclosure rebuilt on 8 Dec from how agent tools say what is AI (Claude and ChatGPT's one line
  // under the chat, Claude Code's commit and pull request attribution, the C2PA metadata and SynthID
  // watermark in ChatGPT, Codex and API images, and the EU AI Act's Article 50): the agent says it's
  // AI from the first message, the label says how the work was made and who edited it, travels with
  // it as a visible line and a record, names who the agent writes for, and a direct question always
  // gets a true answer. A general pattern, so its live component replaces the draft's renderer.
  // components/hax/v6/disclosure.
  "disclosure": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Tells people when they're dealing with an AI, and labels what it made, with who edited it, wherever the work goes.",
      solves: [
        "Chat apps name the assistant and add one line saying it can make mistakes. But labels on the work are fixed text that ignores human edits, the people who receive it often never see them, and they can be switched off without anyone knowing. People an agent writes to on someone's behalf usually aren't told at all.",
        "Disclosure says it's AI from the first message. The work carries a visible label and a record of who made it, for whom and who edited it. The label changes when a person edits, a policy can keep it on, and anyone who asks gets a true answer at once.",
      ],
      steps: [
        { n: "01", title: "Say it's AI from the start", text: "The agent's name has an AI mark, and one line says what it is and that it can make mistakes." },
        { n: "02", title: "Label how the work was made", text: "A draft says “Drafted with AI”; once the person edits it, it adds “edited by Maya”." },
        { n: "03", title: "Send the label with the work", text: "Recipients see the label, who the agent writes for, and can open a record of how it was made." },
        { n: "04", title: "Answer truthfully when asked", text: "Asked “am I talking to a bot?”, the agent says yes at once and offers the person." },
        { n: "05", title: "Let people set the wording", text: "Settings change the wording and the record; a company policy can lock the label on." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The person always knows which replies and drafts came from the agent." },
        { label: "Many agents only", marker: "applies", applies: true, note: "The record goes with the work, so the next agent knows which parts were AI-made." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Each agent signs its own work, so the person can tell who made what." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Everyone the agent writes to sees the label and who it writes for, and can ask." },
      ],
      spec: [{"t": "When "}, {"t": "an agent starts a conversation, makes something, or writes to someone for a person", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "declares", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person and everyone who receives its work", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with many people", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, the shared work and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to edit, send, ask if it's AI, take over, or set the wording", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A conversation with the agent starts", "The agent makes something that others will see", "The agent writes to someone for a person", "Someone asks whether they're talking to an AI"]}, {"title": "What the agent does", "text": "It marks itself as AI, labels its work by how it was made and who edited it, attaches a record, and answers truthfully when asked."}, {"title": "What the receiver can do", "text": "Edit before sending, open how the work was made, ask if it's AI, take over the thread, and set the label's wording."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Everyone can tell what an AI made, and who it was made for." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "A record of who made it and who edited it stays with the work." },
      ],
      related: [
        { id: "watermark", name: "Watermark" },
        { id: "caveat", name: "Caveat" },
        { id: "source-attribution", name: "Source Attribution" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- The label travels with the work: visible line + a record of how it was made -->
<article class="ai-work" aria-labelledby="subject">
  <h3 id="subject">Re: Order #4471 is delayed</h3>
  <p class="ai-work__from">Maya Chen via Atlas <span class="ai-badge">AI</span></p>
  <div class="ai-label" role="note">
    <span>Drafted with AI · edited by Maya</span>
    <details>
      <summary>How this was made</summary>
      <dl>
        <dt>Made by</dt><dd>Atlas, AI assistant</dd>
        <dt>Written for</dt><dd>Maya Chen, Acme</dd>
        <dt>Edited by</dt><dd>Maya Chen</dd>
      </dl>
    </details>
  </div>
  <p>…</p>
</article>`,
      },
    },
  },
  // Consent rebuilt on 8 Dec from how agent tools ask to use people's data (Claude's Aug 2025 terms
  // pop-up, with training on by default and five-year retention bundled in; ChatGPT's "Improve the
  // model for everyone" switch, which also covers Codex, with Codex environments set elsewhere and
  // ratings under their own rule): one question per use with nothing pre-selected and equal
  // buttons, each answer says what it means, the person can decide later, a rating asks before it
  // sends a conversation, and turning a use off says what it can't undo. components/hax/v6/consent.
  "consent": {
    kit: 0,
    m3: true,
    places: ["Chat", "Settings panel", "State signal"],
    page: {
      summary: "Asks, one use at a time, whether a person's data may be used beyond answering them, says what each answer means, and lets them change their mind.",
      solves: [
        "Assistants often ask once, in a pop-up, with “allow” already switched on beside a big Accept button. One answer can also change how long data is kept. The exceptions, like ratings that send the whole chat, and the fact that turning it off can't undo past use, are written somewhere else.",
        "Consent asks one question per use, with nothing pre-selected and two equal buttons. Each answer says what happens and how long data is kept. The person can decide later, a rating asks before it sends a conversation, and turning a use off says what it can't undo.",
      ],
      steps: [
        { n: "01", title: "Ask one use at a time", text: "Chats and code are separate questions, with nothing chosen in advance." },
        { n: "02", title: "Say what each answer means", text: "Each side says what happens and how long data is kept." },
        { n: "03", title: "Let people decide later", text: "“Decide later” is always there; until then, nothing is used." },
        { n: "04", title: "Ask again at the moment it matters", text: "Rating a reply asks before the conversation is sent with it." },
        { n: "05", title: "Change it, honestly", text: "Settings show each answer with its date; turning one off says what it can't undo." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person decides what one assistant may do with their chats and code." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Every agent follows the same answers; none asks again for something already declined." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Each person answers for their own data; a company can rule out uses for everyone." },
      ],
      spec: [{"t": "When "}, {"t": "a person first uses the agent, rates a reply, or changes their mind", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "asks", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person whose data it is", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to allow, decline or decide later, for each use", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A person first uses the agent", "A rating would send a conversation the person hasn't allowed", "The terms of use change", "The person changes an answer"]}, {"title": "What the agent does", "text": "It asks about each use separately, explains both answers, uses nothing until the person decides, asks again before a rating sends a conversation, and dates every choice."}, {"title": "What the receiver can do", "text": "Allow or decline each use, decide later, send a rating with or without the conversation, and turn a use off at any time."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Each use is the person's choice, with nothing chosen for them." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every answer says what happens, how long data is kept, and what can't be undone." },
      ],
      related: [
        { id: "disclosure", name: "Disclosure" },
        { id: "data-ownership", name: "Data Ownership" },
        { id: "incognito-mode", name: "Incognito Mode" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- One question per use: nothing pre-selected, equal buttons, both answers explained -->
<fieldset class="consent-use">
  <legend>Use my chats to improve Atlas</legend>
  <p><b>If you allow:</b> new chats can be used to train future models. Kept up to 2 years.</p>
  <p><b>If you don't:</b> chats aren't used for training. Kept 30 days, then deleted.</p>
  <div role="group" aria-label="Use my chats to improve Atlas">
    <button type="button" aria-pressed="false">Allow</button>
    <button type="button" aria-pressed="false">Don't allow</button>
  </div>
</fieldset>
<button type="button">Decide later</button>`,
      },
    },
  },
  // Caveat rebuilt on 8 Dec from how assistants say their output may be wrong (ChatGPT's and
  // Claude's one line under the prompt box, Gemini's "Double-check response", which highlights each
  // statement after a search): the quiet line stays, the agent marks the specific claims it isn't
  // sure of with why and how to check, can check one itself and say what it found or changed, and
  // lists what is still unchecked at the send, without blocking it. components/hax/v6/caveat.
  "caveat": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "State signal"],
    page: {
      summary: "Marks the parts of an answer the agent isn't sure of, says how to check each, and lists what's still unchecked before the work is used.",
      solves: [
        "Assistants show one general warning under the prompt box, like “can make mistakes, check important info”. It's the same for every answer, far from the claim it's about, says nothing about how to check, and is gone by the time the work is sent or published.",
        "Caveat keeps that one quiet line, and marks the specific claims the agent isn't sure of, each with why it may be wrong and how to check it. The agent can check one itself and say what it found or changed. Before the work goes out, it lists what's still unchecked, without blocking the send.",
      ],
      steps: [
        { n: "01", title: "Keep one quiet line", text: "A short line under the chat says the agent can make mistakes. It's shown once, not on every reply." },
        { n: "02", title: "Mark the uncertain claims", text: "Figures the agent worked out and projections are marked in the answer itself." },
        { n: "03", title: "Say why and how to check", text: "Each mark opens why it may be wrong and where to check it." },
        { n: "04", title: "Check it on request", text: "The agent checks a claim and says it matched, or what it changed and why." },
        { n: "05", title: "List what's open at the send", text: "Before the work goes out, unchecked lines are listed; sending anyway keeps them marked." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees which of the agent's claims to check before using its work." },
        { label: "Many agents only", marker: "applies", applies: true, note: "An agent passing work on marks what it didn't verify, so the next one checks it." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Each agent marks its own uncertain claims, so the person knows whose to check." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "People who receive the work see what went out unchecked." },
      ],
      spec: [{"t": "When "}, {"t": "the agent gives an answer with claims it can't confirm, or the work is about to be sent", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "flags", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who will use the work", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat and the shared work", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to check a claim, ask the agent to check it, or send anyway", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An answer includes a figure the agent worked out", "An answer includes a projection or a guess", "The work is about to be sent, published or merged"]}, {"title": "What the agent does", "text": "It marks each uncertain claim with why and how to check, checks one when asked and reports the result, and lists what's unchecked at the send."}, {"title": "What the receiver can do", "text": "Open a claim, ask the agent to check it, mark it checked, and send with or without everything checked."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each warning points at one claim and says how to check it." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person decides what to check and when to send; nothing is blocked." },
      ],
      related: [
        { id: "disclosure", name: "Disclosure" },
        { id: "citations", name: "Citations" },
        { id: "confidence-indicators", name: "Confidence Indicators" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Mark the claim itself, not the whole answer -->
<li>
  <button type="button" class="claim" aria-expanded="false" aria-controls="why-forecast">
    Churn should fall below 2% by Q1.
  </button>
  <span class="badge badge--warning">Check this</span>
</li>
<div id="why-forecast" hidden>
  <p><b>Why it may be wrong:</b> a projection from one quarter of data.</p>
  <p><b>How to check:</b> compare it with finance's Q1 forecast.</p>
  <button type="button">Check it for me</button>
  <button type="button">I've checked it</button>
</div>
<p class="footnote">Atlas can make mistakes. Check important details.</p>`,
      },
    },
  },
  // Avatar rebuilt on 8 Dec from how agent tools show who is speaking (Claude and ChatGPT show their
  // mark once, not beside each reply, and animate it while working; custom GPTs carry their own
  // picture; Codex comments on GitHub as a bot account): the mark shows working and "needs you",
  // per-message avatars appear only once a second agent speaks, agents get shapes and people get
  // initials, every mark opens a card, and settings keep marks distinct at every size and rule out
  // photos. components/hax/v6/avatar.
  "avatar": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Gives each agent one mark, a shape and a letter, that shows what it's doing, tells it apart from other agents and people, and says who runs it.",
      solves: [
        "With one assistant, a picture beside every reply adds nothing, so Claude and ChatGPT show their mark once and animate it while they work. Once several agents and people share a thread or a document, marks that differ only in colour, or look like a person, make it hard to tell who said or did what.",
        "Avatar gives each agent one mark, a shape and a letter, used wherever it speaks or acts. The mark shows when the agent is working or needs an answer. A second agent brings per-message avatars, people keep their initials, and every mark opens a card saying what the agent is, who runs it and what it can do.",
      ],
      steps: [
        { n: "01", title: "Show the mark once", text: "With one agent, its mark sits in the header, not beside every reply." },
        { n: "02", title: "Let the mark show state", text: "It turns while the agent works, and carries a dot and “Needs you” when it's waiting." },
        { n: "03", title: "Tell speakers apart", text: "When a second agent speaks, each message gets its sender's mark and name." },
        { n: "04", title: "Open a card from any mark", text: "What the agent is, who runs it, who it acts for and what it can do." },
        { n: "05", title: "Keep marks distinct", text: "Settings warn if two agents share a shape, preview every size, and rule out photos." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "One mark in the header shows the agent and what it's doing." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "primary setting", applies: true, note: "Each message and comment shows which agent sent it." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Agents' shapes and people's initials keep everyone apart in shared work." },
      ],
      spec: [{"t": "When "}, {"t": "an agent speaks, works, waits for an answer, or acts in shared work", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "identifies itself", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "everyone who sees its messages or work", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a multi-agent system with one person in the loop", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, shared work and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to open its card, or set how it looks", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent speaks or acts", "The agent is working or waiting for an answer", "A second agent joins the thread", "The agent comments in shared work"]}, {"title": "What the agent does", "text": "It shows one mark that reflects its state, adds per-message avatars once others speak, and opens a card about itself from any mark."}, {"title": "What the receiver can do", "text": "Open the card from any mark, and choose the agent's shape and letter within the rules."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Anyone can tell which agent said or did something, and what it's doing now." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every mark leads to who runs the agent and what it can do." },
      ],
      related: [
        { id: "name", name: "Name" },
        { id: "personality", name: "Personality" },
        { id: "iconography", name: "Iconography" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- An agent's mark: a shape and a letter, a button that opens its card -->
<button type="button" class="agent-mark" aria-label="Atlas, AI assistant, working"
        aria-haspopup="dialog" data-status="working">
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="15" />
    <text x="20" y="20">A</text>
  </svg>
</button>
<span class="agent-name">Atlas <span class="badge">AI</span> Working…</span>`,
      },
    },
  },
  // Name rebuilt on 8 Dec from how agent tools name their agents (ChatGPT and Claude keep one product
  // name in the header, status lines and "who are you?"; custom GPTs show "By <builder>"; Claude and
  // Codex comment on GitHub as named bot accounts): one name in every place, a plain answer to "Who
  // am I talking to?", and a rename checked against teammates, other agents and other companies'
  // assistants that reaches every place at once with a note.
  "name": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Gives the agent one name, used everywhere it speaks or acts, that says it's AI and can't be mistaken for a teammate, another agent or another company's assistant.",
      solves: [
        "ChatGPT and Claude use one product name in the header, in status lines and when asked who they are, and agents on GitHub comment under named bot accounts. Once an agent works for a company, a vague name like “Assistant”, a name that changes from place to place, or one that matches a teammate makes it hard to know who wrote a message, who scheduled a meeting or who someone just @mentioned.",
        "Name gives the agent one name used in the chat, status lines, comments, mentions and invites. Asked “Who am I talking to?”, it says its name, that it's AI, who set it up and what it runs on. If people can rename it, the new name is checked as they type and changes everywhere at once, with a note so no one is confused.",
      ],
      steps: [
        { n: "01", title: "Use one name everywhere", text: "The chat header, status lines, comments, mentions and invites all say the same name." },
        { n: "02", title: "Say who it is when asked", text: "Its name, that it's AI, who set it up, who it works for and what model it runs on." },
        { n: "03", title: "Keep agents apart from people", text: "Mentions list people and AI agents separately, and agents carry an AI label." },
        { n: "04", title: "Check a new name as it's typed", text: "Not a teammate's name, not another agent's, not another company's assistant." },
        { n: "05", title: "Rename everywhere at once", text: "Every place updates together, with a note for others and a way to change it back." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person always knows what the agent is called and that it's AI." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "No two agents share a name, so each message and action has a clear sender." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Names never match a teammate's, and mentions keep people and agents apart." },
      ],
      spec: [{"t": "When "}, {"t": "the agent speaks or acts, someone asks who it is, or someone renames it", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "identifies itself by name", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for and everyone who sees its work", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, shared work and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to address it by name, ask who it is, or rename it within the rules", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent speaks, works or acts for someone", "Someone asks who they're talking to", "Someone @mentions it in shared work", "Someone renames it"]}, {"title": "What the agent does", "text": "It uses one name everywhere, says it's AI and who runs it when asked, and takes a new name only if it's free, changing it everywhere at once."}, {"title": "What the receiver can do", "text": "Address it by name, ask who it is, rename it within the rules, and change the name back."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "One name in every place, so people always know who wrote or did something." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Asked who it is, the agent names who set it up, who it works for and what it runs on." },
      ],
      related: [
        { id: "avatar", name: "Avatar" },
        { id: "personality", name: "Personality" },
        { id: "disclosure", name: "Disclosure" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- One name, with an AI label, wherever the agent speaks or acts -->
<header class="agent-header">
  <span class="agent-mark" aria-hidden="true">A</span>
  <span class="agent-name">Atlas <span class="badge">AI</span></span>
  <span class="agent-role">Acme's AI assistant</span>
</header>
<p class="agent-status">Atlas checked 3 calendars</p>

<!-- Renaming: checked as it's typed, then changed everywhere at once -->
<label for="agent-name">Name</label>
<input id="agent-name" value="Ava" aria-invalid="true" aria-describedby="name-problem">
<p id="name-problem">Ava Patel is on your team. People could think a message from “Ava” came from Ava Patel, not the agent.</p>
<button type="button" disabled>Rename everywhere</button>`,
      },
    },
  },
  // Personality rebuilt on 8 Dec from how assistants let people set how they talk (ChatGPT's
  // personality presets, Claude's styles, and the GPT-4o update OpenAI rolled back for being too
  // agreeable): a style changes how the agent sounds, not what it says; styles are previewed on a
  // real answer; bad news comes first in every style; and shared channels use the workspace's style.
  "personality": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people choose how the agent sounds, while what it says, including bad news and disagreement, stays the same in every style.",
      solves: [
        "ChatGPT has personality presets and Claude has styles, so people can make an assistant warmer, shorter or more formal. But tone can bleed into substance: in April 2025 OpenAI rolled back a GPT-4o update that had made ChatGPT flattering and too agreeable. And a style one person likes can follow the agent into a shared channel where the rest of the team didn't choose it.",
        "Personality lets each person pick a style and preview it on a real answer before using it. Every style gives bad news first, disagrees when the facts call for it and says when it's unsure; asking it to “just say it's fine” doesn't change the answer. In shared channels the agent uses the workspace's style, and says who set it.",
      ],
      steps: [
        { n: "01", title: "Offer a few clear styles", text: "Each with a one-line description; one is the default." },
        { n: "02", title: "Preview on a real answer", text: "The same answer, rewritten in the style, before it's used." },
        { n: "03", title: "List what never changes", text: "Bad news first, disagreement when the facts call for it, saying when it's unsure." },
        { n: "04", title: "Hold the facts under pressure", text: "Asked to just agree, it gives the same facts and offers an honest option." },
        { n: "05", title: "Keep personal styles personal", text: "Shared channels use the workspace's style, and say who set it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person chooses how the agent talks to them, without changing what it tells them." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Each agent keeps its own voice, so the person can tell them apart and trust each one's answers." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In shared channels the agent uses the workspace's style, so it sounds the same to everyone." },
      ],
      spec: [{"t": "When "}, {"t": "the agent answers, someone changes its style, or someone pushes for a different answer", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "adapts its tone, not its facts", "slot": "mode"}, {"t": " "}, {"t": "for"}, {"t": " "}, {"t": "the person it's talking to, or the whole team in a shared channel", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, shared channels and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to preview and choose a style, or keep the one they have", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent answers in a person's chat", "Someone previews or changes the style", "Someone asks the agent to just agree", "The agent posts in a shared channel"]}, {"title": "What the agent does", "text": "It words answers in the chosen style, keeps the facts and bad news the same in every style, and uses the workspace's style in shared channels."}, {"title": "What the receiver can do", "text": "Preview a style on a real answer, use it or keep the current one, and push back without changing the facts."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Each person chooses how the agent sounds to them, and sees it before using it." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Bad news and disagreement come through the same in every style." },
      ],
      related: [
        { id: "name", name: "Name" },
        { id: "avatar", name: "Avatar" },
        { id: "caveat", name: "Caveat" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- A style changes how the agent sounds, not what it says -->
<fieldset>
  <legend>How Atlas talks to you</legend>
  <label><input type="radio" name="style" value="balanced" checked> Balanced</label>
  <label><input type="radio" name="style" value="warm"> Warm</label>
  <label><input type="radio" name="style" value="direct"> Direct</label>
</fieldset>
<section aria-label="Preview">
  <p>No. 2 of 5 checks fail: EU payment test; German pricing page not translated.</p>
</section>
<ul aria-label="The same in every style">
  <li>Bad news and problems come first</li>
  <li>Disagrees when the facts call for it</li>
</ul>`,
      },
    },
  },
  // Iconography rebuilt on 8 Dec from how AI products use icons (the sparkle on AI entry points in
  // Gemini, Copilot and Notion, which loses meaning when it's everywhere; agent tools listing each
  // read, edit and command): the sparkle only where AI work starts, one icon per effect (reads,
  // changes, sends, deletes) in every place, status icons apart, and words with every icon.
  "iconography": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Uses icons that say what the agent's work does: the sparkle only where AI work starts, and one icon each for steps that read, change, send or delete, always with words.",
      solves: [
        "The sparkle has become the mark for AI in Gemini, Copilot, Notion and many other products, and it's now on so many buttons that it says little beyond “AI is here”. Agents also do things with very different consequences, from reading a file to emailing a customer, and a row of look-alike icons doesn't show which steps only look and which reach outside.",
        "Iconography keeps the sparkle for controls that start AI work. Each of the agent's steps gets an icon for its effect (reads, changes, sends, deletes), words for what it touches, and a separate status. The same icons appear in the chat, in shared docs and in the permission settings, steps that send or delete stand out, and a key is one click away.",
      ],
      steps: [
        { n: "01", title: "Keep the sparkle for AI entry points", text: "Only on controls that start AI work, never as decoration." },
        { n: "02", title: "Give each effect its own icon", text: "Reads, searches, changes, sends and deletes, one icon each." },
        { n: "03", title: "Put words with every icon", text: "What the step did and what it touches; never an icon alone or only in a tooltip." },
        { n: "04", title: "Keep status apart from effect", text: "Working, Needs you, Done and Didn't work have their own icons and words." },
        { n: "05", title: "Use the same icons everywhere", text: "In the chat, in shared docs and in the settings for what the agent can do without asking." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees at a glance which of the agent's steps only read and which change or send something." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Every agent's steps use the same icons, so the person reads them the same way." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates see the same marks on the agent's edits and sends in shared work." },
      ],
      spec: [{"t": "When "}, {"t": "the agent offers AI actions or takes steps that read, change, send or delete", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "labels each action by its effect", "slot": "mode"}, {"t": " "}, {"t": "for"}, {"t": " "}, {"t": "the person it works for and anyone in the shared work", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, shared docs and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to check a step, approve what sends, or open the key", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A control starts AI work", "The agent reads, searches or changes something", "A step is about to send or delete", "A step fails or needs the person"]}, {"title": "What the agent does", "text": "It shows each step with an effect icon, words for what it touches and a separate status, using the same icons in every place."}, {"title": "What the receiver can do", "text": "Open the key, approve or stop a step that sends, retry a failed step, and set what the agent may do without asking."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each icon has one meaning, with words, so people can tell reading from sending at a glance." },
        { role: "Also supports", name: "Control", slug: "control", why: "Steps that send or delete stand out, and the same icons set what the agent may do alone." },
      ],
      related: [
        { id: "color", name: "Color" },
        { id: "avatar", name: "Avatar" },
        { id: "name", name: "Name" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- The sparkle only on the control that starts AI work -->
<button type="button" aria-expanded="false"><svg aria-hidden="true"><!-- sparkle --></svg>Ask Atlas</button>

<!-- Each step: an effect icon, words, and a separate status -->
<ol aria-label="Atlas's steps">
  <li data-effect="reads"><svg aria-hidden="true"><!-- eye --></svg>
    Read the Northwind contract <small>Only reads</small> <span>Done</span></li>
  <li data-effect="sends"><svg aria-hidden="true"><!-- send --></svg>
    Email Jordan Lee the summary <small>Sends to Northwind Supply</small> <span>Needs you</span></li>
</ol>`,
      },
    },
  },
  // Color rebuilt on 8 Dec from how AI products use color (Gemini's gradient, Copilot's multicolor
  // mark, Notion AI's purple, Claude's orange, the Apple Intelligence edge glow): one AI accent,
  // checked against the status colors, used only for "working now" and "written by the agent, not
  // reviewed", always with words; warnings keep their color; motion respects reduced-motion.
  "color": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Uses one AI color for two things only, the agent working now and text it wrote that no one has reviewed, always with words, and never for warnings, errors or success.",
      solves: [
        "Gemini, Copilot, Notion AI and Claude each have an AI color, and Apple Intelligence lights the screen edge while Siri listens. Used loosely, the color stops meaning anything: it sits on every AI surface, it can be close enough to orange or red to read as a warning, it's often the only sign that text is AI-written, glows keep moving for people who asked for less motion, and highlights never clear, so reviewed and unreviewed AI text look the same.",
        "Color gives the agent one accent, checked against the status colors, and uses it for two things: a glow while the agent works, and a highlight on text it wrote until a person reviews it. Each comes with words (“Atlas is writing…”, “Written by Atlas · Not reviewed”). Warnings inside AI text keep the warning color, the glow stays still for reduced motion, and both the highlight and the glow can be turned off.",
      ],
      steps: [
        { n: "01", title: "Pick one AI color", text: "Checked against the warning, error and success colors, so it can't be mistaken for status." },
        { n: "02", title: "Glow only while it works", text: "With the words “Atlas is writing…”, and still for people who ask for less motion." },
        { n: "03", title: "Highlight what it wrote", text: "AI-written text keeps the color and a label until someone reviews it." },
        { n: "04", title: "Keep status colors for status", text: "A warning inside AI text is in the warning color, not the AI color." },
        { n: "05", title: "Clear it once reviewed", text: "Reviewed text loses the highlight and says who reviewed it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees when the agent is working and which text still needs their review." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Each agent's working glow and unreviewed text use the same AI color, with the agent's name in the label." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates in a shared doc see what the agent wrote and who reviewed it." },
      ],
      spec: [{"t": "When "}, {"t": "the agent is working, or has written text no one has reviewed", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "marks it in one AI color, with words", "slot": "mode"}, {"t": " "}, {"t": "for"}, {"t": " "}, {"t": "the person it works for and anyone in the shared doc", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, shared docs and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to stop it, review what it wrote, or change how the color shows", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent starts working", "The agent writes into shared work", "The agent flags a problem inside its own text", "A person reviews what it wrote"]}, {"title": "What the agent does", "text": "It glows in the AI color while working, highlights its unreviewed text with a label, keeps warnings in the warning color, and clears the highlight once reviewed."}, {"title": "What the receiver can do", "text": "Stop the agent, mark sections reviewed, choose the AI color within the rules, and turn the highlight or the glow off."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The AI color means two things only, always with words, and never a status." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Text the agent wrote stays marked until someone reviews it, and then says who did." },
      ],
      related: [
        { id: "iconography", name: "Iconography" },
        { id: "disclosure", name: "Disclosure" },
        { id: "avatar", name: "Avatar" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- One AI color, for "working now" and "written by the agent, not reviewed" -->
<style>
  :root { --ai: #7c3aed; }
  .ai-working { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ai) 22%, transparent); }
  @media (prefers-reduced-motion: no-preference) { .ai-working { animation: pulse 2s infinite; } }
  .ai-unreviewed { border-left: 4px solid var(--ai); }
</style>
<p class="ai-working">Atlas is writing "Q3 customer update"…</p>
<section class="ai-unreviewed" aria-labelledby="s1">
  <h3 id="s1">Summary</h3>
  <p>Q3 revenue grew 8% on Q2.</p>
  <small>Written by Atlas · Not reviewed</small>
  <button type="button">Mark reviewed</button>
</section>`,
      },
    },
  },
  // Example Gallery rebuilt on 8 Dec from how agent products show what they can do before you start
  // (Claude's artifact gallery and "Customize", Codex's starter tasks, the GPT store's builder and
  // actions): each example says what it will touch, whether it reads, changes or sends, how long it
  // takes and what connection it needs; it opens to show its ask, steps and a sample result; and it
  // starts as an editable ask on your own data. Replaces the v3 component (v3specs.ts).
  "example-gallery": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      kind: "general",
      summary: "Shows finished examples on an empty screen, each saying what the agent will touch and how long it takes, and starts any of them as an editable ask on your own data.",
      solves: [
        "Faced with an empty input, people can't always picture what an agent can do, so they ask for too little or don't start. Galleries help: Claude shows finished artifacts with “Customize”, and Codex suggests starter tasks. But an agent's example isn't just a picture of a result. Before starting, people need to know what it will read or send, how long it takes, whether it needs a tool they haven't connected, and that the result they're looking at came from sample data.",
        "Example Gallery shows a few finished examples on an empty screen, each with what it uses, whether it only reads or also changes or sends, how long it takes, and any missing connection. Opening one shows its ask, the steps the agent took and the result from sample data. “Start with my data” puts the ask in the composer to change, and it runs on the person's own data. Teammates can share their own runs as examples, with private details hidden.",
      ],
      steps: [
        { n: "01", title: "Show examples on an empty screen", text: "A few finished examples, filterable by kind, that go away once work starts." },
        { n: "02", title: "Say what each will touch", text: "The tools it uses, whether it reads, changes or sends, how long it takes, and any missing connection." },
        { n: "03", title: "Open to show how it was done", text: "The ask, the agent's steps, and a result marked as sample data." },
        { n: "04", title: "Start on the person's own data", text: "The ask goes into the composer to change; nothing runs until they send it." },
        { n: "05", title: "Share runs with private details hidden", text: "Teammates' examples say who shared them and when, without names or amounts." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "A person meets the agent on an empty screen and starts from an example that runs on their own data." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Teammates share runs that worked as examples, with private details hidden." },
      ],
      spec: [{"t": "When "}, {"t": "a person opens an empty chat with the agent", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers finished examples", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "that person", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a team gallery and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to open one, start it on their own data, or type their own ask", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A person opens an empty chat", "The result is hard to picture, like a report, a brief or a set of emails", "A teammate shares a run as an example", "Once work starts, the gallery goes"]}, {"title": "What the agent does", "text": "It shows each example with what it uses, its effect, its time and any missing connection; opens one to show its ask, steps and sample result; and puts its ask in the composer to run on the person's own data."}, {"title": "What the receiver can do", "text": "Filter and open examples, connect a missing tool, start an example on their own data and change the ask first, use a teammate's example, or type their own ask."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "People see what an example will touch and how long it takes before they start." },
        { role: "Also supports", name: "Control", slug: "control", why: "An example only fills the composer; nothing runs until the person changes or sends it." },
      ],
      related: [
        { id: "templates", name: "Templates" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "iconography", name: "Iconography" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- An example says what it will touch before it's opened -->
<ul aria-labelledby="gallery-title">
  <li>
    <button type="button">
      <span>Weekly pipeline report</span>
      <small>Uses Salesforce, Sheets · Reads, then makes a new sheet · About 3 min</small>
      <small>Needs Salesforce, not connected</small>
    </button>
  </li>
</ul>

<!-- Starting one fills the composer; it runs on the person's own data -->
<label for="ask">Your ask, from the example. Change anything.</label>
<textarea id="ask">Brief me before tomorrow's meetings: who's coming, what we last discussed, and anything I promised.</textarea>
<p>Runs on your data: Calendar, Mail, Drive. Only reads.</p>
<button type="button">Send</button>`,
      },
    },
  },
  // Templates rebuilt on 8 Dec from how agent tools save a task to reuse (Claude Code's custom slash
  // commands with $ARGUMENTS, shared through a project; Claude's Skills and Projects; ChatGPT's GPTs
  // and scheduled Tasks; Codex's AGENTS.md): fields to fill with the ask shown as it fills, what the
  // template can use fixed and shown, missing fields named before it runs, the version recorded on
  // each run, and who changed it and what changed.
  "templates": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Saves a task to reuse, with fields to fill, what the agent may use and do set by the template, and a version on every change so people know what they're running.",
      solves: [
        "Teams repeat the same asks, so agent tools let people save them: Claude Code's custom slash commands fill in arguments and can be shared through a project, and ChatGPT's GPTs and Claude's Projects keep instructions to start from. But an agent's template is more than words to fill in. It decides what the agent can read and whether it can send, it's run by people who didn't write it, and it changes over time, so a teammate can run a different task from last week without knowing.",
        "Templates shows each template's fields, and the ask filling in as they're typed. The template sets what the agent can use and whether it only drafts, and says so. Run names any required field that's still empty. Each run records the version it used, each change makes a new version, and people see who changed a template and what changed since they last ran it.",
      ],
      steps: [
        { n: "01", title: "Pick a template", text: "Each says how many fields to fill, what it does and who owns it." },
        { n: "02", title: "Fill it in, seeing the ask", text: "The ask updates as fields are filled; optional fields say so." },
        { n: "03", title: "Name what's missing", text: "Run points to each required field that's still empty, instead of guessing." },
        { n: "04", title: "Show what it can use", text: "Tools and effect are set by the template; a shared one can't send without asking." },
        { n: "05", title: "Version every change", text: "Each run records its version, and people see what changed since they last used it." },
      ],
      who: [
        { label: "One agent", marker: "applies", applies: true, note: "The person reruns a task they saved, with the same fields and limits." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "primary setting", applies: true, note: "Teammates run templates others own, see what each can use, and see what changed." },
      ],
      spec: [{"t": "When "}, {"t": "someone picks, fills, runs or edits a saved template", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "runs the task within the template's fields and limits", "slot": "mode"}, {"t": " "}, {"t": "for"}, {"t": " "}, {"t": "the person running it and the team that shares it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a team where many people share templates", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a team library and the template editor", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to fill the fields, run it, or save a new version", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone picks a template", "A required field is empty at Run", "A template runs", "The owner edits and saves it"]}, {"title": "What the agent does", "text": "It fills the ask from the fields, names any missing required field, uses only what the template allows, records the version it ran, and shows what changed between versions."}, {"title": "What the receiver can do", "text": "Fill the fields and run, go back to the list, use a team template, and, as its owner, edit the ask and save a new version."}]},
      principles: [
        { role: "Primary", name: "Collaboration", slug: "collaboration", why: "Teams share tasks that work, and see who owns each one and what changed." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "Every run records the template version it used." },
      ],
      related: [
        { id: "example-gallery", name: "Example Gallery" },
        { id: "madlibs", name: "Madlibs" },
        { id: "iconography", name: "Iconography" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- A template: fields to fill, the ask as it fills, and what the template allows -->
<form aria-labelledby="tpl-name">
  <h3 id="tpl-name">Customer follow-up</h3>
  <p>By Jordan Lee · v3 · updated 5 Dec</p>
  <output aria-label="The ask">Draft a friendly follow-up email to [customer] about today's 3pm call.</output>
  <label for="customer">Customer</label>
  <input id="customer" aria-invalid="true" aria-describedby="customer-error">
  <p id="customer-error">Add customer to run this template.</p>
  <p>Set by the template: uses Calendar, call notes, Mail. Drafts; sends only with your OK.</p>
  <button type="submit">Run</button>
</form>`,
      },
    },
  },
  // Nudges rebuilt on 8 Dec from how agent tools point people to features (Claude Code's tips under
  // its spinner, which can be turned off; feature cards in ChatGPT and Claude; Slack's "only visible
  // to you"; Clippy as the counter-example): a quiet tip only while the agent works; a stronger nudge
  // only after a task, for something the person repeats, saying why; easy to decline; personal in
  // shared places; nothing switched on without the person.
  "nudges": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Points people to something the agent can do, at a moment that doesn't interrupt, says why it's showing, and is as easy to decline as to accept.",
      solves: [
        "Agents can do more than people know to ask for, so products point to features: Claude Code shows a tip under its spinner while it works, and ChatGPT and Claude announce new features in cards. Badly timed, these are Clippy: they interrupt work, guess at what someone wants, repeat after being dismissed, or show to a whole team in a shared channel.",
        "Nudges shows one quiet tip only while the agent is working. A stronger nudge comes only after a task is done, and only for something the person keeps doing, like asking for the same status three Mondays in a row. It says why it's showing, and “Not now” and “Don't suggest this” are as easy as “Set it up”. Nothing switches on until the person sets it up, and in a shared channel the nudge is visible only to them.",
      ],
      steps: [
        { n: "01", title: "Tip only while the agent works", text: "One short line under the working line, never over the person's own typing." },
        { n: "02", title: "Nudge after the task, not during", text: "Only for something the person repeats, once the work is done." },
        { n: "03", title: "Say why it's showing", text: "The asks it's based on, and how often suggestions can appear." },
        { n: "04", title: "Make no as easy as yes", text: "Not now, or don't suggest this again; nothing turns on without setup." },
        { n: "05", title: "Keep nudges personal", text: "In shared places, only the person it's for can see it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person finds features when they'd help, without being interrupted." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In shared channels a nudge is visible only to the person it's for." },
      ],
      spec: [{"t": "When "}, {"t": "the agent is working, or finishes a task the person keeps repeating", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "suggests a feature, once and with a reason", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for, and no one else", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to set it up, say not now, or stop suggestions like it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent is working (a quiet tip)", "A task is done and the person has asked for it before", "At most once a day, or once a week"]}, {"title": "What the agent does", "text": "It shows one tip while it works, and after a repeated task offers one thing to set up, saying why; it never turns anything on by itself."}, {"title": "What the receiver can do", "text": "Hide tips, ask why, set it up, say not now, stop suggestions like it, cap how often they appear, and stop what was set up."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Declining is as easy as accepting, and nothing turns on without the person." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each nudge says what it's based on and how often nudges can appear." },
      ],
      related: [
        { id: "proactive-suggestions", name: "Proactive Suggestions" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "templates", name: "Templates" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- After a repeated task: one offer, the reason, and equal ways to say no -->
<aside aria-label="Suggestion">
  <p>You've asked for this status 3 Mondays in a row. Want Atlas to draft it every Monday morning?</p>
  <details><summary>Why am I seeing this?</summary>
    <p>You asked on 24 Nov, 1 Dec and 8 Dec. Suggestions like this show at most once a day.</p>
  </details>
  <button type="button">Set it up</button>
  <button type="button">Not now</button>
  <button type="button">Don't suggest this</button>
</aside>`,
      },
    },
  },
  // Disclaimer rebuilt on 8 Dec from how agent products state their limits (the one line under the
  // composer in ChatGPT and Claude; Claude Code's folder-trust prompt; Codex's choice of how much it may
  // do alone; both naming a knowledge cutoff): a short first-run card that doesn't block, the full list
  // one click away, the limit said plainly when it's hit with who can help, changes said once, and a
  // clear answer in shared channels to people the agent doesn't work for.
  "disclaimer": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Says what the agent can reach, what it asks first, what it can't do and where it's likely wrong, before it's used and again at the moment a limit matters.",
      solves: [
        "People start using an agent without knowing what it can see, what it will do without asking, or where it's likely wrong. Products tell them in different ways: ChatGPT and Claude keep one line under the composer (“can make mistakes”), Claude Code asks whether you trust a folder before it reads it, Codex asks how much it may do on its own, and both name how current their knowledge is. A long list of terms read once doesn't help when someone actually runs into a limit.",
        "Disclaimer shows a short card the first time: what the agent can reach, what it asks first, what it can't do, where it's most often wrong, how current it is, and who set it up. The card doesn't block typing, and the full list is one click away in Settings. When someone asks for something it can't do, the agent says so plainly, why, and who can help. A change to its limits is said once, and in a shared channel, people it doesn't work for get a clear answer.",
      ],
      steps: [
        { n: "01", title: "Say it short, the first time", text: "Reach, asks first, can't do, likely wrong, how current, who runs it." },
        { n: "02", title: "Don't block the work", text: "The card sits above the composer; one standing line stays under it." },
        { n: "03", title: "Say the limit when it's hit", text: "Plainly, with the reason and who can help, not a generic refusal." },
        { n: "04", title: "Keep the full list one click away", text: "Grouped, with who set it and when it last changed." },
        { n: "05", title: "Say changes once", text: "A short note when limits change, and a New tag in the list." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person knows what the agent can and can't do before relying on it." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In shared channels, others see who the agent works for, and its asks get a plain answer." },
      ],
      spec: [{"t": "When "}, {"t": "someone first uses the agent, hits a limit, or the limits change", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "states what it can and can't do, briefly and in context", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for, and anyone else who asks it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to carry on, read the full list, or ask who can help", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The first time someone opens the agent", "When they ask for something it can't do", "When its limits change"]}, {"title": "What the agent does", "text": "It shows a short first-run card, keeps one line under the composer, says a limit plainly when it's hit with the reason and who can help, and says a change once."}, {"title": "What the receiver can do", "text": "Carry on, read the full list, ask why, see what changed, turn off change notes, and see the first-run card again."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "People know what the agent can reach, what it asks first and where it's likely wrong." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "The list says who set the limits and when they last changed." },
      ],
      related: [
        { id: "disclosure", name: "Disclosure" },
        { id: "caveat", name: "Caveat" },
        { id: "consent", name: "Consent" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- First run: short, doesn't block the composer -->
<section aria-labelledby="first-h">
  <h3 id="first-h">Before you start with Atlas</h3>
  <ul>
    <li>Atlas can read your mail, calendar and Drive, and draft for you. It sends nothing without your OK.</li>
    <li>It can't see HR or payroll, and it can't buy anything.</li>
    <li>It can be wrong, most often with numbers and dates. Check before you send.</li>
    <li>It knows the world up to early 2026. For anything newer it searches the web and says so.</li>
  </ul>
  <button type="button">Got it</button>
  <a href="/settings/atlas">See everything Atlas can and can't do</a>
</section>
<!-- The one standing line under the composer -->
<p>Atlas can make mistakes. Check important details.</p>`,
      },
    },
  },
  // Initial CTA rebuilt on 8 Dec from how agent products open an empty chat (ChatGPT's one question over
  // one composer that moves down once the chat starts; Claude's greeting by name; Codex's repo and branch
  // beside the composer; outages and limits said where the composer is): one place to start, the scope
  // and audience shown before sending, a way back for people who return, and a clear "not now".
  "initial-cta": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Opens an empty chat on one question and one composer, says where the agent will work and who will see the chat, and gets out of the way once the person starts.",
      solves: [
        "An empty chat can stall people: they don't know what the agent is for, where it will look, or who will see what they type. Products handle this in different ways: ChatGPT opens on one question over one composer, which moves to the bottom once the chat starts; Claude greets people by name; Codex shows the repo and branch it will work in right beside its composer. When a product can't take a request, it says so where the composer is.",
        "Initial CTA opens on a question that says what the agent is for, with an example in the field rather than an instruction. Before sending, it shows where the agent will work and who will see the chat. People who return get a way back to unfinished work. Once the chat starts, the empty state goes. If the agent can't take requests right now, it says why and until when, and keeps what the person typed.",
      ],
      steps: [
        { n: "01", title: "Ask one question", text: "Say what the agent is for, with one composer, focused when the chat opens." },
        { n: "02", title: "Show an example, not an instruction", text: "The field shows the kind of request that works; Send stays off until there's text." },
        { n: "03", title: "Say where and who", text: "Where the agent will work, and who will see the chat, before the first send." },
        { n: "04", title: "Offer a way back", text: "People who return can pick up unfinished work under the composer." },
        { n: "05", title: "Step aside, or say why not", text: "The empty state goes once the chat starts; if it can't start, say until when and keep the text." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person knows what to ask and where the agent will work before sending." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a project chat, the empty state says everyone in the project will see the question and answer." },
      ],
      spec: [{"t": "When "}, {"t": "someone opens a new, empty chat", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "invites one request, with the scope shown", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person starting the chat, and the people who'll see it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared project chat and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to type a request, or pick up where they left off", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A new chat opens, the first time or after New chat", "Someone returns with unfinished work", "The agent can't take requests right now"]}, {"title": "What the agent does", "text": "It asks one question over one composer, shows where it will work and who sees the chat, offers unfinished work, and steps aside once the chat starts."}, {"title": "What the receiver can do", "text": "Type and send, pick up unfinished work, keep typing while the agent is unavailable, and choose where new chats start."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "One question says what the agent is for, and the scope is shown before sending." },
        { role: "Also supports", name: "Control", slug: "control", why: "People choose where new chats start, and their text is kept if the agent can't start." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "templates", name: "Templates" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Empty chat: one question, one composer, the scope before sending -->
<section aria-labelledby="cta-h">
  <h2 id="cta-h">Good morning, Maya. What should Atlas work on?</h2>
  <form>
    <label for="cta-in" class="sr-only">What should Atlas work on?</label>
    <input id="cta-in" autofocus placeholder="e.g. Draft the weekly status for the Starter launch" />
    <button type="submit" aria-label="Send" disabled>Send</button>
  </form>
  <p>Personal. Uses your mail, calendar and Drive. Only you see this chat.</p>
  <p>Pick up where you left off</p>
  <button type="button">Weekly status draft · yesterday</button>
</section>`,
      },
    },
  },
  // Open Input rebuilt on 8 Dec from how agent products handle the composer (a field that grows, Enter
  // and Shift+Enter in ChatGPT and Claude; Claude's long pastes as attachments; Stop while a reply is
  // written; Claude Code reading what you type at its next step; edit and resend keeping the earlier
  // answer; channel assistants answering only when mentioned).
  "open-input": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Gives people one free-form field that grows as they write, stays open while the agent works, and lets them change a request after sending it.",
      solves: [
        "A free-form field has to handle more than a sentence: long requests, pasted documents, second thoughts while the agent is busy, and messages that need fixing after they're sent. Products handle this in different ways: ChatGPT and Claude grow the field and send on Enter, Claude turns a long paste into an attachment, Send becomes Stop while a reply is written, Claude Code reads what you type while it works at its next step, and a sent message can be edited and resent with the earlier answer kept.",
        "Open Input gives one field that grows, with the send keys said under it. A long paste becomes an attachment the person can open or remove. While the agent works, they can keep typing: a note is queued for its next step and can be cancelled, and Stop gives the request back to change. A sent message can be edited and resent, and both answers are kept. In a shared channel, the field says whether a message goes to people or to the agent.",
      ],
      steps: [
        { n: "01", title: "Grow with the text", text: "One field that grows to a set height, with the send keys said under it." },
        { n: "02", title: "Keep long pastes apart", text: "A long paste becomes an attachment that can be opened or removed." },
        { n: "03", title: "Never block typing", text: "While the agent works, notes queue for its next step; Stop sits beside Send." },
        { n: "04", title: "Let people fix a request", text: "Edit and resend a sent message; the earlier answer is kept to go back to." },
        { n: "05", title: "Say who it goes to", text: "In a channel, a message goes to people unless the agent is mentioned." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person can say what they want, in their own words, and change it." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, the field says whether a message goes to people or to the agent." },
      ],
      spec: [{"t": "When "}, {"t": "someone writes a request in their own words", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "takes free-form text, pastes and changes of mind", "slot": "mode"}, {"t": " "}, {"t": "from"}, {"t": " "}, {"t": "the person writing, and says who else will read it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to send, queue a note, stop, or edit and resend", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone types or pastes a request", "They add something while the agent works", "They want to change a request they sent"]}, {"title": "What the agent does", "text": "It grows the field, keeps long pastes apart, reads queued notes at its next step, stops when asked, and writes a new answer to an edited request while keeping the old one."}, {"title": "What the receiver can do", "text": "Send, open or remove a paste, queue or cancel a note, stop the agent, edit and resend, switch between answers, and choose the send keys."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "People can add to, stop, or change a request at any point." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "The field says how to send, what's attached and who a message goes to." },
      ],
      related: [
        { id: "initial-cta", name: "Initial CTA" },
        { id: "autocomplete", name: "Autocomplete" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- One growing field, the send keys said, Stop beside Send while the agent works -->
<form>
  <div class="attachment">Pasted text · 84 lines
    <button type="button" aria-expanded="false">View</button>
    <button type="button" aria-label="Remove pasted text">Remove</button>
  </div>
  <label for="msg" class="sr-only">Message Atlas</label>
  <textarea id="msg" aria-describedby="msg-keys" style="field-sizing: content; max-height: 10rem"></textarea>
  <p id="msg-keys">Enter to send, Shift+Enter for a new line</p>
  <button type="button" aria-label="Stop Atlas">Stop</button>
  <button type="submit" aria-label="Send (Atlas reads it at its next step)">Send</button>
</form>`,
      },
    },
  },
  // Suggested Prompts rebuilt on 8 Dec from how agent products suggest asks (starters on an empty chat in
  // ChatGPT and Claude, Claude's categories, a pick that fills the box rather than sends, follow-ups under
  // an answer in Perplexity and Copilot): a few grounded prompts that say where they come from, a pick
  // that fills the box, follow-ups tied to the answer, and shared chats kept to shared content.
  "suggested-prompts": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Offers a few ready-made asks, grounded in what the person has and saying where they come from; picking one fills the box to change, and nothing is sent until they press Send.",
      solves: [
        "People often don't know what an agent can do with what they have, so products suggest asks: ChatGPT and Claude show starters on an empty chat, Claude groups more under a few categories, and Perplexity and Copilot suggest follow-ups under an answer. Generic starters don't help much, a suggestion that sends straight away can start work the person didn't mean, and a suggestion built from someone's calendar can leak it if it shows where others can see.",
        "Suggested Prompts shows three asks built from what the person has (their calendar, mail and recent asks), each saying where it comes from, with a few categories for more. Picking one fills the box to change; nothing is sent until they press Send. After an answer, follow-ups are tied to it, and one that would act (like posting) says the agent asks first. In a shared chat, suggestions come from shared content only. They're easy to hide or make general.",
      ],
      steps: [
        { n: "01", title: "Offer a few, grounded ones", text: "Three asks built from what the person has, each saying where it comes from." },
        { n: "02", title: "Group the rest", text: "A few categories open short lists, instead of a wall of ideas." },
        { n: "03", title: "Fill, don't send", text: "A pick fills the box to change; nothing is sent until Send." },
        { n: "04", title: "Follow up on the answer", text: "Up to three follow-ups tied to it; any that would act say the agent asks first." },
        { n: "05", title: "Keep shared chats shared", text: "In a project chat, suggestions use the project only, never anyone's own data." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees useful asks for what they have, and stays in control of what's sent." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a shared chat, suggestions come from shared content, so nobody's calendar or mail shows." },
      ],
      spec: [{"t": "When "}, {"t": "someone starts a chat, or gets an answer", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers a few asks, saying where each comes from", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for, or the people in a shared chat", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared project chat and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to pick one and change it, browse a category, or ignore them", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A new chat, before the first message", "Under an answer", "In a shared project chat"]}, {"title": "What the agent does", "text": "It shows three grounded asks with where they come from, opens short lists by category, fills the box on a pick, and suggests follow-ups tied to its answer."}, {"title": "What the receiver can do", "text": "Pick and change an ask, browse a category, hide suggestions, make them general, and turn off follow-ups."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "A pick fills the box to change; nothing is sent until the person presses Send." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each suggestion says where it comes from, and actions say the agent asks first." },
      ],
      related: [
        { id: "initial-cta", name: "Initial CTA" },
        { id: "proactive-suggestions", name: "Proactive Suggestions" },
        { id: "example-gallery", name: "Example Gallery" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- A pick fills the box; nothing is sent until Send -->
<section aria-labelledby="sugg-h">
  <h4 id="sugg-h">Suggestions</h4>
  <button type="button">Prep me for my 2 PM with Jordan<small>From your calendar</small></button>
  <button type="button">Draft the weekly status for the Starter launch<small>You ask for this on Mondays</small></button>
  <button type="button">What needs a reply from me today?<small>14 unread in your inbox</small></button>
  <p>Based on your calendar, mail and recent asks. Only you see these.</p>
  <div role="group" aria-label="More ideas by type">
    <button type="button" aria-pressed="false">Write</button>
    <button type="button" aria-pressed="false">Plan</button>
    <button type="button" aria-pressed="false">Find</button>
  </div>
</section>`,
      },
    },
  },
  // Icons rebuilt on 8 Dec from how products show that AI is present and active (Zoom's AI Companion and
  // Google Meet's note-taking showing everyone an icon while on; the OS microphone dot; browser agents
  // marking their tab; collaborators' cursors in docs). Iconography covers effect icons and the sparkle;
  // this covers presence: the agent's own mark wherever it is, what it's doing now, to everyone affected.
  "icons": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Shows, with one familiar icon, where the agent is present and what it's doing right now, to everyone affected, with one click to see who it works for and to pause it.",
      solves: [
        "People need to know when AI is in the room: in a meeting, a doc or a channel, and whether it's just there or actively reading or changing things. Products have settled on a few familiar signals: Zoom's AI Companion and Google Meet's note-taking show everyone an icon while the AI is on, operating systems show a small dot while the microphone is in use, and docs show who is in them and where their cursor is. Without these, an agent can read or edit shared work while others don't know it's there.",
        "Icons uses the agent's own mark wherever it's present, with a small second icon for what it's doing right now (reading, editing, paused) and always words beside it. Everyone in the shared space sees it, not only the person the agent works for. One click says who it works for and what it's doing, and that person can pause it there. The mark moves only while the agent is active, and people can turn the motion off.",
      ],
      steps: [
        { n: "01", title: "Use one familiar mark", text: "The agent's own mark wherever it's present, the same everywhere." },
        { n: "02", title: "Add what it's doing", text: "A small icon for reading, editing or paused, always with words." },
        { n: "03", title: "Show everyone affected", text: "People in the shared space see it, not only the person it works for." },
        { n: "04", title: "One click to who and pause", text: "The icon opens who it works for and what it's doing, with Pause for its owner." },
        { n: "05", title: "Move only while active", text: "Motion only while it reads or edits, and people can turn it off." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees where their agent is and what it's doing, and can pause it." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "applies", applies: true, note: "Each agent has its own mark, so the person can tell which one is in a doc." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Everyone in a shared doc sees the agent, who it works for and what it's doing." },
      ],
      spec: [{"t": "When "}, {"t": "the agent is present in a shared space, or starts or stops working there", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "shows its mark and what it's doing, in words", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "everyone in the space, and the person it works for", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, many-people exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared doc and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to check who it works for, or its owner to pause or resume it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent is in a shared doc, meeting or channel", "It starts reading or editing there", "Its owner pauses or resumes it"]}, {"title": "What the agent does", "text": "It shows its mark wherever it's present, adds a small icon and words for what it's doing, marks its edits, and stops when paused."}, {"title": "What the receiver can do", "text": "See who it works for and what it's doing, pause or resume it (its owner), and turn off the motion or the title marker."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Everyone can see where the agent is and what it's doing, in a mark and in words." },
        { role: "Also supports", name: "Control", slug: "control", why: "The person it works for can pause it right from the icon." },
      ],
      related: [
        { id: "iconography", name: "Iconography" },
        { id: "avatar", name: "Avatar" },
        { id: "disclosure", name: "Disclosure" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Presence: the agent's mark, what it's doing in words, one click to details -->
<button type="button" aria-expanded="false" aria-controls="atlas-here">
  <span aria-hidden="true" class="mark">A<span class="badge">✎</span></span>
  Atlas · Editing
</button>
<div id="atlas-here" hidden>
  <p>Atlas, Maya Chen's assistant. Atlas is editing “Risks” for Maya. Its changes are marked.</p>
  <p>Everyone in this doc sees this icon.</p>
  <button type="button">Pause Atlas</button>
</div>`,
      },
    },
  },
  // Searching & Filtering rebuilt on 8 Dec from how products turn plain requests into searches
  // (Atlassian Intelligence turning plain language into JQL you can see and edit; filters as chips in
  // trackers and mail): visible, changeable filters, ambiguity asked not guessed, a way out of no
  // results, the query on request, and shared views that show their filters and respect access.
  "searching-filtering": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Turns a plain request into filters people can see, change and remove one by one, asks about words that could mean more than one thing, and shows the query on request.",
      solves: [
        "Asking for results in plain words is easier than building a query, but the agent's reading of the request can be wrong in ways that look right: “my team” could be either of two teams, and “last week” is a date range someone chose. Atlassian Intelligence in Jira turns plain language into a JQL query you can see and edit, and trackers and mail clients show filters as chips you can change one by one.",
        "Searching & Filtering shows each part of the request as a filter chip that can be removed and added back, with the count updating. A word that could mean more than one thing is asked, not guessed. When nothing matches, it says which filter to drop and how many results that gives. The query is one click away. A saved view shared with a team shows its filters, the request it came from, and only what each person can open.",
      ],
      steps: [
        { n: "01", title: "Show the filters, not a guess", text: "One chip per filter, made from the request, with the count." },
        { n: "02", title: "Ask about ambiguous words", text: "“My team” or “last week” is asked or spelled out, never hidden in the query." },
        { n: "03", title: "Make each filter changeable", text: "Remove a chip, add it back, or switch a value; the count updates." },
        { n: "04", title: "Give a way out of no results", text: "Say which filter to drop, and how many results that gives." },
        { n: "05", title: "Share views with their filters", text: "Teammates see the filters, where they came from, and only what they can open." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees exactly what was searched and can fix it in a click." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared view shows its filters and its source, and each person sees only what they can open." },
      ],
      spec: [{"t": "When "}, {"t": "someone asks for results in plain words", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "turns the request into visible filters, asking about anything ambiguous", "slot": "mode"}, {"t": " "}, {"t": "for"}, {"t": " "}, {"t": "the person asking, and anyone they share the view with", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to answer, change or remove filters, or save the view", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone asks for results in plain words", "A word in the request could mean more than one thing", "Nothing matches all the filters"]}, {"title": "What the agent does", "text": "It shows a chip per filter, asks about ambiguous words, updates the count on every change, says which filter to drop when nothing matches, and shows the query on request."}, {"title": "What the receiver can do", "text": "Answer a question, remove or add back filters, switch a value, see the query, and save and share the view."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "People see exactly what was searched, and nothing ambiguous is hidden in the query." },
        { role: "Also supports", name: "Control", slug: "control", why: "Every filter can be changed or removed, and added back, in one click." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "autocomplete", name: "Autocomplete" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Filters made from a plain request: one chip each, removable; ambiguity asked -->
<div role="group" aria-label="Filters">
  <span>Text has “checkout” <button type="button" aria-label="Remove filter: Text has checkout">×</button></span>
  <span>Type: Bug <button type="button" aria-label="Remove filter: Type: Bug">×</button></span>
  <span>Created 1–7 Dec (last week) <button type="button" aria-label="Remove filter: Created 1–7 Dec">×</button></span>
</div>
<p id="team-q">Which team is “my team”? You're on Payments and Growth.</p>
<div role="radiogroup" aria-labelledby="team-q">
  <button role="radio" aria-checked="false">Payments</button>
  <button role="radio" aria-checked="false">Growth</button>
  <button role="radio" aria-checked="false">Both</button>
</div>`,
      },
    },
  },
  // Autocomplete rebuilt on 8 Dec from how products complete text as you type (Gmail's Smart Compose and
  // GitHub Copilot's grey text, Tab to take it and Esc to drop it, Copilot word by word; @ lists in Claude
  // Code and chat apps; Gmail's settings to turn it off and to stop personalising): suggestions that
  // never add anything on their own, facts that say where they're from, and shared places kept private.
  "autocomplete": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Shows the likely rest of a sentence in grey after what someone has typed; Tab takes it, Esc drops it, a fact says where it's from, and nothing is added until they accept it.",
      solves: [
        "Completing text as people type saves effort, but it can put words in their mouth: a completion can state a date or a number they didn't check, a key they pressed for something else can accept it, and in a shared channel a suggestion built from their own mail shouldn't be seen by others. Gmail's Smart Compose and GitHub Copilot show grey text after the caret that Tab takes and Esc drops, Copilot can take it a word at a time, and @ opens a list of people and files.",
        "Autocomplete shows the rest of a sentence in grey, only at the end of what's typed. Tab takes it all, Ctrl or ⌘ with the right arrow takes one word, Esc drops it, and typing something else drops it too; on touch screens, buttons do the same. A completion that states a fact says where the fact is from. Typing @ opens a list of people and docs worked with the arrow keys. In shared places, only the writer sees suggestions, and people can turn them off or stop them using their own mail and docs.",
      ],
      steps: [
        { n: "01", title: "Suggest after the caret, in grey", text: "Only at the end of what's typed; nothing is added until it's accepted." },
        { n: "02", title: "Give clear keys and buttons", text: "Tab takes all, Ctrl/⌘+→ one word, Esc drops it; buttons for touch." },
        { n: "03", title: "Say where a fact is from", text: "A date or number in a completion names its source, to check before sending." },
        { n: "04", title: "Open a list on @", text: "People and docs, worked with the arrow keys, Enter to pick, Esc to close." },
        { n: "05", title: "Keep suggestions private", text: "In shared places, only the writer sees them; others see what's sent." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The writer gets help finishing sentences without anything added for them." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, suggestions are visible only to the writer; others see what's sent." },
      ],
      spec: [{"t": "When "}, {"t": "someone is typing and the agent can guess the rest", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers a completion in grey, with the source of any fact", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the writer only", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "direct messages, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to accept it, take a word, dismiss it, or keep typing", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The caret is at the end of what's typed", "The agent has a likely completion", "The writer types @"]}, {"title": "What the agent does", "text": "It shows the rest of the sentence in grey, names the source of any fact in it, drops it when the writer types something else, and lists people and docs after @."}, {"title": "What the receiver can do", "text": "Accept it all or a word at a time, dismiss it, pick from the @ list, turn suggestions off, and stop them using their own mail and docs."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing is added until the writer accepts it, and every suggestion is easy to drop." },
        { role: "Also supports", name: "Traceability", slug: "traceability", why: "A fact in a completion says where it came from, so it can be checked." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "searching-filtering", name: "Searching & Filtering" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Grey text after the caret, described for screen readers; nothing added until accepted -->
<label for="reply" class="sr-only">Message Priya Shah</label>
<textarea id="reply" role="combobox" aria-autocomplete="both" aria-expanded="false"
  aria-describedby="sugg">Hi Priya, thanks for the staging logs. </textarea>
<span id="sugg" class="sr-only">Suggestion: The launch is now on 12 Dec, so the EU payments fix can ship first.
  Tab to accept, Control or Command plus Right arrow for one word, Escape to dismiss.</span>
<p>12 Dec is from the Starter launch plan, updated 5 Dec. Check it before you send.</p>
<button type="button">Accept</button> <button type="button">Next word</button> <button type="button">Dismiss</button>`,
      },
    },
  },
  // Proactive Suggestions rebuilt on 8 Dec from how products offer help unasked (Gmail's nudges about
  // unanswered mail; ChatGPT Pulse's morning updates with feedback on each; calendar clash warnings and
  // focus modes holding notifications): a real signal with why, one previewed change that waits for a
  // yes, a heads-up before reaching others, undo, quiet during focus, and feedback that sticks.
  "proactive-suggestions": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Offers help unasked when the agent notices something real in the person's work, says what and why, previews one change, and does nothing until they accept it.",
      solves: [
        "An agent that watches someone's calendar, mail and tickets can spot problems before they do, like a meeting that now clashes with another. Products already do a little of this: Gmail nudges about mail you haven't answered, ChatGPT Pulse brings a short set of updates each morning and asks for feedback on each, and calendars flag clashes while focus modes hold notifications. Done badly, unasked help interrupts, acts without asking, or keeps coming back after it was waved away.",
        "Proactive Suggestions says what the agent noticed, where, and why it's telling this person. It offers one specific change with a preview, and nothing happens until they accept it; if the change reaches other people, it says so first, and it can be undone. Suggestions wait during focus time unless they're urgent. “Not useful” asks why and remembers it, and topics turned off can be turned back on. In shared places, only the person the suggestion is for sees it.",
      ],
      steps: [
        { n: "01", title: "Start from something real", text: "Say what the agent noticed, where it saw it, and why it's telling this person." },
        { n: "02", title: "Offer one change, previewed", text: "Show exactly what would change; nothing happens until it's accepted." },
        { n: "03", title: "Say who else it reaches", text: "Before sending updates to others, and let it be undone after." },
        { n: "04", title: "Respect focus time", text: "Hold suggestions until focus ends, unless they're urgent." },
        { n: "05", title: "Learn from no", text: "Not now, or not useful and why; topics turned off can be turned back on." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person gets timely help without anything changing until they say so." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Only the person the suggestion is for sees it; others see a change only if they make it." },
      ],
      spec: [{"t": "When "}, {"t": "the agent notices something in the person's work that needs attention", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers one previewed change, saying what it noticed and why", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person it works for, and no one else", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared calendar and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to preview and accept it, say not now, or say it wasn't useful", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Something changes that affects the person's plans", "Outside focus time, unless urgent", "Only from sources the person allowed"]}, {"title": "What the agent does", "text": "It says what it noticed and why, previews one change, says who else it would reach, makes the change only when accepted, and can undo it."}, {"title": "What the receiver can do", "text": "Preview, accept and undo, say not now, say it wasn't useful and why, choose the sources, hold suggestions during focus, and turn topics back on."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing changes until the person accepts it, and every change can be undone." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each suggestion says what was noticed, where, why, and who else it would reach." },
      ],
      related: [
        { id: "nudges", name: "Nudges" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "consent", name: "Consent" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Unasked help: what was noticed, why, one previewed change -->
<section aria-labelledby="sugg-h">
  <h4 id="sugg-h">Atlas noticed, from your calendar</h4>
  <p>Thursday's launch review now overlaps the EU payments sync, which Priya moved yesterday.</p>
  <p>Why you're seeing this: you organize the review, and Jordan and Priya are booked for both.</p>
  <p>Move the launch review to Friday 10:00? All 4 people are free.</p>
  <button type="button">Preview the change</button>
  <button type="button">Not now</button>
  <button type="button">Not useful</button>
</section>`,
      },
    },
  },
  // Randomize rebuilt on 8 Dec from how products offer a random start (DALL·E's "Surprise me" filling the
  // prompt box rather than running it; shuffle within what you chose; a random article with Back to the
  // last one; group brainstorms showing everyone the same prompt): a visible, steerable pick that only
  // fills the box, from a stated scope, with parts kept, history kept, and no repeats.
  "visual-input": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people add a screenshot, image or window to a request, mark the part that matters and blur personal details, and has the agent say what it read before it answers.",
      solves: [
        "A screenshot often says more than a paragraph: an error, a layout, a chart. ChatGPT, Claude and Codex all take images, by attaching, pasting or dragging, and the Codex app can attach a whole window at once. But a screenshot can hold more than the person meant to share, like an email address or card digits. The agent may look at the wrong part, or misread it, and then answer confidently about something that isn't there. And a file that's too big or the wrong type can fail without saying why.",
        "Visual Input shows exactly what was attached, and for a window capture, that only the visible part was taken. The person can mark the part that matters. Personal details the agent spots are pointed out, with an offer to blur them before anything is sent. The agent's reply starts with what it read, so a misreading is caught before it answers. A file it can't take says why, and what to attach instead. In a shared channel, the image looks the same to everyone, blurred parts included, and the agent reads it only when asked.",
      ],
      steps: [
        { n: "01", title: "Show what was attached", text: "The image, its name and size, or which window and that only the visible part was taken." },
        { n: "02", title: "Mark what matters", text: "Point the agent at one part, so it looks there first." },
        { n: "03", title: "Offer to blur before sending", text: "Point out personal details in the image, and blur them if the person wants." },
        { n: "04", title: "Say what it read", text: "Start the reply with what the agent saw, and ask if that's right." },
        { n: "05", title: "Explain what it can't take", text: "Too big or the wrong type says why, and offers another way." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what the agent got and what it read, before it answers." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, the image is the same for everyone, and the agent reads it only when asked." },
      ],
      spec: [{"t": "When "}, {"t": "someone adds a screenshot, image or window to a request", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "shows what it got, offers to blur personal details, and says what it read before answering", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, or whoever asks in a shared channel", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to mark the part that matters, blur or keep, and confirm or correct what it read", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone attaches, pastes or drops an image", "They capture a window", "Someone asks the agent about an image in a channel"]}, {"title": "What the agent does", "text": "It shows what was attached, offers to blur personal details it spots, looks at the marked part first, says what it read and asks if that's right, and explains any file it can't take."}, {"title": "What the receiver can do", "text": "Mark a part, blur or keep details, remove the image, confirm or correct the reading, and choose whether images stay in history."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "The agent shows what it got and what it read, so a misreading is caught early." },
        { role: "Also supports", name: "Control", slug: "control", why: "People choose what's sent, what's blurred and where the agent looks." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "voice-input", name: "Voice Input" },
        { id: "caveat", name: "Caveat" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- An attached image: mark a part, blur details, then the agent says what it read -->
<figure>
  <img src="checkout-error.png" alt="Checkout page with a red error under the card form" />
  <figcaption>checkout-error.png · 1.2 MB · Atlas sees the picture, not the file name.</figcaption>
</figure>
<div role="group" aria-label="Mark the part that matters">
  <button type="button" aria-pressed="true">The error message</button>
  <button type="button" aria-pressed="false">The card form</button>
</div>
<div role="group" aria-label="Personal details in this image">
  <p>This image shows an email address and the last 4 card digits. Blur them before sending?</p>
  <button type="button">Blur them</button> <button type="button">Send as is</button>
</div>
<section aria-label="What I see">
  <p>A red error under the card form: “Payment failed: 3-D Secure check timed out.”</p>
  <button type="button">Yes</button> <button type="button">Not quite</button>
</section>`,
      },
    },
  },
  "handwriting-input": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people write or draw with a pen where they'd type: writing becomes text to check, with the ink kept beside it, and drawings stay drawings.",
      solves: [
        "On a tablet, writing with a pen can be quicker and more natural than typing, and some ideas are easier to sketch than to describe. Claude, ChatGPT and Codex don't take pen strokes themselves; they read handwriting from a photo, and iPad's Scribble turns pen writing into typed text in any box. Either way, handwriting is easy to misread, especially dates, numbers and names, and a quick sketch can be flattened into text that loses what it showed. On a shared board, a typed reading can quietly replace what someone actually wrote.",
        "Handwriting Input lets people write in the message box. When they pause, the agent turns it into text and keeps their ink beside it to compare. Anything it can't read for sure, like a date that could be either way round, is asked about with the likely options. A drawing stays a drawing and is sent as a picture, with the agent saying what it sees. On a shared board, the agent's reading sits beside the note, never in its place, and anyone can correct it.",
      ],
      steps: [
        { n: "01", title: "Write where you'd type", text: "The pen writes in the message box; typing is always one tap away." },
        { n: "02", title: "Convert when they pause", text: "Turn writing into text after a pause, or only on Convert if they prefer." },
        { n: "03", title: "Ask what's unclear", text: "A date, number or name it can't read for sure comes with the likely options." },
        { n: "04", title: "Keep the ink to compare", text: "The original writing stays beside the text until it's sent." },
        { n: "05", title: "Leave drawings as drawings", text: "A sketch is sent as a picture, and the agent says what it sees." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person checks what the agent read before anything is sent." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "On a shared board, the agent's reading sits beside the note and anyone can correct it." },
      ],
      spec: [{"t": "When "}, {"t": "someone writes or draws with a pen", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "turns writing into text to check, asks about anything unclear, and keeps drawings as pictures", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person writing, or everyone on a shared board", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared board and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to compare with their ink, pick the right reading, and send, or correct it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone writes with a pen in the message box", "They draw a sketch", "A handwritten note is added to a shared board"]}, {"title": "What the agent does", "text": "It turns writing into text when the person pauses, keeps their ink to compare, asks about anything it can't read for sure, sends drawings as pictures, and puts its reading beside a shared note, never in its place."}, {"title": "What the receiver can do", "text": "Compare with their writing, pick the right reading, go back to ink, type instead, send a drawing as is, correct a shared reading, and choose when to convert."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "People check the reading against their own writing before anything is sent." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Unclear words are asked about, and readings are labeled as the agent's." },
      ],
      related: [
        { id: "voice-input", name: "Voice Input" },
        { id: "visual-input", name: "Visual Input" },
        { id: "open-input", name: "Open Input" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Handwriting becomes text to check; the ink stays beside it -->
<form>
  <label for="msg" class="sr-only">Message Atlas</label>
  <textarea id="msg">Plan the launch email for Dana, ship by 1/12.</textarea>
  <div role="group" aria-label="Check a date: is 1/12 1 December or 12 January?">
    <button type="button">1 December</button> <button type="button">12 January</button>
  </div>
  <button type="button" aria-expanded="false" aria-controls="ink">Compare with your writing</button>
  <div id="ink" hidden><img src="ink.png" alt="Your handwriting: Plan the launch email for Dana, ship by 1/12" /></div>
  <button type="submit">Send</button>
</form>`,
      },
    },
  },
  "gesture-input": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people point with a gesture, like selecting part of an answer to ask about it or swiping to quote or hide, with a button for every gesture and nothing sent or deleted by a swipe.",
      solves: [
        "Pointing is often quicker than describing: \"this line\", \"that part\". ChatGPT turns selected text into an \"Ask ChatGPT\" chip above the box, Claude's desktop app offers Reply on a selection, and Android's Circle to Search lets people circle what they mean. But gestures are invisible until someone shows them, easy to trigger by accident, and impossible for some people to make. A swipe that sends or deletes can't be taken back, and in a shared space a gesture that changes things for everyone surprises them.",
        "Gesture Input lets people select part of an answer and ask about it; the part shows as a quote above the box, and can be removed. On touch, a swipe right quotes a message and a swipe left hides a suggestion, with Undo. A swipe never sends or deletes. Every gesture has a button that does the same, and a short tip says once which gestures exist. In a shared channel, a gesture changes only the person's own view.",
      ],
      steps: [
        { n: "01", title: "Point at a part", text: "Selecting text offers Ask about this and Copy." },
        { n: "02", title: "Show what was picked", text: "The quoted part sits above the box, and can be removed." },
        { n: "03", title: "Keep swipes light", text: "A swipe only quotes or hides; it never sends or deletes, and hiding has Undo." },
        { n: "04", title: "A button for every gesture", text: "The same action is one tap away for anyone who can't swipe or select." },
        { n: "05", title: "Change only your own view", text: "In a shared space, a gesture hides things for you, not for everyone." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person points at what they mean, and sees what was picked before sending." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, a gesture changes only the person's own view." },
      ],
      spec: [{"t": "When "}, {"t": "someone selects, swipes or points at part of the conversation", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "shows what was picked and offers to ask about it, quote it or hide it, with a button for each", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person making the gesture, and no one else", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to ask, remove the quote, undo a hide, or use the button instead", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone selects text in an answer", "They swipe a message or a suggestion on touch", "They hide something in a shared channel"]}, {"title": "What the agent does", "text": "It offers Ask about this on a selection, quotes the part above the box, quotes or hides on a swipe with Undo, never sends or deletes on a gesture, and keeps a button for each."}, {"title": "What the receiver can do", "text": "Ask about a part, copy it, remove the quote, undo a hide, show a hidden reply again, and turn each gesture and its tips on or off."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Gestures only point, quote or hide; nothing is sent or deleted without a deliberate tap." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "What was picked is shown, and every gesture has a visible button." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "handwriting-input", name: "Handwriting Input" },
        { id: "nudges", name: "Nudges" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- A selection offers Ask about this; the part is quoted above the box -->
<div role="toolbar" aria-label="Selected text">
  <span>“due Tuesday, owned by Priya”</span>
  <button type="button">Ask about this</button>
  <button type="button">Copy</button>
</div>
<li>The EU payments fix is due Tuesday, owned by Priya.
  <button type="button" aria-label="Quote: The EU payments fix is due Tuesday, owned by Priya.">❝</button>
</li>
<form>
  <div><span class="sr-only">Quoting: </span>The EU payments fix is due Tuesday, owned by Priya.
    <button type="button" aria-label="Remove quote">✕</button></div>
  <label for="msg" class="sr-only">Ask about the quote</label>
  <textarea id="msg"></textarea>
</form>`,
      },
    },
  },
  "structured-input": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "When a request is missing details, asks only for those, as labeled choices with Other and a way to answer in words, fills in what it knows, and shows the answers back before it starts.",
      solves: [
        "Many requests are missing something the agent needs: who it's for, when, what to include. Asking in open text takes several rounds, and guessing gets it wrong. Claude Code's AskUserQuestion shows each question with choices, one or several, and suggests adding Other; Codex asks structured questions in Plan mode; ChatGPT's deep research may ask clarifying questions and shows a plan to edit before it starts. Done badly, a form asks for things the agent already knows, hides what's optional, flags errors only at the end, or starts work the moment it's filled.",
        "Structured Input asks only what's missing, as labeled questions with choices, Other for anything else, and a way to answer in words instead. What the agent already knows is filled in, and says where it came from. A missing answer is pointed out right beside its question. The answers are shown back, with what the agent will do, and nothing starts until the person says so. In a shared channel, each detail goes to the person who owns it, and the agent waits rather than guessing.",
      ],
      steps: [
        { n: "01", title: "Ask only what's missing", text: "No questions about things the agent already knows." },
        { n: "02", title: "Offer choices, and Other", text: "Labeled options, one or several, with Other and a way to answer in words." },
        { n: "03", title: "Fill in what's known", text: "Prefilled answers say where they came from, and can be changed." },
        { n: "04", title: "Point at what's missing", text: "An unanswered question is marked beside it, not only at the end." },
        { n: "05", title: "Show the answers first", text: "Say what the agent will do with them, and wait to start." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person answers a few clear questions and sees the result before work starts." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, each detail goes to the person who owns it, and the agent waits for them." },
      ],
      spec: [{"t": "When "}, {"t": "a request is missing details the agent needs", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "asks only for those, as labeled choices with Other, and shows the answers back before starting", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, or each owner in a shared channel", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to pick or type answers, review them, and start or change them", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request leaves out details the agent needs", "Before the agent starts work that's hard to redo", "A task needs details from several people"]}, {"title": "What the agent does", "text": "It asks only what's missing, with choices and Other, fills in what it knows with the source, marks any missing answer beside its question, shows the answers back, and starts only when told."}, {"title": "What the receiver can do", "text": "Pick choices, type Other, answer in words instead, go back, change answers before starting, remind owners in a channel, and choose how questions are asked."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each question is labeled, and the answers are shown back with what the agent will do." },
        { role: "Also supports", name: "Control", slug: "control", why: "People can answer in words, change answers, and decide when work starts." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "madlibs", name: "Madlibs" },
        { id: "templates", name: "Templates" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Only the missing details, as labeled choices with Other; errors sit beside the question -->
<form novalidate>
  <fieldset aria-describedby="aud-err">
    <legend>Who gets it?</legend>
    <label><input type="radio" name="aud" value="all" /> All customers</label>
    <label><input type="radio" name="aud" value="trial" /> Trial users</label>
    <label><input type="radio" name="aud" value="other" /> Other…</label>
    <p id="aud-err">Pick who gets the email.</p>
  </fieldset>
  <fieldset>
    <legend>When does it go out?</legend>
    <p>Filled in from the launch plan: the Starter launch is Thu 10 Dec.</p>
    <label><input type="radio" name="date" value="thu" checked /> Thu 10 Dec</label>
  </fieldset>
  <button type="button">Answer in words instead</button>
  <button type="submit">Continue</button>
</form>`,
      },
    },
  },
  "suggestions": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Offers a few next steps under an answer and in the box: a prompt fills the box to edit, an action says what it will do and asks first, and nothing is sent or done on its own.",
      solves: [
        "After an answer, the next step is often clear: compare it, dig into one part, or act on it. Claude Code guesses your next prompt and shows it in grey in the empty box, where Tab puts it in to edit; ChatGPT ends many answers with “Want me to…?” and can show follow-up suggestions; the Codex app offers the next step as a button, like Create PR. Done badly, suggestions run the moment they're tapped or when Enter is pressed by habit, don't say whether they send something or change something, repeat after they've been used, end every answer with a teaser, or keep coming back after they're turned off.",
        "Suggestions offers up to three next steps, taken from the answer they sit under and set apart from it. A prompt fills the box to edit, and is sent only when the person presses Send. An action says what it will do and who it reaches, asks first, and can be undone. A used suggestion goes away, and the row can be hidden. The grey suggestion in the box takes Tab or a Use it button, never Enter. Turning suggestions off turns them off. In a shared channel, only the person who asked sees them.",
      ],
      steps: [
        { n: "01", title: "Take them from the answer", text: "Up to three next steps, from what was just said, set apart from it." },
        { n: "02", title: "Say what each one does", text: "A prompt fills the box; an action is marked, and asks first." },
        { n: "03", title: "Never send on its own", text: "A filled prompt waits for Send; the grey suggestion takes Tab or Use it, not Enter." },
        { n: "04", title: "Show what an action will do", text: "What changes and who is notified, with Undo after." },
        { n: "05", title: "Go away when done with", text: "Used ones disappear, the row can be hidden, and off means off." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees a few next steps from the answer, and chooses one or ignores them." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, only the person who asked sees the next steps, and anything posted asks first." },
      ],
      spec: [{"t": "When "}, {"t": "an answer leaves a clear next step", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers up to three next steps: prompts that fill the box and actions that ask first", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person who asked, and no one else", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, the box, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to pick one, edit it, confirm or cancel an action, undo, or hide them", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["An answer leaves a clear next step", "The box is empty after an answer", "Someone asks the agent in a shared channel"]}, {"title": "What the agent does", "text": "It offers up to three next steps from the answer, marks which fill the box and which act, shows what an action will do and who it reaches before running it, removes used ones, and never sends or acts on its own."}, {"title": "What the receiver can do", "text": "Pick a next step, edit what it put in the box, confirm or cancel an action, undo it, use or ignore the grey suggestion, hide the row, and turn each kind of suggestion off."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing is sent or done until the person presses Send or confirms, and off means off." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each next step says whether it fills the box or acts, and what an action will change." },
      ],
      related: [
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "proactive-suggestions", name: "Proactive Suggestions" },
        { id: "open-input", name: "Open Input" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Next steps from this answer: a prompt fills the box; an action asks first -->
<section aria-labelledby="next-h">
  <h4 id="next-h">Next steps from this answer</h4>
  <button type="button">Compare with the Pro launch <span>Fills the box</span></button>
  <button type="button">Create an issue for the export bug <span>Asks first</span></button>
  <button type="button">Hide</button>
</section>
<form>
  <label for="box" class="sr-only">Message Atlas</label>
  <!-- the grey suggestion: Tab or "Use it" puts it in the box; Enter never sends it -->
  <textarea id="box" placeholder="Which customers reported the export bug?" aria-describedby="box-hint"></textarea>
  <p id="box-hint">Suggested: press Tab or <button type="button">Use it</button> to put it in the box.</p>
  <button type="submit" aria-label="Send" disabled>Send</button>
</form>`,
      },
    },
  },
  "madlibs": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Writes a request as one sentence with a few blanks, each with choices and room for your own words, and shows the whole request before it's sent.",
      solves: [
        "Some requests come back again and again with only a few words changed: a weekly update for a different team, a summary of a different file. Claude Code's custom commands take arguments, with a hint showing what each one is; Codex's custom prompts fill numbered and named placeholders; ChatGPT has no saved prompts with blanks, and people ask for them on the forum. Done badly, blanks don't say what they take, allow only fixed choices, fill something in silently, send a request with a blank still empty, or lock the person into the template.",
        "Madlibs writes the request as one natural sentence with up to three blanks. Each blank says what it takes, offers a few choices, and always takes your own words. A blank the agent can tell from context is filled in and says where from. The whole request is shown under the sentence, and Send points out any blank still empty. Edit as text turns it into plain text at any time. A sentence pinned in a shared channel doesn't change for others when someone fills it in.",
      ],
      steps: [
        { n: "01", title: "One sentence, a few blanks", text: "Up to three, in a sentence that reads naturally." },
        { n: "02", title: "Say what each blank takes", text: "An empty blank shows what goes there, like “who it's for”." },
        { n: "03", title: "Choices, and your own words", text: "A few options for each blank, and a field for anything else." },
        { n: "04", title: "Show the whole request", text: "What will be sent, with any empty blank pointed out before sending." },
        { n: "05", title: "Let it become plain text", text: "Edit as text is always there, for anything the sentence can't say." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person fills in a few blanks and sees the whole request before sending." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A sentence pinned in a channel is shared; what each person fills in stays with them." },
      ],
      spec: [{"t": "When "}, {"t": "someone makes a request that follows a familiar shape", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers it as one sentence with a few blanks, each with choices and room for their own words, and shows the whole request before sending", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person filling it in", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to fill each blank, change what was filled in, edit it as text, or send it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request comes back often with only a few words changed", "Someone picks a pinned or saved request", "A team shares a request in a channel"]}, {"title": "What the agent does", "text": "It shows the request as one sentence with up to three blanks, says what each takes, offers choices and room for your own words, fills in what it can tell from context and says where from, shows the whole request, and points out any empty blank before sending."}, {"title": "What the receiver can do", "text": "Fill each blank from the choices or in their own words, change a filled-in blank, edit the whole request as text, go back to the blanks, send it, and choose whether blanks start with their last answers."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each blank says what it takes, and the whole request is shown before it's sent." },
        { role: "Also supports", name: "Control", slug: "control", why: "Every blank takes your own words, and the sentence can become plain text at any time." },
      ],
      related: [
        { id: "structured-input", name: "Structured Input" },
        { id: "templates", name: "Templates" },
        { id: "prompt-enhancer", name: "Prompt Enhancer" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- One sentence with blanks; each says what it takes; the whole request shows before Send -->
<form novalidate>
  <p>
    Write a
    <button type="button" aria-expanded="false" aria-label="how it sounds: empty">how it sounds</button>
    update for
    <button type="button" aria-expanded="false" aria-label="who it's for: empty">who it's for</button>
    about
    <button type="button" aria-expanded="false" aria-label="what it covers: this week's launch progress">this week's launch progress</button>.
  </p>
  <p>Filled in from #launch. Change it if it's wrong.</p>
  <p>You'll send: Write a [how it sounds] update for [who it's for] about this week's launch progress.</p>
  <button type="button">Edit as text</button>
  <button type="submit">Send</button>
</form>`,
      },
    },
  },
  "prompt-enhancer": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Offers a clearer version of a short request, beside the original, with each addition and where it came from; it goes in the box to edit, never out on its own, and Undo brings yours back.",
      solves: [
        "Short requests leave out what the agent needs: who it's for, what's true right now, how long. Anthropic's Console has a prompt improver that rewrites a prompt in steps you can watch; DALL·E 3 rewrote every image prompt before drawing, by default, and a study found people didn't know; people ask ChatGPT and Cursor for an Improve button beside Send. Done badly, the rewrite happens silently, replaces what the person wrote, adds details nobody can check, or sends the new version straight away.",
        "Prompt Enhancer offers to improve a short request, and never rewrites one silently. It shows the person's version and the improved one side by side. Each addition says where it came from, a guess is marked as a guess, and any addition can be left out. Use this puts the improved version in the box to edit, and nothing is sent until the person presses Send; Undo brings theirs back. In a shared channel, the improved version is only for the person writing, until they post.",
      ],
      steps: [
        { n: "01", title: "Offer, don't rewrite", text: "An Improve button beside a short request; nothing changes unless it's used." },
        { n: "02", title: "Show both versions", text: "Yours and the improved one, side by side." },
        { n: "03", title: "Say where each addition came from", text: "Mark guesses as guesses, and let each one be left out." },
        { n: "04", title: "Into the box, not out", text: "Use this fills the box to edit; Send is still the person's." },
        { n: "05", title: "Keep yours one step away", text: "Keep mine, or Undo after using it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees a clearer version beside theirs, and chooses which to send." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, the improved version is only for the person writing; others see only what they post." },
      ],
      spec: [{"t": "When "}, {"t": "someone writes a short or unclear request", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers a clearer version beside theirs, with each addition and where it came from", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person writing, and no one else", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the box, chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to use it, leave out parts, keep their own, or undo", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone writes a short request", "A request leaves out details the agent could add", "Someone is about to post a request in a shared channel"]}, {"title": "What the agent does", "text": "It offers to improve the request, shows both versions, lists each addition with its source and marks guesses, puts the chosen version in the box to edit, and never rewrites or sends on its own."}, {"title": "What the receiver can do", "text": "Open the improved version, leave out any addition, use it, edit it in the box, keep their own, undo, post either version in a channel, and turn offers or workspace details off."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing changes or is sent without the person choosing it, and theirs is one step away." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each addition says where it came from, and guesses are marked." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "madlibs", name: "Madlibs" },
        { id: "structured-input", name: "Structured Input" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Offer, don't rewrite: both versions side by side; each addition with its source; into the box, not out -->
<section aria-labelledby="pe-h" tabindex="-1">
  <h4 id="pe-h">A clearer version of your request</h4>
  <div><span>Yours</span><p>email about the export bug</p></div>
  <div><span>Improved</span><p>Write an email to the six customers who reported the CSV export bug…</p></div>
  <fieldset>
    <legend>What I added</legend>
    <label><input type="checkbox" checked /> Send it to the six customers who reported it
      <small>From the six reports in #support</small></label>
    <label><input type="checkbox" checked /> Friendly, under 120 words <small>Not from your workspace, so check it</small></label>
  </fieldset>
  <p>Use this puts it in the box to edit. Nothing is sent until you press Send.</p>
  <button type="button">Use this</button>
  <button type="button">Keep mine</button>
</section>`,
      },
    },
  },
  "modes": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people choose how the assistant answers, from quick to thorough, with what each costs in time and usage; every answer says which mode gave it, and Auto says what it picked and why.",
      solves: [
        "The same question can need a quick answer or a careful one. Claude puts Effort under the model menu, from Low to Max, with one line on the trade-off and Max flagged as 4× or more usage; ChatGPT has a Chat and Work switch and a Thinking effort slider; Codex sets reasoning effort everywhere and keeps a separate Plan mode. Done badly, modes are named for the machine (low, xhigh), hide what they cost, change answers already given, or switch on their own without saying so.",
        "Modes offers a few choices named for what you get, each with how long it takes and what it uses. The current mode sits on the box, and a change applies to the next message only. Every answer says which mode gave it, how long it took and what it read. Auto picks for each message and says which and why, and any answer can be asked again in a deeper mode, keeping the first. In a shared channel each person's mode is their own.",
      ],
      steps: [
        { n: "01", title: "Name modes for what you get", text: "Quick, Balanced, Thorough, each with its time and usage." },
        { n: "02", title: "Show the mode on the box", text: "A change applies to the next message, not to answers already given." },
        { n: "03", title: "Label every answer", text: "Which mode gave it, how long it took, and what it read." },
        { n: "04", title: "Auto says what it picked", text: "And why, with a way to use another mode instead." },
        { n: "05", title: "Ask again in another mode", text: "The new answer goes below; the first one is kept." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person picks how the agent answers, and sees which mode gave each answer." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel each person's mode is their own, and each answer says whose mode gave it." },
      ],
      spec: [{"t": "When "}, {"t": "someone is about to ask, or wants a quicker or deeper answer", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers a few modes with their time and usage, and labels each answer with the mode that gave it", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the box, chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to pick a mode, use Auto, or ask again in another", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone is about to send a message", "An answer was quicker or shallower than they needed", "Someone asks the agent in a shared channel"]}, {"title": "What the agent does", "text": "It shows the current mode on the box, offers modes with their time and usage, applies a change to the next message only, labels each answer with its mode, time and sources, says what Auto picked and why, and never changes an answer already given."}, {"title": "What the receiver can do", "text": "Pick a mode, turn Auto on or off, ask again in a deeper mode and keep both answers, use another mode instead of Auto's pick, and set the mode new conversations start in."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "The person picks how the agent answers, and a change never touches answers already given." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each mode says what it costs, and each answer says which mode gave it." },
      ],
      related: [
        { id: "model-selection", name: "Model Selection" },
        { id: "parameters", name: "Parameters" },
        { id: "prompt-enhancer", name: "Prompt Enhancer" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Modes named for what you get, with their cost; the change applies to the next message; each answer labelled -->
<fieldset>
  <legend>How should Atlas answer?</legend>
  <p>Applies to your next message. Answers already given keep their mode.</p>
  <label><input type="radio" name="mode" value="quick" /> Quick
    <small>A short answer from what Atlas already knows. A few seconds · Uses the least</small></label>
  <label><input type="radio" name="mode" value="balanced" checked /> Balanced (Recommended)
    <small>Checks the three contracts, then answers. About 20 seconds</small></label>
  <label><input type="radio" name="mode" value="thorough" /> Thorough
    <small>Reads every contract and ticket. 1 to 2 minutes · About 3× more of your plan</small></label>
  <label><input type="radio" name="mode" value="auto" /> Auto
    <small>Atlas picks for each message, and says which and why.</small></label>
</fieldset>

<article aria-label="Balanced answer">
  <p>Renew Northwind and Fabrikam…</p>
  <p><span>Balanced</span> · 21 s · 3 sources read</p>
  <button type="button">Ask again in Thorough</button>
</article>`,
      },
    },
  },
  "voice-and-tone": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Sets the voice of what the agent writes for you to send, from a team voice with rules to your own; every draft says which voice and rules shaped it, and switching voice changes that draft only.",
      solves: [
        "What an agent writes for you goes out under your name or your team's, so it has to sound right every time without restating it. ChatGPT has a Base style and tone menu and a switch to reference your writing style from your chats, files and apps; Claude has styles, including custom ones made from writing samples; Codex follows the writing rules in a repository's AGENTS.md. Done badly, the voice is invisible: nobody can tell which rules shaped a draft, who set them, or what was read to learn “your” voice.",
        "Voice & Tone offers a few named voices, each with a sample sentence. A team voice comes with its rules and says who set them; your own voice learns only from emails you pick, and nothing else. Every draft says which voice wrote it and can show what each rule changed. Another voice rewrites that draft only, and your default stays. In a team channel the team voice applies, and the post says who set it.",
      ],
      steps: [
        { n: "01", title: "Name voices, with a sample", text: "Team voice, My voice, Formal, Plain and short." },
        { n: "02", title: "Say who set the rules", text: "A team voice lists its rules and who can change them." },
        { n: "03", title: "Label every draft", text: "Which voice wrote it, and what each rule changed." },
        { n: "04", title: "Switch for this draft only", text: "Another voice rewrites the draft; the default stays." },
        { n: "05", title: "Learn only from what's picked", text: "My voice reads the emails chosen, and nothing else." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person picks the voice of what the agent writes for them, and sees which voice shaped each draft." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a team channel the team voice applies, and each post says who set it." },
      ],
      spec: [{"t": "When "}, {"t": "the agent writes something for a person to send or post", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "writes it in a named voice and says which voice and rules shaped it", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person sending it, and the people who'll read it", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to send it, try another voice, or change their default", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["The agent drafts an email, post or note for someone to send", "Someone posts a draft in a team channel", "Someone sets the voice things they send start in"]}, {"title": "What the agent does", "text": "It writes in the default voice, labels the draft with that voice and who set it, shows what each team rule changed, rewrites only that draft when another voice is picked, uses the team voice in team channels, and learns My voice only from the emails picked."}, {"title": "What the receiver can do", "text": "Send the draft, see what the rules changed, try another voice for this draft, pick the voice for a post, set their default voice, and choose which emails My voice learns from, or turn it off."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each draft says which voice wrote it, who set it, and what its rules changed." },
        { role: "Also supports", name: "Control", slug: "control", why: "Switching voice changes one draft, and My voice learns only from what the person picks." },
      ],
      related: [
        { id: "personality", name: "Personality" },
        { id: "preset-styles", name: "Preset Styles" },
        { id: "modes", name: "Modes" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- A draft labelled with its voice and who set it; what each rule changed; another voice for this draft only -->
<section aria-labelledby="vt-h" tabindex="-1">
  <h4 id="vt-h">Email to 6 customers</h4>
  <p><span>Team voice</span> Set for the workspace by Priya Shah, Marketing</p>
  <p>Your files are safe. We fixed the bug that cut CSV exports short…</p>
  <details>
    <summary>What Team voice changed (4)</summary>
    <ul>
      <li>Changed “users” to “customers” twice <small>Rule: Say “customers”, not “users”</small></li>
      <li>Removed 2 exclamation marks <small>Rule: No exclamation marks</small></li>
    </ul>
  </details>
  <div role="group" aria-label="Voice for this draft">
    <button type="button" aria-pressed="true">Team voice</button>
    <button type="button" aria-pressed="false">My voice</button>
    <button type="button" aria-pressed="false">Formal</button>
  </div>
  <p>Changes this draft only. Things you send still start in Team voice.</p>
  <button type="button">Send to 6 customers</button>
</section>`,
      },
    },
  },
  "preset-styles": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Offers reusable visual styles, each shown as a picture before anything is made; a reference image gives its style only, every result says which style made it, and a project can lock a style.",
      solves: [
        "A style name like “editorial” or “brand” means little until you see it, and a look that drifts makes a set of images feel unrelated. ChatGPT's Images page opens on Templates, a grid of pictures showing each look; Claude's + menu has Design system, which what it builds then follows. Done badly, styles are words with no picture, a reference image copies its people or logo, a new style overwrites the image you had, or a team's look is broken by whoever made the last image.",
        "Preset Styles shows each style as a picture, with one line on its look, before anything is made. A reference image gives its style only, and says what it took and what it left out. Every result says which style made it; another style makes a new version and keeps the first. A project can lock a style and say who did; an image in another style gets a version in the locked one rather than breaking the set.",
      ],
      steps: [
        { n: "01", title: "Show the style, not just its name", text: "A picture of each look, with one line on it." },
        { n: "02", title: "Take only the style from a reference", text: "Say what it took, and leave out people and logos." },
        { n: "03", title: "Label every result", text: "Which style made it, and where that style came from." },
        { n: "04", title: "Another style, another version", text: "The first one is kept." },
        { n: "05", title: "Lock a style for a project", text: "Say who locked it; make a version in it rather than break the set." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person picks a style by its picture, and sees which style made each result." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared project can lock a style; everyone sees who locked it, and images added come in that style." },
      ],
      spec: [{"t": "When "}, {"t": "someone is about to make an image or other visual", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers styles as pictures, and labels each result with the style that made it", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person making it, and the people sharing the project", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared board and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to pick a style, add a reference, or try another and keep both", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone asks for an image or visual", "Someone adds a reference image", "Someone adds an image to a project with a locked style"]}, {"title": "What the agent does", "text": "It shows each style as a picture, takes only the style from a reference and says what it left out, labels each result with its style, makes a new version for another style and keeps the first, and makes a version in a project's locked style rather than break the set."}, {"title": "What the receiver can do", "text": "Pick a style, add or remove a reference image, try another style and keep both, add to a shared board, set the style new images start in, and choose whether reference styles are saved."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each style is shown before it's used, and each result says which style made it." },
        { role: "Also supports", name: "Control", slug: "control", why: "Another style never overwrites a result, and a reference gives only its style." },
      ],
      related: [
        { id: "voice-and-tone", name: "Voice & Tone" },
        { id: "variations", name: "Variations" },
        { id: "inpainting", name: "Inpainting" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Styles as pictures; a reference gives its style only; each result labelled; another style keeps the first -->
<div role="radiogroup" aria-label="Style">
  <button type="button" role="radio" aria-checked="true">
    <img src="brand.png" alt="Brand: our blue and orange, rounded shapes" /> Brand
  </button>
  <button type="button" role="radio" aria-checked="false">
    <img src="flat.png" alt="Flat illustration: bold shapes, no shading" /> Flat illustration
  </button>
</div>
<p>cafe-poster.jpg · Took its style: muted greens and cream, paper grain, wide margins.
  Left out: the two people in it and the café's logo.</p>

<article aria-label="Version 2, Hand-drawn">
  <img src="banner-v2.png" alt="Launch banner, hand-drawn" />
  <p><span>Hand-drawn</span> Version 2 · The earlier version is kept above.</p>
</article>`,
      },
    },
  },
  "attachments": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people attach files for the task at hand, and says what was read from each, all, part or nothing and why; answers say which file and page each point came from, and a removed file isn't used again.",
      solves: [
        "Attaching a file feels like handing it over whole, but an assistant may read only part of it: one sheet of a spreadsheet, the first pages of a long PDF, or nothing at all from a scan with no text. ChatGPT's + menu has Add photos & files, Add from library and Add browser tabs; Claude's has Upload or add files; Codex brings in workspace files with @. Done badly, an answer sounds complete while a file went unread, nobody can tell which file a claim came from, a removed file still shapes later answers, and a file posted in a channel reaches people the poster didn't think of.",
        "Attachments shows each file by name, type and size, with Remove, and says what was read: all of it, part of it, or nothing and why, with a way to read the rest. Before sending, it says what it will use. The answer says which file and page each point came from, and names any file it didn't read. A removed file isn't used again. Posting a file in a channel first says who can open it, guests included, and offers to post without it.",
      ],
      steps: [
        { n: "01", title: "Show each file, with Remove", text: "Its name, type and size." },
        { n: "02", title: "Say what was read", text: "All, part, or nothing and why, with a way to read the rest." },
        { n: "03", title: "Point to the file and page", text: "Every point in the answer says where it came from." },
        { n: "04", title: "Name what wasn't read", text: "So the answer never sounds more complete than it is." },
        { n: "05", title: "Say who can open a posted file", text: "Before it goes into a channel, guests included." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees what was read from each file, and where each point in the answer came from." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "Before a file is posted in a channel, the poster sees who can open it, and can post without it." },
      ],
      spec: [{"t": "When "}, {"t": "someone attaches files to a request", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "says what it read from each file, and which file and page each point came from", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, and anyone who can open a posted file", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "the box, chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to read the rest, remove a file, or post with or without it", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone attaches a file to a request", "A file can be read only in part, or not at all", "Someone posts a file in a shared channel"]}, {"title": "What the agent does", "text": "It shows each file with what was read and why, offers to read the rest, says what it will use before sending, cites the file and page for each point, names files it didn't read, stops using a removed file, and says who can open a file before it's posted."}, {"title": "What the receiver can do", "text": "Remove a file, read the rest of one, send, follow each point to its file and page, post with or without the file, and choose how long files are kept and whether scans are read automatically."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each file says what was read, and each point says which file and page it came from." },
        { role: "Also supports", name: "Control", slug: "control", why: "Files can be removed, read in full, or kept out of a channel." },
      ],
      related: [
        { id: "visual-input", name: "Visual Input" },
        { id: "connectors", name: "Connectors" },
        { id: "knowledge-bases", name: "Knowledge Bases" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Each file with what was read; the answer cites file and page; unread files named -->
<ul aria-label="Attached files">
  <li>Northwind-2026-draft.pdf · PDF · 16 pages · Read all 16 pages
    <button type="button" aria-label="Remove Northwind-2026-draft.pdf">×</button></li>
  <li>pricing.xlsx · Spreadsheet · 3 sheets · Read 1 of 3 sheets: Renewal.
    <button type="button">Read all sheets</button>
    <button type="button" aria-label="Remove pricing.xlsx">×</button></li>
  <li>signed-addendum.pdf · Couldn't read: it's a scan with no text in it.
    <button type="button">Read it as images</button></li>
</ul>
<p>Atlas will use 4 files: 2 in full, 1 in part, 1 not read.</p>

<section aria-label="Atlas's answer">
  <p>The notice period doubles, from 30 to 60 days.
    <span>Northwind-2025.pdf · p. 9</span> <span>Northwind-2026-draft.pdf · p. 10</span></p>
  <p>signed-addendum.pdf wasn't read, so nothing in it is here.</p>
</section>`,
      },
    },
  },
  "connectors": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Connects approved services so the agent can read current information; each answer says where it looked and what it couldn't search, each connection reaches only what's picked, and a private source asks its owner before sharing.",
      solves: [
        "Connected services let an assistant answer from today's email, chat and files instead of guessing. Claude's connector pages say what each can do, which host it can send data to and whether sign-in is required, and split read-only tools from write and delete ones; ChatGPT's + menu offers connected apps such as Gmail. Done badly, an expired sign-in is skipped silently and the answer sounds complete, a connection reaches a whole Drive when one folder was meant, and in a shared channel the agent quotes one person's private email to everyone.",
        "Connectors makes each answer say where it looked, and names any service it couldn't search and why, with Reconnect and search. Each point says which service it came from. Each connection reaches only the folders, labels and channels picked, and says what it can't see; connections are read only. In a shared channel, when the answer sits in one person's private source, the agent asks that person first and shares only the line they approve.",
      ],
      steps: [
        { n: "01", title: "Say where it looked", text: "Each service searched, with the scope it reached." },
        { n: "02", title: "Name what it couldn't search", text: "An expired sign-in or a service turned off, with Reconnect." },
        { n: "03", title: "Point to the source", text: "Each point says which service and item it came from." },
        { n: "04", title: "Reach only what's picked", text: "Folders, labels and channels, and say what's out of reach." },
        { n: "05", title: "Ask the owner before sharing", text: "A private source stays private until its owner says otherwise." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees where the agent looked, what it couldn't search, and what each connection can reach." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, an answer from one person's private source waits for that person to share it." },
      ],
      spec: [{"t": "When "}, {"t": "someone asks about information held in a connected service", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "searches only the connected scope, and says where it looked and what it couldn't search", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, and the owner of any private source", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to reconnect, change the scope, or share or keep a private line", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone asks about something held in a connected service", "A connection's sign-in has expired or it's turned off", "Someone in a channel asks about something in another person's private source"]}, {"title": "What the agent does", "text": "It says which services it will search, searches only the picked folders, labels and channels, cites the service and item for each point, names any service it couldn't search with a way to reconnect, stays read only, and asks a private source's owner before sharing anything from it."}, {"title": "What the receiver can do", "text": "Reconnect and search, turn a connection on or off, pick which folders it reaches, follow each point to its source, and, as the owner, share one line or keep it private."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Each connection reaches only what's picked, and a private source is shared only by its owner." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each answer says where it looked, and what it couldn't search." },
      ],
      related: [
        { id: "attachments", name: "Attachments" },
        { id: "mcp-connectors", name: "MCP Connectors" },
        { id: "knowledge-bases", name: "Knowledge Bases" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Each point with its source; where it looked, and what it couldn't search, with Reconnect -->
<section aria-label="Atlas's answer">
  <p>Dana at Northwind offered 5% off for a two-year term.
    <span>Gmail · Email from Dana Ito, 3 Dec</span></p>
  <p>This may be missing what's in Google Drive.</p>
  <ul aria-label="Looked in">
    <li>✓ Gmail · Vendors label</li>
    <li>✓ Slack · #vendors and #legal</li>
    <li>! Google Drive · Not searched: the sign-in expired
      <button type="button">Reconnect and search</button></li>
  </ul>
</section>

<fieldset>
  <legend>Drive folders Atlas can read</legend>
  <label><input type="checkbox" checked /> Vendors</label>
  <label><input type="checkbox" checked /> Contracts</label>
  <label><input type="checkbox" /> HR</label>
  <p>Atlas can't see HR, Finance, or anything else in your Drive.</p>
</fieldset>`,
      },
    },
  },
  "mcp-connectors": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets connected tools act as well as read: anything that changes or sends shows the tool, its inputs and its effect, and waits to be run, edited or skipped; each tool can be allowed, need approval or be blocked.",
      solves: [
        "Once an assistant can act through connected tools, a request like “move the call and tell Dana” turns into calendar changes and emails sent in your name. Claude's connector pages split each server's tools into read-only and write or delete, and set each to Always allow, Needs approval, Always ask or Blocked; they also say which host each connector can send data to. Done badly, actions run before anyone sees them, an approval hides what will actually be sent, a blocked tool is worked around another way, nobody knows what can be undone, and in a shared channel anyone can make the agent act with someone else's account.",
        "MCP Connectors lets reading run on its own and say so. Anything that changes or sends shows the tool, its inputs, its effect, where data goes and whether it can be undone, and waits to be run, edited or skipped, one action at a time. A blocked tool says it's blocked rather than finding another way. After an action runs, it offers Undo where it can and says plainly where it can't. In a shared channel the approval goes privately to the person whose account would act.",
      ],
      steps: [
        { n: "01", title: "Let reading run, and say so", text: "Read-only tools run on their own, named in the reply." },
        { n: "02", title: "Show the action before it runs", text: "The tool, its inputs, its effect, and where data goes." },
        { n: "03", title: "Run, edit or skip each one", text: "One approval per action, not one for the whole plan." },
        { n: "04", title: "Say what can be undone", text: "Move it back; an email can't be unsent." },
        { n: "05", title: "Ask the account's owner", text: "In a channel, only the person whose account acts can approve." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sees each action before it runs, and approves, edits or skips it." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel, an action with someone's account waits for that person, whoever asked." },
      ],
      spec: [{"t": "When "}, {"t": "a request needs a connected tool to change or send something", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "shows the tool, its inputs, its effect and whether it can be undone, and waits", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person whose account would act", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to run, edit or skip it, undo it, or change what each tool may do", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["A request needs a tool that changes or sends something", "A tool the request needs is blocked", "Someone in a channel asks for an action with another person's account"]}, {"title": "What the agent does", "text": "It runs read-only tools and names them, previews each change or send with its inputs, effect, data destination and undo, waits for each approval, never works around a blocked tool, offers Undo where it can, and sends approvals to the account's owner."}, {"title": "What the receiver can do", "text": "Run, edit or skip each action, undo one that can be undone, approve or decline an action asked for by someone else, and set each tool to Always allow, Needs approval or Blocked."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Nothing changes or sends until its own approval, and blocked means blocked." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each action shows its inputs, its effect, and whether it can be undone." },
      ],
      related: [
        { id: "connectors", name: "Connectors" },
        { id: "action-plan", name: "Action Plan" },
        { id: "chained-action", name: "Chained Action" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- One action: the tool, its inputs, its effect, where data goes, and whether it can be undone -->
<li aria-label="Calendar: Update event, needs approval">
  <h5>Calendar: Update event <span>Needs approval</span></h5>
  <dl>
    <dt>Time</dt><dd><s>Thu 9 Jan, 10:00</s> → Tue 14 Jan, 10:00</dd>
    <dt>Effect</dt><dd>Jordan Lee and Dana Ito get an updated invite.</dd>
    <dt>Undo</dt><dd>Can be moved back.</dd>
  </dl>
  <p>Sends data to mcp.calendar.example.com</p>
  <button type="button">Run</button>
  <button type="button">Skip</button>
</li>
<li aria-label="Gmail: Send email, needs approval">
  <h5>Gmail: Send email</h5>
  <dl><dt>To</dt><dd>dana.ito@northwind.example</dd><dt>Undo</dt><dd>Can't be unsent once sent.</dd></dl>
  <button type="button">Send</button> <button type="button">Edit</button> <button type="button">Skip</button>
</li>`,
      },
    },
  },
  "knowledge-bases": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Gives the agent maintained collections of approved documents to answer from; each claim cites its document, section and last update, a gap is said rather than filled in, and anyone can flag a source as out of date.",
      solves: [
        "Policy and product questions should be answered from the company's own documents, not the model's general knowledge. Claude Projects keep Instructions and Files beside the chat for every conversation in the project; ChatGPT offers Add from library and projects. Done badly, nobody can tell which documents an answer drew on, an old template is quoted as if it were current, a gap in the documents is quietly filled with a plausible guess, and in a shared channel the agent quotes someone's private notes.",
        "Knowledge Bases shows which collections an answer draws on, and lets people switch them for the next question. Each claim cites its document, section and last update, and older sources are marked. When the collections don't cover something, the agent says so and stops, or adds general knowledge only if allowed, labelled and kept apart. Anyone can flag a source as out of date to its owner, or tell the owner what's missing. In a channel, only collections everyone there can open are used.",
      ],
      steps: [
        { n: "01", title: "Show which collections answer", text: "And let people switch them for the next question." },
        { n: "02", title: "Cite the document and section", text: "With when it was last updated; mark older ones." },
        { n: "03", title: "Say what isn't covered", text: "Don't fill a gap from general knowledge without saying so." },
        { n: "04", title: "Flag sources to their owner", text: "Out of date, or missing, to whoever keeps the collection." },
        { n: "05", title: "Use only shared collections in channels", text: "Personal notes stay out of shared answers." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person picks the collections, and sees which document and section each claim came from." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel only collections everyone can open are used, and anyone can flag a source to its owner." },
      ],
      spec: [{"t": "When "}, {"t": "someone asks a question the company's documents should answer", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "answers from the chosen collections, citing document, section and last update, and names any gap", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, and each collection's owner", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to switch collections, report a gap, or flag a source as out of date", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone asks about a policy, product or process", "The collections don't cover part of the question", "Someone thinks a cited source is out of date"]}, {"title": "What the agent does", "text": "It names the collections it drew on, cites document, section and last update for each claim, marks older sources, says what isn't covered and doesn't fill it in unless allowed and labelled, passes flags and gaps to each collection's owner, and uses only shared collections in channels."}, {"title": "What the receiver can do", "text": "Switch collections for the next question, follow each claim to its document and section, tell an owner what's missing, flag a source as out of date, and choose what happens when the collections don't cover a question."}]},
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Each claim says which document, section and update it came from, and gaps are named." },
        { role: "Also supports", name: "Control", slug: "control", why: "People pick the collections, and decide whether general knowledge may fill a gap." },
      ],
      related: [
        { id: "connectors", name: "Connectors" },
        { id: "attachments", name: "Attachments" },
        { id: "citations", name: "Citations" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Which collections answered; each claim with document, section and update; the gap said out loud -->
<section aria-label="Atlas's answer">
  <p>Answered from Support policies, Product docs.</p>
  <p>Monthly plans can be refunded only within 30 days.
    <span>Refund policy §2.2 · Support policies</span> <small>Updated 2 Dec</small></p>
  <p>Refund terms must match the customer agreement in force when they bought.
    <span>Customer agreement template Clause 7 · Legal templates</span>
    <small>Updated 3 Sep, may be out of date</small></p>
  <div role="note">
    <p>Nothing in these collections says whether Starter has its own refund rule.
      I haven't filled that in from general knowledge.</p>
    <button type="button">Tell Support Ops it's missing</button>
  </div>
</section>
<div role="group" aria-label="Answer from">
  <button type="button" aria-pressed="true">Support policies</button>
  <button type="button" aria-pressed="false">Legal templates · old</button>
</div>`,
      },
    },
  },
  "model-selection": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people choose which model answers, with Auto as the default; each model says what it's for and its speed, quality and cost in words, extra cost is asked first, and two answers can be compared side by side.",
      solves: [
        "Products now offer several models at once. Claude's model menu gives each one a line on what it's for and marks one as needing usage credits; ChatGPT's starts on Latest and marks an older model as leaving on a date; Codex shares one model picker across its app, CLI and IDE. Done badly, the picker lists version numbers nobody can compare, a costly model runs without warning, nobody can tell which model wrote an answer, a model disappears without notice, and in a shared space people ask for models the workspace doesn't allow and get a silent swap.",
        "Model Selection defaults to Auto, which says which model it picked and why. Each model says what it's for and gives its speed, quality and cost in words. A model that costs extra asks first, with an estimate and a cheaper choice. Every answer names the model that wrote it, and can be compared side by side with another model's, keeping the one you want. A leaving model says when and what replaces it. In a shared space the workspace's allowed models apply, and a request for another one goes to whoever decides.",
      ],
      steps: [
        { n: "01", title: "Default to Auto, and say why", text: "Name the model Auto picked, and the reason." },
        { n: "02", title: "Describe each model in words", text: "What it's for; its speed, quality and cost." },
        { n: "03", title: "Ask before extra cost", text: "With an estimate, and a cheaper choice beside it." },
        { n: "04", title: "Compare side by side", text: "Two answers to the same question; keep one." },
        { n: "05", title: "Say when a model is leaving", text: "The date, and what the conversation moves to." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person picks a model or leaves it on Auto, and sees which model wrote each answer." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a channel the workspace's allowed models apply, and the agent says when it used a different one." },
      ],
      spec: [{"t": "When "}, {"t": "someone sends a message, or opens the model menu", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "names the model it used and why, describes each choice in words, and asks before extra cost", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to keep Auto, pick a model, compare two answers, or change the default", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone sends a message on Auto or a chosen model", "A chosen model costs extra", "A model the conversation uses is leaving", "Someone in a channel asks for a model the workspace doesn't allow"]}, {"title": "What the agent does", "text": "It names the model on every answer and, on Auto, why it picked it; describes each model's purpose, speed, quality and cost in words; asks before extra cost with an estimate; shows two answers side by side on request; says when a model leaves and what replaces it; and keeps to the workspace's allowed models in channels."}, {"title": "What the receiver can do", "text": "Keep Auto or pick a model, confirm or decline extra cost, compare and keep one of two answers, move off a leaving model, ask whoever decides to allow another model, and set the default for new conversations."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "People choose the model or leave it to Auto, and extra cost waits for a yes." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each answer names its model, and each model is described in plain words." },
      ],
      related: [
        { id: "modes", name: "Modes" },
        { id: "parameters", name: "Parameters" },
        { id: "cost-estimates", name: "Cost Estimates" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- The model menu: Auto first, each model in plain words -->
<fieldset>
  <legend>Which model answers</legend>
  <label><input type="radio" name="model" value="auto" checked> Auto
    <small>Picks a model for each message, and says which and why.</small></label>
  <label><input type="radio" name="model" value="orion"> Orion <span>Extra credits</span>
    <small>For long, hard work · Speed: Slowest · Quality: Most thorough · Cost: Uses extra credits</small></label>
  <label><input type="radio" name="model" value="vega1"> Vega 1 <span>Leaving 23 Dec</span>
    <small>The older Vega. Vega replaces it.</small></label>
</fieldset>

<!-- Every answer names its model -->
<article aria-label="Vega's answer">
  <p><span>Vega</span> Picked by Auto: a long document, but a summary · 18 s</p>
  <p>Three findings need action before launch…</p>
  <button type="button">Compare with Orion</button>
</article>`,
      },
    },
  },
  "filters": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people limit what the assistant searches, reads or returns: common filters sit as chips, the rest are grouped, each change says how the results moved, and what was left out is listed with the reason.",
      solves: [
        "Search, research and retrieval answers depend on what the assistant was allowed to look at. ChatGPT's search and deep research, Claude's research, and Codex's file and folder scope all narrow the sources before an answer is written. Done badly, filters are hidden in a settings page, nobody can tell which ones are on, a change silently reshuffles the results, a filter quietly removes the one source that mattered, an empty result just says “no results”, and a shared list looks complete when it was filtered.",
        "Filters keeps the common ones as chips above the results and groups the rest under More filters, with a count of how many are on. Each change says how the results moved. What the filters left out is one tap away, each with its reason. When nothing matches, it names the filter that removed the most and offers to remove just that one. A shared post carries the filters it used, so others can see what was left out and look without them.",
      ],
      steps: [
        { n: "01", title: "Keep common filters as chips", text: "Group the rest under More filters, with a count of those on." },
        { n: "02", title: "Say how the results moved", text: "Each change shows the count before and after." },
        { n: "03", title: "List what was left out", text: "Each source with the filter that removed it." },
        { n: "04", title: "Loosen one filter, not all", text: "When nothing matches, name the one that removed the most." },
        { n: "05", title: "Carry filters into shared posts", text: "Others see what was left out and can look without them." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sets the filters and sees what each change left in and out." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared post names its filters, and anyone can see what was left out without changing the post." },
      ],
      spec: [{"t": "When "}, {"t": "someone searches, or changes a filter", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "shows the filters in use, how the results moved, and what was left out and why", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person searching, and anyone a result is shared with", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to change a filter, remove one, see what was left out, or choose which filters show", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone searches with filters on", "A filter changes after results are shown", "Nothing matches the filters", "Filtered results are shared with others"]}, {"title": "What the agent does", "text": "It shows the filters in use in plain words, the count before and after each change, and each left-out source with its reason; when nothing matches it names the filter that removed the most; and it keeps the filters on any shared post."}, {"title": "What the receiver can do", "text": "Change or clear filters, open More filters, see what was left out, remove the one filter that emptied the results, look at a shared list without its filters, and choose which filters show as chips."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "People set each filter and can loosen one at a time." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Every change shows how the results moved and what was left out." },
      ],
      related: [
        { id: "parameters", name: "Parameters" },
        { id: "searching-filtering", name: "Searching & Filtering" },
        { id: "knowledge-bases", name: "Knowledge Bases" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Common filters as chips; the count before and after; what was left out, with reasons -->
<section aria-label="Filters">
  <div role="group" aria-label="Type">
    <button type="button" aria-pressed="true">Studies</button>
    <button type="button" aria-pressed="false">Reports</button>
    <button type="button" aria-pressed="false">News</button>
  </div>
  <button type="button" aria-expanded="false">More filters (1 on)</button>
</section>
<section aria-label="Results">
  <p><strong>3 of 8 sources</strong> · Filters: Studies · Since 2020 · With studies only: 6 → 3</p>
  <ul>…</ul>
  <button type="button" aria-expanded="true">Left out by your filters (5)</button>
  <ul>
    <li>Why some firms dropped the four-day week · Left out: news, not studies</li>
    <li>Shorter hours and burnout in nursing · Left out: from 2019, before 2020</li>
  </ul>
</section>`,
      },
    },
  },
  "parameters": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Exposes generation settings as plain-language controls for length, detail and creativity; each says what it does, a change says what the rewrite will be before it runs, and each draft is labelled with the settings that made it.",
      solves: [
        "People want more say over how an output is written without learning model settings. ChatGPT's personalization pairs a base style with plain characteristics instead of temperature; Claude offers response styles and an Effort menu; Codex shows reasoning effort as Low, Medium and High. Done badly, the controls are sliders named after model internals, nobody can tell what a setting will change until it has, two settings quietly fight each other, a rewrite replaces the draft you liked, and a good result can't be reproduced because nobody knows what made it.",
        "Parameters offers Length, Detail and Creativity in plain words, and each choice says what it does. When a setting changes, the agent says what the rewrite will be before it runs: about how many words, and what it adds or drops. Settings that pull against each other are named, with what the agent will do about it. Each draft is labelled with its settings and word count, and earlier drafts stay. A shared draft carries its settings, so others can reuse them.",
      ],
      steps: [
        { n: "01", title: "Name settings in plain words", text: "Length, Detail, Creativity, each saying what it does." },
        { n: "02", title: "Say what a change will do", text: "About how many words, and what it adds or drops, before it runs." },
        { n: "03", title: "Name settings that conflict", text: "And what the agent will do about it." },
        { n: "04", title: "Label every draft and keep it", text: "With the settings and word count that made it." },
        { n: "05", title: "Let others reuse the settings", text: "A shared draft carries what made it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person sets length, detail and creativity, and sees what each change will do before the rewrite." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "A shared draft names its settings, and anyone can start their own draft from them." },
      ],
      spec: [{"t": "When "}, {"t": "someone asks for writing, or changes how it should be written", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers length, detail and creativity in plain words and says what a change will do before rewriting", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, and anyone the draft is shared with", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to change a setting, rewrite, go back to an earlier draft, or reuse someone's settings", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone asks for a draft", "A setting changes after a draft exists", "Two settings pull against each other", "A draft is shared with others"]}, {"title": "What the agent does", "text": "It names each setting and what it does, says what a rewrite will change before it runs, names conflicting settings and how it will handle them, labels each draft with its settings and word count, keeps earlier drafts, and carries settings onto shared drafts."}, {"title": "What the receiver can do", "text": "Change length, detail or creativity, rewrite with the new settings, go back to an earlier draft, reuse settings from someone's shared draft, and choose what new drafts start with."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "People shape the output with settings they understand, and keep every draft." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each setting says what it does, and each draft says what made it." },
      ],
      related: [
        { id: "filters", name: "Filters" },
        { id: "preset-styles", name: "Preset Styles" },
        { id: "model-selection", name: "Model Selection" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Plain-language settings, each saying what it does; the rewrite described before it runs -->
<fieldset>
  <legend>Length</legend>
  <label><input type="radio" name="length" value="short"> Short <small>One sentence.</small></label>
  <label><input type="radio" name="length" value="medium" checked> Medium <small>A short paragraph.</small></label>
  <label><input type="radio" name="length" value="long"> Long <small>A full paragraph, with a closing line.</small></label>
</fieldset>
<fieldset>
  <legend>Detail</legend>
  <label><input type="radio" name="detail" value="every"> Every spec <small>Adds sizes, limits and warranty.</small></label>
</fieldset>
<p>The rewrite: about 58 words (now 25), adds sizes and warranty, adds a closing line.</p>
<button type="button">Rewrite with these</button>

<!-- Each draft says what made it -->
<article aria-label="Draft 2">
  <p><span>Draft 2</span> Long · Every spec · Stick to the facts · 58 words</p>
  <p>The Aero standing desk moves between sitting and standing height…</p>
</article>`,
      },
    },
  },
  "voice-input": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Lets people speak instead of type: dictation fills the box to check before sending, and talking out loud is a separate mode that says it speaks back.",
      solves: [
        "Some requests are easier to say than type, and some people can't type easily at all. Claude, ChatGPT and Codex all offer two different things here: dictation, which turns speech into text in the message box, and voice mode, a spoken conversation that talks back. When the two blur, people send words they never read, or start a conversation when they only wanted to dictate. Speech also gets names and numbers wrong, and a hidden microphone in a shared space worries everyone.",
        "Voice Input keeps the two apart. The mic only fills the box: words appear as they're heard, a word the agent is unsure of is marked to check, Stop keeps the text and Cancel throws it away, and nothing sends until the person presses Send. Talk is its own mode that says it speaks back and ends into the chat as text. A blocked microphone says why and offers to type. In a shared huddle, everyone sees when the agent is listening, and anyone can stop it.",
      ],
      steps: [
        { n: "01", title: "Dictation fills, never sends", text: "Speech goes into the box to read and change; only Send sends." },
        { n: "02", title: "Show the words as they're heard", text: "A clear listening state with a timer, and the text growing in the box." },
        { n: "03", title: "Mark what to check", text: "A name or number the agent is unsure of is marked, with the likely options." },
        { n: "04", title: "Keep talking separate", text: "Talk says it speaks back, shows captions, and keeps the conversation as text." },
        { n: "05", title: "Show listening to everyone", text: "In a shared space, everyone sees the agent is listening, and anyone can stop it." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person speaks, checks the words, and decides when to send." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a huddle, everyone sees the agent is listening and anyone can stop it." },
      ],
      spec: [{"t": "When "}, {"t": "someone would rather speak than type", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "turns speech into text in the box, or talks back in a separate voice mode", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person speaking, or everyone in a shared huddle", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared huddle and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to check the words, fix any marked, and send, or stop it at any time", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of input it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone presses the mic to dictate", "They choose to talk it through out loud", "A team turns the agent on in a huddle"]}, {"title": "What the agent does", "text": "It shows the words as it hears them, marks any it's unsure of, keeps or throws away the text on Stop or Cancel, speaks back only in Talk, and shows everyone when it's listening."}, {"title": "What the receiver can do", "text": "Stop, cancel, fix a marked word, edit and send; mute or end a voice chat; type instead when the mic is blocked; choose the language, voice and whether recordings are kept."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "Speech only fills the box; the person checks it and decides when to send." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Listening, speaking back and unsure words are always shown." },
      ],
      related: [
        { id: "open-input", name: "Open Input" },
        { id: "structured-input", name: "Structured Input" },
        { id: "consent", name: "Consent" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- Dictation fills the box; only Send sends -->
<form>
  <label for="msg" class="sr-only">Message Atlas</label>
  <textarea id="msg" readonly>Move the Starter launch review to Thursday</textarea>
  <p><span>Listening</span> <span>0:03 · English</span></p>
  <button type="button" aria-label="Cancel dictation and clear what was heard">✕</button>
  <button type="button" aria-label="Stop dictating and keep the words">✓</button>
</form>
<div role="group" aria-label="Check a word: did you say Dana or Donna?">
  <button type="button">Dana</button> <button type="button">Donna</button>
</div>
<div aria-live="polite"><!-- "Stopped. The words are in the box to check." --></div>`,
      },
    },
  },
  "randomize": {
    kit: 0,
    m3: true,
    places: ["Chat", "Shared UI", "Settings panel", "State signal"],
    page: {
      summary: "Offers a random starting point built from parts people can see, lets them keep any part and reroll the rest, and only fills the box, so nothing runs until they press Send.",
      solves: [
        "A blank page is hard to start from, and a random idea can break the block. Products have offered this in a few ways: DALL·E's “Surprise me” filled the prompt box with a random prompt to change or run, music apps shuffle within what you chose rather than everything, and a random article is one click with Back returning to the last one. A random pick that runs straight away, comes from anywhere, or can't be steered wastes the person's time or does something they didn't mean.",
        "Randomize builds each pick from parts the person can see (here an angle, a format and an audience), drawn from a stated scope. Any part can be kept while the rest reroll, and earlier picks are a step back. “Use this” only fills the box; nothing runs until they press Send. Picks already used don't come back. In a shared channel, everyone sees the same pick, who rolled it, and the earlier ones.",
      ],
      steps: [
        { n: "01", title: "Build picks from visible parts", text: "Each part shown on its own, so people see why the pick looks the way it does." },
        { n: "02", title: "Say where picks come from", text: "A stated scope, like ideas for this launch, rather than anything at all." },
        { n: "03", title: "Keep parts, reroll the rest", text: "Keep what works; earlier picks stay one step back." },
        { n: "04", title: "Fill, never run", text: "Using a pick fills the box to change; nothing runs or sends until Send." },
        { n: "05", title: "Share the same pick", text: "In a team space, everyone sees one pick, who rolled it, and the earlier ones." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person gets an unexpected place to start, and steers it before anything runs." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + one person", marker: "", applies: false, note: "Does not apply here." },
        { label: "Many agents + many people", marker: "applies", applies: true, note: "In a shared channel, everyone sees the same pick and who rolled it." },
      ],
      spec: [{"t": "When "}, {"t": "someone wants a place to start, or asks to be surprised", "slot": "trigger"}, {"t": ", the agent"}, {"t": " "}, {"t": "offers a random pick from a stated scope, built from visible parts", "slot": "mode"}, {"t": " "}, {"t": "to"}, {"t": " "}, {"t": "the person asking, or the team in a shared space", "slot": "audience"}, {"t": " in"}, {"t": " "}, {"t": "a one-agent, one-person exchange", "slot": "level"}, {"t": ", through"}, {"t": " "}, {"t": "chat, a shared channel and settings", "slot": "channel"}, {"t": ", and expects"}, {"t": " "}, {"t": "them to keep parts, reroll, go back, or use the pick", "slot": "responses"}, {"t": "."}],
      specMore: {"summary": "See triggers, actions, and spec parts", "legend": [{"slot": "trigger", "label": "Trigger", "text": "The moment that sets it off."}, {"slot": "mode", "label": "Mode", "text": "What kind of opening it is."}, {"slot": "audience", "label": "Audience", "text": "Who receives it."}, {"slot": "level", "label": "Dimension", "text": "The participant dimension for the exchange."}, {"slot": "channel", "label": "Channel", "text": "Chat, settings, shared UI, or a message between agents."}, {"slot": "responses", "label": "Responses", "text": "What the receiver can do back."}], "facts": [{"title": "When it happens", "items": ["Someone is stuck on how to start", "They press Surprise me or Roll again", "A team is brainstorming in a shared space"]}, {"title": "What the agent does", "text": "It builds a pick from visible parts within a stated scope, rerolls only the parts not kept, keeps earlier picks, skips used ones, and fills the box when asked."}, {"title": "What the receiver can do", "text": "Keep or release parts, reroll, step back and forward, use a pick and change it, and choose the scope and whether picks repeat."}]},
      principles: [
        { role: "Primary", name: "Control", slug: "control", why: "People keep what they like, reroll the rest, and nothing runs until they press Send." },
        { role: "Also supports", name: "Clarity", slug: "clarity", why: "Each pick shows its parts and where it was drawn from." },
      ],
      related: [
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "example-gallery", name: "Example Gallery" },
        { id: "templates", name: "Templates" },
      ],
      code: {
        intro: "An optional starting point to adapt to your product.",
        html: `<!-- A random pick from visible parts; keep any part; using it only fills the box -->
<section aria-labelledby="pick-h">
  <h4 id="pick-h">Pick 2 of 2</h4>
  <p>Angle: A customer story <button type="button" aria-pressed="false">Keep</button></p>
  <p>Format: a 3-post thread <button type="button" aria-pressed="false">Keep</button></p>
  <p>For: small-business owners <button type="button" aria-pressed="true">Kept</button></p>
  <p>Drawn from ideas for the Starter launch post.</p>
  <button type="button">Reroll the rest</button>
  <button type="button">Use this</button>
</section>
<div aria-live="polite"><!-- "New pick: …" --></div>`,
      },
    },
  },
};
