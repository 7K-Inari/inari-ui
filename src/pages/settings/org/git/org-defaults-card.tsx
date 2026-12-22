import * as React from "react";
import { Button, Card, Input } from "7k-design-system/react";

import { ApiError } from "@/api/client";
import { getGitConfig, putGitConfig } from "@/api/tenants";
import { useAuth } from "@/auth/auth-context";
import { useTenant } from "@/tenant/tenant-context";

export interface OrgDefaultsCardProps {
  canWrite: boolean;
}

type CommitPolicy = "direct" | "pull_request";

interface DefaultsValues {
  commitPolicy: CommitPolicy;
  scaffoldGitOrg: string;
}

const INITIAL_VALUES: DefaultsValues = {
  commitPolicy: "direct",
  scaffoldGitOrg: "",
};

export function OrgDefaultsCard({ canWrite }: OrgDefaultsCardProps) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [values, setValues] = React.useState<DefaultsValues>(INITIAL_VALUES);
  const [savedValues, setSavedValues] = React.useState<DefaultsValues>(INITIAL_VALUES);
  const [config, setConfig] = React.useState<Awaited<ReturnType<typeof getGitConfig>> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loaded, setLoaded] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    getGitConfig(token, tenant)
      .then((config) => {
        if (cancelled) return;
        const next = {
          commitPolicy: config.commitPolicy === "direct" ? "direct" : "pull_request",
          scaffoldGitOrg: config.scaffoldGitOrg ?? "",
        } satisfies DefaultsValues;
        setValues(next);
        setSavedValues(next);
        setConfig(config);
        setLoaded(true);
      })
      .catch(() => {
        // Org defaults are optional; ignore load errors and retain the form.
        if (!cancelled) setConfig(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [token, tenant]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submitted = values;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      if (!config) throw new Error("Git config could not be loaded");
      await putGitConfig(token, tenant, {
        repo: config.repo,
        baseBranch: config.baseBranch,
        commitPolicy: submitted.commitPolicy,
        scaffoldGitOrg: submitted.scaffoldGitOrg,
      });
      setConfig({ ...config, ...submitted });
      setSavedValues(submitted);
      setLoaded(true);
      setEditing(false);
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save defaults");
    } finally {
      setSaving(false);
    }
  };

  const edit = () => {
    setValues(savedValues);
    setError(null);
    setSaved(false);
    setEditing(true);
  };

  const cancel = () => {
    setValues(savedValues);
    setError(null);
    setSaved(false);
    setEditing(false);
  };

  return (
    <section className="space-y-3" aria-label="Organization defaults settings">
      <p className="mono-label">Org defaults</p>
      <Card>
        <div className="card-body space-y-4">
          <div>
            <h2 className="text-base font-medium">Organization defaults</h2>
            <p className="text-sm u-muted">
              Default commit policy for new repos and Git organization for scaffolded repos.
            </p>
          </div>

          {loaded && !editing ? (
            <>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="mono-label">Commit policy default</dt>
                  <dd className="font-mono text-sm">{savedValues.commitPolicy}</dd>
                </div>
                <div>
                  <dt className="mono-label">Scaffold git org</dt>
                  <dd className="font-mono text-sm">{savedValues.scaffoldGitOrg}</dd>
                </div>
              </dl>
              {saved && <p className="text-sm u-success" role="status">Defaults saved.</p>}
              {canWrite && (
                <Button variant="ghost" size="sm" onClick={edit}>
                  Edit Defaults
                </Button>
              )}
            </>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="org-policy">Commit policy default</label>
                <select
                  id="org-policy"
                  className="select-native"
                  value={values.commitPolicy}
                  onChange={(e) => setValues((current) => ({
                    ...current,
                    commitPolicy: e.target.value as CommitPolicy,
                  }))}
                  disabled={!canWrite || loading}
                >
                  <option value="direct">direct</option>
                  <option value="pull_request">pull_request</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="org-scaffold">Scaffold git org</label>
                <Input
                  id="org-scaffold"
                  value={values.scaffoldGitOrg}
                  onChange={(scaffoldGitOrg) => setValues((current) => ({
                    ...current,
                    scaffoldGitOrg,
                  }))}
                  placeholder="7K-Group"
                  disabled={!canWrite || loading}
                />
              </div>
              {error && <p className="text-sm u-danger">{error}</p>}
              <div className="flex flex-wrap gap-2">
                {canWrite && (
                  <Button type="submit" disabled={saving || loading}>
                    {saving ? "Saving…" : "Save Defaults"}
                  </Button>
                )}
                {loaded && (
                  <Button type="button" variant="secondary" onClick={cancel} disabled={saving}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          )}
        </div>
      </Card>
    </section>
  );
}
