# Angular Architecture Rules: SpoolX (Spool Tracking System)

This file holds the architecture rules for the SpoolX Angular app. `CLAUDE.md` imports it, so Claude Code reads it at the start of every session.

Every rule here is mandatory unless the user says otherwise. When a rule conflicts with speed, follow the rule. When a rule is unclear or two rules conflict, stop and ask instead of guessing.

**Contents:** 0 Goal and phases · 1 Stack · 2 Folder structure · 3 Components · 4 Constants and enums · 5 Data layer · 6 State · 7 Forms · 8 Data grid · 9 UI and design · 10 Routing · 11 Roles · 12 Business rules · 13 Code style · 14 Errors and loading · 15 Testing · 16 Supabase (phase 2) · 17 ASP.NET Core (phase 3) · 18 Definition of done · 19 Build order

---

## 0. Goal and phases

SpoolX is a spool tracking system for pipe fabrication shops. A spool moves from material receiving through fit-up, welding, inspection and NDT, surface treatment and final QC to dispatch. The domain is described in `Spool-Tracking-System-Plan.md`. If that file is missing, ask for it before you model anything not already covered here.

| Phase | Data source | Purpose |
|---|---|---|
| 1 | Hardcoded mock data in the Angular app | See how the product looks and feels. Show it to the shop. |
| 2 | Supabase (Postgres, Auth, Storage) | Real MVP with real users. Angular talks to Supabase directly. |
| 3 | ASP.NET Core API + SQL Server | Enterprise backend if and when needed. |

**The rule that makes all three phases possible:** components never know where data comes from. They depend on repository abstractions. Switching phases means writing new repository implementations and changing the provider bindings in one file. No component, form or grid changes.

We are in **phase 1** until the user says otherwise. Do not install or reference Supabase or HTTP backends in phase 1.

### Departments (user decision, 2026-12-19)

The app is split into departments (`core/enums/department.enum.ts`): **Fabrication** (spools, materials, welding, quality, surface, dispatch, dashboard, reports) and **Painting** (`features/painting`). A QC inspector at a paint shop asked for the painting department on its own first; fabrication comes back later.

- `ENABLED_DEPARTMENTS` in `core/constants/departments.constants.ts` is the only switch. Today it holds Painting only.
- A switched-off department keeps its code, routes and tests. `departmentGuard` redirects its routes to the home page, `NAV_SECTIONS` drops its menu items, and `HOME_PATH` and `SEARCH_LINK` point at the first enabled department.
- Shared pages (Projects, Admin) check `isDepartmentEnabled()` to hide figures that belong to a switched-off department.
- Turning fabrication back on means adding it to `ENABLED_DEPARTMENTS`; nothing else changes.

### Paint shop flow

Items (spools, structures, boxes, supports, plates) arrive from fabricators on a delivery note, each with a paint system. Each item then goes through: blasting, primer, intermediate coat (only if its paint system has one), final coat, packing, dispatch. One record per item per attempt; a batch of items recorded together shares a batch id.

- Blasting and coats are checked against the paint system (rules in `core/utils/rules/paint.rules.ts`): humidity at most 85%, steel at least 3 °C above the dew point, cleanliness grade and blast profile for blasting, average DFT within range and lowest reading at least 80% of the minimum for coats.
- A failed check saves the step as Rejected: the item stays where it was and is marked for rework of that step. Packing and dispatch have no checks.
- A batch of blasting or coating must share one paint system. The date cannot be in the future or before the item was received.

