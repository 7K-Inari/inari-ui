import { render, screen } from "@testing-library/react";
import type { components } from "@/api/__generated__/schema";
import { CompanionCard } from "./companion-card";

type Companion = components["schemas"]["Companion"];
type InstanceObservability = components["schemas"]["InstanceObservability"];

function companion(state: string): Companion {
  return {
    id: "oc-1", planId: "dp-1", appInstanceId: "app-1", appRevision: "1.4.0@sha256:abc", appSourceDigest: "sha256:abc",
    capabilityDigest: "sha256:cap", generation: 3, targetId: "rt-mon", targetRevision: 7, targetClusterId: "cluster-mon", targetSelection: {},
    pack: { itemId: "hiroba/observability-pack", version: "0.2.0", digest: "sha256:pack", renderContract: "inari.observability-pack/v2" },
    state, links: [], createdAt: "2026-11-15T21:42:00Z", updatedAt: "2026-11-15T21:42:00Z",
  };
}

function status(companionValue?: Companion): InstanceObservability {
  return { mode: companionValue ? "provision" : "skip", available: true, companion: companionValue };
}

test("non-ready states expose LINKS 0 and no Grafana anchors", () => {
  for (const state of ["blocked_external_gate", "approval_pending", "waiting_for_app", "render_pending", "deploying", "verification_pending", "verification_failed", "expired", "stale", "revoked", "unavailable", "cancelled"]) {
    const { unmount } = render(<CompanionCard status={status(companion(state))} />);
    screen.getByText("LINKS 0");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    unmount();
  }
});

test("ready renders only unchanged server-provided URLs", () => {
  const ready = companion("ready");
  ready.links = [{ title: "Service overview", uid: "payments-api-overview", url: "https://grafana.team.example/d/payments-api-overview/overview?var-namespace=payments" }];
  render(<CompanionCard status={status(ready)} />);
  const link = screen.getByRole("link", { name: "Open Service overview on Grafana (new tab)" });
  expect(link).toHaveAttribute("href", "https://grafana.team.example/d/payments-api-overview/overview?var-namespace=payments");
  expect(link).toHaveAttribute("target", "_blank");
  expect(screen.queryByText("LINKS 0")).not.toBeInTheDocument();
});

test("ready evidence includes target selection and every returned verification check", () => {
  const ready = companion("ready");
  ready.targetSelection = { folder: "acme-inc/payments-api", datasource: "metrics-central", evaluation: "central" };
  ready.verification = {
    apiVersion: "inari.dev/v1alpha1", kind: "VerificationResult", result: "passed", capabilityDigest: "sha256:cap", expiresAt: "2026-11-16T21:42:00Z",
    app: { planId: "dp-1", revision: "1.4.0", sourceDigest: "sha256:abc" },
    companion: { id: "oc-1", generation: 3 },
    pack: { itemId: "hiroba/observability-pack", version: "0.2.0", digest: "sha256:pack" },
    target: { id: "rt-mon", clusterId: "cluster-mon", revision: 7 },
    run: { id: "vr-184", attempt: 1, finishedAt: "2026-11-15T21:42:00Z" },
    suite: { digest: "sha256:suite", profile: "default" },
    checks: {
      folder: { name: "acme-inc/payments-api", uid: "folder-1", state: "passed" },
      dashboards: [{ title: "Service overview", uid: "payments-api-overview", slug: "overview", state: "passed" }],
      datasources: [{ logical: "prometheus", name: "metrics-central", type: "prometheus", state: "passed" }],
      access: { team: "payments-api-maintainers", state: "passed" },
      rules: [{ file: "rules/availability.yaml", evaluation: "central", state: "passed" }],
    },
  };
  render(<CompanionCard status={status(ready)} />);
  screen.getByText("acme-inc/payments-api");
  screen.getByText("metrics-central");
  screen.getByText("vr-184 · attempt 1");
  screen.getByText(/Folder · acme-inc\/payments-api/);
  screen.getByText(/Dashboard · Service overview/);
  screen.getByText(/Datasource · metrics-central/);
  screen.getByText(/Team access · payments-api-maintainers/);
  screen.getByText(/Rule · rules\/availability.yaml/);
  expect(screen.getAllByText("passed")).toHaveLength(5);
});
test("skip offers later provision and none has no action", () => {
  const { unmount } = render(<CompanionCard status={status()} onProvision={() => {}} />);
  screen.getByRole("button", { name: "Provision observability" });
  unmount();
  render(<CompanionCard status={{ mode: "none", available: false, reason: "This exact app version has no signed observability metadata." }} onProvision={() => {}} />);
  screen.getByText("This exact app version has no signed observability metadata.");
  expect(screen.queryByRole("button", { name: "Provision observability" })).not.toBeInTheDocument();
});
