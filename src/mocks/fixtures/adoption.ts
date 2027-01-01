import type { components } from "@/api/__generated__/schema";

export type AdoptionViewFixture = components["schemas"]["AdoptionView"];
export type CountMetricFixture = components["schemas"]["CountMetric"];
export type FeatureMetricFixture = components["schemas"]["FeatureMetric"];
export type DORAViewFixture = components["schemas"]["DORAView"];

export function countMetric(
  value: number,
  previousValue: number | null,
  options: { smallCohort?: boolean; zeroBaseline?: boolean } = {},
): CountMetricFixture {
  const absoluteChange = previousValue === null ? undefined : value - previousValue;
  const percentChange = previousValue === null || previousValue === 0
    ? undefined
    : (absoluteChange! / previousValue) * 100;
  return {
    status: "ok",
    value,
    smallCohort: options.smallCohort ?? false,
    trend: {
      status: previousValue === null ? "unknown" : "ok",
      previousValue: previousValue ?? undefined,
      absoluteChange,
      percentChange,
      reason: previousValue === null
        ? "insufficient_history"
        : previousValue === 0
          ? "zero_baseline"
          : undefined,
    },
  };
}

export function unknownCount(reason = "no_refresh"): CountMetricFixture {
  return {
    status: "unknown",
    reason,
    smallCohort: false,
    trend: { status: "unknown", reason },
  };
}

function feature(
  name: string,
  values: { enabled: boolean; configured: boolean; used: boolean; numerator: number; denominator: number },
): FeatureMetricFixture {
  const percentage = values.denominator > 0 ? (values.numerator / values.denominator) * 100 : undefined;
  return {
    feature: name,
    enabled: values.enabled,
    configured: values.configured,
    used: values.used,
    rate: {
      status: values.denominator > 0 ? "ok" : "not_applicable",
      numerator: values.numerator,
      denominator: values.denominator,
      rate: percentage === undefined ? undefined : percentage / 100,
      percentage,
      trend: values.denominator > 0
        ? {
            status: "ok",
            previousRate: 0,
            absoluteChangePercentagePoints: percentage,
            reason: "zero_baseline",
          }
        : { status: "not_applicable" },
    },
  };
}

export function freshAdoption(): AdoptionViewFixture {
  return {
    meta: {
      window: "24h",
      start: "2026-10-12T12:00:00Z",
      end: "2026-10-13T12:00:00Z",
      asOf: "2026-10-13T12:00:00Z",
      lastSuccessfulRefresh: "2026-10-13T11:58:00Z",
      sourceWatermark: "2026-10-13T12:00:00Z",
      coverageStart: "2026-01-01T00:00:00Z",
      refreshStatus: "fresh",
      ruleVersion: "adoption-rules-v1",
    },
    activeUsers: countMetric(12, 10),
    logins: countMetric(20, 0),
    activeOrganizations: countMetric(1, 0),
    isActiveOrganization: true,
    clusters: {
      registered: 8,
      currentlyConnected: 6,
      recentlyActive: 4,
      observedAt: "2026-10-13T12:00:00Z",
      recentWindowStart: "2026-10-12T12:00:00Z",
      activelyManaged: countMetric(5, 4),
    },
    features: [
      feature("deployments", { enabled: true, configured: true, used: true, numerator: 1, denominator: 1 }),
      feature("approvals", { enabled: true, configured: false, used: false, numerator: 0, denominator: 1 }),
      feature("fleet_rollouts", { enabled: false, configured: false, used: false, numerator: 0, denominator: 0 }),
    ],
  };
}

export function zeroAdoption(): AdoptionViewFixture {
  const view = freshAdoption();
  view.activeUsers = countMetric(0, 0);
  view.logins = countMetric(0, null);
  view.activeOrganizations = countMetric(0, 0);
  view.isActiveOrganization = false;
  view.clusters.activelyManaged = countMetric(0, 0);
  view.features = [
    feature("deployments", { enabled: true, configured: true, used: false, numerator: 0, denominator: 1 }),
    feature("approvals", { enabled: true, configured: false, used: false, numerator: 0, denominator: 1 }),
    feature("fleet_rollouts", { enabled: false, configured: false, used: false, numerator: 0, denominator: 0 }),
  ];
  return view;
}

export function unknownAdoption(reason = "source_history_unavailable"): AdoptionViewFixture {
  const view = freshAdoption();
  view.meta.refreshStatus = "unknown";
  view.meta.staleReason = reason;
  view.activeUsers = unknownCount(reason);
  view.logins = unknownCount(reason);
  view.activeOrganizations = unknownCount(reason);
  delete view.isActiveOrganization;
  view.clusters.activelyManaged = unknownCount(reason);
  view.features = view.features!.map((item) => ({
    ...item,
    enabled: false,
    configured: false,
    used: false,
    rate: {
      ...item.rate,
      status: "unknown",
      reason,
      percentage: undefined,
      rate: undefined,
      trend: { status: "unknown", reason },
    },
  }));
  return view;
}

export function staleAdoption(): AdoptionViewFixture {
  const view = unknownAdoption("stale");
  view.meta.refreshStatus = "stale";
  view.meta.lastSuccessfulRefresh = "2026-10-13T11:00:00Z";
  view.meta.sourceWatermark = "2026-10-13T11:00:00Z";
  return view;
}

export function smallCohortAdoption(value = 4): AdoptionViewFixture {
  const view = freshAdoption();
  view.activeUsers = countMetric(value, 0, { smallCohort: value > 0 && value < 5 });
  return view;
}

export function missingHistoryAdoption(): AdoptionViewFixture {
  const view = freshAdoption();
  view.activeUsers = countMetric(12, null);
  return view;
}

export function instanceAdoption(): AdoptionViewFixture {
  const view = freshAdoption();
  // Deliberately not the sum of the default per-organization rows (4 + 5).
  view.activeUsers = countMetric(7, 6);
  view.activeOrganizations = countMetric(2, 1);
  delete view.isActiveOrganization;
  return view;
}

export function organizationAdoption(
  id: string,
  slug: string,
  displayName: string,
  activeUsers: number,
): components["schemas"]["OrganizationAdoptionView"] {
  const adoption = freshAdoption();
  adoption.activeUsers = countMetric(activeUsers, 0, { smallCohort: activeUsers > 0 && activeUsers < 5 });
  return { organization: { id, slug, displayName }, adoption };
}

export function unknownDora(month = "2026-12"): DORAViewFixture {
  const [year, monthNumber] = month.split("-").map(Number);
  const end = new Date(Date.UTC(year, monthNumber, 1)).toISOString();
  return {
    month,
    start: `${month}-01T00:00:00Z`,
    end,
    status: "unknown",
    reason: "no_reviewed_result",
    changeLeadTimeHours: null,
    deploymentsPerWeek: null,
    failedDeploymentRecoveryHours: null,
    changeFailRate: null,
    deploymentReworkRate: null,
  };
}