## 1. Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Angular (latest stable), standalone components, signals, zoneless change detection if the CLI default supports it | No NgModules |
| UI components | Angular Material (M3 theme) + Angular CDK | Dialogs, menus, tabs, stepper, snackbar, datepicker, form fields |
| Data grid | AG Grid Community (`ag-grid-community`, `ag-grid-angular`) | Wrapped once in a shared component (section 8) |
| Charts | `chart.js` with `ng2-charts` | Wrapped in small shared chart components |
| QR codes | `qrcode` | Spool labels |
| Excel import | `read-excel-file` | Reads `.xlsx` spool and material lists (user decision, 2026-12-14). Used only in `core/utils/import` |
| Icons | **Material Symbols** (self-hosted, `material-symbols` package) | One icon set only |
| Font | Inter (`@fontsource-variable/inter`) | Self-hosted, no CDN |
| Dates | `date-fns` | No moment.js, no dayjs |
| Forms | Typed reactive forms only | Section 7 |
| Lint/format | ESLint (`angular-eslint`) + Prettier | Enforced before commit |
| Unit tests | The Angular CLI's default runner for the installed version (Vitest on current versions) | Do not switch runners |
| End-to-end | Playwright | A few key flows only |
| Phase 2 only | `@supabase/supabase-js` | Not installed in phase 1 |

- Do not add other UI or CSS libraries (no Bootstrap, Tailwind, PrimeNG, ngx-*). One design system.
- **Ask before adding any dependency** that is not in this table.
- Pin exact versions that the CLI installs; do not upgrade Angular major versions without asking.

## 2. Folder structure

```
src/
  app/
    app.ts
    app.config.ts              # providers: router, animations, repository bindings
    app.routes.ts              # lazy routes only
    core/                      # singletons and domain code, no UI
      constants/
        index.ts
        app.constants.ts
        route-paths.constants.ts
        nav-items.constants.ts
        status.constants.ts            # label, color token, icon, order per status
        permissions.constants.ts       # role -> allowed actions
        validation.constants.ts        # lengths, regex, limits
        grid.constants.ts              # default grid options, page sizes
        messages.constants.ts          # all user-facing strings
      enums/
        index.ts
        spool-status.enum.ts
        ndt-method.enum.ts
        user-role.enum.ts
        permission.enum.ts
        ...
      models/                  # plain TypeScript interfaces, one file per entity
        index.ts
        common.model.ts                # Page<T>, ListQuery, AppError, StatusConfig, RuleResult
        spool.model.ts                 # Spool, CreateSpoolDto, UpdateSpoolDto, SpoolQuery
        project.model.ts
        weld-joint.model.ts
        ...
      repositories/
        spool.repository.ts            # abstract class = contract + injection token
        ...
        mock/
          mock-spool.repository.ts
          mock-latency.ts              # shared delay helper
        supabase/                      # phase 2 only
        http/                          # phase 3 only
      mock-data/               # hardcoded data lives ONLY here
        seed-random.ts                 # deterministic seeded generator
        spools.mock.ts
        projects.mock.ts
        ...
      services/                # cross-cutting: auth, notification, theme, error handler
      guards/
      interceptors/
      utils/                   # pure functions (date, format, id generation)
        rules/                         # business rules, section 12, each with a spec
    shared/                    # reusable UI, no business logic, no repositories
      components/
        data-grid/
          renderers/                   # status chip, date, progress, actions, file, boolean
        page-header/
        stat-card/
        status-chip/
        empty-state/
        error-state/
        confirm-dialog/
        qr-code/
        charts/
      directives/
      pipes/
      validators/              # reusable form validators (pure, unit tested)
    layout/
      shell/                   # sidenav + toolbar + router outlet
      sidenav/
      toolbar/
    features/                  # one folder per business module
      dashboard/
      projects/
      spools/
        spool-list/
          spool-list.ts
          spool-list.html
          spool-list.scss
          spool-list.columns.ts        # grid column definitions
        spool-detail/
        spool-form/
          spool-form.ts
          spool-form.html 
          spool-form.scss
          spool.form.ts                # typed form builder
        components/                    # pieces used only by this feature
        spools.routes.ts
        spools.store.ts                # signal-based feature state
      materials/               # material receiving and issue (named "stores" in the shop; renamed to avoid confusion with state stores)
      welding/
      quality/
      surface/
      dispatch/
      welders/
      reports/
      admin/
      not-found/
  assets/
  styles/
    _tokens.scss               # spacing, radius, elevation, status colors as CSS variables
    _theme.scss                # Material theme
    _grid.scss                 # AG Grid theme overrides
    _utilities.scss
  styles.scss                  # imports the partials above only
```

