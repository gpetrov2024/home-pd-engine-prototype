# Under the hood (owner: Davin)

Presenter-only view of the simulated architecture (Sharesource, Fabric, Teams, Power BI, etc.) and demo controls.

**Modules planned (from the PRD and Miro board):** Architecture and data flow, connected systems status, demo controls (simulation clock, scenario triggers), KPI panel.

## How to add a module without touching anyone else's files

1. Create a folder: `src/features/under-the-hood/<module-name>/`
2. Inside it, add:
   - `manifest.ts`: default-export `defineModule({...})` with id, label, path, roles, phase, owner and PRD requirement IDs. It appears in navigation automatically.
   - Your screen components (e.g. `RiskList.tsx`).
   - `handlers.ts` (optional): mock API endpoints for this module, exported as `handlers`. Picked up automatically.
   - `store.ts` (optional): this module's own Zustand store. Subscribe to `'demo.reset'` to clear it.
   - `content.ts` (optional): this module's on-screen text.
3. Add a thin route file: `src/routes/under-the-hood/<module-name>.tsx` (or a folder for nested screens) that renders your screen.
4. Need data from another area? Use the shared types in `src/contracts` and events in `src/engine/events.ts`. Never import another owner's internal files.
5. Need to change something in `src/contracts`, `src/ui`, `src/app` or `package.json`? Open an issue with the matching template instead.
