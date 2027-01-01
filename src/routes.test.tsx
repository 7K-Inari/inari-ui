import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { AppRoutes } from "@/routes";

vi.mock("@/auth/require-auth", () => ({
  RequireAuth: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/ext/host-context", () => ({
  ExtensionHostProviders: ({ children }: { children: ReactNode }) => <>{children}</>,
  useSdkSlotContext: () => ({}),
}));

vi.mock("@/ext/registry", () => ({
  ExtensionsProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/ext/slots", () => ({
  ExtensionPageHost: () => <h1>Extension</h1>,
}));

vi.mock("@/layout/header", () => ({ Header: () => null }));
vi.mock("@/layout/sidebar", () => ({ Sidebar: () => null }));

vi.mock("@/tenant/tenant-context", () => ({
  TenantProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useTenant: () => ({ tenant: "acme" }),
}));

vi.mock("@/pages/resources/resource-list", () => ({
  ResourceListPage: () => <h1>Resources list</h1>,
}));

vi.mock("@/pages/resources/resource-detail", async () => {
  const { useParams } = await import("react-router-dom");
  return {
    ResourceDetailPage: () => <h1>Resource detail {useParams().instanceId}</h1>,
  };
});

vi.mock("@/pages/overview/overview-page", () => ({
  OverviewPage: () => <h1>Overview fallback</h1>,
}));

vi.mock("@/pages/adoption/adoption-page", () => ({
  AdoptionPage: () => <h1>Organization adoption route</h1>,
}));
vi.mock("@/pages/adoption/platform-adoption-page", () => ({
  PlatformAdoptionPage: () => <h1>Platform adoption route</h1>,
}));
vi.mock("@/pages/adoption/dora-page", () => ({
  OrganizationDoraPage: () => <h1>Organization DORA route</h1>,
  PlatformDoraPage: () => <h1>Platform DORA route</h1>,
}));
vi.mock("@/pages/rice/rice-proposal-list", () => ({
  OrganizationRiceProposalListPage: () => <h1>Organization RICE list route</h1>,
  PlatformRiceProposalListPage: () => <h1>Platform RICE list route</h1>,
}));
vi.mock("@/pages/rice/rice-proposal-form", () => ({
  OrganizationRiceProposalCreatePage: () => <h1>Organization RICE create route</h1>,
  PlatformRiceProposalCreatePage: () => <h1>Platform RICE create route</h1>,
}));
vi.mock("@/pages/rice/rice-proposal-detail", () => ({
  OrganizationRiceProposalDetailPage: () => <h1>Organization RICE detail route</h1>,
  PlatformRiceProposalDetailPage: () => <h1>Platform RICE detail route</h1>,
}));

describe("AppRoutes resource IA", () => {
  it.each([
    ["/acme/resources", "Resources list"],
    ["/acme/resources/ri-new", "Resource detail ri-new"],
    ["/acme/deploys", "Resources list"],
    ["/acme/deploys/ri-legacy", "Resource detail ri-legacy"],
  ])("maps %s to %s", async (path, expected) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading")).toHaveTextContent(expected);
  });

  it("preserves the tenant catch-all redirect", async () => {
    render(
      <MemoryRouter initialEntries={["/acme/not-a-route"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading")).toHaveTextContent("Overview fallback");
  });

  it.each([
    ["/acme/adoption", "Organization adoption route"],
    ["/acme/adoption/dora?month=2026-12", "Organization DORA route"],
    ["/platform/adoption", "Platform adoption route"],
    ["/platform/adoption/dora?month=2026-12", "Platform DORA route"],
    ["/acme/rice-proposals", "Organization RICE list route"],
    ["/acme/rice-proposals/new", "Organization RICE create route"],
    ["/acme/rice-proposals/028f2b6e-42f4-8abc-9def-1234567890ab", "Organization RICE detail route"],
    ["/platform/rice-proposals", "Platform RICE list route"],
    ["/platform/rice-proposals/new", "Platform RICE create route"],
    ["/platform/rice-proposals/038f2b6e-42f4-8abc-9def-1234567890ab", "Platform RICE detail route"],
  ])("maps analytics route %s", async (path, expected) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading")).toHaveTextContent(expected);
  });
});
