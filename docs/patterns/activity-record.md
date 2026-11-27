# Activity Record (shadcn/ui, live preview)

The v6 page `/v6/interaction-patterns/activity-record` shows this pattern as a live React
component in the shadcn/ui kit. The Material tab still shows the synced draft preview.

- **Design source:** Figma, shadcn ui kit (community edition, copy).
  - Page **Timeline (HAX)**: a `Timeline` card and the `Timeline Item` set, with Completed, In progress, Pending, Warning, Input required and Error states, each expanded or collapsed.
  - Page **Source Attribution (HAX)**: Card - Nova and the outline Badge used as evidence links.
- **Code:** `components/hax/v6/activity/`
  - `model.ts`: the one run record, its rules and selectors. It is pure, with no React.
  - `ActivityRecord.tsx`: the record card, its three modes, event rows, the evidence dialog, and the answer and correction forms.
  - `ActivityRecordPreview.tsx`: the Chat and Shared UI surfaces, the simulation and the announcements.
- **Wiring:** `components/hax/v6/patterns/live.ts` sets which kit is live and holds the page text, as it does for Presence Boundary.
- **Data:** all events and evidence are simulated, deterministic demo data, labelled as such. Nothing connects to real infrastructure.

## What the earlier review found, and why

The earlier shadcn preview was six synced static HTML files (`public/hax/v6/patterns/authored/activity-record/0-*.html`). `scripts/sync-hax-patterns.mjs` snapshots the draft's DOM and keeps only the frame-height script, so:

| Reported issue | Cause |
|---|---|
| "Show record details" didn't expand | The button had `aria-expanded="false"` but no script behind it. |
| "Send answer" stayed disabled after typing | The snapshot baked in `disabled`, and nothing re-enabled it on input. |
| No correction control | The markup had none. |
| Evidence was descriptive only | The draft had no links (0 `<a>` elements) and no evidence view. |
| Shared UI events weren't attributed | Event rows had a time and a kind, but no actor. |
| Status copy mixed concerns | "Review open", "Stable" and "Work completed · one question remains" put service health, work and review in one badge. |
| The live view announced an outcome too early | The agent message said "The error rate is stable…" while the live timeline had only 3 events and no result. |

The new component replaces the shadcn kit for this pattern. Each issue above is now handled by the model or the component, and the acceptance criteria below cover them.

## User story

As an operator reviewing an agent's ongoing or completed work, I want a chronological record with
attributed actions, explicit assumptions, supporting evidence, and unresolved decisions, so that I
can verify outcomes, correct misunderstandings, and continue the work with confidence.

## Acceptance criteria

The scenario is incident INC-2231 on edge-router-7, and all times are UTC on 27 Nov 2026.
1. A telemetry signal reports 5xx at 8.4%.
2. The agent records a possible retry storm as an assumption.
3. An authorized action scales the deployment from 3 to 6 replicas.
4. A linked result reports 0.3% 5xx.
5. A question about who owns the postmortem sign-off stays open.

1. **Every event is attributed and time-ordered.**
   - Given any mode or surface,
   - then each event shows its actor (system, agent or person) and its time, and events appear oldest first.
   - In Shared UI, every row also has an actor column.
   - The record never adds an event earlier than the one before it.
2. **Disclosures and record details work.**
   - Given the Event timeline,
   - when the reviewer activates an event's title (mouse, Enter or Space),
   - then it expands to show the actor, time with date and timezone, time since the previous event, resource, execution status, authorization, evidence and related events.
   - **Record details** in the header opens incident-level facts.
   - Both disclosures expose `aria-expanded` and `aria-controls`.
3. **Actions link to evidence and outcomes.**
   - Given the scaling action is expanded,
   - then its evidence (Change CHG-2231) opens in a dialog, and **Related** links go to the assumption it was based on and the result it produced. Each link opens and focuses that event.
   - Evidence that doesn't exist (the trace sample) says why it is unavailable instead of linking anywhere.
4. **Assumptions stay distinguishable.**
   - Given the assumption event,
   - then it is labelled "Assumption · not confirmed", with a dashed icon and warning-coloured label, apart from "Signal · observed" and "Result · measured".
