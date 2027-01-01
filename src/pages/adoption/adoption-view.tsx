import { Alert, EmptyState, Stat } from "7k-design-system/react";

import type { AdoptionView } from "@/api/adoption";
import { formatUtcTimestamp } from "@/lib/time";
import { FreshnessPanel } from "@/pages/adoption/freshness-panel";
import { CountMetricCard, FeatureMetricCard } from "@/pages/adoption/metric-card";

export function AdoptionViewContent({
  view,
  lastGood,
  historical = false,
  scope,
}: {
  view: AdoptionView;
  lastGood?: AdoptionView;
  historical?: boolean;
  scope?: "organization" | "instance";
}) {
  const isInstance = scope === "instance" || (scope === undefined && view.isActiveOrganization === undefined);
  return (
    <div className="space-y-6">
      <FreshnessPanel view={view} historical={historical} />

      <Alert variant="info" role="note">
        Active users complete successful, user-initiated reads or writes. Token refresh, polling, automation, and logins do not count.
        An active organization has an active user or a successful attributed managed operation; health checks and reconciliation do not count.
      </Alert>

      <section aria-label="Activity summary" className="space-y-3">
        <h2 className="mono-label">Activity summary</h2>
        <div className="stat-row">
          <CountMetricCard
            label="Active users"
            metric={view.activeUsers}
            lastGood={lastGood?.activeUsers}
            lastGoodAsOf={lastGood?.meta.asOf}
            historical={historical}
            testId="metric-active-users"
          />
          <CountMetricCard
            label="Logins (separate from active use)"
            metric={view.logins}
            lastGood={lastGood?.logins}
            lastGoodAsOf={lastGood?.meta.asOf}
            historical={historical}
            testId="metric-logins"
          />
          {isInstance ? (
            <CountMetricCard
              label="Active organizations"
              metric={view.activeOrganizations}
              lastGood={lastGood?.activeOrganizations}
              lastGoodAsOf={lastGood?.meta.asOf}
              historical={historical}
              testId="metric-active-organizations"
            />
          ) : (
            <div data-testid="metric-organization-active">
              <Stat
                className="stat-card"
                value={view.isActiveOrganization === undefined ? "Unknown" : view.isActiveOrganization ? "Yes" : "No"}
                label="Organization active"
              />
            </div>
          )}
        </div>
      </section>

      <section aria-label="Cluster adoption" className="space-y-3">
        <h2 className="mono-label">Cluster adoption</h2>
        <p className="text-sm u-muted">
          Registration, current connectivity, and recent agent activity are on-demand current state.
          Actively managed clusters require a successful managed operation in the rolling aggregate window.
        </p>
        <div className="stat-row">
          <div data-testid="clusters-registered"><Stat className="stat-card" value={view.clusters.registered} label="Registered" /></div>
          <div data-testid="clusters-currently-connected"><Stat className="stat-card" value={view.clusters.currentlyConnected} label="Currently connected" /></div>
          <div data-testid="clusters-recently-active"><Stat className="stat-card" value={view.clusters.recentlyActive} label="Recently active" /></div>
          <CountMetricCard
            label="Actively managed"
            metric={view.clusters.activelyManaged}
            lastGood={lastGood?.clusters.activelyManaged}
            lastGoodAsOf={lastGood?.meta.asOf}
            historical={historical}
            testId="clusters-actively-managed"
          />
        </div>
        <dl className="grid gap-3 text-sm md:grid-cols-2">
          <div>
            <dt className="mono-label">Observed at</dt>
            <dd><time dateTime={view.clusters.observedAt}>{formatUtcTimestamp(view.clusters.observedAt)}</time></dd>
          </div>
          <div>
            <dt className="mono-label">Recent window start</dt>
            <dd><time dateTime={view.clusters.recentWindowStart}>{formatUtcTimestamp(view.clusters.recentWindowStart)}</time></dd>
          </div>
        </dl>
      </section>

      <section aria-label="Feature adoption" className="space-y-3">
        <h2 className="mono-label">Feature adoption</h2>
        <p className="text-sm u-muted">
          Eligible organizations with no successful use produce 0%. Zero eligible organizations is not applicable;
          missing, stale, or unevaluable sources are unknown.
        </p>
        {(view.features ?? []).length === 0 ? (
          <EmptyState title="Feature adoption unavailable" body="No feature snapshots were returned; no zero rate is inferred." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {(view.features ?? []).map((feature) => (
              <FeatureMetricCard
                key={feature.feature}
                feature={feature}
                lastGood={lastGood?.features?.find((candidate) => candidate.feature === feature.feature)}
                lastGoodAsOf={lastGood?.meta.asOf}
                historical={historical}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
