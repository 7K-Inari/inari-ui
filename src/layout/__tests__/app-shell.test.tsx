import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { AppShell } from "@/layout/app-shell";

vi.mock("@/layout/header", () => ({
  Header: () => <header data-testid="shell-header">Header</header>,
}));

vi.mock("@/layout/sidebar", () => ({
  Sidebar: () => <aside data-testid="shell-sidebar">Sidebar</aside>,
}));

describe("AppShell", () => {
  it("places the full-width header above the horizontal sidebar/content row", () => {
    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<p>Page content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const shell = container.querySelector(".app-shell");
    expect(shell?.firstElementChild).toHaveAttribute("data-testid", "shell-header");

    const sidebar = screen.getByTestId("shell-sidebar");
    const lowerRow = sidebar.parentElement;
    expect(lowerRow).toHaveClass("app-shell-main");
    expect(lowerRow).toContainElement(screen.getByRole("main"));
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
  });
});
