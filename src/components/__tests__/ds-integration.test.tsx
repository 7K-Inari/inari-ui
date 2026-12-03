import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataTable, EmptyState, FormGroup, Modal, Select, Stat } from "7k-design-system/react";
import { describe, expect, it, vi } from "vitest";

// Integration smoke against the local DS build (dist/), covering behaviors the
// DS browser-mode test suite owns but this environment cannot run.

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: "a", name: "Alpha" },
  { id: "b", name: "Beta" },
];

describe("DS DataTable integration", () => {
  it("puts aria-sort on the column header, not the button", async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    const { container } = render(
      <DataTable<Row>
        columns={[{ key: "name", label: "Name", sortable: true }]}
        rows={rows}
        rowKey="id"
        onSort={onSort}
        sortKey="name"
        sortDirection="asc"
      />,
    );
    const th = container.querySelector("th");
    expect(th).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("button", { name: /Name/ })).not.toHaveAttribute("aria-sort");
    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(onSort).toHaveBeenCalledWith("name");
  });

  it("uses mobileLabel for the stacked layout data-label", () => {
    const { container } = render(
      <DataTable<Row>
        columns={[{ key: "name", label: <span>fancy</span>, mobileLabel: "Name" }]}
        rows={rows}
        rowKey="id"
      />,
    );
    expect(container.querySelector("td")).toHaveAttribute("data-label", "Name");
  });

  it("renders the empty slot when there are no rows", () => {
    render(
      <DataTable<Row>
        columns={[{ key: "name", label: "Name" }]}
        rows={[]}
        rowKey="id"
        empty={<EmptyState title="Nothing here" />}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Nothing here" }),
    ).toBeInTheDocument();
  });
});

describe("DS Stat integration", () => {
  it("renders value and label", () => {
    render(<Stat value={42} label="Clusters" />);
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Clusters")).toBeInTheDocument();
  });
});

describe("DS form and overlay integration", () => {
  it("keeps Select native and ref-forwarded with an associated FormGroup label", () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <FormGroup label="Resource kind" labelFor="resource-kind">
        <Select id="resource-kind" ref={ref} className="compact" defaultValue="app">
          <option value="app">Application</option>
        </Select>
      </FormGroup>,
    );

    const select = screen.getByRole("combobox", { name: "Resource kind" });
    expect(select).toBe(ref.current);
    expect(select).toHaveClass("select-native", "compact");
    expect(select.closest(".select-shell")).not.toBeNull();
    expect(screen.getByText("Resource kind")).toHaveAttribute("for", "resource-kind");
    expect(select.parentElement?.querySelector(".select-chevron svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("uses the compatible default Modal size and preserves Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} aria-label="Example modal">
        <button type="button">Done</button>
      </Modal>,
    );

    const dialog = screen.getByRole("dialog", { name: "Example modal" });
    expect(dialog).toHaveClass("modal", "modal-md");
    expect(dialog.parentElement).toHaveClass("modal-backdrop");

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });
});
