import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useAsyncResource } from "@/api/hooks";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function Harness({
  fetcher,
  dep = "initial",
  enabled = true,
}: {
  fetcher: () => Promise<string>;
  dep?: string;
  enabled?: boolean;
}) {
  const { data, loading, error, refetch } = useAsyncResource(fetcher, [dep], {
    refetchIntervalMs: 60_000,
    enabled,
  });
  return (
    <>
      <span data-testid="value">{data ?? "none"}</span>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="error">{error?.message ?? "none"}</span>
      <button onClick={refetch}>refetch</button>
    </>
  );
}

describe("useAsyncResource", () => {
  it("refetches when the tab becomes visible again", async () => {
    let calls = 0;
    const fetcher = vi.fn(() => Promise.resolve(`result-${++calls}`));
    render(<Harness fetcher={fetcher} />);

    expect(await screen.findByText("result-1")).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Long interval: without the visibility listener this would never refetch.
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(await screen.findByText("result-2")).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("derives loading for initial and manual refetches", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const fetcher = vi.fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    render(<Harness fetcher={fetcher} />);

    expect(screen.getByTestId("loading")).toHaveTextContent("true");
    await act(() => first.resolve("first"));
    expect(screen.getByTestId("loading")).toHaveTextContent("false");

    fireEvent.click(screen.getByRole("button", { name: "refetch" }));
    expect(screen.getByTestId("loading")).toHaveTextContent("true");
    await act(() => second.resolve("second"));
    expect(screen.getByTestId("value")).toHaveTextContent("second");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
  });

  it("does not fetch while disabled and starts when enabled", async () => {
    const fetcher = vi.fn(() => Promise.resolve("enabled-result"));
    const { rerender } = render(<Harness fetcher={fetcher} enabled={false} />);
    expect(fetcher).not.toHaveBeenCalled();
    expect(screen.getByTestId("value")).toHaveTextContent("none");
    expect(screen.getByTestId("loading")).toHaveTextContent("true");

    rerender(<Harness fetcher={fetcher} enabled />);
    expect(await screen.findByText("enabled-result")).toBeInTheDocument();
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
  });

  it("does not report a settled resource as loading after disabling and reenabling", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce("first")
      .mockResolvedValueOnce("second");
    const { rerender } = render(<Harness fetcher={fetcher} />);
    expect(await screen.findByText("first")).toBeInTheDocument();
    expect(screen.getByTestId("loading")).toHaveTextContent("false");

    rerender(<Harness fetcher={fetcher} enabled={false} />);
    expect(screen.getByTestId("value")).toHaveTextContent("first");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(fetcher).toHaveBeenCalledTimes(1);

    rerender(<Harness fetcher={fetcher} />);
    expect(screen.getByTestId("loading")).toHaveTextContent("true");
    expect(await screen.findByText("second")).toBeInTheDocument();
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("uses the latest fetcher on refetch without restarting on its identity change", async () => {
    const first = vi.fn(() => Promise.resolve("first"));
    const latest = vi.fn(() => Promise.resolve("latest"));
    const { rerender } = render(<Harness fetcher={first} />);
    expect(await screen.findByText("first")).toBeInTheDocument();

    rerender(<Harness fetcher={latest} />);
    expect(first).toHaveBeenCalledTimes(1);
    expect(latest).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "refetch" }));
    expect(await screen.findByText("latest")).toBeInTheDocument();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it("ignores a stale completion after dependencies change", async () => {
    const initial = deferred<string>();
    const next = deferred<string>();
    const fetcher = vi.fn()
      .mockReturnValueOnce(initial.promise)
      .mockReturnValueOnce(next.promise);
    const { rerender } = render(<Harness fetcher={fetcher} />);

    rerender(<Harness fetcher={fetcher} dep="next" />);
    await act(() => next.resolve("next-value"));
    expect(screen.getByTestId("value")).toHaveTextContent("next-value");

    await act(() => initial.resolve("stale-value"));
    expect(screen.getByTestId("value")).toHaveTextContent("next-value");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("retains previous data and exposes a current request error", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const fetcher = vi.fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    render(<Harness fetcher={fetcher} />);
    await act(() => first.resolve("cached"));

    fireEvent.click(screen.getByRole("button", { name: "refetch" }));
    expect(screen.getByTestId("value")).toHaveTextContent("cached");
    await act(() => second.reject(new Error("request failed")));
    expect(screen.getByTestId("value")).toHaveTextContent("cached");
    expect(screen.getByTestId("error")).toHaveTextContent("request failed");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
  });
});
