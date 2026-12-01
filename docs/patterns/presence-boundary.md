# Presence Boundary → Permission Mode (shadcn/ui, live preview)

On 30 Nov the user narrowed Presence Boundary to the permission mode alone ("presence boundary is
only the bypass mode, accept all, permit, auto") and renamed it **Permission Mode** on the HAX
Components FigJam board. The rest of the old pattern moved to existing patterns:

- the live activity line (what it is doing now, Stop) → **Stream of Thought**;
- the permission ask (allow once, for this task or always, deny) → **Pre-Action Handshake**.

This page keeps its id and title; its preview and page text (`live.ts`) are now Permission Mode.

> A person can decide how much the agent may do on its own before it starts, and change that
> mid-task. The current mode is always in view, so they know whether the agent will stop and ask or
> just act.

It is how Claude Code (Manual, Accept edits, Plan, Auto, Bypass permissions) and Codex (Ask for
approval, Approve for me, Full access) show it, and the Input Bar in the AI UX Pattern Figma file
("Full Access ▾" in the prompt box):

1. **Show the mode.** The control sits in the prompt box, named for what runs without asking:
   **Ask first**, **Accept edits**, **Plan only**, **Auto**, and **Full access**. Its menu says
   what each one lets through.
2. **Switch.** One click changes it, even mid-task. The run in the chat reads the mode as each
   step starts, so the change applies from the next action, and the chat notes who switched it.
   Approving a plan can switch too ("Yes, accept edits").
3. **Guard the open end.** Full access isn't in the menu until it is turned on. Turning it on says
   plainly what it allows and waits for **Turn on full access**. The menu notes that some protected
   actions ask in every mode.

Code:

- `components/hax/v6/permission-mode/model.ts`: the modes, what each does with a read, an edit and
  a command, the run, the side panel's states (each reached through the model's own rules) and the
  State signal.
- `PermissionMode.tsx`: the mode control and its menu, the prompt box, the Full access guard and
  the run.
- `PermissionModePreview.tsx`: Chat and State signal, in the shared `LiveStage` frame.

The old combined component (`components/hax/v6/presence/`) is no longer shown anywhere.

Everything is simulated. It's the same fix as the other v6 previews (release 2.18.5 cut the
payment timeout to 2s).

## User story

As a person working with an agent, I want to see and set how much it may do without asking,
right where I type, so I can let it run freely on safe work and keep it on a short leash on risky
work, and change my mind mid-task.

## Acceptance criteria

1. **The mode is always in view.** The prompt box shows the current mode's name and icon.
2. **The menu explains each mode.** Every mode says what it does on its own and what it asks
   about. The current one is checked (`menuitemradio` with `aria-checked`).
3. **The mode decides each step.**
   - Reads always run.
   - In Ask first, edits and commands wait for **Allow once** or **Deny**.
   - In Accept edits, edits run and commands wait.
   - In Plan only, nothing changes; the plan waits for "Yes, accept edits", "Yes, ask me first" or
     "Keep planning".
   - In Auto and Full access, everything runs.
4. **A switch applies from the next action.** Steps already done stay done; the chat notes the
   switch and who made it.
5. **Full access is guarded.** It is hidden until turned on, and turning it on needs an explicit
   yes after a plain warning.
6. **Deny stops cleanly.** Nothing after the denied step runs, and the chat says so.
7. **The State signal matches.** Peer agents get the mode, what runs without asking, what asks
   first, whether a safety check runs, whether Full access is available, the default mode, the
   last change and what it is waiting for, all from the same model as Chat.
8. **Accessibility (WCAG 2.2 AA).** Every control is a labelled native button or menu item; waits,
   switches and the finish are announced politely; no horizontal scroll at 390px.

The shadcn utilities are a separate Tailwind build that scans `components/hax/v6/permission-mode`.
After changing classes here, rebuild them with
`npx tailwindcss -c tailwind.kit.config.ts -i components/ui/shadcn.src.css -o components/ui/shadcn.css`
and `npm run kit:css:m3`.
