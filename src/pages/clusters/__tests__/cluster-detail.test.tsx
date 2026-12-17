import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ClusterDetailPage } from "@/pages/clusters/cluster-detail";
import { mockControl } from "@/mocks/fixtures";
import { mockServer } from "@/mocks/server";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
beforeEach(() => mockControl.reset());
afterAll(() => mockServer.close());

function renderDetail(id = "cl-kind-dev", query = "") {
  return render(
    <MemoryRouter initialEntries={[`/acme/clusters/${id}${query}`]}>
      <Routes>
        <Route path="/:tenant/clusters/:clusterId" element={<ClusterDetailPage />} />
        <Route path="/:tenant/clusters" element={<p>cluster list</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ClusterDetailPage", () => {
  it("shows cluster header with status and labels", async () => {
    renderDetail();
    expect(await screen.findByRole("heading", { name: "kind-dev" })).toBeInTheDocument();
    expect(screen.getByTestId("status-connected")).toBeInTheDocument();
    expect(screen.getByText(/cloud=kind/)).toBeInTheDocument();
  });

  it("groups discovered capabilities by kind with management mode badges", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Capabilities" }));
    expect(await screen.findByText(/Operators \(OLM\)/)).toBeInTheDocument();
    expect(screen.getByText(/Crossplane Providers/)).toBeInTheDocument();
    expect(screen.getByText(/Crossplane XRDs/)).toBeInTheDocument();
    expect(screen.getByText(/Helm Releases/)).toBeInTheDocument();
    expect(screen.getByText(/KRO ResourceGraphDefinitions/)).toBeInTheDocument();
    expect(screen.getByText(/Custom Resource Definitions/)).toBeInTheDocument();
    expect(screen.getByText("certificates.cert-manager.io")).toBeInTheDocument();
    expect(screen.getByText("provider-aws-s3")).toBeInTheDocument();
    expect(screen.getAllByText("adopt").length).toBe(3);
    expect(screen.getAllByText("observe").length).toBe(4);
    expect(screen.getAllByText("ignore").length).toBe(1);
  });

  it("defaults to Overview and keeps the designed tab order", async () => {
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Overview",
      "Connect",
      "Instances",
      "Audit",
      "Capabilities",
      "Settings",
    ]);
    expect(document.querySelectorAll(".cluster-summary-card")).toHaveLength(4);
    expect(screen.getAllByTitle("Not reported by the cluster API")).toHaveLength(3);
  });

  it("filters capabilities by search", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Capabilities" }));
    await screen.findByText("certificates.cert-manager.io");
    await user.type(screen.getByLabelText("Filter capabilities"), "argoproj");
    expect(screen.queryByText("certificates.cert-manager.io")).not.toBeInTheDocument();
    expect(screen.getByText("applications.argoproj.io")).toBeInTheDocument();
  });

  it("groups API subdomains by parent host and combines the host filter with text search", async () => {
    const user = userEvent.setup();
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/clusters/cl-kind-dev/capabilities", () =>
        HttpResponse.json({
          capabilities: [
            ["compositeresourcedefinitions", "apiextensions.crossplane.io"],
            ["compositionrevisions", "apiextensions.crossplane.io"],
            ["compositions", "apiextensions.crossplane.io"],
            ["clients", "client.keycloak.crossplane.io"],
            ["certificates", "cert-manager.io"],
          ].map(([name, group], index) => ({
            id: `cap-host-${index}`,
            kind: "crd",
            name: `${name}.${group}`,
            group,
            version: "v1",
            managementMode: "observe",
            lastSeenAt: new Date().toISOString(),
          })),
        }),
      ),
    );
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Capabilities" }));
    await screen.findByText("compositions.apiextensions.crossplane.io");

    const host = screen.getByLabelText("Filter by API host");
    const search = screen.getByLabelText("Filter capabilities");
    expect(within(host).getByRole("option", { name: "crossplane.io" })).toBeInTheDocument();
    expect(within(host).queryByRole("option", { name: "apiextensions.crossplane.io" })).not.toBeInTheDocument();

    await user.selectOptions(host, "crossplane.io");
    expect(screen.getByText("compositeresourcedefinitions.apiextensions.crossplane.io")).toBeInTheDocument();
    expect(screen.getByText("compositionrevisions.apiextensions.crossplane.io")).toBeInTheDocument();
    expect(screen.getByText("compositions.apiextensions.crossplane.io")).toBeInTheDocument();
    expect(screen.getByText("clients.client.keycloak.crossplane.io")).toBeInTheDocument();
    expect(screen.queryByText("certificates.cert-manager.io")).not.toBeInTheDocument();

    await user.type(search, "compositionrevisions");
    expect(screen.getByText("compositionrevisions.apiextensions.crossplane.io")).toBeInTheDocument();
    expect(screen.queryByText("compositions.apiextensions.crossplane.io")).not.toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "certificates");
    expect(screen.getByText("No capabilities match the filters.")).toBeInTheDocument();

    await user.selectOptions(host, "all");
    expect(screen.getByText("certificates.cert-manager.io")).toBeInTheDocument();
  });

  it("shows an empty state when nothing is discovered yet", async () => {
    const user = userEvent.setup();
    renderDetail("cl-eks-prod");
    await screen.findByRole("heading", { name: "eks-prod-eu" });
    await user.click(screen.getByRole("tab", { name: "Capabilities" }));
    expect(await screen.findByText(/No capabilities discovered yet/)).toBeInTheDocument();
  });

  it("switches to the overview tab with versions and timestamps", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Overview" }));
    expect(screen.getByText("v1.30.2")).toBeInTheDocument();
  });

  it("keeps revoke and decommission controls only on the Settings tab", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.queryByRole("button", { name: "Revoke cluster" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Decommission cluster" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Settings" }));
    expect(screen.getByRole("tab", { name: "Settings" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Revoke cluster" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decommission cluster" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "General" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Scheduling" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Access" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "GitOps" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Baseline repository" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Registration tokens" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Danger zone" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage tokens" })).toHaveAttribute(
      "href",
      "/acme/settings/tokens/registration?cluster=cl-kind-dev",
    );

    await user.click(screen.getByRole("tab", { name: "Overview" }));
    expect(screen.queryByRole("button", { name: "Revoke cluster" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Decommission cluster" })).not.toBeInTheDocument();
  });

  it("changes the baseline through a registered repository without inventing a current binding", async () => {
    const user = userEvent.setup();
    renderDetail("cl-kind-dev", "?tab=settings");
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.queryByText("acme/acme-inari-state")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Change baseline" }));
    const dialog = await screen.findByRole("dialog", { name: "Change baseline repository" });
    await screen.findByRole("option", { name: /team-alpha-gitops/ });
    await user.selectOptions(
      within(dialog).getByLabelText("Repository"),
      "repo-team-alpha",
    );
    await user.click(within(dialog).getByRole("button", { name: "Change baseline" }));

    expect(
      await screen.findByText("Baseline repository changed to team-alpha-gitops."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Change baseline repository" })).not.toBeInTheDocument();
  });

  it("shows the Connect tab with connect instructions", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Connect" }));
    expect(await screen.findByText("inari cluster connect cl-kind-dev")).toBeInTheDocument();
  });

  it("honors ?tab=connect in the URL", async () => {
    renderDetail("cl-kind-dev", "?tab=connect");
    expect(await screen.findByText("inari cluster connect cl-kind-dev")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Connect" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("honors ?tab=overview in the URL", async () => {
    renderDetail("cl-kind-dev", "?tab=overview");
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("shows only this cluster's instances and its audit events", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Instances" }));
    expect(await screen.findByRole("link", { name: "payments-db" })).toHaveAttribute(
      "href",
      "/acme/resources/ri-payments-db",
    );
    expect(screen.queryByRole("link", { name: "orders-db" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Audit" }));
    expect(await screen.findByText("No audit events for this cluster.")).toBeInTheDocument();
  });

  it("shows an error with a back link for unknown clusters", async () => {
    renderDetail("cl-nope");
    expect(await screen.findByText(/cluster not found/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to clusters" })).toHaveAttribute(
      "href",
      "/acme/clusters",
    );
  });

  it("shows resume and cancel actions for pending clusters", async () => {
    mockControl.setClusterStatus("cl-eks-prod", "pending");
    renderDetail("cl-eks-prod");
    await screen.findByRole("heading", { name: "eks-prod-eu" });
    expect(screen.getByRole("link", { name: "Resume registration" })).toHaveAttribute(
      "href",
      "/acme/clusters/new?cluster=cl-eks-prod",
    );
    expect(screen.getByRole("button", { name: "Cancel registration" })).toBeInTheDocument();
  });

  it("hides registration actions for connected clusters", async () => {
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(
      screen.queryByRole("link", { name: "Resume registration" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel registration" }),
    ).not.toBeInTheDocument();
  });

  it("cancels a pending registration and navigates back to the list", async () => {
    const user = userEvent.setup();
    mockControl.setClusterStatus("cl-eks-prod", "pending");
    renderDetail("cl-eks-prod");
    await screen.findByRole("heading", { name: "eks-prod-eu" });
    await user.click(screen.getByRole("button", { name: "Cancel registration" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel registration" }));
    expect(await screen.findByText("cluster list")).toBeInTheDocument();
    expect(mockControl.getState().clusters.map((c) => c.id)).not.toContain("cl-eks-prod");
  });

  it("surfaces API errors when cancelling fails", async () => {
    const user = userEvent.setup();
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.delete("*/api/v1/tenants/acme/clusters/:id", () =>
        HttpResponse.json({ detail: "forbidden" }, { status: 403 }),
      ),
    );
    mockControl.setClusterStatus("cl-eks-prod", "pending");
    renderDetail("cl-eks-prod");
    await screen.findByRole("heading", { name: "eks-prod-eu" });
    await user.click(screen.getByRole("button", { name: "Cancel registration" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel registration" }));
    expect(await screen.findByText(/forbidden/)).toBeInTheDocument();
  });
});

describe("cluster lifecycle", () => {
  it("approves a pending-approval cluster", async () => {
    const user = userEvent.setup();
    mockControl.setClusterStatus("cl-kind-dev", "pending_approval");
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.getByTestId("status-pending_approval")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Approve cluster" }));
    expect(await screen.findByTestId("status-connected")).toBeInTheDocument();
  });

  it("cordons a connected cluster and uncordons it again", async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("tab", { name: "Settings" }));
    await user.click(screen.getByRole("button", { name: "Cordon cluster" }));
    expect(await screen.findByTestId("status-cordoned")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Uncordon cluster" }));
    expect(await screen.findByTestId("status-connected")).toBeInTheDocument();
  });

  it("decommissions a cluster and shows the drained instances", async () => {
    const user = userEvent.setup();
    mockControl.setDecommissionDrain("cl-kind-dev", ["ri-a", "ri-b"]);
    renderDetail("cl-kind-dev", "?tab=settings");
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("button", { name: "Decommission cluster" }));
    expect(await screen.findByText(/Cluster decommissioned/)).toBeInTheDocument();
    expect(screen.getByText(/ri-a, ri-b/)).toBeInTheDocument();
    expect(await screen.findByTestId("status-decommissioned")).toBeInTheDocument();
  });

  it("surfaces the 409 shared-resources error and retries with force", async () => {
    const user = userEvent.setup();
    mockControl.setDecommissionBlocked("cl-kind-dev", true);
    renderDetail("cl-kind-dev", "?tab=settings");
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("button", { name: "Decommission cluster" }));
    expect(await screen.findByText(/shared \(non-Inari-managed\) resources/)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Decommission cluster" }));
    expect(await screen.findByText(/Cluster decommissioned/)).toBeInTheDocument();
  });

  it("revokes a cluster", async () => {
    const user = userEvent.setup();
    renderDetail("cl-kind-dev", "?tab=settings");
    await screen.findByRole("heading", { name: "kind-dev" });
    await user.click(screen.getByRole("button", { name: "Revoke cluster" }));
    expect(await screen.findByTestId("status-revoked")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Revoke cluster" })).not.toBeInTheDocument();
  });

  it("hides lifecycle cards for pending and decommissioned clusters", async () => {
    mockControl.setClusterStatus("cl-kind-dev", "pending");
    const { unmount } = renderDetail("cl-kind-dev", "?tab=settings");
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.queryByRole("button", { name: "Decommission cluster" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Revoke cluster" })).not.toBeInTheDocument();
    unmount();

    mockControl.setClusterStatus("cl-kind-dev", "decommissioned");
    renderDetail("cl-kind-dev", "?tab=settings");
    await screen.findByRole("heading", { name: "kind-dev" });
    expect(screen.getByTestId("status-decommissioned")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Decommission cluster" })).not.toBeInTheDocument();
  });
});