5. **Corrections preserve history.**
   - Given the reviewer selects **Correct this assumption**, enters what is actually the case, and chooses whether it changes the agent's next steps,
   - then the original assumption text is unchanged and marked "corrected", and a new correction event by **You** is added and linked to it.
   - The action that relied on the assumption is flagged "Needs re-review" without being rewritten.
   - If the correction changes the next steps, a planned follow-up action is added.
6. **Answers give visible resolution.**
   - Given the open question,
   - when the reviewer types an owner,
   - then **Send answer** becomes enabled; it stays disabled for blank input.
   - Submitting shows **Sending…**, then records an answer event.
   - The question then shows "answered" with a confirmation, and the open-item count drops from 2 to 1.
   - The sign-off stays open: naming the owner isn't their approval.
7. **Failed submissions keep the input.**
   - Given **Make the next answer fail to save** is on,
   - when the reviewer submits,
   - then an "Answer not saved" alert appears, the text stays in the field, and **Retry** submits it again.
8. **All modes agree.**
   - Given any record state,
   - then Live progress, Event timeline and Return digest read the same events and the same open items, in both Chat and Shared UI.
9. **Live updates don't disrupt reading.**
   - Given the simulation is running and the reviewer has focus on an older event,
   - when new events arrive,
   - then focus and scroll position stay put. New events are added after the older ones, not above them.
   - Only outcomes, failures, questions, answers, corrections and feed changes are announced, through a polite live region.
10. **Each state is understandable.**
    - **Empty** ("No events recorded yet").
    - **Running** ("Now: Scaling replicas…", spinner).
    - **Waiting** ("Waiting for an answer…").
    - **Completed** ("Mitigation complete").
    - **Failed** ("Mitigation failed", service still degraded, no result claimed).
    - **Disconnected** (an alert says newer events may be missing).
11. **Accessibility.**
    - Native buttons, inputs and radios.
    - Surface tabs support arrow keys, Home and End.
    - The page's "When and how much to show" chips (outside the pattern, as on every v6 pattern page) are toggle buttons with `aria-pressed`.
    - A solid focus outline on every control.
    - Labelled forms.
    - The evidence dialog uses a native `<dialog>`: Esc closes it and focus returns to the evidence button.
    - Statuses are text, not colour alone.
12. **Narrow layouts, zoom and motion.**
    - At 375px everything stacks with no horizontal scroll.
    - Spinners and chevron rotation animate only when the user allows motion.

**Status is three separate facts**, for example "Service stable · Mitigation complete · postmortem waiting on an answer · Owner sign-off unresolved".

**Durations are named:**
- **Time away:** from the last visit to now.
- **Run duration:** from the first event to the last.
- **Since previous event:** on each event.

## Figma → code mapping

| Figma (shadcn ui kit) | Code | Notes |
|---|---|---|
| Card - Nova | `components/ui/card.tsx` | Header (title, status, record details) and body. The view is picked outside the pattern, by the page's "When and how much to show" chips. |
| Timeline Item (HAX), all states | `EventRow` in `ActivityRecord.tsx` | Status icon on a rail, chevron disclosure, bold title, muted meta, description when expanded. The status colours are the kit's warning and destructive. |
| Icon Button - Nova (Extra small, Ghost), the chevron | The chevron inside the event's disclosure button | The whole title is the hit area. |
| Badge (Outline) | `components/ui/badge.tsx`, plus outline pill buttons for evidence | |
| Button - Nova (Small) | `components/ui/button.tsx` `size="sm"` | |
| Alert - Nova (Neutral / Error) | `components/ui/alert.tsx` | Covers a disconnected feed and an answer that wasn't saved. |
| Input, Textarea | `components/ui/input.tsx`, `components/ui/textarea.tsx` | |
| Lucide icons | `lucide-react` | Activity, CircleDashed, CircleCheck, CircleX, LoaderCircle, CircleHelp, MessageSquareReply, PencilLine, FileSearch, FileWarning, ShieldCheck. |
| `shadcn colors` / `spacing` / `radius` variables | `ds-shadcn.css` tokens with Tailwind `gap-*`, `px-4 py-4`, `rounded-xl` | |

The kit's shadcn utilities are a separate Tailwind build. `tailwind.kit.config.ts` scans
`components/hax/v6/activity`. Rebuild with `npm run kit:css` after you change classes there.
