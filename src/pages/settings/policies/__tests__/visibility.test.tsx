import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { OrgVisibilityEntry } from "@/api/policies";
import { putVisibilityMock, policyMockControl } from "@/mocks/fixtures/m6";
import { mockServer } from "@/mocks/server";
import { VisibilityPage } from "@/pages/settings/policies/visibility";

let mockParsedToken: Record<string, unknown> | undefined = {
  organization: {
    acme: { name: "Acme", roles: ["admin"] },
    globex: { name: "Globex", roles: ["admin"] },
  },
};
let mockTenant = "acme";
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token", parsedToken: mockParsedToken }),
}));
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  policyMockControl.reset();
});
beforeEach(() => {
  mockTenant = "acme";
  mockParsedToken = {
    organization: {
      acme: { name: "Acme", roles: ["admin"] },
      globex: { name: "Globex", roles: ["admin"] },
    },
  };
  policyMockControl.reset();
});
afterAll(() => mockServer.close());

function pageElement() {
  return (
    <MemoryRouter initialEntries={[`/${mockTenant}/settings/policies/visibility`]}>
      <Routes>
        <Route path="/:tenant/settings/policies/visibility" element={<VisibilityPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function renderPage() {
  return render(pageElement());
}

async function rowFor(name: string): Promise<HTMLElement> {
  const cell = await screen.findByText(name);
  const row = cell.closest("tr");
  if (!row) throw new Error(`missing table row for ${name}`);
  return row;
}

function visibilityEntry(itemId: string): OrgVisibilityEntry {
  const entry = policyMockControl.getState().visibility.acme?.find((candidate) => candidate.itemId === itemId);
  if (!entry) throw new Error(`missing visibility entry ${itemId}`);
  return entry;
}

describe("VisibilityPage", () => {
  it("renders all four effective states without update metadata", async () => {
    renderPage();
    const publicRow = await rowFor("PostgreSQL");
    expect(within(publicRow).getByText("visible")).toBeInTheDocument();
    const orgRow = await rowFor("Redis");
    expect(within(orgRow).getByText("hidden by organization")).toBeInTheDocument();
    const platformRow = await rowFor("Platform secrets");
    expect(within(platformRow).getByText("hidden by platform")).toBeInTheDocument();
    const bothRow = await rowFor("both-hidden");
    expect(within(bothRow).getByText("hidden by organization and platform")).toBeInTheDocument();
    expect(within(bothRow).getByText(/Organization overlay and platform rules/)).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Updated" })).not.toBeInTheDocument();
    expect(screen.queryByText(/updatedBy|me@inari\.dev|pe@inari\.dev/)).not.toBeInTheDocument();
  });

  it("shows the effective-catalog empty state for empty and null items", async () => {
    mockTenant = "globex";
    const first = renderPage();
    expect(await screen.findByText("No catalog items are available.")).toBeInTheDocument();
    first.unmount();

    mockTenant = "acme";
    mockServer.use(
      http.get("*/api/v1/tenants/acme/catalog-visibility", () => HttpResponse.json({ items: null })),
    );
    renderPage();
    expect(await screen.findByText("No catalog items are available.")).toBeInTheDocument();
  });

  it("hides a public item through its source-qualified path", async () => {
    const paths: string[] = [];
    const bodies: unknown[] = [];
    mockServer.use(
      http.put("*/api/v1/tenants/acme/catalog-visibility/core/postgres-aws", async ({ request }) => {
        paths.push(new URL(request.url).pathname);
        bodies.push(await request.json());
        putVisibilityMock("acme", "core/postgres-aws", false);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    const row = await rowFor("PostgreSQL");
    await user.click(within(row).getByRole("button", { name: "Hide" }));
    expect(await within(row).findByText("hidden by organization")).toBeInTheDocument();
    expect(paths).toEqual(["/api/v1/tenants/acme/catalog-visibility/core/postgres-aws"]);
    expect(bodies).toEqual([{ visible: false }]);
    expect(visibilityEntry("core/postgres-aws").orgHidden).toBe(true);
  });

  it("shows an org-hidden item through its encoded single-segment path", async () => {
    const user = userEvent.setup();
    renderPage();
    const row = await rowFor("Redis");
    await user.click(within(row).getByRole("button", { name: "Show" }));
    expect(await within(row).findByText("visible")).toBeInTheDocument();
    await waitFor(() => expect(visibilityEntry("redis").visible).toBe(true));
    expect(visibilityEntry("redis").orgHidden).toBe(false);
  });

  it("does not offer a futile mutation for a platform-only-hidden item", async () => {
    renderPage();
    const row = await rowFor("Platform secrets");
    expect(within(row).getByText("Managed by platform")).toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Show" })).not.toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Hide" })).not.toBeInTheDocument();
  });

  it("clears only the organization overlay when both sources hide an item", async () => {
    const user = userEvent.setup();
    renderPage();
    const row = await rowFor("both-hidden");
    await user.click(within(row).getByRole("button", { name: "Show" }));
    expect(await within(row).findByText("hidden by platform")).toBeInTheDocument();
    expect(within(row).getByText("Managed by platform")).toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Show" })).not.toBeInTheDocument();
    expect(visibilityEntry("component:both-hidden")).toMatchObject({
      visible: false,
      orgHidden: false,
      platformHidden: true,
    });
  });

  it.each([
    { status: 403, detail: "tenant_admin denied" },
    { status: 404, detail: "catalog item not found" },
  ])("preserves state and re-enables the row after a $status response", async ({ status, detail }) => {
    mockServer.use(
      http.put("*/api/v1/tenants/acme/catalog-visibility/core/postgres-aws", () =>
        HttpResponse.json({ status, detail }, { status }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    const row = await rowFor("PostgreSQL");
    await user.click(within(row).getByRole("button", { name: "Hide" }));
    expect(await within(row).findByRole("alert")).toHaveTextContent(detail);
    expect(within(row).getByText("visible")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Hide" })).toBeEnabled();
    expect(visibilityEntry("core/postgres-aws").visible).toBe(true);
  });

  it("preserves state after a network failure", async () => {
    mockServer.use(
      http.put("*/api/v1/tenants/acme/catalog-visibility/core/postgres-aws", () => HttpResponse.error()),
    );
    const user = userEvent.setup();
    renderPage();
    const row = await rowFor("PostgreSQL");
    await user.click(within(row).getByRole("button", { name: "Hide" }));
    expect(await within(row).findByRole("alert")).toHaveTextContent(/Network error/);
    expect(within(row).getByText("visible")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Hide" })).toBeEnabled();
  });

  it("hides every mutation for an org viewer", async () => {
    mockParsedToken = {};
    renderPage();
    await screen.findByText("PostgreSQL");
    expect(screen.queryByRole("button", { name: "Show" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hide" })).not.toBeInTheDocument();
    expect(screen.getByText(/read-only/i)).toBeInTheDocument();
  });

  it("isolates tenant state and ignores a late acme response", async () => {
    let release: (() => void) | null = null;
    let acmeStarted = false;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(
      http.get("*/api/v1/tenants/acme/catalog-visibility", async () => {
        acmeStarted = true;
        await gate;
        return HttpResponse.json({ items: policyMockControl.getState().visibility.acme ?? [] });
      }),
    );
    const view = renderPage();
    await waitFor(() => expect(acmeStarted).toBe(true));
    mockTenant = "globex";
    view.rerender(pageElement());
    expect(await screen.findByText("No catalog items are available.")).toBeInTheDocument();
    await act(async () => { release?.(); await gate; });
    expect(screen.queryByText("PostgreSQL")).not.toBeInTheDocument();
    expect(screen.getByText("No catalog items are available.")).toBeInTheDocument();
  });
});
