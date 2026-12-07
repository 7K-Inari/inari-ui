import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GitOpsRepoNewPage } from "@/pages/settings/org/git/gitops-repo-new";

describe("GitOpsRepoNewPage", () => {
  it("shows the mapped template picker while keeping unavailable actions disabled", () => {
    render(<GitOpsRepoNewPage />);

    expect(screen.getByText("Govern / Settings / Org / Git / New")).toHaveClass("page-header-breadcrumb");
    expect(screen.getByRole("heading", { name: "New GitOps Repository" })).toBeInTheDocument();
    expect(screen.getByText("gitops-repo")).toBeInTheDocument();
    expect(screen.getByText("gitops-repo-with-argocd-project")).toBeInTheDocument();
    for (const badge of screen.getAllByText("Built-in")) {
      expect(badge).toHaveClass("badge-info");
    }
    const actions = screen.getAllByRole("button", { name: "Use Template" });
    expect(actions).toHaveLength(2);
    for (const action of actions) {
      expect(action).toHaveClass("btn-accent", "btn-sm");
      expect(action).toBeDisabled();
    }
    expect(screen.getByText("More templates coming in M2.")).toBeInTheDocument();
  });
});
