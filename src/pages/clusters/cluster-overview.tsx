import { Alert, Card, Skeleton } from "7k-design-system/react";

import { useAsyncResource } from "@/api/hooks";
import { listDrift, type DriftEntry } from "@/api/fleet";
import type { ClusterDetail } from "@/api/types";
import { formatRelative } from "@/lib/time";
import { useTenant } from "@/tenant/tenant-context";

const UNAVAILABLE_METRIC = "Not reported by the cluster API";

function SummaryCard({ label, value, title }: { label: string; value: string; title: string }) {
  return (
    <Card className="cluster-summary-card">
      <div className="card-body">
        <p className="cluster-summary-value mono-data" title={title}>{value}</p>
        <p className="mono-caption">{label}</p>
      </div>
    </Card>
  );
}

function ConditionRow({
  name,
  value,
  state,
  at,
}: {
  name: string;
  value: string;
  state: "live" | "busy" | "offline";
  at: string | null;
}) {
  return (
    <li className="cluster-condition-row">
      <span className="cluster-condition-name">
        <span className={`status-dot status-dot-${state}`} aria-hidden="true" />
        {name}
      </span>
      <span className="mono-caption">{value}</span>
      <span className="mono-caption">{at ? formatRelative(at) : "—"}</span>
    </li>
  );
}

function DriftPanel({ clusterId, drift, error, loading }: {
  clusterId: string;
  drift: DriftEntry[] | null;
  error: Error | null;
  loading: boolean;
}) {
  const active = (drift ?? []).filter((entry) => entry.clusterId === clusterId && entry.status !== "resolved");
  return (
    <Card>
      <div className="card-header"><h2 className="mono-label">Drift</h2></div>
      <div className="card-body">
        {error && <Alert variant="danger">Failed to load drift: {error.message}</Alert>}
        {!error && loading && !drift && <Skeleton height={96} />}
        {!error && drift && active.length === 0 && (
          <p className="text-sm u-muted">No drift reported for this cluster.</p>
        )}
        {active.length > 0 && (
          <ul className="cluster-drift-list">
            {active.map((entry) => (
              <li key={entry.id} className="cluster-drift-row">
                <span className="mono-data">{entry.resourceRef ?? entry.kind}</span>
                <span className="text-sm u-muted">{entry.detail ?? entry.kind}</span>
                <span className="mono-caption">{formatRelative(entry.detectedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function OverviewTab({ cluster }: { cluster: ClusterDetail }) {
  const { tenant } = useTenant();
  const { data: drift, loading, error } = useAsyncResource(
    (token) => listDrift(token, tenant),
    [cluster.id, tenant],
    { refetchIntervalMs: 15_000 },
  );
  const activeDrift = (drift ?? []).filter(
    (entry) => entry.clusterId === cluster.id && entry.status !== "resolved",
  );
  const latestDrift = activeDrift.map((entry) => entry.detectedAt).sort().at(-1) ?? null;
  const agentConnected = cluster.lastSeenAt !== null && ![
    "pending",
    "pending_approval",
    "disconnected",
    "revoked",
    "decommissioned",
  ].includes(cluster.status);
  const ready = cluster.status === "connected";

  return (
    <div className="stack cluster-overview" aria-label="Cluster overview">
      <div className="cluster-summary-grid">
        <SummaryCard label="Nodes" value="—" title={UNAVAILABLE_METRIC} />
        <SummaryCard label="CPU" value="—" title={UNAVAILABLE_METRIC} />
        <SummaryCard label="Memory" value="—" title={UNAVAILABLE_METRIC} />
        <SummaryCard label="Age" value={formatRelative(cluster.createdAt)} title={cluster.createdAt} />
      </div>

      <div className="cluster-overview-panels">
        <Card>
          <div className="card-header"><h2 className="mono-label">Conditions</h2></div>
          <div className="card-body">
            <ul className="cluster-condition-list">
              <ConditionRow
                name="Ready"
                value={ready ? "True" : "False"}
                state={ready ? "live" : "busy"}
                at={cluster.lastSeenAt ?? cluster.createdAt}
              />
              <ConditionRow
                name="AgentConnected"
                value={agentConnected ? "True" : "False"}
                state={agentConnected ? "live" : "offline"}
                at={cluster.lastSeenAt}
              />
              <ConditionRow
                name="DriftDetected"
                value={drift ? String(activeDrift.length) : "—"}
                state={!drift ? "offline" : activeDrift.length > 0 ? "busy" : "live"}
                at={latestDrift}
              />
            </ul>
          </div>
        </Card>
        <DriftPanel clusterId={cluster.id} drift={drift} error={error} loading={loading} />
      </div>

      <Card className="cluster-details-card">
        <div className="card-header"><h2 className="mono-label">Cluster details</h2></div>
        <div className="card-body cluster-overview-grid">
          <div><p className="mono-caption">Kubernetes version</p><p className="mono-data">{cluster.k8sVersion ?? "unknown"}</p></div>
          <div><p className="mono-caption">Tenant</p><p className="mono-data">{cluster.tenant}</p></div>
          <div><p className="mono-caption">Registered</p><p className="mono-data">{formatRelative(cluster.createdAt)}</p></div>
          <div><p className="mono-caption">Last seen</p><p className="mono-data">{formatRelative(cluster.lastSeenAt)}</p></div>
          <div><p className="mono-caption">Discovered capabilities</p><p className="mono-data">{cluster.capabilityCount}</p></div>
          <div>
            <p className="mono-caption">Labels</p>
            <p className="mono-data">{Object.entries(cluster.labels).map(([key, value]) => `${key}=${value}`).join(" · ") || "—"}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
