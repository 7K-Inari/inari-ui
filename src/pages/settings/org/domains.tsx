import * as React from "react";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import { getIdentityProvider, putDomainHints } from "@/api/idp";
import { useAuth } from "@/auth/auth-context";
import { Badge } from "7k-design-system/react";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { Input } from "7k-design-system/react";
import {
  CapabilityGate,
  useOrgCapabilities,
} from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";

const DOMAIN_PATTERN =
  /^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export function OrgDomainsPage() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { canWriteSettings } = useOrgCapabilities();
  const {
    data: provider,
    loading,
    error,
    refetch,
  } = useAsyncResource((t) => getIdentityProvider(t, tenant), [tenant]);

  const [newDomain, setNewDomain] = React.useState("");
  const [actionError, setActionError] = React.useState<string | null>(null);

  const domains = provider?.domainHints ?? [];

  const fail = (err: unknown, fallback: string) => {
    if (err instanceof ApiError && err.status === 409) {
      setActionError(
        `Domain is already claimed by another organization: ${err.message}`,
      );
    } else {
      setActionError(err instanceof ApiError ? err.message : fallback);
    }
  };

  const save = async (next: string[], fallback: string) => {
    if (!provider) return false;
    setActionError(null);
    try {
      await putDomainHints(token, tenant, provider.alias, next);
      refetch();
      return true;
    } catch (err) {
      fail(err, fallback);
      return false;
    }
  };

  const add = async () => {
    const value = newDomain.trim().toLowerCase();
    if (!DOMAIN_PATTERN.test(value)) {
      setActionError(
        "Enter a valid domain (acme.example) or wildcard (*.acme.example).",
      );
      return;
    }
    if (domains.includes(value)) {
      setActionError(`Domain "${value}" is already listed.`);
      return;
    }
    if (await save([...domains, value], "Failed to add domain")) {
      setNewDomain("");
    }
  };

  const remove = (domain: string) =>
    save(
      domains.filter((d) => d !== domain),
      "Failed to remove domain",
    );

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Govern / Settings / Org / Domains"
        title="Domains"
        lede="Email domains claimed by this organization. At login, users are routed to the organization SSO provider based on their email domain."
        actions={
          <CapabilityGate
            capability="admin"
            fallback={
              <span className="text-xs u-muted">
                Read-only (org viewer)
              </span>
            }
          >
            <></>
          </CapabilityGate>
        }
      />

      {error && (
        <Card>
          <div className="card-body">
            Failed to load domains: {error.message}
          </div>
        </Card>
      )}

      {!error && loading && !provider && (
        <LoadingState label="Loading domains…" />
      )}

      {actionError && (
        <Card>
          <div className="card-body">
            {actionError}
          </div>
        </Card>
      )}

      {!error && !provider && !loading && (
        <Card>
          <div className="card-body">
            No domains claimed. Configure an SSO provider first — claimed
            domains route users to it at login.
          </div>
        </Card>
      )}

      {provider && (
        <>
          {canWriteSettings && (
            <Card>
              <div className="card-body">
                <div className="space-y-1.5">
                  <label className="form-label" htmlFor="new-domain">Add domain</label>
                  <div className="flex gap-2">
                    <Input
                      id="new-domain"
                      placeholder="acme.example or *.acme.example"
                      value={newDomain}
                      onChange={(v) => setNewDomain(v)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          add();
                        }
                      }}
                    />
                    <Button onClick={add} disabled={!newDomain.trim()}>
                      Add domain
                    </Button>
                  </div>
                  <p className="text-xs u-muted">
                    Exact domains match one domain; a *. wildcard matches all
                    subdomains. A domain already in use by another organization
                    is rejected.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {domains.length === 0 && (
            <Card>
              <div className="card-body">
                No domains claimed yet. Add a domain so users with matching
                email addresses are routed to this organization&apos;s SSO
                provider at login.
              </div>
            </Card>
          )}

          {domains.length > 0 && (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="u-raised/50 text-left text-xs u-muted">
                  <tr>
                    <th className="px-4 py-2 font-medium">Domain</th>
                    <th className="px-4 py-2 font-medium">Match</th>
                    <th className="px-4 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {domains.map((d) => (
                    <tr key={d} className="border-t hover:u-raised/30">
                      <td className="px-4 py-2 font-mono text-xs">{d}</td>
                      <td className="px-4 py-2">
                        {d.startsWith("*.") ? (
                          <Badge variant="neutral">Wildcard</Badge>
                        ) : (
                          <Badge variant="neutral">Exact</Badge>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        <CapabilityGate capability="admin">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => remove(d)}
                          >
                            Remove
                          </Button>
                        </CapabilityGate>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
