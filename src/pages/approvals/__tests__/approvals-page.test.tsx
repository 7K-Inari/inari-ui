import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ApprovalsPage } from "@/pages/approvals/approvals-page";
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
    <MemoryRouter initialEntries={[`/${mockTenant}/approvals`]}>
      <Routes>
        <Route path="/:tenant/approvals" element={<ApprovalsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ApprovalsPage", () => {
  it("inbox lists pending requests with approve/reject actions", async () => {
    renderPage();
    expect(await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument();
    expect(screen.getByText("jane@acme.example")).toBeInTheDocument();
  });

  it("offers both decisions in the designed modal and requires a reason", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu");
    await user.click(screen.getByRole("button", { name: "Approve" }));

    const dialog = screen.getByRole("dialog", { name: "Approval decision" });
    expect(within(dialog).getByRole("heading", { name: "Approve deployment" })).toBeInTheDocument();
    expect(within(dialog).getByText("Deploy postgresql-aws 16.3 to eks-prod-eu")).toBeInTheDocument();
    const approve = within(dialog).getByRole("button", { name: "Approve" });
    const reject = within(dialog).getByRole("button", { name: "Reject" });
    expect(approve).toBeDisabled();
    expect(reject).toBeDisabled();
    expect(within(dialog).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Approve",
      "Reject",
      "Cancel",
    ]);

    await user.type(within(dialog).getByLabelText("Reason (required)"), "Looks good");
    expect(approve).toBeEnabled();
    expect(reject).toBeEnabled();
    await user.click(approve);
    // The wire inbox is state=pending: the decided request leaves the inbox.
    expect(await screen.findByText(/Nothing waiting for your decision/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Reason (required)")).not.toBeInTheDocument();
  });

  it("rejects with a reason from the decision modal", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu");
    await user.click(screen.getByRole("button", { name: "Reject" }));
    const dialog = screen.getByRole("dialog", { name: "Approval decision" });
    expect(within(dialog).getByRole("heading", { name: "Reject deployment" })).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Reason (required)"), "Not compliant");
    await user.click(within(dialog).getByRole("button", { name: "Reject" }));
    expect(await screen.findByText(/Nothing waiting for your decision/)).toBeInTheDocument();
  });

  it("falls back to the approval ID when the optional request name is empty", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approvals", () =>
        HttpResponse.json({
          approvals: [{
            id: "ap-empty-name",
            orgId: "acme",
            action: "deploy",
            requester: "jane@acme.example",
            createdAt: new Date().toISOString(),
            state: "pending",
          }],
        }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Approve" }));

    const dialog = screen.getByRole("dialog", { name: "Approval decision" });
    expect(within(dialog).getByText("ap-empty-name")).toBeInTheDocument();
  });

  it("cancels a decision without submitting", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu");
    await user.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = screen.getByRole("dialog", { name: "Approval decision" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Approval decision" })).not.toBeInTheDocument();
    expect(screen.getByText("Deploy postgresql-aws 16.3 to eks-prod-eu")).toBeInTheDocument();
  });

  it("keeps decision API errors inline in the modal", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.post("*/api/v1/tenants/acme/approvals/:id/decide", () =>
        HttpResponse.json({ title: "Error", status: 500, detail: "decision boom" }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu");
    await user.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = screen.getByRole("dialog", { name: "Approval decision" });
    await user.type(within(dialog).getByLabelText("Reason (required)"), "Looks good");
    await user.click(within(dialog).getByRole("button", { name: "Approve" }));
    expect(await within(dialog).findByText(/decision boom/)).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Approval decision" })).toBeInTheDocument();
  });

  it("submits only once for back-to-back decision clicks", async () => {
    const { http, HttpResponse } = await import("msw");
    const bodies: unknown[] = [];
    mockServer.use(
      http.post("*/api/v1/tenants/acme/approvals/:id/decide", async ({ request }) => {
        const body = await request.json() as { approve: boolean; reason: string };
        bodies.push(body);
        await new Promise((resolve) => setTimeout(resolve, 10));
        return HttpResponse.json({
          approval: {
            id: "ap-1",
            orgId: "acme",
            action: "deploy",
            name: "Deploy postgresql-aws 16.3 to eks-prod-eu",
            requester: "jane@acme.example",
            createdAt: new Date().toISOString(),
            state: body.approve ? "approved" : "rejected",
          },
        });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu");
    await user.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = screen.getByRole("dialog", { name: "Approval decision" });
    await user.type(within(dialog).getByLabelText("Reason (required)"), "Concurrent QA");

    act(() => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Approve" }));
      fireEvent.click(within(dialog).getByRole("button", { name: "Reject" }));
    });

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({ approve: true, reason: "Concurrent QA" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("requested tab shows own requests including rejected with reason", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Deploy postgresql-aws 16.3 to eks-prod-eu");
    await user.click(screen.getByRole("button", { name: "Requested" }));
    expect(await screen.findByText("Deploy nginx-ingress to kind-dev")).toBeInTheDocument();
    expect(screen.getByText("Vend tenant zone acme-analytics")).toBeInTheDocument();
    expect(screen.queryByText("Deploy postgresql-aws 16.3 to eks-prod-eu")).not.toBeInTheDocument();
    expect(screen.getByText("Use the platform-managed ingress instead.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
  });

  it("shows an empty state when a view has no requests", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approvals", () =>
        HttpResponse.json({ approvals: [] }),
      ),
    );
    renderPage();
    expect(await screen.findByText(/Nothing waiting for your decision/)).toBeInTheDocument();
  });

  it("renders an error message when the API fails", async () => {
    const { http, HttpResponse } = await import("msw");
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approvals", () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );
    renderPage();
    const alert = await screen.findByText(/Failed to load approvals: boom/);
    expect(within(alert).getByText(/boom/)).toBeInTheDocument();
  });
});
