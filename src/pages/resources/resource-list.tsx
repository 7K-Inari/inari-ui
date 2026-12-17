import * as React from "react";
import { useConfirm } from "@/components/confirm";
import { Link, useMatch, useSearchParams } from "react-router-dom";

import { useAsyncResource } from "@/api/hooks";
import { deleteResource, listResources } from "@/api/resources";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/auth-context";
import type { ResourceHealth, ResourceInstanceSummary } from "@/api/types";
import { Badge, Button, Card, DataTable, Input, Select, type DataTableColumn } from "7k-design-system/react";
import { PlatformResourcesSection } from "@/pages/resources/platform-resources-section";
import { useTenant } from "@/tenant/tenant-context";
import { ALL_TENANTS, tenantLink } from "@/tenant/tenant-link";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { statusToDot } from "@/lib/status-badges";
import { formatRelative } from "@/lib/time";

export function HealthBadge({ health }: { health: ResourceHealth }) {
  const variant =
    health === "healthy"
      ? "success"
      : health === "progressing"
        ? "warning"
        : health === "degraded"
          ? "danger"
          : "neutral";
  return <Badge variant={variant}>{health}</Badge>;
}

function DeployedHealth({ health }: { health: ResourceHealth }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`status-dot ${statusToDot(health)}`} aria-hidden="true" />
      <span>{health}</span>
    </span>
  );
}

const HEALTH_FILTERS: Array<{ value: ResourceHealth | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "healthy", label: "Healthy" },
  { value: "progressing", label: "Progressing" },
  { value: "degraded", label: "Degraded" },
];

