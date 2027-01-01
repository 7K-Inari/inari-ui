import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Alert, Badge, Button, DataTable, EmptyState, FormGroup, Input, Select } from "7k-design-system/react";

import { ApiError } from "@/api/client";
import {
  listOrganizationRiceProposals,
  listPlatformRiceProposals,
  type RiceProposal,
} from "@/api/rice";
import { useAsyncResource } from "@/api/hooks";
import { analyticsPermissionsFor } from "@/auth/analytics-permissions";
import { usePermissions } from "@/auth/permissions-context";
import { RequireAnalytics } from "@/auth/require-analytics";
import { KeysetPaginationControls } from "@/components/keyset-pagination";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { formatUtcTimestamp } from "@/lib/time";
import { useKeysetPagination } from "@/lib/use-keyset-pagination";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { formatRiceScore } from "@/pages/rice/rice-validation";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type StatusFilter = "draft" | "finalized" | undefined;

function ProposalList({ platform }: { platform: boolean }) {
  const { tenant } = useTenant();
  const permissions = usePermissions();
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get("status");
  const status: StatusFilter = rawStatus === "draft" || rawStatus === "finalized" ? rawStatus : undefined;
  const organization = platform ? params.get("org") ?? "" : "";
  const pagination = useKeysetPagination(JSON.stringify([platform, tenant, status, organization]));
  const { data, loading, error, refetch } = useAsyncResource(
    (token) => platform
      ? listPlatformRiceProposals(token, {
          org: organization || undefined,
          status,
          cursor: pagination.cursor,
          limit: 25,
        })
      : listOrganizationRiceProposals(token, tenant, {
          status,
          cursor: pagination.cursor,
          limit: 25,
        }),
    [platform, tenant, status, organization, pagination.cursor],
  );
  const [organizationDraftState, setOrganizationDraftState] = React.useState({ organization, value: organization });
  if (organizationDraftState.organization !== organization) {
    setOrganizationDraftState({ organization, value: organization });
  }
  const organizationDraft = organizationDraftState.value;
  const [organizationError, setOrganizationError] = React.useState<string | null>(null);

  const setStatus = (next: string) => {
    const updated = new URLSearchParams(params);
    if (next === "draft" || next === "finalized") updated.set("status", next);
    else updated.delete("status");
    setParams(updated);
  };
  const applyOrganization = (event: React.FormEvent) => {
    event.preventDefault();
    const value = organizationDraft.trim();
    if (value && !UUID_PATTERN.test(value)) {
      setOrganizationError("Enter a valid organization UUID.");
      return;
    }
    setOrganizationError(null);
    const updated = new URLSearchParams(params);
    if (value) updated.set("org", value);
    else updated.delete("org");
    setParams(updated);
  };

  const canCreate = platform
    ? permissions.canCreateOrganizations
    : analyticsPermissionsFor(permissions, tenant).draft === true;
  const createPath = platform ? "/platform/rice-proposals/new" : tenantLink(tenant, "rice-proposals/new");

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={platform ? "Instance / RICE" : "Govern / RICE"}
        title={platform ? "Instance RICE administration" : "RICE proposals"}
        lede={platform
          ? "Administer instance and organization proposals through exact-owner platform routes."
          : "Draft, prioritize, finalize, and inspect immutable RICE proposal history."}
        actions={canCreate ? (
          <Link to={createPath} className="btn btn-accent">
            {platform ? "New instance proposal" : "New proposal"}
          </Link>
        ) : undefined}
      />

      <div className="flex flex-wrap items-end gap-3">
        <FormGroup label="Status" labelFor="rice-status-filter">
          <Select id="rice-status-filter" value={status ?? "all"} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="finalized">Finalized</option>
          </Select>
        </FormGroup>
        {platform && (
          <form onSubmit={applyOrganization} noValidate className="flex flex-wrap items-end gap-2">
            <Input
              id="rice-organization-filter"
              label="Organization ID (UUID)"
              value={organizationDraft}
              onChange={(value) => { setOrganizationDraftState({ organization, value }); setOrganizationError(null); }}
              placeholder="Optional exact organization ID"
              aria-invalid={organizationError ? true : undefined}
              aria-describedby={organizationError ? "rice-organization-error" : undefined}
            />
            <Button type="submit" variant="secondary">Apply organization filter</Button>
          </form>
        )}
      </div>
      {organizationError && <p id="rice-organization-error" role="alert" className="text-sm u-danger">{organizationError}</p>}

      {pagination.error && (
        <Alert variant="warning" role="alert">
          {pagination.error}
          <Button variant="secondary" size="sm" onClick={pagination.reset}>Reset to first page</Button>
        </Alert>
      )}
      {error && (
        <Alert variant={error instanceof ApiError && error.status === 403 ? "warning" : "danger"} role="alert">
          <p>
            {error instanceof ApiError && error.status === 403 ? "RICE request forbidden" : "Failed to load RICE proposals"}: {error.message}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={refetch}>Retry</Button>
            <Button variant="ghost" size="sm" onClick={pagination.reset}>Reset to first page</Button>
          </div>
        </Alert>
      )}
      {loading && <LoadingState label="Loading RICE proposals…" rows={4} />}
      {!loading && !error && data && (
        <DataTable<RiceProposal>
          columns={[
            {
              key: "title",
              label: "Proposal",
              render: (proposal) => (
                <Link
                  to={platform
                    ? `/platform/rice-proposals/${encodeURIComponent(proposal.id)}`
                    : tenantLink(tenant, `rice-proposals/${encodeURIComponent(proposal.id)}`)}
                  className="table-link"
                >
                  {proposal.title}
                </Link>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (proposal) => <Badge variant={proposal.status === "finalized" ? "neutral" : "info"}>{proposal.status}</Badge>,
            },
            ...(platform ? [{
              key: "owner",
              label: "Owner scope",
              mono: true,
              render: (proposal: RiceProposal) => proposal.ownerScope === "organization" ? `organization / ${proposal.orgId ?? "unknown"}` : "instance",
            }] : []),
            { key: "score", label: "Server score", mono: true, render: (proposal) => formatRiceScore(proposal.head.score) },
            { key: "revision", label: "Revision", mono: true, render: (proposal) => proposal.currentRevision },
            { key: "updated", label: "Updated (UTC)", mono: true, render: (proposal) => formatUtcTimestamp(proposal.updatedAt) },
          ]}
          rows={data.items}
          rowKey="id"
          empty={<EmptyState title="No RICE proposals" body="No proposals match this scope and filter. Create a draft when you have draft permission." />}
        />
      )}
      <KeysetPaginationControls
        pagination={pagination}
        nextCursor={!loading && !error && !pagination.error ? data?.nextCursor ?? null : null}
      />
    </div>
  );
}

export function OrganizationRiceProposalListPage() {
  const { tenant } = useTenant();
  return <RequireAnalytics tenant={tenant}><ProposalList platform={false} /></RequireAnalytics>;
}

export function PlatformRiceProposalListPage() {
  const { tenant } = useTenant();
  return <RequireAnalytics tenant={tenant} platform><ProposalList platform /></RequireAnalytics>;
}
