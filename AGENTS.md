# Instructions for AI coding agents in this repo

This file is read by Codex, Cursor, GitHub Copilot and other coding agents. Claude Code
reads it through `CLAUDE.md`, which imports this file. Keep every shared rule here so
there is only one copy to update.

This is a clickable prototype of the Home PD Retention Engine (Microsoft x Vantive),
built by a four-person team. It must look and work like a real product while using
only simulated data.

## Before building anything

1. Read `DESIGN.md` and follow it strictly. Use theme tokens (e.g. `bg-primary`,
   `text-muted-foreground`, `text-risk-high`). Never hardcode colors, fonts or spacing.
2. Read the relevant parts of `docs/PRD.md`, `docs/personas.md` and `docs/trace.md`.
   Build only what traces to a PRD requirement or a journey on the Miro board.
3. Ask the user which area and module they are working on. Confirm who is assigned to that area.

## Stay in your lane (this is what prevents merge conflicts)

- Only create or edit files inside the current user's own area:
  - Theo: `src/features/clinic/**`, `src/routes/clinic/**`
  - Dylan: `src/features/patient/**`, `src/routes/patient/**`, `src/mocks/seed/**`, `docs/personas.md`
  - Davin: `src/engine/**`, `src/mocks/**` (not `seed/`), `src/features/vantive/**`,
    `src/features/under-the-hood/**`, `src/routes/vantive/**`, `src/routes/under-the-hood/**`,
    `docs/architecture.md`
  - Grace: everything else (platform)
- Never edit `package.json`, the lockfile, `src/contracts/**`, `src/ui/**`, `src/app/**`,
  `src/index.css` or config files unless the user is Grace. If a change there is needed,
  write the proposed change as a GitHub issue instead.
- Never run `pnpm add`. Suggest the dependency in an issue instead.
- Never import another area's internal files. Use types from `src/contracts` and events from
  `src/engine/events.ts`. If another area must show your data, export a component from your
  own folder for them to place.
- Never edit `src/routeTree.gen.ts` (generated).

## How to add a module

1. Folder: `src/features/<area>/<module>/`
2. `manifest.ts` with `defineModule({ id, label, path, roles, phase, owner, requirements })`
3. Screen components in that folder. Keep route files in `src/routes/<area>/` thin.
4. Optional `handlers.ts` exporting `handlers` (MSW), `store.ts` (own Zustand store that
   clears on the `'demo.reset'` event), `content.ts` (on-screen text).

## Data and honesty rules

- All data is simulated: mock APIs via MSW, seeded with Faker using a fixed seed, shapes
  checked with Zod. Add a short `delay()` so loading states are real.
- Use only the demo personas in `docs/personas.md`. No real patients, no real clinic or
  chain names, no real staff names.
- Do not show statistics, outcomes or claims from research in the UI (for example
  effectiveness percentages). The product shows the patient's own simulated data only.
- The engine suggests, the nurse and nephrologist decide. Word every recommendation as a
  suggestion ("Suggested next step").
- Keep the "Demo environment" banner. Mark Microsoft and Vantive integrations as simulated.

## Quality bar

- Design every state: loading, empty, error, normal, edge cases.
- Every screen fits any screen size, from a 320px phone to a large desktop, with no
  sideways scrolling and no cut-off content. Layouts adjust by stacking, wrapping or
  collapsing (for example, a wide table scrolls inside its own container or turns into
  cards on a phone). Every control is at least 44px tall for touch screens.
- Patient screens: designed phone-first (390px wide), plain language at roughly a 6th to
  8th grade reading level.
- Clinic, Vantive and presenter screens: designed desktop-first (1440px), dense but
  scannable, and still usable on a tablet or phone.
- Accessible to WCAG 2.2 AA (see DESIGN.md §9): semantic HTML, labels on every input,
  keyboard usable, focus never hidden behind sticky bars, risk shown with text as well as
  color, AA contrast. No dragging without a tap alternative, help in the same place on
  every screen, and never ask for the same information twice in one flow.
- TypeScript strict, no `any`. Run `pnpm check` before saying the work is done.
