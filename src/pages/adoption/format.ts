const FEATURE_LABELS: Record<string, string> = {
  deployments: "Deployments",
  approvals: "Approvals",
  fleet_rollouts: "Fleet rollouts",
};

const REASON_LABELS: Record<string, string> = {
  no_refresh: "No successful aggregate refresh is available.",
  no_snapshot: "No aggregate snapshot is available for this window.",
  source_history_unavailable: "Retained source history does not cover the requested window.",
  actor_class_unknown: "Authenticated actor provenance is unknown for source activity.",
  activity_recording_failed: "A product-activity recording gap affects this window.",
  repair_pending: "A bounded aggregate repair is pending.",
  incomplete_snapshot: "The aggregate snapshot is incomplete.",
  clock_skew: "Source timestamps are outside the accepted freshness window.",
  stale: "The aggregate exceeded its five-minute freshness budget.",
  insufficient_history: "The previous equivalent window is unavailable.",
  zero_baseline: "The previous value was zero.",
};

export function featureLabel(feature: string): string {
  return FEATURE_LABELS[feature] ?? feature;
}

export function reasonLabel(reason: string | undefined): string {
  return REASON_LABELS[reason ?? ""] ?? "The value is unavailable; no zero or estimate is substituted.";
}

export function formatInteger(value: number): string {
  return Number.isFinite(value) ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value) : "—";
}

export function formatPercentage(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
  return value > 0 && formatted === "0" ? "<0.01%" : `${formatted}%`;
}

export function formatSigned(value: number | undefined, suffix = ""): string {
  if (value === undefined || !Number.isFinite(value)) return "unavailable";
  const number = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
    signDisplay: "always",
  }).format(value);
  return `${number}${suffix}`;
}
