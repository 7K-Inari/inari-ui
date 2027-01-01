import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/api/client";
import { freshAdoption, smallCohortAdoption, staleAdoption } from "@/mocks/fixtures/adoption";
import { useAdoptionResource } from "@/pages/adoption/use-adoption-resource";

const mocks = vi.hoisted(() => ({
  organization: vi.fn(),
  platform: vi.fn(),
  token: "token-a" as string | undefined,
}));

vi.mock("@/api/adoption", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/adoption")>()),
  getOrganizationAdoption: mocks.organization,
  getPlatformAdoption: mocks.platform,
}));

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: mocks.token }),
}));

beforeEach(() => {
  mocks.organization.mockReset();
  mocks.platform.mockReset();
  mocks.token = "token-a";
});

describe("useAdoptionResource", () => {
  it("loads the exact organization/window and retains a fresh last-good snapshot", async () => {
    mocks.organization.mockResolvedValue(freshAdoption());
    const { result } = renderHook(() => useAdoptionResource({ scope: "organization", tenant: "acme", window: "24h" }));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data?.activeUsers.value).toBe(12));
    expect(result.current.lastGood?.meta.refreshStatus).toBe("fresh");
    expect(mocks.organization).toHaveBeenCalledWith("token-a", "acme", "24h");
  });

  it("keeps same-key last-good data separate from a stale current response", async () => {
    mocks.organization.mockResolvedValueOnce(freshAdoption()).mockResolvedValueOnce(staleAdoption());
    const { result } = renderHook(() => useAdoptionResource({ scope: "organization", tenant: "acme", window: "24h" }));
    await waitFor(() => expect(result.current.data?.meta.refreshStatus).toBe("fresh"));
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data?.meta.refreshStatus).toBe("stale"));
    expect(result.current.data?.activeUsers.status).toBe("unknown");
    expect(result.current.lastGood?.activeUsers.value).toBe(12);
  });

  it("exposes a hard error while preserving only same-key historical data", async () => {
    mocks.organization.mockResolvedValueOnce(freshAdoption()).mockRejectedValueOnce(new ApiError(500, "boom"));
    const { result } = renderHook(() => useAdoptionResource({ scope: "organization", tenant: "acme", window: "24h" }));
    await waitFor(() => expect(result.current.data).not.toBeNull());
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.error?.message).toBe("boom"));
    expect(result.current.data).toBeNull();
    expect(result.current.lastGood?.activeUsers.value).toBe(12);
  });

  it("drops current and historical data when a refresh becomes forbidden", async () => {
    mocks.organization.mockResolvedValueOnce(freshAdoption()).mockRejectedValueOnce(new ApiError(403, "analytics.read denied"));
    const { result } = renderHook(() => useAdoptionResource({ scope: "organization", tenant: "acme", window: "24h" }));
    await waitFor(() => expect(result.current.lastGood).not.toBeNull());
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.error?.message).toBe("analytics.read denied"));
    expect(result.current.data).toBeNull();
    expect(result.current.lastGood).toBeNull();
  });

  it("drops last-good data immediately on org, window, or token identity changes", async () => {
    mocks.organization.mockResolvedValue(freshAdoption());
    const { result, rerender } = renderHook(
      (input: { tenant: string; window: "24h" | "30d" }) => useAdoptionResource({ scope: "organization", ...input }),
      { initialProps: { tenant: "acme", window: "24h" } },
    );
    await waitFor(() => expect(result.current.lastGood).not.toBeNull());
    rerender({ tenant: "globex", window: "24h" });
    expect(result.current).toMatchObject({ data: null, lastGood: null, loading: true });
    await waitFor(() => expect(result.current.lastGood).not.toBeNull());
    rerender({ tenant: "globex", window: "30d" });
    expect(result.current).toMatchObject({ data: null, lastGood: null, loading: true });
    await waitFor(() => expect(result.current.lastGood).not.toBeNull());
    mocks.token = "token-b";
    rerender({ tenant: "globex", window: "30d" });
    expect(result.current).toMatchObject({ data: null, lastGood: null, loading: true });
  });

  it("ignores a delayed response from the previous organization", async () => {
    let resolveAcme!: (value: ReturnType<typeof freshAdoption>) => void;
    let resolveGlobex!: (value: ReturnType<typeof smallCohortAdoption>) => void;
    mocks.organization.mockImplementation((_token: string, tenant: string) => new Promise((resolve) => {
      if (tenant === "acme") resolveAcme = resolve;
      else resolveGlobex = resolve;
    }));
    const { result, rerender } = renderHook(
      ({ tenant }) => useAdoptionResource({ scope: "organization", tenant, window: "24h" }),
      { initialProps: { tenant: "acme" } },
    );
    rerender({ tenant: "globex" });
    await act(async () => { resolveGlobex(smallCohortAdoption(4)); });
    await waitFor(() => expect(result.current.data?.activeUsers.value).toBe(4));
    await act(async () => { resolveAcme(freshAdoption()); });
    expect(result.current.data?.activeUsers.value).toBe(4);
  });

  it("ignores a delayed response from the previous window", async () => {
    const resolvers = new Map<string, (value: ReturnType<typeof freshAdoption>) => void>();
    mocks.organization.mockImplementation((_token: string, _tenant: string, window: string) => new Promise((resolve) => {
      resolvers.set(window, resolve);
    }));
    const { result, rerender } = renderHook(
      (input: { window: "24h" | "30d" }) => useAdoptionResource({ scope: "organization", tenant: "acme", ...input }),
      { initialProps: { window: "24h" } },
    );
    rerender({ window: "30d" });
    await act(async () => { resolvers.get("30d")?.(smallCohortAdoption(4)); });
    await waitFor(() => expect(result.current.data?.activeUsers.value).toBe(4));
    await act(async () => { resolvers.get("24h")?.(freshAdoption()); });
    expect(result.current.data?.activeUsers.value).toBe(4);
  });

  it("ignores a delayed pre-refresh response for the same request key", async () => {
    const resolvers: Array<(value: ReturnType<typeof freshAdoption>) => void> = [];
    mocks.organization.mockImplementation(() => new Promise((resolve) => { resolvers.push(resolve); }));
    const { result } = renderHook(() => useAdoptionResource({ scope: "organization", tenant: "acme", window: "24h" }));
    await waitFor(() => expect(resolvers).toHaveLength(1));
    act(() => result.current.refetch());
    await waitFor(() => expect(resolvers).toHaveLength(2));
    await act(async () => { resolvers[1](smallCohortAdoption(4)); });
    await waitFor(() => expect(result.current.data?.activeUsers.value).toBe(4));
    await act(async () => { resolvers[0](freshAdoption()); });
    expect(result.current.data?.activeUsers.value).toBe(4);
    expect(result.current.lastGood?.activeUsers.value).toBe(4);
  });
});
