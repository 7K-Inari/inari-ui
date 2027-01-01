# Adoption analytics, DORA, and RICE — implementation ledger

## Authority and inputs

- Task: M2W2 Implement adoption analytics UI (`5d13e144-9bc2-4843-a1ad-1bbee80f9c74`).
- Parent: Design inari metrics assessment (`b0889232-1ace-487f-bd77-b9160b304eaa`).
- Approved backend specification: `c837fc4d-608f-445f-93af-23855111ad05`.
- Merged server contract: inari-server #326, main `9d2ac8dee81e7b8b6bb49027efc009d36302acbd`.
- Merged semantics: inari-docs #45, main `8585b7192582a26b3bb8d6defdb7e2a4b784f0a2`.
- OpenAPI artifact: `ghcr.io/7k-inari/inari-server-openapi:main-9d2ac8d`.
- Immutable digest: `sha256:0b5b85952c2ef85440139cd73c396a487034965353f692b3be37db3992b3aa15`.
- Design system actually present on current main: **`7k-design-system` 1.5.4**.
- UI baseline: current `origin/main` at `e54baf7` (UI 2.4.1), not the older inventory checkout.

### Design-reference and visual-verification disclosure

The user explicitly confirmed that no task-related Penpot designs exist and directed direct implementation without a design-reference gate. No Penpot file, board, component, or token was created or edited. There are therefore **no task-related Penpot deep links**. Live Penpot was also unavailable during inventory (`No Penpot sessions are connected`).

Playwright images under `tests/ui/adoption.spec.ts-snapshots/` are implementation regression baselines. They are not approved design references, live Penpot verification, or visual-design approval.

## TOUCHED-ARTIFACTS ledger

| Artifact | Files | Responsibility |
| --- | --- | --- |
| Server contract | `openapi/openapi.yaml`, `src/api/__generated__/schema.ts`, `package.json` | Server-first sync of the immutable adoption/RICE/login contract; only `inariServerSpecVersion` changes in package metadata |
| Adoption/DORA adapters | `src/api/adoption.ts`, `src/api/activity.ts` | Generated-type rolling/current/monthly reads and exact two-field login event |
| RICE adapters | `src/api/rice.ts` | Exact-owner list/get/create/patch/Reach/scores/finalize/revision calls; opaque list cursors and numeric revision `after` |
| Permission lifecycle | `src/api/me.ts`, `src/auth/permissions-context.tsx` | Defensive `canViewAdoption`/`canDraftRice`/`canManageRice` hints; loading/ready/unavailable/retry states |
| Analytics guards | `src/auth/analytics-permissions.ts`, `src/auth/require-analytics.tsx` | Capability-only org rules, platform `org_creator` hint, ALL_TENANTS and forbidden states |
| Authentication login | `src/auth/auth-context.tsx`, `src/auth/login-events.ts` | Fresh-authentication-only producer; deterministic per-org UUIDv8 retry; no refresh/clickstream events |
| Shared primitives | `src/lib/time.ts`, `src/lib/use-keyset-pagination.ts`, `src/components/keyset-pagination.tsx` | Exact UTC/month helpers, cursor history/reset/repetition detection, DS Next/Previous controls |
| Adoption presenters | `src/pages/adoption/adoption-view.tsx`, `metric-card.tsx`, `freshness-panel.tsx`, `format.ts`, `error-notice.tsx`, `window-selector.tsx` | Exact provenance, statuses, features, cluster states, trends, small cohorts, stale last-good values, and errors |
| Adoption request state | `src/pages/adoption/use-adoption-resource.ts` | Cancellation and scope/org/window/token-keyed last-good isolation |
| Organization adoption/DORA | `src/pages/adoption/adoption-page.tsx`, `dora-page.tsx` | Organization rolling view and monthly five-metric unknown presentation |
| Instance adoption/DORA | `src/pages/adoption/platform-adoption-page.tsx`, `dora-page.tsx` | Independent instance summary, paginated per-organization details, and platform monthly view |
| RICE list/create | `src/pages/rice/rice-proposal-list.tsx`, `rice-proposal-form.tsx` | Filters, cursor pages, role-aware create, typed Reach, validation, pending and API failures |
| RICE detail | `src/pages/rice/rice-proposal-detail.tsx`, `rice-reach-form.tsx`, `rice-scores-form.tsx` | CAS metadata/Reach/score mutations, conflict review with preserved edits, finalization and immutable status |
| RICE validation/history | `src/pages/rice/rice-validation.ts`, `rice-revision-history.tsx` | Unicode/exact score rules, error classification, server-score formatting, full immutable revision/Reach history |
| Routes/navigation | `src/routes.tsx`, `src/layout/nav.ts`, `src/layout/sidebar.tsx` | Lazy org/platform routes, Govern links, and admin-only Instance group |
| Mock contract | `src/mocks/fixtures/adoption.ts`, `fixtures/rice.ts`, `fixtures/m6.ts`, `src/mocks/handlers.ts` | Typed fixed states, role overrides, stateful CAS/immutable RICE records, no actor/timeline analytics payloads |
| Unit/component tests | `src/api/__tests__/{adoption,activity,rice,me}.test.ts*`, `src/auth/__tests__/`, `src/lib/__tests__/`, `src/pages/{adoption,rice}/__tests__/`, `src/mocks/__tests__/analytics-handlers.test.ts` | Contract, role, formatting, state, workflow, privacy, cursor, and mock-server verification |
| Browser tests | `tests/ui/adoption.spec.ts` | 1440px/390px axe, overflow, targets, keyboard, workflows and implementation images |
| Implementation images | `tests/ui/adoption.spec.ts-snapshots/` | Twelve new desktop/rail/mobile baselines for organization adoption, instance adoption, DORA, and finalized RICE history; six existing nav-affected images intentionally refreshed |

