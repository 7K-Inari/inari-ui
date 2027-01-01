import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  logout: vi.fn(),
  updateToken: vi.fn().mockResolvedValue(true),
  init: vi.fn(),
  recordAuthenticationLogins: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("keycloak-js", () => ({
  // vitest v4 requires a constructable (non-arrow) implementation for mocks
  // invoked with `new`.
  default: vi.fn().mockImplementation(function () {
    return {
      init: mocks.init,
      login: mocks.login,
      logout: mocks.logout,
      updateToken: mocks.updateToken,
    };
  }),
}));

vi.mock("@/auth/login-events", () => ({
  recordAuthenticationLogins: mocks.recordAuthenticationLogins,
}));

async function renderGuarded() {
  const { AuthProvider } = await import("@/auth/auth-context");
  const { RequireAuth } = await import("@/auth/require-auth");
  return render(
    <AuthProvider>
      <RequireAuth>
        <div>secret</div>
      </RequireAuth>
    </AuthProvider>,
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.resetModules();
    sessionStorage.clear();
    mocks.login.mockClear();
    mocks.init.mockReset();
    mocks.recordAuthenticationLogins.mockClear();
  });

  it("renders children once authenticated", async () => {
    mocks.init.mockResolvedValue(true);
    await renderGuarded();
    expect(await screen.findByText("secret")).toBeInTheDocument();
  });

  it("shows an error state instead of redirecting when Keycloak is unreachable", async () => {
    mocks.init.mockRejectedValue(new Error("keycloak unreachable"));
    await renderGuarded();
    expect(await screen.findByText("Unable to sign in")).toBeInTheDocument();
    expect(screen.getByText(/keycloak unreachable/)).toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it("retries initialization from the error state", async () => {
    const user = userEvent.setup();
    mocks.init.mockRejectedValueOnce(new Error("keycloak unreachable"));
    await renderGuarded();
    await user.click(await screen.findByRole("button", { name: /try again/i }));
    await waitFor(() => expect(mocks.init).toHaveBeenCalledTimes(2));
  });

  it("falls back to interactive login when a silent org switch fails", async () => {
    sessionStorage.setItem("inari-pending-org", "globex");
    mocks.init.mockRejectedValue(new Error("login_required"));
    await renderGuarded();
    await waitFor(() =>
      expect(mocks.login).toHaveBeenCalledWith({
        scope: "openid organization:globex",
      }),
    );
  });

  it("records the fixed login event after fresh authentication", async () => {
    mocks.init.mockResolvedValue(true);
    await renderGuarded();
    expect(await screen.findByText("secret")).toBeInTheDocument();
    await waitFor(() => expect(mocks.recordAuthenticationLogins).toHaveBeenCalledOnce());
  });

  it("never records a login from the token refresh callback", async () => {
    mocks.init.mockResolvedValue(true);
    await renderGuarded();
    await waitFor(() => expect(mocks.recordAuthenticationLogins).toHaveBeenCalledOnce());
    mocks.recordAuthenticationLogins.mockClear();

    const { keycloak } = await import("@/auth/keycloak");
    keycloak.token = "refreshed-token";
    keycloak.tokenParsed = { sid: "session", auth_time: 123 };
    keycloak.onAuthRefreshSuccess?.();

    expect(mocks.recordAuthenticationLogins).not.toHaveBeenCalled();
  });

  it("shows the error state when the interactive fallback was already attempted", async () => {
    sessionStorage.setItem("inari-pending-org", "globex");
    sessionStorage.setItem("inari-org-fallback-attempted", "1");
    mocks.init.mockRejectedValue(new Error("access_denied"));
    await renderGuarded();
    expect(await screen.findByText("Unable to sign in")).toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("inari-pending-org")).toBeNull();
  });
});
