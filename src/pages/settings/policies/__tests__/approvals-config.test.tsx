import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { ApprovalConfig, ConfigOutputBody } from "@/api/policies";
import { policyMockControl } from "@/mocks/fixtures/m6";
import { mockServer } from "@/mocks/server";
import { ApprovalsConfigPage } from "@/pages/settings/policies/approvals-config";

let mockParsedToken: Record<string, unknown> | undefined = {
  organization: {
    acme: { name: "Acme", roles: ["admin"] },
    globex: { name: "Globex", roles: ["admin"] },
  },
};
let mockTenant = "acme";
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token", parsedToken: mockParsedToken }),
}));
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: mockTenant }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  policyMockControl.reset();
});
beforeEach(() => {
  mockTenant = "acme";
  mockParsedToken = {
    organization: {
      acme: { name: "Acme", roles: ["admin"] },
      globex: { name: "Globex", roles: ["admin"] },
    },
  };
  policyMockControl.reset();
});
afterAll(() => mockServer.close());

function pageElement() {
  return (
    <MemoryRouter initialEntries={[`/${mockTenant}/settings/policies/approvals`]}>
      <Routes>
        <Route path="/:tenant/settings/policies/approvals" element={<ApprovalsConfigPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function renderPage() {
  return render(pageElement());
}

function seededRecord(): ConfigOutputBody {
  const record = policyMockControl.getState().approvalConfigs.acme;
  if (!record) throw new Error("missing seeded acme approval config");
  return record;
}

describe("ApprovalsConfigPage", () => {
  it("renders every canonical field and the non-activation note", async () => {
    renderPage();
    expect(await screen.findByLabelText("Approval TTL (Go duration)")).toHaveValue("48h");
    expect(screen.getByLabelText("Default approval policy")).toHaveValue("peer");
    expect(screen.getByLabelText("Require four-eyes approval for high-risk IAM changes")).not.toBeChecked();
    expect(screen.getByLabelText("Threshold kind 1")).toHaveValue("cost");
    expect(screen.getByLabelText("Threshold greater than 1")).toHaveValue(1000);
    expect(screen.getByLabelText("Threshold policy 1")).toHaveValue("platform-admin");
    expect(screen.getByLabelText("Group name 1")).toHaveValue("sre");
    expect(screen.getByLabelText("Group subjects 1")).toHaveValue("user:a\nuser:b");
    expect(screen.getByLabelText("Auto-approve kind 1")).toHaveValue("catalog_item");
    expect(screen.getByLabelText("Auto-approve item IDs 1")).toHaveValue("item-dev\nitem-sandbox");
    expect(screen.getByText(/does not activate runtime threshold/i)).toBeInTheDocument();
    expect(screen.getByText(/^Last updated /)).toBeInTheDocument();
    expect(screen.queryByText(/updated by|unknown/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /approvals inbox/ })).toHaveAttribute("href", "/acme/approvals");
  });

  it("shows exact built-in defaults with a null update timestamp", async () => {
    mockTenant = "globex";
    renderPage();
    expect(await screen.findByLabelText("Approval TTL (Go duration)")).toHaveValue("168h0m0s");
    expect(screen.getByLabelText("Default approval policy")).toHaveValue("auto");
    expect(screen.getByText("Built-in defaults; not saved yet.")).toBeInTheDocument();
    expect(screen.getByText("No thresholds.")).toBeInTheDocument();
    expect(screen.getByText("No approver groups.")).toBeInTheDocument();
    expect(screen.getByText("No auto-approve rules.")).toBeInTheDocument();
  });

  it("edits every field and sends one complete nested replacement", async () => {
    const bodies: unknown[] = [];
    const expected: ApprovalConfig = {
      defaultPolicy: "platform-admin",
      approvalTtl: "72h",
      iamFourEyes: true,
      thresholds: [
        { kind: "latency", gt: 2000, policy: "peer" },
        { kind: "risk", gt: 7, policy: "peer" },
      ],
      approverGroups: [{ name: "platform", subjects: ["user:c", "user:d"] }],
      autoApprove: [{ kind: "service", itemIds: ["service-dev", "service-test"] }],
    };
    const updated: ConfigOutputBody = {
      orgId: "org:acme",
      config: expected,
      updatedAt: "2026-10-13T13:00:00Z",
    };
    mockServer.use(
      http.put("*/api/v1/tenants/acme/approval-config", async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(updated);
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(await screen.findByLabelText("Default approval policy"), "platform-admin");
    const ttl = screen.getByLabelText("Approval TTL (Go duration)");
    await user.clear(ttl);
    await user.type(ttl, "72h");
    await user.click(screen.getByLabelText("Require four-eyes approval for high-risk IAM changes"));
    const kind = screen.getByLabelText("Threshold kind 1");
    await user.clear(kind);
    await user.type(kind, "latency");
    const gt = screen.getByLabelText("Threshold greater than 1");
    await user.clear(gt);
    await user.type(gt, "2000");
    await user.selectOptions(screen.getByLabelText("Threshold policy 1"), "peer");
    const groupName = screen.getByLabelText("Group name 1");
    await user.clear(groupName);
    await user.type(groupName, "platform");
    const subjects = screen.getByLabelText("Group subjects 1");
    await user.clear(subjects);
    await user.type(subjects, "user:c\nuser:d");
    const ruleKind = screen.getByLabelText("Auto-approve kind 1");
    await user.clear(ruleKind);
    await user.type(ruleKind, "service");
    const itemIds = screen.getByLabelText("Auto-approve item IDs 1");
    await user.clear(itemIds);
    await user.type(itemIds, "service-dev\nservice-test");
    await user.click(screen.getByRole("button", { name: "Save configuration" }));

    expect(await screen.findByText("Configuration saved.")).toBeInTheDocument();
    expect(bodies).toEqual([{ config: expected }]);
    expect(bodies[0]).not.toHaveProperty("defaultPolicy");
    expect(bodies[0]).not.toHaveProperty("orgId");
    expect(bodies[0]).not.toHaveProperty("updatedBy");
    expect(bodies[0]).not.toHaveProperty("updatedAt");
    expect(bodies[0]).not.toHaveProperty("autoApproveRules");
  });

  it("adds, removes, and clears every optional list", async () => {
    const before = seededRecord();
    const user = userEvent.setup();
    renderPage();
    await screen.findByLabelText("Approval TTL (Go duration)");
    await user.click(screen.getByRole("button", { name: "Add threshold" }));
    await user.click(screen.getByRole("button", { name: "Add group" }));
    await user.click(screen.getByRole("button", { name: "Add rule" }));
    expect(screen.getByLabelText("Threshold kind 3")).toBeInTheDocument();
    expect(screen.getByLabelText("Group name 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Auto-approve kind 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove threshold 3" }));
    await user.click(screen.getByRole("button", { name: "Remove group 2" }));
    await user.click(screen.getByRole("button", { name: "Remove rule 2" }));
    await user.click(screen.getByRole("button", { name: "Remove threshold 2" }));
    await user.click(screen.getByRole("button", { name: "Remove threshold 1" }));
    await user.click(screen.getByRole("button", { name: "Remove group 1" }));
    await user.click(screen.getByRole("button", { name: "Remove rule 1" }));
    await user.click(screen.getByRole("button", { name: "Save configuration" }));

    expect(await screen.findByText("Configuration saved.")).toBeInTheDocument();
    const saved = policyMockControl.getState().approvalConfigs.acme;
    expect(saved?.config.thresholds).toEqual([]);
    expect(saved?.config.approverGroups).toEqual([]);
    expect(saved?.config.autoApprove).toEqual([]);
    expect(saved?.config.defaultPolicy).toBe(before.config.defaultPolicy);
  });

  it("keeps an invalid draft on the client and does not write it", async () => {
    const before = seededRecord();
    const user = userEvent.setup();
    renderPage();
    await screen.findByLabelText("Approval TTL (Go duration)");
    await user.click(screen.getByRole("button", { name: "Add group" }));
    await user.click(screen.getByRole("button", { name: "Save configuration" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Approver group 2 needs a name.");
    expect(screen.getByLabelText("Group name 2")).toHaveValue("");
    expect(policyMockControl.getState().approvalConfigs.acme?.updatedAt).toBe(before.updatedAt);
  });

  it.each([422, 403])("retains edits and server detail on a %i response", async (status) => {
    mockServer.use(
      http.put("*/api/v1/tenants/acme/approval-config", () =>
        HttpResponse.json({ status, detail: `approval write rejected ${status}` }, { status }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    const ttl = await screen.findByLabelText("Approval TTL (Go duration)");
    await user.clear(ttl);
    await user.type(ttl, "72h");
    await user.click(screen.getByRole("button", { name: "Save configuration" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(`approval write rejected ${status}`);
    expect(ttl).toHaveValue("72h");
    expect(screen.queryByText("Configuration saved.")).not.toBeInTheDocument();
  });

  it("disables controls during save and prevents duplicate submissions", async () => {
    let release: (() => void) | null = null;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const bodies: unknown[] = [];
    mockServer.use(
      http.put("*/api/v1/tenants/acme/approval-config", async ({ request }) => {
        bodies.push(await request.json());
        await gate;
        return HttpResponse.json(seededRecord());
      }),
    );
    const user = userEvent.setup();
    renderPage();
    const ttl = await screen.findByLabelText("Approval TTL (Go duration)");
    await user.clear(ttl);
    await user.type(ttl, "72h");
    await user.click(screen.getByRole("button", { name: "Save configuration" }));
    const saving = await screen.findByRole("button", { name: "Saving…" });
    expect(saving).toBeDisabled();
    expect(ttl).toBeDisabled();
    await user.click(saving);
    expect(bodies).toHaveLength(1);
    await act(async () => { release?.(); await gate; });
    expect(await screen.findByText("Configuration saved.")).toBeInTheDocument();
    expect(bodies).toHaveLength(1);
  });

  it("keeps every control read-only for an org viewer", async () => {
    mockParsedToken = {};
    renderPage();
    expect(await screen.findByLabelText("Approval TTL (Go duration)")).toBeDisabled();
    expect(screen.getByLabelText("Default approval policy")).toBeDisabled();
    expect(screen.getByLabelText("Require four-eyes approval for high-risk IAM changes")).toBeDisabled();
    expect(screen.getByLabelText("Threshold kind 1")).toBeDisabled();
    expect(screen.getByLabelText("Group subjects 1")).toBeDisabled();
    expect(screen.getByLabelText("Auto-approve item IDs 1")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save configuration" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Add |Remove /})).not.toBeInTheDocument();
    expect(screen.getByText(/read-only/i)).toBeInTheDocument();
  });

  it("clears an unsaved draft when the tenant changes", async () => {
    const user = userEvent.setup();
    const view = renderPage();
    const ttl = await screen.findByLabelText("Approval TTL (Go duration)");
    await user.clear(ttl);
    await user.type(ttl, "72h");
    mockTenant = "globex";
    view.rerender(pageElement());
    expect(await screen.findByLabelText("Approval TTL (Go duration)")).toHaveValue("168h0m0s");
    expect(screen.getByRole("button", { name: "Save configuration" })).toBeDisabled();
    expect(screen.queryByDisplayValue("72h")).not.toBeInTheDocument();
  });

  it("does not let a late acme response overwrite globex", async () => {
    let release: (() => void) | null = null;
    let acmeStarted = false;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approval-config", async () => {
        acmeStarted = true;
        await gate;
        return HttpResponse.json(seededRecord());
      }),
    );
    const view = renderPage();
    await waitFor(() => expect(acmeStarted).toBe(true));
    mockTenant = "globex";
    view.rerender(pageElement());
    expect(await screen.findByLabelText("Approval TTL (Go duration)")).toHaveValue("168h0m0s");
    await act(async () => { release?.(); await gate; });
    expect(screen.getByLabelText("Approval TTL (Go duration)")).toHaveValue("168h0m0s");
    expect(screen.queryByDisplayValue("48h")).not.toBeInTheDocument();
  });
});
