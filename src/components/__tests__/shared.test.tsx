import { readFileSync } from "node:fs";
import { createRef } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { useConfirm } from "@/components/confirm";
import { Dropdown } from "@/components/dropdown";
import { FilterBar } from "@/components/filter-bar";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { healthToBadge, statusToBadge, statusToDot } from "@/lib/status-badges";

const appCss = readFileSync("src/index.css", "utf8");

describe("global DS CSS adoption", () => {
  it("leaves generic page-header and filter layout to the design system", () => {
    expect(appCss).not.toMatch(/^\.page-header(?:-[\w]+)?\s*\{/m);
    expect(appCss).not.toMatch(/^\.filter-bar-search\s*\{/m);
    expect(appCss).not.toMatch(/^\.filter-bar \.tag(?:-group)?\s*\{/m);

    const filterBar = appCss.match(/^\.filter-bar\s*\{([^}]*)\}/m)?.[1];
    expect(filterBar).toContain("position: sticky");
    expect(filterBar).toContain("top: 56px");
    expect(filterBar).toContain("z-index: 20");
    expect(filterBar).not.toMatch(/display:|flex-wrap:|align-items:|gap:|padding:|background:|border-bottom:|margin-bottom:/);
  });

  it("uses the mapped Settings Sidebar width without changing mobile", () => {
    const settingsNav = appCss.match(/^\.settings-nav\s*\{([^}]*)\}/m)?.[1];
    expect(settingsNav).toContain("width: 279px");
    expect(appCss).toMatch(
      /@media \(max-width: 1023px\)\s*\{[\s\S]*?\.settings-nav\s*\{[^}]*width:\s*100%/,
    );
  });
});

describe("statusToBadge", () => {
  it("maps machine states to badge variants", () => {
    expect(statusToBadge("connected")).toBe("success");
    expect(statusToBadge("pending")).toBe("warning");
    expect(statusToBadge("degraded")).toBe("danger");
    expect(statusToBadge("cordoned")).toBe("neutral");
    expect(statusToBadge("totally-unknown")).toBe("neutral");
  });

  it("maps ArgoCD health to badge variants", () => {
    expect(healthToBadge("Healthy")).toBe("success");
    expect(healthToBadge("Progressing")).toBe("warning");
    expect(healthToBadge("Degraded")).toBe("danger");
    expect(healthToBadge("Suspended")).toBe("neutral");
  });

  it("maps status to status-dot classes", () => {
    expect(statusToDot("connected")).toBe("status-dot-live");
    expect(statusToDot("degraded")).toBe("status-dot-busy");
    expect(statusToDot("unknown")).toBe("status-dot-offline");
  });
});

describe("PageHeader", () => {
  it("renders breadcrumb, title, and actions", () => {
    render(
      <PageHeader
        breadcrumb="Operate / Clusters"
        title="Clusters"
        actions={<button>Register</button>}
      />,
    );
    expect(screen.getByText("Operate / Clusters")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Clusters" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register" })).toBeInTheDocument();
  });
});

function LocationSpy() {
  const location = useLocation();
  return <span data-testid="search">{location.search}</span>;
}

function ExternalSearchNavigation() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate("?q=external")}>External search</button>
      <button onClick={() => navigate(-1)}>Back</button>
    </>
  );
}

