import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { mockControl } from "@/mocks/fixtures";
import { mockCatalogControl } from "@/mocks/fixtures/catalog";
import { mockServer } from "@/mocks/server";
import { ResourceListPage } from "@/pages/resources/resource-list";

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
  mockCatalogControl.reset();
});
beforeEach(() => {
  mockTenant = "acme";
  mockControl.reset();
  mockCatalogControl.reset();
});
afterAll(() => mockServer.close());

function RouteLocation() {
  const location = useLocation();
  return <span data-testid="route-location">{`${location.pathname}${location.search}`}</span>;
}

function renderPage(path?: string) {
  return render(
    <MemoryRouter initialEntries={[path ?? `/${mockTenant}/deploys`]}>
      <Routes>
        <Route path="/:tenant/deploys" element={<ResourceListPage />} />
        <Route path="/:tenant/resources" element={<ResourceListPage />} />
      </Routes>
      <RouteLocation />
    </MemoryRouter>,
  );
}

describe("ResourceListPage", () => {
  it("gives Deploys a dedicated header and excludes platform resources", async () => {
    renderPage();
    expect(await screen.findByRole("link", { name: "orders-db" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Deploys" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Resources" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Platform resources" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Deploy from catalog" })).toHaveAttribute("href", "/acme/catalog");
    expect(screen.getByRole("columnheader", { name: "Updated" })).toBeInTheDocument();
    expect(screen.getByText("Deliver / Deploys")).toBeInTheDocument();
  });

  it("uses the shared Resources header and approved card surfaces", async () => {
    renderPage("/acme/resources");
    expect(await screen.findByRole("heading", { name: "Resources" })).toBeInTheDocument();
    expect(screen.getByText("Operate / Resources")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "orders-db" })).toBeInTheDocument();

    const platform = screen.getByRole("region", { name: "Platform resources" });
    expect(platform.querySelector(".platform-resources-card > .datatable")).not.toBeNull();
    expect(document.querySelector(".resources-instances-card > .datatable")).not.toBeNull();
    expect(document.querySelector(".resources-filters")).toBeInTheDocument();
  });

  it("lists tenant instances with health, status, cluster and owner team", async () => {
    renderPage();
    expect(await screen.findByText("orders-db")).toBeInTheDocument();
    expect(screen.getByText("payments-db")).toBeInTheDocument();
    expect(screen.queryByText("globex-apps")).not.toBeInTheDocument();
    // The server contract exposes the cluster ID, not a display name.
    expect(screen.getAllByText("cl-eks-prod").length).toBeGreaterThan(0);
    expect(screen.getByText("orders-team")).toBeInTheDocument();
    expect(screen.getByText("Synced")).toBeInTheDocument();
    expect(screen.getAllByText(/healthy|progressing/i).length).toBeGreaterThan(0);
  });

  it("asks for a tenant selection in the all-tenants view (server endpoints are tenant-scoped)", async () => {
    mockTenant = "all";
    renderPage();
    expect(await screen.findByText(/select a specific tenant/i)).toBeInTheDocument();
  });

  it("uses deploy-specific copy for a truly empty instances list", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/instances", () => HttpResponse.json({ instances: [] })),
    );
    renderPage();
    expect(await screen.findByText(/No deploys yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse catalog" })).toHaveAttribute("href", "/acme/catalog");
  });

  it("shows an update-available badge and same-family upgrade link", async () => {
    renderPage();
    expect(await screen.findByText(/1\.4\.0 available/)).toBeInTheDocument();
    const row = screen.getByText("orders-db").closest("tr")!;
    const upgrade = within(row).getByRole("link", { name: "Upgrade" });
    expect(upgrade).toHaveAttribute("href", "/acme/deploys/ri-orders-db");
    expect(upgrade).toHaveClass("btn-accent", "btn-sm");
  });

  it("filters by health", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("orders-db");
    await user.click(screen.getByRole("button", { name: "Progressing (1)" }));
    expect(screen.queryByText("orders-db")).not.toBeInTheDocument();
    expect(screen.getByText("payments-db")).toBeInTheDocument();
  });

  it("links instances to detail pages in either route family", async () => {
    const legacy = renderPage();
    const legacyLink = await screen.findByRole("link", { name: "orders-db" });
    expect(legacyLink).toHaveAttribute("href", "/acme/deploys/ri-orders-db");
    legacy.unmount();

    renderPage("/acme/resources");
    const canonicalLink = await screen.findByRole("link", { name: "orders-db" });
    expect(canonicalLink).toHaveAttribute("href", "/acme/resources/ri-orders-db");
    const row = canonicalLink.closest("tr")!;
    expect(within(row).getByRole("link", { name: "Upgrade" })).toHaveAttribute(
      "href",
      "/acme/resources/ri-orders-db",
    );
  });

  it("renders deployed health as a status dot plus text", async () => {
    renderPage();
    const health = await screen.findByText("healthy");
    expect(health.parentElement?.querySelector(".status-dot-live")).not.toBeNull();
    expect(health).toHaveTextContent("healthy");
  });

  it("filters by search, cluster and health with counts and functional URL updates", async () => {
    const user = userEvent.setup();
    renderPage("/acme/resources?keep=yes");
    await screen.findByText("orders-db");
    expect(screen.getByRole("button", { name: "All (2)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Healthy (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Progressing (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Degraded (0)" })).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Search resources" }), "payments");
    expect(screen.getByText("payments-db")).toBeInTheDocument();
    expect(screen.queryByText("orders-db")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Filter by cluster"), "cl-kind-dev");
    await user.click(screen.getByRole("button", { name: "Progressing (1)" }));
    expect(screen.getByText("payments-db")).toBeInTheDocument();

    await user.clear(screen.getByRole("textbox", { name: "Search resources" }));
    await user.type(screen.getByRole("textbox", { name: "Search resources" }), "orders");
    expect(await screen.findByText("No resources match this filter.")).toBeInTheDocument();
    const location = new URL(`https://example.test${screen.getByTestId("route-location").textContent}`);
    expect(location.pathname).toBe("/acme/resources");
    expect(location.searchParams.get("keep")).toBe("yes");
    expect(location.searchParams.get("q")).toBe("orders");
    expect(location.searchParams.get("cluster")).toBe("cl-kind-dev");
    expect(location.searchParams.get("health")).toBe("progressing");
  });

  it("preserves each filter when controls update in the same render batch", async () => {
    renderPage("/acme/resources?keep=yes");
    await screen.findByText("orders-db");

    act(() => {
      fireEvent.change(screen.getByRole("textbox", { name: "Search resources" }), {
        target: { value: "orders" },
      });
      fireEvent.change(screen.getByLabelText("Filter by cluster"), {
        target: { value: "cl-eks-prod" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Healthy (1)" }));
    });

    const location = new URL(`https://example.test${screen.getByTestId("route-location").textContent}`);
    expect(location.searchParams.get("keep")).toBe("yes");
    expect(location.searchParams.get("q")).toBe("orders");
    expect(location.searchParams.get("cluster")).toBe("cl-eks-prod");
    expect(location.searchParams.get("health")).toBe("healthy");
  });

  it("keeps all as literal resource search text", async () => {
    const user = userEvent.setup();
    renderPage("/acme/resources");
    await screen.findByText("orders-db");
    const search = screen.getByRole("textbox", { name: "Search resources" });

    await user.type(search, "all");

    expect(search).toHaveValue("all");
    expect(await screen.findByText("No resources match this filter.")).toBeInTheDocument();
    const location = new URL(`https://example.test${screen.getByTestId("route-location").textContent}`);
    expect(location.searchParams.get("q")).toBe("all");
  });

  it("restores resource filters from the URL", async () => {
    renderPage("/acme/resources?q=payments&cluster=cl-kind-dev&health=progressing");
    expect(await screen.findByText("payments-db")).toBeInTheDocument();
    expect(screen.queryByText("orders-db")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Search resources" })).toHaveValue("payments");
    expect(screen.getByLabelText("Filter by cluster")).toHaveValue("cl-kind-dev");
    expect(screen.getByRole("button", { name: "Progressing (1)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("keeps the populated platform section during deployed loading", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/instances", async () => {
        await new Promise((resolve) => setTimeout(resolve, 250));
        return HttpResponse.json({ instances: [] });
      }),
    );
    renderPage("/acme/resources");
    expect(screen.getByLabelText("Loading resources…")).toBeInTheDocument();
    const platform = await screen.findByRole("region", { name: "Platform resources" });
    expect(await within(platform).findByText("DNSEndpoint")).toBeInTheDocument();
  });

  it("keeps the populated platform section during deployed empty and error states", async () => {
    const { http, HttpResponse } = await import("msw");
    let failing = false;
    mockServer.use(
      http.get("*/api/v1/tenants/acme/instances", () =>
        failing
          ? HttpResponse.json({ title: "Error", status: 500, detail: "timeout" }, { status: 500 })
          : HttpResponse.json({ instances: [] }),
      ),
    );
    const first = renderPage("/acme/resources");
    expect(await screen.findByText(/No resources yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse catalog" })).toHaveAttribute(
      "href",
      "/acme/catalog",
    );
    const platform = screen.getByRole("region", { name: "Platform resources" });
    expect(await within(platform).findByText("DNSEndpoint")).toBeInTheDocument();
    first.unmount();

    failing = true;
    renderPage("/acme/resources");
    expect(await screen.findByText(/Failed to load resources: timeout/)).toBeInTheDocument();
    const errorPlatform = screen.getByRole("region", { name: "Platform resources" });
    expect(await within(errorPlatform).findByText("DNSEndpoint")).toBeInTheDocument();
  });

  it("surfaces platform resources from the tenant state repos", async () => {
    renderPage("/acme/resources");
    const section = await screen.findByRole("region", { name: "Platform resources" });
    expect(await within(section).findByText("DNSEndpoint")).toBeInTheDocument();
    expect(within(section).getByText("Tenant namespace")).toBeInTheDocument();
    expect(
      within(section).getByRole("link", { name: "external-dns addon" }),
    ).toHaveAttribute("href", "/acme/clusters");
  });

  it("labels the deployed instances section", async () => {
    renderPage();
    const section = await screen.findByRole("region", { name: "Deployed instances" });
    expect(
      await within(section).findByRole("heading", { name: "Deployed instances" }),
    ).toBeInTheDocument();
  });
});

describe("row delete", () => {
  it("deletes a resource after confirmation", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("orders-db");
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Undeploy" }));
    const { waitFor } = await import("@testing-library/react");
    await waitFor(() => expect(screen.queryByText("orders-db")).not.toBeInTheDocument());
  });

  it("keeps the resource when the confirmation is declined", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("orders-db");
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("orders-db")).toBeInTheDocument();
  });

  it("surfaces API errors", async () => {
    const user = userEvent.setup();
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.delete("*/api/v1/tenants/acme/instances/:id", () =>
        HttpResponse.json({ title: "Error", status: 500, detail: "boom" }, { status: 500 }),
      ),
    );
    renderPage();
    await screen.findByText("orders-db");
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Undeploy" }));
    expect(await screen.findByText(/boom/)).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
