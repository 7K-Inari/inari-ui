import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Sidebar, SidebarNav } from "@/layout/sidebar";
import { NAV_SECTIONS } from "@/layout/nav";

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant }),
}));

vi.mock("@/api/hooks", () => ({
  useAsyncResource: () => ({ data: [], loading: false, error: null, refetch: vi.fn() }),
}));

let tenant = "acme";
let permissions = {
  canCreateOrganizations: true,
  resolution: "ready" as const,
  retryPermissions: () => undefined,
  tenants: { acme: { canViewAdoption: true } },
};
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => permissions,
}));

beforeEach(() => {
  tenant = "acme";
  permissions = {
    canCreateOrganizations: true,
    resolution: "ready",
    retryPermissions: () => undefined,
    tenants: { acme: { canViewAdoption: true } },
  };
});

describe("Sidebar", () => {
  it("adds Resources after Tenant Zones without aliasing Deploys", () => {
    const operate = NAV_SECTIONS.find((section) => section.title === "Operate");
    expect(operate?.items.map((item) => item.label)).toEqual([
      "Clusters",
      "Fleet",
      "Cloud Accounts",
      "Tenant Zones",
      "Resources",
    ]);

    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Resources" })).toHaveAttribute(
      "href",
      "/acme/resources",
    );
    expect(screen.getByRole("link", { name: "Deploys" })).toHaveAttribute(
      "href",
      "/acme/deploys",
    );
  });

  it("renders every IA section with tenant-prefixed links", () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    for (const section of NAV_SECTIONS) {
      for (const item of section.items) {
        // The responsive shell renders both a full sidebar and an icon rail.
        const links = screen.getAllByRole("link", { name: item.label });
        expect(links.length).toBeGreaterThan(0);
        for (const link of links) {
          expect(link).toHaveAttribute("href", `/acme/${item.path}`);
        }
      }
    }
  });

  it.each([
    ["/acme/resources/ri-new", "Resources", "Deploys"],
    ["/acme/deploys/ri-legacy", "Deploys", "Resources"],
  ])("marks only %s's owning route active on detail pages", (path, active, inactive) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Sidebar />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: active })).toHaveClass("active");
    expect(screen.getByRole("link", { name: inactive })).not.toHaveClass("active");
  });

  it("preserves warning and danger badges from injected navigation counts", () => {
    render(
      <MemoryRouter>
        <SidebarNav counts={{ pendingApprovals: 3, degradedClusters: 2 }} />
      </MemoryRouter>,
    );

    const approvals = screen.getByRole("link", { name: "Approvals" });
    const clusters = screen.getByRole("link", { name: "Clusters" });
    expect(within(approvals).getByText("3")).toHaveClass("badge-warning");
    expect(within(clusters).getByText("2")).toHaveClass("badge-danger");
  });

  it("shows capability-aware organization and instance adoption links", () => {
    render(
      <MemoryRouter>
        <SidebarNav counts={{ pendingApprovals: 0, degradedClusters: 0 }} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Adoption" })).toHaveAttribute("href", "/acme/adoption");
    expect(screen.getByRole("link", { name: "RICE proposals" })).toHaveAttribute("href", "/acme/rice-proposals");
    expect(screen.getByRole("link", { name: "Instance adoption" })).toHaveAttribute("href", "/platform/adoption");
    expect(screen.getByRole("link", { name: "Instance RICE proposals" })).toHaveAttribute("href", "/platform/rice-proposals");
  });

  it("hides denied organization analytics and the instance section for non-admins", () => {
    permissions = {
      ...permissions,
      canCreateOrganizations: false,
      tenants: { acme: { canViewAdoption: false } },
    };
    render(
      <MemoryRouter>
        <SidebarNav counts={{ pendingApprovals: 0, degradedClusters: 0 }} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("link", { name: "Adoption" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "RICE proposals" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Instance adoption" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Instance RICE proposals" })).not.toBeInTheDocument();
  });

  it("hides organization-scoped analytics at ALL_TENANTS while retaining instance navigation", () => {
    tenant = "all";
    render(
      <MemoryRouter>
        <SidebarNav counts={{ pendingApprovals: 0, degradedClusters: 0 }} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("link", { name: "Adoption" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "RICE proposals" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Instance adoption" })).toHaveAttribute("href", "/platform/adoption");
    expect(screen.getByRole("link", { name: "Instance RICE proposals" })).toHaveAttribute("href", "/platform/rice-proposals");
  });
});
