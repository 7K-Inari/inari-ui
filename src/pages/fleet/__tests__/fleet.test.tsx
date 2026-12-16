import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { listClusterSetMocks, m4MockControl } from "@/mocks/fixtures/m4";
import { mockServer } from "@/mocks/server";
import { FleetOverviewPage } from "@/pages/fleet/fleet-overview";
import { RolloutDetailPage } from "@/pages/fleet/rollout-detail";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  m4MockControl.reset();
});
afterAll(() => mockServer.close());

function renderFleet(initialEntry = "/acme/fleet") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/:tenant/fleet" element={<FleetOverviewPage />} />
        <Route path="/:tenant/fleet/rollouts/:rolloutId" element={<RolloutDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function fleetStat(label: string): HTMLElement {
  return screen.getByText(label, { selector: ".stat-label" }).closest(".stat")!;
}

describe("FleetOverviewPage", () => {
  it("shows truthful fleet stats with the standard header and tabs", async () => {
    renderFleet();
    expect(screen.getByText("Operate / Fleet")).toBeInTheDocument();
    expect(await screen.findByTestId("fleet-stat-row")).toBeInTheDocument();

    await waitFor(() => {
      expect(fleetStat("Clusters")).toHaveTextContent("2");
      expect(fleetStat("Cluster Sets")).toHaveTextContent("2");
      expect(fleetStat("Rolling updates")).toHaveTextContent("1");
      expect(fleetStat("Drifted")).toHaveTextContent("2");
    });
    expect(fleetStat("Rolling updates")).toHaveClass("stat-accent");
    expect(
      Array.from(screen.getByTestId("fleet-stat-row").children).every((stat) =>
        stat.classList.contains("stat-card"),
      ),
    ).toBe(true);
    expect(screen.getByRole("tab", { name: "ClusterSets" })).toHaveClass(
      "tab",
      "tab-accent",
      "active",
    );
  });

  it("uses em dashes for loading and failed stats rather than false zeroes", async () => {
    const { http, HttpResponse } = await import("msw");
    let releaseClusters!: () => void;
    const clustersGate = new Promise<void>((resolve) => {
      releaseClusters = resolve;
    });
    const failure = () =>
      HttpResponse.json({ title: "Error", status: 500, detail: "boom" }, { status: 500 });
    mockServer.use(
      http.get("*/api/v1/tenants/acme/clusters", async () => {
        await clustersGate;
        return failure();
      }),
      http.get("*/api/v1/tenants/acme/cluster-sets", failure),
      http.get("*/api/v1/tenants/acme/rollouts", failure),
      http.get("*/api/v1/tenants/acme/drift", failure),
    );

    try {
      renderFleet();
      expect(await screen.findByTestId("fleet-stat-row")).toBeInTheDocument();
      await screen.findByText("No ClusterSets defined yet.");
      expect(fleetStat("Clusters").querySelector(".stat-value")).toHaveTextContent("—");
      expect(fleetStat("Cluster Sets").querySelector(".stat-value")).toHaveTextContent("—");
      expect(fleetStat("Rolling updates").querySelector(".stat-value")).toHaveTextContent("—");
      expect(fleetStat("Drifted").querySelector(".stat-value")).toHaveTextContent("—");
    } finally {
      releaseClusters();
    }
  });

  it("lists ClusterSets with their label selectors", async () => {
    renderFleet();
    expect(await screen.findByText("prod-eu")).toBeInTheDocument();
    expect(screen.getByText("canary")).toBeInTheDocument();
    expect(screen.getByText("region=eu")).toBeInTheDocument();
    expect(screen.getByText("env=prod")).toBeInTheDocument();
  });

  it("creates a ClusterSet via the form", async () => {
    let clusterSetReads = 0;
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/cluster-sets", () => {
        clusterSetReads += 1;
        return HttpResponse.json({ clusterSets: listClusterSetMocks("acme") });
      }),
    );

    const user = userEvent.setup();
    renderFleet();
    await screen.findByText("prod-eu");
    await waitFor(() => expect(fleetStat("Cluster Sets")).toHaveTextContent("2"));
    expect(clusterSetReads).toBe(1);

    await user.type(screen.getByLabelText("Name"), "prod-us");
    await user.type(screen.getByLabelText("Targeting labels"), "region=us, env=prod");
    await user.click(screen.getByRole("button", { name: "Create ClusterSet" }));
    expect(await screen.findByText("prod-us")).toBeInTheDocument();
    expect(screen.getByText("region=us")).toBeInTheDocument();
    await waitFor(() => expect(fleetStat("Cluster Sets")).toHaveTextContent("3"));
    expect(clusterSetReads).toBe(2);
  });

  it("deletes a ClusterSet", async () => {
    const user = userEvent.setup();
    renderFleet();
    await screen.findByText("canary");
    const deletes = screen.getAllByRole("button", { name: "Delete" });
    await user.click(deletes[0]);
    await screen.findByText(/No ClusterSets defined yet|prod-eu/);
    // canary (first card) is gone; prod-eu remains.
    await waitFor(() =>
      expect(screen.queryByText("canary")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("prod-eu")).toBeInTheDocument();
    await waitFor(() => expect(fleetStat("Cluster Sets")).toHaveTextContent("1"));
  });

  it("shows active rollouts with state badges", async () => {
    renderFleet("/acme/fleet?tab=rollouts");
    expect(await screen.findByText("cert-manager 1.16 rollout")).toBeInTheDocument();
    expect(screen.getByText("cert-manager@1.16.2")).toBeInTheDocument();
  });

  it("shows drift entries as desired vs reported hashes (report-only)", async () => {
    renderFleet("/acme/fleet?tab=drift");
    expect(await screen.findByText("Deployment/payments-api")).toBeInTheDocument();
    // The wire contract carries hashes, not field paths (spec.replicas was
    // mock-only fiction).
    expect(screen.getByText("sha256:3fa1desired")).toBeInTheDocument();
    expect(screen.getByText("sha256:9bcdreported")).toBeInTheDocument();
    expect(screen.getByText(/report-only in v1/)).toBeInTheDocument();
  });

  it("switches an agent channel", async () => {
    const user = userEvent.setup();
    renderFleet("/acme/fleet?tab=channels");
    // Channel pins carry no ClusterSet name; the tab resolves it from the
    // ClusterSets list loaded in-page.
    expect(await screen.findByText("prod-eu")).toBeInTheDocument();
    const switches = screen.getAllByRole("button", { name: /Switch to/ });
    await user.click(switches[1]);
    // prod-eu flips stable → canary; both rows now show canary.
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Switch to stable" })).toHaveLength(2),
    );
  });
});

