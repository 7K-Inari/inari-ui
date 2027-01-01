import { Link, useSearchParams } from "react-router-dom";
import { Button, EmptyState } from "7k-design-system/react";

import type { AdoptionWindow } from "@/api/adoption";
import { RequireAnalytics } from "@/auth/require-analytics";
import { PageHeader } from "@/components/page-header";
import { LoadingState } from "@/components/loading";
import { AdoptionViewContent } from "@/pages/adoption/adoption-view";
import { AdoptionErrorNotice } from "@/pages/adoption/error-notice";
import { useAdoptionResource } from "@/pages/adoption/use-adoption-resource";
import { WindowSelector } from "@/pages/adoption/window-selector";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";

function windowFrom(value: string | null): AdoptionWindow {
  return value === "7d" || value === "30d" ? value : "24h";
}

function OrganizationAdoptionContent({ tenant, window }: { tenant: string; window: AdoptionWindow }) {
  const resource = useAdoptionResource({ scope: "organization", tenant, window });
  return (
    <>
      <div className="flex justify-end"><Button variant="secondary" onClick={resource.refetch}>Refresh</Button></div>
      {resource.error && <AdoptionErrorNotice error={resource.error} onRetry={resource.refetch} />}
      {resource.data ? (
        <AdoptionViewContent view={resource.data} lastGood={resource.lastGood ?? undefined} scope="organization" />
      ) : resource.lastGood ? (
        <AdoptionViewContent view={resource.lastGood} historical scope="organization" />
      ) : resource.loading ? (
        <LoadingState label="Loading organization adoption…" rows={5} />
      ) : (
        <EmptyState title="Adoption unavailable" body="No aggregate response is available; no zero value is inferred." />
      )}
    </>
  );
}

export function AdoptionPage() {
  const { tenant } = useTenant();
  const [params, setParams] = useSearchParams();
  const window = windowFrom(params.get("window"));
  const setWindow = (next: AdoptionWindow) => {
    const updated = new URLSearchParams(params);
    updated.set("window", next);
    setParams(updated);
  };
  return (
    <RequireAnalytics tenant={tenant}>
      <div className="space-y-6">
        <PageHeader
          breadcrumb="Govern / Adoption"
          title="Organization adoption"
          lede="Meaningful authenticated activity and successful platform use in exact rolling UTC windows."
          stackActionsOnMobile
          actions={<Link to={tenantLink(tenant, "adoption/dora")} className="btn btn-secondary">Monthly DORA</Link>}
        />
        <div className="max-w-xs"><WindowSelector value={window} onChange={setWindow} /></div>
        <OrganizationAdoptionContent key={`${tenant}:${window}`} tenant={tenant} window={window} />
      </div>
    </RequireAnalytics>
  );
}
