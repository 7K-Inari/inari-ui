import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

test("catalog uses a compact filter row and semantic card metadata", async ({ page }) => {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/acme/catalog", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "cert-manager", exact: true })).toBeVisible();

  const filter = page.locator(".catalog-filter-bar");
  await expect(filter).toBeVisible();
  const filterRect = await filter.boundingBox();
  const searchRect = await filter.locator(".filter-bar-search").boundingBox();
  expect(filterRect).not.toBeNull();
  expect(searchRect).not.toBeNull();
  expect(Math.abs((searchRect?.width ?? 0) - (filterRect?.width ?? 0))).toBeLessThanOrEqual(1);

  const selects = filter.locator(".filter-bar-select");
  await expect(selects).toHaveCount(3);
  await expect(selects.first()).toHaveCSS("min-width", "140px");
  const allSources = filter.getByRole("button", { name: "All sources", exact: true });
  await expect(allSources).toHaveAttribute("aria-pressed", "true");
  await expect(allSources).toHaveCSS("border-top-color", "rgb(238, 86, 13)");
  await expect(allSources).toHaveCSS("color", "rgb(238, 86, 13)");
  await expect(allSources).toHaveCSS("flex-grow", "1");
  await expect(selects.first()).toHaveCSS("flex-grow", "1");
  const gridView = filter.getByRole("button", { name: "Grid view", exact: true });
  await expect(gridView).toHaveAttribute("aria-pressed", "true");
  await expect(gridView).toHaveClass(/btn-primary/);
  await expect(gridView).toHaveCSS("border-top-color", "rgb(238, 86, 13)");
  const gridRect = await gridView.boundingBox();
  const sourceRect = await allSources.boundingBox();
  expect(gridRect).not.toBeNull();
  expect(sourceRect).not.toBeNull();
  expect(sourceRect!.height).toBe(40);
  expect(sourceRect!.height).toBe(gridRect!.height);
  const sourceLayout = await filter.locator(".tag-group").evaluate((group) => {
    const children = Array.from(group.children).map((child) => child.getBoundingClientRect());
    const gap = Number.parseFloat(getComputedStyle(group).columnGap);
    return {
      available: group.getBoundingClientRect().width,
      occupied: children.reduce((sum, child) => sum + child.width, 0) + gap * (children.length - 1),
    };
  });
  expect(Math.abs(sourceLayout.available - sourceLayout.occupied)).toBeLessThanOrEqual(1);
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(10, 10, 13)");
  const firstCard = page.locator(".catalog-card").first();
  await expect(firstCard).toHaveCSS("background-color", "rgb(19, 19, 24)");
  await expect(firstCard.locator(".catalog-card-source")).toHaveText("platform");
  await expect(firstCard.locator(".catalog-card-title")).toHaveCSS("font-size", "24px");
  await expect(firstCard.locator(".catalog-card-title")).toHaveCSS("color", "rgb(250, 250, 251)");
  const cardAccent = await firstCard.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return { background: style.backgroundColor, width: style.width, height: style.height };
  });
  expect(cardAccent).toEqual({ background: "rgb(238, 86, 13)", width: "2px", height: "16px" });
  await expect(firstCard.locator(".catalog-card-desc")).toHaveCSS("-webkit-line-clamp", "2");

  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    const controls = [
      await filter.locator(".tag-group").boundingBox(),
      await filter.getByRole("group", { name: "View mode" }).boundingBox(),
      ...(await Promise.all([
        selects.nth(0).boundingBox(),
        selects.nth(1).boundingBox(),
        selects.nth(2).boundingBox(),
      ])),
    ];
    const centerY = controls[0]!.y + controls[0]!.height / 2;
    for (const control of controls) {
      expect(control).not.toBeNull();
      expect(control!.y + control!.height / 2).toBeCloseTo(centerY, 0);
      expect((control?.y ?? 0) >= (searchRect?.y ?? 0) + (searchRect?.height ?? 0)).toBe(true);
    }
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);

  await expect(page).toHaveScreenshot("catalog-layout.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.01,
  });

  // The content pane, not the window, owns scrolling. Catalog filters must
  // leave with the page instead of sticking over the scrolled result cards.
  await expect(filter).toHaveCSS("position", "static");
  const content = page.locator(".app-content");
  await content.evaluate((element) => {
    element.scrollTop = 0;
  });
  const initialY = (await filter.boundingBox())!.y;
  await content.evaluate((element) => {
    element.scrollTop = 1000;
  });
  const scrollTop = await content.evaluate((element) => element.scrollTop);
  const scrolledY = (await filter.boundingBox())!.y;
  expect(scrollTop).toBeGreaterThan(0);
  expect(scrolledY).toBeCloseTo(initialY - scrollTop, 1);
});

test("deploy wizard keeps the designed compact frame through configure and review", async ({ page }) => {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/acme/catalog/core/postgresql-aws/deploy?version=1.4.0", {
    waitUntil: "networkidle",
  });
  await expect(page.getByRole("heading", { name: "Deploy PostgreSQL on AWS", exact: true })).toBeVisible();
  await expect(page.getByLabel(/PostgreSQL engine version/)).toBeVisible();

  const wizard = page.locator(".deploy-wizard");
  const wizardRect = await wizard.boundingBox();
  expect(wizardRect).not.toBeNull();
  expect(wizardRect!.width).toBeLessThanOrEqual(720);
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    expect(wizardRect!.width).toBeCloseTo(720, 0);
  }
  const cardRect = await wizard.locator(":scope > .card").boundingBox();
  expect(cardRect).not.toBeNull();
  expect(cardRect!.width).toBeCloseTo(wizardRect!.width, 0);
  const stepperRect = await wizard.getByRole("list", { name: "Wizard progress" }).boundingBox();
  expect(stepperRect).not.toBeNull();
  expect(stepperRect!.width).toBeCloseTo(Math.min(wizardRect!.width, 320), 0);
  await expect(page.getByRole("link", { name: "Back to catalog item" })).toHaveAttribute(
    "href",
    "/acme/catalog/core/postgresql-aws",
  );
  await expect(wizard.locator(".wizard-actions")).toHaveCSS("justify-content", /^(?:flex|flow)-start$/);

  await page.getByLabel("Instance name", { exact: true }).fill("orders-db");
  await page.getByLabel("Target cluster", { exact: true }).selectOption("cl-eks-prod");
  await page.getByLabel(/PostgreSQL engine version/).fill("16");
  await page.getByLabel(/Storage \(Gi\)/).fill("100");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Review", exact: true })).toBeVisible();
  await expect(wizard.locator(".deploy-wizard-meta")).toHaveCount(0);
  await expect(wizard.locator(".wizard-actions")).toHaveCSS("justify-content", /^(?:flex|flow)-start$/);
  expect((await wizard.boundingBox())!.width).toBeCloseTo(wizardRect!.width, 0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
