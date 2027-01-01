import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DoraViewContent } from "@/pages/adoption/dora-page";
import { unknownDora } from "@/mocks/fixtures/adoption";

describe("DoraViewContent", () => {
  it("shows all five definitions and unknown/no_reviewed_result without healthy zeros", () => {
    render(<DoraViewContent view={unknownDora("2026-12")} />);
    for (const title of [
      "Change lead time",
      "Deployment frequency",
      "Failed deployment recovery time",
      "Change fail rate",
      "Deployment rework rate",
    ]) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    expect(screen.getByText(/commit on main to its stable production deployment/)).toBeInTheDocument();
    expect(screen.getByText(/stable production deployments per week/)).toBeInTheDocument();
    expect(screen.getAllByText(/Unknown — no reviewed result/)).toHaveLength(5);
    expect(screen.getAllByText("no_reviewed_result")).toHaveLength(5);
    expect(screen.getByText("2026-12-01T00:00:00.000Z")).toBeInTheDocument();
    expect(screen.getByText("2027-01-01T00:00:00.000Z")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("0 deployments");
    expect(document.body).not.toHaveTextContent("Healthy");
  });
});
