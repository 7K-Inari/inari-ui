import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AdoptionViewContent } from "@/pages/adoption/adoption-view";
import { CountMetricCard } from "@/pages/adoption/metric-card";
import {
  freshAdoption,
  instanceAdoption,
  missingHistoryAdoption,
  smallCohortAdoption,
  staleAdoption,
  unknownAdoption,
  zeroAdoption,
} from "@/mocks/fixtures/adoption";

describe("AdoptionViewContent", () => {
  it("shows exact UTC window, freshness, provenance, and active-user definitions", () => {
    render(<AdoptionViewContent view={freshAdoption()} />);
    expect(screen.getByText("adoption-rules-v1")).toBeInTheDocument();
    expect(screen.getAllByText("2026-10-12T12:00:00.000Z").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2026-10-13T12:00:00.000Z").length).toBeGreaterThan(0);
    expect(screen.getByText(/Start \(inclusive\)/)).toBeInTheDocument();
    expect(screen.getByText(/End \(exclusive\)/)).toBeInTheDocument();
    expect(screen.getByText(/Last successful refresh/)).toBeInTheDocument();
    expect(screen.getByText(/Source watermark/)).toBeInTheDocument();
    expect(screen.getByText(/Coverage start/)).toBeInTheDocument();
    expect(screen.getByText(/successful, user-initiated reads or writes/)).toBeInTheDocument();
    expect(screen.getByText(/Token refresh, polling, automation, and logins do not count/)).toBeInTheDocument();
  });

  it("keeps registered, connected, recently active, and actively managed clusters separate", () => {
    render(<AdoptionViewContent view={freshAdoption()} />);
    expect(screen.getByTestId("clusters-registered")).toHaveTextContent("8");
    expect(screen.getByTestId("clusters-currently-connected")).toHaveTextContent("6");
    expect(screen.getByTestId("clusters-recently-active")).toHaveTextContent("4");
    expect(screen.getByTestId("clusters-actively-managed")).toHaveTextContent("5");
    expect(screen.getByText(/Observed at/)).toBeInTheDocument();
    expect(screen.getByText(/Recent window start/)).toBeInTheDocument();
  });

  it("distinguishes eligible, configured, used, and numerator/denominator for only the approved features", () => {
    render(<AdoptionViewContent view={freshAdoption()} />);
    const deployments = screen.getByTestId("feature-deployments");
    expect(deployments).toHaveTextContent("Enabled / eligible");
    expect(deployments).toHaveTextContent("Configured");
    expect(deployments).toHaveTextContent("Used");
    expect(deployments).toHaveTextContent("1 / 1");
    expect(deployments).toHaveTextContent("100%");
    expect(screen.getByTestId("feature-approvals")).toHaveTextContent("0%");
    expect(screen.getByTestId("feature-fleet_rollouts")).toHaveTextContent("Not applicable — no eligible organizations");
    expect(screen.getByTestId("feature-fleet_rollouts")).toHaveTextContent("0 / 0");
  });

  it("presents fresh zero as a valid zero rather than unknown or unhealthy", () => {
    render(<AdoptionViewContent view={zeroAdoption()} />);
    expect(screen.getByTestId("metric-active-users")).toHaveTextContent("0");
    expect(screen.getByTestId("metric-active-users")).toHaveTextContent("No qualifying activity");
    expect(screen.getByTestId("feature-deployments")).toHaveTextContent("0%");
    expect(screen.getByTestId("feature-deployments")).toHaveTextContent("No qualifying use");
  });

  it("keeps unknown values unavailable and explains the exact reason without a zero fallback", () => {
    render(<AdoptionViewContent view={unknownAdoption("actor_class_unknown")} />);
    const users = screen.getByTestId("metric-active-users");
    expect(users).toHaveTextContent("Unknown");
    expect(users).toHaveTextContent("actor_class_unknown");
    expect(users).toHaveTextContent("—");
    expect(users).not.toHaveTextContent("0 users");
  });

  it("shows actual small-cohort values at 1 and 4 and no flag at 0 or 5", () => {
    const { rerender } = render(<AdoptionViewContent view={smallCohortAdoption(4)} />);
    expect(screen.getByTestId("metric-active-users")).toHaveTextContent("4");
    expect(screen.getByTestId("metric-active-users")).toHaveTextContent("Small cohort (1–4 users)");
    rerender(<AdoptionViewContent view={smallCohortAdoption(5)} />);
    expect(screen.queryByText(/Small cohort/)).not.toBeInTheDocument();
    rerender(<AdoptionViewContent view={zeroAdoption()} />);
    expect(screen.queryByText(/Small cohort/)).not.toBeInTheDocument();
  });

  it("keeps the current value when previous history is missing and marks only the trend unknown", () => {
    render(<AdoptionViewContent view={missingHistoryAdoption()} />);
    const users = screen.getByTestId("metric-active-users");
    expect(users).toHaveTextContent("12");
    expect(users).toHaveTextContent("Previous equivalent UTC window unavailable");
    expect(users).toHaveTextContent("insufficient_history");
  });

  it("preserves absolute change with a zero baseline and never renders Infinity or NaN", () => {
    render(<AdoptionViewContent view={freshAdoption()} />);
    const logins = screen.getByTestId("metric-logins");
    expect(logins).toHaveTextContent("+20");
    expect(logins).toHaveTextContent("Relative change unavailable — previous value was zero");
    expect(document.body).not.toHaveTextContent("Infinity");
    expect(document.body).not.toHaveTextContent("NaN");
  });

  it("shows stale current status and a separately timestamped last-good value", () => {
    render(<AdoptionViewContent view={staleAdoption()} lastGood={freshAdoption()} />);
    const users = screen.getByTestId("metric-active-users");
    expect(users).toHaveTextContent("Unknown");
    expect(users).toHaveTextContent("stale");
    expect(users).toHaveTextContent("Last known value: 12");
    expect(users).toHaveTextContent("2026-10-13T12:00:00.000Z");
  });

  it("keeps unknown organization activity in organization scope without inventing false", () => {
    render(<AdoptionViewContent view={unknownAdoption()} scope="organization" />);
    expect(screen.getByTestId("metric-organization-active")).toHaveTextContent("Unknown");
    expect(screen.getByTestId("metric-organization-active")).not.toHaveTextContent("No");
    expect(screen.queryByTestId("metric-active-organizations")).not.toBeInTheDocument();
  });

  it("does not label a fresh current value as also being last known", () => {
    render(<AdoptionViewContent view={freshAdoption()} lastGood={freshAdoption()} />);
    expect(screen.queryByText(/Last known value/)).not.toBeInTheDocument();
  });

  it("uses the independent instance distinct count rather than summing organization rows", () => {
    render(<AdoptionViewContent view={instanceAdoption()} />);
    expect(screen.getByTestId("metric-active-users")).toHaveTextContent("7");
    expect(screen.getByTestId("metric-active-users")).not.toHaveTextContent("9");
    expect(screen.getByTestId("metric-active-organizations")).toHaveTextContent("2");
  });
});

describe("CountMetricCard request-state boundary", () => {
  it("does not reuse a last-good value when its request identity is absent", () => {
    render(<CountMetricCard label="Active users" metric={unknownAdoption().activeUsers} />);
    expect(screen.queryByText(/Last known value/)).not.toBeInTheDocument();
  });
});
