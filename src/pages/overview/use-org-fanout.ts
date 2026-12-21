import * as React from "react";

import type { AsyncState } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";

export interface OrgFanoutEntry<T> {
  org: string;
  state: AsyncState<T>;
}

export interface OrgFanoutResult<T> {
  entries: OrgFanoutEntry<T>[];
  overflow: number;
  refetchAll: () => void;
}

const DEFAULT_CAP = 10;

interface OrgState<T> {
  request: object;
  data: T | null;
  error: Error | null;
}

// Bounded cross-org fan-out for the all-tenants home (no wildcard tenant
// exists in the contract): one settled Promise per org, capped, with per-org
// error isolation so one failing org never blanks its siblings. Polling
// discipline mirrors useAsyncResource (interval tick, skipped while the tab
// is hidden).
export function useOrgFanout<T>(
  orgs: string[],
  fetcher: (token: string | undefined, org: string) => Promise<T>,
  options: { cap?: number; refetchIntervalMs?: number } = {},
): OrgFanoutResult<T> {
  const { token } = useAuth();
  const { cap = DEFAULT_CAP, refetchIntervalMs } = options;
  const capped = React.useMemo(() => orgs.slice(0, cap), [orgs, cap]);
  const overflow = Math.max(0, orgs.length - capped.length);
  const orgsKey = capped.join("\n");

  const [states, setStates] = React.useState<Record<string, OrgState<T>>>({});
  const [tick, setTick] = React.useState(0);
  const fetch = React.useEffectEvent(fetcher);
  const request = React.useMemo(
    () => ({ token, orgsKey, tick }),
    [token, orgsKey, tick],
  );

  React.useEffect(() => {
    if (!orgsKey) return;
    let cancelled = false;
    const list = orgsKey.split("\n");
    // Settle each org independently: Promise.allSettled would delay every
    // org's result until the slowest one resolves, so one hung request must
    // never hold its siblings in the loading state.
    for (const org of list) {
      fetch(token, org).then(
        (value) => {
          if (cancelled) return;
          setStates((previous) => ({
            ...previous,
            [org]: { request, data: value, error: null },
          }));
        },
        (reason: unknown) => {
          if (cancelled) return;
          setStates((previous) => ({
            ...previous,
            [org]: {
              request,
              data: previous[org]?.data ?? null,
              error: reason instanceof Error ? reason : new Error("Request failed"),
            },
          }));
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, [token, orgsKey, request]);

  React.useEffect(() => {
    if (!refetchIntervalMs) return;
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setTick((t) => t + 1);
    }, refetchIntervalMs);
    return () => clearInterval(id);
  }, [refetchIntervalMs]);

  const refetchAll = React.useCallback(() => setTick((t) => t + 1), []);

  const entries = React.useMemo(
    () =>
      capped.map((org) => {
        const state = states[org];
        return {
          org,
          state: {
            data: state?.data ?? null,
            loading: state?.request !== request,
            // A new request clears the visible error immediately, as before.
            error: state?.request === request ? (state.error ?? null) : null,
            refetch: refetchAll,
          },
        };
      }),
    [capped, states, request, refetchAll],
  );

  return { entries, overflow, refetchAll };
}
