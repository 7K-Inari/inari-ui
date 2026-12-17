import { expect, test } from "@playwright/test";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

test("deploys is a dedicated compact deployed-instances view", async ({ page }) => {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/acme/deploys", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { name: "Deploys", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Resources", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Platform resources" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Deploy from catalog", exact: true })).toHaveAttribute(
    "href",
    "/acme/catalog",
  );
  await expect(page.getByRole("link", { name: "orders-db", exact: true })).toHaveAttribute(
    "href",
    "/acme/deploys/ri-orders-db",
  );
  const updatedLabel = (page.viewportSize()?.width ?? 0) < 640
    ? page.getByRole("cell", { name: /^Updated / }).first()
    : page.getByRole("columnheader", { name: "Updated", exact: true });
  await expect(updatedLabel).toBeVisible();

  const filter = page.locator(".deploys-filters");
  await expect(filter).toBeVisible();
  const search = await filter.locator(".deploys-search").boundingBox();
  const cluster = await filter.locator(".deploys-cluster-filter").boundingBox();
  const health = await filter.locator(".deploys-health-filters").boundingBox();
  expect(search).not.toBeNull();
  expect(cluster).not.toBeNull();
  expect(health).not.toBeNull();
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    expect(cluster!.width).toBeCloseTo(200, 0);
    const searchCenter = search!.y + search!.height / 2;
    const clusterCenter = cluster!.y + cluster!.height / 2;
    const healthCenter = health!.y + health!.height / 2;
    expect(searchCenter).toBeCloseTo(clusterCenter, 0);
    expect(clusterCenter).toBeCloseTo(healthCenter, 0);
    expect(search!.x + search!.width).toBeLessThanOrEqual(cluster!.x);
    expect(cluster!.x + cluster!.width).toBeLessThanOrEqual(health!.x);
  }

  await page.getByRole("button", { name: "Progressing (1)", exact: true }).click();
  await expect(page.getByRole("link", { name: "payments-db", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "orders-db", exact: true })).toHaveCount(0);
  await expect(page).toHaveURL(/health=progressing/);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
