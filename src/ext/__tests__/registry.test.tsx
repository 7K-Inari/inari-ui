import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { UiExtensionRemoteViewModel } from "@/api/extensions";
import { ExtensionCompatibilityError, ExtensionLoadError } from "@/ext/load-extension";
import { ExtensionsProvider, useExtensions, useSlots } from "@/ext/registry";
import { argocdExtension, argocdRemote } from "@/mocks/fixtures/extensions";
import { mockServer } from "@/mocks/server";

let mockToken = "t";
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: mockToken, parsedToken: undefined }),
}));

let mockTenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  mockToken = "t";
  mockTenant = "acme";
});
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

function Probe() {
  const { entries, loading, registryError, reload } = useExtensions();
  const tabs = useSlots("cluster-tab");
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="entries">{entries.map((e) => `${e.remote.name}:${e.state}`).join(",")}</span>
      <span data-testid="tabs">{tabs.map((t) => t.slot.name).join(",")}</span>
      <span data-testid="registry-error">{registryError ?? ""}</span>
      <button type="button" onClick={reload}>Retry registry</button>
    </div>
  );
}

const failingLoader = () => Promise.reject(new Error("remoteEntry fetch failed"));
const argocdLoader = () => Promise.resolve(argocdExtension);

function renderRegistry(loader = argocdLoader) {
  return render(
    <ExtensionsProvider loader={loader}>
      <Probe />
    </ExtensionsProvider>,
  );
}

