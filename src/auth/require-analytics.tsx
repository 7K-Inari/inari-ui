import type { ReactNode } from "react";
import { Alert, Button, EmptyState } from "7k-design-system/react";

import { analyticsPermissionsFor, type AnalyticsCapability } from "@/auth/analytics-permissions";
import { usePermissions } from "@/auth/permissions-context";
import { LoadingState } from "@/components/loading";
import { ALL_TENANTS } from "@/tenant/tenant-link";

const REQUIRED_PERMISSION: Record<AnalyticsCapability, string> = {
  read: "Analytics read permission is required for this organization.",
  draft: "RICE draft permission is required for this organization.",
  manage: "RICE finalization permission is required for this organization.",
};

export function RequireAnalytics({
  tenant,
  platform = false,
  capability = "read",
  children,
}: {
  tenant: string;
  platform?: boolean;
  capability?: AnalyticsCapability;
  children: ReactNode;
}) {
  const permissions = usePermissions();

  if (!platform && tenant === ALL_TENANTS) {
    return (
      <EmptyState
        title="Select an organization"
        body="Adoption and RICE data are available only within an authorized organization context."
      />
    );
  }
  if (permissions.resolution === "loading") {
    return <LoadingState label="Resolving analytics permissions…" />;
  }
  if (permissions.resolution === "unavailable") {
    return (
      <Alert variant="warning" role="alert">
        <p>Unable to verify analytics permissions.</p>
        <Button variant="secondary" size="sm" onClick={permissions.retryPermissions}>
          Retry permissions
        </Button>
      </Alert>
    );
  }

  const hint = platform
    ? permissions.canCreateOrganizations
    : analyticsPermissionsFor(permissions, tenant)[capability];
  if (hint === true || (!platform && capability === "read" && hint === undefined)) {
    return <>{children}</>;
  }
  if (hint === undefined) {
    return (
      <Alert variant="neutral" role="alert">
        Editing is unavailable until the capability is known. Read-only analytics may still be available.
      </Alert>
    );
  }
  return (
    <Alert variant="warning" role="alert">
      {platform
        ? "Inari administrator permission is required for this instance surface."
        : REQUIRED_PERMISSION[capability]}
    </Alert>
  );
}
