import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { GitSettingsPage } from "@/pages/settings/org/git";
import { gitReposMockControl } from "@/mocks/fixtures/git-repos";
import { policyMockControl } from "@/mocks/fixtures/m6";
import { mockServer } from "@/mocks/server";

let mockParsedToken: Record<string, unknown> | undefined = {
  organization: { acme: { name: "Acme", roles: ["admin"] } },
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
  gitReposMockControl.reset();
});
beforeEach(() => {
  mockParsedToken = { organization: { acme: { name: "Acme", roles: ["admin"] } } };
  mockTenant = "acme";
  policyMockControl.reset();
  gitReposMockControl.reset();
});
afterAll(() => mockServer.close());

function renderPage() {
  return render(
    <MemoryRouter initialEntries={[`/${mockTenant}/settings/org/git`]}>
      <Routes>
        <Route path="/:tenant/settings/org/git" element={<GitSettingsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GitSettingsPage (repo registry)", () => {
  it("lists the org's git repos with scope/policy/default badges", async () => {
    renderPage();
    expect(screen.getByText("Govern / Settings / Org / Git").closest(".page-header-breadcrumb")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Back to overview" })).toHaveAttribute("href", "/acme/overview");
    expect(screen.getByRole("heading", { name: "Git repositories" })).toBeInTheDocument();
    expect(await screen.findByText("baseline")).toBeInTheDocument();
    expect(document.querySelector(".git-repositories-card > .datatable")).not.toBeNull();
    expect(screen.getByRole("button", { name: "+ Register Existing" })).toHaveClass("btn-ghost", "btn-sm");
    expect(screen.getByText("team-alpha-gitops")).toBeInTheDocument();
    expect(screen.getByText("team-beta-gitops")).toBeInTheDocument();
    // Default badge on baseline
    const baselineRow = screen.getByText("baseline").closest("tr")!;
    expect(within(baselineRow).getByText(/default/i)).toBeInTheDocument();
    // Scope badges
    expect(within(baselineRow).getByText(/platform/i)).toBeInTheDocument();
  });

  it("shows loaded org defaults in the canonical summary", async () => {
    renderPage();
    const heading = await screen.findByRole("heading", { name: "Organization defaults" });
    const card = heading.closest<HTMLElement>(".card")!;
    expect(screen.getByText("Org defaults")).toHaveClass("mono-label");
    expect(within(card).getByText("Default commit policy for new repos and Git organization for scaffolded repos.")).toBeInTheDocument();
    expect(await within(card).findByText("Commit policy default", { selector: "dt" })).toHaveClass("mono-label");
    expect(within(card).getByText("Scaffold git org", { selector: "dt" })).toHaveClass("mono-label");
    expect(await within(card).findByText("pull_request")).toHaveClass("font-mono");
    expect(within(card).getByText("acme-scaffolding")).toHaveClass("font-mono");
    expect(within(card).getByRole("button", { name: "Edit Defaults" })).toHaveClass("btn-ghost", "btn-sm");
  });

  it("cancels org default edits without changing the loaded summary or sending PUT", async () => {
    const { http, HttpResponse } = await import("msw");
    let putCalls = 0;
    mockServer.use(http.put("*/api/v1/tenants/acme/git-config", () => {
      putCalls += 1;
      return new HttpResponse(null, { status: 204 });
    }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Edit Defaults" }));
    await user.selectOptions(screen.getByLabelText("Commit policy default"), "direct");
    await user.clear(screen.getByLabelText("Scaffold git org"));
    await user.type(screen.getByLabelText("Scaffold git org"), "acme/unsaved");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const card = (await screen.findByRole("heading", { name: "Organization defaults" })).closest<HTMLElement>(".card")!;
    expect(within(card).getByText("pull_request")).toBeInTheDocument();
    expect(within(card).getByText("acme-scaffolding")).toBeInTheDocument();
    expect(within(card).queryByText("acme/unsaved")).not.toBeInTheDocument();
    expect(putCalls).toBe(0);
  });

  it("saves org defaults with the existing PUT body and updates the summary", async () => {
    const { http, HttpResponse } = await import("msw");
    const bodies: unknown[] = [];
    mockServer.use(http.put("*/api/v1/tenants/acme/git-config", async ({ request }) => {
      bodies.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Edit Defaults" }));
    await user.selectOptions(screen.getByLabelText("Commit policy default"), "direct");
    await user.clear(screen.getByLabelText("Scaffold git org"));
    await user.type(screen.getByLabelText("Scaffold git org"), "acme/new-state");
    await user.click(screen.getByRole("button", { name: "Save Defaults" }));
    const card = (await screen.findByRole("heading", { name: "Organization defaults" })).closest<HTMLElement>(".card")!;
    expect(await within(card).findByText("acme/new-state")).toBeInTheDocument();
    expect(within(card).getByText("direct")).toBeInTheDocument();
    expect(within(card).getByText("Defaults saved.")).toBeInTheDocument();
    expect(bodies).toEqual([{
      repo: "acme/acme-inari-state",
      baseBranch: "main",
      commitPolicy: "direct",
      scaffoldGitOrg: "acme/new-state",
    }]);
  });

  it("resets unsaved org defaults when the tenant changes", async () => {
    const { http, HttpResponse } = await import("msw");
    let putCalls = 0;
    mockParsedToken = {
      organization: {
        acme: { name: "Acme", roles: ["admin"] },
        globex: { name: "Globex", roles: ["admin"] },
      },
    };
    mockServer.use(
      http.get("*/api/v1/tenants/globex/git-config", () => HttpResponse.json({
        config: {
          orgId: "globex",
          repo: "globex/globex-state",
          baseBranch: "main",
          commitPolicy: "direct",
          scaffoldGitOrg: "globex-scaffolding",
        },
      })),
      http.put("*/api/v1/tenants/:org/git-config", () => {
        putCalls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const view = renderPage();
    await user.click(await screen.findByRole("button", { name: "Edit Defaults" }));
    await user.clear(screen.getByLabelText("Scaffold git org"));
    await user.type(screen.getByLabelText("Scaffold git org"), "acme/unsaved");

    mockTenant = "globex";
    view.rerender(
      <MemoryRouter initialEntries={["/globex/settings/org/git"]}>
        <Routes>
          <Route path="/:tenant/settings/org/git" element={<GitSettingsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByDisplayValue("acme/unsaved")).not.toBeInTheDocument();
    const card = screen.getByRole("heading", { name: "Organization defaults" }).closest<HTMLElement>(".card")!;
    expect(within(card).queryByText("acme/acme-inari-state")).not.toBeInTheDocument();
    expect(await within(card).findByText("globex-scaffolding")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Defaults" })).toBeInTheDocument();
    expect(putCalls).toBe(0);
  });

  it("keeps long Unicode org defaults intact and submits once on a double click", async () => {
    const { http, HttpResponse } = await import("msw");
    const value = `組織/🚀-${"x".repeat(180)}`;
    const bodies: unknown[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(http.put("*/api/v1/tenants/acme/git-config", async ({ request }) => {
      bodies.push(await request.json());
      await gate;
      return new HttpResponse(null, { status: 204 });
    }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Edit Defaults" }));
    await user.clear(screen.getByLabelText("Scaffold git org"));
    await user.type(screen.getByLabelText("Scaffold git org"), value);
    const save = screen.getByRole("button", { name: "Save Defaults" });
    try {
      await user.dblClick(save);
      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(save).toBeDisabled();
    } finally {
      release();
    }
    expect(await screen.findByText(value)).toBeInTheDocument();
    expect(bodies).toEqual([{
      repo: "acme/acme-inari-state",
      baseBranch: "main",
      commitPolicy: "pull_request",
      scaffoldGitOrg: value,
    }]);
  });

  it("keeps a pending org defaults save open and surfaces its failure", async () => {
    const { http, HttpResponse } = await import("msw");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(http.put("*/api/v1/tenants/acme/git-config", async () => {
      await gate;
      return HttpResponse.json({ message: "save boom" }, { status: 500 });
    }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Edit Defaults" }));
    await user.clear(screen.getByLabelText("Scaffold git org"));
    await user.type(screen.getByLabelText("Scaffold git org"), "acme/new-state");
    await user.click(screen.getByRole("button", { name: "Save Defaults" }));
    await screen.findByRole("button", { name: "Saving…" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    try {
      expect(cancel).toBeDisabled();
      await user.click(cancel);
    } finally {
      release();
    }
    expect(await screen.findByText("save boom")).toBeInTheDocument();
    expect(screen.getByLabelText("Scaffold git org")).toHaveValue("acme/new-state");
    expect(screen.getByRole("button", { name: "Save Defaults" })).toBeEnabled();
  });

  it("keeps org defaults read-only for an org viewer", async () => {
    mockParsedToken = {};
    renderPage();
    const heading = await screen.findByRole("heading", { name: "Organization defaults" });
    const card = heading.closest<HTMLElement>(".card")!;
    expect(await within(card).findByText("acme-scaffolding")).toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Edit Defaults" })).not.toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Save Defaults" })).not.toBeInTheDocument();
  });

  it("has a New GitOps Repo button linking to the scaffold wizard route", async () => {
    renderPage();
    const cta = await screen.findByRole("link", { name: /new gitops repo/i });
    expect(cta).toHaveAttribute("href", "/acme/settings/org/git/new");
  });

  it("opens the register-existing modal", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByRole("button", { name: /register existing/i }));
    const modal = await screen.findByRole("dialog", { name: /register existing repository/i });
    expect(within(modal).getByRole("button", { name: "Cancel" })).toHaveClass("btn-secondary");
    expect(within(modal).getByRole("button", { name: "Register Repo" })).toHaveClass("btn-glow-accent");
    await user.click(within(modal).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /register existing repository/i })).not.toBeInTheDocument());
    expect(gitReposMockControl.getState().repos.acme).toHaveLength(3);
  });

  it("registers a new repo via the modal", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByRole("button", { name: /register existing/i }));
    await user.type(screen.getByLabelText(/display name/i), "team-gamma-gitops");
    await user.type(screen.getByLabelText(/^repository/i), "acme/team-gamma-gitops");
    await user.selectOptions(screen.getByLabelText(/owning team/i), "team-platform");
    await user.click(screen.getByRole("button", { name: /^register repo$/i }));
    await waitFor(() =>
      expect(screen.getByText("team-gamma-gitops")).toBeInTheDocument(),
    );
  });

  it("registers only once on a double click with the existing request body", async () => {
    const { http, HttpResponse } = await import("msw");
    const { registerGitRepoMock } = await import("@/mocks/fixtures/git-repos");
    const bodies: Parameters<typeof registerGitRepoMock>[1][] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(http.post("*/api/v1/tenants/acme/git-repos", async ({ request }) => {
      const body = await request.json() as Parameters<typeof registerGitRepoMock>[1];
      bodies.push(body);
      await gate;
      return HttpResponse.json({ repo: registerGitRepoMock("acme", body) }, { status: 201 });
    }));
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByRole("button", { name: /register existing/i }));
    await user.type(screen.getByLabelText(/display name/i), "team-gamma-gitops");
    await user.type(screen.getByLabelText(/^repository/i), "acme/team-gamma-gitops");
    await user.selectOptions(screen.getByLabelText(/owning team/i), "team-platform");
    const register = screen.getByRole("button", { name: /^register repo$/i });
    try {
      await user.dblClick(register);
      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(register).toBeDisabled();
    } finally {
      release();
    }
    expect(await screen.findByText("team-gamma-gitops")).toBeInTheDocument();
    expect(bodies).toEqual([{
      name: "team-gamma-gitops",
      repo: "acme/team-gamma-gitops",
      scope: "team",
      teamId: "team-platform",
      commitPolicy: "pull_request",
      baseBranch: "main",
    }]);
  });

  it("keeps repository row targets at least 24px and opens the correct drawer", async () => {
    const user = userEvent.setup();
    renderPage();
    const trigger = await screen.findByRole("button", { name: "team-beta-gitops" });
    expect(trigger).toHaveClass("min-h-6", "inline-flex", "items-center");
    await user.click(trigger);
    expect(await screen.findByRole("dialog", { name: /repository settings/i })).toBeInTheDocument();
  });

  it("opens the per-repo drawer on row click and patches the policy", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByText("team-beta-gitops"));
    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByText(/repository settings/i)).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "Save Changes" })).toHaveClass("btn-glow-accent");
    expect(within(drawer).getByRole("button", { name: "Delete Repo" })).toHaveClass("btn-danger", "btn-sm");
    // Change commit policy to pull_request
    await user.selectOptions(
      within(drawer).getByLabelText(/commit policy/i),
      "pull_request",
    );
    await user.click(within(drawer).getByRole("button", { name: /save changes/i }));
    await waitFor(() => {
      const repos = gitReposMockControl.getState().repos.acme;
      expect(repos.find((r) => r.name === "team-beta-gitops")?.commitPolicy).toBe(
        "pull_request",
      );
    });
  });

  it("opens the delete modal in blocked variant when refs exist", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByText("team-alpha-gitops"));
    const drawer = await screen.findByRole("dialog");
    await user.click(within(drawer).getByRole("button", { name: /delete repo/i }));
    // Choose orphan and attempt delete — server returns 409
    const modal = await screen.findByRole("dialog", { name: /delete repository/i });
    await user.click(within(modal).getByRole("radio", { name: /orphan/i }));
    await user.click(within(modal).getByRole("button", { name: /^delete repo$/i }));
    const blocked = await screen.findByRole("dialog", { name: /cannot delete repository/i });
    expect(within(blocked).getByRole("alert")).toHaveClass("alert");
    expect(within(blocked).getByRole("alert")).not.toHaveClass("alert-warning");
    expect(within(blocked).getByText(/repo in use by 5 workload/i)).toBeInTheDocument();
    expect(within(blocked).getByRole("button", { name: "Understood" })).toHaveClass("btn-secondary");
    expect(within(blocked).queryByRole("button", { name: /^delete repo$/i })).not.toBeInTheDocument();
  });

  it("deletes a repo with force+mode=orphan after confirmation", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByText("team-alpha-gitops"));
    const drawer = await screen.findByRole("dialog");
    await user.click(within(drawer).getByRole("button", { name: /delete repo/i }));
    const modal = await screen.findByRole("dialog", { name: /delete repository/i });
    expect(within(modal).getByRole("alert")).toHaveClass("alert");
    expect(within(modal).getByRole("alert")).not.toHaveClass("alert-info");
    expect(within(modal).getByRole("button", { name: "Cancel" })).toHaveClass("btn-secondary");
    expect(within(modal).getByRole("button", { name: "Delete Repo" })).toHaveClass("btn-danger");
    await user.click(within(modal).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /delete repository/i })).not.toBeInTheDocument());
    expect(gitReposMockControl.getState().repos.acme.some((r) => r.name === "team-alpha-gitops")).toBe(true);
    await user.click(within(drawer).getByRole("button", { name: /delete repo/i }));
    // First attempt: orphan without force → blocked
    const retryModal = await screen.findByRole("dialog", { name: /delete repository/i });
    await user.click(within(retryModal).getByRole("radio", { name: /orphan/i }));
    await user.click(within(retryModal).getByRole("button", { name: /^delete repo$/i }));
    expect(await screen.findByText(/cannot delete repository/i)).toBeInTheDocument();
    // Dismiss blocked, then retry with force (the modal now sends force=true)
    await user.click(screen.getByRole("button", { name: /understood/i }));
    // The modal is still open with the repo; click delete again — this time
    // the modal should include force=true because we've seen the blocked warning.
    const modal2 = await screen.findByRole("dialog", { name: /delete repository/i });
    await user.click(within(modal2).getByRole("button", { name: /^delete repo$/i }));
    await waitFor(() => {
      const repos = gitReposMockControl.getState().repos.acme;
      expect(repos.some((r) => r.name === "team-alpha-gitops")).toBe(false);
    });
  });

  it("requires the exact repository name before a danger teardown", async () => {
    const { http, HttpResponse } = await import("msw");
    const { unregisterGitRepoMock } = await import("@/mocks/fixtures/git-repos");
    const requests: { id: string; force: string | null; mode: string | null }[] = [];
    mockServer.use(http.delete("*/api/v1/tenants/acme/git-repos/:id", ({ request: req, params }) => {
      const url = new URL(req.url);
      requests.push({
        id: String(params.id),
        force: url.searchParams.get("force"),
        mode: url.searchParams.get("mode"),
      });
      unregisterGitRepoMock("acme", String(params.id));
      return HttpResponse.json({ unregistered: true });
    }));
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    await user.click(screen.getByText("team-alpha-gitops"));
    const drawer = await screen.findByRole("dialog", { name: /repository settings/i });
    await user.click(within(drawer).getByRole("button", { name: /delete repo/i }));
    const modal = await screen.findByRole("dialog", { name: /delete repository/i });
    await user.click(within(modal).getByRole("radio", { name: "Teardown" }));
    expect(within(modal).getByRole("alert")).toHaveClass("alert");
    expect(within(modal).getByRole("alert")).not.toHaveClass("alert-danger");
    expect(within(modal).getByRole("button", { name: "Cancel" })).toHaveClass("btn-secondary");
    const teardown = within(modal).getByRole("button", { name: "Teardown" });
    expect(teardown).toHaveClass("btn-danger");
    expect(teardown).toBeDisabled();
    const confirmation = within(modal).getByLabelText('Type "team-alpha-gitops" to confirm');
    await user.type(confirmation, "wrong-name");
    expect(teardown).toBeDisabled();
    await user.clear(confirmation);
    await user.type(confirmation, "team-alpha-gitops");
    expect(teardown).toBeEnabled();
    await user.dblClick(teardown);
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toMatchObject({ force: "true", mode: "teardown" });
    await waitFor(() => expect(gitReposMockControl.getState().repos.acme.some((r) => r.name === "team-alpha-gitops")).toBe(false));
  });

  it("dismisses the delete modal before its underlying drawer with Escape", async () => {
    const originalOverflow = document.body.style.overflow;
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("baseline");
    const opener = screen.getByText("team-alpha-gitops");
    await user.click(opener);
    const drawer = await screen.findByRole("dialog", { name: /repository settings/i });
    const deleteButton = within(drawer).getByRole("button", { name: /delete repo/i });
    await user.click(deleteButton);
    expect(await screen.findByRole("dialog", { name: /delete repository/i })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /delete repository/i })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: /repository settings/i })).toBeInTheDocument();
    await waitFor(() => expect(deleteButton).toHaveFocus());
    expect(document.body.style.overflow).toBe("hidden");

    await user.click(deleteButton);
    const reopened = await screen.findByRole("dialog", { name: /delete repository/i });
    await user.click(reopened.parentElement!);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /delete repository/i })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: /repository settings/i })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /repository settings/i })).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe(originalOverflow);
    expect(opener).toHaveFocus();
  });

  it("shows a danger error with a primary retry that recovers", async () => {
    const { http, HttpResponse } = await import("msw");
    let recover = false;
    mockServer.use(http.get("*/api/v1/tenants/acme/git-repos", () => {
      if (!recover) return HttpResponse.json({ message: "boom" }, { status: 500 });
      return HttpResponse.json({ repos: [] });
    }));
    const user = userEvent.setup();
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveClass("alert-danger");
    expect(alert).toHaveTextContent("Failed to load repositories: boom");
    const retry = within(alert).getByRole("button", { name: "Retry" });
    expect(retry).toHaveClass("btn-primary", "btn-sm");
    recover = true;
    await user.click(retry);
    expect(await screen.findByText("No repositories registered")).toBeInTheDocument();
    expect(screen.queryByText(/Failed to load repositories:/)).not.toBeInTheDocument();
  });

  it("shows four skeleton rows with a visible loading status", async () => {
    const { http, HttpResponse } = await import("msw");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    mockServer.use(http.get("*/api/v1/tenants/acme/git-repos", async () => {
      await gate;
      return HttpResponse.json({ repos: [] });
    }));
    renderPage();
    try {
      const label = await screen.findByText("Loading repositories…");
      expect(label).toHaveClass("mono-label");
      expect(label).toHaveAttribute("role", "status");
      const group = label.closest<HTMLElement>("[aria-busy='true']")!;
      expect(group.querySelectorAll(".skeleton")).toHaveLength(4);
    } finally {
      release();
    }
    expect(await screen.findByText("No repositories registered")).toBeInTheDocument();
    expect(screen.queryByText("Loading repositories…")).not.toBeInTheDocument();
  });

  it("shows an empty state when no repos are registered", async () => {
    // globex has no repos — render with a different tenant mock.
    mockTenant = "globex";
    render(
      <MemoryRouter initialEntries={["/globex/settings/org/git"]}>
        <Routes>
          <Route path="/:tenant/settings/org/git" element={<GitSettingsPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const title = await screen.findByText(/no repositories registered/i);
    const empty = title.closest<HTMLElement>(".card")!;
    expect(within(empty).getByRole("button", { name: "Register Existing" })).toHaveClass("btn-secondary", "btn-sm");
    const create = within(empty).getByRole("link", { name: "New GitOps Repo" });
    expect(create).toHaveClass("btn-glow-accent", "btn-sm");
    expect(create).toHaveAttribute("href", "/globex/settings/org/git/new");
  });
});
