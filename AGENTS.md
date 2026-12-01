# inari-ui — Agent Guide

Web console for Inari: host shell + all first-party pages, design system, schema-form renderer (plan §6 #4, §8).

Stack: React, TypeScript, Vite, Tailwind, shadcn/ui, RJSF, Module Federation

## Key architecture constraints
- **Module Federation host**: first-party pages are internal remotes on the same SDK as third-party extensions; the shell only composes (§8.1).
- **Schema-driven forms everywhere**: deploy wizard walks OpenAPI v3 schemas (RJSF) + OLM/KubeVela UI hints + platform policy (locked fields, defaults) (§8.1).
- Tenant context switcher is first-class chrome; multi-org users get a global "All tenants" home, fast switcher with recents, strict per-org scoping, deep links carry tenant context (§8.1, §11/6).
- Auth: OIDC against platform Keycloak `inari` realm (organization scope; per-service audiences) (§5.4).
- Static bundle, served by inari-server (§6).
- IA/navigation and v1 screen build order: plan §8.2–8.3; extension slots: §8.4.

## Conventions
- Conventional Commits; SemVer releases; console bundle OCI artifacts cosign-signed.
- Release flow (release-please, PR-only mode):
  1. `fix:`/`feat:` merges to `main` → `.github/workflows/release-please.yml` opens/updates a Release PR (package.json bump + CHANGELOG.md). Nothing else happens — no tags, Releases, or publishes. The action MUST run in manifest mode (pass `config-file`/`manifest-file`, never `release-type` — that silently drops `release-please-config.json`, so `extra-files` sync never lands).
  2. A maintainer manually merges the Release PR (human gate). CI lint/test/build checks must pass on the PR.
  3. `.github/workflows/release.yml` — the sole release-please detector on push to `main` — detects the release merge, creates+pushes tag `vX.Y.Z`, creates the GitHub Release, then runs (never tag-push triggered; the tag is pushed with GITHUB_TOKEN):
     - `.github/workflows/publish.yml` (`workflow_call`): console bundle pushed as OCI artifact `ghcr.io/7k-inari/inari-ui-bundle` (consumed by `inari-server` when building its image), cosign keyless sign, SBOM + SLSA provenance.
     - Both push sites (`publish.yml`, `edge.yml`) push via `scripts/push-oci-bundle.sh`, which attaches a minimal **OCI image config** (`application/vnd.oci.image.config.v1+json`) so Harbor classifies the bundle Type=IMAGE and Trivy can scan it (release scan gate). The custom layer media type (`application/vnd.inari.ui.bundle.v1.tar+gzip`) and the exact tarball name are load-bearing — the chart init-container untars it and `inari-server` pulls the layer by name; `artifactType` stays unset (legacy path in `internal/oci/oci.go`). `ci.yml` guards this contract.
     - The `chart-sync` job: dispatches `appversion-bump` to `7K-Inari/inari-release-bundle` so its chart-sync workflow bumps `charts/inari-console` `appVersion` + `values.yaml` `bundle.tag` and the chart releases in lockstep.
     - Only one workflow may run release-please detection per push: two detectors race (the second sees the release already created and gets empty outputs), which silently skips publishes.
     - Repair path: `release.yml` accepts a `workflow_dispatch` with a version to re-publish an already-tagged release whose publishes failed/skipped.
  4. Edge releases: every merge to `main` runs `.github/workflows/edge.yml` — bundle pushed as `ghcr.io/7k-inari/inari-ui-bundle:<pending>-<shortsha>` (plus moving `:edge`) and a GitHub prerelease `vX.Y.Z-<sha>`, plus the moving `edge` channel tag/release (pending version resolved by `scripts/resolve-edge-version.sh`). Edge runs skip release merges and are never bundle E2E inputs.
  5. RCs use release-please-native `versioning: prerelease` + package `prerelease-type: rc.1` (stable default `prerelease: false`). UI RCs require an exact server RC OpenAPI pin and retain cosign/SBOM/SLSA with no latest/major/minor aliases; stable UI still requires stable server OpenAPI. `scripts/assert-release-contract.sh` enforces the channel matrix with tests. Artifact metadata records the source SHA, bundle digest, and server contract. See `docs/release.md`.
- Write tests for new behavior; keep changes minimal and focused.
- **API contract is generated, never hand-written.** The server (huma) publishes its OpenAPI schema as a cosign-signed OCI artifact `ghcr.io/7k-inari/inari-server-openapi:<version>` (see inari-server `publish.yml`). This repo pins a snapshot at `openapi/openapi.yaml` (`inariServerSpecVersion` in package.json records which server version it came from) and generates TypeScript types into `src/api/__generated__/schema.ts`.
  - Bump the contract: `npm run sync:api -- <server-version>` (oras pull + regenerate).
  - Regenerate only: `npm run codegen`.
  - **Drift detection**: `scripts/check-api-drift.sh [spec-ref]` (default ref `edge`) pulls the server spec artifact via oras and fails listing paths the artifact exposes but the snapshot lacks (snapshot-only extras only warn). `.github/workflows/api-drift.yml` runs it weekly + `workflow_dispatch` and opens/updates a GitHub issue on drift — fix by running `npm run sync:api -- <version>` and committing the snapshot + generated types.
  - **Release gate**: the `contract-gate` job in `.github/workflows/release.yml` requires stable/stable or RC/RC channel parity and a snapshot without drift from `ghcr.io/7k-inari/inari-server-openapi:<inariServerSpecVersion>`. Edge/main/latest/arbitrary prereleases and mixed channels fail. The `workflow_dispatch` repair path skips the gate (already-tagged code is frozen).
  - **Never edit `src/api/__generated__/schema.ts` by hand**; never hand-write server-facing request/response shapes in `src/api/*` — import from `@/api/__generated__/schema` (`components["schemas"][...]`) and keep UI view models separate (in `@/api/types` or per-module). Huma rejects unknown/extra properties at runtime, so drift that compiles still 422s in production.
  - **Adapter typing convention**: every `src/api/*` function must type its `apiFetch<T>` generic from `@/api/__generated__/schema` (`components["schemas"][...]` or an operation type from `paths`). Adapters stay thin (tenant resolution + `apiFetch` + null-normalization). View-model transforms are allowed but must be named `*ViewModel` (or clearly-local literal unions like `SecretStoreProviderType`) and live in `@/api/types` or the module; narrowing helpers for `string`-typed contract enums are permitted in the module.
  - CI job `contract` regenerates from the snapshot and fails on diff.
- Helm chart **moved to `7K-Inari/inari-release-bundle`** (`charts/inari-console` there; tags `inari-console-vX.Y.Z`, published to `oci://ghcr.io/7k-inari/charts`). This repo no longer carries chart code, chart CI, or release-please chart components. Old OCI artifacts at `oci://ghcr.io/7k-inari/inari-ui/charts` stay published but are deprecated.
- Canonical architecture & development plan: https://github.com/7K-Inari/inari-docs/blob/main/docs/architecture/inari-platform-plan.md (section references below point into it).

## Penpot Design Conventions

### File Structure
- One Penpot project per repo, named after the repo
- One file per task, named after the task slug
- Boards named: `screens / <screen-name>` for screens, `components / <name>` for composites
- Boards organized into groups by functional area (Settings, Operate, Deliver, etc.)

### Component Usage
- Always use DS shared-library components (7K Design System) — never create local copies
- Use local Inari Console components for layout (Shell, Topbar, Sidebar, Settings Sidebar)
- Raw shapes ONLY for elements with no DS equivalent (custom cards, table structures)
- Fix DS components at the source — never build workarounds

### Color Scheme
- Inari accent: `#EE560D` (burnt orange) — override DS magenta in Penpot
- Semantic colors: use DS tokens (danger `#FF3B5C`, warning `#FFB300`, success `#00E676`, info `#3F8EFF`)
- Never use semantic colors for decorative purposes

### Variant Components
- Access via: `comp.mainInstance().parent.variants.variantComponents()`
- Never search `dsLib.components` by `variantProps` — returns wrong components
- Always instantiate the correct variant directly — don't use `switchVariant()`

### Batch Operations
- Write helper functions before starting design work
- One tool call per board, not per element type
- Use `penpotUtils.setParentXY()` for all positioning

### DS Component Internals
See the 7K Design System Penpot file → Read me page for component-specific internals (Radio, Select, Button, Badge).

## Platform design principles (apply everywhere)
1. Tenant-aware to the core — every object carries a tenant ID; every API decision is tenant-scoped.
2. Zero tenant credentials on the hub — no tenant kubeconfigs or cloud keys in the control plane.
3. Pull, never push — agents dial out; the control plane never initiates connections into tenant networks.
4. Desired state, eventually reconciled — GitOps/CR-based mutations, not imperative RPCs.
5. The catalog is a projection of reality — capabilities are discovered, not declared.
6. Small kernel, everything else extension.
7. Modular monolith first — strict internal module boundaries.
