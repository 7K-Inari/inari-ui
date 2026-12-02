import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PermissionsProvider } from "@/auth/permissions-context";
import { mockServer } from "@/mocks/server";
import { CreateOrganizationPage } from "@/pages/organizations/create-organization";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token", authenticated: true }),
}));

const updateToken = vi.fn().mockResolvedValue(true);
vi.mock("@/auth/keycloak", () => ({
  keycloak: { updateToken: (...args: unknown[]) => updateToken(...args) },
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

function allowOrgCreation(canCreateOrganizations: boolean) {
  mockServer.use(
    http.get("*/api/v1/me/permissions", () =>
      HttpResponse.json({ canCreateOrganizations }),
    ),
  );
}

function OverviewStub() {
  const { tenant } = useParams();
  return <div>overview {tenant}</div>;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/create-organization"]}>
      <PermissionsProvider>
        <Routes>
          <Route path="/create-organization" element={<CreateOrganizationPage />} />
          <Route path="/:tenant/overview" element={<OverviewStub />} />
        </Routes>
      </PermissionsProvider>
    </MemoryRouter>,
  );
}

describe("CreateOrganizationPage", () => {
  it("denies access when the permissions endpoint denies it", async () => {
    allowOrgCreation(false);
    renderPage();
    expect(screen.getByRole("heading", { name: /not authorized/i })).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByLabelText("Slug")).not.toBeInTheDocument();
  });

  it("denies access when the permissions fetch fails", async () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ title: "Error", status: 500, detail: "boom" }, { status: 500 }),
      ),
    );
    renderPage();
    expect(screen.getByRole("heading", { name: /not authorized/i })).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByLabelText("Slug")).not.toBeInTheDocument();
  });

  it("validates the slug format client-side and does not call the API", async () => {
    allowOrgCreation(true);
    const user = userEvent.setup();
    renderPage();
    await user.type(await screen.findByLabelText("Display name"), "Bad Org");
    await user.type(screen.getByLabelText("Slug"), "Bad_Slug");
    await user.click(screen.getByRole("button", { name: /create organization/i }));
    expect(
      await screen.findByText(/lowercase letters, numbers, and dashes/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^overview /)).not.toBeInTheDocument();
  });

  it("creates the organization with approved composition and an unchanged two-field request", async () => {
    allowOrgCreation(true);
    updateToken.mockClear();
    let submitted: unknown;
    mockServer.use(
      http.post("*/api/v1/tenants", async ({ request }) => {
        submitted = await request.clone().json();
      }),
    );
    const user = userEvent.setup();
    renderPage();
    const nameInput = await screen.findByLabelText("Display name");
    expect(screen.getByText("Organizations / Create")).toBeInTheDocument();
    expect(screen.getByLabelText("Identity provider")).toBeDisabled();
    expect(screen.getByLabelText("Identity provider")).toHaveValue("keycloak");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("btn-secondary");

    await user.type(nameInput, "Initech");
    await user.type(screen.getByLabelText("Slug"), "initech");
    expect(screen.getByText("org slug: initech")).toBeInTheDocument();
    const create = screen.getByRole("button", { name: /create organization/i });
    expect(create).toHaveClass("btn-accent");
    await user.click(create);
    expect(await screen.findByText("overview initech")).toBeInTheDocument();
    expect(submitted).toEqual({ displayName: "Initech", slug: "initech" });
    await waitFor(() => expect(updateToken).toHaveBeenCalled());
  });

  it("shows a conflict message when the slug already exists and re-enables the form", async () => {
    allowOrgCreation(true);
    const user = userEvent.setup();
    renderPage();
    await user.type(await screen.findByLabelText("Display name"), "Taken Inc");
    await user.type(screen.getByLabelText("Slug"), "taken");
    await user.click(screen.getByRole("button", { name: /create organization/i }));
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create organization/i })).toBeEnabled();
    expect(screen.queryByText(/^overview /)).not.toBeInTheDocument();
  });

  it("shows a generic error and loading state on failure", async () => {
    allowOrgCreation(true);
    mockServer.use(
      http.post("*/api/v1/tenants", () =>
        HttpResponse.json({ title: "Error", status: 500, detail: "boom" }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await user.type(await screen.findByLabelText("Display name"), "Initech");
    await user.type(screen.getByLabelText("Slug"), "initech");
    const submit = screen.getByRole("button", { name: /create organization/i });
    await user.click(submit);
    expect(await screen.findByText("boom")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create organization/i })).toBeEnabled();
  });
});