`src/index.css` and the design-system package are unchanged. No token, color, font, radius, DS component, backend, deployment, chart, or cluster artifact was added.

## Routes and per-screen specifications

| Route | Audience / permission | Endpoint and interaction |
| --- | --- | --- |
| `/:tenant/adoption?window=24h|7d|30d` | `analytics.read` | Organization rolling aggregates, URL-driven UTC window, current/rolling cluster separation, three feature cards, exact freshness/provenance, DORA link, refresh/retry |
| `/:tenant/adoption/dora?month=YYYY-MM` | `analytics.read` | Organization reviewed month, latest-completed-month default, month validation, five existing DORA definitions and unknown/no_reviewed_result |
| `/platform/adoption?window=...` | Platform `org_creator` | Independent instance distinct totals plus bounded organization pages; details use the already returned aggregate and do not call organization-only APIs |
| `/platform/adoption/dora?month=YYYY-MM` | Platform `org_creator` | Instance monthly DORA; no averaging or inference from organization values |
| `/:tenant/rice-proposals?status=...` | `analytics.read` | Status-filtered proposal pages, server score/revision/updated values, draft-aware create action |
| `/platform/rice-proposals?status=...&org=...` | Platform `org_creator` | All instance/organization records; optional exact organization UUID filter; instance-owned create |
| `/:tenant/rice-proposals/new` | `analytics.rice.draft` | Metadata plus typed Reach population/window; first immutable Reach snapshot; validation and pending guards |
| `/platform/rice-proposals/new` | Platform `org_creator` | Instance-owned draft only; no claim of platform-created organization ownership |
| `/:tenant/rice-proposals/:proposalId` | Read plus separate draft/finalize capabilities | Metadata edit and Reach refresh require draft; scores/finalize require manage; conflict review and immutable history remain readable |
| `/platform/rice-proposals/:proposalId` | Platform `org_creator` | Same workflows through exact platform item routes while preserving returned owner scope |

### Responsive behavior

- **1440px:** existing AppShell/sidebar, DS grid/stat cards, multi-column provenance and feature layouts, DataTable for bounded organization/proposal rows.
- **390px:** existing Drawer navigation, single-column form/provenance layouts, DataTable stacked labels, wrapping reason/source/version strings, and no horizontal document overflow.
- All visible interactive targets are at least 24×24 CSS px in the mobile browser suite.
- Screenshot capture expands the internal app scroller only during image creation; runtime audits always run against the unmodified shell.

## State matrix

