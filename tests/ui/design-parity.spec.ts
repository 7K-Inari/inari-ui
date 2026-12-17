import { expect, test, type Locator, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import {
  APP_DIGEST,
  DIRECT_CHART_DIGEST,
  DIRECT_CHART_REPOSITORY,
  PACK_DIGEST,
  TEMPLATE_DIGEST,
  createObservabilityPreflight,
} from "./observability-fixtures";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

type Scenario = {
  id: string;
  manifestIds: string[];
  path: string;
  ready: (page: Page) => Locator;
  prepare?: (page: Page) => Promise<void>;
  beforeCapture?: (page: Page) => Promise<void>;
  afterCapture?: (page: Page) => Promise<void>;
  loading?: boolean;
  project?: "desktop" | "mobile";
  mobileSnapshot?: boolean;
};

async function preparePage(page: Page) {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
}

type MockDefinition = {
  path: string;
  method?: "get" | "post";
  body?: unknown;
  status?: number;
  hold?: boolean;
};

async function installMock(page: Page, definition: MockDefinition): Promise<void> {
  await page.evaluate(async (def) => {
    const browserPath = "/src/mocks/browser.ts";
    const mswPath = "/node_modules/.vite/deps/msw.js";
    const { worker } = (await import(/* @vite-ignore */ browserPath)) as {
      worker: { use: (...handlers: unknown[]) => void };
    };
    const { http, HttpResponse } = (await import(/* @vite-ignore */ mswPath)) as {
      http: Record<
        "get" | "post",
        (path: string, resolver: () => Promise<unknown>) => unknown
      >;
      HttpResponse: {
        json: (body: unknown, init: { status: number }) => unknown;
      };
    };
    worker.use(
      http[def.method ?? "get"](`*/api/v1/tenants/acme${def.path}`, async () => {
        if (def.hold) await new Promise<void>(() => {});
        return HttpResponse.json(def.body, { status: def.status ?? 200 });
      }),
    );
  }, definition);
}

async function mockJson(
  page: Page,
  path: string,
  body: unknown,
  status = 200,
): Promise<void> {
  await installMock(page, { path, body, status });
}

async function mockPreflight(
  page: Page,
  preflight: unknown,
): Promise<void> {
  await installMock(page, {
    method: "post",
    path: "/deployment-plans/preflight",
    body: { preflight },
  });
}

async function holdRequest(page: Page, path: string): Promise<void> {
  await installMock(page, { path, hold: true });
}

function text(page: Page, value: string | RegExp): Locator {
  return page.getByText(value).first();
}

async function settle(page: Page, loading = false): Promise<void> {
  if (!loading) {
    await expect
      .poll(async () => page.locator("[aria-busy='true']:visible").count(), {
        timeout: 15_000,
      })
      .toBe(0);
  }
  await page.waitForSelector("html[data-theme='dark']");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.waitForTimeout(300);
}

async function audit(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const violations = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}\n${v.nodes
        .map((node) => `${node.target.join(" ")}: ${node.failureSummary ?? "no failure summary"}`)
        .join("\n")}`,
  );
  expect(violations).toEqual([]);

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  if (page.viewportSize()?.width === 390) {
    const tooSmall = await page.evaluate(() => {
      const selector =
        "button, a[href], input, select, [role='button'], [role='menuitem'], [role='tab']";
      const results: string[] = [];
      const dialogs = document.querySelectorAll("[role='dialog']");
      const root = dialogs.length > 0 ? dialogs[dialogs.length - 1] : document;
      for (const el of Array.from(root.querySelectorAll(selector))) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        // DS native radios/checkboxes are visually hidden; their associated
        // full-size label is the pointer target, not the 1x1 input itself.
        if (
          el instanceof HTMLInputElement &&
          (el.type === "radio" || el.type === "checkbox") &&
          rect.width <= 1 &&
          rect.height <= 1
        ) {
          continue;
        }
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") continue;
        if (rect.width < 24 || rect.height < 24) {
          const label =
            el.getAttribute("aria-label") ??
            el.textContent?.trim().slice(0, 40) ??
            el.tagName;
          results.push(
            `${el.tagName.toLowerCase()} "${label}" ${Math.round(rect.width)}x${Math.round(rect.height)}`,
          );
        }
      }
      return results;
    });
    expect(tooSmall).toEqual([]);
  }
}

async function captureScenarioScreenshot(page: Page, id: string, fullContent: boolean): Promise<void> {
  // The shell normally owns an internal vertical scroller. Project-scoped
  // observability boards represent full-scroll artboards, so expand that
  // scroller only while capturing their references. Runtime audits above still
  // exercise the unmodified shell, and the override is removed immediately.
  const style = fullContent
    ? await page.addStyleTag({
        content: `
          .app-shell { height: auto !important; min-height: 100vh !important; }
          .app-shell-main { flex: none !important; align-items: stretch !important; }
          .app-content, .sidebar { overflow: visible !important; }
        `,
      })
    : null;
  try {
    if (style) {
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
    }
    await expect(page).toHaveScreenshot(`${id}.png`, {
      fullPage: true,
      animations: "disabled",
      maxDiffPixelRatio: 0.01,
    });
  } finally {
    await style?.evaluate((element) => element.remove());
  }
}

function scenario(definition: Scenario): void {
  test(definition.id, async ({ page }) => {
    test.skip(
      definition.project !== undefined &&
        test.info().project.name !== definition.project,
      `Board coverage is scoped to the ${definition.project} project`,
    );
    await preparePage(page);
    await page.goto("/acme/overview", { waitUntil: "networkidle" });
    await definition.prepare?.(page);
    await page.evaluate((nextPath) => {
      window.history.pushState(null, "", nextPath);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, definition.path);
    await expect(page).toHaveURL(new RegExp(`${definition.path.replace(/[?]/g, "\\?")}$`));
    await expect(definition.ready(page)).toBeVisible({ timeout: 15_000 });
    await definition.beforeCapture?.(page);
    await settle(page, definition.loading);
    await expect(definition.ready(page)).toBeVisible();
    await audit(page);

    // Local nonvisual diagnostics must never create missing baselines. CI and
    // the UI baselines workflow leave this unset and always exercise snapshots.
    const projectName = test.info().project.name;
    const capturesProject =
      projectName === "desktop" ||
      (definition.mobileSnapshot === true && projectName === "mobile");
    if (capturesProject && process.env.M1W5_NONVISUAL !== "1") {
      await captureScenarioScreenshot(page, definition.id, definition.project !== undefined);
    }

    await definition.afterCapture?.(page);
  });
}

const approvalIds = {
  modal: "f86a119d-5cf8-800f-8008-d5ebee1110a8",
  empty: "f86a119d-5cf8-800f-8008-d5e40957819e",
  error: "f86a119d-5cf8-800f-8008-d5e40957819f",
  loading: "f86a119d-5cf8-800f-8008-d5e40957819d",
};

test.describe("M1W5 approved design parity", () => {
  scenario({
    id: "approvals-decision-modal",
    manifestIds: [approvalIds.modal],
    path: "/acme/approvals",
    ready: (page) => text(page, "Deploy postgresql-aws 16.3 to eks-prod-eu"),
    beforeCapture: async (page) => {
      await page.getByRole("button", { name: "Approve", exact: true }).first().click();
      await expect(page.getByRole("dialog", { name: "Approval decision" })).toBeVisible();
    },
    afterCapture: async (page) => {
      const dialog = page.getByRole("dialog", { name: "Approval decision" });
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    },
  });

  scenario({
    id: "approvals-empty",
    manifestIds: [approvalIds.empty],
    path: "/acme/approvals",
    prepare: (page) => mockJson(page, "/approvals", { approvals: [] }),
    ready: (page) => text(page, /Nothing waiting for your decision/),
  });

  scenario({
    id: "approvals-error",
    manifestIds: [approvalIds.error],
    path: "/acme/approvals",
    prepare: (page) => mockJson(page, "/approvals", { message: "W5 approvals failure" }, 500),
    ready: (page) => text(page, /Failed to load approvals: W5 approvals failure/),
  });

  scenario({
    id: "approvals-loading",
    manifestIds: [approvalIds.loading],
    path: "/acme/approvals",
    loading: true,
    prepare: (page) => holdRequest(page, "/approvals"),
    ready: (page) => page.locator("[aria-busy='true']").first(),
  });

  scenario({
    id: "catalog-empty",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e40957819b"],
    path: "/acme/catalog",
    prepare: (page) => mockJson(page, "/catalog", { items: [], total: 0 }),
    ready: (page) => text(page, "No items match"),
  });

  scenario({
    id: "catalog-error",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e40957819c"],
    path: "/acme/catalog",
    prepare: (page) => mockJson(page, "/catalog", { message: "W5 catalog failure" }, 500),
    ready: (page) => text(page, /Failed to load catalog: W5 catalog failure/),
  });

  scenario({
    id: "catalog-loading",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e40957819a"],
    path: "/acme/catalog",
    loading: true,
    prepare: (page) => holdRequest(page, "/catalog"),
    ready: (page) => page.locator("[aria-busy='true']").first(),
  });

  scenario({
    id: "catalog-detail",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e409578196"],
    path: "/acme/catalog/core/postgresql-aws",
    ready: (page) => page.getByRole("heading", { name: "PostgreSQL on AWS", exact: true }),
    afterCapture: async (page) => {
      const versions = page.getByRole("tab", { name: "Versions", exact: true });
      await versions.click();
      await expect(page.getByLabel("Version", { exact: true })).toBeVisible();
      await page.keyboard.press("ArrowLeft");
      await expect(page.getByRole("tab", { name: "Overview", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
    },
  });

  scenario({
    id: "deploy-wizard-default",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e409578199"],
    path: "/acme/catalog/core/postgresql-aws/deploy?version=1.4.0",
    ready: (page) => page.getByRole("heading", { name: "Deploy PostgreSQL on AWS", exact: true }),
  });

  scenario({
    id: "deploy-wizard-repo-picker",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e4095781a0"],
    path: "/acme/catalog/core/postgresql-aws/deploy?version=1.4.0",
    ready: (page) => page.getByRole("radio", { name: "baseline", exact: true }),
  });

  scenario({
    id: "templates-scaffold-wizard",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5eca49d01e7"],
    path: "/acme/templates/core/web-service/scaffold",
    ready: (page) => page.getByRole("heading", { name: /Scaffold Web Service/ }),
  });

  scenario({
    id: "all-tenants",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e474df085f"],
    path: "/all/overview",
    ready: (page) => page.getByRole("heading", { name: "All tenants", exact: true }),
    beforeCapture: async (page) => {
      const statRow = page.getByTestId("all-tenants-stat-row");
      const gridTracks = await statRow.evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.split(" ").filter(Boolean),
      );
      expect(gridTracks).toHaveLength(2);
      const stats = statRow.locator(".stat");
      await expect(stats).toHaveCount(2);
      await expect(stats.first()).toHaveClass(/stat-card/);
      await expect(stats.first()).toHaveCSS("background-color", "rgb(19, 19, 24)");
      await expect(stats.first()).toHaveCSS("padding-top", "16px");
      const accent = await stats.first().evaluate((element) => {
        const style = getComputedStyle(element, "::after");
        return { background: style.backgroundColor, height: style.height };
      });
      expect(accent).toEqual({ background: "rgb(238, 86, 13)", height: "2px" });

      const panel = page.getByTestId("tenant-list-panel");
      await expect(panel).toHaveClass(/card-static/);
      await expect(panel).toHaveCSS("background-color", "rgb(19, 19, 24)");
      await expect(panel).toHaveCSS("padding", "16px");
      await expect(panel).toHaveCSS("border-top-color", "rgba(255, 255, 255, 0.1)");
      await expect(panel.locator("ul.list")).toHaveCSS("border-top-width", "0px");
      await expect(panel.locator(".badge-neutral")).toHaveCount(2);
      const tenantRows = panel.locator("ul.list > li");
      await expect(tenantRows).toHaveCount(2);
      await expect(tenantRows.nth(0).locator(".list-item")).toHaveCSS(
        "border-bottom-width",
        "1px",
      );
      await expect(tenantRows.nth(1).locator(".list-item")).toHaveCSS(
        "border-bottom-width",
        "0px",
      );

      const borderColor = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.className = "border";
        document.body.appendChild(probe);
        const value = getComputedStyle(probe).borderTopColor;
        probe.remove();
        return value;
      });
      expect(borderColor).toBe("rgba(255, 255, 255, 0.1)");
    },
  });

  scenario({
    id: "create-organization",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e474df0860"],
    path: "/create-organization",
    ready: (page) => page.getByRole("heading", { name: "Create organization", exact: true }),
  });

  scenario({
    id: "resource-detail-repo-links",
    manifestIds: [
      "f86a119d-5cf8-800f-8008-d5e3083a9aa8",
      "f86a119d-5cf8-800f-8008-d5e3083a9ab1",
    ],
    path: "/acme/resources/ri-orders-db",
    ready: (page) => page.getByRole("heading", { name: "orders-db", exact: true }),
  });

  scenario({
    id: "resources",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aa7"],
    path: "/acme/resources",
    ready: (page) => page.getByRole("heading", { name: "Resources", exact: true }),
    beforeCapture: async (page) => {
      await expect(text(page, "orders-db")).toBeVisible();
      await expect(text(page, "DNSEndpoint")).toBeVisible();
      await expect(page.locator(".platform-resources-card > .datatable")).toBeVisible();
      await expect(page.locator(".resources-instances-card > .datatable")).toBeVisible();

      if ((page.viewportSize()?.width ?? 0) >= 1024) {
        const searchBox = await page.getByRole("textbox", { name: "Search resources" }).boundingBox();
        const clusterBox = await page.getByLabel("Filter by cluster").boundingBox();
        const healthBox = await page.getByRole("button", { name: "All (2)" }).boundingBox();
        expect(searchBox).not.toBeNull();
        expect(clusterBox).not.toBeNull();
        expect(healthBox).not.toBeNull();
        const centers = [searchBox!, clusterBox!, healthBox!].map((box) => box.y + box.height / 2);
        expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(2);
      }
    },
  });

  scenario({
    id: "resources-empty",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aaf"],
    path: "/acme/resources",
    prepare: (page) => mockJson(page, "/instances", { instances: [] }),
    ready: (page) => text(page, /No resources yet/),
    beforeCapture: async (page) => {
      await expect(text(page, "DNSEndpoint")).toBeVisible();
    },
  });

  scenario({
    id: "resources-error",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9ab0"],
    path: "/acme/resources",
    prepare: (page) => mockJson(page, "/instances", { message: "W5 resources failure" }, 500),
    ready: (page) => text(page, /Failed to load resources: W5 resources failure/),
    beforeCapture: async (page) => {
      await expect(text(page, "DNSEndpoint")).toBeVisible();
    },
  });

  scenario({
    id: "resources-loading",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aae"],
    path: "/acme/resources",
    loading: true,
    prepare: (page) => holdRequest(page, "/instances"),
    ready: (page) => page.getByRole("status", { name: "Loading resources…" }),
    beforeCapture: async (page) => {
      await expect(text(page, "DNSEndpoint")).toBeVisible();
    },
  });

  scenario({
    id: "resources-platform-empty",
    manifestIds: ["38ccdc29-f197-8029-8008-de7f45bf49cb"],
    path: "/acme/resources",
    prepare: (page) => mockJson(page, "/platform-resources", { resources: [] }),
    ready: (page) => text(page, "No platform resources yet"),
    beforeCapture: async (page) => {
      await expect(text(page, "orders-db")).toBeVisible();
    },
  });

  scenario({
    id: "resources-platform-error",
    manifestIds: ["38ccdc29-f197-8029-8008-de7f4ac48235"],
    path: "/acme/resources",
    prepare: (page) => mockJson(page, "/platform-resources", { message: "W5 platform failure" }, 500),
    ready: (page) => text(page, /Failed to load platform resources: W5 platform failure/),
    beforeCapture: async (page) => {
      await expect(text(page, "orders-db")).toBeVisible();
    },
  });

  scenario({
    id: "resources-platform-loading",
    manifestIds: ["38ccdc29-f197-8029-8008-de7f40b642e2"],
    path: "/acme/resources",
    loading: true,
    prepare: (page) => holdRequest(page, "/platform-resources"),
    ready: (page) => page.getByRole("status", { name: "Loading platform resources…" }),
    beforeCapture: async (page) => {
      await expect(text(page, "orders-db")).toBeVisible();
    },
  });

  scenario({
    id: "clusters-empty",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aac"],
    path: "/acme/clusters",
    prepare: (page) => mockJson(page, "/clusters", { clusters: [] }),
    ready: (page) => text(page, /No clusters registered yet/),
  });

  scenario({
    id: "clusters-error",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aad"],
    path: "/acme/clusters",
    prepare: (page) => mockJson(page, "/clusters", { message: "W5 clusters failure" }, 500),
    ready: (page) => text(page, /Failed to load clusters: W5 clusters failure/),
  });

  scenario({
    id: "clusters-loading",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aab"],
    path: "/acme/clusters",
    loading: true,
    prepare: (page) => holdRequest(page, "/clusters"),
    ready: (page) => page.locator("[aria-busy='true']").first(),
  });

  scenario({
    id: "cluster-detail",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aa4"],
    path: "/acme/clusters/cl-kind-dev",
    ready: (page) => page.getByRole("heading", { name: "kind-dev", exact: true }),
  });

  scenario({
    id: "cluster-addons-discovered",
    manifestIds: ["adcade6b-5382-80a2-8008-daccb4a998ba"],
    path: "/acme/clusters/cl-kind-dev/addons?tab=discovered",
    ready: (page) => text(page, "cat-metrics-server"),
  });

  scenario({
    id: "cluster-addons-adopt",
    manifestIds: ["adcade6b-5382-80a2-8008-daccfa025399"],
    path: "/acme/clusters/cl-kind-dev/addons?tab=discovered",
    ready: (page) => text(page, "cat-metrics-server"),
    beforeCapture: async (page) => {
      await page.getByRole("button", { name: /adopt into gitops/i }).first().click();
      await expect(page.getByRole("dialog", { name: "Adopt addon into GitOps" })).toBeVisible();
    },
    afterCapture: async (page) => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Adopt addon into GitOps" })).toHaveCount(0);
    },
  });

  scenario({
    id: "cluster-addons-edit",
    manifestIds: ["adcade6b-5382-80a2-8008-daccd57aa01a"],
    path: "/acme/clusters/cl-kind-dev/addons",
    ready: (page) => text(page, "cat-cert-manager"),
    beforeCapture: async (page) => {
      const row = page.locator("tr").filter({ hasText: "cat-cert-manager" }).first();
      await row.getByRole("button", { name: "Edit", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Edit addon" })).toBeVisible();
    },
    afterCapture: async (page) => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Edit addon" })).toHaveCount(0);
    },
  });

  scenario({
    id: "cluster-addons-enable-prune",
    manifestIds: ["adcade6b-5382-80a2-8008-dacd4f27aaf6"],
    path: "/acme/clusters/cl-kind-dev/addons",
    ready: (page) => text(page, "cat-cert-manager"),
    beforeCapture: async (page) => {
      const row = page.locator("tr").filter({ hasText: "cat-cert-manager" }).first();
      await row.getByRole("button", { name: "Enable prune", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Enable prune" })).toBeVisible();
    },
    afterCapture: async (page) => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Enable prune" })).toHaveCount(0);
    },
  });

  scenario({
    id: "fleet-rollout",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e3083a9aa6"],
    path: "/acme/fleet/rollouts/ro-1",
    ready: (page) => page.getByRole("progressbar", { name: "Rollout health" }),
    afterCapture: async (page) => {
      const progress = page.getByRole("progressbar", { name: "Rollout health" });
      const normal = await progress.evaluate((element) => ({
        value: element.getAttribute("aria-valuenow"),
        max: element.getAttribute("aria-valuemax"),
        width: (element.firstElementChild as HTMLElement).style.width,
      }));
      await page.emulateMedia({ reducedMotion: "reduce" });
      const reduced = await progress.evaluate((element) => ({
        value: element.getAttribute("aria-valuenow"),
        max: element.getAttribute("aria-valuemax"),
        width: (element.firstElementChild as HTMLElement).style.width,
        duration: getComputedStyle(element.firstElementChild!).transitionDuration,
      }));
      expect(reduced).toMatchObject(normal);
      expect(reduced.duration).toBe("1e-05s");
    },
  });

  scenario({
    id: "cloud-account-detail",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5ec67030f07"],
    path: "/acme/cloud-accounts/ca-acme-prod",
    ready: (page) => page.getByRole("heading", { name: "123456789012", exact: true }),
    beforeCapture: async (page) => {
      const link = page
        .getByRole("main")
        .getByRole("link", { name: "Cloud Accounts", exact: true });
      await expect(link).toHaveAttribute("href", "/acme/cloud-accounts");
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(24);
    },
    afterCapture: async (page) => {
      const manifest = page.getByTestId("provider-config-manifest");
      await expect(manifest).toHaveAttribute("tabindex", "0");
      await page.keyboard.press("Tab");
      await manifest.focus();
      await expect(manifest).toBeFocused();
      const focusVisible = await manifest.evaluate((element) => {
        const style = getComputedStyle(element);
        return style.outlineStyle !== "none" || style.boxShadow !== "none";
      });
      expect(focusVisible).toBe(true);
    },
  });

  scenario({
    id: "zone-detail",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5ec2bed4e62"],
    path: "/acme/tenant-zones/zn-acme-core",
    ready: (page) => page.getByRole("heading", { name: /acme-core/ }),
  });

  const settingsScenarios = [
    ["settings-approvals", "f86a119d-5cf8-800f-8008-d5e2017c1144", "/acme/settings/policies/approvals", "Govern / Settings / Policies / Approvals"],
    ["settings-identity-clients", "f86a119d-5cf8-800f-8008-d5e2017c114b", "/acme/settings/identity/clients", "Govern / Settings / Identity / OIDC Clients"],
    ["settings-identity-scopes", "f86a119d-5cf8-800f-8008-d5e2017c114c", "/acme/settings/identity/scopes", "Govern / Settings / Identity / Scopes"],
    ["settings-org-domains", "f86a119d-5cf8-800f-8008-d5e2017c1149", "/acme/settings/org/domains", "Govern / Settings / Org / Domains"],
    ["settings-org-git-connections", "f86a119d-5cf8-800f-8008-d5e2017c1147", "/acme/settings/org/git-connections", "Govern / Settings / Org / Git Connections"],
    ["settings-org-idp", "f86a119d-5cf8-800f-8008-d5e2017c1148", "/acme/settings/org/idp", "Govern / Settings / Org / IdP Brokering"],
    ["settings-policies-compliance", "f86a119d-5cf8-800f-8008-d5e2017c114f", "/acme/settings/policies/compliance", "Govern / Settings / Policies / Compliance"],
    ["settings-policies-exemptions", "f86a119d-5cf8-800f-8008-d5e2017c114e", "/acme/settings/policies/exemptions", "Govern / Settings / Policies / Exemptions"],
    ["settings-policies-packs", "f86a119d-5cf8-800f-8008-d5e2017c114d", "/acme/settings/policies/packs", "Govern / Settings / Policies / Packs"],
    ["settings-policies-visibility", "f86a119d-5cf8-800f-8008-d5e2017c1150", "/acme/settings/policies/visibility", "Govern / Settings / Policies / Visibility"],
    ["settings-tokens-eso-stores", "f86a119d-5cf8-800f-8008-d5e2017c1152", "/acme/settings/tokens/eso-stores", "Govern / Settings / Tokens / ESO Stores"],
    ["settings-tokens-registration", "f86a119d-5cf8-800f-8008-d5e2017c1151", "/acme/settings/tokens/registration", "Govern / Settings / Tokens / Registration Tokens"],
  ] as const;

  for (const [id, manifestId, path, breadcrumb] of settingsScenarios) {
    scenario({
      id,
      manifestIds: [manifestId],
      path,
      ready: (page) => page.getByText(breadcrumb, { exact: true }),
      beforeCapture: id === "settings-approvals"
        ? async (page) => {
            const link = page.getByRole("link", { name: /approvals inbox/i });
            await expect(link).toHaveAttribute("href", "/acme/approvals");
            const box = await link.boundingBox();
            expect(box).not.toBeNull();
            expect(box!.height).toBeGreaterThanOrEqual(24);
          }
        : undefined,
    });
  }

  scenario({
    id: "settings-git-default",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1146"],
    path: "/acme/settings/org/git",
    ready: (page) => text(page, "baseline"),
    beforeCapture: async (page) => {
      for (const name of ["baseline", "team-alpha-gitops", "team-beta-gitops"]) {
        const trigger = page.getByRole("button", { name, exact: true });
        const box = await trigger.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(24);
      }
    },
  });

  scenario({
    id: "settings-git-empty",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1155"],
    path: "/acme/settings/org/git",
    prepare: (page) => mockJson(page, "/git-repos", { repos: [] }),
    ready: (page) => text(page, "No repositories registered"),
  });

  scenario({
    id: "settings-git-error",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1157"],
    path: "/acme/settings/org/git",
    prepare: (page) => mockJson(page, "/git-repos", { message: "W5 git failure" }, 500),
    ready: (page) => text(page, /Failed to load repositories: W5 git failure/),
  });

  scenario({
    id: "settings-git-loading",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1156"],
    path: "/acme/settings/org/git",
    loading: true,
    prepare: (page) => holdRequest(page, "/git-repos"),
    ready: (page) => text(page, "Loading repositories…"),
  });

  scenario({
    id: "settings-git-drawer",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1154"],
    path: "/acme/settings/org/git",
    ready: (page) => text(page, "baseline"),
    beforeCapture: async (page) => {
      await page.getByRole("button", { name: "team-beta-gitops", exact: true }).click();
      await expect(page.getByRole("dialog", { name: /repository settings/i })).toBeVisible();
    },
    afterCapture: async (page) => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: /repository settings/i })).toHaveCount(0);
    },
  });

  scenario({
    id: "settings-git-register",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1153"],
    path: "/acme/settings/org/git",
    ready: (page) => text(page, "baseline"),
    beforeCapture: async (page) => {
      await page.getByRole("button", { name: /register existing/i }).click();
      await expect(page.getByRole("dialog", { name: /register existing repository/i })).toBeVisible();
    },
    afterCapture: async (page) => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: /register existing repository/i })).toHaveCount(0);
    },
  });

  scenario({
    id: "settings-git-new",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1158"],
    path: "/acme/settings/org/git/new",
    ready: (page) => text(page, "Built-in"),
  });

  async function openDeleteModal(page: Page): Promise<void> {
    await page.getByRole("button", { name: "team-alpha-gitops", exact: true }).click();
    const drawer = page.getByRole("dialog", { name: /repository settings/i });
    await drawer.getByRole("button", { name: /delete repo/i }).click();
    await expect(page.getByRole("dialog", { name: /delete repository/i })).toBeVisible();
  }

  scenario({
    id: "settings-git-delete-orphan",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e4480f5e3b"],
    path: "/acme/settings/org/git",
    ready: (page) => text(page, "baseline"),
    beforeCapture: openDeleteModal,
    afterCapture: async (page) => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: /delete repository/i })).toHaveCount(0);
      await expect(page.getByRole("dialog", { name: /repository settings/i })).toBeVisible();
    },
  });

  scenario({
    id: "settings-git-delete-teardown",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e4480f5e3c"],
    path: "/acme/settings/org/git",
    ready: (page) => text(page, "baseline"),
    beforeCapture: async (page) => {
      await openDeleteModal(page);
      const modal = page.getByRole("dialog", { name: /delete repository/i });
      await modal.locator("label.radio").filter({ hasText: "Teardown" }).click();
      await expect(modal.getByRole("button", { name: "Teardown", exact: true })).toBeDisabled();
    },
  });

  scenario({
    id: "settings-git-delete-blocked",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e4480f5e3a"],
    path: "/acme/settings/org/git",
    ready: (page) => text(page, "baseline"),
    beforeCapture: async (page) => {
      await openDeleteModal(page);
      const modal = page.getByRole("dialog", { name: /delete repository/i });
      await modal.getByRole("button", { name: "Delete Repo", exact: true }).click();
      await expect(page.getByRole("dialog", { name: /cannot delete repository/i })).toBeVisible();
    },
  });

  scenario({
    id: "extensions",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1142"],
    path: "/acme/extensions",
    ready: (page) => page.getByRole("heading", { name: "Extensions", exact: true }),
    beforeCapture: async (page) => {
      await expect(text(page, "Running")).toBeVisible();
      await expect(page.locator(".extensions-grid > .extension-card")).toHaveCount(2);
      const columns = await page.locator(".extensions-grid").evaluate(
        (element) => getComputedStyle(element).gridTemplateColumns.split(" ").length,
      );
      expect(columns).toBe((page.viewportSize()?.width ?? 0) >= 1024 ? 2 : 1);
    },
  });

  scenario({
    id: "extensions-empty",
    manifestIds: ["f86a119d-5cf8-800f-8008-d5e2017c1142"],
    path: "/acme/extensions",
    mobileSnapshot: true,
    prepare: async (page) => {
      await mockJson(page, "/extensions/ui", { extensions: [] });
      await mockJson(page, "/extensions", { extensions: [] });
    },
    ready: (page) => text(page, "No UI extensions installed."),
    beforeCapture: async (page) => {
      await expect(text(page, "No backend extensions installed.")).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Name" })).toHaveCount(0);
      await page.getByRole("button", { name: "Install extension", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Install extension", exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("textbox", { name: "Name" })).toBeFocused();
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toHaveCount(0);
    },
  });
});

test.describe("M1W5 deployment-time observability design parity", () => {
  const catalogDeployPath =
    "/acme/catalog/core/postgresql-aws/deploy?version=1.4.0";
  const templatePath = "/acme/templates/core/web-service/scaffold";
  const planSection = (page: Page) =>
    page.locator('section[aria-label="Observability deployment options"]');
  const reviewSection = (page: Page) =>
    page.locator('section[aria-label="Observability review"]');
  const companionSection = (page: Page) =>
    page.locator('section[aria-label="Observability companion"]');
  const deployHeading = (page: Page) =>
    page.getByRole("heading", { name: "Deploy PostgreSQL on AWS", exact: true });

  async function pushPath(page: Page, path: string): Promise<void> {
    await page.evaluate((nextPath) => {
      window.history.pushState(null, "", nextPath);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, path);
    await expect(page).toHaveURL(new RegExp(`${path.replace(/[?]/g, "\\?")}$`));
  }

  async function expectNoGrafanaLinks(page: Page): Promise<void> {
    await expect(page.locator('a[href*="grafana"]')).toHaveCount(0);
    await expect(page.locator("iframe")).toHaveCount(0);
  }

  async function expectExactPins(
    section: Locator,
    source: "catalog" | "template" | "existing" = "catalog",
  ): Promise<void> {
    const template = source === "template";
    await expect(section).toContainText(
      `${template ? "hiroba/payments-service" : "hiroba/payments-api"} · v1.4.0`,
    );
    await expect(section).toContainText(template ? TEMPLATE_DIGEST : APP_DIGEST);
    await expect(section).toContainText("hiroba/observability-pack · v0.2.0");
    await expect(section).toContainText(PACK_DIGEST);
    await expect(section).toContainText(">=1.3.0 <2.0.0");
    await expect(section).toContainText("^0.2.0");
    await expect(section).toContainText("inari.observability-pack/v2");
  }

  async function configureCatalogObservability(
    page: Page,
    advanceToReview = false,
  ): Promise<void> {
    const section = planSection(page);
    await expect(section).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /^Skip for now / }),
    ).toBeChecked();

    await page.getByLabel("Instance name", { exact: true }).fill("payments-api");
    await page
      .getByLabel("Target cluster", { exact: true })
      .selectOption("prod-eu-1");
    await page.getByLabel(/engine version/i).fill("16");
    await page.getByLabel(/storage \(gi\)/i).fill("50");
    await page.getByText("Provision", { exact: true }).click();
    await expect(
      page.getByRole("radio", { name: /^Provision / }),
    ).toBeChecked();
    await page
      .getByLabel("Owning team for folder access", { exact: true })
      .selectOption("platform-team");
    await page
      .getByLabel("Monitoring target", { exact: true })
      .selectOption("rt-monitoring-central");
    await expect(page.getByLabel("Folder", { exact: true })).toHaveValue(
      "acme-inc/payments-api",
    );
    await expect(page.getByLabel("Datasource", { exact: true })).toHaveValue(
      "metrics-central",
    );
    await expect(page.getByLabel("Rule evaluation", { exact: true })).toHaveValue(
      "central",
    );
    await expect(section).toContainText("Service overview");
    await expect(section).toContainText("payments-api-overview");
    await expect(section).toContainText("Request performance");
    await expect(section).toContainText("payments-api-requests");
    await expect(section).toContainText("rules/availability.yaml");
    await expectExactPins(section);
    await expectNoGrafanaLinks(page);

    if (!advanceToReview) return;
    await page.getByRole("button", { name: "Next", exact: true }).click();
    const review = reviewSection(page);
    await expect(review).toBeVisible();
    await expect(review).toContainText("Central monitoring");
    await expect(review).toContainText("Monitoring target");
    await expect(review).toContainText("7");
    await expect(review).toContainText("acme-inc/payments-api");
    await expect(review).toContainText("metrics-central");
    await expect(review).toContainText("central");
    await expectExactPins(review);
    await expect(page.getByText("prod-eu-1", { exact: true })).toBeVisible();
    await expect(
      page.getByText("sha256:design-parity-plan-payments-api-1.4.0", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Deploy with observability", exact: true }),
    ).toBeVisible();
  }

  async function configureTemplateObservability(page: Page): Promise<void> {
    const section = planSection(page);
    await expect(section).toBeVisible();
    await expect(section).toContainText("Observability for generated app");
    await page.getByLabel("Service name", { exact: true }).fill("payments-api");
    await page.getByLabel(/Description/).fill("Payments API service");
    await page.getByLabel(/Port/).fill("8080");
    await page.getByText("Provision", { exact: true }).click();
    await expect(
      page.getByRole("radio", { name: /^Provision / }),
    ).toBeChecked();
    await expect(section).toContainText("Waiting for generated app identity");
    await page
      .getByLabel("Monitoring target", { exact: true })
      .selectOption("rt-monitoring-central");
    await expect(page.getByLabel("Folder", { exact: true })).toHaveValue(
      "acme-inc/payments-api",
    );
    await expect(page.getByLabel("Datasource", { exact: true })).toHaveValue(
      "metrics-central",
    );
    await expectExactPins(section, "template");
    await expectNoGrafanaLinks(page);
  }

  async function fillInitialDirectChart(page: Page): Promise<void> {
    const source = page.getByLabel("Trusted source", { exact: true });
    await expect(source.locator('option[value="core"]')).toBeAttached();
    await source.selectOption("core");
    await page
      .getByLabel("OCI repository (no tag)", { exact: true })
      .fill(DIRECT_CHART_REPOSITORY);
    await page.getByLabel("Exact chart version", { exact: true }).fill("1.4.0");
    await page
      .getByLabel("SHA-256 digest", { exact: true })
      .fill(DIRECT_CHART_DIGEST);
    await page
      .getByLabel("Signed-index item (only if ambiguous)", { exact: true })
      .fill("hiroba/payments-api");
    await page
      .getByLabel("Signed-index version (only if ambiguous)", { exact: true })
      .fill("1.4.0");
    await expect(
      page.getByRole("button", { name: "Preflight chart", exact: true }),
    ).toBeEnabled();
    await expect(page.getByLabel("Instance name", { exact: true })).toHaveCount(0);
    await expectNoGrafanaLinks(page);
  }

  async function leaveBoard(page: Page): Promise<void> {
    await pushPath(page, "/acme/overview");
    await expect(deployHeading(page)).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Observability", exact: true }),
    ).toHaveCount(0);
  }

  async function reopenDeployWithMock(
    page: Page,
    definition: MockDefinition,
  ): Promise<void> {
    await leaveBoard(page);
    await installMock(page, definition);
    await pushPath(page, catalogDeployPath);
    await expect(deployHeading(page)).toBeVisible();
  }

  async function expectExistingInstancePreflightAlert(
    page: Page,
    preflight: ReturnType<typeof createObservabilityPreflight>,
    message: string,
  ): Promise<void> {
    await leaveBoard(page);
    await mockJson(page, "/instances/ri-observability-skipped/observability", {
      observability: { mode: "skip", available: true },
    });
    await mockPreflight(page, preflight);
    await pushPath(page, "/acme/deploys/ri-observability-skipped");
    const provision = page.getByRole("button", {
      name: "Provision observability",
      exact: true,
    });
    await expect(provision).toBeVisible();
    await provision.click();
    await expect(planSection(page)).toBeVisible();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expectNoGrafanaLinks(page);
  }

  async function exerciseAlternatePreflightStates(page: Page): Promise<void> {
    await reopenDeployWithMock(page, {
      method: "post",
      path: "/deployment-plans/preflight",
      hold: true,
    });
    await expect(
      page.getByText("Checking exact app metadata…", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("[aria-busy='true']:visible").first()).toBeVisible();
    await expectNoGrafanaLinks(page);

    await reopenDeployWithMock(page, {
      method: "post",
      path: "/deployment-plans/preflight",
      body: {
        preflight: createObservabilityPreflight({ hasCapability: false }),
      },
    });
    await expect(
      page.getByText(
        "This exact app version has no signed observability metadata.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Next", exact: true })).toBeEnabled();
    await expectNoGrafanaLinks(page);

    await reopenDeployWithMock(page, {
      method: "post",
      path: "/deployment-plans/preflight",
      body: {
        preflight: createObservabilityPreflight({ hasMonitoringTargets: false }),
      },
    });
    await expect(planSection(page)).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /^Provision / }),
    ).toBeDisabled();
    await expect(page.getByRole("button", { name: "Next", exact: true })).toBeEnabled();
    await expectNoGrafanaLinks(page);
    await expectExistingInstancePreflightAlert(
      page,
      createObservabilityPreflight({
        source: "existing",
        hasMonitoringTargets: false,
      }),
      "No eligible monitoring target. Deploy without observability or request a platform grant.",
    );

    await reopenDeployWithMock(page, {
      method: "post",
      path: "/deployment-plans/preflight",
      body: {
        preflight: createObservabilityPreflight({ hasCompatiblePack: false }),
      },
    });
    await expect(planSection(page)).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /^Provision / }),
    ).toBeDisabled();
    await expect(page.getByLabel("Compatible pack", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next", exact: true })).toBeEnabled();
    await expectNoGrafanaLinks(page);
    await expectExistingInstancePreflightAlert(
      page,
      createObservabilityPreflight({
        source: "existing",
        hasCompatiblePack: false,
      }),
      "No compatible observability pack matches the required version range and render contract.",
    );

    await reopenDeployWithMock(page, {
      method: "post",
      path: "/deployment-plans/preflight",
      status: 403,
      body: {
        title: "Forbidden",
        status: 403,
        detail:
          "deployments.create is required; read-only role. Contact your tenant admin.",
      },
    });
    await expect(
      page.getByText("Observability preflight unavailable", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/deployments\.create is required; read-only role/),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry", exact: true })).toBeVisible();
    await expectNoGrafanaLinks(page);
  }

  async function expectReadyCompanion(page: Page): Promise<void> {
    const companion = companionSection(page);
    await expect(companion).toBeVisible();
    await expect(companion.getByText("ready", { exact: true })).toBeVisible();
    await expect(companion).toContainText("generation 3");
    await expect(companion).toContainText("rt-mon");
    await expect(companion).toContainText("rev7");
    await expect(companion).toContainText(APP_DIGEST);
    await expect(companion).toContainText(PACK_DIGEST);
    await expect(companion).toContainText("vr-184 · attempt 1");
    await expect(companion.getByLabel("Verification evidence", { exact: true })).toBeVisible();
    await expect(companion).toContainText("VERIFICATION passed · CURRENT GENERATION");
    const overview = page.getByRole("link", {
      name: "Open Service overview on Grafana (new tab)",
      exact: true,
    });
    const requests = page.getByRole("link", {
      name: "Open Request performance on Grafana (new tab)",
      exact: true,
    });
    await expect(overview).toHaveAttribute(
      "href",
      "https://grafana.team.example/d/payments-api-overview/overview?var-namespace=payments",
    );
    await expect(requests).toHaveAttribute(
      "href",
      "https://grafana.team.example/d/payments-api-requests/requests?var-namespace=payments",
    );
    await expect(
      page.getByRole("button", { name: "Provision observability", exact: true }),
    ).toHaveCount(0);
    await expect(page.locator("iframe")).toHaveCount(0);
  }

  scenario({
    id: "catalog-direct-chart-entry",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f38edd697278"],
    path: "/acme/catalog",
    project: "desktop",
    ready: (page) => page.getByRole("heading", { name: "Catalog", exact: true }),
    beforeCapture: async (page) => {
      const action = page.getByRole("link", { name: "Deploy OCI chart", exact: true });
      await expect(action).toBeVisible();
      await expect(action).toHaveAttribute("href", "/acme/catalog/deploy-chart");
      await expect(
        page.getByRole("link", { name: "PostgreSQL on AWS", exact: true }).first(),
      ).toBeVisible();
    },
  });

  scenario({
    id: "deploy-wizard-direct-oci-chart",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f38eb0d633ea"],
    path: "/acme/catalog/deploy-chart",
    project: "desktop",
    ready: (page) => page.getByRole("heading", { name: "Deploy OCI chart", exact: true }),
    beforeCapture: fillInitialDirectChart,
  });

  scenario({
    id: "deploy-wizard-direct-oci-chart-mobile",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f39346482bf1"],
    path: "/acme/catalog/deploy-chart",
    project: "mobile",
    mobileSnapshot: true,
    ready: (page) => page.getByRole("heading", { name: "Deploy OCI chart", exact: true }),
    beforeCapture: fillInitialDirectChart,
  });

  scenario({
    id: "deploy-wizard-observability-configure",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f38b265f984c"],
    path: catalogDeployPath,
    project: "desktop",
    prepare: (page) => mockPreflight(page, createObservabilityPreflight()),
    ready: deployHeading,
    beforeCapture: (page) => configureCatalogObservability(page),
  });

  scenario({
    id: "deploy-wizard-observability-mobile",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f39236bcf89e"],
    path: catalogDeployPath,
    project: "mobile",
    mobileSnapshot: true,
    prepare: (page) => mockPreflight(page, createObservabilityPreflight()),
    ready: deployHeading,
    beforeCapture: (page) => configureCatalogObservability(page),
  });

  scenario({
    id: "deploy-wizard-observability-preflight-states",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f38facaee85f"],
    path: catalogDeployPath,
    project: "desktop",
    prepare: (page) =>
      installMock(page, {
        method: "post",
        path: "/deployment-plans/preflight",
        status: 503,
        body: {
          title: "Service unavailable",
          status: 503,
          detail: "W5 preflight failure",
        },
      }),
    ready: deployHeading,
    beforeCapture: async (page) => {
      await expect(
        page.getByText("Observability preflight unavailable", { exact: true }),
      ).toBeVisible();
      await expect(page.getByText("W5 preflight failure", { exact: true })).toBeVisible();
      await expectNoGrafanaLinks(page);
      await mockPreflight(
        page,
        createObservabilityPreflight({ companionRendering: false }),
      );
      await page.getByRole("button", { name: "Retry", exact: true }).click();
      await configureCatalogObservability(page);
      await expect(planSection(page)).toContainText("blocked_external_gate");
      await expect(planSection(page)).toContainText("Recheck gate");
    },
    afterCapture: exerciseAlternatePreflightStates,
  });

  scenario({
    id: "deploy-wizard-observability-review",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f38dfdf6ba5f"],
    path: catalogDeployPath,
    project: "desktop",
    prepare: (page) => mockPreflight(page, createObservabilityPreflight()),
    ready: deployHeading,
    beforeCapture: (page) => configureCatalogObservability(page, true),
  });

  scenario({
    id: "templates-scaffold-wizard-observability",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f38e5b8e4226"],
    path: templatePath,
    project: "desktop",
    prepare: (page) =>
      mockPreflight(page, createObservabilityPreflight({ source: "template" })),
    ready: (page) => page.getByRole("heading", { name: /Scaffold Web Service/ }),
    beforeCapture: configureTemplateObservability,
  });

  scenario({
    id: "templates-scaffold-wizard-observability-mobile",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f3932eeda69f"],
    path: templatePath,
    project: "mobile",
    mobileSnapshot: true,
    prepare: (page) =>
      mockPreflight(page, createObservabilityPreflight({ source: "template" })),
    ready: (page) => page.getByRole("heading", { name: /Scaffold Web Service/ }),
    beforeCapture: configureTemplateObservability,
  });

  scenario({
    id: "resource-detail-observability-lifecycle",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f391a67e81de"],
    path: "/acme/deploys/ri-observability-verification_pending",
    project: "desktop",
    ready: (page) => page.getByRole("heading", { name: "Observability", exact: true }),
    beforeCapture: async (page) => {
      const companion = companionSection(page);
      await expect(companion).toBeVisible();
      await expect(
        companion.getByText("verification_pending", { exact: true }),
      ).toBeVisible();
      await expect(companion.getByText("LINKS 0", { exact: true })).toBeVisible();
      await expect(companion).toContainText(
        "The healthy companion awaits current folder, dashboard, datasource, and rule verification.",
      );
      await expect(companion).toContainText(APP_DIGEST);
      await expect(companion).toContainText(PACK_DIGEST);
      await expectNoGrafanaLinks(page);
    },
  });

  scenario({
    id: "resource-detail-observability-mobile",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f393aa709e4a"],
    path: "/acme/deploys/ri-observability-ready",
    project: "mobile",
    mobileSnapshot: true,
    ready: (page) => page.getByRole("heading", { name: "Observability", exact: true }),
    beforeCapture: expectReadyCompanion,
  });

  scenario({
    id: "resource-detail-observability-provision",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f39045c81a9e"],
    path: "/acme/deploys/ri-observability-skipped",
    project: "desktop",
    prepare: async (page) => {
      await mockJson(page, "/instances/ri-observability-skipped/observability", {
        observability: { mode: "skip", available: true },
      });
      await mockPreflight(page, createObservabilityPreflight({ source: "existing" }));
    },
    ready: (page) => page.getByRole("heading", { name: "Observability", exact: true }),
    beforeCapture: async (page) => {
      const provision = page.getByRole("button", {
        name: "Provision observability",
        exact: true,
      });
      await expect(provision).toBeVisible();
      await expectNoGrafanaLinks(page);
      await provision.click();
      const section = planSection(page);
      await expect(section).toBeVisible();
      await page
        .getByLabel("Monitoring target", { exact: true })
        .selectOption("rt-monitoring-team-eu-dev");
      await expect(page.getByLabel("Folder", { exact: true })).toHaveValue(
        "acme-inc/payments-api",
      );
      await expect(page.getByLabel("Datasource", { exact: true })).toHaveValue(
        "metrics-team",
      );
      await expect(page.getByLabel("Rule evaluation", { exact: true })).toHaveValue("local");
      await expect(section).toContainText("rules/service.yaml");
      await expectExactPins(section, "existing");
      await expect(
        page.getByRole("button", { name: "Provision observability", exact: true }),
      ).toBeVisible();
      await expectNoGrafanaLinks(page);
    },
  });

  scenario({
    id: "resource-detail-observability-ready",
    manifestIds: ["7e021c79-e5d9-80fe-8008-f390e2c73a98"],
    path: "/acme/deploys/ri-observability-ready",
    project: "desktop",
    ready: (page) => page.getByRole("heading", { name: "Observability", exact: true }),
    beforeCapture: expectReadyCompanion,
  });
});
