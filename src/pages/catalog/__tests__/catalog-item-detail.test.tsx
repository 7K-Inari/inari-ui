import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { mockControl } from "@/mocks/fixtures";
import { mockServer } from "@/mocks/server";
import { CatalogItemDetailPage } from "@/pages/catalog/catalog-item-detail";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  mockControl.reset();
});
afterAll(() => mockServer.close());

function renderPage(itemId = "core/postgresql-aws") {
  return render(
    <MemoryRouter initialEntries={[`/acme/catalog/${itemId}`]}>
      <Routes>
        <Route path="/:tenant/catalog/:itemId" element={<CatalogItemDetailPage />} />
        <Route path="/:tenant/catalog/:source/:name" element={<CatalogItemDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CatalogItemDetailPage", () => {
  it("groups schema and versions into accessible tabs without unsupported panels", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole("heading", { name: "PostgreSQL on AWS" })).toBeInTheDocument();
    expect(screen.getByText(/Managed PostgreSQL via Crossplane RDS/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Versions" })).toHaveAttribute("aria-selected", "false");
    expect(screen.queryByRole("tab", { name: /Instances/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Capability matrix/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Version")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/PostgreSQL engine version/)).toBeInTheDocument();
    expect(screen.getByText(/Schema preview/)).toBeInTheDocument();
    expect(screen.getByText("core")).toBeInTheDocument();
    expect(screen.getByText("reviewed")).toBeInTheDocument();
    expect(screen.getByTestId("artifact-digest")).toHaveTextContent("sha256:52cc");
    expect(screen.queryByText(/Approval required/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Versions" }));
    expect(screen.getByLabelText("Version")).toHaveValue("1.4.0");
    expect(screen.getAllByText("1.3.0").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText(/PostgreSQL engine version/)).not.toBeInTheDocument();
  });

  it("marks an unsigned experimental source as development-only", async () => {
    renderPage("community/postgresql-aws");
    expect(await screen.findByRole("heading", { name: "PostgreSQL on AWS" })).toBeInTheDocument();
    expect(screen.getByText("community")).toBeInTheDocument();
    expect(screen.getByText("experimental")).toBeInTheDocument();
    expect(screen.getByText("Unsigned — development only")).toBeInTheDocument();
  });

  it("keeps the accent deploy CTA and pinned version across keyboard tab navigation", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("heading", { name: "PostgreSQL on AWS" });
    const cta = screen.getByRole("link", { name: "Deploy" });
    expect(cta).toHaveClass("btn-accent");

    const overview = screen.getByRole("tab", { name: "Overview" });
    const versions = screen.getByRole("tab", { name: "Versions" });
    await user.click(versions);
    await user.selectOptions(screen.getByLabelText("Version"), "1.3.0");
    expect(cta).toHaveAttribute(
      "href",
      "/acme/catalog/core/postgresql-aws/deploy?version=1.3.0",
    );

    await user.click(overview);
    expect(screen.getByLabelText(/PostgreSQL engine version/)).toBeDisabled();
    await user.click(versions);
    expect(screen.getByLabelText("Version")).toHaveValue("1.3.0");

    versions.focus();
    await user.keyboard("{ArrowLeft}");
    expect(overview).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{End}");
    expect(versions).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}");
    expect(overview).toHaveAttribute("aria-selected", "true");
  });

  it("schema preview is read-only", async () => {
    renderPage();
    const field = await screen.findByLabelText(/PostgreSQL engine version/);
    expect(field).toBeDisabled();
  });

  it("shows approval requirement for platform items", async () => {
    renderPage("cat-keycloak-realm");
    expect(await screen.findByText(/Approval required/)).toBeInTheDocument();
  });

  it("uses the accent style for a disabled versionless deploy action", async () => {
    renderPage("cat-crossplane-eks");
    expect(await screen.findByRole("heading", { name: "Crossplane EKS" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deploy" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Deploy" })).toHaveClass("btn-accent");
  });

  it("shows a not-found message for unknown items", async () => {
    renderPage("cat-nope");
    expect(await screen.findByText(/Catalog item not found/)).toBeInTheDocument();
  });
});
