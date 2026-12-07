import { render, screen } from "@testing-library/react";
import type { components } from "@/api/__generated__/schema";
import { ObservabilityReviewSection } from "./review-section";

type Preflight = components["schemas"]["Preflight"];

const appDigest = "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const packDigest = "sha256:fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

function fixture(mode: "provision" | "skip" = "provision"): Preflight {
  const now = "2026-11-15T21:42:00Z";
  const pack = { itemId: "hiroba/observability-pack", sourceId: "hiroba", version: "0.2.0", digest: packDigest, renderContract: "inari.observability-pack/v2" };
  const target = { id: "rt-mon", revision: 7, selection: { folder: "acme-inc/payments-api", datasource: "metrics-central", evaluation: "central" } };
  return {
    plan: {
      id: "dp-1", orgId: "org-1", orgSlug: "acme-inc", operation: "deploy", state: "preflight",
      source: { kind: "catalog", itemId: "hiroba/payments-api", version: "1.4.0" },
      app: { itemId: "hiroba/payments-api", sourceId: "hiroba", version: "1.4.0", digest: appDigest },
      deployment: { targetId: "rt-app", targetRevision: 4 },
      observability: mode === "provision" ? { mode, pack, target } : { mode },
      planFingerprint: "sha256:plan", gate: { companionRendering: false, deployedVerification: false }, createdAt: now, updatedAt: now,
      capability: {
        apiVersion: "inari.dev/v1alpha1", kind: "Observability", app: "payments-api", folder: "payments-api",
        datasources: { prometheus: "${DS_PROMETHEUS}" }, dashboards: [{ title: "Service overview", uid: "payments-api-overview", file: "dashboards/overview.json" }],
        rules: [{ file: "rules/availability.yaml", evaluation: "central" }], targets: ["central"], severityRouting: { critical: "platform" },
        minimumAppVersion: ">=1.3.0 <2.0.0", observabilityPack: { package: "observability-pack", versionRange: ">=0.2.0 <0.3.0" },
      },
    },
    deploymentTargets: [], providers: [], compatiblePacks: [pack],
    monitoringTargets: [{
      id: "rt-mon", orgId: "org-1", name: "Central monitoring", resourceRef: { kind: "cluster", id: "cluster-mon" }, capabilities: ["monitoring.grafana"],
      config: {}, enabled: true, isDefault: true, revision: 7, binding: {}, readiness: { state: "ready" }, createdAt: now, updatedAt: now,
    }],
  };
}

test("review shows normalized assets, target selection, revisions, and complete pins", () => {
  render(<ObservabilityReviewSection preflight={fixture()} />);
  screen.getByText("Observability");
  screen.getByText("Provision · 1 dashboards · 1 central rule group");
  screen.getByText(/Central monitoring · target rev7/);
  screen.getByText("Monitoring target");
  expect(screen.getByText(/acme-inc\/payments-api/)).toBeInTheDocument();
  expect(screen.getByText(/metrics-central/)).toBeInTheDocument();
  expect(screen.getByText(/central evaluation/)).toBeInTheDocument();
  screen.getByText("hiroba/payments-api · v1.4.0");
  screen.getByText(appDigest);
  screen.getByText(/hiroba\/observability-pack · v0\.2\.0/);
  screen.getByText(packDigest);
  screen.getByText(/inari\.observability-pack\/v2/);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("skip review keeps later-provision copy without pins or links", () => {
  render(<ObservabilityReviewSection preflight={fixture("skip")} />);
  screen.getByText("No companion is created. Provision later from the resource instance.");
  expect(screen.queryByText(appDigest)).not.toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
