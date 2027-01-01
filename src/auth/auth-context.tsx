import * as React from "react";

import { handleAuthInitFailure, initKeycloak, keycloak, stopTokenRefresh } from "@/auth/keycloak";
import { recordAuthenticationLogins } from "@/auth/login-events";
import { clearExtensionSessions } from "@/ext/sso-session";

export interface AuthState {
  initialized: boolean;
  authenticated: boolean;
  error: Error | null;
  token: string | undefined;
  parsedToken: Record<string, unknown> | undefined;
  login: () => void;
  logout: () => void;
  retry: () => void;
}

const AuthContext = React.createContext<AuthState | null>(null);

// Dev-only auth bypass for local smoke testing without a Keycloak instance.
// Enable with VITE_MOCK_AUTH=true (never honored in production builds).
const MOCK_AUTH = import.meta.env.DEV && import.meta.env.VITE_MOCK_AUTH === "true";
const MOCK_TOKEN: Record<string, unknown> = {
  name: "Dev User",
  preferred_username: "dev",
  organization: {
    acme: { name: "Acme", role: "admin" },
    globex: { name: "Globex", role: "admin" },
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [initialized, setInitialized] = React.useState(MOCK_AUTH);
  const [authenticated, setAuthenticated] = React.useState(MOCK_AUTH);
  const [error, setError] = React.useState<Error | null>(null);
  const [token, setToken] = React.useState<string | undefined>(
    MOCK_AUTH ? "mock-dev-token" : undefined,
  );
  const [parsedToken, setParsedToken] = React.useState<
    Record<string, unknown> | undefined
  >(MOCK_AUTH ? MOCK_TOKEN : undefined);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    if (MOCK_AUTH) return;
    let cancelled = false;
    let redirectingForOrgSwitch = false;
    initKeycloak()
      .then((auth) => {
        if (cancelled) return;
        setError(null);
        setAuthenticated(auth);
        setToken(keycloak.token);
        setParsedToken(
          keycloak.tokenParsed as Record<string, unknown> | undefined,
        );
        if (auth) {
          // This is the only browser login producer entry point. The refresh
          // callback below updates credentials without creating activity.
          void recordAuthenticationLogins(
            keycloak.token,
            keycloak.tokenParsed as Record<string, unknown> | undefined,
          );
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (handleAuthInitFailure()) {
          redirectingForOrgSwitch = true;
          return;
        }
        setError(
          err instanceof Error
            ? err
            : new Error("Failed to initialize authentication"),
        );
      })
      .finally(() => {
        if (!cancelled && !redirectingForOrgSwitch) setInitialized(true);
      });
    keycloak.onAuthRefreshSuccess = () => {
      setToken(keycloak.token);
      setParsedToken(keycloak.tokenParsed as Record<string, unknown>);
    };
    return () => {
      cancelled = true;
      stopTokenRefresh();
    };
  }, [attempt]);

  const value: AuthState = {
    initialized,
    authenticated,
    error,
    token,
    parsedToken,
    login: () => (MOCK_AUTH ? window.location.reload() : keycloak.login()),
    logout: () => {
      clearExtensionSessions();
      if (MOCK_AUTH) window.location.reload();
      else keycloak.logout();
    },
    retry: () => {
      if (MOCK_AUTH) {
        window.location.reload();
        return;
      }
      setInitialized(false);
      setError(null);
      setAttempt((a) => a + 1);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
