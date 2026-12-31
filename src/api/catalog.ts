import { apiFetch } from "@/api/client";
import { canonicalItemPath } from "@/api/identity";
import type { components } from "@/api/__generated__/schema";
import type {
  CatalogItemDetail,
  CatalogItemSummary,
  CatalogSort,
  CatalogSource,
  CatalogVersion,
  TrustTier,
  UiHints,
} from "@/api/types";
import { resolveTenant } from "@/tenant/current";

// Server REST surface: /api/v1/tenants/{org}/catalog...
// Server shapes come from the huma-generated OpenAPI contract (pinned snapshot
// in openapi/openapi.yaml); UI view models stay in @/api/types.
function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(tenant)}`;
}

type ServerCatalogItemVersion = components["schemas"]["CatalogItemVersion"];
type ServerCatalogItem = components["schemas"]["ItemView"];
type ListCatalogResponse = components["schemas"]["SemanticListCatalogOutputBody"];
type CatalogItemResponse = components["schemas"]["ItemOutputBody"];

// W6 residual: released server 4.2.0 does not yet expose template identity
// scope on ItemView. Keep this narrow forward-compatible field until a
// released schema supplies it, then use the generated field directly.
interface WireItemScopeField {
  scope?: string;
}

function wireScope(i: ServerCatalogItem): "user" | "platform" | undefined {
  const scope = (i as ServerCatalogItem & WireItemScopeField).scope;
  return scope === "user" || scope === "platform" ? scope : undefined;
}

function mapVersion(v: ServerCatalogItemVersion): CatalogVersion {
  return {
    version: v.version,
    packageVersion: v.packageVersion ?? undefined,
    channel: v.channel ?? "stable",
    artifactRef: v.artifactRef ?? "",
    artifactDigest: v.artifactDigest ?? "",
    chartRef: v.chartRef ?? "",
    chartDigest: v.chartDigest ?? "",
    ...(v.schema ? { schema: v.schema as Record<string, unknown> } : {}),
  };
}

function mapItem(i: ServerCatalogItem): CatalogItemSummary {
  const versions = i.versions ?? [];
  const pinned = i.pinnedVersion
    ? versions.find((v) => v.version === i.pinnedVersion)
    : undefined;
  const latest = pinned ?? versions.find((v) => v.channel === "stable") ?? versions[versions.length - 1];
  return {
    id: i.id,
    name: i.name,
    displayName: i.displayName || i.name,
    description: i.description ?? "",
    source: i.source as CatalogSource,
    sourceId: i.sourceId ?? undefined,
    trustTier: i.trustTier as TrustTier | undefined,
    unsigned: i.unsigned === true,
    sourceState: i.sourceState ?? undefined,
    category: i.category ?? "",
    createdAt: i.createdAt ?? null,
    latestVersion: latest?.version ?? null,
    latestChannel: latest?.channel ?? null,
    ...(wireScope(i) ? { scope: wireScope(i) } : {}),
  };
}

function mapItemDetail(i: ServerCatalogItem): CatalogItemDetail {
  const base = mapItem(i);
  const versions = (i.versions ?? []).map(mapVersion);
  // The server returns versions ascending by version string, so index 0 is
  // the OLDEST; pick the version matching mapItem's latest selection
  // (pinned → stable channel → last), else the highest one.
  const all = i.versions ?? [];
  const latest =
    all.find((v) => v.version === base.latestVersion) ?? all[all.length - 1];
  return {
    ...base,
    versions,
    schema: (latest?.schema ?? {}) as Record<string, unknown>,
    uiHints: (latest?.uiHints ?? {}) as UiHints,
    approvalPolicy: i.approvalPolicy,
  };
}

export interface CatalogFilters {
  q?: string;
  source?: CatalogSource;
  sourceId?: string;
  trustTier?: "official" | "reviewed" | "experimental";
  category?: string;
  cluster?: string;
  sort?: CatalogSort;
  limit?: number;
  offset?: number;
}

export interface CatalogListResult {
  items: CatalogItemSummary[];
  nextOffset?: number;
}

function catalogQuery(filters: CatalogFilters): string {
  const p = new URLSearchParams();
  if (filters.q) p.set("q", filters.q);
  if (filters.source) p.set("source", filters.source);
  if (filters.sourceId) p.set("sourceId", filters.sourceId);
  if (filters.trustTier) p.set("trustTier", filters.trustTier);
  if (filters.category) p.set("category", filters.category);
  if (filters.cluster) p.set("cluster", filters.cluster);
  if (filters.sort && filters.sort !== "name") p.set("sort", filters.sort);
  if (filters.limit) p.set("limit", String(filters.limit));
  if (filters.offset) p.set("offset", String(filters.offset));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export async function listCatalogItems(
  token: string | undefined,
  tenant: string,
  filters: CatalogFilters = {},
): Promise<CatalogListResult> {
  const res = await apiFetch<ListCatalogResponse>(
    `${tenantPath(resolveTenant(tenant))}/catalog${catalogQuery(filters)}`,
    { token },
  );
  return { items: (res.items ?? []).map(mapItem), nextOffset: res.nextOffset };
}

export async function getCatalogItem(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<CatalogItemDetail> {
  const res = await apiFetch<CatalogItemResponse>(
    `${tenantPath(resolveTenant(tenant))}${canonicalItemPath(id)}`,
    { token },
  );
  return mapItemDetail(res.item);
}
