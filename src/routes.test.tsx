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
});
