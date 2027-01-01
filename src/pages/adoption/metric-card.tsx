import { Badge, Card, Stat } from "7k-design-system/react";

import type { components } from "@/api/__generated__/schema";
import { featureLabel, formatInteger, formatPercentage, formatSigned, reasonLabel } from "@/pages/adoption/format";
import { formatUtcTimestamp } from "@/lib/time";

export type CountMetric = components["schemas"]["CountMetric"];
export type FeatureMetric = components["schemas"]["FeatureMetric"];
export type CountTrend = components["schemas"]["CountTrend"];
export type RateTrend = components["schemas"]["RateTrend"];

type TrendTextProps =
  | { trend: CountTrend; kind: "count" }
  | { trend: RateTrend; kind: "rate" };

export function TrendText({ trend, kind }: TrendTextProps) {
  if (trend.status === "not_applicable") {
    return <span className="text-xs u-muted">Previous comparison not applicable</span>;
  }
  if (trend.status !== "ok") {
    const reason = trend.reason ?? "unknown";
    return (
      <span className="text-xs u-muted">
        Previous equivalent UTC window unavailable: {reason}. {reasonLabel(reason)}
      </span>
    );
  }

  const previous = kind === "count" ? trend.previousValue : trend.previousRate;
  const previousText = previous === undefined
    ? "unavailable"
    : kind === "count"
      ? formatInteger(previous)
      : formatPercentage(previous * 100);
  const absolute = kind === "count" ? trend.absoluteChange : trend.absoluteChangePercentagePoints;
  const absoluteText = formatSigned(absolute, kind === "rate" ? " pp" : "");
  const relativeText = trend.percentChange === undefined
    ? null
    : `${formatSigned(trend.percentChange, "%")} relative`;
  return (
    <span className="text-xs u-muted">
      Previous: {previousText}; change: {absoluteText}
      {relativeText ? `; ${relativeText}` : ""}.
      {trend.reason === "zero_baseline" && (
        <> Relative change unavailable — previous value was zero.</>
      )}
      {trend.percentChange === undefined && trend.reason !== "zero_baseline" && (
        <> Relative change unavailable.</>
      )}
    </span>
  );
}

function LastKnown({ value, asOf }: { value: string; asOf: string | undefined }) {
  return (
    <p className="text-xs u-muted">
      Last known value: {value}
      {asOf ? <> at <time dateTime={asOf}>{formatUtcTimestamp(asOf)}</time></> : null}.
    </p>
  );
}

export function CountMetricCard({
  label,
  metric,
  lastGood,
  lastGoodAsOf,
  historical = false,
  testId,
}: {
  label: string;
  metric: CountMetric;
  lastGood?: CountMetric;
  lastGoodAsOf?: string;
  historical?: boolean;
  testId?: string;
}) {
  const available = metric.status === "ok" && metric.value !== undefined;
  const value = available ? formatInteger(metric.value!) : "—";
  const previous = lastGood?.status === "ok" && lastGood.value !== undefined ? lastGood : undefined;
  return (
    <div data-testid={testId} className="min-w-0">
      <Stat
        className="stat-card"
        value={historical && !available ? "—" : value}
        label={historical ? `${label} (last known)` : label}
        trend={historical ? undefined : <TrendText trend={metric.trend} kind="count" />}
      />
      <div className="mt-2 space-y-1">
        {historical && <Badge variant="neutral">Last known value</Badge>}
        {!historical && !available && (
          <>
            <Badge variant="neutral">Unknown</Badge>
            <p className="text-xs u-muted">{metric.reason ?? "unknown"}: {reasonLabel(metric.reason)}</p>
          </>
        )}
        {!historical && available && metric.value === 0 && (
          <p className="text-xs u-muted">No qualifying activity in this fully covered window.</p>
        )}
        {available && metric.smallCohort && (
          <Badge variant="neutral">Small cohort (1–4 users); actual value remains visible</Badge>
        )}
        {!historical && metric.status === "unknown" && previous && (
          <LastKnown value={formatInteger(previous.value!)} asOf={lastGoodAsOf} />
        )}
      </div>
    </div>
  );
}

function FeatureState({ label, value, unknown }: { label: string; value: boolean; unknown: boolean }) {
  return (
    <div>
      <dt className="mono-label">{label}</dt>
      <dd>{unknown ? "Unavailable" : value ? "Yes" : "No"}</dd>
    </div>
  );
}

export function FeatureMetricCard({
  feature,
  lastGood,
  lastGoodAsOf,
  historical = false,
}: {
  feature: FeatureMetric;
  lastGood?: FeatureMetric;
  lastGoodAsOf?: string;
  historical?: boolean;
}) {
  const rate = feature.rate;
  const available = rate.status === "ok" && rate.percentage !== undefined;
  const previous = lastGood?.rate.status === "ok" && lastGood.rate.percentage !== undefined ? lastGood : undefined;
  return (
    <section data-testid={`feature-${feature.feature}`} aria-label={featureLabel(feature.feature)}>
      <Card>
        <div className="card-header">
          <h3 className="mono-label">{featureLabel(feature.feature)}</h3>
          {historical && <Badge variant="neutral">Last known value</Badge>}
          {!historical && rate.status === "unknown" && <Badge variant="neutral">Unknown</Badge>}
        </div>
        <div className="card-body space-y-4">
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <FeatureState label="Enabled / eligible" value={feature.enabled} unknown={rate.status === "unknown"} />
            <FeatureState label="Configured" value={feature.configured} unknown={rate.status === "unknown"} />
            <FeatureState label="Used" value={feature.used} unknown={rate.status === "unknown"} />
          </dl>
          <div>
            <p className="mono-data text-xl">
              {available ? formatPercentage(rate.percentage!) : "—"}
            </p>
            <p className="mono-caption">Using / eligible organizations: {rate.numerator} / {rate.denominator}</p>
          </div>
          {available && rate.percentage === 0 && (
            <p className="text-xs u-muted">No qualifying use in this fully covered population.</p>
          )}
          {rate.status === "not_applicable" && (
            <p className="text-sm u-muted">Not applicable — no eligible organizations.</p>
          )}
          {rate.status === "unknown" && (
            <p className="text-xs u-muted">{rate.reason ?? "unknown"}: {reasonLabel(rate.reason)}</p>
          )}
          {!historical && <TrendText trend={rate.trend} kind="rate" />}
          {!historical && rate.status === "unknown" && previous && (
            <LastKnown
              value={`${formatPercentage(previous.rate.percentage!)} (${previous.rate.numerator} / ${previous.rate.denominator})`}
              asOf={lastGoodAsOf}
            />
          )}
        </div>
      </Card>
    </section>
  );
}
