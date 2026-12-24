import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { UI_HOST_API_V1, UI_PLUGIN_SDK_RANGE } from "@7k-inari/ui-plugin-sdk";

import { listUiExtensions } from "@/api/extensions";
import { ExtensionsProvider } from "@/ext/registry";
import { ExtensionCompatibilityError, type ExtensionLoader } from "@/ext/load-extension";
import { m4MockControl } from "@/mocks/fixtures/m4";
import { mockServer } from "@/mocks/server";
import { ExtensionsPage } from "@/pages/extensions/extensions-page";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

let mockTenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  mockTenant = "acme";
});
afterEach(() => {
  mockServer.resetHandlers();
  m4MockControl.reset();
});
afterAll(() => mockServer.close());

// The registry must not actually fetch remoteEntry.js in tests: resolve any
// remote to a minimal valid extension module.
const stubLoader = () =>
  Promise.resolve({
    manifest: {
      name: "stub",
      version: "0.0.0",
      kind: "ui" as const,
      contracts: { ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE } },
      slots: [],
    },
    slots: [],
  });

function renderPage(loader: ExtensionLoader = stubLoader) {
  return render(
    <MemoryRouter>
      <ExtensionsProvider loader={loader}>
        <ExtensionsPage />
      </ExtensionsProvider>
    </MemoryRouter>,
  );
}

async function openInstallForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Install extension" }));
  return screen.findByRole("dialog", { name: "Install extension" });
}

async function rotateBackendIdentity(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText("Running");
  await user.click(screen.getByRole("button", {
    name: "Backend extension actions for inari-ext-argocd",
  }));
  await user.click(screen.getByRole("menuitem", { name: "Rotate identity" }));
}

