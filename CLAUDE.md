# SpoolX

Spool tracking system for pipe fabrication shops (receiving → fit-up → welding → NDT → surface → final QC → dispatch), built as an Angular app. Target market: Gulf-region fabrication shops.

## Current status

- **Phase 1: mock data only.** No backend, no Supabase, no HTTP calls.
- **Angular 21** (not 22): the machine has Node 20.19, and Angular 22 needs Node 22.22+. Upgrade Node before upgrading Angular.
- Built so far: every module in the build order (steps 1–10): dashboard, projects, spools, materials, welding, welders and WPS, quality (NDT and NCRs), surface treatment, dispatch, reports and admin. Step 10 (permissions pass) is done: routes check their own and parent permissions, switching the demo role leaves pages the new role may not see, and `permissions.constants.spec.ts` checks the role map.
- **Only the painting department is switched on** (user decision, 2026-12-19, after a paint-shop QC inspector asked for it first). `features/painting` covers the overview by project, items register, receive delivery, record work with QC checks, item detail and paint systems. Fabrication modules are hidden, not deleted; `ENABLED_DEPARTMENTS` in `core/constants/departments.constants.ts` turns them back on. See "Departments" in the rules file.
- Spools, Materials and paint deliveries import from Excel (.xlsx) or CSV through the shared `import-dialog`: column matching, row checks in `core/utils/import`, all-or-nothing bulk saves in the repositories. New spools get their weld joints (W1, W2, ...) created automatically.
- Grids size columns with AG Grid `flex`: each column definition's `width` is its minimum, so grids fill wide screens and scroll sideways on narrow ones. Build columns with the helpers in `shared/components/data-grid/columns.ts`.
- Mock data is in memory: a page reload resets any created or edited spools.
- Git repository on branch `main` (first commit 2026-12-14). Remote `origin` is https://github.com/nanduvbabu/SpoolX (private). Ask before committing or pushing.

## Architecture rules (mandatory)

@Angular-Architecture-Rules.md

Domain reference: `Spool-Tracking-System-Plan.md` (ask for it if it is not in the folder).

## Non-negotiables (quick reference)

1. Components never touch data sources. Data flows: component → feature store → repository abstraction → mock implementation (bound in `app.config.ts`).
2. Standalone + OnPush + signals + `inject()` + `@if`/`@for`. No NgModules, no decorators for inputs/outputs, no `*ngIf`/`*ngFor`.
3. Typed reactive forms only. Never `ngModel`.
4. Every table uses `app-data-grid`. Never `ag-grid-angular` in a feature.
5. No hardcoded strings, routes, statuses or colors. Use `core/constants`, `core/enums` and CSS tokens.
6. Features never import from other features.
7. Business rules live in `core/utils/rules` as pure, tested functions returning `{ allowed, reason }`.
8. Angular Material only. Ask before adding any dependency.

## Commands

```powershell
npm install          # install dependencies
npm start            # dev server at http://localhost:4200
npx ng build         # production build
npx ng lint          # ESLint, including the folder import boundaries
npx ng test --watch=false   # Vitest unit tests
npx prettier --check .
```

## How to work in this repo

- Follow the build order in section 19 of the rules file. Do **one step at a time**, then stop, summarize what changed and wait for review.
- Before you say a step is finished, run `ng lint`, `ng build` and `ng test`, and report failures as they are. Do not claim success without running them.
- Check new screens against the definition of done in section 18.
- When a rule is unclear, or the user's request conflicts with a rule, ask instead of guessing. If the user overrides a rule, update the rules file so it stays the source of truth.
- Keep this file short. Detailed rules belong in `Angular-Architecture-Rules.md`.
