import { Link } from "react-router-dom";
import { Alert, Badge, DataTable, Skeleton, type DataTableColumn } from "7k-design-system/react";

import { listAuditEvents, type AuditEvent } from "@/api/audit";
import { useAsyncResource } from "@/api/hooks";
import { listResources } from "@/api/resources";
import type { ClusterDetail, ResourceInstanceSummary } from "@/api/types";
import { formatRelative } from "@/lib/time";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { HealthBadge } from "@/pages/resources/resource-list";

export function InstancesTab({ cluster }: { cluster: ClusterDetail }) {
  const { tenant } = useTenant();
  const { data: resources, loading, error } = useAsyncResource(
    (token) => listResources(token, tenant),
    [cluster.id, tenant],
    { refetchIntervalMs: 15_000 },
  );
  const instances = (resources ?? []).filter((resource) => resource.clusterId === cluster.id);

  if (error) return <Alert variant="danger">Failed to load instances: {error.message}</Alert>;
  if (loading && !resources) {
    return <div className="overview-card-skeleton" aria-busy="true"><Skeleton height={32} /><Skeleton height={32} /></div>;
  }
  if (instances.length === 0) {
    return (
      <div className="empty">
        <span className="empty-title">No instances on this cluster</span>
        <span className="empty-text">Deploy a catalog item to this cluster to see it here.</span>
      </div>
    );
  }

  const columns: DataTableColumn<ResourceInstanceSummary>[] = [
    {
      key: "name",
      label: "Name",
      render: (resource) => (
        <Link to={tenantLink(tenant, `resources/${resource.id}`)} className="table-link">
          {resource.name}
        </Link>
      ),
    },
    { key: "catalogItemName", label: "Catalog item" },
    { key: "version", label: "Version", mono: true },
    { key: "health", label: "Health", render: (resource) => <HealthBadge health={resource.health} /> },
    { key: "updatedAt", label: "Updated", mono: true, render: (resource) => formatRelative(resource.updatedAt) },
  ];
  return <DataTable columns={columns} rows={instances} rowKey="id" />;
}

export function AuditTab({ cluster }: { cluster: ClusterDetail }) {
  const { tenant } = useTenant();
  const { data: events, loading, error } = useAsyncResource(
    (authToken) => listAuditEvents(authToken, tenant, { objectType: "cluster", limit: 100 }),
    [cluster.id, tenant],
  );
  const clusterEvents = (events ?? []).filter(
    (event) => event.objectName === cluster.name || event.objectName === cluster.id,
  );

  if (error) return <Alert variant="danger">Failed to load audit events: {error.message}</Alert>;
  if (loading && !events) {
    return <div className="overview-card-skeleton" aria-busy="true"><Skeleton height={32} /><Skeleton height={32} /></div>;
  }
  if (clusterEvents.length === 0) {
    return <div className="empty">No audit events for this cluster.</div>;
  }

  const columns: DataTableColumn<AuditEvent>[] = [
    { key: "at", label: "Time", mono: true, render: (event) => <span title={event.at}>{formatRelative(event.at)}</span> },
    { key: "actor", label: "Actor", mono: true },
    { key: "action", label: "Action", render: (event) => <Badge variant="info">{event.action}</Badge> },
    { key: "detail", label: "Detail" },
  ];
  return <DataTable columns={columns} rows={clusterEvents} rowKey="id" />;
}
