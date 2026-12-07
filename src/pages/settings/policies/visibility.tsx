import * as React from "react";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import {
  listCatalogVisibility,
  putCatalogVisibility,
} from "@/api/policies";
import type { CatalogVisibilityRule } from "@/api/policies";
import { useAuth } from "@/auth/auth-context";
import { Badge } from "7k-design-system/react";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import { useOrgCapabilities } from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";

function RuleRow({
  tenant,
  rule,
  canWrite,
  onChanged,
}: {
  tenant: string;
  rule: CatalogVisibilityRule;
  canWrite: boolean;
  onChanged: () => void;
}) {
  const { token } = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const toggle = async () => {
    setActionError(null);
    setBusy(true);
    try {
      await putCatalogVisibility(token, tenant, rule.itemId, !rule.visible);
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
      <td className="px-4 py-2 font-medium">{rule.itemName}</td>
      <td className="px-4 py-2 font-mono text-xs">{rule.itemId}</td>
      <td className="px-4 py-2">
        {rule.visible ? (
          <Badge variant="success">visible</Badge>
        ) : (
          <Badge variant="neutral">hidden</Badge>
        )}
      </td>
      <td className="px-4 py-2 text-xs u-muted">
        {rule.updatedBy} · {formatRelative(rule.updatedAt)}
      </td>
      <td className="px-4 py-2 text-right">
        {actionError && (
          <span className="mr-2 text-xs u-danger">{actionError}</span>
        )}
        {canWrite && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={toggle}>
            {rule.visible ? "Hide" : "Show"}
          </Button>
        )}
      </td>
    </tr>
  );
}

export function VisibilityPage() {
  const { tenant } = useTenant();
  const { canWriteSettings } = useOrgCapabilities();
  const {
    data: rules,
    loading,
    error,
    refetch,
  } = useAsyncResource((t) => listCatalogVisibility(t, tenant), [tenant]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Govern / Settings / Policies / Visibility"
        title="Catalog visibility"
        lede="Tenant-scoped overrides for catalog items. Hidden items are not deployable by this organization."
        actions={
          !canWriteSettings ? (
            <span className="text-xs u-muted">Read-only (org viewer)</span>
          ) : undefined
        }
      />

      {error && (
        <Card>
          <div className="card-body">
            Failed to load visibility rules: {error.message}
          </div>
        </Card>
      )}

      {!error && loading && !rules && (
        <LoadingState label="Loading visibility rules…" />
      )}

      {!error && rules && rules.length === 0 && (
        <Card>
          <div className="card-body">
            No visibility overrides — the catalog follows platform defaults.
          </div>
        </Card>
      )}

      {rules && rules.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="u-raised/50 text-left text-xs u-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Item</th>
                <th className="px-4 py-2 font-medium">ID</th>
                <th className="px-4 py-2 font-medium">State</th>
                <th className="px-4 py-2 font-medium">Updated</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <RuleRow
                  key={r.itemId}
                  tenant={tenant}
                  rule={r}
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
