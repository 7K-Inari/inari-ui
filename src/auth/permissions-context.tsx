import * as React from "react";

import { fetchMyPermissions, type MyPermissions } from "@/api/me";
import { useAuth } from "@/auth/auth-context";

const CONSERVATIVE_DEFAULT: MyPermissions = { canCreateOrganizations: false };

const PermissionsContext = React.createContext<MyPermissions>(CONSERVATIVE_DEFAULT);

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const { token, authenticated } = useAuth();
  const authKey = authenticated && token ? token : null;
  const [resolved, setResolved] = React.useState<{
    authKey: string;
    permissions: MyPermissions;
  } | null>(null);

  React.useEffect(() => {
    if (!authKey) return;
    let cancelled = false;
    fetchMyPermissions(authKey)
      .then((result) => {
        if (!cancelled) setResolved({ authKey, permissions: result });
      })
      .catch(() => {
        if (!cancelled) {
          setResolved({ authKey, permissions: CONSERVATIVE_DEFAULT });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authKey]);

  const permissions = authKey === null
    ? CONSERVATIVE_DEFAULT
    : resolved?.authKey === authKey
      ? resolved.permissions
      : CONSERVATIVE_DEFAULT;

  return <PermissionsContext.Provider value={permissions}>{children}</PermissionsContext.Provider>;
}

export function usePermissions(): MyPermissions {
  return React.useContext(PermissionsContext);
}
