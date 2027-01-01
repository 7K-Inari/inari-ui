import { NavLink } from "react-router-dom";
import { Badge, Tooltip } from "7k-design-system/react";

import { listApprovalsInbox } from "@/api/approvals";
import { listClusters } from "@/api/clusters";
import { useAsyncResource } from "@/api/hooks";
import { analyticsPermissionsFor } from "@/auth/analytics-permissions";
import { usePermissions } from "@/auth/permissions-context";
import { ExtensionNavItems } from "@/ext/slots";
import { INSTANCE_NAV_SECTION, NAV_SECTIONS, type NavItem } from "@/layout/nav";
import { tenantLink } from "@/tenant/tenant-link";
import { ALL_TENANTS } from "@/tenant/tenant-link";
import { useTenant } from "@/tenant/tenant-context";

function useNavCounts(tenant: string, enabled = true) {
  const { data: approvals } = useAsyncResource(
    (token) => listApprovalsInbox(token),
    [tenant],
    { refetchIntervalMs: 30_000, enabled },
  );
  const { data: clusters } = useAsyncResource(
    (token) => listClusters(token, tenant),
    [tenant],
    { refetchIntervalMs: 30_000, enabled },
  );
  return {
    pendingApprovals: approvals?.length ?? 0,
    degradedClusters: (clusters ?? []).filter((c) => c.status === "degraded").length,
  };
}

interface NavCounts {
  pendingApprovals: number;
  degradedClusters: number;
}

export function SidebarNav({
  onNavigate,
  counts,
}: {
  onNavigate?: () => void;
  counts?: NavCounts;
}) {
  const { tenant } = useTenant();
  const permissions = usePermissions();
  const ownCounts = useNavCounts(tenant, !counts);
  const effectiveCounts = counts ?? ownCounts;
  const analytics = analyticsPermissionsFor(permissions, tenant);

  const badgeFor = (path: string) => {
    if (path === "approvals" && effectiveCounts.pendingApprovals > 0)
      return <Badge variant="warning">{effectiveCounts.pendingApprovals}</Badge>;
    if (path === "clusters" && effectiveCounts.degradedClusters > 0)
      return <Badge variant="danger">{effectiveCounts.degradedClusters}</Badge>;
    return null;
  };

  const renderItem = (item: NavItem) => {
    const badge = badgeFor(item.path);
    const link = (
      <NavLink
        to={item.absolute ? item.path : tenantLink(tenant, item.path)}
        onClick={onNavigate}
        end={item.path === "overview"}
        className={({ isActive }) =>
          `nav-item nav-item-accent${isActive ? " active" : ""}`
        }
        aria-label={item.label}
      >
        <item.icon size={16} aria-hidden="true" />
        <span className="sidebar-item-label">{item.label}</span>
        {badge && <span className="sidebar-item-badge">{badge}</span>}
      </NavLink>
    );
    return (
      <li key={`${item.absolute ? "instance" : "tenant"}:${item.path}`}>
        <Tooltip
          content={item.label}
          position="right"
          style={{ display: "block", width: "100%" }}
        >
          {link}
        </Tooltip>
      </li>
    );
  };

  return (
    <>
      <nav className="nav nav-vertical sidebar-nav" aria-label="Primary">
        {NAV_SECTIONS.map((section, i) => (
          <div key={section.title ?? `section-${i}`} className="sidebar-group">
            {section.title && (
              <p className="mono-label sidebar-group-label">{section.title}</p>
            )}
            <ul>
              {section.items
                .filter((item) =>
                  item.requiredCapability !== "analyticsRead" ||
                  (tenant !== ALL_TENANTS && analytics.read === true),
                )
                .map(renderItem)}
            </ul>
          </div>
        ))}
        {permissions.resolution === "ready" && permissions.canCreateOrganizations && (
          <div className="sidebar-group">
            <p className="mono-label sidebar-group-label">{INSTANCE_NAV_SECTION.title}</p>
            <ul>{INSTANCE_NAV_SECTION.items.map(renderItem)}</ul>
          </div>
        )}
        <div className="sidebar-group sidebar-extensions">
          <p className="mono-label sidebar-group-label">Extensions</p>
          <ExtensionNavItems tenant={tenant} onNavigate={onNavigate} />
        </div>
      </nav>
    </>
  );
}

export function Sidebar() {
  const { tenant } = useTenant();
  const counts = useNavCounts(tenant);
  return (
    <aside className="sidebar" aria-label="Sidebar">
      <SidebarNav counts={counts} />
    </aside>
  );
}