describe("ExtensionsPage", () => {
  it("lists installed UI extensions with slot kinds and load state", async () => {
    renderPage();
    expect((await screen.findAllByText("inari-ext-argocd")).length).toBeGreaterThan(0);
    expect(screen.getByText("cluster-tab")).toBeInTheDocument();
    expect(screen.getAllByText("instance-action")).toHaveLength(2);
    expect(await screen.findByText("Loaded")).toBeInTheDocument();
    expect(document.querySelectorAll(".extensions-grid > .extension-card")).toHaveLength(2);
  });

  it("shows registry failure with Retry instead of a false empty state", async () => {
    const { http, HttpResponse } = await import("msw");
    let unavailable = true;
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", () =>
        unavailable
          ? HttpResponse.json({ detail: "registry unavailable" }, { status: 500 })
          : HttpResponse.json({ extensions: [{
              name: "inari-ext-argocd",
              version: "0.1.0",
              remoteEntryUrl: "/extensions/inari-ext-argocd/remoteEntry.js",
              contracts: { ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE } },
              slots: [],
              enabled: true,
            }] }),
      ),
    );
    const user = userEvent.setup();
    renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("registry unavailable");
    expect(screen.queryByText("No UI extensions installed.")).not.toBeInTheDocument();

    unavailable = false;
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect((await screen.findAllByText("inari-ext-argocd")).length).toBeGreaterThan(0);
    expect(screen.queryByText(/registry unavailable/)).not.toBeInTheDocument();
  });

  it("preserves a real empty registry state without an error alert", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", () =>
        HttpResponse.json({ extensions: [] }),
      ),
    );
    renderPage();
    expect(await screen.findByText("No UI extensions installed.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("focuses the registration modal without mutations on repeated open/close", async () => {
    const { http, HttpResponse } = await import("msw");
    let mutationCalls = 0;
    const unexpectedMutation = () => {
      mutationCalls += 1;
      return HttpResponse.json({ message: "unexpected mutation" }, { status: 500 });
    };
    mockServer.use(
      http.post("*/api/v1/tenants/:org/extensions/ui", unexpectedMutation),
      http.delete("*/api/v1/tenants/:org/extensions/ui/:name", unexpectedMutation),
      http.post("*/api/v1/tenants/:org/extensions/:id/identity/rotate", unexpectedMutation),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    expect(screen.getByText("Govern / Extensions").closest(".page-header-breadcrumb")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Back to overview" })).toHaveAttribute(
      "href",
      "/acme/overview",
    );
    const install = screen.getByRole("button", { name: "Install extension" });
    expect(install).toHaveClass("btn-glow-accent");

    const dialog = await openInstallForm(user);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await openInstallForm(user);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(screen.getAllByText("inari-ext-argocd").length).toBeGreaterThan(0);
    expect(mutationCalls).toBe(0);
  });

  it("shows incompatible requirements and typed backend degraded reason", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions", () =>
        HttpResponse.json({
          extensions: [{
            id: "ext-degraded",
            name: "degraded-ext",
            version: "1.0.0",
            kind: "backend",
            endpoint: "https://ext.example.com",
            checksum: "sha256:abc",
            state: "degraded",
            degradedReason: "contract_unsupported",
            degradedDetail: "plugin reports inari.plugin.v2",
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          }],
        }),
      ),
    );
    const incompatibleLoader: ExtensionLoader = () => Promise.reject(new ExtensionCompatibilityError(
      "https://ext.example.com/remoteEntry.js",
      {
        status: "incompatible",
        reason: "contract_unsupported",
        required: { hostApis: ["inari.ui.v1"], sdkRange: ">=0.1.8 <2.0.0" },
        actual: { remote: { hostApi: "inari.ui.v2", sdk: ">=2.0.0" } },
      },
    ));
    renderPage(incompatibleLoader);
    expect(await screen.findByText("Incompatible")).toBeInTheDocument();
    expect(screen.getAllByText(/inari.ui.v1/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/>=0.1.8 <2.0.0/).length).toBeGreaterThan(0);
    expect(screen.getByText("contract_unsupported")).toBeInTheDocument();
    expect(screen.getByText(/plugin reports inari.plugin.v2/)).toBeInTheDocument();
  });

  it("lists backend extensions with running state and version", async () => {
    renderPage();
    expect(await screen.findByText("Backend extensions")).toBeInTheDocument();
    expect(await screen.findByText("Running")).toBeInTheDocument();
    expect(screen.getByText("0.1.0")).toBeInTheDocument();
  });

  it("adds a remote via the form", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/extensions/cost-ext/remoteEntry.js", () =>
        new HttpResponse("// remoteEntry", { status: 200 }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    await openInstallForm(user);
    await user.type(screen.getByLabelText("Name"), "cost-ext");
    await user.type(
      screen.getByLabelText("remoteEntry URL / OCI reference"),
      "/extensions/cost-ext/remoteEntry.js",
    );
    await user.click(screen.getByRole("button", { name: "Add remote" }));
    expect((await screen.findAllByText("cost-ext")).length).toBeGreaterThan(0);
    const added = (await listUiExtensions("test-token", "acme")).find(
      (remote) => remote.name === "cost-ext",
    );
    expect(added?.contracts).toEqual({
      ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE },
    });
  });

  it("keeps the install modal open while registration is submitting", async () => {
    const { http, HttpResponse } = await import("msw");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(
      http.get("*/extensions/slow-ext/remoteEntry.js", async () => {
        await gate;
        return new HttpResponse("// remoteEntry", { status: 200 });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    const dialog = await openInstallForm(user);
    await user.type(screen.getByLabelText("Name"), "slow-ext");
    await user.type(
      screen.getByLabelText("remoteEntry URL / OCI reference"),
      "/extensions/slow-ext/remoteEntry.js",
    );
    await user.click(screen.getByRole("button", { name: "Add remote" }));
    expect(await screen.findByRole("button", { name: "Adding…" })).toBeDisabled();

    try {
      await user.keyboard("{Escape}");
      expect(dialog).toBeInTheDocument();
      await user.click(dialog.parentElement!);
      expect(dialog).toBeInTheDocument();
    } finally {
      release();
    }

    expect((await screen.findAllByText("slow-ext")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("dialog", { name: "Install extension" })).not.toBeInTheDocument();
  });

  it("surfaces server validation errors when adding a remote", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/x.js", () => new HttpResponse("// remoteEntry", { status: 200 })),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    await openInstallForm(user);
    await user.type(screen.getByLabelText("Name"), "Bad Name");
    await user.type(screen.getByLabelText("remoteEntry URL / OCI reference"), "/x.js");
    await user.click(screen.getByRole("button", { name: "Add remote" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "name must be lowercase alphanumeric with dashes",
    );
  });

  it("rejects registration when the remoteEntry URL is unreachable (HTTP 502)", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/extensions/dead-ext/remoteEntry.js", () =>
        HttpResponse.json(
          {
            title: "Bad Gateway",
            status: 502,
            detail: "upstream connect error or disconnect/reset before headers",
          },
          { status: 502 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    await openInstallForm(user);
    await user.type(screen.getByLabelText("Name"), "dead-ext");
    await user.type(
      screen.getByLabelText("remoteEntry URL / OCI reference"),
      "/extensions/dead-ext/remoteEntry.js",
    );
    await user.click(screen.getByRole("button", { name: "Add remote" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("HTTP 502");
    expect(alert).toHaveTextContent("upstream connect error");
    expect(alert).toHaveTextContent("/extensions/dead-ext/remoteEntry.js");
    // The registration was rejected before hitting the API: no new remote.
    expect(screen.queryByText("dead-ext")).not.toBeInTheDocument();
  });

  it("rejects registration when the remoteEntry host does not answer", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/extensions/down-ext/remoteEntry.js", () => HttpResponse.error()),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    await openInstallForm(user);
    await user.type(screen.getByLabelText("Name"), "down-ext");
    await user.type(
      screen.getByLabelText("remoteEntry URL / OCI reference"),
      "/extensions/down-ext/remoteEntry.js",
    );
    await user.click(screen.getByRole("button", { name: "Add remote" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed to fetch remoteEntry");
    expect(alert).toHaveTextContent("/extensions/down-ext/remoteEntry.js");
    expect(screen.queryByText("down-ext")).not.toBeInTheDocument();
  });

  it("rejects a dead bare-relative remoteEntry URL (no leading slash)", async () => {
    const { http, HttpResponse } = await import("msw");
    // "extensions/dead-rel/remoteEntry.js" resolves against API_BASE_URL
    // ("/api/v1") to "/api/extensions/dead-rel/remoteEntry.js".
    mockServer.use(
      http.get("*/api/extensions/dead-rel/remoteEntry.js", () => HttpResponse.error()),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    await openInstallForm(user);
    await user.type(screen.getByLabelText("Name"), "dead-rel");
    await user.type(
      screen.getByLabelText("remoteEntry URL / OCI reference"),
      "extensions/dead-rel/remoteEntry.js",
    );
    await user.click(screen.getByRole("button", { name: "Add remote" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed to fetch remoteEntry");
    expect(screen.queryByText("dead-rel")).not.toBeInTheDocument();
  });

  it("rotates a backend extension identity and shows the one-time secret", async () => {
    const user = userEvent.setup();
    renderPage();
    await rotateBackendIdentity(user);
    const statuses = await screen.findAllByRole("status");
    expect(statuses.some((el) => el.textContent?.includes("mock-one-time-secret"))).toBe(true);
  });

  it("hides a rotated identity secret when the tenant changes", async () => {
    const user = userEvent.setup();
    const view = renderPage();
    await rotateBackendIdentity(user);
    expect(await screen.findByText(/mock-one-time-secret/)).toBeInTheDocument();

    mockTenant = "globex";
    view.rerender(
      <MemoryRouter>
        <ExtensionsProvider loader={stubLoader}>
          <ExtensionsPage />
        </ExtensionsProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByText(/mock-one-time-secret/)).not.toBeInTheDocument();

    mockTenant = "acme";
    view.rerender(
      <MemoryRouter>
        <ExtensionsProvider loader={stubLoader}>
          <ExtensionsPage />
        </ExtensionsProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByText(/mock-one-time-secret/)).not.toBeInTheDocument();
  });

  it("surfaces an error when identity rotation fails", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/:org/extensions/:id/identity/rotate", () =>
        HttpResponse.json(
          { title: "Conflict", status: 409, detail: "rotation already in progress" },
          { status: 409 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await rotateBackendIdentity(user);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("rotation already in progress");
    expect(
      screen.queryAllByRole("status").some((el) => el.textContent?.includes("secret")),
    ).toBe(false);
    // The error belongs to the backend extensions card, not the UI card.
    const backendCard = screen
      .getByText("Backend extensions")
      .closest("div")!.parentElement!;
    expect(backendCard).toContainElement(alert);
  });

  it("clears the previous secret when a subsequent rotation fails", async () => {
    const user = userEvent.setup();
    renderPage();
    await rotateBackendIdentity(user);
    const statuses = await screen.findAllByRole("status");
    expect(statuses.some((el) => el.textContent?.includes("mock-one-time-secret"))).toBe(true);

    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/:org/extensions/:id/identity/rotate", () =>
        HttpResponse.json(
          { title: "Conflict", status: 409, detail: "rotation already in progress" },
          { status: 409 },
        ),
      ),
    );
    await rotateBackendIdentity(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "rotation already in progress",
    );
    // The stale (now-invalid) secret must not remain on screen.
    expect(
      screen.queryAllByRole("status").some((el) => el.textContent?.includes("secret")),
    ).toBe(false);
    expect(screen.queryByText(/mock-one-time-secret/)).not.toBeInTheDocument();
  });

  it("removes an installed extension", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("inari-ext-argocd");
    await user.click(screen.getByRole("button", {
      name: "UI extension actions for inari-ext-argocd",
    }));
    await user.click(screen.getByRole("menuitem", { name: "Remove" }));
    await screen.findByText(/No UI extensions installed/);
    // Only the backend extensions table still references the name.
    expect(screen.queryAllByText("inari-ext-argocd")).toHaveLength(1);
  });
});
