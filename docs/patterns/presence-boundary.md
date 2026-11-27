# Presence Boundary (shadcn/ui, live preview)

The v6 page `/v6/interaction-patterns/presence-boundary` shows this pattern as a live React
component in the shadcn/ui kit. The Material tab still shows the synced draft preview.

- Design source: Figma, shadcn ui kit (community edition, copy), page **Presence Boundary (HAX)**
  (component set `Presence Boundary`, 9 states; section `Presence Boundary — Surfaces`).
- Code: `components/hax/v6/presence/`
  - `model.ts`: the one state model and its rules. It is pure, with no React.
  - `PresenceBoundary.tsx`: the strip.
  - `PresenceBoundaryPreview.tsx`: Chat, Shared UI and State signal, plus the simulation controls.
- Wiring:
  - `components/hax/v6/patterns/live.ts`: which kit is live, and the page text.
  - `PatternPreview.tsx`, `PatternPage.tsx` and `llms.ts` read that file.
- All data is simulated and deterministic. Nothing connects to real infrastructure.
- **Situation to show:** chips outside the pattern, like Activity Record's "When and how much to show", start the Rollback agent from Working, Paused, Access request, Action approval, Update failed or Disconnected. Each one is reached through the model's own actions (`situation()` in `model.ts`). Inside the pattern, only the pattern's own controls appear; the bar under it says the data is simulated and offers Reset demo.

## User story

As a network operator supervising an agent, I want to see its current activity and permitted
scope, and pause or adjust that scope, so that I can delegate work while retaining control over
the systems it observes and changes.

## Acceptance criteria

Scenario: the Rollback agent is drafting a plan for edge-router-7. It can read telemetry from 42
routers, it can create drafts, and applying configuration changes needs separate approval.

1. **Compact view is understandable.**
   - Given the strip is collapsed,
   - when the operator looks at it,
   - then they see the agent's name, a current-state badge (not a timeline), one specific activity line with its step and update time, and a three-part access summary (read · change · approval), with **Pause** and **View details**.
2. **Read, change and approval stay distinct.**
   - Given details are open,
   - then **Can read**, **Can change**, **Needs approval** and **Permission duration** are separate rows. The compact summary also keeps read, change and approval as three separate facts.
3. **A paused agent starts nothing new.**
   - Given the operator selects **Pause**,
   - then the badge shows **Pausing…** while the current step finishes, then **Paused**.
   - Simulated ticks after that start no new actions: the activity and the action count stay the same until **Resume**.
4. **Resume keeps the current permissions.**
   - Given the agent is paused,
   - when the operator selects **Resume**,
   - then it continues with exactly the boundary it had, and the change is logged.
5. **Narrowing changes later behavior.**
   - Given details are open,
   - when the operator selects **Narrow to edge-router-7** and the change is confirmed,
   - then the summary reads "Reads edge-router-7 only", and later simulated steps only read edge-router-7.
6. **More access needs an explicit approval.**
   - Given the agent asks for more access (or the operator selects **Widen scope**),
   - then a **Now / If approved** comparison is shown, with the changed rows emphasised.
   - Nothing changes until **Approve access** is selected and the change is confirmed.
7. **Rejection keeps the previous boundary.**
   - Given an access request is open,
   - when the operator selects **Reject**,
   - then the boundary is exactly what it was, the rejection is logged, and no later step uses the requested access.
8. **One-time approval stays one-time.**
   - Given the agent asks to apply the rollback config,
   - when the operator selects **Approve once**,
   - then the action is applied once and logged as "approved once". The boundary doesn't change: applying configuration still needs approval next time.
9. **Changes are recorded.**
   - Every change to state or permissions adds a **Recent changes** entry with the actor (You, the agent, or System), the time, and the outcome: confirmed, pending, rejected, failed, approved once, or declined.
10. **Failed or unconfirmed changes never look successful.**
    - Given the **Update failed** situation (or a scope change that the agent doesn't confirm),
    - when the operator narrows or approves access,
    - then the strip shows "… not confirmed yet" while it is applying, then a **Scope change didn't apply** alert. The boundary is unchanged, and the entry is logged as failed.
    - **Retry** and **Dismiss** are offered.
11. **Disconnected agents are marked as stale.**
    - Given the agent disconnects,
    - then the badge shows **Disconnected**, the activity is marked "Last known", and the boundary is labelled "last known". Pause and scope controls are disabled until **Reconnect**.
12. **Controls affect only the intended agent.**
    - Given Shared UI has three agents,
    - when the operator pauses or changes the selected agent,
    - then the other agents' state, boundary and log are unchanged.
13. **Accessibility (WCAG 2.2 AA).**
    - Every control is a native button or checkbox with a visible label and visible focus ring.
    - The surface tabs support arrow keys, Home and End.
    - Disclosure buttons expose `aria-expanded` / `aria-controls`.
    - Changes to status and permissions are announced through a polite live region.
    - Spinners only animate when the user allows motion.
    - The layout works at 375px with no horizontal page scroll.

## Figma → code mapping

| Figma (shadcn ui kit) | Code | Notes |
|---|---|---|
| Card - Nova (Slot count 3) | `components/ui/card.tsx` | Header, body and footer sections with borders. The footer uses `bg-muted/50`. |
| Avatar With Icon (Small) | `components/ui/avatar.tsx` | 24px, with the bot icon. |
| Badge (Secondary / Outline, spinner, left icon) | `components/ui/badge.tsx` | The current-state badge. |
| Button - Nova (Small: Primary / Outline / Ghost, Disabled, spinner) | `components/ui/button.tsx` `size="sm"` | |
| Item - Nova (Extra Small) | `ScopeRow` in `PresenceBoundary.tsx` | The icon, label and value rows. |
| Alert - Nova (Neutral / Error) | `components/ui/alert.tsx` (new, standard shadcn) | Covers Disconnected and Update failed. |
| Timeline Item (HAX Timeline) | `ChangeRow` in `PresenceBoundary.tsx` | The outcome icon, actor + change, and time · outcome. |
| Lucide icons | `lucide-react` | Eye, Pencil, ShieldCheck, Clock, Pause, Play, KeyRound, Shrink, WifiOff, RotateCcw, Router, Bot. |
| `shadcn colors/general/*` variables | `ds-shadcn.css` tokens (`--card`, `--muted`, `--border`, …) | |
| `spacing` (xs 8 · sm 12 · md 16) and `radius-xl` | Tailwind `gap-2/3`, `px-4 py-4`, `rounded-xl` | |
| `paragraph small` / `paragraph mini` (Geist) | `text-sm leading-5` / `text-xs leading-4`, Geist via `DSFonts` | |

The kit's shadcn utilities are a separate Tailwind build. `tailwind.kit.config.ts` now scans
`components/hax/v6/presence`. Rebuild with `npm run kit:css` after you change classes there.
