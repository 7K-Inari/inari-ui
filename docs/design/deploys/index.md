# Deploys — local UI/UX specification

## Status and design-source gap

The Deploys route has no Penpot board. Penpot MCP was disconnected when this
work started, so this document is the temporary implementation reference. Add a
`screens / deploys` board to the Inari Penpot file after reconnecting; do not
claim that board exists until it is created and exported.

## Route responsibility

- `/:tenant/deploys` is the dedicated operational view of deployed catalog
  instances. It does **not** render the platform-resources section.
- `/:tenant/resources` retains the approved Resources composition from
  `docs/design/m5w2-ui-resources-native/index.md`: platform resources followed by
  deployed instances.
- Existing detail links remain route-family aware (`deploys/:instanceId` versus
  `resources/:instanceId`). No API contract or URL-filter behavior changes.

## Deploys screen

### Header

Use the shared shell and `PageHeader`:

- Breadcrumb: `DELIVER / DEPLOYS` (mono label, tertiary text).
- Title: `Deploys` (shared page title).
- Primary action: `Deploy from catalog` (accent button) → `/:tenant/catalog`.
- No descriptive lede; the data and filters carry the page.

### Deployed instances toolbar

Use real `listResources` data and the existing URL parameters `q`, `cluster`, and
`health`.

- Search: `Search deploys…`, matching instance or catalog-item names.
- Cluster: `All clusters` plus the actual cluster IDs represented in the data.
- Health: `All`, `Healthy`, `Progressing`, and `Degraded`, each with its real
  unfiltered count and an `aria-pressed` selected state.
- Desktop/rail: one compact grid row — flexible search, 200px cluster select,
  then auto-width health filters. No sticky positioning.
- Mobile: one-column flow with wrapping health filters and no horizontal page
  overflow.

### Instances table

Use the DS `DataTable` and existing data; do not invent server fields.

- **Name**: route-aware instance detail link.
- **Catalog item**: real display name.
- **Cluster**: real cluster ID (the contract has no display-name field).
- **Health**: status dot plus health text; sync state appears as secondary text
  in the same cell.
- **Owner team**: real owner-team value.
- **Version**: current version and the existing update-available badge.
- **Updated**: relative `updatedAt` time with the ISO timestamp as a tooltip.
- **Actions**: existing Upgrade deep link and confirmed Delete/Undeploy flow.

### States

- Loading, error, filtered-empty, and truly-empty states keep the existing
  asynchronous behavior.
- Truly empty copy says `No deploys yet. Deploy something from the catalog to
  see it here.` and retains the Browse catalog action.
- All-tenants continues to ask for a specific tenant because the server
  endpoints are tenant-scoped.

## Responsive and accessibility requirements

- Desktop baseline: 1440×900; rail: 1152×900; mobile: 390×844.
- No horizontal document overflow at any baseline.
- Interactive targets are at least 24×24 CSS px on mobile.
- Health is conveyed by text as well as color.
- Filters remain keyboard accessible and URL-restorable.
