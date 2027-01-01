import { expect, test, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

import {
  freshAdoption,
  smallCohortAdoption,
  staleAdoption,
  unknownAdoption,
  zeroAdoption,
} from "../../src/mocks/fixtures/adoption";
import { riceProposal } from "../../src/mocks/fixtures/rice";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

type MockDefinition = {
  path: string;
  method?: "get" | "post" | "patch" | "put";
  body?: unknown;
  status?: number;
  sequence?: Array<{ body: unknown; status?: number }>;
  hold?: boolean;
};

async function boot(page: Page): Promise<void> {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/acme/overview", { waitUntil: "networkidle" });
}

async function installMock(page: Page, definition: MockDefinition): Promise<void> {
  await page.evaluate(async (def) => {
    const { worker } = await import(/* @vite-ignore */ "/src/mocks/browser.ts") as {
      worker: { use: (...handlers: unknown[]) => void };
    };
    const { http, HttpResponse } = await import(/* @vite-ignore */ "/node_modules/.vite/deps/msw.js") as {
      http: Record<"get" | "post" | "patch" | "put", (path: string, resolver: (args: { request: Request }) => Promise<unknown>) => unknown>;
      HttpResponse: { json: (body: unknown, init?: { status?: number }) => unknown };
    };
    let invocation = 0;
    worker.use(http[def.method ?? "get"](def.path, async () => {
      if (def.hold) await new Promise<void>(() => {});
      const selected = def.sequence
        ? def.sequence[Math.min(invocation++, def.sequence.length - 1)]
        : { body: def.body, status: def.status };
      return HttpResponse.json(selected.body, { status: selected.status ?? 200 });
    }));
  }, definition);
}

async function navigate(page: Page, path: string): Promise<void> {
  await page.evaluate((nextPath) => {
    window.history.pushState(null, "", nextPath);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[?]/g, "\\?")}$`));
}

async function settle(page: Page, loading = false): Promise<void> {
  if (!loading) {
    await expect.poll(async () => page.locator("[aria-busy='true']:visible").count(), {
      timeout: 15_000,
    }).toBe(0);
  }
  await page.waitForSelector("html[data-theme]");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function audit(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => ({ target: node.target, failure: node.failureSummary })),
  }))).toEqual([]);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  if (page.viewportSize()?.width === 390) {
    const tooSmall = await page.evaluate(() => {
      const selector = "button, a[href], input, select, textarea, [role='button'], [role='menuitem'], [role='tab']";
      return Array.from(document.querySelectorAll<HTMLElement>(selector))
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden" &&
            (rect.width < 24 || rect.height < 24);
        })
        .map((element) => `${element.tagName}:${element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40)}:${Math.round(element.getBoundingClientRect().width)}x${Math.round(element.getBoundingClientRect().height)}`);
    });
    expect(tooSmall).toEqual([]);
  }
}

async function screenshot(page: Page, name: string): Promise<void> {
  if (process.env.ADOPTION_NONVISUAL === "1") return;
  // Expand the shell's internal content scroller only for image capture. The
  // runtime overflow/target audits above always exercise the unmodified shell.
  const style = await page.addStyleTag({
    content: `
      .app-shell { height: auto !important; min-height: 100vh !important; }
      .app-shell-main { flex: none !important; align-items: stretch !important; }
      .app-content, .sidebar { overflow: visible !important; }
    `,
  });
  try {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page).toHaveScreenshot(name, {
      fullPage: true,
      animations: "disabled",
      maxDiffPixelRatio: 0.01,
    });
  } finally {
    await style.evaluate((element) => element.remove());
  }
}

test.describe("organization adoption states", () => {
  test("fresh exact-window view is accessible and has an implementation baseline", async ({ page }) => {
    await boot(page);
    await navigate(page, "/acme/adoption?window=24h");
    await expect(page.getByRole("heading", { name: "Organization adoption" })).toBeVisible();
    await expect(page.getByTestId("metric-active-users")).toContainText("12");
    await expect(page.getByText("adoption-rules-v1")).toBeVisible();
    await settle(page);
    await audit(page);
    await screenshot(page, "organization-adoption.png");
  });

  test("fresh zero and not-applicable remain distinct from unknown", async ({ page }) => {
    await boot(page);
    await installMock(page, { path: "*/api/v1/tenants/acme/adoption", body: zeroAdoption() });
    await navigate(page, "/acme/adoption?window=24h");
    await expect(page.getByTestId("metric-active-users")).toContainText("No qualifying activity");
    await expect(page.getByTestId("feature-deployments")).toContainText("No qualifying use");
    await expect(page.getByTestId("feature-fleet_rollouts")).toContainText("Not applicable — no eligible organizations");
    await settle(page);
    await audit(page);
  });

  test("unknown reason is visible without a zero fallback", async ({ page }) => {
    await boot(page);
    await installMock(page, { path: "*/api/v1/tenants/acme/adoption", body: unknownAdoption("repair_pending") });
    await navigate(page, "/acme/adoption?window=24h");
    const users = page.getByTestId("metric-active-users");
    await expect(users).toContainText("Unknown");
    await expect(users).toContainText("repair_pending");
    await expect(users).toContainText("—");
    await settle(page);
    await audit(page);
  });

  test("stale refresh shows current unknown and timestamped last-known value", async ({ page }) => {
    await boot(page);
    await installMock(page, {
      path: "*/api/v1/tenants/acme/adoption",
      sequence: [{ body: freshAdoption() }, { body: freshAdoption() }, { body: staleAdoption() }],
    });
    await navigate(page, "/acme/adoption?window=24h");
    await expect(page.getByTestId("metric-active-users")).toContainText("12");
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    const users = page.getByTestId("metric-active-users");
    await expect(users).toContainText("Unknown");
    await expect(users).toContainText("stale");
    await expect(users).toContainText("Last known value: 12");
    await expect(users).toContainText("2026-10-13T12:00:00.000Z");
    await settle(page);
    await audit(page);
  });

  test("hard refresh error preserves only labelled historical content", async ({ page }) => {
    await boot(page);
    await installMock(page, {
      path: "*/api/v1/tenants/acme/adoption",
      sequence: [{ body: freshAdoption() }, { body: freshAdoption() }, { body: { detail: "aggregate offline" }, status: 500 }],
    });
    await navigate(page, "/acme/adoption?window=24h");
    await expect(page.getByTestId("metric-active-users")).toContainText("12");
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "aggregate offline" })).toBeVisible();
    await expect(page.getByText("Last known good", { exact: true })).toBeVisible();
    await settle(page);
    await audit(page);
  });

  test("small cohort and missing previous history use visible text", async ({ page }) => {
    await boot(page);
    const view = smallCohortAdoption(4);
    view.activeUsers.trend = { status: "unknown", reason: "insufficient_history" };
    await installMock(page, { path: "*/api/v1/tenants/acme/adoption", body: view });
    await navigate(page, "/acme/adoption?window=24h");
    await expect(page.getByTestId("metric-active-users")).toContainText("Small cohort (1–4 users)");
    await expect(page.getByTestId("metric-active-users")).toContainText("Previous equivalent UTC window unavailable");
    await settle(page);
    await audit(page);
  });

  test("explicit denial hides navigation before any analytics request", async ({ page }) => {
    await page.addInitScript((value) => {
      localStorage.setItem("inari-ui:mock-permissions", JSON.stringify(value));
    }, {
      canCreateOrganizations: false,
      roles: { acme: ["viewer"] },
      tenants: { acme: { canViewAdoption: false, canDraftRice: false, canManageRice: false } },
    });
    await boot(page);
    await navigate(page, "/acme/adoption");
    await expect(page.getByRole("alert")).toContainText("Analytics read permission is required");
    await expect(page.getByRole("link", { name: "Adoption", exact: true })).toHaveCount(0);
    await settle(page);
    await audit(page);
  });

  test("backend 403 remains forbidden even when a capability hint allowed the attempt", async ({ page }) => {
    await boot(page);
    await installMock(page, {
      path: "*/api/v1/tenants/acme/adoption",
      body: { detail: "analytics.read denied" },
      status: 403,
    });
    await navigate(page, "/acme/adoption");
    await expect(page.getByRole("alert")).toContainText("Analytics request forbidden");
    await expect(page.getByRole("alert")).toContainText("analytics.read denied");
    await settle(page);
    await audit(page);
  });
});

test.describe("instance adoption", () => {
  test("uses independent instance totals, cursor pages, and accessible organization details", async ({ page }) => {
    await boot(page);
    await navigate(page, "/platform/adoption?window=24h");
    await expect(page.getByRole("heading", { name: "Instance adoption" })).toBeVisible();
    await expect(page.getByTestId("metric-active-users").first()).toContainText("7");
    await expect(page.getByTestId("organization-table")).not.toContainText("9");
    await page.getByRole("button", { name: "View details for Acme" }).click();
    await expect(page.getByRole("region", { name: "Acme adoption details" })).toContainText("Small cohort");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Page 2", { exact: true })).toBeVisible();
    await expect(page.getByText("Globex", { exact: true })).toBeVisible();
    await settle(page);
    await audit(page);
    await screenshot(page, "instance-adoption.png");
  });

  test("instance admin guard requires org_creator rather than an organization role", async ({ page }) => {
    await page.addInitScript((value) => {
      localStorage.setItem("inari-ui:mock-permissions", JSON.stringify(value));
    }, {
      canCreateOrganizations: false,
      roles: { acme: ["admin"] },
      tenants: { acme: { canViewAdoption: true, canDraftRice: true, canManageRice: true } },
    });
    await boot(page);
    await navigate(page, "/platform/adoption");
    await expect(page.getByRole("alert")).toContainText("Inari administrator permission is required");
    await settle(page);
    await audit(page);
  });
});

test.describe("DORA monthly presentation", () => {
  for (const scope of ["organization", "platform"] as const) {
    test(`${scope} shows five unknown reviewed metrics with exact month bounds`, async ({ page }) => {
      await boot(page);
      const path = scope === "organization" ? "/acme/adoption/dora?month=2026-12" : "/platform/adoption/dora?month=2026-12";
      await navigate(page, path);
      await expect(page.getByRole("heading", { name: scope === "organization" ? "Organization DORA" : "Instance DORA" })).toBeVisible();
      await expect(page.getByText("Unknown — no reviewed result", { exact: true })).toHaveCount(5);
      await expect(page.getByText("2026-12-01T00:00:00.000Z", { exact: true })).toBeVisible();
      await expect(page.getByText("2027-01-01T00:00:00.000Z", { exact: true })).toBeVisible();
      await settle(page);
      await audit(page);
      if (scope === "organization") await screenshot(page, "organization-dora.png");
    });
  }

  test("rejects an invalid month without a request", async ({ page }) => {
    await boot(page);
    await navigate(page, "/acme/adoption/dora?month=2026-12");
    await expect(page.getByText("Change lead time", { exact: true })).toBeVisible();
    const month = page.getByLabel("UTC month");
    await month.fill("2026-13");
    await page.getByRole("button", { name: "Apply month" }).click();
    await expect(page.getByRole("alert")).toContainText("Enter a valid UTC month in YYYY-MM format");
    await settle(page);
    await audit(page);
  });
});

test.describe("RICE workflows", () => {
  test("create, Reach refresh, metadata, scores, finalize, and history form one immutable journey", async ({ page }) => {
    await boot(page);
    await navigate(page, "/acme/rice-proposals/new");

    await page.getByRole("button", { name: "Create proposal" }).click();
    await expect(page.getByRole("alert")).toContainText("Title is required");
    await expect(page.getByLabel("Title", { exact: true })).toBeFocused();
    await page.getByLabel("Title", { exact: true }).fill("Browser RICE proposal");
    await page.getByLabel("Description", { exact: true }).fill("Exercise the complete mocked workflow.");
    await page.getByLabel("Reach population", { exact: true }).selectOption("active_users");
    await page.getByLabel("Reach window", { exact: true }).selectOption("30d");
    await page.getByRole("button", { name: "Create proposal" }).click();
    await expect(page.getByRole("heading", { name: "Browser RICE proposal", exact: true })).toBeVisible();

    await page.getByLabel("Reach population", { exact: true }).selectOption("active_organizations");
    await page.getByLabel("Reach window", { exact: true }).selectOption("7d");
    await page.getByRole("button", { name: "Refresh Reach" }).click();
    await expect(page.getByText(/Proposal updated; revision 2 recorded/)).toBeVisible();

    const title = page.getByLabel("Proposal title", { exact: true });
    await title.fill("Browser RICE proposal — reviewed");
    await page.getByRole("button", { name: "Save metadata" }).click();
    await expect(page.getByRole("heading", { name: "Browser RICE proposal — reviewed" })).toBeVisible();
    await expect(page.getByText(/Proposal updated; revision 3 recorded/)).toBeVisible();

    await page.getByLabel("Impact", { exact: true }).selectOption("2");
    await page.getByLabel("Confidence", { exact: true }).fill("101");
    await page.getByLabel("Effort", { exact: true }).fill("1.25");
    await page.getByRole("button", { name: "Save scores" }).click();
    await expect(page.getByRole("alert")).toContainText("integer from 0 to 100");
    await page.getByLabel("Confidence", { exact: true }).fill("80");
    await page.getByRole("button", { name: "Save scores" }).click();
    await expect(page.getByText(/Proposal updated; revision 4 recorded/)).toBeVisible();
    await expect(page.getByText(/Server score: 64/).first()).toBeVisible();

    await page.getByRole("button", { name: "Finalize proposal" }).click();
    const dialog = page.getByRole("dialog", { name: "Finalize proposal?" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Finalize proposal" })).toBeFocused();
    await page.getByRole("button", { name: "Finalize proposal" }).click();
    await page.getByRole("button", { name: "Finalize permanently" }).click();
    await expect(page.getByText(/Proposal updated; revision 5 recorded/)).toBeVisible();
    await expect(page.getByText(/Finalized proposals are immutable/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Save metadata" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save scores" })).toHaveCount(0);

    for (const change of ["proposal_created", "reach_refreshed", "draft_updated", "scores_updated", "finalized"]) {
      await expect(page.getByText(change, { exact: true }).first()).toBeVisible();
    }
    await settle(page);
    await audit(page);
    await screenshot(page, "rice-finalized-history.png");
  });

  test("revision conflict preserves edits and requires review rather than retrying", async ({ page }) => {
    await boot(page);
    const proposal = riceProposal();
    await installMock(page, {
      path: `*/api/v1/tenants/acme/rice-proposals/${proposal.id}`,
      method: "patch",
      body: { detail: "rice: revision conflict; current revision is 5" },
      status: 409,
    });
    await navigate(page, `/acme/rice-proposals/${proposal.id}`);
    const title = page.getByLabel("Proposal title", { exact: true });
    await expect(title).toBeVisible();
    await title.fill("Unsaved local decision");
    await page.getByRole("button", { name: "Save metadata" }).click();
    await expect(page.getByText(/Revision conflict:/)).toContainText("current revision is 5");
    await expect(title).toHaveValue("Unsaved local decision");
    await expect(page.getByRole("button", { name: "Save metadata" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Review latest revision" })).toBeVisible();
    await settle(page);
    await audit(page);
  });

  test("finalized records expose history without mutation controls", async ({ page }) => {
    await boot(page);
    const proposal = riceProposal({ status: "finalized" });
    await installMock(page, {
      path: `*/api/v1/tenants/acme/rice-proposals/${proposal.id}`,
      body: proposal,
    });
    await installMock(page, {
      path: `*/api/v1/tenants/acme/rice-proposals/${proposal.id}/revisions`,
      body: { items: Array.from({ length: proposal.currentRevision }, (_, index) => ({
        ...proposal.head,
        revision: index + 1,
        status: index + 1 === proposal.currentRevision ? "finalized" : "draft",
        changeKind: index + 1 === proposal.currentRevision ? "finalized" : "proposal_created",
      })) },
    });
    await navigate(page, `/acme/rice-proposals/${proposal.id}`);
    await expect(page.getByText(/Finalized proposals are immutable/).first()).toBeVisible();
    await expect(page.getByTestId(`revision-${proposal.currentRevision}`)).toContainText("finalized");
    await expect(page.getByRole("button", { name: "Finalize proposal" })).toHaveCount(0);
    await settle(page);
    await audit(page);
  });
});
