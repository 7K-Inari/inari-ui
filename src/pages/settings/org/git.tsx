import * as React from "react";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";

import { useAsyncResource } from "@/api/hooks";
import { listGitRepos, type GitRepoViewModel } from "@/api/git-repos";
import { listTeams } from "@/api/tenants";
import { Alert, Button, Card, Skeleton } from "7k-design-system/react";
import { PageHeader } from "@/components/page-header";
import { useOrgCapabilities } from "@/pages/settings/components/capability-gate";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";

import { DeleteRepoModal } from "./git/delete-repo-modal";
import { OrgDefaultsCard } from "./git/org-defaults-card";
import { RegisterRepoModal } from "./git/register-repo-modal";
import { RepoDrawer } from "./git/repo-drawer";
import { RepoTable } from "./git/repo-table";

export function GitSettingsPage() {
  const { tenant } = useTenant();
  const { canWriteSettings } = useOrgCapabilities();
  const {
    data: repos,
    loading,
    error,
    refetch,
  } = useAsyncResource((t) => listGitRepos(t, tenant), [tenant]);
  const { data: teams } = useAsyncResource((t) => listTeams(t, tenant), [tenant]);

  const [drawerRepo, setDrawerRepo] = React.useState<GitRepoViewModel | null>(null);
  const [registerOpen, setRegisterOpen] = React.useState(false);
  const [deleteRepo, setDeleteRepo] = React.useState<GitRepoViewModel | null>(null);

  const teamList = (teams ?? []).map((t) => ({ id: t.id, displayName: t.displayName }));

  const handleSaved = () => {
    setDrawerRepo(null);
    refetch();
  };

  const handleDeleted = () => {
    setDeleteRepo(null);
    setDrawerRepo(null);
    refetch();
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb={
          <Link
            to={tenantLink(tenant, "overview")}
            className="breadcrumb-back"
            aria-label="Back to overview"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Govern / Settings / Org / Git</span>
          </Link>
        }
        title="Git"
        lede="Manage state repositories and commit policies for this organization."
        actions={
          <div className="flex items-center gap-2">
            {!canWriteSettings && (
              <span className="text-xs u-muted">Read-only (org viewer)</span>
            )}
            <Link
              to={tenantLink(tenant, "settings/org/git/new")}
              className="btn btn-glow-accent"
            >
              New GitOps Repo
            </Link>
          </div>
        }
      />

      <section className="git-repositories-section" aria-label="Git repositories">
        <div className="git-repositories-heading">
          <h2 className="mono-label">Git repositories</h2>
          {!error && repos && repos.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setRegisterOpen(true)}>
              + Register Existing
            </Button>
          )}
        </div>

      {error && (
        <Alert variant="danger">
          <span>Failed to load repositories: {error.message}</span>
          <Button variant="primary" size="sm" onClick={refetch}>
            Retry
          </Button>
        </Alert>
      )}

      {!error && loading && !repos && (
        <div className="space-y-2" aria-busy="true">
          <span className="mono-label" role="status">Loading repositories…</span>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} height={48} />
          ))}
        </div>
      )}

      {!error && repos && repos.length === 0 && (
        <Card>
          <div className="card-body empty">
            <span className="empty-title">No repositories registered</span>
            <span className="empty-text">
              Register an existing GitOps repo or create a new one from a template.
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setRegisterOpen(true)}>
                Register Existing
              </Button>
              <Link
                to={tenantLink(tenant, "settings/org/git/new")}
                className="btn btn-glow-accent btn-sm"
              >
                New GitOps Repo
              </Link>
            </div>
          </div>
        </Card>
      )}

      {!error && repos && repos.length > 0 && (
        <Card className="git-repositories-card">
          <RepoTable
            repos={repos}
            teams={teamList}
            onSelect={setDrawerRepo}
          />
        </Card>
      )}
      </section>

      <OrgDefaultsCard key={tenant} canWrite={canWriteSettings} />

      <RegisterRepoModal
        open={registerOpen}
        teams={teamList}
        onClose={() => setRegisterOpen(false)}
        onRegistered={() => refetch()}
      />

      <RepoDrawer
        repo={drawerRepo}
        teams={teamList}
        canWrite={canWriteSettings}
        onClose={() => {
          if (!deleteRepo) setDrawerRepo(null);
        }}
        onSaved={handleSaved}
        onDelete={(r) => setDeleteRepo(r)}
      />

      <DeleteRepoModal
        repo={deleteRepo}
        onClose={() => setDeleteRepo(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