describe("FilterBar", () => {
  it("syncs quick-filter tags and clear into the URL", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <FilterBar
          tags={{
            param: "status",
            items: [{ value: "degraded", label: "Degraded", count: 2 }],
          }}
        />
        <LocationSpy />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Degraded" }));
    expect(screen.getByTestId("search")).toHaveTextContent("status=degraded");
    await user.click(screen.getByRole("button", { name: /Clear/ }));
    expect(screen.getByTestId("search")).not.toHaveTextContent("status=degraded");
  });

  it("marks the all quick filter active when its URL parameter is absent", () => {
    render(
      <MemoryRouter>
        <FilterBar
          tags={{
            param: "source",
            items: [
              { value: "all", label: "All sources" },
              { value: "core", label: "core" },
            ],
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "All sources" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "core" })).toHaveAttribute("aria-pressed", "false");
  });

  it("supports status-only toolbars without rendering an inert search field", () => {
    render(
      <MemoryRouter>
        <FilterBar
          search={false}
          tags={{
            param: "status",
            items: [{ value: "all", label: "All" }],
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the native DS Select accessible while syncing filters to the URL", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <FilterBar
          selects={[
            {
              param: "health",
              label: "Health",
              allLabel: "All health",
              options: [{ value: "degraded", label: "Degraded" }],
            },
          ]}
        />
        <LocationSpy />
      </MemoryRouter>,
    );

    const select = screen.getByRole("combobox", { name: "Health" });
    expect(select.closest(".select-shell")).not.toBeNull();
    await user.selectOptions(select, "degraded");
    expect(screen.getByTestId("search")).toHaveTextContent("health=degraded");
    await user.selectOptions(select, "all");
    expect(new URLSearchParams(screen.getByTestId("search").textContent ?? "").has("health")).toBe(false);
  });

  it("syncs pasted Unicode search, resets pagination, preserves unrelated params, and clears", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/?page=4&keep=1"]}>
        <FilterBar resetParams={["page"]} />
        <LocationSpy />
      </MemoryRouter>,
    );
    const input = screen.getByRole("textbox", { name: "Search…" });
    const value = "a & 長".repeat(20);
    const currentParams = () =>
      new URLSearchParams(screen.getByTestId("search").textContent ?? "");

    await user.click(input);
    await user.paste(value);
    await waitFor(() => expect(currentParams().get("q")).toBe(value));
    expect(currentParams().get("keep")).toBe("1");
    expect(currentParams().has("page")).toBe(false);

    await user.clear(input);
    await waitFor(() => expect(currentParams().has("q")).toBe(false));
    expect(currentParams().get("keep")).toBe("1");
  });

  it("updates a debounced draft when the URL changes externally", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/?q=initial"]}>
        <FilterBar debounceMs={200} />
        <ExternalSearchNavigation />
      </MemoryRouter>,
    );
    const input = screen.getByRole("textbox", { name: "Search…" });
    expect(input).toHaveValue("initial");

    await user.click(screen.getByRole("button", { name: "External search" }));
    expect(input).toHaveValue("external");
  });

  it("does not resurrect a committed draft after browser back", () => {
    vi.useFakeTimers();
    try {
      render(
        <MemoryRouter
          initialEntries={["/?q=initial", "/?q=initial"]}
          initialIndex={1}
        >
          <FilterBar debounceMs={200} />
          <ExternalSearchNavigation />
          <LocationSpy />
        </MemoryRouter>,
      );
      const input = screen.getByRole("textbox", { name: "Search…" });
      fireEvent.change(input, { target: { value: "draft" } });
      act(() => vi.advanceTimersByTime(200));
      expect(input).toHaveValue("draft");

      fireEvent.click(screen.getByRole("button", { name: "Back" }));
      expect(screen.getByTestId("search")).toHaveTextContent("q=initial");
      expect(input).toHaveValue("initial");
    } finally {
      vi.useRealTimers();
    }
  });

  it("debounces only the latest search value and applies resetParams once committed", () => {
    vi.useFakeTimers();
    try {
      render(
        <MemoryRouter initialEntries={["/?page=3&keep=1"]}>
          <FilterBar debounceMs={200} resetParams={["page"]} />
          <LocationSpy />
        </MemoryRouter>,
      );
      const input = screen.getByRole("textbox", { name: "Search…" });
      const currentParams = () =>
        new URLSearchParams(screen.getByTestId("search").textContent ?? "");

      fireEvent.change(input, { target: { value: "first" } });
      act(() => vi.advanceTimersByTime(199));
      expect(currentParams().has("q")).toBe(false);
      expect(currentParams().get("page")).toBe("3");

      fireEvent.change(input, { target: { value: "latest" } });
      act(() => vi.advanceTimersByTime(199));
      expect(currentParams().has("q")).toBe(false);
      act(() => vi.advanceTimersByTime(1));
      expect(currentParams().get("q")).toBe("latest");
      expect(currentParams().get("keep")).toBe("1");
      expect(currentParams().has("page")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

function ConfirmHarness({ onResult }: { onResult: (ok: boolean) => void }) {
  const [confirm, dialog] = useConfirm();
  return (
    <>
      <button
        onClick={() =>
          void confirm({ title: "Delete thing", body: "Sure?", confirmLabel: "Delete" }).then(
            onResult,
          )
        }
      >
        Trigger
      </button>
      {dialog}
    </>
  );
}

describe("useConfirm", () => {
  it("resolves true on confirm and false on cancel", async () => {
    const user = userEvent.setup();
    const results: boolean[] = [];
    render(<ConfirmHarness onResult={(ok) => results.push(ok)} />);

    await user.click(screen.getByRole("button", { name: "Trigger" }));
    let dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(results).toEqual([true]);

    await user.click(screen.getByRole("button", { name: "Trigger" }));
    dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(results).toEqual([true, false]);
  });

  it("resolves a superseded confirm as false instead of hanging", async () => {
    const user = userEvent.setup();
    const results: boolean[] = [];
    render(<ConfirmHarness onResult={(ok) => results.push(ok)} />);

    await user.click(screen.getByRole("button", { name: "Trigger" }));
    await screen.findByRole("dialog");
    // A second confirm before the first resolves must not orphan the first promise.
    await user.click(screen.getByRole("button", { name: "Trigger" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(results).toEqual([false, true]);
  });
});

describe("Dropdown", () => {
  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="More actions" trigger={<button>More</button>}>
        <button className="menu-item">Item one</button>
      </Dropdown>,
    );
    const trigger = screen.getByRole("button", { name: "More actions" });
    await user.click(trigger);
    const item = screen.getByRole("button", { name: "Item one" });
    item.focus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("preserves object and callback refs on the cloned trigger", () => {
    const objectRef = createRef<HTMLButtonElement>();
    const callbackRef = vi.fn();
    render(
      <>
        <Dropdown label="Object actions" trigger={<button ref={objectRef}>Object</button>}>
          <button className="menu-item">Item</button>
        </Dropdown>
        <Dropdown label="Callback actions" trigger={<button ref={callbackRef}>Callback</button>}>
          <button className="menu-item">Item</button>
        </Dropdown>
      </>,
    );

    expect(objectRef.current).toBe(screen.getByRole("button", { name: "Object actions" }));
    expect(callbackRef).toHaveBeenCalledWith(screen.getByRole("button", { name: "Callback actions" }));
  });

  it("opens with ArrowDown and focuses the first item", async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="More actions" trigger={<button>More</button>}>
        <button className="menu-item">Item one</button>
        <button className="menu-item">Item two</button>
      </Dropdown>,
    );
    screen.getByRole("button", { name: "More actions" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    // Focus moves on the next animation frame.
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Item one" })).toHaveFocus(),
    );
  });
});

describe("LoadingState", () => {
  it("renders skeletons with an accessible status label", () => {
    render(<LoadingState label="Loading clusters…" />);
    const status = screen.getByRole("status", { name: "Loading clusters…" });
    expect(status.querySelectorAll(".skeleton").length).toBeGreaterThan(0);
  });
});
