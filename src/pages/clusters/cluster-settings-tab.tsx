import * as React from "react";
import { Link } from "react-router-dom";

import { decommissionCluster, rebindClusterBaseline, revokeCluster } from "@/api/clusters";
import { ApiError } from "@/api/client";
import { listGitRepos } from "@/api/git-repos";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import type { ClusterDetail } from "@/api/types";
import { Alert, Button, Card, Checkbox, Modal, Select } from "7k-design-system/react";

import { config } from "@/config";
import { KubectlAccessCard } from "@/pages/clusters/kubectl-access-card";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";

function SettingsSection({ id, title, description, children }: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="cluster-settings-section" aria-labelledby={id}>
      <div className="cluster-settings-heading">
        <h2 id={id} className="mono-label">{title}</h2>
        {description && <p className="text-sm u-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function BaselineRepositoryCard({ cluster, onChanged }: {
  cluster: ClusterDetail;
  onChanged: () => void;
}) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [open, setOpen] = React.useState(false);
  const [repoId, setRepoId] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const repos = useAsyncResource(
    (t) => listGitRepos(t, tenant),
    [tenant],
    { enabled: open },
  );

  const close = () => {
    if (submitting) return;
    setOpen(false);
    setRepoId("");
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const repo = repos.data?.find((candidate) => candidate.id === repoId);
    if (!repo) return;
    setSubmitting(true);
    setError(null);
    try {
      await rebindClusterBaseline(token, cluster.id, repo.id, tenant);
      setSuccess(`Baseline repository changed to ${repo.name}.`);
      setOpen(false);
      setRepoId("");
      setSubmitting(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change baseline repository");
      setSubmitting(false);
    }
  };

  return (
    <>
      <Card className="cluster-setting-card">
        <div className="card-header">
          <h3 className="mono-label">Baseline repository</h3>
          <p className="card-lede">GitOps state source for this cluster.</p>
        </div>
        <div className="card-body stack">
          {success && <Alert variant="success">{success}</Alert>}
          <div className="cluster-setting-action-row">
            <div>
              <p className="cluster-setting-title">Registered repository</p>
              <p className="card-lede">Choose where this cluster&apos;s baseline is stored.</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setError(null);
                setOpen(true);
              }}
            >
              Change baseline
            </Button>
          </div>
        </div>
      </Card>

      {open && (
        <Modal open onClose={close} aria-label="Change baseline repository">
          <div className="decision-modal">
            <div>
              <h2 className="mono-label">Change baseline repository</h2>
              <p className="text-sm u-muted">
                Select a registered GitOps repository for {cluster.name}.
              </p>
            </div>
            <form onSubmit={submit} className="stack">
              {repos.error && (
                <Alert variant="danger">Failed to load repositories: {repos.error.message}</Alert>
              )}
              {error && <Alert variant="danger">{error}</Alert>}
              <div>
                <label className="form-label" htmlFor="baseline-repository">Repository</label>
                <Select
                  id="baseline-repository"
                  value={repoId}
                  onChange={(event) => setRepoId(event.target.value)}
                  disabled={repos.loading || !!repos.error}
                >
                  <option value="">
                    {repos.loading ? "Loading repositories…" : "Select a repository…"}
                  </option>
                  {(repos.data ?? []).map((repo) => (
                    <option key={repo.id} value={repo.id}>
                      {repo.name} · {repo.repo}
                    </option>
                  ))}
                </Select>
              </div>
              {!repos.loading && !repos.error && repos.data?.length === 0 && (
                <Alert variant="neutral">
                  No GitOps repositories are registered for this organization.
                </Alert>
              )}
              <div className="wizard-actions">
                <Button variant="ghost" onClick={close} disabled={submitting}>Cancel</Button>
                <Button type="submit" variant="accent" disabled={!repoId || submitting}>
                  {submitting ? "Changing…" : "Change baseline"}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </>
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
            Drain managed instances and permanently remove this cluster from service.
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
          <p className="card-lede">Disconnect the agent and disable its credentials.</p>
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
      <SettingsSection id="cluster-general" title="General">
        <div className="cluster-settings-grid">
          <Card className="cluster-setting-card">
            <div className="card-header">
              <h3 className="mono-label">Scheduling</h3>
              <p className="card-lede">Control new deployments.</p>
            </div>
            <div className="card-body cluster-setting-action-row">
              <div>
                <p className="cluster-setting-title">Accept new deployments</p>
                <span className="mono-caption">Current: {cluster.status.replaceAll("_", " ")}</span>
              </div>
              <div className="cluster-setting-actions">
                {(cluster.status === "connected" || cluster.status === "degraded") && (
                  <Button variant="secondary" size="sm" onClick={onCordon}>Cordon cluster</Button>
                )}
                {cluster.status === "cordoned" && (
                  <Button variant="secondary" size="sm" onClick={onUncordon}>Uncordon cluster</Button>
                )}
              </div>
            </div>
          </Card>

          {config.features.kubectlAccess && accessAvailable && (
            <div id="kubectl-access"><KubectlAccessCard clusterId={cluster.id} /></div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection id="cluster-gitops" title="GitOps">
        <div className="cluster-settings-grid">
          <BaselineRepositoryCard cluster={cluster} onChanged={onChanged} />
          <Card className="cluster-setting-card">
            <div className="card-header">
              <h3 className="mono-label">Registration tokens</h3>
              <p className="card-lede">One-time bootstrap access.</p>
            </div>
            <div className="card-body cluster-setting-action-row">
              <p className="text-sm u-muted">Cluster: {cluster.name}</p>
              <Link to={registrationPath} className="btn btn-secondary btn-sm">Manage tokens</Link>
            </div>
          </Card>
        </div>
      </SettingsSection>

      {cluster.status !== "pending" && (
        <section className="cluster-danger-zone" aria-labelledby="cluster-danger-zone-title">
          <div className="cluster-settings-heading">
            <h2 id="cluster-danger-zone-title" className="mono-label">Danger zone</h2>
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
