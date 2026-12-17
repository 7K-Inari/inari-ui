import * as React from "react";
import { Link } from "react-router-dom";

import { decommissionCluster, revokeCluster } from "@/api/clusters";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/auth-context";
import type { ClusterDetail } from "@/api/types";
import { Alert, Button, Card, Checkbox } from "7k-design-system/react";

import { config } from "@/config";
import { KubectlAccessCard } from "@/pages/clusters/kubectl-access-card";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";

function SettingsSection({ id, title, description, children }: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="cluster-settings-section" aria-labelledby={id}>
      <div className="cluster-settings-heading">
        <h2 id={id} className="mono-label">{title}</h2>
        <p className="text-sm u-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

function DecommissionCard({ cluster, onDecommissioned }: {
  cluster: ClusterDetail;
  onDecommissioned: () => void;
}) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [force, setForce] = React.useState(false);
  const [blocked, setBlocked] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [drained, setDrained] = React.useState<string[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await decommissionCluster(token, cluster.id, { force }, tenant);
      setDrained(res.drainedInstanceIds);
      onDecommissioned();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setBlocked(true);
        setError(err.message);
      } else {
        setError(err instanceof ApiError ? err.message : "Failed to decommission cluster");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (drained === null && cluster.status === "decommissioned") return null;
  if (drained !== null) {
    return (
      <Alert variant="success">
        Cluster decommissioned.
        {drained.length > 0
          ? ` Drained ${drained.length} instance${drained.length === 1 ? "" : "s"}: ${drained.join(", ")}.`
          : " No instances had to be drained."}
      </Alert>
    );
  }

  return (
    <Card className="cluster-lifecycle-card">
      <div className="card-body cluster-setting-action-row">
        <div>
          <h3 className="cluster-setting-title">Decommission cluster</h3>
          <p className="card-lede">
            Drains all Inari-managed instances, disables the cluster identity, and marks it
            decommissioned. This is irreversible; using the cluster again requires registration.
          </p>
        </div>
        <form onSubmit={submit} className="stack">
          {error && <Alert variant="danger">{error}</Alert>}
          {blocked && (
            <Checkbox
              checked={force}
              onChange={(e) => setForce(e.target.checked)}
              label="Force decommission (drain even though shared resources exist)"
            />
          )}
          <Button type="submit" variant="danger" disabled={submitting}>
            {submitting ? "Decommissioning…" : "Decommission cluster"}
          </Button>
        </form>
      </div>
    </Card>
  );
}

function RevokeCard({ cluster, onRevoked }: { cluster: ClusterDetail; onRevoked: () => void }) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await revokeCluster(token, cluster.id, tenant);
      onRevoked();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to revoke cluster");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="cluster-lifecycle-card">
      <div className="card-body cluster-setting-action-row">
        <div>
          <h3 className="cluster-setting-title">Revoke cluster credentials</h3>
          <p className="card-lede">
            Disables the cluster credentials. The agent disconnects immediately and cannot
            reconnect; the cluster can later be decommissioned.
          </p>
        </div>
        <form onSubmit={submit} className="stack">
          {error && <Alert variant="danger">{error}</Alert>}
          <Button type="submit" variant="danger" disabled={submitting}>
            {submitting ? "Revoking…" : "Revoke cluster"}
          </Button>
        </form>
      </div>
    </Card>
  );
}

export function ClusterSettingsTab({
  cluster,
  onCordon,
  onUncordon,
  onChanged,
}: {
  cluster: ClusterDetail;
  onCordon: () => void;
  onUncordon: () => void;
  onChanged: () => void;
}) {
  const { tenant } = useTenant();
  const accessAvailable = !["pending", "revoked", "decommissioned"].includes(cluster.status);
  const registrationPath = `${tenantLink(tenant, "settings/tokens/registration")}?cluster=${encodeURIComponent(cluster.id)}`;

  return (
    <div className="stack cluster-settings" aria-label="Cluster settings">
      <SettingsSection
        id="cluster-scheduling"
        title="Scheduling"
        description="Control whether this cluster accepts new deployments. Existing workloads keep running while cordoned."
      >
        <Card>
          <div className="card-body cluster-setting-action-row">
            <div>
              <h3 className="cluster-setting-title">Accept new deployments</h3>
              <p className="card-lede">Change the scheduling state without affecting running instances.</p>
            </div>
            <div className="cluster-setting-actions">
              <span className="mono-caption">Current: {cluster.status.replaceAll("_", " ")}</span>
              {(cluster.status === "connected" || cluster.status === "degraded") && (
                <Button variant="secondary" size="sm" onClick={onCordon}>Cordon cluster</Button>
              )}
              {cluster.status === "cordoned" && (
                <Button variant="secondary" size="sm" onClick={onUncordon}>Uncordon cluster</Button>
              )}
            </div>
          </div>
        </Card>
      </SettingsSection>

      {config.features.kubectlAccess && accessAvailable && (
        <SettingsSection
          id="cluster-access"
          title="Access"
          description="Override the platform's kubectl access default for this cluster. Connection instructions remain under Connect."
        >
          <div id="kubectl-access"><KubectlAccessCard clusterId={cluster.id} /></div>
        </SettingsSection>
      )}

      <SettingsSection
        id="cluster-registration"
        title="Registration"
        description="Issue, inspect, or revoke one-time bootstrap tokens for this cluster in the existing token manager."
      >
        <Card>
          <div className="card-body cluster-setting-action-row">
            <div>
              <h3 className="cluster-setting-title">Registration tokens</h3>
              <p className="card-lede">Manage active, unconsumed tokens scoped to {cluster.name}.</p>
            </div>
            <Link to={registrationPath} className="btn btn-secondary btn-sm">Manage tokens</Link>
          </div>
        </Card>
      </SettingsSection>

      {cluster.status !== "pending" && (
        <section className="cluster-danger-zone" aria-labelledby="cluster-danger-zone-title">
          <div className="cluster-settings-heading">
            <h2 id="cluster-danger-zone-title" className="mono-label">Danger zone</h2>
            <p className="text-sm u-muted">These actions disrupt cluster access or remove it from service.</p>
          </div>
          <div className="stack">
            {cluster.status !== "revoked" && cluster.status !== "decommissioned" && (
              <RevokeCard cluster={cluster} onRevoked={onChanged} />
            )}
            <DecommissionCard cluster={cluster} onDecommissioned={onChanged} />
          </div>
        </section>
      )}
    </div>
  );
}
