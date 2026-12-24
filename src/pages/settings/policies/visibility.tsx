import * as React from "react";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import {
  listCatalogVisibility,
  putCatalogVisibility,
  type OrgVisibilityEntry,
} from "@/api/policies";
import { useAuth } from "@/auth/auth-context";
import { Badge, Button, Card } from "7k-design-system/react";
import { useOrgCapabilities } from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";

function displayName(entry: OrgVisibilityEntry): string {
  return entry.displayName || entry.name || entry.itemId;
}

function visibilityState(entry: OrgVisibilityEntry): string {
  if (entry.visible) return "visible";
  if (entry.orgHidden && entry.platformHidden) return "hidden by organization and platform";
  if (entry.orgHidden) return "hidden by organization";
  if (entry.platformHidden) return "hidden by platform";
  return "hidden";
}

function restrictionReason(entry: OrgVisibilityEntry): string {
  if (entry.orgHidden && entry.platformHidden) {
    return "Organization overlay and platform rules both hide this item.";
  }
  if (entry.orgHidden) return "Hidden by the organization overlay.";
  if (entry.platformHidden) return "Managed and hidden by platform rules.";
  return "Visible through platform rules and the organization overlay.";
}

function RuleRow({
  tenant,
  entry,
  canWrite,
  onChanged,
}: {
  tenant: string;
  entry: OrgVisibilityEntry;
  canWrite: boolean;
  onChanged: () => void;
}) {
  const { token } = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const platformOnlyHidden = entry.platformHidden && !entry.orgHidden;

  const toggle = async () => {
    if (busy || platformOnlyHidden) return;
    setActionError(null);
    setBusy(true);
    try {
      const show = !entry.visible && entry.orgHidden;
      await putCatalogVisibility(token, tenant, entry.itemId, show);
      onChanged();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Failed to update visibility",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className="border-t hover:u-raised/30">
      <td className="px-4 py-2 font-medium">{displayName(entry)}</td>
      <td className="px-4 py-2 font-mono text-xs">{entry.itemId}</td>
      <td className="px-4 py-2">
        <Badge variant={entry.visible ? "success" : "neutral"}>
          {visibilityState(entry)}
        </Badge>
      </td>
      <td className="px-4 py-2 text-xs u-muted">{restrictionReason(entry)}</td>
      <td className="px-4 py-2 text-right">
        {actionError && (
          <span role="alert" className="mr-2 text-xs u-danger">{actionError}</span>
        )}
        {canWrite && platformOnlyHidden && (
          <span className="text-xs u-muted">Managed by platform</span>
        )}
        {canWrite && !platformOnlyHidden && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={toggle}>
            {busy ? "Saving…" : entry.visible ? "Hide" : "Show"}
          </Button>
        )}
      </td>
    </tr>
  );
}

export function VisibilityPage() {
  const { tenant } = useTenant();
  return <VisibilityForTenant key={tenant} tenant={tenant} />;
}

function VisibilityForTenant({ tenant }: { tenant: string }) {
  const { canWriteSettings } = useOrgCapabilities();
  const { data: entries, loading, error, refetch } = useAsyncResource(
    (t) => listCatalogVisibility(t, tenant),
    [tenant],
  );

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        breadcrumb="Govern / Settings / Policies / Visibility"
        title="Catalog visibility"
        lede="Effective visibility from platform rules and this organization's overlay. Hidden items are not deployable by this organization."
        actions={
          !canWriteSettings ? (
            <span className="text-xs u-muted">Read-only (org viewer)</span>
          ) : undefined
        }
      />

      {error && (
        <Card>
          <div className="card-body">Failed to load catalog visibility: {error.message}</div>
        </Card>
      )}
      {!error && loading && !entries && <LoadingState label="Loading catalog visibility…" />}
      {!error && entries && entries.length === 0 && (
        <Card>
          <div className="card-body">No catalog items are available.</div>
        </Card>
      )}

      {entries && entries.length > 0 && (
        <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="u-raised/50 text-left text-xs u-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Item</th>
                <th className="px-4 py-2 font-medium">ID</th>
                <th className="px-4 py-2 font-medium">State</th>
                <th className="px-4 py-2 font-medium">Restriction</th>
                <th className="px-4 py-2" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <RuleRow
                  key={entry.itemId}
                  tenant={tenant}
                  entry={entry}
                  canWrite={canWriteSettings}
                  onChanged={refetch}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
