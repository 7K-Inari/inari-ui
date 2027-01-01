import { Badge, Card } from "7k-design-system/react";

import type { AdoptionView } from "@/api/adoption";
import { formatUtcTimestamp } from "@/lib/time";

function Timestamp({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div>
      <dt className="mono-label">{label}</dt>
      <dd className="mono-data break-all text-sm">
        {value ? <time dateTime={value}>{formatUtcTimestamp(value)}</time> : "Not available"}
      </dd>
    </div>
  );
}

export function FreshnessPanel({ view, historical = false }: { view: AdoptionView; historical?: boolean }) {
  const meta = view.meta;
  const status = historical ? "Last known good" : meta.refreshStatus;
  return (
    <Card>
      <section aria-label={historical ? "Last known good snapshot provenance" : "Aggregate freshness and provenance"}>
        <div className="card-header flex-wrap gap-2">
          <h2 className="mono-label">Freshness and provenance</h2>
          <Badge variant={meta.refreshStatus === "fresh" && !historical ? "success" : "neutral"}>
            {status}
          </Badge>
        </div>
        <div className="card-body space-y-4">
          <dl className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div><dt className="mono-label">Rolling UTC window</dt><dd>{meta.window}</dd></div>
            <Timestamp label="Start (inclusive)" value={meta.start} />
            <Timestamp label="End (exclusive)" value={meta.end} />
            <Timestamp label="Aggregate as of" value={meta.asOf} />
            <Timestamp label="Last successful refresh" value={meta.lastSuccessfulRefresh} />
            <Timestamp label="Source watermark" value={meta.sourceWatermark} />
            <Timestamp label="Coverage start" value={meta.coverageStart} />
            <div><dt className="mono-label">Refresh status</dt><dd>{meta.refreshStatus}</dd></div>
            {meta.staleReason && <div><dt className="mono-label">Stale / unknown reason</dt><dd className="break-all">{meta.staleReason}</dd></div>}
            <div><dt className="mono-label">Rule version</dt><dd>{meta.ruleVersion}</dd></div>
          </dl>
          <p className="text-xs u-muted">
            Source: audit-first server activity, reviewed workflow records, and current platform state.
            Attribution uses event-time ownership and the displayed rule version; ambiguous data remains unknown.
          </p>
        </div>
      </section>
    </Card>
  );
}
