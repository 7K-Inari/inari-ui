import { readFileSync } from "node:fs";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProjectProvider, ThemeProvider } from "7k-design-system/react";
import { describe, expect, it, vi } from "vitest";

import { Header } from "@/layout/header";

const appCss = readFileSync("src/index.css", "utf8");

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({
    parsedToken: { name: "Test User" },
    logout: vi.fn(),
  }),
}));

vi.mock("@/layout/tenant-switcher", () => ({
  TenantSwitcher: () => <div data-testid="tenant-switcher">Tenant</div>,
}));

vi.mock("@/layout/sidebar", () => ({
  SidebarNav: ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav aria-label="Primary">
      <button type="button" onClick={onNavigate}>
        Navigate
      </button>
    </nav>
  ),
}));

function renderHeader() {
  return render(
    <ThemeProvider defaultTheme="dark">
      <ProjectProvider defaultProject="inari">
        <Header />
      </ProjectProvider>
    </ThemeProvider>,
  );
}

describe("Header", () => {
  it("places the Inari brand before tenant context in the topbar", () => {
    renderHeader();

    const topbar = screen.getByRole("banner");
    const wordmark = within(topbar).getByText("INARI");
    expect(within(topbar).getByRole("img", { name: "inari icon" })).toBeInTheDocument();
    expect(
      wordmark.compareDocumentPosition(screen.getByTestId("tenant-switcher")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("uses the decorative canonical DS menu icon on the navigation trigger", () => {
    renderHeader();

    const trigger = screen.getByRole("button", { name: "Open navigation" });
    const icon = trigger.querySelector(".icon");
    expect(icon).not.toBeNull();
    const svg = icon?.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("stroke-width", "2");
  });

  it("keeps the brand in the mobile drawer and closes after navigation", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const drawer = await screen.findByRole("dialog", { name: "Navigation" });
    expect(within(drawer).getByText("INARI")).toBeInTheDocument();

    await user.click(within(drawer).getByRole("button", { name: "Navigate" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Navigation" })).not.toBeInTheDocument();
    });
  });

  it("closes on Escape and restores trigger focus and body scrolling", async () => {
    const user = userEvent.setup();
    renderHeader();
    const trigger = screen.getByRole("button", { name: "Open navigation" });

    await user.click(trigger);
    const drawer = await screen.findByRole("dialog", { name: "Navigation" });
    await waitFor(() => expect(drawer).toHaveFocus());
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Navigation" })).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("lets long tenant context shrink and truncate instead of expanding the topbar", () => {
    const tenantShell = appCss.match(/^\.topbar \.tenant-switcher\s*\{([^}]*)\}/m)?.[1];
    const tenantTrigger = appCss.match(
      /^\.topbar \.tenant-switcher-trigger\s*\{([^}]*)\}/m,
    )?.[1];

    expect(tenantShell).toContain("min-width: 0");
    expect(tenantTrigger).toContain("max-width: 100%");
  });
});
