import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PolicyPacksPage } from "@/pages/settings/policies/packs";
import { policyMockControl } from "@/mocks/fixtures/m6";
import { mockServer } from "@/mocks/server";

let mockParsedToken: Record<string, unknown> | undefined = {
  organization: { acme: { name: "Acme", roles: ["admin"] } },
};
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token", parsedToken: mockParsedToken }),
}));

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  policyMockControl.reset();
});
beforeEach(() => {
  mockParsedToken = { organization: { acme: { name: "Acme", roles: ["admin"] } } };
  policyMockControl.reset();
});
afterAll(() => mockServer.close());

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/acme/settings/policies/packs"]}>
      <Routes>
        <Route path="/:tenant/settings/policies/packs" element={<PolicyPacksPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("PolicyPacksPage", () => {
  it("lists org and platform packs", async () => {
    renderPage();
    expect(screen.getByText("Govern / Settings / Policies / Packs")).toHaveClass("page-header-breadcrumb");
    expect(await screen.findByText("baseline-security")).toBeInTheDocument();
    expect(screen.getByText("platform-guardrails")).toBeInTheDocument();
  });

  it("creates a pack via the inline form", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline-security");
    await user.click(screen.getByRole("button", { name: "New pack" }));
    await user.type(screen.getByLabelText("Name"), "custom-rules");
    await user.type(screen.getByLabelText("Version"), "0.1.0");
    await user.click(screen.getByRole("button", { name: "Create pack" }));
    expect(await screen.findByText("custom-rules")).toBeInTheDocument();
  });

  it("shows a generic feature notice and upgrade CTA when packs are unavailable", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline-security");
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/acme/policy-packs", () =>
        HttpResponse.json(
          { status: 403, detail: "policy packs are unavailable", code: "plan_limit_exceeded", limitKind: "feature", limit: "policy-packs" },
          { status: 403 },
        ),
      ),
    );
    await user.click(screen.getByRole("button", { name: "New pack" }));
    await user.type(screen.getByLabelText("Name"), "custom-rules");
    await user.type(screen.getByLabelText("Version"), "0.1.0");
    await user.click(screen.getByRole("button", { name: "Create pack" }));
    expect(await screen.findByText(/policy-packs capability is not available on your current plan/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View upgrade options/i })).toHaveAttribute("href", "https://7kgroup.org");
  });

  it("assigns a pack and lists the assignment with a remove action", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline-security");
    await user.click(screen.getAllByRole("button", { name: "Assign" })[0]);
    await user.type(screen.getByLabelText("Target ID"), "cs-prod");
    await user.click(screen.getByRole("button", { name: "Assign pack" }));
    expect(await screen.findByText("clusterset/cs-prod")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(screen.queryByText("clusterset/cs-prod")).not.toBeInTheDocument();
  });

  it("hides write controls for an org viewer", async () => {
    mockParsedToken = {};
    renderPage();
    await screen.findByText("baseline-security");
    expect(screen.queryByRole("button", { name: "New pack" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assign" })).not.toBeInTheDocument();
    expect(screen.getByText(/read-only/i)).toBeInTheDocument();
  });
});