describe("ExtensionsProvider", () => {
  it("loads remotes through the injected loader and exposes their slots", async () => {
    render(
      <ExtensionsProvider initialRemotes={[argocdRemote]} loader={argocdLoader}>
        <Probe />
      </ExtensionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:ready"),
    );
    expect(screen.getByTestId("tabs")).toHaveTextContent("argocd-health");
  });

  it("marks a remote failed when loading throws and keeps the shell working", async () => {
    render(
      <ExtensionsProvider initialRemotes={[argocdRemote]} loader={failingLoader}>
        <Probe />
      </ExtensionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:failed"),
    );
    expect(screen.getByTestId("tabs")).toHaveTextContent("");
  });

  it("threads the ExtensionLoadError cause (URL + status) into the failed entry", async () => {
    const entryUrl = "https://ext.example.com/remoteEntry.js";
    const failing: typeof failingLoader = () =>
      Promise.reject(
        new ExtensionLoadError(entryUrl, `Failed to fetch remoteEntry ${entryUrl}: HTTP 502 — upstream connect error`, { status: 502 }),
      );
    function ErrorProbe() {
      const { entries } = useExtensions();
      const failed = entries.find((e) => e.state === "failed");
      return (
        <div>
          <span data-testid="error">{failed?.error}</span>
          <span data-testid="error-url">{failed?.errorUrl}</span>
          <span data-testid="error-status">{failed?.errorStatus ?? ""}</span>
        </div>
      );
    }
    render(
      <ExtensionsProvider initialRemotes={[argocdRemote]} loader={failing}>
        <ErrorProbe />
      </ExtensionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("error")).toHaveTextContent("HTTP 502"),
    );
    expect(screen.getByTestId("error")).toHaveTextContent(entryUrl);
    expect(screen.getByTestId("error-url")).toHaveTextContent(entryUrl);
    expect(screen.getByTestId("error-status")).toHaveTextContent("502");
  });

  it("marks a compatibility failure incompatible and never exposes slots", async () => {
    const incompatibleLoader = () => Promise.reject(new ExtensionCompatibilityError(
      "https://ext.example.com/remoteEntry.js",
      {
        status: "incompatible",
        reason: "contract_unsupported",
        required: { hostApis: ["inari.ui.v1"], sdkRange: ">=0.1.8 <2.0.0" },
        actual: { remote: { hostApi: "inari.ui.v2", sdk: ">=0.1.8 <2.0.0" } },
      },
    ));
    render(
      <ExtensionsProvider initialRemotes={[argocdRemote]} loader={incompatibleLoader}>
        <Probe />
      </ExtensionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:incompatible"),
    );
    expect(screen.getByTestId("tabs")).toHaveTextContent("");
  });

  it("skips disabled remotes", async () => {
    const disabled: UiExtensionRemoteViewModel = { ...argocdRemote, enabled: false };
    render(
      <ExtensionsProvider initialRemotes={[disabled]} loader={argocdLoader}>
        <Probe />
      </ExtensionsProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));
    expect(screen.getByTestId("entries")).toHaveTextContent("");
  });

  it("exposes registry failure separately from a successful empty registry", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", () =>
        HttpResponse.json(
          { title: "Internal Server Error", status: 500, detail: "registry unavailable" },
          { status: 500 },
        ),
      ),
    );
    renderRegistry();
    await waitFor(() =>
      expect(screen.getByTestId("registry-error")).toHaveTextContent("registry unavailable"),
    );
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("entries")).toHaveTextContent("");
    expect(screen.getByTestId("tabs")).toHaveTextContent("");
  });

  it("keeps a successful empty registry empty without an error", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", () =>
        HttpResponse.json({ extensions: [] }),
      ),
    );
    renderRegistry();
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));
    expect(screen.getByTestId("entries")).toHaveTextContent("");
    expect(screen.getByTestId("registry-error")).toHaveTextContent("");
  });

  it("retries a failed registry request and clears the request-scoped error", async () => {
    let unavailable = true;
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", () =>
        unavailable
          ? HttpResponse.json({ detail: "registry unavailable" }, { status: 500 })
          : HttpResponse.json({ extensions: [argocdRemote] }),
      ),
    );
    renderRegistry();
    await waitFor(() =>
      expect(screen.getByTestId("registry-error")).toHaveTextContent("registry unavailable"),
    );

    unavailable = false;
    await userEvent.click(screen.getByRole("button", { name: "Retry registry" }));
    await waitFor(() =>
      expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:ready"),
    );
    expect(screen.getByTestId("registry-error")).toHaveTextContent("");
    expect(screen.getByTestId("tabs")).toHaveTextContent("argocd-health");
  });

  it("clears an old registry error on tenant/token changes", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", ({ params }) =>
        params.org === "acme"
          ? HttpResponse.json({ detail: "acme registry unavailable" }, { status: 500 })
          : HttpResponse.json({ extensions: [argocdRemote] }),
      ),
    );
    const view = renderRegistry();
    await waitFor(() =>
      expect(screen.getByTestId("registry-error")).toHaveTextContent("acme registry unavailable"),
    );

    mockTenant = "globex";
    mockToken = "new-token";
    view.rerender(
      <ExtensionsProvider loader={argocdLoader}>
        <Probe />
      </ExtensionsProvider>,
    );
    expect(screen.getByTestId("registry-error")).toHaveTextContent("");
    await waitFor(() =>
      expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:ready"),
    );
  });

  it("ignores a delayed old-request failure after a tenant/token change", async () => {
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    let releaseOld!: () => void;
    const oldGate = new Promise<void>((resolve) => { releaseOld = resolve; });
    let markReplied!: () => void;
    const replied = new Promise<void>((resolve) => { markReplied = resolve; });
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", async ({ params }) => {
        if (params.org !== "acme") return HttpResponse.json({ extensions: [argocdRemote] });
        markStarted();
        await oldGate;
        markReplied();
        return HttpResponse.json({ detail: "stale registry failure" }, { status: 500 });
      }),
    );
    const view = renderRegistry();
    await started;

    mockTenant = "globex";
    mockToken = "new-token";
    view.rerender(
      <ExtensionsProvider loader={argocdLoader}>
        <Probe />
      </ExtensionsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:ready"),
    );
    await act(async () => {
      releaseOld();
      await replied;
    });
    expect(screen.getByTestId("registry-error")).toHaveTextContent("");
    expect(screen.getByTestId("entries")).toHaveTextContent("inari-ext-argocd:ready");
  });

  it("ignores a delayed pre-reload failure after an empty retry succeeds", async () => {
    let calls = 0;
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    let releaseOld!: () => void;
    const oldGate = new Promise<void>((resolve) => { releaseOld = resolve; });
    let markReplied!: () => void;
    const replied = new Promise<void>((resolve) => { markReplied = resolve; });
    mockServer.use(
      http.get("*/api/v1/tenants/:org/extensions/ui", async () => {
        calls += 1;
        if (calls > 1) return HttpResponse.json({ extensions: [] });
        markStarted();
        await oldGate;
        markReplied();
        return HttpResponse.json({ detail: "stale pre-reload failure" }, { status: 500 });
      }),
    );
    renderRegistry();
    await started;
    await userEvent.click(screen.getByRole("button", { name: "Retry registry" }));
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));

    await act(async () => {
      releaseOld();
      await replied;
    });
    expect(screen.getByTestId("registry-error")).toHaveTextContent("");
    expect(screen.getByTestId("entries")).toHaveTextContent("");
  });
});
