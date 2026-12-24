import * as React from "react";
import type { AnySlotContribution, InariExtension, UICompatibilityResult } from "@7k-inari/ui-plugin-sdk";

import {
  listUiExtensions,
  type SlotKind,
  type UiExtensionRemoteViewModel,
} from "@/api/extensions";
import { useAuth } from "@/auth/auth-context";
import { ExtensionCompatibilityError, ExtensionLoadError, loadExtension, type ExtensionLoader } from "@/ext/load-extension";
import { filterAllowedExtensions, getSelfExtensionPermissions } from "@/ext/rbac";
import { useTenant } from "@/tenant/tenant-context";

export type ExtensionLoadState = "loading" | "ready" | "failed" | "incompatible";

export interface ExtensionEntry {
  remote: UiExtensionRemoteViewModel;
  state: ExtensionLoadState;
  extension?: InariExtension;
  error?: string;
  // Fetch cause for failed loads (ExtensionLoadError): the remoteEntry URL
  // and HTTP status so a dead/stale remote is identifiable from the UI.
  errorUrl?: string;
  errorStatus?: number;
  compatibility?: UICompatibilityResult;
}

export interface SlotBinding {
  extensionName: string;
  slot: AnySlotContribution;
}

interface ExtensionsContextValue {
  entries: ExtensionEntry[];
  // true while the registry list itself is loading
  loading: boolean;
  // Request-scoped registry failure; an empty successful list has null here.
  registryError: string | null;
  slotsOf: (kind: SlotKind) => SlotBinding[];
  reload: () => void;
}

const ExtensionsContext = React.createContext<ExtensionsContextValue | null>(null);

const NO_ENTRIES: ExtensionEntry[] = [];

export interface ExtensionsProviderProps {
  children: React.ReactNode;
  // Test seam: override the remote loader.
  loader?: ExtensionLoader;
  // Test seam: skip the network fetch entirely.
  initialRemotes?: UiExtensionRemoteViewModel[];
}

export function ExtensionsProvider({
  children,
  loader = loadExtension,
  initialRemotes,
}: ExtensionsProviderProps) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [tick, setTick] = React.useState(0);
  const request = React.useMemo(
    () => ({ token, tenant, tick, loader }),
    [token, tenant, tick, loader],
  );
  const [settled, setSettled] = React.useState<{
    request: object;
    entries: ExtensionEntry[];
    registryError: string | null;
  } | null>(null);
  const entries = settled?.request === request ? settled.entries : NO_ENTRIES;
  const registryError = settled?.request === request ? settled.registryError : null;
  const loading = settled?.request !== request;

  React.useEffect(() => {
    let cancelled = false;

    async function run() {
      let remotes: UiExtensionRemoteViewModel[];
      let permissions: string[] | null = null;
      try {
        if (initialRemotes) {
          remotes = initialRemotes;
        } else {
          [remotes, permissions] = await Promise.all([
            listUiExtensions(token, tenant),
            getSelfExtensionPermissions(token, tenant).catch(() => null),
          ]);
        }
      } catch (err) {
        // A failed registry request is not a successful empty registry. Keep
        // the error scoped to this request so retry/tenant/token changes clear it.
        if (!cancelled) {
          setSettled({
            request,
            entries: [],
            registryError: err instanceof Error ? err.message : "Failed to load UI extensions",
          });
        }
        return;
      }

      const allowed = filterAllowedExtensions(permissions, remotes).filter(
        (r) => r.enabled,
      );
      if (cancelled) return;
      setSettled({
        request,
        entries: allowed.map((remote) => ({ remote, state: "loading" })),
        registryError: null,
      });

      await Promise.all(
        allowed.map(async (remote) => {
          let update: ExtensionEntry;
          try {
            const extension = await loader(remote);
            update = {
              remote,
              state: "ready",
              extension,
            };
          } catch (err) {
            console.error(
              `[inari] failed to load extension ${remote.name} (${remote.remoteEntryUrl}):`,
              err,
            );
            const loadErr = err instanceof ExtensionLoadError ? err : undefined;
            if (err instanceof ExtensionCompatibilityError) {
              update = {
                remote,
                state: "incompatible",
                error: err.message,
                errorUrl: err.entryUrl,
                compatibility: {
                  status: "incompatible",
                  reason: err.reason,
                  required: err.required,
                  actual: err.actual,
                },
              };
            } else {
              update = {
                remote,
                state: "failed",
                error: err instanceof Error ? err.message : "load failed",
                errorUrl: loadErr?.entryUrl,
                errorStatus: loadErr?.status,
              };
            }
          }
          if (cancelled) return;
          setSettled((previous) =>
            previous?.request === request
              ? {
                  request,
                  entries: previous.entries.map((entry) =>
                    entry.remote.name === remote.name ? update : entry,
                  ),
                  registryError: previous.registryError,
                }
              : previous,
          );
        }),
      );
    }

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, token, tenant, loader]);

  const slotsOf = React.useCallback(
    (kind: SlotKind): SlotBinding[] =>
      entries.flatMap((e) =>
        e.state === "ready" && e.extension
          ? e.extension.slots
              .filter((s) => s.kind === kind)
              .map((slot) => ({ extensionName: e.remote.name, slot }))
          : [],
      ),
    [entries],
  );

  const reload = React.useCallback(() => setTick((tick) => tick + 1), []);
  const value: ExtensionsContextValue = {
    entries,
    loading,
    registryError,
    slotsOf,
    reload,
  };

  return (
    <ExtensionsContext.Provider value={value}>{children}</ExtensionsContext.Provider>
  );
}

export function useExtensions(): ExtensionsContextValue {
  const ctx = React.useContext(ExtensionsContext);
  if (!ctx) throw new Error("useExtensions must be used within ExtensionsProvider");
  return ctx;
}

// Returns null outside an ExtensionsProvider so shared components (e.g.
// SchemaForm, used in standalone tests) degrade to "no extensions".
export function useExtensionsOptional(): ExtensionsContextValue | null {
  return React.useContext(ExtensionsContext);
}

export function useSlots(kind: SlotKind): SlotBinding[] {
  const ctx = React.useContext(ExtensionsContext);
  return React.useMemo(() => (ctx ? ctx.slotsOf(kind) : []), [ctx, kind]);
}
