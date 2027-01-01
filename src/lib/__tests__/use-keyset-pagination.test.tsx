import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useKeysetPagination } from "@/lib/use-keyset-pagination";

describe("useKeysetPagination", () => {
  it("walks forward and backward through opaque cursor history", () => {
    const { result } = renderHook(() => useKeysetPagination("acme:24h"));
    expect(result.current).toMatchObject({ cursor: undefined, page: 0, error: null });

    act(() => result.current.nextPage("page-2"));
    expect(result.current).toMatchObject({ cursor: "page-2", page: 1 });
    act(() => result.current.nextPage("page-3"));
    expect(result.current).toMatchObject({ cursor: "page-3", page: 2 });

    act(() => result.current.previousPage());
    expect(result.current).toMatchObject({ cursor: "page-2", page: 1 });
    act(() => result.current.previousPage());
    expect(result.current).toMatchObject({ cursor: undefined, page: 0 });
    act(() => result.current.previousPage());
    expect(result.current.page).toBe(0);
  });

  it("resets when the org/window/filter identity changes", () => {
    const { result, rerender } = renderHook(
      ({ key }) => useKeysetPagination(key),
      { initialProps: { key: "acme:24h" } },
    );
    act(() => result.current.nextPage("page-2"));
    rerender({ key: "acme:30d" });
    expect(result.current).toMatchObject({ cursor: undefined, page: 0, error: null });
  });

  it("allows Previous then Next over the existing forward cursor", () => {
    const { result } = renderHook(() => useKeysetPagination("acme:24h"));
    act(() => result.current.nextPage("page-2"));
    act(() => result.current.previousPage());
    act(() => result.current.nextPage("page-2"));
    expect(result.current).toMatchObject({ cursor: "page-2", page: 1, error: null });
  });

  it("rejects a repeated cursor instead of looping forever", () => {
    const { result } = renderHook(() => useKeysetPagination("acme:24h"));
    act(() => result.current.nextPage("same-cursor"));
    act(() => result.current.nextPage("same-cursor"));
    expect(result.current.page).toBe(1);
    expect(result.current.error).toMatch(/repeated pagination cursor/);
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ cursor: undefined, page: 0, error: null });
  });

  it("ignores an absent next cursor and truncates forward history after backtracking", () => {
    const { result } = renderHook(() => useKeysetPagination("acme:24h"));
    act(() => result.current.nextPage(null));
    expect(result.current.page).toBe(0);
    act(() => result.current.nextPage("page-2"));
    act(() => result.current.nextPage("page-3"));
    act(() => result.current.previousPage());
    act(() => result.current.nextPage("replacement-page-3"));
    act(() => result.current.nextPage("page-4"));
    expect(result.current).toMatchObject({ cursor: "page-4", page: 3, error: null });
  });
});