Path aliases in `tsconfig.json`: `@core/*`, `@shared/*`, `@features/*`, `@layout/*`. Use them for all imports that cross a top-level folder. Relative imports only within the same folder tree.

Dependency rules (enforce with ESLint `no-restricted-imports` or boundaries rules):

| From | May import | Must never import |
|---|---|---|
| `features/x` | `core`, `shared`, its own files | another feature |
| `layout` | `core`, `shared` | `features` |
| `shared` | `core` models, enums, constants, utils | `features`, `layout`, `core/repositories`, `core/mock-data` |
| `core` | `core` only | `shared`, `features`, `layout` |

- Only `core/repositories/mock/*` may import from `core/mock-data`.
- If two features need the same thing, move it to `shared` (UI) or `core` (logic, models).
- Every feature folder has the same inner shape: `*-list`, `*-detail`, `*-form`, `*.routes.ts`, optional `*.store.ts`, optional `components/`.
- One component per folder, with separate `.ts`, `.html` and `.scss` files. Inline templates only for components under about 3 template lines.
- Barrel files (`index.ts`) only at the top of `core/models`, `core/constants` and `core/enums`. No barrels anywhere else.

## 3. Component rules

- Standalone components only. No `NgModule`. Do not set `standalone: true` explicitly if it is the default for the Angular version.
- `changeDetection: ChangeDetectionStrategy.OnPush` on every component.
- `inject()` for dependencies, not constructor parameters.
- Signals for state: `signal`, `computed`, `linkedSignal`, `effect` (rarely, only for side effects such as syncing to local storage), and the signal APIs `input()`, `output()`, `model()`, `viewChild()`, `contentChild()`. No `@Input()`, `@Output()`, `@ViewChild()` decorators.
- Built-in control flow only: `@if`, `@for` (always with `track`, normally `track item.id`), `@switch`, `@defer`. No `*ngIf`, `*ngFor`, `ngClass`, `ngStyle`; use `[class.x]` and `[style.x]` bindings.
- Use `host` metadata in the decorator instead of `@HostBinding`/`@HostListener`.
- Smart vs dumb split:
  - **Page (smart) components** live in `features/*`. They inject stores, handle routing and open dialogs. They do not inject repositories directly; they go through the feature store.
  - **Presentational (dumb) components** take inputs, emit outputs and never inject stores or repositories.
- No logic in templates beyond simple conditions and property access. No method calls in templates; use `computed` signals or pure pipes.
- No business rules in components. They live in `core/utils/rules` (section 12) and are called from stores.
- Components stay under about 200 lines of TypeScript and templates under about 150 lines. Split if larger.
- RxJS only where it adds value (repository calls, debounced search). Convert to signals at the store boundary with `toSignal()` or by setting signals in `subscribe`. Every manual `subscribe()` uses `takeUntilDestroyed()`.
- Images use `NgOptimizedImage`.

## 4. Constants, enums and magic values

Nothing is hardcoded inside components or templates: no literal strings for statuses, routes, labels, colors, page sizes or messages.

- **Routes:** every path segment is a constant in `route-paths.constants.ts`. Navigation and route configs use those constants.
- **Statuses:** a string enum for the value, plus a typed display-config map.

