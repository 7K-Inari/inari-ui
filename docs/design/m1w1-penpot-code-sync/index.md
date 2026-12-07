# M1W1 — Authoritative Penpot drift inventory

- **Mode:** SYNC MODE, extraction-only S1/S2/S5; S3 code propagation skipped.
- **Penpot mode:** MODE B — remote (`penpot-remote` MCP).
- **DS source:** [7K Design System](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) (`12a76929-1c9e-81ad-8008-ca822821d110`), **revn 331 captured from the direct file**. [Read me](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110?page-id=44f22036-9290-802a-8008-caf3f8a6de3e) inspected (72 text nodes).
- **Inari source:** [Inari Console](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba) (`58349be9-a075-8103-8008-ccc4498f00ba`), **revn 1804**; the live revn-1805 gate confirmed no board-content change.
- **Canonical manifest:** `docs/design/sync/manifest.json`.
- **Working exports:** `docs/design/m1w1-penpot-code-sync/screenshots/` — 33 PNGs (20 prior + 13 revn-1804 references), visually inspected, **uncommitted**.
- **Boundaries:** no Penpot edits, production/DS/test/package/generated/CI edits, worktrees, PRs, merges, or releases.

## Drift result

No prior `docs/design/sync/manifest.json` existed, so this is a **full first inventory**, not evidence that every code target needs modification. The manifest contains every tracked item with stable ID, deep link, fingerprint, concise baseline note, and read-only code-owner/target mapping. Explicit user decisions first advanced the canonical Inari baseline to **revn 1800** for 29 scoped records and then to **revn 1804** for the scoped Deliver re-baseline and 13 promotions. These are revision-gated canonical updates, not assertions of substantive design edits.

| Status | Count | Meaning |
|---|---:|---|
| ADDED | 667 | Newly approved baseline objects, including 13 promoted screens; not a code-change instruction |
| CHANGED | 14 | Scoped revn-1804 structural re-baselines; historical node comparison remains UNRESOLVED |
| REMOVED | 0 | No prior manifest exists |
| NO-OP | 9 | Inari token sets whose IDs/raw values exactly mirror DS |
| EXCLUDED | 0 | No REVIEW exclusions; all 85 screens are approved |
| CONFLICT | 0 | All eight source-access/token prerequisites resolved |
| RESOLVED | 8 | DS revn + DS Read me captured; six shadow mappings confirmed usable as raw tokens |

### Inventory by owner/kind

| Owner | Kind | Count | Canonical code target(s) |
|---|---|---:|---|
| 7K-Hiroba-argocd | inari_screen_board | 1 | `7K-Hiroba-argocd/ui/src/ClusterTab.tsx`, `7K-Hiroba-argocd/ui/src/CatalogCard.tsx`, `7K-Hiroba-argocd/ui/src/health.ts` |
| 7k-design-system | ds_color_asset | 24 | `7k-design-system/src/css/tokens.css` |
| 7k-design-system | ds_component | 76 | `7k-design-system/src/css/components.css`, `7k-design-system/src/react/types.ts`, `7k-design-system/src/react/index.ts` |
| 7k-design-system | ds_component_variant | 153 | `7k-design-system/src/css/components.css`, `7k-design-system/src/react/components/Checkbox.tsx` |
| 7k-design-system | ds_token | 322 | `7k-design-system/src/css/tokens.css` |
| 7k-design-system | ds_typography_asset | 12 | `7k-design-system/src/css/tokens.css`, `7k-design-system/src/css/fonts.css` |
| inari-ui | inari_local_component | 9 | `inari-ui/src/pages/overview/stat-row.tsx` |
| inari-ui | inari_screen_board | 84 | `inari-ui/src/pages/approvals/approvals-page.tsx` |

## Approval and exclusions

The Inari **Read me** page requires a green `FINAL` pill plus matching page-level label. Components/Tokens documentation pages are not marker-scoped. At canonical revn 1804, **79 boards meet that marker rule** (66 original + 13 promoted), and six additional boards retain the user-approved exceptions from 2026-12-01, for **85 approved screens**:

