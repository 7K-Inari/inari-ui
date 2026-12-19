import * as React from "react";

import { useAuth } from "@/auth/auth-context";

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

interface PollOptions {
  refetchIntervalMs?: number;
  enabled?: boolean;
}

interface SettledResource<T> {
  request: object;
  data: T | null;
  error: Error | null;
}

export function useAsyncResource<T>(
  fetcher: (token: string | undefined) => Promise<T>,
  deps: React.DependencyList,
  options: PollOptions = {},
): AsyncState<T> {
  const { token } = useAuth();
  const { refetchIntervalMs, enabled = true } = options;
  const [settled, setSettled] = React.useState<SettledResource<T> | null>(null);
  const [tick, setTick] = React.useState(0);
  const fetch = React.useEffectEvent(fetcher);

  // Request identity changes exactly when the previous effect dependency list
  // changed. Loading is derived from it, avoiding a synchronous effect write.
  // eslint-disable-next-line react-hooks/use-memo, react-hooks/exhaustive-deps
  const request = React.useMemo(() => ({ token, enabled, tick }), [token, enabled, tick, ...deps]);

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch(token).then(
      (result) => {
        if (!cancelled) setSettled({ request, data: result, error: null });
      },
      (err: unknown) => {
        if (cancelled) return;
        setSettled((previous) => ({
          request,
          data: previous?.data ?? null,
          error: err instanceof Error ? err : new Error("Request failed"),
        }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [token, enabled, request]);

  React.useEffect(() => {
    if (!enabled || !refetchIntervalMs) return;
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setTick((t) => t + 1);
    }, refetchIntervalMs);
    // Refresh immediately when the tab becomes visible again.
    const onVisible = () => {
      if (!document.hidden) setTick((t) => t + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, refetchIntervalMs]);

  const refetch = React.useCallback(() => setTick((t) => t + 1), []);

  return {
    data: settled?.data ?? null,
    // Preserve initial loading while disabled, but a settled resource does not
    // become pending merely because polling was disabled after its completion.
    // An enabled request exposes loading as soon as its identity changes.
    loading: settled === null || (enabled && settled.request !== request),
    error: settled?.error ?? null,
    refetch,
  };
}
