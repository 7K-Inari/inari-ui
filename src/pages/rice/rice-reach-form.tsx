import * as React from "react";
import { Button, Card, EmptyState, FormGroup, Select } from "7k-design-system/react";

import type { RefreshRiceReachInput, RicePopulation, RiceProposal, RiceReachSnapshot, RiceWindow } from "@/api/rice";
import { formatUtcTimestamp } from "@/lib/time";

const POPULATION_LABELS: Record<string, string> = {
  active_users: "Active users",
  active_organizations: "Active organizations",
  active_clusters: "Actively managed clusters",
};

function ReachField({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="mono-label">{label}</dt>
      <dd className={`${mono ? "mono-data " : ""}break-all`}>{value}</dd>
    </div>
  );
}

export function ReachSnapshotDetails({ snapshot }: { snapshot: RiceReachSnapshot }) {
  return (
    <dl className="grid gap-3 text-sm md:grid-cols-2 lg:grid-cols-3">
      <ReachField label="Population" value={POPULATION_LABELS[snapshot.population] ?? snapshot.population} />
      <ReachField label="Owner scope" value={snapshot.ownerScope} />
      {snapshot.orgId && <ReachField label="Organization ID" value={snapshot.orgId} mono />}
      <ReachField label="Window" value={snapshot.window} />
      <ReachField label="Value" value={snapshot.value} mono />
      <ReachField label="Window start (inclusive)" value={<time dateTime={snapshot.windowStart}>{formatUtcTimestamp(snapshot.windowStart)}</time>} />
      <ReachField label="Window end (exclusive)" value={<time dateTime={snapshot.windowEnd}>{formatUtcTimestamp(snapshot.windowEnd)}</time>} />
      <ReachField label="Source query version" value={snapshot.sourceQueryVersion} mono />
      <ReachField label="Aggregate as of" value={<time dateTime={snapshot.aggregateAsOf}>{formatUtcTimestamp(snapshot.aggregateAsOf)}</time>} />
      <ReachField label="Evaluated at" value={<time dateTime={snapshot.evaluatedAt}>{formatUtcTimestamp(snapshot.evaluatedAt)}</time>} />
      <ReachField label="Rule version" value={snapshot.ruleVersion} mono />
    </dl>
  );
}

export function RiceReachForm({
  proposal,
  canDraft,
  pending,
  busy,
  preserveDraft,
  conflictPending,
  onRefresh,
}: {
  tenant: string;
  proposal: RiceProposal;
  platform: boolean;
  canDraft: boolean;
  pending: boolean;
  busy: boolean;
  preserveDraft: boolean;
  conflictPending: boolean;
  onRefresh: (input: RefreshRiceReachInput) => void;
}) {
  const reach = proposal.head.reach;
  const [draft, setDraft] = React.useState<{
    revision: number;
    population: RicePopulation;
    window: RiceWindow;
  } | null>(null);
  if (!preserveDraft && draft && draft.revision !== proposal.currentRevision) setDraft(null);
  const population = draft?.population ?? (reach?.population as RicePopulation | undefined) ?? "active_users";
  const window = draft?.window ?? (reach?.window as RiceWindow | undefined) ?? "24h";
  const finalized = proposal.status === "finalized";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !canDraft || finalized || conflictPending) return;
    onRefresh({ population, window, expectedRevision: proposal.currentRevision });
  };

  return (
    <Card>
      <section aria-label="Reach snapshot">
        <div className="card-header"><h2 className="mono-label">Reach snapshot</h2></div>
        <div className="card-body space-y-4">
          {reach ? <ReachSnapshotDetails snapshot={reach} /> : (
            <EmptyState title="Reach is not available" body="No value is inferred. Refresh requires a fresh, complete aggregate." />
          )}
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormGroup label="Reach population" labelFor="reach-population">
                <Select
                  id="reach-population"
                  value={population}
                  disabled={busy || !canDraft || finalized}
                  onChange={(event) => setDraft({
                    revision: proposal.currentRevision,
                    population: event.target.value as RicePopulation,
                    window,
                  })}
                >
                  <option value="active_users">Active users</option>
                  <option value="active_organizations">Active organizations</option>
                  <option value="active_clusters">Actively managed clusters</option>
                </Select>
              </FormGroup>
              <FormGroup label="Reach window" labelFor="reach-window">
                <Select
                  id="reach-window"
                  value={window}
                  disabled={busy || !canDraft || finalized}
                  onChange={(event) => setDraft({
                    revision: proposal.currentRevision,
                    population,
                    window: event.target.value as RiceWindow,
                  })}
                >
                  <option value="24h">Rolling 24 hours (UTC)</option>
                  <option value="7d">Rolling 7 days (UTC)</option>
                  <option value="30d">Rolling 30 days (UTC)</option>
                </Select>
              </FormGroup>
            </div>
            {canDraft && !finalized && (
              <Button type="submit" variant="secondary" disabled={busy || conflictPending}>
                {pending ? "Refreshing…" : "Refresh Reach"}
              </Button>
            )}
            {!canDraft && <p className="text-sm u-muted">RICE draft permission is required to refresh Reach.</p>}
            {finalized && <p className="text-sm u-muted">Finalized proposal Reach is immutable.</p>}
            {conflictPending && <p className="text-sm u-muted">Review the latest revision before retrying.</p>}
          </form>
        </div>
      </section>
    </Card>
  );
}