| Board | Stable ID | Marker discrepancy | Export |
|---|---|---|---|
| [approvals / decision-modal](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5ebee1110a8` | No state-marker pair; explicit user approval overrides marker absence for this extraction. | `screen-approvals-decision-modal.png` |
| [cluster-addons](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-dacc84132eb2` | Green FINAL pill without required paired FINAL text label; older Read me note says REVIEW. | `screen-cluster-addons.png` |
| [cluster-addons--adopt](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-daccfa025399` | Green FINAL pill without required paired FINAL text label; older Read me note says REVIEW. | `screen-cluster-addons-adopt.png` |
| [cluster-addons--discovered](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-daccb4a998ba` | Green FINAL pill without required paired FINAL text label; older Read me note says REVIEW. | `screen-cluster-addons-discovered.png` |
| [cluster-addons--edit](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-daccd57aa01a` | Green FINAL pill without required paired FINAL text label; older Read me note says REVIEW. | `screen-cluster-addons-edit.png` |
| [cluster-addons--enable-prune](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-dacd4f27aaf6` | Green FINAL pill without required paired FINAL text label; older Read me note says REVIEW. | `screen-cluster-addons-enable-prune.png` |

No markers were repaired during the initial M1W1 extraction. Parent W6 later updated the following 13 former `REVIEW` marker pairs and verified all 13 as FINAL/#00E676 at revn 1804. They are now promoted to approved items; see the canonical-acceptance addendum below:

| Board | Stable ID | Suggested owner/target |
|---|---|---|
| [catalog / direct-chart-entry](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38edd697278` | inari-ui: `src/pages/catalog/catalog-browse.tsx, src/pages/catalog/direct-chart-wizard.tsx` |
| [deploy-wizard / direct-oci-chart](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38eb0d633ea` | inari-ui: `src/pages/catalog/direct-chart-wizard.tsx` |
| [deploy-wizard / direct-oci-chart-mobile](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f39346482bf1` | inari-ui: `src/pages/catalog/direct-chart-wizard.tsx` |
| [deploy-wizard / observability-configure](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38b265f984c` | inari-ui: `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / observability-mobile](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f39236bcf89e` | inari-ui: `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / observability-preflight-states](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38facaee85f` | inari-ui: `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / observability-review](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38dfdf6ba5f` | inari-ui: `src/pages/catalog/deploy-wizard.tsx` |
| [templates / scaffold-wizard-observability](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38e5b8e4226` | inari-ui: `src/pages/templates/scaffold-wizard.tsx` |
| [templates / scaffold-wizard-observability-mobile](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f3932eeda69f` | inari-ui: `src/pages/templates/scaffold-wizard.tsx` |
| [resource-detail / observability-lifecycle](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f391a67e81de` | inari-ui: `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resource-detail / observability-mobile](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f393aa709e4a` | inari-ui: `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resource-detail / observability-provision](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f39045c81a9e` | inari-ui: `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resource-detail / observability-ready](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f390e2c73a98` | inari-ui: `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |

## DS-owned baseline

| Set/group | Stable ID | Entries | Notes |
|---|---|---:|---|
| `primitives` | `44f22036-9290-802a-8008-caf4356c3214` | 103 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `semantic-dark` | `44f22036-9290-802a-8008-caf4356e06e7` | 49 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `semantic-light` | `44f22036-9290-802a-8008-caf4356ffe66` | 61 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `accent-7kgroup` | `44f22036-9290-802a-8008-caf43570d287` | 5 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `accent-7kminato` | `44f22036-9290-802a-8008-caf43571a700` | 5 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `accent-inari` | `44f22036-9290-802a-8008-caf435730683` | 10 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `dimensions` | `44f22036-9290-802a-8008-caf435748b60` | 41 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `typography` | `44f22036-9290-802a-8008-caf43575ab84` | 42 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| `elevation` | `44f22036-9290-802a-8008-caf43576cdfc` | 6 | Raw values + active-context resolved values + individual fingerprints in `items[]` |
| [Checkbox](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb02bcaa8529` | 6 | State: focus, default, checked, accent, disabled, Theme: dark, light |
| [Input](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb02930ef280` | 5 | State: default, focus, error, disabled, Theme: dark, light |
| [Radio](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb02be7c7972` | 6 | State: focus, default, selected, accent, disabled, Theme: dark, light |
| [Select](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb0296aa1eca` | 7 | State: closed, open, default, focus, error, disabled, Theme: dark, light, Label: on, off |
| [Textarea](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb0294ba6cae` | 5 | State: default, focus, error, disabled, Theme: dark, light |
| [Toggle](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb02c0d7f0db` | 5 | State: off, on, accent, disabled, Theme: dark, light |
| [alert / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb027353a827` | 10 | Tone: danger, warning, success, info, neutral, Theme: dark, light |
| [avatar / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `6be5400d-01f2-80de-8008-cb215177d472` | 6 | Variant: sm, default, lg, circle, accent, group |
| [badge / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb026eb50e59` | 14 | Tone: info, danger, warning, success, accent, inverted, neutral, Theme: dark, light |
| [banner / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `6be5400d-01f2-80de-8008-cb2114b5e82f` | 4 | Tone: success, warning, error, Theme: dark, light |
| [button / primary](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb023b8b04fb` | 53 | Variant: secondary, halftone, glow-accent, glow-secondary, scanline, glow, primary, danger, dots, accent, ghost, Size: lg, md, sm, icon-lg, icon, State: default, active, hover |
| [card / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb02e69cc333` | 4 | Texture: none, dots, crosshatch, Theme: dark, light |
| [color / swatch](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `6be5400d-01f2-80de-8008-cb21d5d578e4` | 2 | State: default, selected |
| [drawer / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `a1cdd285-8db2-802d-8008-cc6b32dec151` | 3 | Side: left, right, Theme: dark, light |
| [modal / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `a1cdd285-8db2-802d-8008-cc6ae9b693ea` | 4 | Size: sm, md, lg, Theme: dark, light |
| [nav / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `a1cdd285-8db2-802d-8008-cc6cae305e8f` | 3 | Accent: primary, secondary, Theme: dark, light |
| [status-dot](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `6c1c2276-2930-80a9-8008-d306d575742a` | 4 | Status: success, warning, danger, neutral |
| [tabs / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `a1cdd285-8db2-802d-8008-cc6b8cd26e5d` | 2 | Accent: primary, Theme: dark, light |
| [tag / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb0a4a762bb0` | 4 | Style: solid, outlined, inverted, Theme: dark, light |
| [toast / default](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110) | `b0728381-e638-8056-8008-cb0278d20bdc` | 6 | Tone: neutral, success, warning, danger, info, Theme: dark, light |

Additional DS records: 76 non-variant components/assets/composites, 24 color assets, and 12 typography assets. All 229 component/variant entries include main-instance IDs and structure fingerprints. `variantGroups[]` preserves ordered axes and values.

## Direct DS verification (revn 331)

The user opened the actual DS file, not only its connected library. Direct re-fingerprinting at revn **331** found:

| Check | Result |
|---|---:|
| Components/variants compared | 229 |
| Component ADDED / REMOVED / CHANGED | 0 / 0 / 0 |
| Tokens compared | 322 |
| Token ADDED / REMOVED / CHANGED | 0 / 0 / 0 |
| Variant groups / axis changes | 20 / 0 |
| Component extraction errors | 0 |

The [direct DS Read me](https://penpot.7kgroup.org/workspace/12a76929-1c9e-81ad-8008-ca822821d110?page-id=44f22036-9290-802a-8008-caf3f8a6de3e) confirms the following implementation-relevant constraints:

| Area | Finding / affected mapping |
|---|---|
| Tokens | Components bind semantic tokens, not raw ramps; status colors are meaning, not decoration. |
| Theme/accent | Dark/Light swaps all semantic tokens. The latest addendum says accent-inari maps the full `brand.primary` chain and Dark is default; `text.placeholder` uses `neutral.300` for AA on `bg.raised`. |
| Radio | Hidden magenta focus Rectangle is now hidden; text fill fixed to `#FAFAFB`. Flex row, gap 8. Circle-only usage hides Text and resizes to 16×16. Target `Radio.tsx` / `components.css`. |
| Select | Hide dropdown for closed state; text fill may need override. Label=off/on was added; closed/dark/on uses `text.secondary` and linked ChevronDown. Target `Select.tsx` / `components.css`. |
| Button | 53 variants. Flex padding does not auto-adjust after resize; manually center text. Target `Button.tsx` / `components.css`. |
| Badge | 14 variants. Default tone is info; instantiate the intended tone directly. Target `Badge.tsx` / `components.css`. |
| Variant access | Use `mainInstance().parent.variants.variantComponents()`; do not query top-level components by shared `variantProps`. |
| Modal/Drawer | Read me requires Scrim (60% black overlay). No standalone Scrim entry exists in the current registered inventory; record as a DS-gap for review, not an inferred component. |
| Code-only effects | Invert hover, glow/color-mix, noise, motion tokens, 44 ambient keyframes, and LoaderCircle spin-steps belong to CSS. Static Bg/glyph artwork is approximate; `animations.css` was added to relevant Bg and LoaderCircle target mappings. |
| Icons | Lucide, 24×24, 2px paper-white strokes; recolor per role. ExternalLink has a transparent root. |
| Light coverage | Light demo covers the core five (Button, Input, Card, Badge, Alert), not a full-coverage claim. |
| Publishing | Shared-library publish/update is a manual File-menu action; this extraction did not publish anything. |
| Historical addenda | Scrim, Chip, Progress, Breadcrumb, Pagination, IconBox, and ThemeToggle are named in notes but absent from the current 229 registered entries. Treat as DS-gaps for review, not proof of current Penpot components. |

## Inari local components

| Component | Stable component ID | Main instance | Suggested target |
|---|---|---|---|
| [/stat](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `01748e06-6db4-80d1-8008-ccf125402d7c` | `01748e06-6db4-80d1-8008-ccf124ed5f98` | `src/pages/overview/stat-row.tsx` |
| [/texture-halftone](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `01748e06-6db4-80d1-8008-ccf13a7fd502` | `01748e06-6db4-80d1-8008-ccf1336be47a` | `src/index.css` |
| [/texture-scanline](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `01748e06-6db4-80d1-8008-ccf12cefd7bd` | `01748e06-6db4-80d1-8008-ccf12ab6d5e4` | `src/index.css` |
| [/wordmark-triangle](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `01748e06-6db4-80d1-8008-ccf11e702687` | `01748e06-6db4-80d1-8008-ccf11e6e4dfb` | `src/layout/sidebar.tsx` |
| [Inari/Settings Sidebar](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `c2e1aa95-3221-80a9-8008-d2af44e67dfe` | `c2e1aa95-3221-80a9-8008-d2af3d648438` | `src/pages/settings/settings-layout.tsx` |
| [Inari/Shell](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `152c88b7-1f04-8044-8008-d1ec5c13aafd` | `152c88b7-1f04-8044-8008-d1ec5bbae9f0` | `src/layout/app-shell.tsx` |
| [Inari/Shell Mobile](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `e5b1cfec-f1ca-806f-8008-f97cfe13f765` | `e5b1cfec-f1ca-806f-8008-f97cfdc22efd` | `src/layout/app-shell.tsx, src/layout/header.tsx, src/layout/sidebar.tsx` |
| [Inari/Sidebar](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `2192a795-1353-8035-8008-d04623cf22ef` | `07be6594-3d49-802e-8008-cdd83bcd3966` | `src/layout/sidebar.tsx, src/layout/nav.ts` |
| [Inari/Topbar](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=01748e06-6db4-80d1-8008-cceea2911b9b) | `2192a795-1353-8035-8008-d04612f06a0c` | `2192a795-1353-8035-8008-d04612e7d067` | `src/layout/header.tsx, src/layout/tenant-switcher.tsx` |

The three unregistered composites (`IconLucide / Sun`, `chrome / tenant-switcher-dropdown`, `chrome / user-menu-dropdown`) are separately inventoried in `supportingArtifacts[]`; they were not silently promoted to local-library components.

## Approved Inari screens/states

Eighty-five approved boards (79 marker-approved + six user-approved exceptions). Every row links to its page; the manifest stores the board ID, exact fingerprint, composition, and full target list.

### screens / deliver

| Board / state | Stable board ID | Viewport | Suggested target |
|---|---|---|---|
| [approvals — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e409578198` | desktop | `src/pages/approvals/approvals-page.tsx` |
| [approvals / decision-modal — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5ebee1110a8` | overlay | `src/pages/approvals/approvals-page.tsx` |
| [approvals--empty — empty](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e40957819e` | desktop | `src/pages/approvals/approvals-page.tsx` |
| [approvals--error — error](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e40957819f` | desktop | `src/pages/approvals/approvals-page.tsx` |
| [approvals--loading — loading](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e40957819d` | desktop | `src/pages/approvals/approvals-page.tsx` |
| [catalog — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e409578195` | desktop | `src/pages/catalog/catalog-browse.tsx` |
| [catalog--empty — empty](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e40957819b` | desktop | `src/pages/catalog/catalog-browse.tsx` |
| [catalog--error — error](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e40957819c` | desktop | `src/pages/catalog/catalog-browse.tsx` |
| [catalog--loading — loading](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e40957819a` | desktop | `src/pages/catalog/catalog-browse.tsx` |
| [catalog-detail — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e409578196` | desktop | `src/pages/catalog/catalog-item-detail.tsx` |
| [deploy-wizard — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e409578199` | desktop | `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / repo-picker — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e4095781a0` | desktop | `src/pages/catalog/deploy-wizard.tsx, src/pages/settings/org/git/repo-picker.tsx` |
| [templates — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5e409578197` | desktop | `src/pages/templates/template-list.tsx` |
| [templates / scaffold-wizard — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `f86a119d-5cf8-800f-8008-d5eca49d01e7` | desktop | `src/pages/templates/scaffold-wizard.tsx` |
| [catalog / direct-chart-entry — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38edd697278` | desktop | `src/pages/catalog/catalog-browse.tsx, src/pages/catalog/direct-chart-wizard.tsx` |
| [deploy-wizard / direct-oci-chart — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38eb0d633ea` | desktop | `src/pages/catalog/direct-chart-wizard.tsx` |
| [deploy-wizard / direct-oci-chart-mobile — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f39346482bf1` | mobile | `src/pages/catalog/direct-chart-wizard.tsx` |
| [deploy-wizard / observability-configure — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38b265f984c` | desktop | `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / observability-mobile — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f39236bcf89e` | mobile | `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / observability-preflight-states — gallery](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38facaee85f` | desktop | `src/pages/catalog/deploy-wizard.tsx` |
| [deploy-wizard / observability-review — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38dfdf6ba5f` | desktop | `src/pages/catalog/deploy-wizard.tsx` |
| [templates / scaffold-wizard-observability — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f38e5b8e4226` | desktop | `src/pages/templates/scaffold-wizard.tsx` |
| [templates / scaffold-wizard-observability-mobile — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d580162) | `7e021c79-e5d9-80fe-8008-f3932eeda69f` | mobile | `src/pages/templates/scaffold-wizard.tsx` |

### screens / extensions

| Board / state | Stable board ID | Viewport | Suggested target |
|---|---|---|---|
| [ext-argocd — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d5a1c1b) | `f86a119d-5cf8-800f-8008-d5e44e6fde15` | desktop | `ui/src/ClusterTab.tsx, ui/src/CatalogCard.tsx` |

### screens / govern

| Board / state | Stable board ID | Viewport | Suggested target |
|---|---|---|---|
| [access — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1140` | desktop | `src/pages/access/access-page.tsx` |
| [audit-log — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1141` | desktop | `src/pages/audit/audit-log-page.tsx` |
| [extensions — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1142` | desktop | `src/pages/extensions/extensions-page.tsx` |
| [platform — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1143` | desktop | `src/pages/platform/platform-page.tsx` |
| [settings / approvals — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1144` | desktop | `src/pages/settings/policies/approvals-config.tsx` |
| [settings / identity--clients — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c114b` | desktop | `src/pages/settings/identity/clients.tsx` |
| [settings / identity--scopes — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c114c` | desktop | `src/pages/settings/identity/scopes.tsx` |
| [settings / notifications — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c114a` | desktop | `src/pages/settings/notifications.tsx` |
| [settings / org — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1145` | desktop | `src/pages/settings/org/org-profile.tsx` |
| [settings / org--domains — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1149` | desktop | `src/pages/settings/org/domains.tsx` |
| [settings / org--git-connections — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1147` | desktop | `src/pages/settings/org/git-connections.tsx` |
| [settings / org--git-repos — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1146` | desktop | `src/pages/settings/org/git.tsx` |
| [settings / org--git-repos / delete--blocked — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e4480f5e3a` | overlay | `src/pages/settings/org/git/delete-repo-modal.tsx` |
| [settings / org--git-repos / delete--orphan — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e4480f5e3b` | overlay | `src/pages/settings/org/git/delete-repo-modal.tsx` |
| [settings / org--git-repos / delete--teardown — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e4480f5e3c` | overlay | `src/pages/settings/org/git/delete-repo-modal.tsx` |
| [settings / org--git-repos / drawer — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1154` | desktop | `src/pages/settings/org/git/repo-drawer.tsx` |
| [settings / org--git-repos / new — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1158` | desktop | `src/pages/settings/org/git/gitops-repo-new.tsx` |
| [settings / org--git-repos / register — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1153` | desktop | `src/pages/settings/org/git/register-repo-modal.tsx` |
| [settings / org--git-repos--empty — empty](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1155` | desktop | `src/pages/settings/org/git.tsx` |
| [settings / org--git-repos--error — error](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1157` | desktop | `src/pages/settings/org/git.tsx` |
| [settings / org--git-repos--loading — loading](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1156` | desktop | `src/pages/settings/org/git.tsx` |
| [settings / org--idp — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1148` | desktop | `src/pages/settings/org/idp.tsx` |
| [settings / policies--compliance — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c114f` | desktop | `src/pages/settings/policies/compliance.tsx` |
| [settings / policies--exemptions — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c114e` | desktop | `src/pages/settings/policies/exemptions.tsx` |
| [settings / policies--packs — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c114d` | desktop | `src/pages/settings/policies/packs.tsx` |
| [settings / policies--visibility — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1150` | desktop | `src/pages/settings/policies/visibility.tsx` |
| [settings / tokens--eso-stores — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1152` | desktop | `src/pages/settings/tokens/eso-stores.tsx` |
| [settings / tokens--registration — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d595198) | `f86a119d-5cf8-800f-8008-d5e2017c1151` | desktop | `src/pages/settings/tokens/registration-tokens.tsx` |

### screens / home

| Board / state | Stable board ID | Viewport | Suggested target |
|---|---|---|---|
| [all-tenants — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d576532) | `f86a119d-5cf8-800f-8008-d5e474df085f` | desktop | `src/pages/overview/all-tenants-home.tsx` |
| [create-org — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d576532) | `f86a119d-5cf8-800f-8008-d5e474df0860` | desktop | `src/pages/organizations/create-organization.tsx` |
| [overview — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d576532) | `f86a119d-5cf8-800f-8008-d5e474df085e` | desktop | `src/pages/overview/overview-page.tsx` |
| [register-wizard — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d576532) | `f86a119d-5cf8-800f-8008-d5e474df0861` | desktop | `src/pages/clusters/register-wizard.tsx` |

### screens / operate

| Board / state | Stable board ID | Viewport | Suggested target |
|---|---|---|---|
| [cloud-account-detail — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5ec67030f07` | desktop | `src/pages/cloud-accounts/cloud-account-detail.tsx` |
| [cloud-accounts — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aaa` | desktop | `src/pages/cloud-accounts/cloud-account-list.tsx` |
| [cluster-addons — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-dacc84132eb2` | desktop | `src/pages/clusters/cluster-addons.tsx` |
| [cluster-addons--adopt — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-daccfa025399` | desktop | `src/pages/clusters/cluster-addons.tsx, src/pages/clusters/addons/adopt-addon-modal.tsx` |
| [cluster-addons--discovered — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-daccb4a998ba` | desktop | `src/pages/clusters/cluster-addons.tsx` |
| [cluster-addons--edit — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-daccd57aa01a` | desktop | `src/pages/clusters/cluster-addons.tsx, src/pages/clusters/addons/edit-addon-drawer.tsx` |
| [cluster-addons--enable-prune — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `adcade6b-5382-80a2-8008-dacd4f27aaf6` | desktop | `src/pages/clusters/cluster-addons.tsx, src/pages/clusters/addons/enable-prune-modal.tsx` |
| [cluster-detail — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa4` | desktop | `src/pages/clusters/cluster-detail.tsx` |
| [clusters — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa3` | desktop | `src/pages/clusters/cluster-list.tsx` |
| [clusters--empty — empty](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aac` | desktop | `src/pages/clusters/cluster-list.tsx` |
| [clusters--error — error](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aad` | desktop | `src/pages/clusters/cluster-list.tsx` |
| [clusters--loading — loading](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aab` | desktop | `src/pages/clusters/cluster-list.tsx` |
| [fleet — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa5` | desktop | `src/pages/fleet/fleet-overview.tsx` |
| [fleet-rollout — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa6` | desktop | `src/pages/fleet/rollout-detail.tsx` |
| [resource-detail — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa8` | desktop | `src/pages/resources/resource-detail.tsx` |
| [resource-detail / repo-links — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9ab1` | desktop | `src/pages/resources/resource-detail.tsx, src/pages/resources/gitops-repo-card.tsx` |
| [resource-detail / observability-lifecycle — gallery](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f391a67e81de` | desktop | `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resource-detail / observability-mobile — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f393aa709e4a` | mobile | `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resource-detail / observability-provision — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f39045c81a9e` | desktop | `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resource-detail / observability-ready — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `7e021c79-e5d9-80fe-8008-f390e2c73a98` | desktop | `src/pages/resources/resource-detail.tsx, src/pages/resources/observability-resource.tsx` |
| [resources — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa7` | desktop | `src/pages/resources/resource-list.tsx, src/pages/resources/platform-resources-section.tsx` |
| [resources--empty — empty](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aaf` | desktop | `src/pages/resources/resource-list.tsx` |
| [resources--error — error](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9ab0` | desktop | `src/pages/resources/resource-list.tsx` |
| [resources--loading — loading](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aae` | desktop | `src/pages/resources/resource-list.tsx` |
| [resources--platform-empty — empty](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `38ccdc29-f197-8029-8008-de7f45bf49cb` | desktop | `src/pages/resources/resource-list.tsx, src/pages/resources/platform-resources-section.tsx` |
| [resources--platform-error — error](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `38ccdc29-f197-8029-8008-de7f4ac48235` | desktop | `src/pages/resources/resource-list.tsx, src/pages/resources/platform-resources-section.tsx` |
| [resources--platform-loading — loading](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `38ccdc29-f197-8029-8008-de7f40b642e2` | desktop | `src/pages/resources/resource-list.tsx, src/pages/resources/platform-resources-section.tsx` |
| [zone-detail — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5ec2bed4e62` | desktop | `src/pages/zones/zone-detail.tsx` |
| [zones — default](https://penpot.7kgroup.org/workspace/58349be9-a075-8103-8008-ccc4498f00ba?page-id=e8f72436-db5f-8060-8008-d5df6d58aa52) | `f86a119d-5cf8-800f-8008-d5e3083a9aa9` | desktop | `src/pages/zones/zone-list.tsx` |

## ArgoCD impact

- `ext-argocd` is included as an approved screen with stable board ID `f86a119d-5cf8-800f-8008-d5e44e6fde15` and export `screen-ext-argocd.png`.
- Primary owner/target: `7K-Hiroba-argocd/ui/src/ClusterTab.tsx`, `CatalogCard.tsx`, and `health.ts`; secondary host-slot review target: `inari-ui/src/ext/slots.tsx`.
- DS badge/card/alert/tag/loading entries carry `argocdImpact` for host-inheritance verification. The extension uses host classes only; no direct DS dependency or duplicate stylesheet is implied.

## Token mirror / intentional Inari accent

All **322** Inari local token IDs and raw values exactly match the connected DS. Nine `NO-OP` set records document this. Inari activates the **Inari** accent theme while DS activates **7KGroup**. Burnt-orange mappings (`#EE560D`, `#E56F3F`, `#C44813`, `#8B310D`, `#2B1C17`) are intentional project overrides, not global DS drift. Semantic status colors remain unchanged.

## Resolved prerequisites / raw shadow mappings

All eight previous source-access/token limitations are resolved. `resolvedConflicts[]` preserves the original records and resolution evidence.

- DS revn **331** and the direct Read me page are now captured.
- The six shadow tokens return the same API resolution error in the direct file. They are **usable raw-token mappings**, not blockers: exact raw values and unchanged fingerprints are retained, and no resolved values were invented.

| Token | Stable ID | Usable raw value |
|---|---|---|
| `shadow.sm` | `44f22036-9290-802a-8008-caf525eda768` | `0 1px 2px rgba(0,0,0,0.4)` |
| `shadow.md` | `44f22036-9290-802a-8008-caf525f15724` | `0 4px 12px rgba(0,0,0,0.5)` |
| `shadow.lg` | `44f22036-9290-802a-8008-caf525f41e28` | `0 12px 32px rgba(0,0,0,0.6)` |
| `shadow.xl` | `44f22036-9290-802a-8008-caf525f6f910` | `0 24px 64px rgba(0,0,0,0.7)` |
| `shadow.inset` | `44f22036-9290-802a-8008-caf525f95c89` | `inset 0 1px 0 rgba(255,255,255,0.04)` |
| `shadow.glow` | `b0728381-e638-8056-8008-cb08668ef3a3` | `0 0 24px rgba(255,0,255,0.25)` |

The historical addenda inventory caveat is a review DS-gap, not a newly inferred implementation delta.

## 1795 → 1796 revision audit

The Inari revn moved during export. Final re-extraction found 44 changed nested-structure fingerprints and one Shell Mobile fingerprint change, with no board additions/removals, marker/dimension/composition changes, DS component changes, or token changes. A subsequent layout-stability check found **0/85** further changes. The manifest uses the final stable 1796 hashes; interim old/new hashes are retained in `revisionAudit.fingerprintChanges[]` and are not treated as prior-manifest drift.

## Revn 1800 scoped re-baseline

> **USER EXPLICIT BASELINE DECISION:** The user selected APPROVE REVN 1800. Authorize a scoped re-baseline of the 26 previously listed unexpected boards plus the exactly-three resources--platform-empty/error/loading compound-state corrections. This explicitly accepts CURRENT stable Inari revn 1800 as canonical for those records despite unresolved old/new node-level differences. Do not describe the 26 as proven substantive edits or harmless serialization; preserve the UNRESOLVED historical comparison disclosure and record this user decision verbatim in the handoff/manifest decision evidence.

- **Scope:** 26 unresolved board fingerprints plus three compound-state corrections = **29 records**: 25 approved baseline items and four REVIEW items that remain excluded.
- **Historical disclosure:** the 26 old/new node comparisons remain **UNRESOLVED**. They are not classified as substantive design edits or harmless serialization; the user accepted the current stable revn-1800 trees as canonical.
- **State corrections:** `resources--platform-empty` default→empty, `resources--platform-error` default→error, and `resources--platform-loading` default→loading. No other `representedStates` value changed.
- **Revision gate:** all 81 Inari item records carry `sourceRevn: 1800`. The other 56 board fingerprints, stable IDs, composition, code targets, approval/exclusion status, six marker exceptions, and 20 export records/hashes are unchanged.
- **Implementation exclusion:** all 13 REVIEW boards remain **EXCLUDED FROM IMPLEMENTATION**, including the four re-baselined observability boards. No REVIEW design was promoted.
- **Out-of-scope verification:** 9 Inari local components, 322 Inari token mirrors, 322 DS tokens, 229 DS components/variants, and 36 DS assets have zero content/fingerprint changes.
- **Final stability:** revn 1800 reports **0/85** further raw-structure changes after layout settling. Exact old/new node paths remain unavailable; the manifest's `decisionEvidence` and `revisionAudit.scopedRebaseline` preserve the decision and disclosure.

## Focused export ledger

| Export | Source object | Captured Inari revn | Committed |
|---|---|---:|---|
| `ds-alert-info-dark.png` | `9d48a94b-8f5f-807f-8008-f976c13c3fe6` | 1795 | no |
| `ds-badge-success-dark.png` | `6c1c2276-2930-80a9-8008-d2f7cf419e34` | 1795 | no |
| `ds-brand-inari.png` | `b0728381-e638-8056-8008-cb00edd9c1c7` | 1795 | no |
| `ds-button-glow-accent-md-default.png` | `b0728381-e638-8056-8008-cb088cfac96a` | 1795 | no |
| `ds-icon-external-link.png` | `9d48a94b-8f5f-807f-8008-f975afa3e91e` | 1795 | no |
| `ds-select-label-on-closed-dark.png` | `9d48a94b-8f5f-807f-8008-f9773fd1c42c` | 1795 | no |
| `inari-settings-sidebar.png` | `c2e1aa95-3221-80a9-8008-d2af44e67dfe` | 1795 | no |
| `inari-shell.png` | `152c88b7-1f04-8044-8008-d1ec5c13aafd` | 1795 | no |
| `screen-approvals-decision-modal.png` | `f86a119d-5cf8-800f-8008-d5ebee1110a8` | 1796 | no |
| `screen-catalog.png` | `f86a119d-5cf8-800f-8008-d5e409578195` | 1796 | no |
| `screen-cluster-addons-adopt.png` | `adcade6b-5382-80a2-8008-daccfa025399` | 1796 | no |
| `screen-cluster-addons-discovered.png` | `adcade6b-5382-80a2-8008-daccb4a998ba` | 1796 | no |
| `screen-cluster-addons-edit.png` | `adcade6b-5382-80a2-8008-daccd57aa01a` | 1796 | no |
| `screen-cluster-addons-enable-prune.png` | `adcade6b-5382-80a2-8008-dacd4f27aaf6` | 1796 | no |
| `screen-cluster-addons.png` | `adcade6b-5382-80a2-8008-dacc84132eb2` | 1796 | no |
| `screen-ext-argocd.png` | `f86a119d-5cf8-800f-8008-d5e44e6fde15` | 1796 | no |
| `screen-catalog-direct-chart-entry.png` | `7e021c79-e5d9-80fe-8008-f38edd697278` | 1804 | no |
| `screen-deploy-wizard-direct-oci-chart.png` | `7e021c79-e5d9-80fe-8008-f38eb0d633ea` | 1804 | no |
| `screen-deploy-wizard-direct-oci-chart-mobile.png` | `7e021c79-e5d9-80fe-8008-f39346482bf1` | 1804 | no |
| `screen-deploy-wizard-observability-configure.png` | `7e021c79-e5d9-80fe-8008-f38b265f984c` | 1804 | no |
| `screen-deploy-wizard-observability-mobile.png` | `7e021c79-e5d9-80fe-8008-f39236bcf89e` | 1804 | no |
| `screen-deploy-wizard-observability-preflight-states.png` | `7e021c79-e5d9-80fe-8008-f38facaee85f` | 1804 | no |
| `screen-deploy-wizard-observability-review.png` | `7e021c79-e5d9-80fe-8008-f38dfdf6ba5f` | 1804 | no |
| `screen-templates-scaffold-wizard-observability.png` | `7e021c79-e5d9-80fe-8008-f38e5b8e4226` | 1804 | no |
| `screen-templates-scaffold-wizard-observability-mobile.png` | `7e021c79-e5d9-80fe-8008-f3932eeda69f` | 1804 | no |
| `screen-resource-detail-observability-lifecycle.png` | `7e021c79-e5d9-80fe-8008-f391a67e81de` | 1804 | no |
| `screen-resource-detail-observability-mobile.png` | `7e021c79-e5d9-80fe-8008-f393aa709e4a` | 1804 | no |
| `screen-resource-detail-observability-provision.png` | `7e021c79-e5d9-80fe-8008-f39045c81a9e` | 1804 | no |
| `screen-resource-detail-observability-ready.png` | `7e021c79-e5d9-80fe-8008-f390e2c73a98` | 1804 | no |
| `screen-overview.png` | `f86a119d-5cf8-800f-8008-d5e474df085e` | 1796 | no |
| `screen-resources-platform-empty.png` | `38ccdc29-f197-8029-8008-de7f45bf49cb` | 1796 | no |
| `screen-resources.png` | `f86a119d-5cf8-800f-8008-d5e3083a9aa7` | 1796 | no |
| `screen-settings-org-git-repos.png` | `f86a119d-5cf8-800f-8008-d5e2017c1146` | 1796 | no |

## Handoff / stop

- Canonical manifest: `docs/design/sync/manifest.json`.
- Human report: `docs/design/m1w1-penpot-code-sync/index.md`.
- Screenshots: 33 uncommitted PNGs under `docs/design/m1w1-penpot-code-sync/screenshots/` (20 prior + 13 revn-1804 references).
- Direct DS source-access prerequisites are closed. The user-approved revn-1804 baseline is canonical; revn 1805 introduced no board-content change. All 27 assessed Deliver/Operate boards are MATCH with no supported production-code delta, while this task remains implementation-free.
- Direct DS stability check at revn 331: 0/229 component changes, 0/322 token changes, and 0 variant-axis changes.
- Inari stability check at revn 1805: 85/85 board entries exactly match accepted revn 1804, with zero added/removed/changed boards and zero mismatches across the five normalized Deliver-tree batches. Exactly 14 approved records were re-baselined and 13 former REVIEW boards promoted; 58 other approved board fingerprints are unchanged.
- No production code or Penpot content was changed by this extraction, the direct-file follow-up, or the scoped re-baseline.

## 2026-12-07 REVIEW-board promotion and transcription addendum

- The user explicitly requested promotion of the 13 REVIEW boards listed above and their transcription into the existing cumulative `inari-ui` PR #242.
- Before any marker mutation, a responsive live read confirmed Inari Console `58349be9-a075-8103-8008-ccc4498f00ba` at revn 1800 and verified all 13 supplied board/label/pill IDs as `REVIEW` with amber `#FFB300` markers.
- The first marker-update call timed out after applying the nine Deliver boards. A later read at revn 1802 identified that exact partial state; only the four missing Operate marker pairs were then updated. A full read at revn 1803 verified **13/13 targets as FINAL with green `#00E676` pills**.
- Three observability-specific Read me status notes were reconciled to record the user approval on 2026-12-07. At live revn 1804, all 13 targets retain consistent FINAL/green markers. Historical review findings and unrelated Read me notes remain unchanged.
- The Designer's full 85-board revn-1804 extraction found non-marker structural drift in 23 Deliver boards: 14 unrelated approved boards and nine Deliver promotion targets. The four Operate targets pass legacy-content reconstruction. No harmless-serialization or substantive-design conclusion is inferred. The canonical manifest therefore remains at revn 1800 with the original exclusions and fingerprints pending explicit drift triage; no new aggregate fingerprint or canonical re-baseline is claimed.
- The code transcription uses the historical implementation handoff at commit `9185e61` plus a current-code audit. It preserves the existing deployment-plan contracts and adds normalized observability review details, complete companion/verification evidence, visible preflight loading/error/Retry states, direct-chart validation and canonical resource links, and narrowly scoped observability desktop/mobile layout rules.
- Thirteen manifest-mapped browser scenarios cover all 13 boards. Nonvisual desktop/mobile Playwright, axe WCAG A/AA, horizontal-overflow and mobile-target checks pass. CI `verify` on `d7c832d` passed all 865 unit tests, lint, typecheck and build; `contract` also passed. CI UI tests passed 335 existing checks and failed only the 13 then-missing snapshots.
- Baseline run 47896470329 passed 348 checks with 60 expected skips but exposed an untracked-PNG commit bug; `9017867` fixes that workflow. Image review then caught internal-scroller clipping, so `6221420` adds full-content capture for only the 13 project-scoped boards. All 13 corrected local diagnostic images were inspected and removed; final CI-authoritative PNGs and Penpot-reference visual acceptance remain pending GitHub Actions recovery after subsequent no-job startup failures.

## 2026-12-07 canonical revn-1804 acceptance and code-delta result

> **USER EXPLICIT CANONICAL DECISION:** Inari revn 1804 is accepted as canonical. This supersedes the prior drift hold for exactly the scoped 14 Deliver re-baselines and 13 former REVIEW-board promotions. The 23 historical structural comparisons remain **UNRESOLVED**; no root cause, substantive-edit classification, or harmless-serialization classification is asserted.

- **Revn-1805 gate:** a fresh 85-board extraction found **0 added, 0 removed, and 0 changed board entries/fingerprints** against accepted revn 1804, with zero helper errors. Independent normalized-structure hashes across all five Deliver-tree batches also found **0 mismatches**. Revn 1805 therefore introduces no board-content change and is not silently substituted for the accepted revn-1804 payload.
- **Group A:** exactly 14 approved Deliver records were re-baselined to their revn-1804 structural fingerprints. Stable IDs, names, targets, dimensions, viewports, represented states, composition, markers, deep links, and historical evidence are preserved.
- **Promotions:** all 13 former exclusions are now full approved items. Nine Deliver boards use their revn-1804 FINAL fingerprints; four Operate controls use their verified FINAL state after passing legacy-content reconstruction. `excludedItems[]` is empty, with **85 approved screens and zero REVIEW exclusions**.
- **Preservation:** all 58 other approved screens, nine local components, 322 DS tokens, 229 DS components/variants, 36 DS assets, 20 variant groups, 322 Inari token mirrors, nine no-op sets, 32 supporting artifacts, and 20 prior export records are preserved. Thirteen revn-1804 export records were added with `committed=false` and exact hashes; no PNG was committed.
- **Aggregate:** Inari `items[]` now contains 94 source records (85 screens + nine local components), all carrying `sourceRevn: 1804`. The canonical aggregate fingerprint is `sha256:1b8557c3d4323368bb77a64fbd0d9359c3cea83cbb20268c8274fee82b14519c`.
- **Code-delta ledger:** **27 MATCH / 0 UPDATE / 0 NEEDS-DECISION**. Fingerprint drift alone was not used as a code-change instruction. Current-code inspection, 24 manifest-mapped Playwright scenarios and committed baselines, focused default-board visual/code review, and green CI run [47913620706](https://github.com/7K-Inari/inari-ui/actions/runs/47913620706) on `6257d775c746e2a1ec9a987b0dd3f3dacfa68fbb` support the result.
- **Catalog shell caveat:** current Penpot and current CI both render shell text. The old dark-backing observation is not a code delta; tenant/user copy differences are fixture context, not a target-file defect.
- **Implementation boundary:** no production code, tests, packages, generated files, workflows, Penpot content, or PR content was changed by this canonicalization task. Only `docs/design/sync/manifest.json` and this human index are committed; no push is performed by Designer.
