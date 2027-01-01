import * as React from "react";

import { ApiError } from "@/api/client";
import {
  getOrganizationAdoption,
  getPlatformAdoption,
  type AdoptionView,
  type AdoptionWindow,
} from "@/api/adoption";
import { useAuth } from "@/auth/auth-context";

export interface AdoptionResource {
  data: AdoptionView | null;
  lastGood: AdoptionView | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

interface ResourceState {
  key: string;
  data: AdoptionView | null;
  lastGood: AdoptionView | null;
  loading: boolean;
  error: Error | null;
}

function initialState(key: string): ResourceState {
  return { key, data: null, lastGood: null, loading: true, error: null };
}

export function useAdoptionResource({
  scope,
  tenant,
  window,
}: {
  scope: "organization" | "platform";
  tenant: string;
  window: AdoptionWindow;
}): AdoptionResource {
  const { token } = useAuth();
  // Token is an in-memory request identity only; it is never rendered or logged.
  const requestKey = JSON.stringify([scope, tenant, window, token ?? ""]);
  const [tick, setTick] = React.useState(0);
  const [state, setState] = React.useState<ResourceState>(() => initialState(requestKey));
  if (state.key !== requestKey) setState(initialState(requestKey));

  React.useEffect(() => {
    let cancelled = false;
    const request = scope === "organization"
      ? getOrganizationAdoption(token, tenant, window)
      : getPlatformAdoption(token, window);
    request.then(
      (result) => {
        if (cancelled) return;
        setState((current) => current.key === requestKey ? {
          key: requestKey,
          data: result,
          lastGood: result.meta.refreshStatus === "fresh" ? result : current.lastGood,
          loading: false,
          error: null,
        } : current);
      },
      (error: unknown) => {
        if (cancelled) return;
        setState((current) => current.key === requestKey ? {
          ...current,
          data: null,
          lastGood: error instanceof ApiError && error.status === 403 ? null : current.lastGood,
          loading: false,
          error: error instanceof Error ? error : new Error("Request failed"),
        } : current);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey, scope, tenant, window, token, tick]);

  const refetch = React.useCallback(() => {
    setState((current) => ({ ...current, loading: true, error: null }));
    setTick((value) => value + 1);
  }, []);

  const current = state.key === requestKey ? state : initialState(requestKey);
  return { ...current, refetch };
}
