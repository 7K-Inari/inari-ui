import { listAuditEvents } from "@/api/audit";

// Recent-activity feed for the overview (parent design §4), backed by the
// canonical audit API. Cards consume only ActivityItem, keeping the generated
// server contract and mapping contained to this file.

export interface ActivityItem {
  id: string;
  org: string;
  title: string;
  detail: string;
  at: string;
}

export const PER_TENANT_ACTIVITY_LIMIT = 10;
export const PER_ORG_ACTIVITY_LIMIT = 5;
export const ALL_TENANTS_ACTIVITY_LIMIT = 10;

export function sortActivity(items: ActivityItem[]): ActivityItem[] {
  return [...items].sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}

export async function fetchRecentActivity(
  token: string | undefined,
  tenant: string,
  limit: number = PER_TENANT_ACTIVITY_LIMIT,
): Promise<ActivityItem[]> {
  const events = await listAuditEvents(token, tenant, { limit });
  const items: ActivityItem[] = events.map((event) => ({
    id: event.id,
    org: event.tenant,
    title: event.action,
    detail: `${event.objectType}/${event.objectName} · ${event.actor}`,
    at: event.at,
  }));
  return sortActivity(items).slice(0, limit);
}

// All-tenants merge: take the newest `perOrgLimit` per org, then the newest
// `limit` overall (parent design §4: 5 per org merged to 10). Each org query is
// independently bounded, so this is a bounded recent-activity merge, not an
// exhaustive cross-org history.
export function mergeOrgActivity(
  perOrg: ActivityItem[][],
  perOrgLimit: number = PER_ORG_ACTIVITY_LIMIT,
  limit: number = ALL_TENANTS_ACTIVITY_LIMIT,
): ActivityItem[] {
  const trimmed = perOrg.map((items) => sortActivity(items).slice(0, perOrgLimit));
  return sortActivity(trimmed.flat()).slice(0, limit);
}