export function ResourceListPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { tenant } = useTenant();
  const { token } = useAuth();
  const resourcesRoute = useMatch("/:tenant/resources/*");
  const [searchParams, setSearchParams] = useSearchParams();
  const pendingSearchParams = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    if (pendingSearchParams.current === searchParams.toString()) {
      pendingSearchParams.current = null;
    }
  }, [searchParams]);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const {
    data: resources,
    loading,
    error,
    refetch,
  } = useAsyncResource((token) => listResources(token, tenant), [tenant], {
    refetchIntervalMs: 15_000,
  });

  const routeBase = resourcesRoute ? "resources" : "deploys";
  const isDeploys = !resourcesRoute;
  const query = searchParams.get("q") ?? "";
  const clusterFilter = searchParams.get("cluster") ?? "all";
  const requestedHealth = searchParams.get("health");
  const healthFilter = HEALTH_FILTERS.some((filter) => filter.value === requestedHealth)
    ? (requestedHealth as ResourceHealth | "all")
    : "all";

  const updateFilter = React.useCallback((key: string, value: string) => {
    // React Router's functional updater still receives render-captured params.
    // Keep pending updates until the matching URL commits so stale renders
    // cannot erase back-to-back control events.
    const next = new URLSearchParams(pendingSearchParams.current ?? searchParams);
    if (!value || (key !== "q" && value === "all")) next.delete(key);
    else next.set(key, value);
    pendingSearchParams.current = next.toString();
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const undeploy = async (id: string, name: string) => {
    if (
      !(await confirm({
        title: "Undeploy resource",
        body: `Undeploy "${name}"? This removes the instance and its desired state.`,
        confirmLabel: "Undeploy",
      }))
    ) {
      return;
    }
    setActionError(null);
    try {
      await deleteResource(token, id, tenant);
      refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to delete resource");
    }
  };

  const rows = resources ?? [];
  const clusterOptions = [...new Set(rows.map((resource) => resource.clusterId))].sort();
  const normalizedQuery = query.trim().toLowerCase();
  const visible = rows.filter((resource) => {
    const matchesQuery =
      !normalizedQuery ||
      [resource.name, resource.catalogItemName].some((value) =>
        value.toLowerCase().includes(normalizedQuery),
      );
    return (
      matchesQuery &&
      (clusterFilter === "all" || resource.clusterId === clusterFilter) &&
      (healthFilter === "all" || resource.health === healthFilter)
    );
  });
  const showTenant = tenant === ALL_TENANTS;

  const columns: DataTableColumn<ResourceInstanceSummary>[] = [
    {
      key: "name",
      label: "Name",
      render: (resource) => (
        <Link to={tenantLink(tenant, `${routeBase}/${resource.id}`)} className="table-link">
          {resource.name}
        </Link>
      ),
    },
    ...(showTenant ? [{ key: "tenant", label: "Tenant", mono: true } as const] : []),
    { key: "catalogItemName", label: "Catalog item" },
    { key: "clusterId", label: "Cluster", mono: true },
    {
      key: "health",
      label: "Health",
      render: (resource) => isDeploys ? (
        <div className="deploys-health-cell">
          <DeployedHealth health={resource.health} />
          <span className="mono-caption u-muted">{resource.status}</span>
        </div>
      ) : <DeployedHealth health={resource.health} />,
    },
    ...(isDeploys ? [] : [{ key: "status", label: "Status", mono: true } as const]),
    { key: "ownerTeam", label: "Owner team", mono: true },
    {
      key: "version",
      label: "Version",
      render: (resource) => (
        <span className="mono-data">
          {resource.version}
          {resource.updateAvailable && (
            <Badge variant="warning" className="ml-2">
              {resource.updateAvailable.to} available
            </Badge>
          )}
        </span>
      ),
    },
    ...(isDeploys ? [{
      key: "updatedAt",
      label: "Updated",
      render: (resource: ResourceInstanceSummary) => (
        <span className="mono-caption deploys-updated" title={resource.updatedAt}>
          {formatRelative(resource.updatedAt)}
        </span>
      ),
    } as const] : []),
    {
      key: "actions",
      label: "",
      render: (resource) => (
        <div className="flex flex-wrap justify-end gap-2">
          {resource.updateAvailable && (
            <Link
              to={tenantLink(tenant, `${routeBase}/${resource.id}`)}
              className="btn btn-accent btn-sm"
            >
              Upgrade
            </Link>
          )}
          <Button variant="secondary" size="sm" onClick={() => undeploy(resource.id, resource.name)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const clusterSelect = (
    <Select
      aria-label="Filter by cluster"
      value={clusterFilter}
      onChange={(event) => updateFilter("cluster", event.target.value)}
    >
      <option value="all">All clusters</option>
      {clusterOptions.map((cluster) => (
        <option key={cluster} value={cluster}>{cluster}</option>
      ))}
    </Select>
  );

  return (
    <div className={isDeploys ? "space-y-4 deploys-page" : "stack resources-page"}>
      {confirmDialog}
      {isDeploys ? (
        <PageHeader
          breadcrumb="Deliver / Deploys"
          title="Deploys"
          stackActionsOnMobile
          actions={<Link to={tenantLink(tenant, "catalog")} className="btn btn-accent">Deploy from catalog</Link>}
        />
      ) : (
        <PageHeader
          breadcrumb="Operate / Resources"
          title="Resources"
          lede="Platform resources synced from the tenant GitOps state repos, and all deployed instances across clusters and cloud accounts in this scope."
        />
      )}

      {!isDeploys && <PlatformResourcesSection />}

      <section className="space-y-3" aria-label="Deployed instances">
        <h2 className="mono-label">Deployed instances</h2>
        {resources && (
          <div className={isDeploys ? "deploys-filters" : "resources-filters"}>
            <div className={isDeploys ? "deploys-search" : "resources-search"}>
              <Input
                aria-label={isDeploys ? "Search deploys" : "Search resources"}
                value={query}
                onChange={(value) => updateFilter("q", value)}
                placeholder={isDeploys ? "Search deploys…" : "Search resources…"}
              />
            </div>
            <div className={isDeploys ? "deploys-cluster-filter" : "resources-cluster-filter"}>
              {clusterSelect}
            </div>
            <div className={isDeploys ? "deploys-health-filters" : "resources-health-filters"} role="group" aria-label="Filter by health">
              {HEALTH_FILTERS.map((filter) => {
                const count = filter.value === "all"
                  ? rows.length
                  : rows.filter((resource) => resource.health === filter.value).length;
                return (
                  <Button
                    key={filter.value}
                    variant={healthFilter === filter.value ? "secondary" : "ghost"}
                    size="sm"
                    aria-pressed={healthFilter === filter.value}
                    onClick={() => updateFilter("health", filter.value)}
                  >
                    {filter.label} ({count})
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <Card className={isDeploys ? undefined : "resources-state-card"}>
            <div className="card-body">
              Failed to load resources: {error.message}
            </div>
          </Card>
        )}

        {actionError && <p className="text-sm u-danger">{actionError}</p>}

        {!error && loading && !resources && (
          <LoadingState label="Loading resources…" />
        )}

        {!error && resources && visible.length === 0 && (
          <Card className={isDeploys ? undefined : "resources-state-card resources-empty-card"}>
            <div className="card-body">
              <p className="text-sm u-muted">
                {resources.length === 0
                  ? isDeploys
                    ? "No deploys yet. Deploy something from the catalog to see it here."
                    : "No resources yet. Deploy something from the catalog to see it here."
                  : "No resources match this filter."}
              </p>
              {resources.length === 0 && (
                <Link to={tenantLink(tenant, "catalog")} className="btn btn-secondary">Browse catalog</Link>
              )}
            </div>
          </Card>
        )}

        {visible.length > 0 && (isDeploys ? (
          <DataTable<ResourceInstanceSummary>
            columns={columns}
            rows={visible}
            rowKey="id"
          />
        ) : (
          <Card className="resources-table-card resources-instances-card">
            <DataTable<ResourceInstanceSummary>
              columns={columns}
              rows={visible}
              rowKey="id"
            />
          </Card>
        ))}
      </section>
    </div>
  );
}
