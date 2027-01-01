import * as React from "react";

import { fetchMyPermissions, type MyPermissions } from "@/api/me";
import { useAuth } from "@/auth/auth-context";

export type PermissionsResolution = "loading" | "ready" | "unavailable";

export interface PermissionsState extends MyPermissions {
  resolution: PermissionsResolution;
  retryPermissions: () => void;
}

const CONSERVATIVE_DEFAULT: MyPermissions = { canCreateOrganizations: false };
const DEFAULT_STATE: PermissionsState = {
  ...CONSERVATIVE_DEFAULT,
  resolution: "ready",
  retryPermissions: () => undefined,
};

const PermissionsContext = React.createContext<PermissionsState>(DEFAULT_STATE);

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const { token, authenticated } = useAuth();
  const authKey = authenticated && token ? token : null;
  const [attempt, setAttempt] = React.useState(0);
  const [resolved, setResolved] = React.useState<{
    authKey: string;
    permissions: MyPermissions;
    resolution: Exclude<PermissionsResolution, "loading">;
  } | null>(null);

  React.useEffect(() => {
    if (!authKey) return;
    let cancelled = false;
    fetchMyPermissions(authKey)
      .then((result) => {
        if (!cancelled) {
          setResolved({ authKey, permissions: result, resolution: "ready" });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolved({
            authKey,
            permissions: CONSERVATIVE_DEFAULT,
            resolution: "unavailable",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authKey, attempt]);

  const retryPermissions = React.useCallback(() => {
    setResolved(null);
    setAttempt((value) => value + 1);
  }, []);

  const current = authKey !== null && resolved?.authKey === authKey ? resolved : null;
  const value: PermissionsState = {
    ...(current?.permissions ?? CONSERVATIVE_DEFAULT),
    resolution: authKey === null ? "ready" : current?.resolution ?? "loading",
    retryPermissions,
  };

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}

export function usePermissions(): PermissionsState {
  return React.useContext(PermissionsContext);
}
