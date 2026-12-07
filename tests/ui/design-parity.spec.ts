import { expect, test, type Locator, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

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
};

async function preparePage(page: Page) {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
}

type MockDefinition = {
  path: string;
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
      http: { get: (path: string, resolver: () => Promise<unknown>) => unknown };
      HttpResponse: {
        json: (body: unknown, init: { status: number }) => unknown;
      };
    };
    worker.use(
      http.get(`*/api/v1/tenants/acme${def.path}`, async () => {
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
    .withTags(["wcag2a", "wcag2aa"])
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

function scenario(definition: Scenario): void {
  test(definition.id, async ({ page }) => {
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
    if (
      test.info().project.name === "desktop" &&
      process.env.M1W5_NONVISUAL !== "1"
    ) {
      await expect(page).toHaveScreenshot(`${definition.id}.png`, {
        fullPage: true,
        animations: "disabled",
        maxDiffPixelRatio: 0.01,
      });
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
});
