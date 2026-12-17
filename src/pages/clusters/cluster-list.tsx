import { Link, useSearchParams } from "react-router-dom";
import * as React from "react";
import { Alert, Button, DataTable, Modal, Skeleton, type DataTableColumn } from "7k-design-system/react";
import { ChevronLeft, SlidersHorizontal } from "lucide-react";

import { deleteCluster, listClusters } from "@/api/clusters";
import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import type { ClusterStatus, ClusterSummary } from "@/api/types";
import { Dropdown } from "@/components/dropdown";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { formatRelative } from "@/lib/time";
import { useTenant } from "@/tenant/tenant-context";
import { ALL_TENANTS, tenantLink } from "@/tenant/tenant-link";
import { ClusterStatusDot } from "@/pages/clusters/status-badge";

const STATUS_OPTIONS: Array<{ value: ClusterStatus; label: string }> = [
  { value: "connected", label: "Connected" },
  { value: "pending", label: "Pending" },
  { value: "pending_approval", label: "Pending approval" },
  { value: "degraded", label: "Degraded" },
  { value: "cordoned", label: "Cordoned" },
  { value: "revoked", label: "Revoked" },
  { value: "decommissioned", label: "Decommissioned" },
  { value: "disconnected", label: "Disconnected" },
];

const QUICK_FILTERS: Array<{ value: ClusterStatus | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "connected", label: "Healthy" },
  { value: "degraded", label: "Degraded" },
  { value: "pending", label: "Pending" },
];

export function ClusterListPage() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get("status") ?? "all";
  const [confirmCancel, setConfirmCancel] = React.useState<ClusterSummary | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const {
    data: clusters,
    loading,
    error,
    refetch,
  } = useAsyncResource((token) => listClusters(token, tenant), [tenant], {
    refetchIntervalMs: 15_000,
  });

  const cancelRegistration = async (cluster: ClusterSummary) => {
    setConfirmCancel(null);
    setActionError(null);
    try {
      await deleteCluster(token, cluster.id, tenant);
      refetch();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Failed to cancel registration",
      );
    }
  };

  const setStatusFilter = (status: string) => {
    const next = new URLSearchParams(searchParams);
    if (status === "all") next.delete("status");
    else next.set("status", status);
    setSearchParams(next, { replace: true });
  };

  const all = clusters ?? [];
  const visible = all.filter((c) => statusFilter === "all" || c.status === statusFilter);
  const degraded = all.filter((c) => c.status === "degraded").length;

  const columns: DataTableColumn<ClusterSummary>[] = [
    {
      key: "name",
      label: "Name",
      render: (c) => (
        <Link to={tenantLink(tenant, `clusters/${c.id}`)} className="table-link">
          {c.name}
        </Link>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (c) => <ClusterStatusDot status={c.status} />,
    },
    ...(tenant === ALL_TENANTS ? [{ key: "tenant", label: "Tenant", mono: true } as const] : []),
    {
      key: "k8sVersion",
      label: "Version",
      mono: true,
      render: (c) => c.k8sVersion ?? "—",
    },
    {
      key: "nodes",
      label: "Nodes",
      mono: true,
      render: () => (
        <span className="u-muted" title="Node count is not reported by the cluster API">—</span>
      ),
    },
    {
      key: "createdAt",
      label: "Age",
      mono: true,
      render: (c) => formatRelative(c.createdAt),
    },
    {
      key: "actions",
      label: "Actions",
      render: (c) =>
        c.status === "pending" ? (
          <span className="cluster-row-actions">
            <Link
              to={tenantLink(tenant, `clusters/new?cluster=${c.id}`)}
              className="btn btn-secondary btn-sm"
            >
              Resume registration
            </Link>
            <Button variant="danger" size="sm" onClick={() => setConfirmCancel(c)}>
              Cancel registration
            </Button>
          </span>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumb={
          <Link to={tenantLink(tenant, "overview")} className="breadcrumb-back" aria-label="Back to overview">
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Operate / Clusters</span>
          </Link>
        }
        title="Clusters"
        actions={
          <Link to={tenantLink(tenant, "clusters/new")} className="btn btn-accent">
            Register cluster
          </Link>
        }
      />

      {degraded > 0 && (
        <div className="banner banner-warning" data-testid="degraded-banner">
          <span className="banner-count">{degraded}</span>
          <span>
            degraded cluster{degraded === 1 ? "" : "s"} need{degraded === 1 ? "s" : ""} attention
          </span>
          <Link to="?status=degraded" className="banner-link">
            View degraded
          </Link>
        </div>
      )}

      <FilterBar
        search={false}
        className="cluster-filter-bar"
        tags={{
          param: "status",
          items: QUICK_FILTERS.map((f) => ({
            value: f.value,
            label: f.label,
          })),
        }}
      >
        <Button
          variant="ghost"
          size="sm"
          className="cluster-disconnected-filter"
          aria-pressed={statusFilter === "disconnected"}
          onClick={() => setStatusFilter(statusFilter === "disconnected" ? "all" : "disconnected")}
        >
          Disconnected · {all.filter((c) => c.status === "disconnected").length}
        </Button>
        <Dropdown
          label="More status filters"
          trigger={
            <button type="button" className="btn btn-ghost btn-sm btn-icon">
              <SlidersHorizontal size={16} aria-hidden="true" />
            </button>
          }
        >
          {(close) => (
            <>
              <button type="button" className="menu-item" role="menuitem" onClick={() => { setStatusFilter("all"); close(); }}>
                All statuses
              </button>
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className="menu-item"
                  role="menuitem"
                  aria-current={statusFilter === option.value ? "true" : undefined}
                  onClick={() => { setStatusFilter(option.value); close(); }}
                >
                  {option.label}
                </button>
              ))}
            </>
          )}
        </Dropdown>
      </FilterBar>

      {error && (
        <Alert variant="danger">
          <span>Failed to load clusters: {error.message}</span>
          <Button variant="secondary" size="sm" onClick={refetch}>
            Retry
          </Button>
        </Alert>
      )}

      {!error && loading && !clusters && (
        <div className="overview-card-skeleton" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={32} />
          ))}
        </div>
      )}

      {!error && clusters && visible.length === 0 && (
        <div className="empty">
          <span className="empty-title">
            {all.length === 0 ? "No clusters registered" : "No clusters match"}
          </span>
          <span className="empty-text">
            {all.length === 0
              ? "No clusters registered yet. Connect your first cluster to unlock the live capability catalog."
              : "No clusters match this filter."}
          </span>
          {all.length === 0 && (
            <Link to={tenantLink(tenant, "clusters/new")} className="btn btn-accent">
              Register your first cluster
            </Link>
          )}
        </div>
      )}

      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {visible.length > 0 && (
        <DataTable<ClusterSummary> columns={columns} rows={visible} rowKey="id" />
      )}

      <Modal
        open={confirmCancel !== null}
        onClose={() => setConfirmCancel(null)}
        aria-label="Cancel registration"
      >
        {confirmCancel && (
          <div className="decision-modal">
            <h2 className="mono-label">Cancel registration</h2>
            <p>
              Cancel the pending registration for &quot;{confirmCancel.name}&quot;? This deletes
              the cluster record.
            </p>
            <div className="wizard-actions">
              <Button variant="ghost" onClick={() => setConfirmCancel(null)}>
                Keep registration
              </Button>
              <Button variant="danger" onClick={() => void cancelRegistration(confirmCancel)}>
                Cancel registration
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
