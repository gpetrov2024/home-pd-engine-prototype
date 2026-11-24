# MyPD (patient app) (owner: Dylan)

Patient and care partner screens. Phone-first (390px), plain language.

**Modules planned (from the PRD and Miro board):** Home, consent settings, supplies estimate and one-tap reorder, auto-reorder, trip readiness check, trip request, late-delivery alerts, leftover supplies, check-ins after day 90, care partner view.

## How to add a module without touching anyone else's files

1. Create a folder: `src/features/patient/<module-name>/`
2. Inside it, add:
   - `manifest.ts`: default-export `defineModule({...})` with id, label, path, roles, phase, owner and PRD requirement IDs. It appears in navigation automatically.
   - Your screen components (e.g. `RiskList.tsx`).
   - `handlers.ts` (optional): mock API endpoints for this module, exported as `handlers`. Picked up automatically.
   - `store.ts` (optional): this module's own Zustand store. Subscribe to `'demo.reset'` to clear it.
   - `content.ts` (optional): this module's on-screen text.
3. Add a thin route file: `src/routes/patient/<module-name>.tsx` (or a folder for nested screens) that renders your screen.
4. Need data from another area? Use the shared types in `src/contracts` and events in `src/engine/events.ts`. Never import another owner's internal files.
5. Need to change something in `src/contracts`, `src/ui`, `src/app` or `package.json`? Open an issue with the matching template instead.
