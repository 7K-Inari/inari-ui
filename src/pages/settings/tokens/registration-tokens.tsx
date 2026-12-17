import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import { listClusters } from "@/api/clusters";
import {
  issueRegistrationToken,
  listRegistrationTokens,
  revokeRegistrationToken,
} from "@/api/secrets";
import type { IssuedToken, RegistrationToken } from "@/api/secrets";
import { useAuth } from "@/auth/auth-context";
import { Badge } from "7k-design-system/react";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import { useOrgCapabilities } from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";

function tokenState(t: RegistrationToken): "used" | "expired" | "active" {
  if (t.usedAt) return "used";
  if (new Date(t.expiresAt).getTime() < Date.now()) return "expired";
  return "active";
}

function IssuedTokenDialog({
  issued,
  onClose,
}: {
  issued: IssuedToken;
  onClose: () => void;
}) {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued.token);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="card" role="dialog" aria-label="Registration token issued">
      <div className="card-header">
        <h2 className="mono-label">Registration token issued</h2>
      </div>
      <div className="card-body">
        <p className="text-sm u-muted">
          This token is shown once and cannot be retrieved later. Store it
          securely; it expires {formatRelative(issued.expiresAt)}.
        </p>
        <code className="block break-all rounded-md border u-raised/50 px-3 py-2 font-mono text-xs">
          {issued.token}
        </code>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={copy}>
            {copied ? "Copied" : "Copy token"}
          </Button>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

function TokenRow({
  tenant,
  clusterId,
  record,
  canWrite,
  onChanged,
}: {
  tenant: string;
  clusterId: string;
  record: RegistrationToken;
  canWrite: boolean;
  onChanged: () => void;
}) {
  const { token } = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const state = tokenState(record);

  const revoke = async () => {
    setActionError(null);
    setBusy(true);
    try {
      await revokeRegistrationToken(token, tenant, clusterId, record.id);
      onChanged();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Failed to revoke token",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className="border-t hover:u-raised/30">
      <td className="px-4 py-2 font-mono text-xs">{record.id}</td>
      <td className="px-4 py-2 u-muted">{record.createdBy}</td>
      <td className="px-4 py-2 text-xs u-muted">
        {formatRelative(record.createdAt)}
      </td>
      <td className="px-4 py-2 text-xs u-muted">
        {formatRelative(record.expiresAt)}
      </td>
      <td className="px-4 py-2">
        {state === "active" && <Badge variant="success">active</Badge>}
        {state === "used" && <Badge variant="neutral">used</Badge>}
        {state === "expired" && <Badge variant="warning">expired</Badge>}
      </td>
      <td className="px-4 py-2 text-right">
        {actionError && (
          <span className="mr-2 text-xs u-danger">{actionError}</span>
        )}
        {canWrite && state === "active" && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={revoke}>
            Revoke
          </Button>
        )}
      </td>
    </tr>
  );
}

export function RegistrationTokensPage() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { canWriteSettings } = useOrgCapabilities();

  const { data: clusters, error: clustersError } = useAsyncResource(
    (t) => listClusters(t, tenant),
    [tenant],
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCluster = searchParams.get("cluster") || clusters?.[0]?.id || "";

  const {
    data: tokens,
    loading,
    error,
    refetch,
  } = useAsyncResource(
    (t) => listRegistrationTokens(t, tenant, selectedCluster),
    [tenant, selectedCluster],
    { enabled: selectedCluster !== "" },
  );

  const [issuing, setIssuing] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [issued, setIssued] = React.useState<IssuedToken | null>(null);

  const issue = async () => {
    setActionError(null);
    setIssuing(true);
    try {
      const result = await issueRegistrationToken(token, tenant, selectedCluster);
      setIssued(result);
      refetch();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Failed to issue token",
      );
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Govern / Settings / Tokens / Registration Tokens"
        title="Registration tokens"
        lede="One-time bootstrap tokens for connecting clusters to this organization."
        actions={
          !canWriteSettings ? (
            <span className="text-xs u-muted">Read-only (org viewer)</span>
          ) : undefined
        }
      />

      {clustersError && (
        <Card>
          <div className="card-body">
            Failed to load clusters: {clustersError.message}
          </div>
        </Card>
      )}

      {!clustersError && clusters && clusters.length === 0 && (
        <Card>
          <div className="card-body">
            No clusters registered — register a cluster before issuing tokens.
          </div>
        </Card>
      )}

      {clusters && clusters.length > 0 && (
        <Card>
          <div className="card-body">
            <div className="flex max-w-xl items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <label className="form-label" htmlFor="token-cluster">Cluster</label>
                <select
                  id="token-cluster"
                  className="select-native"
                  value={selectedCluster}
                  onChange={(e) => {
                    const next = new URLSearchParams(searchParams);
                    next.set("cluster", e.target.value);
                    setSearchParams(next, { replace: true });
                  }}
                >
                  {clusters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {canWriteSettings && (
                <Button onClick={issue} disabled={issuing || !selectedCluster}>
                  {issuing ? "Issuing…" : "Issue token"}
                </Button>
              )}
            </div>
            {actionError && (
              <p className="mt-3 text-sm u-danger">{actionError}</p>
            )}
          </div>
        </Card>
      )}

      {issued && (
        <IssuedTokenDialog issued={issued} onClose={() => setIssued(null)} />
      )}

      {error && (
        <Card>
          <div className="card-body">
            Failed to load tokens: {error.message}
          </div>
        </Card>
      )}

      {!error && selectedCluster && loading && !tokens && (
        <LoadingState label="Loading tokens…" />
      )}

      {tokens && tokens.length === 0 && (
        <Card>
          <div className="card-body">
            No registration tokens issued for this cluster.
          </div>
        </Card>
      )}

      {tokens && tokens.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="u-raised/50 text-left text-xs u-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Token ID</th>
                <th className="px-4 py-2 font-medium">Issued by</th>
                <th className="px-4 py-2 font-medium">Issued</th>
                <th className="px-4 py-2 font-medium">Expires</th>
                <th className="px-4 py-2 font-medium">State</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {tokens.map((t) => (
                <TokenRow
                  key={t.id}
                  tenant={tenant}
                  clusterId={selectedCluster}
                  record={t}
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