```ts
// core/enums/spool-status.enum.ts
export enum SpoolStatus {
  NotStarted = 'NOT_STARTED',
  MaterialIssued = 'MATERIAL_ISSUED',
  FitUp = 'FIT_UP',
  Welding = 'WELDING',
  Visual = 'VISUAL',
  Ndt = 'NDT',
  Repair = 'REPAIR',
  SurfaceTreatment = 'SURFACE_TREATMENT',
  FinalQc = 'FINAL_QC',
  Packed = 'PACKED',
  Dispatched = 'DISPATCHED',
  OnHold = 'ON_HOLD',
}

// core/models/common.model.ts
export type ColorToken = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export interface StatusConfig {
  readonly label: string;
  readonly colorToken: ColorToken;
  readonly icon: string;   // Material Symbols name
  readonly order: number;  // position in the spool timeline
}

// core/constants/status.constants.ts
export const SPOOL_STATUS_CONFIG: Readonly<Record<SpoolStatus, StatusConfig>> = {
  [SpoolStatus.NotStarted]: { label: 'Not started', colorToken: 'neutral', icon: 'radio_button_unchecked', order: 0 },
  // ...every member must be present; Record<> makes the compiler enforce it
};
```

- **Enum values are stable codes** (`'FIT_UP'`), never display text. Display text comes from the config map, so database values stay safe when labels change or translations arrive. Never rename an existing enum value.
- **Messages:** snackbar texts, validation messages, empty-state texts, dialog texts and reused button labels go in `messages.constants.ts`, grouped by feature as key-to-string maps so i18n can replace them later.
- **Validation limits:** max lengths and regexes (spool number, heat number, line number formats) in `validation.constants.ts`.
- **Grid defaults:** page size options, default column definition, row heights in `grid.constants.ts`.
- **Colors:** never hex, rgb or named colors in component styles. Use CSS variables from `_tokens.scss`.
- Constants are `as const` or `Readonly<Record<...>>`. No mutable exported objects.

## 5. Data layer: repositories, models, mock data

This is the part that makes the Supabase and ASP.NET migrations painless.

### Models

- Plain interfaces in `core/models`, one entity per file. `camelCase` fields. All fields `readonly`.
- Models describe the domain, not the database. Do not copy Supabase or SQL column names into models.
- IDs are strings (UUIDs). Dates are ISO 8601 strings in models (`'2026-12-14T08:30:00Z'`), converted to `Date` only at the UI edge.
- Every entity has `id`, `createdAt`, `updatedAt`, and plans for `organizationId` (multi-tenancy in phase 2).
- Quantities have separate value and unit fields. No floating-point money; use integer minor units or a decimal string when billing arrives.
- Separate types for payloads: `CreateSpoolDto`, `UpdateSpoolDto` (usually `Partial` of create), and a query type `SpoolQuery`.

### Shared shapes (`core/models/common.model.ts`)

```ts
export interface ListQuery<TFilter = Record<string, unknown>> {
  readonly page: number;          // 0-based
  readonly pageSize: number;
  readonly sort?: { readonly field: string; readonly direction: 'asc' | 'desc' };
  readonly search?: string;
  readonly filters?: Partial<TFilter>;
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly total: number;
}

export interface AppError {
  readonly code: 'NOT_FOUND' | 'VALIDATION' | 'CONFLICT' | 'FORBIDDEN' | 'RULE_VIOLATION' | 'UNKNOWN';
  readonly message: string;
  readonly details?: unknown;
}

export interface RuleResult {
  readonly allowed: boolean;
  readonly reason?: string;
}
```

### Repository contract

Every entity has an abstract class, which doubles as the injection token:

```ts
export abstract class SpoolRepository {
  abstract list(query: SpoolQuery): Observable<Page<Spool>>;
  abstract getById(id: string): Observable<Spool>;
  abstract create(dto: CreateSpoolDto): Observable<Spool>;
  abstract update(id: string, dto: UpdateSpoolDto): Observable<Spool>;
  abstract delete(id: string): Observable<void>;
}
```

Rules:

- Repositories return `Observable`s, because the real backends are async. Mock versions simulate latency with a shared helper (`MOCK_LATENCY_MS`, default 300) so loading states are designed from day one.
- Domain-specific operations (for example `issueMaterial`, `signOffFitUp`, `recordNdtResult`) are explicit repository methods, not generic `update` calls, because in phase 2 and 3 they become RPCs or API endpoints.
- Repositories throw only `AppError`. They translate backend errors into it.
- Bind implementations in `app.config.ts`, in one block:

