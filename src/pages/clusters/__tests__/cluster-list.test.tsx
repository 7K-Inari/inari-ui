import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ClusterListPage } from "@/pages/clusters/cluster-list";
import { mockControl } from "@/mocks/fixtures";
import { mockServer } from "@/mocks/server";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

let mockTenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  mockControl.reset();
});
beforeEach(() => {
  mockTenant = "acme";
  mockControl.reset();
});
afterAll(() => mockServer.close());

function renderList() {
  return render(
    <MemoryRouter initialEntries={[`/${mockTenant}/clusters`]}>
      <Routes>
        <Route path="/:tenant/clusters" element={<ClusterListPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ClusterListPage", () => {
  it("lists tenant-scoped clusters with the designed operational columns", async () => {
    renderList();
    expect(await screen.findByText("kind-dev")).toBeInTheDocument();
    expect(screen.getByText("eks-prod-eu")).toBeInTheDocument();
    expect(screen.queryByText("gke-staging")).not.toBeInTheDocument();
    expect(screen.getByText("v1.30.2")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Version" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Nodes" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Age" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Labels" })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Capabilities" })).not.toBeInTheDocument();
    expect(screen.getAllByTitle("Node count is not reported by the cluster API")).toHaveLength(2);
    expect(screen.queryByRole("columnheader", { name: "Tenant" })).not.toBeInTheDocument();
  });

  it("renders status as dot plus text and uses an accent register action", async () => {
    renderList();
    const connectedRow = (await screen.findByText("kind-dev")).closest("tr")!;
    expect(within(connectedRow).getByText("Connected")).toBeInTheDocument();
    expect(connectedRow.querySelector(".status-dot.status-dot-live")).not.toBeNull();
    expect(connectedRow.cells[1]).toHaveAttribute("data-label", "Status");

    const degradedRow = screen.getByText("eks-prod-eu").closest("tr")!;
    expect(within(degradedRow).getByText("Degraded")).toBeInTheDocument();
    expect(degradedRow.querySelector(".status-dot.status-dot-busy")).not.toBeNull();

    const register = screen.getByRole("link", { name: "Register cluster" });
    expect(register).toHaveClass("btn-accent");
    expect(register).not.toHaveClass("btn-glow-accent");
  });

  it("shows six skeleton rows during initial loading", async () => {
    const { http, HttpResponse } = await import("msw");
    let releaseRequest!: () => void;
    const requestGate = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    mockServer.use(
      http.get("*/api/v1/tenants/acme/clusters", async () => {
        await requestGate;
        return HttpResponse.json({ clusters: [] });
      }),
    );

    const { container } = renderList();
    await vi.waitFor(() => {
      expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    });
    const skeletonCount = container.querySelectorAll("[aria-busy='true'] .skeleton").length;
    releaseRequest();
    expect(skeletonCount).toBe(6);
    expect(await screen.findByText(/No clusters registered yet/)).toBeInTheDocument();
  });

  it("asks for a tenant selection in the all-tenants view (server endpoints are tenant-scoped)", async () => {
    mockTenant = "all";
    renderList();
    expect(await screen.findByText(/select a specific tenant/i)).toBeInTheDocument();
  });

  it("filters clusters by status", async () => {
    const user = userEvent.setup();
    renderList();
    await screen.findByText("kind-dev");
    await user.click(screen.getByRole("button", { name: "Degraded" }));
    expect(screen.queryByText("kind-dev")).not.toBeInTheDocument();
    expect(screen.getByText("eks-prod-eu")).toBeInTheDocument();
  });

  it("keeps the complete status list available in the overflow menu", async () => {
    const user = userEvent.setup();
    renderList();
    await screen.findByText("kind-dev");
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Healthy" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "More status filters" }));
    await user.click(screen.getByRole("menuitem", { name: "Disconnected" }));
    expect(await screen.findByText("No clusters match this filter.")).toBeInTheDocument();
    expect(screen.queryByText("kind-dev")).not.toBeInTheDocument();
  });

  it("shows an empty state with register CTA when no clusters exist", async () => {
    mockControl.getState().clusters = [];
    renderList();
    expect(
      await screen.findByText(/No clusters registered yet/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Register your first cluster" }),
    ).toHaveAttribute("href", "/acme/clusters/new");
  });

  it("links cluster names to detail pages", async () => {
    renderList();
    const link = await screen.findByRole("link", { name: "kind-dev" });
    expect(link).toHaveAttribute("href", "/acme/clusters/cl-kind-dev");
  });

  it("renders an error message when the API fails", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/clusters", () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );
    renderList();
    expect(await screen.findByText(/Failed to load clusters: boom/)).toBeInTheDocument();
  });

  it("has a register wizard link in the header", async () => {
    renderList();
    await screen.findByText("kind-dev");
    const header = screen.getByRole("heading", { name: "Clusters" }).parentElement!;
    expect(
      within(header.parentElement!).getAllByRole("link", { name: "Register cluster" })[0],
    ).toHaveAttribute("href", "/acme/clusters/new");
  });

  it("shows resume and cancel actions only for pending clusters", async () => {
    mockControl.setClusterStatus("cl-eks-prod", "pending");
    renderList();
    const pendingRow = (await screen.findByText("eks-prod-eu")).closest("tr")!;
    expect(
      within(pendingRow).getByRole("link", { name: "Resume registration" }),
    ).toHaveAttribute("href", "/acme/clusters/new?cluster=cl-eks-prod");
    expect(
      within(pendingRow).getByRole("button", { name: "Cancel registration" }),
    ).toBeInTheDocument();

    const connectedRow = screen.getByText("kind-dev").closest("tr")!;
    expect(
      within(connectedRow).queryByRole("link", { name: "Resume registration" }),
    ).not.toBeInTheDocument();
    expect(
      within(connectedRow).queryByRole("button", { name: "Cancel registration" }),
    ).not.toBeInTheDocument();
  });

  it("cancels a pending registration after confirmation and removes the row", async () => {
    const user = userEvent.setup();
    mockControl.setClusterStatus("cl-eks-prod", "pending");
    renderList();
    const pendingRow = (await screen.findByText("eks-prod-eu")).closest("tr")!;
    await user.click(within(pendingRow).getByRole("button", { name: "Cancel registration" }));
    // The destructive action confirms via a DS modal, not window.confirm.
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel registration" }));
    await vi.waitFor(() => {
      expect(screen.queryByText("eks-prod-eu")).not.toBeInTheDocument();
    });
    expect(mockControl.getState().clusters.map((c) => c.id)).not.toContain("cl-eks-prod");
  });

  it("keeps the row when the confirmation is declined", async () => {
    const user = userEvent.setup();
    mockControl.setClusterStatus("cl-eks-prod", "pending");
    renderList();
    const pendingRow = (await screen.findByText("eks-prod-eu")).closest("tr")!;
    await user.click(within(pendingRow).getByRole("button", { name: "Cancel registration" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Keep registration" }));
    expect(screen.getByText("eks-prod-eu")).toBeInTheDocument();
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
    renderList();
    const pendingRow = (await screen.findByText("eks-prod-eu")).closest("tr")!;
    await user.click(within(pendingRow).getByRole("button", { name: "Cancel registration" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel registration" }));
    expect(await screen.findByText(/forbidden/)).toBeInTheDocument();
  });
});
