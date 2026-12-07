import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CloudAccountDetailPage } from "@/pages/cloud-accounts/cloud-account-detail";
import { mockControl } from "@/mocks/fixtures";
import { m3MockControl } from "@/mocks/fixtures/m3";
import { mockServer } from "@/mocks/server";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

let mockTenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
beforeEach(() => {
  mockTenant = "acme";
  mockControl.reset();
  m3MockControl.reset();
});
afterAll(() => mockServer.close());

function renderDetail(accountId: string) {
  return render(
    <MemoryRouter initialEntries={[`/${mockTenant}/cloud-accounts/${accountId}`]}>
      <Routes>
        <Route
          path="/:tenant/cloud-accounts/:accountId"
          element={<CloudAccountDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CloudAccountDetailPage", () => {
  it("shows account fields, status and ProviderConfig for a connected account", async () => {
    renderDetail("ca-acme-prod");
    expect(await screen.findByRole("heading", { name: "123456789012" })).toBeInTheDocument();
    expect(screen.getByTestId("status-connected")).toBeInTheDocument();
    expect(screen.getAllByText("arn:aws:iam::123456789012:role/inari-platform-access").length)
      .toBeGreaterThan(0);
    expect(screen.getAllByText("inari-acme-123456789012").length).toBeGreaterThan(0);
    // The ProviderConfig card renders the manifest returned by the server.
    expect(await screen.findByTestId("provider-config-manifest")).toHaveTextContent(
      "name: aws-acme-123456789012",
    );
    expect(screen.getByTestId("provider-config-manifest")).toHaveTextContent(
      "roleARN: arn:aws:iam::123456789012:role/inari-platform-access",
    );
  });

  it("keeps the Cloud Accounts breadcrumb target at least 24px", async () => {
    renderDetail("ca-acme-prod");
    const link = await screen.findByRole("link", { name: "Cloud Accounts" });
    expect(link).toHaveAttribute("href", "/acme/cloud-accounts");
    expect(link).toHaveClass("min-h-6", "inline-flex", "items-center");
  });

  it("makes the scrollable ProviderConfig manifest keyboard focusable", async () => {
    const user = userEvent.setup();
    renderDetail("ca-acme-prod");
    const manifest = await screen.findByTestId("provider-config-manifest");
    expect(manifest).toHaveAttribute("tabindex", "0");
    await user.click(manifest);
    expect(manifest).toHaveFocus();
  });

  it("validates on demand: first attempt fails, retry connects the account", async () => {
    const user = userEvent.setup();
    renderDetail("ca-acme-sandbox");
    expect(await screen.findByTestId("status-pending_trust")).toBeInTheDocument();
    // Pending accounts have no ProviderConfig card yet.
    expect(screen.queryByText("ProviderConfig")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Validate now" }));
    expect(await screen.findByText("Validation failed")).toBeInTheDocument();
    expect(screen.getByTestId("validation-error").textContent).toContain("AssumeRole denied");

    await user.click(screen.getByRole("button", { name: "Retry validation" }));
    expect(await screen.findByText("Account connected")).toBeInTheDocument();
    // Once connected, the server-rendered ProviderConfig manifest appears.
    expect(await screen.findByTestId("provider-config-manifest")).toHaveTextContent(
      "name: aws-acme-210987654321",
    );
  });
});