```ts
// Repository bindings: the only place that knows which backend is used.
{ provide: SpoolRepository, useClass: MockSpoolRepository },
// phase 2: useClass: SupabaseSpoolRepository
// phase 3: useClass: HttpSpoolRepository
```

### Mock data

- Lives only in `core/mock-data`, exported as typed constants.
- **Realistic and relational**, because phase 1 exists to judge the product:
  - About 6 projects and 60 to 120 hand-shaped spools across every status.
  - Linked heat numbers with MTCs, welders, WPS, weld joints and NDT results.
  - Deliberate edge cases: NDT failures with repairs, one weld with a second failure, an expired welder, a welder expiring within 30 days, a hold point waiting for sign-off, a spool stuck for weeks, an open NCR, partial and complete shipments.
  - All IDs reference each other correctly. Add a unit test that checks referential integrity of the mock data.
- Realistic Abu Dhabi data (user decision, 2026-12-14): clients are ADNOC group companies (ADNOC Gas, ADNOC Refining, ADNOC Offshore, ADNOC Onshore) at real sites (Habshan, Ruwais, Das Island, Bu Hasa, Jebel Dhanna, Shah), and the shop is in Mussafah. Project names and scopes are invented. Never use ADNOC logos or branding, and never present the sample data as real contracts. Line numbers like `6"-P-1042-A1A`, materials like `A106 Gr.B` and `A312 TP316L`, welder IDs like `W-0231`.
- The mock repository keeps data in memory (a copy, never mutating the constants) and supports full CRUD, filtering, sorting, paging and search, so create and edit forms work during the demo.
- A seeded random helper generates bulk rows deterministically, so the grid can show hundreds of rows and every reload shows the same data.

## 6. State management

- Feature state uses **signal stores**: one `@Injectable()` class per feature, provided at the feature route level (`providers` in `*.routes.ts`), with private writable signals, public readonly signals (`asReadonly()`) and `computed` selectors.
- No NgRx or other state library for the MVP.
- Standard state shape: `items`, `total`, `selected`, `query`, `loading`, `error`. Every store exposes `load()`, `setQuery()`, `select(id)` and mutation methods that call the repository, update signals and notify through `NotificationService`.
- Stores call rule functions (section 12) before mutations and expose `RuleResult`s so the UI can disable actions and show the reason.
- Global state is limited to: current user and role, theme, and the selected project. Everything else stays in feature stores.

## 7. Forms (reactive forms only)

- **Never use `ngModel` or template-driven forms.** Typed reactive forms only, built with `NonNullableFormBuilder`.
- One builder function per form, next to its component (`spool.form.ts`), returning a typed `FormGroup`:

```ts
export function buildSpoolForm(fb: NonNullableFormBuilder) {
  return fb.group({
    spoolNo: fb.control('', [Validators.required, Validators.pattern(SPOOL_NO_REGEX)]),
    lineNo: fb.control('', Validators.required),
    sizeInch: fb.control<number | null>(null, [Validators.required, Validators.min(0.5)]),
    material: fb.control<MaterialGrade | null>(null, Validators.required),
  });
}
export type SpoolForm = ReturnType<typeof buildSpoolForm>;
```

- Validation messages come from `messages.constants.ts` through one shared error-message helper or pipe, never written per field.
- Reusable and cross-field validators go in `shared/validators` as pure, unit-tested functions (for example "welder qualification must be valid on the weld date").
- Material form fields everywhere (`mat-form-field`, `mat-select`, `mat-datepicker`, `mat-autocomplete`, `mat-slide-toggle`), `appearance="outline"` set once through `MAT_FORM_FIELD_DEFAULT_OPTIONS`, consistent density.
- Create and edit share one form component, driven by an optional entity input. Short forms open in a dialog; long forms use a full page or stepper.
- Submit buttons are disabled while the request is in flight. Success shows a snackbar; failure shows an inline error.
- `unsavedChangesGuard` warns before leaving a dirty form.
- Phone-first screens (scan, fit-up, weld log) use touch targets of at least 48px and no more than 2 to 3 inputs per step.

