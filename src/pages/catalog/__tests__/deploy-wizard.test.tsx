import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { mockControl } from "@/mocks/fixtures";
import { gitReposMockControl } from "@/mocks/fixtures/git-repos";
import { mockServer } from "@/mocks/server";
import { DeployWizardPage } from "@/pages/catalog/deploy-wizard";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  mockControl.reset();
  gitReposMockControl.reset();
});
afterAll(() => mockServer.close());

function renderWizard(path = "/acme/catalog/core/postgresql-aws/deploy?version=1.4.0") {
  return render(
    <MemoryRouter
      initialEntries={[path]}
    >
      <Routes>
        <Route path="/:tenant/catalog/:itemId/deploy" element={<DeployWizardPage />} />
        <Route path="/:tenant/catalog/:source/:name/deploy" element={<DeployWizardPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillConfigure(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByLabelText(/PostgreSQL engine version/);
  await user.type(screen.getByLabelText("Instance name"), "orders-db-2");
  await user.selectOptions(screen.getByLabelText("Target cluster"), "cl-eks-prod");
  // Touch the form so the schema defaults are captured into the submitted spec.
  const storage = screen.getByLabelText(/Storage \(Gi\)/);
  await user.clear(storage);
  await user.type(storage, "100");
}

function planFixture() {
  const now = "2026-11-15T21:42:00Z";
  return {
    id: "dp-test", orgId: "acme", orgSlug: "acme", operation: "deploy",
    source: { kind: "catalog", itemId: "core/postgresql-aws", version: "1.4.0" },
    deployment: { targetId: "rt-cl-eks-prod", targetRevision: 1, name: "orders-db-2", namespace: "default", spec: {} },
    app: { itemId: "core/postgresql-aws", version: "1.4.0", digest: "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" },
    observability: { mode: "none" }, planFingerprint: "sha256:plan", state: "submitted",
    gate: { companionRendering: false, deployedVerification: false }, appInstanceId: "dep-test", createdAt: now, updatedAt: now,
  };
}

describe("DeployWizardPage", () => {
  it("renders the schema form from the version schema and uiHints", async () => {
    renderWizard();
    const engine = await screen.findByLabelText(/PostgreSQL engine version/);
    expect(engine).toBeInTheDocument();
    expect(engine).not.toBeDisabled();
    // Schema defaults render as initial field values.
    expect(screen.getByLabelText("Instance class")).toHaveValue("db.t3.medium");
    expect(screen.queryByText(/Locked by platform policy/)).not.toBeInTheDocument();
  });

  it("blocks advancing without a name and target cluster", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByLabelText(/PostgreSQL engine version/);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText(/Instance name is required/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Configure" })).toBeInTheDocument();
  });

  it("shows the selected package version and stale source in review", async () => {
    const user = userEvent.setup();
    renderWizard();
    await fillConfigure(user);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Package version")).toBeInTheDocument();
    expect(screen.getByText("1.4.0-build.5")).toBeInTheDocument();
    expect(screen.getByText("Stale source")).toBeInTheDocument();
  });

  it("uses the approval-specific review notice and submit action", async () => {
    const user = userEvent.setup();
    renderWizard("/acme/catalog/cat-keycloak-realm/deploy");
    await screen.findByLabelText(/Display name/);
    await user.type(screen.getByLabelText("Instance name"), "production-realm");
    await user.selectOptions(screen.getByLabelText("Target cluster"), "cl-eks-prod");
    await user.type(screen.getByLabelText(/Display name/), "Production realm");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByText("Production policy: this deploy will be routed to the approvals queue.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit for approval" })).toHaveClass("btn-accent");
  });

  it("walks configure → review → submit → live status to healthy", async () => {
    const user = userEvent.setup();
    let submittedBody: unknown = null;
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/acme/deployment-plans", async ({ request }) => {
        submittedBody = await request.json();
        return HttpResponse.json(
          { plan: planFixture() },
          { status: 201 },
        );
      }),
      http.get("*/api/v1/tenants/acme/deployment-plans/dp-test", () => HttpResponse.json({ plan: planFixture() })),
      http.get("*/api/v1/tenants/acme/instances/dep-test", () =>
        HttpResponse.json({
          instance: {
            id: "ri-orders-db-2",
            orgId: "acme",
            clusterId: "cl-eks-prod",
            catalogItemId: "core/postgresql-aws",
            version: "1.4.0",
            resourceRef: { name: "orders-db-2" },
            health: "healthy",
            state: "healthy",
            statusMessage: "",
            prUrl: "https://github.com/acme/acme-inari-state/pull/101",
            createdAt: new Date().toISOString(),
          },
        }),
      ),
    );

    renderWizard();
    await fillConfigure(user);
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveClass("btn-secondary");
    expect(screen.getByRole("button", { name: "Next" })).toHaveClass("btn-accent");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByText(/orders-db-2/)).toBeInTheDocument();
    expect(screen.getByText(/eks-prod-eu/)).toBeInTheDocument();
    expect(screen.getAllByText(/1\.4\.0/).length).toBeGreaterThan(0);

    expect(screen.getByRole("button", { name: "Back" })).toHaveClass("btn-secondary");
    const submit = screen.getByRole("button", { name: "Deploy application" });
    expect(submit).toHaveClass("btn-accent");
    await user.click(submit);

    await waitFor(() => expect(submittedBody).not.toBeNull());
    const body = submittedBody as {
      source: { itemId: string; version: string };
      deployment: { targetId: string; name: string; spec: Record<string, unknown> };
    };
    expect(body.source).toMatchObject({ itemId: "core/postgresql-aws", version: "1.4.0" });
    expect(body.deployment).toMatchObject({ targetId: "rt-cl-eks-prod", name: "orders-db-2" });
    expect(body.deployment.spec.instanceClass).toBe("db.t3.medium");
    expect(body.deployment.spec.storageGi).toBe(100);

    expect(
      await screen.findByText(/Deploy healthy/, undefined, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/pull request/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: "Open pull request" }),
    ).toHaveAttribute("href", "https://github.com/acme/acme-inari-state/pull/101");
    expect(screen.getByRole("link", { name: "View resource instance" })).toHaveAttribute(
      "href",
      "/acme/resources/ri-orders-db-2",
    );
  }, 15000);

  it("preselects the default repo and submits repoId", async () => {
    const user = userEvent.setup();
    let submittedBody: unknown = null;
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/acme/deployment-plans", async ({ request }) => {
        submittedBody = await request.json();
        return HttpResponse.json(
          { plan: planFixture() },
          { status: 201 },
        );
      }),
      http.get("*/api/v1/tenants/acme/deployment-plans/dp-test", () => HttpResponse.json({ plan: planFixture() })),
      http.get("*/api/v1/tenants/acme/instances/dep-test", () =>
        HttpResponse.json({
          instance: {
            id: "ri-orders-db-2",
            orgId: "acme",
            clusterId: "cl-eks-prod",
            catalogItemId: "core/postgresql-aws",
            version: "1.4.0",
            resourceRef: { name: "orders-db-2" },
            health: "healthy",
            state: "healthy",
            statusMessage: "",
            createdAt: new Date().toISOString(),
          },
        }),
      ),
    );

    renderWizard();
    await fillConfigure(user);
    // Default repo (baseline) should be preselected.
    expect(screen.getByRole("radio", { name: /baseline/i })).toBeChecked();
    // Switch to team-beta.
    await user.click(screen.getByRole("radio", { name: /team-beta-gitops/i }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Deploy application" }));
    await waitFor(() => expect(submittedBody).not.toBeNull());
    const body = submittedBody as { deployment: { repoId?: string } };
    expect(body.deployment.repoId).toBe("repo-team-beta");
  });

  it("shows policy denial reason and remediation when OPA blocks the deploy", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByLabelText(/PostgreSQL engine version/);
    await user.type(screen.getByLabelText("Instance name"), "policy-denied");
    await user.selectOptions(screen.getByLabelText("Target cluster"), "cl-eks-prod");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Deploy application" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Blocked by platform policy");
    expect(alert).toHaveTextContent(/denied by policy inari\.storage\/max-size/);
    expect(alert).toHaveTextContent(/Remediation:/);
    expect(alert).toHaveTextContent(/Reduce spec\.storage\.size to 100Gi or less/);
    // Stays on the review step so the user can adjust the spec.
    expect(screen.getByRole("heading", { name: "Review" })).toBeInTheDocument();
  });
});
