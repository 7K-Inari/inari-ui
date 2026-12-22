import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { AuditLogPage } from "@/pages/audit/audit-log-page";
import { m3MockControl } from "@/mocks/fixtures/m3";
import { mockServer } from "@/mocks/server";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

let mockTenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  m3MockControl.reset();
});
beforeEach(() => {
  mockTenant = "acme";
  m3MockControl.reset();
});
afterAll(() => mockServer.close());

function renderPage() {
  return render(
    <MemoryRouter initialEntries={[`/${mockTenant}/audit-log`]}>
      <Routes>
        <Route path="/:tenant/audit-log" element={<AuditLogPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AuditLogPage", () => {
  it("renders tenant-scoped audit events", async () => {
    renderPage();
    expect(screen.getByText("Govern / Audit Log")).toHaveClass("page-header-breadcrumb");
    expect(await screen.findByText("deploy.create")).toHaveClass("badge-info");
    expect(screen.getByText("approval.decide")).toHaveClass("badge-info");
    expect(screen.getByText("cloud-account.validate")).toBeInTheDocument();
    expect(screen.getByText("jane@acme.example")).toBeInTheDocument();
    expect(screen.getByText("instance/pg-orders")).toBeInTheDocument();
    expect(screen.queryByText("cluster.register")).not.toBeInTheDocument();
  });

  it("applies the actor filter and refetches", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("deploy.create");
    await user.type(screen.getByLabelText("Actor"), "platform-admin@inari.dev");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => {
      expect(screen.queryByText("deploy.create")).not.toBeInTheDocument();
    });
    expect(screen.getByText("approval.decide")).toBeInTheDocument();
    expect(screen.getByText("platform-admin@inari.dev")).toBeInTheDocument();
  });

  it("reset clears filters and shows all events again", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("deploy.create");
    await user.type(screen.getByLabelText("Actor"), "platform-admin@inari.dev");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => {
      expect(screen.queryByText("deploy.create")).not.toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(await screen.findByText("deploy.create")).toBeInTheDocument();
  });

  it("shows an empty state when nothing matches", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("deploy.create");
    await user.type(screen.getByLabelText("Actor"), "nobody");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText(/No audit events match these filters/)).toBeInTheDocument();
  });

  it("renders an error message when the API fails", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/audit-events", () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );
    renderPage();
    expect(await screen.findByText(/Failed to load audit events: boom/)).toBeInTheDocument();
  });

  it("exports a CSV of the filtered events", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:mock");
    const revokeObjectURL = vi.fn();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    const clicks: HTMLAnchorElement[] = [];
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      clicks.push(this);
    };
    try {
      renderPage();
      await screen.findByText("deploy.create");
      await user.type(screen.getByLabelText("Actor"), "platform-admin@inari.dev");
      await user.click(screen.getByRole("button", { name: "Apply" }));
      await waitFor(() => {
        expect(screen.queryByText("deploy.create")).not.toBeInTheDocument();
      });
      await user.click(screen.getByRole("button", { name: /Export CSV/ }));
      await waitFor(() => expect(createObjectURL).toHaveBeenCalled());
      expect(clicks).toHaveLength(1);
      expect(clicks[0].download).toBe("audit-acme.csv");
      expect(clicks[0].href).toBe("blob:mock");
      const blob = createObjectURL.mock.calls[0][0] as unknown as Blob;
      const csv = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
      });
      expect(csv).toContain("id,tenant,actor,action,objectType,objectName,detail,at");
      expect(csv).toContain("approval.decide");
      expect(csv).not.toContain("deploy.create");
    } finally {
      HTMLAnchorElement.prototype.click = originalClick;
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  });

  it("passes every filter with long Unicode values to list and CSV export requests", async () => {
    const { http, HttpResponse } = await import("msw");
    const listParams: URLSearchParams[] = [];
    const exportParams: URLSearchParams[] = [];
    mockServer.use(
      http.get("*/api/v1/tenants/acme/audit-events", ({ request }) => {
        listParams.push(new URL(request.url).searchParams);
        return HttpResponse.json({ events: [] });
      }),
      http.get("*/api/v1/tenants/acme/audit-events/export", ({ request }) => {
        exportParams.push(new URL(request.url).searchParams);
        return new HttpResponse("id,tenant,actor,action,objectType,objectName,detail,at\n", {
          headers: { "Content-Type": "text/csv" },
        });
      }),
    );
    const actor = `${"管理者🚀".repeat(24)}@example.com`;
    const action = "deploy.🚀/validate";
    const objectType = `インスタンス-${"x".repeat(80)}`;
    const user = userEvent.setup();
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = vi.fn();
    try {
      renderPage();
      await screen.findByText(/No audit events match these filters/);
      await user.type(screen.getByLabelText("Actor"), actor);
      await user.type(screen.getByLabelText("Action"), action);
      await user.type(screen.getByLabelText("Object type"), objectType);
      await user.type(screen.getByLabelText("From"), "2026-01-01T00:00");
      await user.type(screen.getByLabelText("To"), "2026-12-31T23:59");
      await user.click(screen.getByRole("button", { name: "Apply" }));
      await waitFor(() => expect(listParams.length).toBeGreaterThanOrEqual(2));
      const applied = listParams[listParams.length - 1];
      expect(applied.get("actor")).toBe(actor);
      expect(applied.get("action")).toBe(action);
      expect(applied.get("objectType")).toBe(objectType);
      expect(applied.get("from")).toBe("2026-01-01T00:00");
      expect(applied.get("to")).toBe("2026-12-31T23:59");

      await user.click(screen.getByRole("button", { name: /Export CSV/ }));
      await waitFor(() => expect(exportParams).toHaveLength(1));
      const exported = exportParams[0];
      expect(exported.get("actor")).toBe(actor);
      expect(exported.get("action")).toBe(action);
      expect(exported.get("objectType")).toBe(objectType);
      expect(exported.get("from")).toBe("2026-01-01T00:00");
      expect(exported.get("to")).toBe("2026-12-31T23:59");
    } finally {
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });

  it("uses server keyset pages and resets cursor history on filter apply", async () => {
    const { http, HttpResponse } = await import("msw");
    const events = Array.from({ length: 60 }, (_, i) => ({
      id: `ev-${i}`,
      orgId: "org:acme",
      actor: i < 55 ? "jane@acme.example" : "platform-admin@inari.dev",
      action: `action.${String(i).padStart(2, "0")}`,
      objectType: "instance",
      objectId: `obj-${i}`,
      payload: { detail: `detail ${i}` },
      createdAt: new Date(Date.now() - i * 1000).toISOString(),
    }));
    const cursors: Array<string | null> = [];
    mockServer.use(
      http.get("*/api/v1/tenants/acme/audit-events", ({ request }) => {
        const url = new URL(request.url);
        const actor = url.searchParams.get("actor");
        const cursor = url.searchParams.get("cursor");
        cursors.push(cursor);
        const filtered = actor ? events.filter((e) => e.actor.includes(actor)) : events;
        if (actor) {
          return HttpResponse.json({ events: filtered, nextCursor: null });
        }
        if (cursor === "page-2") {
          return HttpResponse.json({ events: filtered.slice(50), nextCursor: null });
        }
        return HttpResponse.json({ events: filtered.slice(0, 50), nextCursor: "page-2" });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("action.00")).toBeInTheDocument();
    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.queryByText("action.50")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("action.50")).toBeInTheDocument();
    expect(screen.getByText("Page 2")).toBeInTheDocument();
    expect(screen.queryByText("action.00")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(cursors).toContain("page-2");

    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("action.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("action.50");
    await user.type(screen.getByLabelText("Actor"), "platform-admin@inari.dev");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(screen.queryByText("action.00")).not.toBeInTheDocument());
    expect(screen.getByText("action.55")).toBeInTheDocument();
    expect(screen.queryByText(/Page \d+/)).not.toBeInTheDocument();
    expect(cursors[cursors.length - 1]).toBeNull();
  });

  it("surfaces an error when the export fails", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/audit-events/export", () =>
        HttpResponse.json({ message: "export boom" }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("deploy.create");
    await user.click(screen.getByRole("button", { name: /Export CSV/ }));
    expect(await screen.findByText(/export boom/)).toBeInTheDocument();
  });
});
