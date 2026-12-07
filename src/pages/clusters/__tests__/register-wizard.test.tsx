import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RegisterWizardPage } from "@/pages/clusters/register-wizard";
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
afterEach(() => mockServer.resetHandlers());
beforeEach(() => {
  mockTenant = "acme";
  mockControl.reset();
});
afterAll(() => mockServer.close());

function renderWizard(initialEntry = "/acme/clusters/new") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/:tenant/clusters/new" element={<RegisterWizardPage />} />
        <Route path="/:tenant/clusters/:id" element={<div>detail page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillDetails(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Name"), "kind-m1");
  await user.clear(screen.getByLabelText("Labels"));
  await user.type(screen.getByLabelText("Labels"), "env=dev, team=platform");
  await user.click(screen.getByRole("button", { name: "Create registration token" }));
}

describe("RegisterWizardPage", () => {
  it("uses the approved register header and action composition without creating a cluster", async () => {
    const user = userEvent.setup();
    const clusterCount = mockControl.getState().clusters.length;
    renderWizard();

    expect(screen.getByText("Operate / Clusters / Register")).toHaveClass(
      "page-header-breadcrumb",
    );
    const back = screen.getByRole("button", { name: "Back" });
    expect(back).toHaveClass("btn-secondary");
    expect(back.querySelector(".icon svg[aria-hidden='true'] path")).toHaveAttribute(
      "d",
      "m15 18-6-6 6-6",
    );
    expect(
      screen.getByRole("button", { name: "Create registration token" }),
    ).toHaveClass("btn-accent");

    await user.click(back);
    expect(mockControl.getState().clusters).toHaveLength(clusterCount);
  });

  it("validates the cluster name format", async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText("Name"), "Bad_Name");
    await user.click(screen.getByRole("button", { name: "Create registration token" }));
    expect(await screen.findByText(/lowercase letters, numbers, and dashes/)).toBeInTheDocument();
    expect(mockControl.getState().clusters.some((c) => c.name === "Bad_Name")).toBe(false);
  });

  it("registers the cluster under the current tenant and shows the one-time token with the Helm install command", async () => {
    const user = userEvent.setup();
    renderWizard();
    await fillDetails(user);

    const tokenEl = await screen.findByTestId("registration-token");
    expect(tokenEl.textContent).toMatch(/^inari-reg-/);
    expect(screen.getByText(/Token expires in 1[0-5]:/)).toBeInTheDocument();

    const created = mockControl.getState().clusters.find((c) => c.name === "kind-m1")!;
    expect(created.tenant).toBe("acme");
    expect(created.status).toBe("pending");
    expect(created.labels).toEqual({ env: "dev", team: "platform" });

    const command = screen.getByText(/helm install inari-agent/);
    expect(command).toBeInTheDocument();
    expect(command.textContent).toContain(`--set config.registrationToken=${tokenEl.textContent}`);
    expect(command.textContent).toContain("--set config.tenantID=acme");
    expect(command.textContent).toContain("--set config.controlPlane=");
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByText(/kubectl manifest/)).not.toBeInTheDocument();
  });

  it("waits for the agent and celebrates when the cluster comes online", async () => {
    const user = userEvent.setup();
    renderWizard();
    await fillDetails(user);
    await screen.findByTestId("registration-token");

    // agent connects before the user advances to the waiting step
    const created = mockControl.getState().clusters.find((c) => c.name === "kind-m1")!;
    mockControl.setClusterStatus(created.id, "connected");

    await user.click(screen.getByRole("button", { name: /watch for connection/ }));
    expect(await screen.findByText("Cluster is online")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open cluster detail" }),
    ).toHaveAttribute("href", `/acme/clusters/${created.id}`);
  });

  it("shows the waiting state while the cluster is pending", async () => {
    const user = userEvent.setup();
    renderWizard();
    await fillDetails(user);
    await screen.findByTestId("registration-token");
    await user.click(screen.getByRole("button", { name: /watch for connection/ }));
    expect(
      await screen.findByText("Waiting for the agent to connect…"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("status-pending")).toBeInTheDocument();
  });

  it("surfaces server errors on submit", async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText("Name"), "bad$name");
    // client-side pattern allows only after fix; force a server failure instead
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "ok-name");
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/acme/clusters", () =>
        HttpResponse.json({ message: "quota exceeded" }, { status: 403 }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Create registration token" }));
    expect(await screen.findByText("quota exceeded")).toBeInTheDocument();
  });

  it("shows plan usage and an outbound upgrade CTA on limit errors", async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText("Name"), "over-cap");
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/acme/clusters", () =>
        HttpResponse.json(
          { status: 429, detail: "cluster limit exceeded", code: "plan_limit_exceeded", limitKind: "quota", limit: "clusters", currentUsage: 2, maxAllowed: 2, requested: 1 },
          { status: 429 },
        ),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Create registration token" }));
    expect(await screen.findByText(/2 of 2 in use for clusters/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View upgrade options/i })).toHaveAttribute("href", "https://7kgroup.org");
  });

  it("resumes the waiting step from a deep link with ?cluster=", async () => {
    mockControl.setClusterStatus("cl-kind-dev", "pending");
    renderWizard("/acme/clusters/new?cluster=cl-kind-dev");
    expect(
      await screen.findByText("Waiting for the agent to connect…"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText(/Cluster "kind-dev"/)).toBeInTheDocument(),
    );
  });

  it("lets a resumed user issue a fresh token and see the install command", async () => {
    const user = userEvent.setup();
    mockControl.setClusterStatus("cl-kind-dev", "pending");
    renderWizard("/acme/clusters/new?cluster=cl-kind-dev");
    await screen.findByText("Waiting for the agent to connect…");
    await user.click(
      await screen.findByRole("button", { name: "Show install command" }),
    );
    const command = await screen.findByText(/helm install inari-agent/);
    expect(command.textContent).toContain("--set config.registrationToken=");
    expect(command.textContent).toContain("--set config.tenantID=");
    expect(
      screen.getByRole("button", { name: "Copy command" }),
    ).toBeInTheDocument();
  });

  it("shows an error instead of hanging when the resumed cluster no longer exists", async () => {
    renderWizard("/acme/clusters/new?cluster=cl-deleted");
    expect(
      await screen.findByText(/could not be restored/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start a new registration" })).toHaveAttribute(
      "href",
      "/acme/clusters/new",
    );
    expect(screen.queryByText("Restoring registration…")).not.toBeInTheDocument();
  });
});
