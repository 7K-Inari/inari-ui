import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RequireAnalytics } from "@/auth/require-analytics";
import type { PermissionsState } from "@/auth/permissions-context";

const retryPermissions = vi.fn();
let permissions: PermissionsState;

vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => permissions,
}));

beforeEach(() => {
  retryPermissions.mockClear();
  permissions = { canCreateOrganizations: false, resolution: "ready", retryPermissions };
});

function renderGuard(platform = false, capability: "read" | "draft" | "manage" = "read") {
  return render(
    <RequireAnalytics tenant="acme" platform={platform} capability={capability}>
      <span>Protected analytics</span>
    </RequireAnalytics>,
  );
}

describe("RequireAnalytics", () => {
  it("allows an explicit organization read grant", () => {
    permissions.tenants = { acme: { canViewAdoption: true } };
    renderGuard();
    expect(screen.getByText("Protected analytics")).toBeInTheDocument();
  });

  it("does not treat an unknown read projection as a denial", () => {
    renderGuard();
    expect(screen.getByText("Protected analytics")).toBeInTheDocument();
  });

  it("blocks an explicit organization denial without rendering content", () => {
    permissions.tenants = { acme: { canViewAdoption: false } };
    renderGuard();
    expect(screen.queryByText("Protected analytics")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Analytics read permission is required");
  });

  it("keeps unknown mutation capabilities unavailable without calling them denied", () => {
    renderGuard(false, "draft");
    expect(screen.queryByText("Protected analytics")).not.toBeInTheDocument();
    expect(screen.getByText(/Editing is unavailable until the capability is known/)).toBeInTheDocument();
  });

  it("requires the platform org_creator hint for instance surfaces", () => {
    const { rerender } = render(
      <RequireAnalytics tenant="all" platform><span>Protected analytics</span></RequireAnalytics>,
    );
    expect(screen.queryByText("Protected analytics")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Inari administrator permission is required");

    permissions = { ...permissions, canCreateOrganizations: true };
    rerender(<RequireAnalytics tenant="all" platform><span>Protected analytics</span></RequireAnalytics>);
    expect(screen.getByText("Protected analytics")).toBeInTheDocument();
  });

  it("renders loading rather than a premature denial", () => {
    permissions.resolution = "loading";
    renderGuard();
    expect(screen.getByRole("status", { name: "Resolving analytics permissions…" })).toBeInTheDocument();
    expect(screen.queryByText("Protected analytics")).not.toBeInTheDocument();
  });

  it("offers retry when permission resolution is unavailable", async () => {
    permissions.resolution = "unavailable";
    renderGuard();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Retry permissions" }));
    expect(retryPermissions).toHaveBeenCalledOnce();
  });

  it("asks for a specific organization instead of querying the ALL_TENANTS org API", () => {
    render(
      <RequireAnalytics tenant="all"><span>Protected analytics</span></RequireAnalytics>,
    );
    expect(screen.getByRole("heading", { name: "Select an organization" })).toBeInTheDocument();
    expect(screen.queryByText("Protected analytics")).not.toBeInTheDocument();
  });
});
