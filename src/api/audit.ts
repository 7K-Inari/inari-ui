import { apiFetch } from "@/api/client";
import type { components, paths } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

export interface AuditEvent {
  id: string;
  tenant: string;
  actor: string;
  action: string; // e.g. deploy.create, approval.decide, zone.vend
  objectType: string;
  objectName: string;
  detail: string;
  at: string;
}

type AuditListQuery = NonNullable<
  paths["/api/v1/tenants/{org}/audit-events"]["get"]["parameters"]["query"]
>;

export type AuditFilters = Pick<
  AuditListQuery,
  "actor" | "action" | "objectType" | "from" | "to"
>;
export type AuditListOptions = AuditFilters & Pick<AuditListQuery, "limit" | "cursor">;

export interface AuditEventPage {
  events: AuditEvent[];
  nextCursor: string | null;
}

function query(filters: AuditListOptions): string {
  const p = new URLSearchParams();
  if (filters.actor) p.set("actor", filters.actor);
  if (filters.action) p.set("action", filters.action);
  if (filters.objectType) p.set("objectType", filters.objectType);
  if (filters.from) p.set("from", filters.from);
  if (filters.to) p.set("to", filters.to);
  if (filters.limit !== undefined) p.set("limit", String(filters.limit));
  if (filters.cursor) p.set("cursor", filters.cursor);
  const s = p.toString();
  return s ? `?${s}` : "";
}

function toAuditEvent(tenant: string, event: components["schemas"]["AuditEvent"]): AuditEvent {
  return {
    id: event.id,
    tenant,
    actor: event.actor,
    action: event.action,
    objectType: event.objectType,
    objectName: event.objectId,
    detail: event.payload == null ? "" : (JSON.stringify(event.payload) ?? ""),
    at: event.createdAt,
  };
}

export async function listAuditEventsPage(
  token: string | undefined,
  tenant: string,
  filters: AuditListOptions = {},
): Promise<AuditEventPage> {
  const canonicalTenant = resolveTenant(tenant);
  const res = await apiFetch<components["schemas"]["ListEventsOutputBody"]>(
    `/tenants/${encodeURIComponent(canonicalTenant)}/audit-events${query(filters)}`,
    { token },
  );
  return {
    events: (res.events ?? []).map((event) => toAuditEvent(canonicalTenant, event)),
    nextCursor: res.nextCursor ?? null,
  };
}

export async function listAuditEvents(
  token: string | undefined,
  tenant: string,
  filters: AuditListOptions = {},
): Promise<AuditEvent[]> {
  const page = await listAuditEventsPage(token, tenant, filters);
  return page.events;
}

export async function exportAuditEvents(
  token: string | undefined,
  tenant: string,
  filters: AuditFilters = {},
): Promise<string> {
  return apiFetch<string>(
    `/tenants/${encodeURIComponent(resolveTenant(tenant))}/audit-events/export${query(filters)}`,
    { token },
  );
}