| State | Implemented behavior |
| --- | --- |
| Loading | Labelled skeleton/status; no fabricated zero or stale content |
| Fresh zero | Actual `0`/`0%`, positive denominator where applicable, and explicit no-activity/no-use copy |
| `not_applicable` | Zero eligible organizations, `0 / 0`, no percentage or trend |
| Unknown | Em dash plus textual status, exact reason code, and explanation; never a zero fallback |
| Stale with last good | Current value remains unknown; same-key last-good value is labelled with its prior exact asOf |
| Stale without last good | Unknown values and stale metadata only |
| Hard error before data | Danger/permission-specific Alert with Retry; no metric content |
| Hard error after good data | Error Alert plus explicitly labelled historical content; current freshness is not claimed |
| Refresh error | Last-success/source-watermark metadata remains visible and is never advanced locally |
| Previous history missing/stale | Current value remains; comparison is unknown with reason |
| Zero-baseline trend | Absolute count/percentage-point change remains; relative change is explicitly unavailable |
| Positive/negative/no-change trends | Signed values and textual units; color is supplemental |
| Small cohort | Actual 1–4 user value remains visible with textual small-cohort notice |
| Cluster states | Registered/connected/recently-active current values use observedAt/recentWindowStart; actively managed uses rolling asOf/trend |
| Feature states | Enabled/eligible, configured, and used remain independent; numerator/denominator remain visible |
| Admin empty page | Explicit empty page without changing independent instance totals |
| Pagination error/repeated cursor | Error plus retry/reset; filters/windows/orgs reset cursor identity; no loop |
| No reviewed DORA | Five null values show unknown/no_reviewed_result; no healthy zero, rating, estimate, or real-time calculation |
| Forbidden | Explicit hint denial or backend 403 shows a permission state and no protected data |
| Permission loading/unavailable | Loading is not denial; unavailable hints offer retry |
| Org switch / ALL_TENANTS | Existing overview switch contract; request/last-good/form/cursor state cannot leak across scope; ALL_TENANTS org calls are blocked |
| RICE validation | Field errors, aria-invalid/describedby, first-invalid focus, and no invalid API call |
| Reach unavailable | 503 preserves input and the existing Reach snapshot; no local record/revision is fabricated |
| Revision conflict | Local edits are preserved and saves disabled until latest head is reviewed; no automatic retry |
| Finalized | Read-only immutable record and history; no edit/reopen/delete/finalize control |
| Incomplete finalization | 422 leaves draft state/history unchanged and displays the requirement |
| Mutation pending/success | Duplicate submissions are guarded; only returned heads update UI and trigger history refresh |
| History | Full revisions include values, Reach provenance, change kind, and timestamps; no actor identity or activity timeline |
| Not found | Scoped 404 state and return link; no editable empty proposal |

## Design-to-code mapping

| Surface | Installed DS/shared implementation |
| --- | --- |
| Page title/breadcrumb | Existing `PageHeader`, `.page-header-*`, `.mono-label` |
| Metric values | DS `Stat` with existing `.stat-card`, `.mono-data`, and tabular numeric roles |
| Cards | DS `Card` with existing `.card-header`/`.card-body` |
| Status and cohort labels | DS `Badge` with textual `variant=success|info|warning|danger|neutral`; never color alone |
| Errors/warnings/information | DS `Alert` with explicit role and retry/action text |
| Empty content | DS `EmptyState` with title/body/action |
| Loading | Existing `LoadingState` and DS `Skeleton` |
| Tables | DS `DataTable`/`DataTableColumn`, including mobile labels |
| Forms | DS `FormGroup`, `Input`, `Select`, `Textarea`, native labels and aria error associations |
| Buttons/confirmation | DS `Button`; existing `useConfirm`/DS `Modal` for irreversible finalization |
| Navigation | Existing AppShell, NavLink, Tooltip, Drawer and lucide exports |
| Color/typography/spacing | Existing `--bg-*`, `--text-*`, `--border-*`, `--status-*`, `--font-*`, and `--space-*` roles through shared classes |
| Layout | Existing Tailwind layout utilities only; no new stylesheet or raw color values |

## All 17 product decisions — implementation and test traceability

