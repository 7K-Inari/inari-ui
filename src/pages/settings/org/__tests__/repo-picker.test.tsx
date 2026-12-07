import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { GitRepoViewModel } from "@/api/git-repos";
import { RepoPicker } from "@/pages/settings/org/git/repo-picker";

function repo(overrides: Partial<GitRepoViewModel>): GitRepoViewModel {
  return {
    id: "repo-baseline",
    orgId: "acme",
    name: "baseline",
    repo: "acme/baseline",
    provider: "github",
    scope: "platform",
    teamId: null,
    commitPolicy: "direct",
    baseBranch: "main",
    isDefault: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("RepoPicker", () => {
  it("renders one visible and accessible name per option and preserves selection", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <RepoPicker
        repos={[
          repo({}),
          repo({
            id: "repo-alpha",
            name: "team-alpha-gitops",
            repo: "acme/team-alpha-gitops",
            scope: "team",
            teamId: "team-alpha",
            commitPolicy: "pull_request",
            isDefault: false,
          }),
        ]}
        teams={[{ id: "team-alpha", displayName: "Team Alpha" }]}
        selectedId="repo-baseline"
        onSelect={onSelect}
      />,
    );

    expect(screen.getByText("baseline")).toBeInTheDocument();
    expect(screen.getByText("team-alpha-gitops")).toBeInTheDocument();
    const baselineRadio = screen.getByRole("radio", { name: "baseline" });
    const alphaRadio = screen.getByRole("radio", { name: "team-alpha-gitops" });
    expect(baselineRadio).toBeChecked();
    expect(alphaRadio).not.toBeChecked();
    const baseline = baselineRadio.closest<HTMLElement>(".repo-option")!;
    const alpha = alphaRadio.closest<HTMLElement>(".repo-option")!;
    expect(baseline).toHaveClass("repo-option-selected");
    expect(within(baseline).getByText("platform")).toHaveClass("badge-accent");
    expect(within(baseline).getByText("Direct")).toHaveClass("badge-neutral");
    expect(within(baseline).getByText("Default")).toHaveClass("badge-success");
    expect(within(alpha).getByText("team")).toHaveClass("badge-neutral");
    expect(within(alpha).getByText("PR")).toHaveClass("badge-warning");
    expect(within(alpha).getByText("owned by Team Alpha")).toBeInTheDocument();

    await user.click(alphaRadio);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("repo-alpha");
  });
});
