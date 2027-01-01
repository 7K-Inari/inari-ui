import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PermissionsProvider, usePermissions } from "@/auth/permissions-context";
import { mockServer } from "@/mocks/server";

let mockToken: string | undefined = "test-token";
let mockAuthenticated = true;
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: mockToken, authenticated: mockAuthenticated }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  mockToken = "test-token";
  mockAuthenticated = true;
});
afterAll(() => mockServer.close());

function Probe() {
  const { canCreateOrganizations } = usePermissions();
  return <span data-testid="can-create">{String(canCreateOrganizations)}</span>;
}

function renderProvider() {
  return render(
    <PermissionsProvider>
      <Probe />
    </PermissionsProvider>,
  );
}

describe("PermissionsProvider", () => {
  it("defaults to canCreateOrganizations=false before the fetch resolves", () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ canCreateOrganizations: true }),
      ),
    );
    renderProvider();
    expect(screen.getByTestId("can-create")).toHaveTextContent("false");
  });

  it("exposes canCreateOrganizations=true when the endpoint allows it", async () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ canCreateOrganizations: true }),
      ),
    );
    renderProvider();
    await waitFor(() =>
      expect(screen.getByTestId("can-create")).toHaveTextContent("true"),
    );
  });

  it("stays false when the endpoint denies it", async () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ canCreateOrganizations: false }),
      ),
    );
    renderProvider();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByTestId("can-create")).toHaveTextContent("false");
  });

  it("stays false when the fetch fails", async () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ title: "Error", status: 500, detail: "boom" }, { status: 500 }),
      ),
    );
    renderProvider();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByTestId("can-create")).toHaveTextContent("false");
  });

  it("stays false when the response shape is unexpected", async () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () => HttpResponse.json({})),
    );
    renderProvider();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByTestId("can-create")).toHaveTextContent("false");
  });

  it("refetches permissions when the token changes (token refresh)", async () => {
    let allowed = false;
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ canCreateOrganizations: allowed }),
      ),
    );
    const { rerender } = render(
      <PermissionsProvider>
        <Probe />
      </PermissionsProvider>,
    );
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByTestId("can-create")).toHaveTextContent("false");

    allowed = true;
    mockToken = "refreshed-token";
    rerender(
      <PermissionsProvider>
        <Probe />
      </PermissionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("can-create")).toHaveTextContent("true"),
    );
  });

  it("resets to the conservative default on logout", async () => {
    mockServer.use(
      http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ canCreateOrganizations: true }),
      ),
    );
    const { rerender } = render(
      <PermissionsProvider>
        <Probe />
      </PermissionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("can-create")).toHaveTextContent("true"),
    );

    mockAuthenticated = false;
    mockToken = undefined;
    rerender(
      <PermissionsProvider>
        <Probe />
      </PermissionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("can-create")).toHaveTextContent("false"),
    );
  });

  describe("per-tenant projection seam", () => {
    function TenantProbe() {
      const permissions = usePermissions();
      return (
        <span data-testid="tenant-flags">
          {JSON.stringify(permissions.tenants ?? null)}
        </span>
      );
    }

    it("parses a well-formed tenants projection when present", async () => {
      mockServer.use(
        http.get("*/api/v1/me/permissions", () =>
          HttpResponse.json({
            canCreateOrganizations: false,
            tenants: { acme: { canDecideApprovals: true, canRegisterClusters: false } },
          }),
        ),
      );
      render(
        <PermissionsProvider>
          <TenantProbe />
        </PermissionsProvider>,
      );
      await waitFor(() =>
        expect(screen.getByTestId("tenant-flags")).toHaveTextContent(
          '{"acme":{"canDecideApprovals":true,"canRegisterClusters":false}}',
        ),
      );
    });

    it("drops malformed tenant entries and non-boolean flags", async () => {
      mockServer.use(
        http.get("*/api/v1/me/permissions", () =>
          HttpResponse.json({
            canCreateOrganizations: false,
            tenants: { acme: "nope", globex: { canDeploy: "yes", canDecideApprovals: true } },
          }),
        ),
      );
      render(
        <PermissionsProvider>
          <TenantProbe />
        </PermissionsProvider>,
      );
      await waitFor(() =>
        expect(screen.getByTestId("tenant-flags")).toHaveTextContent(
          '{"globex":{"canDecideApprovals":true}}',
        ),
      );
    });

    it("leaves tenants absent when the server does not project it", async () => {
      mockServer.use(
        http.get("*/api/v1/me/permissions", () =>
          HttpResponse.json({ canCreateOrganizations: true }),
        ),
      );
      render(
        <PermissionsProvider>
          <TenantProbe />
        </PermissionsProvider>,
      );
      await waitFor(() =>
        expect(screen.getByTestId("tenant-flags")).toHaveTextContent("null"),
      );
    });
  });

  describe("resolution lifecycle", () => {
    function ResolutionProbe() {
      const { resolution, retryPermissions } = usePermissions();
      return (
        <>
          <span data-testid="resolution">{resolution}</span>
          <button type="button" onClick={retryPermissions}>Retry permissions</button>
        </>
      );
    }

    it("starts loading and resolves ready without treating loading as denial", async () => {
      mockServer.use(http.get("*/api/v1/me/permissions", () =>
        HttpResponse.json({ canCreateOrganizations: true }),
      ));
      render(
        <PermissionsProvider><ResolutionProbe /></PermissionsProvider>,
      );
      expect(screen.getByTestId("resolution")).toHaveTextContent("loading");
      await waitFor(() => expect(screen.getByTestId("resolution")).toHaveTextContent("ready"));
    });

    it("distinguishes unavailable hints and retries them explicitly", async () => {
      let available = false;
      mockServer.use(http.get("*/api/v1/me/permissions", () => {
        if (!available) {
          return HttpResponse.json({ detail: "permission service unavailable" }, { status: 503 });
        }
        return HttpResponse.json({ canCreateOrganizations: true });
      }));
      render(
        <PermissionsProvider><ResolutionProbe /></PermissionsProvider>,
      );
      await waitFor(() => expect(screen.getByTestId("resolution")).toHaveTextContent("unavailable"));
      available = true;
      screen.getByRole("button", { name: "Retry permissions" }).click();
      await waitFor(() => expect(screen.getByTestId("resolution")).toHaveTextContent("ready"));
    });
  });
});