describe("RolloutDetailPage", () => {
  it("shows fleet navigation and health-only rollout progress", async () => {
    const { http, HttpResponse } = await import("msw");
    const now = new Date().toISOString();
    mockServer.use(
      http.get("*/api/v1/tenants/acme/rollouts/ro-1", () =>
        HttpResponse.json({
          rollout: {
            id: "ro-1",
            orgId: "acme",
            name: "cert-manager 1.16 rollout",
            kind: "capability",
            targetRef: "cert-manager",
            desiredVersion: "1.16.2",
            state: "running",
            stages: [
              {
                name: "canary",
                clusterSetIds: ["cs-canary"],
                maxConcurrency: "1",
                afterGate: { type: "auto" },
              },
            ],
            currentStage: 0,
            createdAt: now,
          },
        }),
      ),
      http.get("*/api/v1/tenants/acme/rollouts/ro-1/targets", () =>
        HttpResponse.json({
          targets: [
            {
              rolloutId: "ro-1",
              clusterId: "c-edge-1",
              stage: 0,
              status: "healthy",
              observedHealth: "healthy",
              updatedAt: now,
            },
            {
              rolloutId: "ro-1",
              clusterId: "c-eu-1",
              stage: 0,
              status: "deploying",
              observedHealth: "progressing",
              updatedAt: now,
            },
            {
              rolloutId: "ro-1",
              clusterId: "c-eu-2",
              stage: 0,
              status: "pending",
              updatedAt: now,
            },
          ],
        }),
      ),
    );

    renderFleet("/acme/fleet/rollouts/ro-1");
    expect(
      await screen.findByRole("heading", { name: "cert-manager 1.16 rollout" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Operate / Fleet / Rollouts")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to fleet" })).toHaveAttribute(
      "href",
      "/acme/fleet",
    );

    const progress = screen.getByRole("progressbar", { name: "Rollout health" });
    expect(progress).toHaveAttribute("aria-valuenow", "1");
    expect(progress).toHaveAttribute("aria-valuemax", "3");
    expect(progress).toHaveClass("progress-accent");
    expect(screen.getByText("1/3 clusters healthy")).toBeInTheDocument();
  });

  it("handles zero targets while waiting for approval without a false percentage", async () => {
    const { http, HttpResponse } = await import("msw");
    const now = new Date().toISOString();
    mockServer.use(
      http.get("*/api/v1/tenants/acme/rollouts/ro-empty", () =>
        HttpResponse.json({
          rollout: {
            id: "ro-empty",
            orgId: "acme",
            name: "empty rollout",
            kind: "capability",
            targetRef: "cert-manager",
            desiredVersion: "1.16.2",
            state: "waiting_approval",
            stages: [
              {
                name: "approval-wave",
                clusterSetIds: [],
                maxConcurrency: "1",
                beforeGate: { type: "approval" },
              },
            ],
            currentStage: 0,
            createdAt: now,
          },
        }),
      ),
      http.get("*/api/v1/tenants/acme/rollouts/ro-empty/targets", () =>
        HttpResponse.json({ targets: [] }),
      ),
    );

    renderFleet("/acme/fleet/rollouts/ro-empty");
    expect(await screen.findByRole("heading", { name: "empty rollout" })).toBeInTheDocument();
    expect(screen.getByText(/waiting on an approval gate/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Roll back" })).toBeInTheDocument();
    expect(screen.getByText("0/0 clusters healthy")).toBeInTheDocument();

    const progress = screen.getByRole("progressbar", { name: "Rollout health" });
    expect(progress).toHaveAttribute("aria-valuenow", "0");
    expect(progress).toHaveAttribute("aria-valuemax", "1");
    expect(progress.firstChild).toHaveStyle({ width: "0%" });
  });

  it("shows live per-cluster stage status from targets and completes", async () => {
    renderFleet("/acme/fleet/rollouts/ro-1");

    expect(
      await screen.findByRole("heading", { name: "cert-manager 1.16 rollout" }),
    ).toBeInTheDocument();
    expect(screen.getByText("canary")).toBeInTheDocument();

    // Live polling: the canary target is deploying, wave-1 clusters pending.
    expect(await screen.findByText("c-edge-1")).toBeInTheDocument();
    expect(screen.getAllByText("deploying").length).toBeGreaterThan(0);
    expect(screen.getAllByText("pending")).toHaveLength(2);
    expect(screen.getByText("running")).toBeInTheDocument();

    // Gate configuration comes from the stage payload, not a gate-decision API.
    expect(screen.getByText("approval gate (before)")).toBeInTheDocument();
    expect(screen.getByText("auto gate (after)")).toBeInTheDocument();

    // No gate-decision endpoint exists: the page must not offer gate buttons.
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();

    // Polling advances targets until the rollout completes.
    expect(await screen.findByText("completed", {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByText("3/3 clusters healthy")).toBeInTheDocument();
  }, 20_000);

  it("supports rollback", async () => {
    const user = userEvent.setup();
    renderFleet("/acme/fleet/rollouts/ro-1");
    await screen.findByRole("heading", { name: "cert-manager 1.16 rollout" });
    await user.click(screen.getByRole("button", { name: "Roll back" }));
    expect(await screen.findByText("rolled-back")).toBeInTheDocument();
  });
});