## 8. Data grid (single reusable wrapper)

- One shared component, `app-data-grid`, wraps AG Grid Community. **Feature screens never use `ag-grid-angular` directly.**
- Inputs: `columnDefs`, `rows`, `total`, `loading`, `query`, `selectionMode`. Outputs: `rowClicked`, `selectionChanged`, `queryChanged` (one event carrying page, sort, filters and search).
- Defaults live in `grid.constants.ts`: sortable, resizable, floating filters, pagination with standard page sizes, row height, overlay templates.
- Register AG Grid modules once at app start, importing only the modules used.
- Theme AG Grid with its Theming API, driven by the design tokens in `styles/_grid.scss`, so the grid matches Material in light and dark mode.
- Reusable cell renderers in `shared/components/data-grid/renderers`: status chip, date, progress bar, action menu, file link, boolean icon. Column definitions use these, never inline HTML strings.
- Column definitions live in a `*.columns.ts` file per screen, not in the component class. Header names come from constants.
- Every grid has: empty state, loading overlay, CSV export, column visibility control, and column state saved in local storage (key from `grid.constants.ts`).
- Build for **server-side paging semantics from the start**: the grid emits a `ListQuery` and renders a `Page<T>`, even though phase 1 is in memory.

## 9. UI and design system

Goal: modern, clean, calm. A well-designed internal tool, not a template.

- **One theme** defined with the Material M3 theming API in `_theme.scss`: one primary hue and a neutral surface. Light and dark mode through the same tokens, toggled by a class on `<html>` and remembered in local storage.
- **Design tokens** as CSS variables in `_tokens.scss`: 4px spacing scale, radii, elevation, and the status colors (`neutral`, `info`, `success`, `warning`, `danger`) with matching on-colors, used by every chip, badge and chart.
- **Status colors are identical everywhere**: grid, spool timeline, dashboard, charts.
- Typography: Inter with a small fixed scale (page title, section title, body, caption) mapped to Material typography levels. No arbitrary font sizes.
- Layout: collapsible left sidenav (icons plus labels), slim top toolbar (project switcher, global search, notifications, user menu, dev role switcher), content area with a max width and consistent padding.
- Every page has: `app-page-header` (title, breadcrumb, primary action), a filters bar where relevant, content, and designed loading, empty and error states.
- One primary action per screen. Secondary actions go in menus.
- **Spool detail is the heart of the product:** header with status, key facts and QR code; a vertical timeline of stages; tabs for Materials, Welds, Inspections, Files and History.
- Dashboard: stat cards, spools-by-stage chart, bottleneck view (where spools pile up and for how long), expiring welder list, recent activity.
- Motion: subtle only. Respect `prefers-reduced-motion`.
- Responsive: desktop first for management screens, mobile first for scan and floor screens. Check at 360px, 768px and 1280px.
- Accessibility (WCAG AA): labels on all controls, visible focus, color never the only signal (status chips also carry an icon and text), keyboard-navigable dialogs and menus, sufficient contrast in both themes.
- Material components first. Build a custom component only when Material has no equivalent, and put it in `shared`.
- RTL readiness for Arabic: logical CSS properties only (`margin-inline-start`, `padding-inline`, `inset-inline-end`), never `left`/`right`. All strings in constants. Icons that imply direction must flip.

## 10. Routing

- Every feature route is lazy loaded with `loadChildren` (feature routes file) or `loadComponent`.
- Path segments come from `route-paths.constants.ts`. Route `data` carries breadcrumb and required permission; route `title` is set on every route.
- Guards (functional): `authGuard`, `permissionGuard`, `unsavedChangesGuard`. In phase 1 they read a fake current user from the mock auth service, so role-based menus work in the demo.
- Pages call the store's `load()` (or use a resolver) and show skeleton or spinner states while loading.
- Use `withComponentInputBinding()` so route params arrive as signal inputs.
- A wildcard route shows the designed 404 page in `features/not-found`.

