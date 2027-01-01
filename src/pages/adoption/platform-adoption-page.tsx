import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, DataTable, EmptyState } from "7k-design-system/react";

import {
  listPlatformAdoptionOrganizations,
  type AdoptionWindow,
  type OrganizationAdoptionView,
} from "@/api/adoption";
import { useAsyncResource } from "@/api/hooks";
import { RequireAnalytics } from "@/auth/require-analytics";
import { KeysetPaginationControls } from "@/components/keyset-pagination";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { useKeysetPagination } from "@/lib/use-keyset-pagination";
import { AdoptionViewContent } from "@/pages/adoption/adoption-view";
import { AdoptionErrorNotice } from "@/pages/adoption/error-notice";
import { formatPercentage } from "@/pages/adoption/format";
import { useAdoptionResource } from "@/pages/adoption/use-adoption-resource";
import { WindowSelector } from "@/pages/adoption/window-selector";
import { useTenant } from "@/tenant/tenant-context";

function windowFrom(value: string | null): AdoptionWindow {
  return value === "7d" || value === "30d" ? value : "24h";
}

function OrganizationPages({ window }: { window: AdoptionWindow }) {
  const pagination = useKeysetPagination(window);
  const { data, loading, error, refetch } = useAsyncResource(
    (token) => listPlatformAdoptionOrganizations(token, window, { cursor: pagination.cursor, limit: 25 }),
    [window, pagination.cursor],
  );
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const items = !loading && !error ? data?.items ?? [] : [];
  const selected = items.find((item) => item.organization.id === selectedId);

  return (
    <section aria-label="Per-organization adoption" className="space-y-4">
      <h2 className="mono-label">Per-organization adoption</h2>
      {pagination.error && (
        <AdoptionErrorNotice error={new Error(pagination.error)} onRetry={refetch} onReset={pagination.reset} />
      )}
      {error && <AdoptionErrorNotice error={error} onRetry={refetch} onReset={pagination.reset} />}
      {loading && <LoadingState label="Loading organization adoption pages…" rows={4} />}
      {!loading && !error && data && (
        <div data-testid="organization-table">
          <DataTable<OrganizationAdoptionView>
            columns={[
              {
                key: "organization",
                label: "Organization",
                render: (row) => <><span>{row.organization.displayName}</span><span className="mono-caption block">{row.organization.slug}</span></>,
              },
              {
                key: "activeUsers",
                label: "Active users",
                mono: true,
                render: (row) => row.adoption.activeUsers.status === "ok" ? row.adoption.activeUsers.value ?? "—" : "Unknown",
              },
              {
                key: "active",
                label: "Organization active",
                render: (row) => row.adoption.isActiveOrganization === undefined ? "Unknown" : row.adoption.isActiveOrganization ? "Yes" : "No",
              },
              { key: "registered", label: "Registered", mono: true, render: (row) => row.adoption.clusters.registered },
              { key: "connected", label: "Connected", mono: true, render: (row) => row.adoption.clusters.currentlyConnected },
              { key: "recent", label: "Recently active", mono: true, render: (row) => row.adoption.clusters.recentlyActive },
              {
                key: "managed",
                label: "Actively managed",
                mono: true,
                render: (row) => row.adoption.clusters.activelyManaged.status === "ok" ? row.adoption.clusters.activelyManaged.value ?? "—" : "Unknown",
              },
              {
                key: "deployments",
                label: "Deployments",
                mono: true,
                render: (row) => {
                  const feature = row.adoption.features?.find((item) => item.feature === "deployments");
                  return feature?.rate.status === "ok" && feature.rate.percentage !== undefined
                    ? formatPercentage(feature.rate.percentage)
                    : feature?.rate.status === "not_applicable" ? "Not applicable" : "Unknown";
                },
              },
              {
                key: "actions",
                label: "Details",
                render: (row) => (
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`View details for ${row.organization.displayName}`}
                    onClick={() => setSelectedId(row.organization.id)}
                  >
                    View details
                  </Button>
                ),
              },
            ]}
            rows={items}
            rowKey={(row) => row.organization.id}
            empty={<EmptyState title="No active organizations on this page" body="This does not change or imply the independent instance totals." />}
          />
        </div>
      )}
      <KeysetPaginationControls
        pagination={pagination}
        nextCursor={!loading && !error && !pagination.error ? data?.nextCursor ?? null : null}
      />
      {selected && (
        <section role="region" aria-label={`${selected.organization.displayName} adoption details`} className="space-y-3">
          <h3 className="mono-label">{selected.organization.displayName} details</h3>
          <AdoptionViewContent view={selected.adoption} scope="organization" />
        </section>
      )}
    </section>
  );
}

function InstanceAdoption({ window }: { window: AdoptionWindow }) {
  const resource = useAdoptionResource({ scope: "platform", tenant: "all", window });
  return (
    <>
      {resource.error && <AdoptionErrorNotice error={resource.error} onRetry={resource.refetch} />}
      {resource.data ? (
        <AdoptionViewContent view={resource.data} lastGood={resource.lastGood ?? undefined} scope="instance" />
      ) : resource.lastGood ? (
        <AdoptionViewContent view={resource.lastGood} historical scope="instance" />
      ) : resource.loading ? (
        <LoadingState label="Loading instance adoption…" rows={5} />
      ) : (
        <EmptyState title="Instance adoption unavailable" body="No independent instance aggregate is available." />
      )}
    </>
  );
}

export function PlatformAdoptionPage() {
  const { tenant } = useTenant();
  const [params, setParams] = useSearchParams();
  const window = windowFrom(params.get("window"));
  const setWindow = (next: AdoptionWindow) => {
    const updated = new URLSearchParams(params);
    updated.set("window", next);
    setParams(updated);
  };
  return (
    <RequireAnalytics tenant={tenant} platform>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Instance / Adoption"
          title="Instance adoption"
          lede="Independent instance distinct totals and bounded per-organization aggregate pages."
          actions={<Link to="/platform/adoption/dora" className="btn btn-secondary">Monthly DORA</Link>}
        />
        <div className="max-w-xs"><WindowSelector value={window} onChange={setWindow} /></div>
        <InstanceAdoption window={window} />
        <OrganizationPages key={window} window={window} />
      </div>
    </RequireAnalytics>
  );
}
