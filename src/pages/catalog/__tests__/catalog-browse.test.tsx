import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { mockControl } from "@/mocks/fixtures";
import { mockServer } from "@/mocks/server";
import { CatalogBrowsePage } from "@/pages/catalog/catalog-browse";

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

function renderPage(entry?: string) {
  return render(
    <MemoryRouter initialEntries={[entry ?? `/${mockTenant}/catalog`]}>
      <Routes>
        <Route path="/:tenant/catalog" element={<CatalogBrowsePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CatalogBrowsePage", () => {
  it("lists all catalog items with source", async () => {
    renderPage();
    expect(await screen.findAllByText("PostgreSQL on AWS")).toHaveLength(2);
    expect(screen.getByText("cert-manager")).toBeInTheDocument();
    expect(screen.getByText("Keycloak Realm")).toBeInTheDocument();
    expect(screen.getAllByText("core").length).toBeGreaterThan(0);
    expect(screen.getAllByText("community").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/discovered/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/platform/i).length).toBeGreaterThan(0);
  });

  it("uses the catalog-specific compact filter and approved card hierarchy", async () => {
    const { container } = renderPage();
    await screen.findAllByText("PostgreSQL on AWS");

    expect(container.querySelector(".filter-bar")).toHaveClass("catalog-filter-bar");
    expect(container.querySelectorAll(".filter-bar-select")).toHaveLength(3);

    const titles = screen.getAllByRole("link", { name: "PostgreSQL on AWS" });
    const coreTitle = titles.find((link) => link.getAttribute("href") === "/acme/catalog/core/postgresql-aws")!;
    const card = coreTitle.closest<HTMLElement>(".catalog-card")!;
    expect(coreTitle).toHaveClass("catalog-card-title");
    expect(coreTitle).not.toHaveClass("table-link");
    expect(card.querySelector(".catalog-card-source")).toHaveTextContent("curated");
    expect(within(card).getByText("core")).toHaveClass("badge", "badge-neutral");
    expect(card.querySelector(".catalog-card-meta")).toHaveTextContent(
      "database · postgresql-aws · v1.4.0 · stable",
    );
  });

  it("keeps direct OCI deployment as a secondary tenant-scoped action", async () => {
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    const action = screen.getByRole("link", { name: "Deploy OCI chart" });
    expect(action).toHaveAttribute("href", "/acme/catalog/deploy-chart");
    expect(action).toHaveClass("btn-secondary", "btn-accent-outline");
  });

  it("filters by source", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    await user.click(screen.getByRole("button", { name: "core" }));
    await waitFor(() => {
      expect(screen.getByText("PostgreSQL on AWS")).toBeInTheDocument();
      expect(screen.queryByText("Keycloak Realm")).not.toBeInTheDocument();
      expect(screen.queryByText("cert-manager")).not.toBeInTheDocument();
    });
  });

  it("filters by free-text search (debounced)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    await user.type(screen.getByLabelText("Search catalog"), "keycloak");
    await waitFor(
      () => {
        expect(screen.getByText("Keycloak Realm")).toBeInTheDocument();
        expect(screen.queryByText("PostgreSQL on AWS")).not.toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });

  it("filters by category", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    await user.selectOptions(screen.getByLabelText("Filter by category"), "security");
    await waitFor(() => {
      expect(screen.getByText("Keycloak Realm")).toBeInTheDocument();
      expect(screen.queryByText("PostgreSQL on AWS")).not.toBeInTheDocument();
    });
  });

  it("sorts by name descending", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    await user.selectOptions(screen.getByLabelText("Sort catalog"), "name-desc");
    await waitFor(() => {
      const links = screen
        .getAllByRole("link")
        .map((l) => l.textContent)
        .filter((t) => ["PostgreSQL on AWS", "cert-manager", "Keycloak Realm", "Crossplane EKS"].includes(t ?? ""));
      expect(links[0]).toBe("PostgreSQL on AWS");
      expect(links[links.length - 1]).toBe("cert-manager");
    });
  });

  it("reflects filters in the URL and restores them on load", async () => {
    renderPage("/acme/catalog?source=core&sort=newest&view=list");
    expect(await screen.findByText("PostgreSQL on AWS")).toBeInTheDocument();
    expect(screen.queryByText("Keycloak Realm")).not.toBeInTheDocument();
    // List view renders a table.
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByLabelText("Sort catalog")).toHaveValue("newest");
  });

  it("toggles between grid and list views", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Grid view")).toHaveClass("btn-primary");
    await user.click(screen.getByLabelText("List view"));
    expect(screen.getByLabelText("List view")).toHaveClass("btn-primary");
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getAllByText("database").length).toBeGreaterThan(0);
    await user.click(screen.getByLabelText("Grid view"));
    await waitFor(() => expect(screen.queryByRole("table")).not.toBeInTheDocument());
  });

  it("clears all filters", async () => {
    const user = userEvent.setup();
    renderPage("/acme/catalog?source=community&q=postgresql");
    await screen.findByText("PostgreSQL on AWS");
    await user.click(screen.getByRole("button", { name: /Clear filters/ }));
    expect(await screen.findAllByText("PostgreSQL on AWS")).toHaveLength(2);
    expect(screen.getByText("cert-manager")).toBeInTheDocument();
  });

  it("paginates with the server next offset", async () => {
    const { http, HttpResponse } = await import("msw");
    const many = Array.from({ length: 30 }, (_, i) => ({
      id: `cat-item-${String(i).padStart(2, "0")}`,
      name: `item-${String(i).padStart(2, "0")}`,
      displayName: `Item ${String(i).padStart(2, "0")}`,
      description: "generated",
      source: "curated",
      approvalPolicy: "auto",
      createdAt: "2026-01-01T00:00:00Z",
      versions: null,
    }));
    mockServer.use(
      http.get("*/api/v1/tenants/acme/catalog", ({ request }) => {
        const url = new URL(request.url);
        const offset = Number(url.searchParams.get("offset") ?? "0");
        const limit = Number(url.searchParams.get("limit") ?? "0");
        const slice = limit > 0 ? many.slice(offset, offset + limit) : many;
        const nextOffset = offset + slice.length < many.length ? offset + slice.length : undefined;
        return HttpResponse.json({ items: slice, nextOffset });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Item 00")).toBeInTheDocument();
    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.queryByText("Item 24")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Item 24")).toBeInTheDocument();
    expect(screen.queryByText("Item 00")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("shows a category hint in the empty state when category and cluster filters combine", async () => {
    renderPage("/acme/catalog?category=bogus&cluster=cl-eks-prod");
    // Fixtures carry no discovered projections, so nothing matches.
    expect(await screen.findByText(/No catalog items match/)).toBeInTheDocument();
    expect(screen.getByText(/Discovered capabilities have no category/)).toBeInTheDocument();
  });

  it("distinguishes duplicate package names by source, trust, and canonical deep link", async () => {
    renderPage();
    const links = await screen.findAllByRole("link", { name: "PostgreSQL on AWS" });
    expect(links).toHaveLength(2);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      expect.arrayContaining([
        "/acme/catalog/community/postgresql-aws",
        "/acme/catalog/core/postgresql-aws",
      ]),
    );
    expect(screen.getAllByText("community").length).toBeGreaterThan(0);
    expect(screen.getAllByText("core").length).toBeGreaterThan(0);
    expect(screen.getByText("Unsigned — development only")).toBeInTheDocument();
    expect(screen.getByText(/v2\.0\.0/)).toBeInTheDocument();
  });

  it("shows latest version and channel per item", async () => {
    renderPage();
    await screen.findAllByText("PostgreSQL on AWS");
    expect(screen.getByText(/v1\.4\.0/)).toBeInTheDocument();
    expect(screen.getByText(/v1\.15\.0/)).toBeInTheDocument();
    expect(screen.getAllByText(/stable/).length).toBeGreaterThan(0);
  });

  it("renders versionless items with a dash instead of a broken version", async () => {
    renderPage();
    await screen.findByText("Crossplane EKS");
    expect(screen.getByLabelText("no version published")).toHaveTextContent("—");
  });

  it("renders relative metadata and source-qualified deploy actions", async () => {
    renderPage();
    const titles = await screen.findAllByRole("link", { name: "PostgreSQL on AWS" });
    const coreTitle = titles.find((link) => link.getAttribute("href") === "/acme/catalog/core/postgresql-aws")!;
    const card = coreTitle.closest<HTMLElement>(".catalog-card")!;
    expect(card).not.toBeNull();
    expect(within(card).getByText(/ago$/)).toBeInTheDocument();
    const deploy = within(card).getByRole("link", { name: "Deploy" });
    expect(deploy).toHaveAttribute(
      "href",
      "/acme/catalog/core/postgresql-aws/deploy?version=1.4.0",
    );
    expect(deploy).toHaveClass("btn-accent", "btn-sm");
  });

  it("disables deploy for versionless cards", async () => {
    renderPage();
    const title = await screen.findByText("Crossplane EKS");
    const card = title.closest<HTMLElement>(".catalog-card")!;
    expect(within(card).getByLabelText("no version published")).toHaveTextContent("—");
    expect(within(card).getByRole("button", { name: "Deploy" })).toBeDisabled();
  });

  it("retries a failed catalog request and recovers", async () => {
    const { http, HttpResponse } = await import("msw");
    let failing = true;
    mockServer.use(
      http.get("*/api/v1/tenants/acme/catalog", () =>
        failing
          ? HttpResponse.json({ message: "boom" }, { status: 500 })
          : HttpResponse.json({ items: [] }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText(/Failed to load catalog: boom/)).toBeInTheDocument();
    failing = false;
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No items match")).toBeInTheDocument();
  });
});