## 11. Roles and permissions

- Roles enum: `Admin`, `Manager`, `StoreKeeper`, `Foreman`, `QcInspector`, `Dispatch`, `DocumentController`, `ThirdPartyInspector`, `Client`.
- Actions are a `Permission` enum (for example `SpoolCreate`, `WeldLog`, `NdtRecord`, `ShipmentRelease`).
- `permissions.constants.ts` maps each role to its allowed permissions. One `PermissionService.can(permission)` method (signal-based) is the only check. Templates use `@if (can(Permission.SpoolCreate))` or a small `appHasPermission` directive. Never scatter `role === ...` checks.
- In phase 1, a dev-only role switcher in the toolbar lets the demo show each role's view.
- UI permission checks are convenience only. Phase 2 enforces the same rules with Supabase Row Level Security.

## 12. Business rules as pure functions

Put these in `core/utils/rules/`, one file per rule area, each with a unit test. Stores use them to block mutations; the UI uses them to disable actions and show the reason. The backend enforces them again in later phases.

1. Material can be issued to a spool only with an accepted heat number and an attached MTC.
2. Welding cannot be logged before fit-up is signed off.
3. A weld cannot use a welder whose qualification has expired on the weld date, or a WPS that does not cover the material.
4. A failed NDT weld requires repair, then retest. Repair count is tracked. A second failure on the same joint raises an alert.
5. Final QC cannot pass with an open NCR or an incomplete NDT percentage.
6. Dispatch includes only released spools.
7. Edits to signed records are recorded in an audit log, with who, when, old and new values.

Every rule function is pure (no `inject`, no `Date.now()`; pass the current date in) and returns a `RuleResult` (`{ allowed: boolean; reason?: string }`), with the reason text coming from `messages.constants.ts`.

## 13. Naming and code style

- Files: `kebab-case`, using the **short style that the current Angular CLI generates** (`spool-list.ts`, class `SpoolList`). Keep suffixes for non-components: `.store.ts`, `.repository.ts`, `.model.ts`, `.enum.ts`, `.constants.ts`, `.columns.ts`, `.form.ts`, `.mock.ts`, `.spec.ts`.
- Classes and types: `PascalCase`. Constants: `UPPER_SNAKE_CASE`. Enums: `PascalCase` names and members, `UPPER_SNAKE` string values.
- Component selectors prefixed `app-`; directive selectors prefixed `app` in camelCase.
- Observables end with `$`. Signals do not.
- TypeScript `strict` mode plus `noImplicitReturns`, `noPropertyAccessFromIndexSignature`, `noUncheckedIndexedAccess`, `noImplicitOverride`. Angular `strictTemplates`.
- No `any`; use `unknown` and narrow. No non-null assertions (`!`) without a comment explaining why.
- No commented-out code. No `console.log` in committed code.
- Prettier formats everything. ESLint errors block commits (Husky and lint-staged, once the folder is a git repo).
- Comments explain why, not what.

## 14. Error handling and loading

- A global `ErrorHandler` logs the error and shows a generic snackbar.
- An HTTP interceptor maps HTTP errors to `AppError` (phase 3).
- Every list and detail page has three designed states: loading, empty, and error with a retry action.
- Destructive actions always go through the shared `confirm-dialog`.
- Snackbars and toasts go through one `NotificationService`, never `MatSnackBar` directly from features.

## 15. Testing

- Unit tests for: rule functions, validators, stores, pipes, utils, mock repository filtering/sorting/paging, and mock data referential integrity.
- Component tests for the grid wrapper, status chip and spool form.
- Playwright flows: create a spool, log a weld, fail an NDT and repair it, dispatch a released spool.
- Tests use the mock repositories, which is another reason the repository layer exists.
- Every bug fix comes with a test that fails without the fix.

## 16. Supabase migration (phase 2)

