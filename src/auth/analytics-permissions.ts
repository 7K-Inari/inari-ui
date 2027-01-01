import type { PermissionsState } from "@/auth/permissions-context";
import { ALL_TENANTS } from "@/tenant/tenant-link";

export type AnalyticsCapability = "read" | "draft" | "manage";

export interface AnalyticsPermissions {
  read?: boolean;
  draft?: boolean;
  manage?: boolean;
}

export function analyticsPermissionsFor(
  permissions: PermissionsState,
  tenant: string,
): AnalyticsPermissions {
  if (tenant === ALL_TENANTS) return {};
  const projection = permissions.tenants?.[tenant];
  return {
    ...(projection?.canViewAdoption !== undefined ? { read: projection.canViewAdoption } : {}),
    ...(projection?.canDraftRice !== undefined ? { draft: projection.canDraftRice } : {}),
    ...(projection?.canManageRice !== undefined ? { manage: projection.canManageRice } : {}),
  };
}
