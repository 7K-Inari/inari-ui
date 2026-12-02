import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { Sidebar, SidebarNav } from "@/layout/sidebar";
import { NAV_SECTIONS } from "@/layout/nav";

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

vi.mock("@/api/hooks", () => ({
  useAsyncResource: () => ({ data: [], loading: false, error: null, refetch: vi.fn() }),
}));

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
});