Angular plus Supabase is the chosen MVP stack: Postgres, auth, file storage (MTCs, NDT reports, photos), Row Level Security and realtime without writing a backend. Rules:

- **Never call Supabase from components or stores.** Only `core/repositories/supabase/*` touches `@supabase/supabase-js`, through one `SupabaseService` that owns the client.
- **Map at the edge.** Supabase returns `snake_case` rows. Each repository maps rows to domain models and back. Nothing outside the repository sees `snake_case`.
- **Generate database types** with the Supabase CLI and use them only inside the repository layer.
- **Only the anon (publishable) key goes in the Angular app.** The service role key never appears in frontend code, environment files or the repository.
- **Enforce rules in the database**, not only in Angular: constraints, triggers or Postgres functions (RPC) for rules like "no welding before fit-up sign-off". UI checks are advisory.
- **Row Level Security on every table** from day one, keyed on organization and role. Every table has `organization_id`.
- **Storage buckets** for MTCs, NDT reports and photos, accessed through signed URLs.
- **Audit trail** through triggers writing to an `audit_log` table.
- **Gulf data residency:** confirm which Supabase regions are acceptable to each client before the first paid pilot. Self-hosting or another provider is the fallback.
- Migrations are SQL files in version control (`supabase/migrations`).

## 17. ASP.NET Core migration (phase 3)

- Add `Http*Repository` classes that call the API, and change the provider bindings. Nothing else in Angular changes.
- DTOs and enum string codes stay identical to the API contract. Generate a TypeScript client from OpenAPI (NSwag or `openapi-typescript`) and use it only inside the repositories.
- `AuthService` keeps the same interface; its implementation switches from Supabase Auth to JWT from the API.
- Postgres vs SQL Server differences (JSON columns, arrays, enums, RLS) are a backend concern only, because models are domain-first and repositories map data.

## 18. Definition of done for any screen

- [ ] Uses only shared components, constants, stores and repositories. No hardcoded strings, routes or colors.
- [ ] Typed reactive form wherever input is needed.
- [ ] Any table goes through `app-data-grid`.
- [ ] Loading, empty and error states designed.
- [ ] Works at 360px, 768px and 1280px, in light and dark mode. Keyboard and screen reader basics checked.
- [ ] Role permissions applied.
- [ ] Business rules enforced through `core/utils/rules`, with reasons shown on disabled actions.
- [ ] `ng lint`, `ng build` and tests pass. No `any`. Tests added for any logic.
- [ ] Mock data shows a realistic range, including edge cases (failed NDT, expired welder, blocked spool).

## 19. Build order

Work in this order. **Stop after each step**, summarize what changed, and wait for review before starting the next.

1. **Setup:** Angular project, Material M3 theme, tokens, Inter font, Material Symbols, ESLint with boundary rules, Prettier, strict TypeScript, path aliases, folder skeleton.
2. **Core:** enums, models, common shapes, constants, repository abstractions, mock data with seeded generator, mock repositories, rule functions with tests.
3. **Shared and layout:** shell (sidenav, toolbar, theme toggle, role switcher), page header, stat card, status chip, data grid wrapper with renderers, confirm dialog, QR code, empty and error states, notification service.
4. **Spools:** list with the grid, detail page (timeline and tabs), create and edit form, printable QR label.
5. **Materials:** receiving form, heat numbers and MTCs, issue to spool.
6. **Welding:** weld log, welder and WPS registers with expiry alerts.
7. **Quality:** inspections, NDT with the repair loop, NCRs, hold-point sign-off.
8. **Dispatch:** packing list and shipments.
9. **Dashboard and reports**, including the bottleneck view.
10. **Permissions pass:** apply role permissions and the definition of done across every screen.

**Painting department (2026-12-19):** built as its own step after step 10, at the user's request: overview by project, items register with Excel import, receive delivery, record work with live QC checks, item detail with a step timeline, and paint systems. Fabrication is switched off in the menu until the user asks for it back.
