import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { components } from "@/api/__generated__/schema";
import { m4MockControl } from "@/mocks/fixtures/m4";
import { mockServer } from "@/mocks/server";
import { ScaffoldWizardPage } from "@/pages/templates/scaffold-wizard";
import { TemplateListPage } from "@/pages/templates/template-list";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

type PlanRequest = components["schemas"]["PlanRequest"];

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  m4MockControl.reset();
});
afterAll(() => mockServer.close());

function renderList() {
  return render(
    <MemoryRouter initialEntries={["/acme/templates"]}>
      <Routes>
        <Route path="/:tenant/templates" element={<TemplateListPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderWizard() {
  return render(
    <MemoryRouter initialEntries={["/acme/templates/core/web-service/scaffold"]}>
      <Routes>
        <Route
          path="/:tenant/templates/:templateId/scaffold"
          element={<ScaffoldWizardPage />}
        />
        <Route
          path="/:tenant/templates/:source/:name/scaffold"
          element={<ScaffoldWizardPage />}
        />
        <Route
          path="/:tenant/catalog/:itemId"
          element={<p>catalog entry page</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("TemplateListPage", () => {
  it("lists golden-path templates with tags and scaffold CTA", async () => {
    renderList();
    expect(await screen.findByText("Web Service")).toBeInTheDocument();
    expect(screen.getAllByText("golden-path").length).toBeGreaterThan(0);
    expect(screen.getByText("core")).toBeInTheDocument();
    expect(screen.getByText("community")).toBeInTheDocument();
    expect(screen.getByText("Unsigned — development only")).toBeInTheDocument();
    expect(screen.getByText("Stale source")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Scaffold" })[0],
    ).toHaveAttribute("href", "/acme/templates/core/web-service/scaffold");
  });

  it("uses the approved page header and four-up desktop grid without a generic action", async () => {
    renderList();
    const cardTitle = await screen.findByText("Web Service");
    const title = screen.getByRole("heading", { name: "Templates" });
    expect(screen.getByText("Deliver / Templates")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Scaffold from template/i })).not.toBeInTheDocument();
    expect(title.closest(".space-y-6")).not.toBeNull();
    expect(cardTitle.closest(".grid")).toHaveClass(
      "sm:grid-cols-2",
      "xl:grid-cols-4",
    );
  });

  it("searches existing names, descriptions and tags case-insensitively", async () => {
    const user = userEvent.setup();
    renderList();
    await screen.findByText("Web Service");
    const search = screen.getByRole("textbox", { name: "Search templates" });

    await user.type(search, "web service");
    expect(screen.getByText("Web Service")).toBeInTheDocument();
    expect(screen.queryByText("Personal Site")).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "PERSONAL GIT");
    expect(screen.getByText("Personal Site")).toBeInTheDocument();
    expect(screen.queryByText("Web Service")).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "GOLDEN-PATH");
    expect(screen.getByText("Web Service")).toBeInTheDocument();
    expect(screen.queryByText("Personal Site")).not.toBeInTheDocument();
  });

  it("counts each template once when its wire tags contain duplicates", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/acme/templates", () =>
        HttpResponse.json({
          templates: [{
            id: "core/repeated-tags",
            name: "repeated-tags",
            displayName: "Repeated tags",
            description: "Schema-valid duplicate tag values",
            version: "1.0.0",
            tags: ["repeat", "repeat"],
          }],
        }),
      ),
    );

    renderList();

    expect(await screen.findByRole("button", { name: "repeat (1)" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getAllByText("repeat")).toHaveLength(1);
  });

  it("derives tag filters and counts and combines them with search", async () => {
    const user = userEvent.setup();
    renderList();
    await screen.findByText("Web Service");
    const all = screen.getByRole("button", { name: "All (2)" });
    const goldenPath = screen.getByRole("button", { name: "golden-path (1)" });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(goldenPath).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "service (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "personal (1)" })).toBeInTheDocument();

    await user.click(goldenPath);
    expect(goldenPath).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Web Service")).toBeInTheDocument();
    expect(screen.queryByText("Personal Site")).not.toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Search templates" }), "personal");
    expect(await screen.findByText(/No templates match the current search or filters/)).toBeInTheDocument();
    expect(screen.queryByText("Web Service")).not.toBeInTheDocument();
    expect(screen.queryByText("Personal Site")).not.toBeInTheDocument();

    await user.click(all);
    expect(screen.getByText("Personal Site")).toBeInTheDocument();
    expect(screen.queryByText("Web Service")).not.toBeInTheDocument();
  });
});

describe("ScaffoldWizardPage", () => {
  it("uses a reviewed DeploymentPlan for a deployment-capable template", async () => {
    const submittedRequests: PlanRequest[] = [];
    const now = "2026-11-15T21:42:00Z";
    const digest = "sha256:ffeeddccbbaa99887766554433221100ffeeddccbbaa99887766554433221100";
    mockServer.use(
      http.post("*/api/v1/tenants/acme/deployment-plans/preflight", async ({ request }) => {
        const body = await request.json() as PlanRequest;
        const source = { ...body.source, version: "1.4.0", digest };
        const deployment = { ...body.deployment, namespace: body.deployment.namespace || "acme--payments-api" };
        return HttpResponse.json({
          preflight: {
            plan: {
              id: "dp-template", orgId: "acme", orgSlug: "acme", operation: "deploy", state: "preflight", source, deployment,
              app: { itemId: "core/web-service", version: "1.4.0", digest },
              observability: { mode: "skip" }, planFingerprint: "sha256:template-review",
              gate: { companionRendering: false, deployedVerification: false }, createdAt: now, updatedAt: now,
              capability: {
                apiVersion: "inari.dev/v1alpha1", kind: "Observability", app: "payments-api", folder: "payments-api",
                datasources: { prometheus: "${DS_PROMETHEUS}" }, dashboards: [{ title: "Overview", uid: "payments-api-overview", file: "dashboards/overview.json" }],
                rules: [{ file: "rules/service.yaml", evaluation: "local" }], targets: ["local"], severityRouting: { critical: "platform" },
                minimumAppVersion: ">=1.3.0 <2.0.0", observabilityPack: { package: "observability-pack", versionRange: ">=0.2.0 <0.3.0" },
              },
            },
            schema: { type: "object" }, uiHints: {}, deploymentTargets: [], compatiblePacks: [], monitoringTargets: [], providers: [],
          },
        });
      }),
      http.post("*/api/v1/tenants/acme/deployment-plans", async ({ request }) => {
        const body = await request.json() as PlanRequest;
        submittedRequests.push(body);
        return HttpResponse.json({ plan: {
          id: "dp-template", orgId: "acme", orgSlug: "acme", operation: "deploy", state: "submitted",
          source: body.source, deployment: body.deployment, app: { itemId: "core/web-service", version: "1.4.0", digest },
          observability: body.observability, planFingerprint: body.planFingerprint, scaffoldRunId: "run-observability",
          gate: { companionRendering: false, deployedVerification: false }, createdAt: now, updatedAt: now,
        } });
      }),
      http.get("*/api/v1/tenants/acme/deployment-plans/dp-template", () => {
        const body = submittedRequests[0];
        return HttpResponse.json({ plan: body ? {
          id: "dp-template", orgId: "acme", orgSlug: "acme", operation: "deploy", state: "submitted",
          source: body.source, deployment: body.deployment, app: { itemId: "core/web-service", version: "1.4.0", digest },
          observability: body.observability, planFingerprint: body.planFingerprint,
          gate: { companionRendering: false, deployedVerification: false }, createdAt: now, updatedAt: now,
        } : null });
      }),
    );
    const user = userEvent.setup();
    renderWizard();
    expect(await screen.findByText("Overview")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByText("TemplateManifest.Version")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Deploy application" }));
    expect(await screen.findByText("Deployment status")).toBeInTheDocument();
    const body = submittedRequests[0];
    expect(body.source).toMatchObject({ kind: "template", version: "1.4.0", digest, displayName: "payments-api" });
    expect(body.deployment).toMatchObject({ name: "payments-api", ownerTeam: "payments-api-maintainers", namespace: "acme--payments-api" });
    expect(body.observability.mode).toBe("skip");
    expect(body.planFingerprint).toBe("sha256:template-review");
  });

  it("continues a pure scaffold when deployment-plan preflight is unavailable", async () => {
    mockServer.use(
      http.post("*/api/v1/tenants/acme/deployment-plans/preflight", () => HttpResponse.json(
        { title: "Service unavailable", status: 503, detail: "deployment plans unavailable" },
        { status: 503 },
      )),
    );
    const user = userEvent.setup();
    renderWizard();
    expect(await screen.findByText("Observability preflight unavailable")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Scaffold" })).toBeEnabled();
  });

  it("completes the scaffold flow end-to-end: repo + pipeline + catalog entry", async () => {
    const user = userEvent.setup();
    renderWizard();

    // Configure: tenant context is bound automatically.
    expect(await screen.findByText("tenant-acme")).toBeInTheDocument();
    expect(screen.getByText("core")).toBeInTheDocument();
    expect(screen.getByText("reviewed")).toBeInTheDocument();
    expect(screen.getByText(/Digest: sha256:52cc/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));

    // Review.
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByText("payments-api")).toBeInTheDocument();
    expect(screen.getByText("Package version")).toBeInTheDocument();
    expect(screen.getByText("1.4.0-build.5")).toBeInTheDocument();
    expect(screen.getByText("Stale source")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Scaffold" }));

    // Status: run completes and exposes all three outputs.
    expect(await screen.findByText("Scaffold complete", {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open repository" })).toHaveAttribute(
      "href",
      "https://github.com/acme/payments-api",
    );
    expect(screen.getByRole("link", { name: "Open pipeline" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View catalog entry" })).toHaveAttribute(
      "href",
      "/acme/catalog/discovered-payments-api",
    );
  }, 15_000);

  it("cancels a running scaffold from the status step", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByText("tenant-acme");
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Review" });
    await user.click(screen.getByRole("button", { name: "Scaffold" }));

    // While running, per-step progress and a cancel action are available.
    expect(await screen.findByLabelText("Scaffold steps")).toBeInTheDocument();
    const cancelButton = await screen.findByRole("button", { name: "Cancel run" });
    await user.click(cancelButton);

    expect(await screen.findByText("Scaffold cancelled", {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel run" })).not.toBeInTheDocument();
  }, 15_000);

  it("surfaces a retry action when the scaffold run fails", async () => {
    const user = userEvent.setup();
    m4MockControl.failScaffoldRuns();
    renderWizard();
    await screen.findByText("tenant-acme");
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Review" });
    await user.click(screen.getByRole("button", { name: "Scaffold" }));

    expect(await screen.findByText("Scaffold failed", {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByText("simulated scaffold failure")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Scaffold complete", {}, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open repository" })).toBeInTheDocument();
  }, 25_000);

  it("rejects invalid service names", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByText("tenant-acme");
    await user.type(screen.getByLabelText("Service name"), "Bad Name");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByText(/Use lowercase letters, numbers, and dashes/),
    ).toBeInTheDocument();
  });

  it("surfaces a server error when run creation is rejected (422)", async () => {
    const user = userEvent.setup();
    mockServer.use(
      http.post("*/api/v1/tenants/:org/templates/:source/:name/runs", () =>
        HttpResponse.json(
          { title: "Error", status: 422, detail: "values failed schema validation" },
          { status: 422 },
        ),
      ),
    );
    renderWizard();
    await screen.findByText("tenant-acme");
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Review" });
    await user.click(screen.getByRole("button", { name: "Scaffold" }));
    expect(
      await screen.findByText("values failed schema validation"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Scaffold" })).toBeEnabled();
  });

  it("surfaces an error when cancel fails and keeps the cancel action available", async () => {
    const user = userEvent.setup();
    mockServer.use(
      http.post("*/api/v1/tenants/:org/scaffold-runs/:runId/cancel", () =>
        HttpResponse.json(
          { title: "Error", status: 409, detail: "run already completed" },
          { status: 409 },
        ),
      ),
    );
    renderWizard();
    await screen.findByText("tenant-acme");
    await user.type(screen.getByLabelText("Service name"), "payments-api");
    await user.type(screen.getByLabelText(/Description/), "Payments API service");
    await user.type(screen.getByLabelText(/Port/), "8080");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByRole("heading", { name: "Review" });
    await user.click(screen.getByRole("button", { name: "Scaffold" }));

    const cancelButton = await screen.findByRole("button", { name: "Cancel run" });
    await user.click(cancelButton);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "run already completed",
    );
  });
});
