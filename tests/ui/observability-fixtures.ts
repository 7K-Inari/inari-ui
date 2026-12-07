import type { components } from "../../src/api/__generated__/schema";

type Preflight = components["schemas"]["Preflight"];
type PackPin = components["schemas"]["PackPin"];
type Target = components["schemas"]["Target"];

export const APP_DIGEST =
  "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
export const PACK_DIGEST =
  "sha256:fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";
export const TEMPLATE_DIGEST =
  "sha256:ffeeddccbbaa99887766554433221100ffeeddccbbaa99887766554433221100";
export const DIRECT_CHART_DIGEST =
  "sha256:00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";
export const DIRECT_CHART_REPOSITORY =
  "oci://ghcr.io/7k-hiroba/payments-api/charts/payments-api";

const NOW = "2026-11-15T21:42:00Z";

export const observabilityPack: PackPin = {
  itemId: "hiroba/observability-pack",
  sourceId: "hiroba",
  version: "0.2.0",
  digest: PACK_DIGEST,
  renderContract: "inari.observability-pack/v2",
};

function deploymentTarget(): Target {
  return {
    id: "rt-app-prod-eu",
    orgId: "org-acme",
    name: "prod-eu-1",
    resourceRef: { kind: "cluster", id: "prod-eu-1" },
    capabilities: ["deployment.cluster"],
    config: {},
    enabled: true,
    isDefault: true,
    revision: 4,
    binding: { clusterId: "prod-eu-1" },
    readiness: { state: "ready", observedAt: NOW },
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function monitoringTarget(kind: "central" | "local"): Target {
  const central = kind === "central";
  return {
    id: central ? "rt-monitoring-central" : "rt-monitoring-team-eu-dev",
    orgId: "org-acme",
    name: central ? "Central monitoring" : "Team Grafana · eu-dev",
    resourceRef: {
      kind: "cluster",
      id: central ? "cluster-mon-central" : "cluster-mon-eu-dev",
    },
    capabilities: ["monitoring.grafana"],
    effectiveActions: ["provision"],
    config: {
      evaluation: central ? "central" : "local",
      folderPrefixes: ["acme-inc"],
      datasources: [
        {
          name: central ? "metrics-central" : "metrics-team",
          type: "prometheus",
        },
      ],
    },
    enabled: true,
    isDefault: central,
    revision: central ? 7 : 3,
    binding: { clusterId: central ? "cluster-mon-central" : "cluster-mon-eu-dev" },
    readiness: { state: "ready", observedAt: NOW },
    createdAt: NOW,
    updatedAt: NOW,
  };
}

export interface ObservabilityPreflightOptions {
  source?: "catalog" | "template" | "existing";
  hasCapability?: boolean;
  hasCompatiblePack?: boolean;
  hasMonitoringTargets?: boolean;
  companionRendering?: boolean;
}

/** Complete generated-contract Preflight test data from the historical design fixture. */
export function createObservabilityPreflight({
  source = "catalog",
  hasCapability = true,
  hasCompatiblePack = true,
  hasMonitoringTargets = true,
  companionRendering = true,
}: ObservabilityPreflightOptions = {}): Preflight {
  const template = source === "template";
  const existing = source === "existing";
  const itemId = template ? "hiroba/payments-service" : "hiroba/payments-api";
  const digest = template ? TEMPLATE_DIGEST : APP_DIGEST;
  const selectedTarget = monitoringTarget(existing ? "local" : "central");
  const capable = hasCapability;
  const withPack = capable && hasCompatiblePack;
  const withTargets = capable && hasMonitoringTargets;

  return {
    plan: {
      id: `dp-design-parity-${source}`,
      orgId: "org-acme",
      orgSlug: "acme-inc",
      operation: existing ? "provisionExisting" : "deploy",
      source: {
        kind: template ? "template" : "catalog",
        itemId,
        sourceId: "hiroba",
        version: "1.4.0",
        digest,
      },
      deployment: {
        targetId: "rt-app-prod-eu",
        targetRevision: 4,
        name: "payments-api",
        namespace: "payments",
        ownerTeam: "payments-api-maintainers",
        spec: {},
      },
      app: {
        itemId,
        sourceId: "hiroba",
        version: "1.4.0",
        digest,
      },
      observability: !capable
        ? { mode: "none" }
        : {
            mode: "provision",
            ...(withPack ? { pack: observabilityPack } : {}),
            ...(withTargets
              ? {
                  target: {
                    id: selectedTarget.id,
                    revision: selectedTarget.revision,
                    selection: {
                      folder: "acme-inc/payments-api",
                      datasource: existing ? "metrics-team" : "metrics-central",
                      evaluation: existing ? "local" : "central",
                    },
                  },
                }
              : {}),
          },
      planFingerprint: "sha256:design-parity-plan-payments-api-1.4.0",
      state: "preflight",
      gate: {
        companionRendering,
        deployedVerification: companionRendering,
        ...(!companionRendering ? { reason: "external renderer unavailable" } : {}),
      },
      createdAt: NOW,
      updatedAt: NOW,
      ...(capable
        ? {
            capability: {
              apiVersion: "inari.dev/v1alpha1",
              kind: "Observability",
              app: template ? "payments-service" : "payments-api",
              folder: "payments-api",
              datasources: { prometheus: "${DS_PROMETHEUS}" },
              dashboards: [
                {
                  title: "Service overview",
                  uid: "payments-api-overview",
                  file: "dashboards/overview.json",
                },
                {
                  title: "Request performance",
                  uid: "payments-api-requests",
                  file: "dashboards/requests.json",
                },
              ],
              rules: [
                {
                  file: existing ? "rules/service.yaml" : "rules/availability.yaml",
                  evaluation: existing ? "local" : "central",
                },
              ],
              targets: ["central", "local"],
              severityRouting: { critical: "platform-observability-approvers" },
              minimumAppVersion: ">=1.3.0 <2.0.0",
              observabilityPack: {
                package: "hiroba/observability-pack",
                versionRange: "^0.2.0",
              },
            },
          }
        : {}),
    },
    deploymentTargets: [deploymentTarget()],
    compatiblePacks: withPack ? [observabilityPack] : [],
    monitoringTargets: withTargets
      ? [monitoringTarget("central"), monitoringTarget("local")]
      : [],
    providers: [],
  };
}