| # | Implementation proof |
| --- | --- |
| 1. MVP | Org/admin adoption, DORA, and RICE routes have route and browser coverage |
| 2. Active user | Visible definition/exclusions; fresh-auth login producer tests prove refresh/polling do not emit activity |
| 3. Active organization | Active user OR managed-operation copy; current recency is not presented as active-org evidence |
| 4. Cluster states | Four independent fields/timestamps and component fixtures cover distinct combinations |
| 5. Feature adoption | Only deployments/approvals/fleet_rollouts; eligibility/configuration/use and rate fractions are separately rendered |
| 6. Windows | Rolling 24h/7d/30d query tests and UTC month/bounds tests preserve exact boundaries |
| 7. Attribution | Freshness/provenance panel shows rule/source metadata and fixed event-time explanation; no heuristic attribution is added |
| 8. Visibility/privacy | Guard/403/nonmember/admin tests; analytics fixtures contain no user identifiers or activity timelines; small cohorts remain visible |
| 9. Typed Reach | Create/refresh generated enums and snapshot tests cover value, bounds, query/rule versions, aggregate asOf, and evaluation time |
| 10. RICE authorization | Draft-only/read-only/manager/admin matrices verify controls and exact API paths |
| 11. DORA | Five existing definitions and null unknown/no_reviewed_result tests; no collector/estimate/attribution behavior exists |
| 12. Freshness | Exact last success/watermark/coverage/observedAt values and stale/unknown states are displayed, not inferred locally |
| 13. Retention/backfill | No UI backfill/retention control or invented history; unavailable source history remains unknown |
| 14. Empty populations | Tests distinguish fresh 0%, zero-eligible not_applicable, and missing/stale unknown |
| 15. Sources | Only fixed `{version,eventId}` login body leaves the browser; no clickstream/arbitrary analytics payload exists |
| 16. Unique users | Instance fixture deliberately uses 7 where displayed org rows sum differently; tests reject summation |
| 17. Trends | Positive/negative/no-change, missing history, zero baseline, count versus percentage-point, and unknown comparisons are tested |

## Verification evidence

### Executed and passing at this ledger revision

- `npm run sync:api -- main-9d2ac8d` — immutable pull and generation passed; pulled digest matched the required SHA-256.
- `npm run codegen` — generated output passed repeatedly.
- `./scripts/check-api-drift.sh main-9d2ac8d` — PASS; snapshot covers every target artifact path.
- Generated privacy search — no `actorSubject`, `actor_subject`, `actorClass`, `activityTimeline`, `userTimeline`, or `auditPayload` in analytics DTOs.
- Focused adapter suite — 75 tests PASS.
- Adoption unit/component suite — 31 tests PASS, including request identity, unknown organization scope, and last-known-label restrictions.
- RICE validation/list/create/detail suites — 12 + 5 + 5 + 11 tests PASS.
- Route/sidebar suite — 23 tests PASS.
- Default analytics MSW contract — 2 tests PASS, including CAS/finalized/immutable history.
- `npm run typecheck` and `npm run lint -- --quiet` — PASS after each vertical.
- `ADOPTION_NONVISUAL=1 npm run test:ui -- tests/ui/adoption.spec.ts --project=desktop --project=mobile` — **32/32 PASS** with axe WCAG 2 A/AA/2.2 AA, overflow and mobile target checks.
- `npm run test:ui:update -- all tests/ui/adoption.spec.ts --project=desktop --project=mobile` — **32/32 PASS** with implementation baselines written/reviewed.
- `npm run test:ui:update -- all tests/ui/adoption.spec.ts --project=rail` — **16/16 PASS** with the four rail baselines written/reviewed.

### Exploratory limitation: light theme

An exploratory light-theme axe run was **NOT_PASSED**. It found existing DS-level contrast failures in shell group labels, active navigation, buttons, muted metadata, and danger text (ratios including 3.65, 4.07, 2.71, 3.33, and 3.29 against required 4.5). This task does not modify DS tokens or claim that the optional light theme meets WCAG AA. The required default-dark adoption/DORA/RICE browser states pass the axe checks above. The light-theme result is a residual design-system follow-up, not hidden or reclassified as a pass.

### Final native checks

