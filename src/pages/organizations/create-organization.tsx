import * as React from "react";
import { useNavigate } from "react-router-dom";

import { ApiError } from "@/api/client";
import { createTenant } from "@/api/tenants";
import { useAuth } from "@/auth/auth-context";
import { keycloak } from "@/auth/keycloak";
import { usePermissions } from "@/auth/permissions-context";
import { PageHeader } from "@/components/page-header";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { Input } from "7k-design-system/react";

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export function CreateOrganizationPage() {
  const { token } = useAuth();
  const { canCreateOrganizations } = usePermissions();
  const navigate = useNavigate();

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugError, setSlugError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  if (!canCreateOrganizations) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <div className="card-header">
            <h2 className="mono-label">Not authorized</h2>
            <p className="card-lede">
              You are not authorized to create organizations. Contact a platform
              administrator.
            </p>
          </div>
          <div className="card-body">
            <Button variant="ghost" onClick={() => navigate(-1)}>
              Go back
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!SLUG_PATTERN.test(slug)) {
      setSlugError("Use lowercase letters, numbers, and dashes (e.g. acme-analytics).");
      return;
    }
    const displayName = name.trim();
    if (!displayName) return;
    setSlugError(null);
    setSubmitting(true);
    setSubmitError(null);
    try {
      const tenant = await createTenant(token, { slug, displayName });
      // Best-effort: the organization claim only lists the new org after the
      // token refreshes; navigation still lands safely via the all-tenants
      // fallback if the claim lags behind.
      await keycloak.updateToken(-1).catch(() => false);
      navigate(`/${tenant.slug}/overview`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setSlugError(err.message);
      } else {
        setSubmitError(err instanceof Error ? err.message : "Failed to create organization");
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-[640px] space-y-6">
        <PageHeader
          breadcrumb="Organizations / Create"
          title="Create organization"
          lede="A new organization provisions a Keycloak realm, DNS zone, and tenant namespaces on the platform cluster."
        />

        <Card>
          <div className="card-header">
            <h2 className="mono-label">Organization details</h2>
            <p className="card-lede">
              The slug is the organization's immutable identifier used in URLs and API
              paths.
            </p>
          </div>
          <div className="card-body">
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="org-name">Display name</label>
                <Input
                  id="org-name"
                  value={name}
                  onChange={(v) => setName(v)}
                  placeholder="Acme Analytics"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="org-slug">Slug</label>
                <Input
                  id="org-slug"
                  value={slug}
                  onChange={(v) => setSlug(v)}
                  placeholder="acme-analytics"
                  required
                />
                <p className="mono-caption">org slug: {slug || "—"}</p>
                {slugError && <p className="text-xs u-danger">{slugError}</p>}
              </div>
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="org-idp">Identity provider</label>
                <select
                  id="org-idp"
                  className="select-native"
                  value="keycloak"
                  disabled
                  onChange={() => undefined}
                >
                  <option value="keycloak">Keycloak (default)</option>
                </select>
              </div>
              {submitError && <p className="text-sm u-danger">{submitError}</p>}
              <div className="flex justify-end gap-2">
                <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
                  Cancel
                </Button>
                <Button variant="accent" type="submit" disabled={submitting || !name.trim() || !slug}>
                  {submitting ? "Creating…" : "Create organization"}
                </Button>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
