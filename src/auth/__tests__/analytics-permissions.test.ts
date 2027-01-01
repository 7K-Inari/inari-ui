import { describe, expect, it } from "vitest";

import { analyticsPermissionsFor } from "@/auth/analytics-permissions";
import type { PermissionsState } from "@/auth/permissions-context";

const base: PermissionsState = {
  canCreateOrganizations: false,
  resolution: "ready",
  retryPermissions: () => undefined,
};

describe("analyticsPermissionsFor", () => {
  it("uses only the selected organization's semantic capability hints", () => {
    expect(analyticsPermissionsFor({
      ...base,
      tenants: {
        acme: { canViewAdoption: true, canDraftRice: true, canManageRice: false },
        globex: { canViewAdoption: false, canDraftRice: false, canManageRice: true },
      },
    }, "acme")).toEqual({ read: true, draft: true, manage: false });
  });

  it("does not infer capabilities from role names, another org, or ALL_TENANTS", () => {
    const permissions = {
      ...base,
      roles: { acme: ["admin"] },
      tenants: { globex: { canViewAdoption: true, canDraftRice: true, canManageRice: true } },
    };
    expect(analyticsPermissionsFor(permissions, "acme")).toEqual({});
    expect(analyticsPermissionsFor(permissions, "all")).toEqual({});
  });
});