- `npm test -- --maxWorkers=4` on the final remediated tree — **PASS: 137 test files, 1,056 tests**. Bounded workers avoid local one-second Testing Library query timeouts under heavy parallel load; earlier contention-only failures also passed when rerun directly.
- `npm run build` — **PASS**; production Vite build completed.
- `npm run typecheck` and `npm run lint -- --quiet` — **PASS** on the complete change set.
- Full `npm run test:ui` — **PASS: 430 passed, 62 intentionally project-skipped, 0 failed** on desktop/rail/mobile after the scoped baseline updates.
- Initial draft CI run [53103517346](https://github.com/7K-Inari/inari-ui/actions/runs/53103517346): `contract` and `verify` PASS; `ui-tests` FAILED on four additional nav-affected baselines (templates scaffold, all-tenants, settings exemptions, overview). The downloaded CI images were visually reviewed, copied to those four baselines, and all four targeted scenarios then passed locally. Remediation CI run [53105040033](https://github.com/7K-Inari/inari-ui/actions/runs/53105040033) at `f9ae2bf` is **PASS**: `contract` 13s, `verify` 2m4s, and `ui-tests` 10m35s. Any subsequent ledger-only head is evaluated by the current PR checks and linked in the task handoff.

### Independent secondary-agent Review and adversarial QA

- Initial secondary-agent Review at `fa3376d`: **FAIL**. It identified post-success 403 retention in adoption (`src/pages/adoption/use-adoption-resource.ts:63-70`) and RICE detail (`src/pages/rice/rice-proposal-detail.tsx:242-262`), stale DORA org/month data (`src/pages/adoption/dora-page.tsx:170-172`), create-form tenant leakage (`src/pages/rice/rice-proposal-form.tsx:163-168`), Previous→Next cursor rejection (`src/lib/use-keyset-pagination.ts:30-41`), stale next-cursor controls, cross-form pending mutations, URL/filter divergence, and fixed cross-tenant mock owner IDs (`src/mocks/handlers.ts:625-628`). These line references identify the reviewed defective revision, not the remediated head.
- First remediation re-review: seven findings resolved, but **FAIL** remained for forbidden conflict-review reads and post-success 404 RICE detail retention. Terminal 403/404 handling now covers both resource and review/mutation errors; 409 conflict review, 422 incomplete finalization, 503 Reach-unavailable behavior, and finalized immutability remain separate.
- Added hostile regressions for post-success 403/404, forbidden conflict review, delayed org/window/month/same-key responses, malformed revision cursors, rejected-cursor reset, Previous→Next and true repeated cursors, stale cross-filter cursors, create-form tenant isolation, URL-history synchronization, pending create/network failure, shared CAS busy controls, formatter non-finite/tiny-value boundaries, and distinct stable mock tenant ownership/filtering.
- Final secondary-agent Review on the production remediation: **PASS**, including terminal 403/404 suppression, pending reload/retry isolation, preserved transient/conflict/finalized behavior, and all prior findings. The reviewer independently passed RICE detail 17/17, typecheck, lint, and diff checks. Explicit delayed Retry-after-review-403 assertions and the list timing fix were added afterward without another production change. This is secondary-agent code review, not independent human approval.
- Final author adversarial QA: **PASS**. Full unit is **137 files / 1,056 tests PASS**; final `npm run test:ui -- tests/ui/adoption.spec.ts` is **48/48 PASS** across desktop/rail/mobile, including axe, overflow, mobile targets, keyboard/focus return, CAS conflicts, and immutable finalized history.
- Remediation commit `38fa0d58ba103e5b69bcbde784852e3d9ea0d128`: CI run [53114470619](https://github.com/7K-Inari/inari-ui/actions/runs/53114470619) is **PASS** (`contract` 22s, `verify` 1m42s, `ui-tests` 10m22s). The final full local Playwright result and any documentation-only head are recorded separately after execution.

### Not run / not claimed

- Million-fact scale: **NOT_RUN**.
- Live backend/monitoring backend, deployment, production/scale/HA/DR/RTO evidence: **NOT_RUN** and not claimed.
- DORA has no reviewed machine-readable source; organization and instance values remain `unknown/no_reviewed_result`.
- No Penpot/live design-reference verification was performed or claimed.
- The `main-*` pin is draft-only. Before release, explicitly re-sync to a released server OpenAPI version; the existing release workflow otherwise rejects it.
