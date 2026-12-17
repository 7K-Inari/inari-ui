import { expect, test } from "@playwright/test";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

test("clusters uses the designed compact filters and operational table", async ({ page }) => {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/acme/clusters", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { name: "Clusters", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to overview" })).toHaveAttribute(
    "href",
    "/acme/overview",
  );
  for (const label of ["All", "Healthy", "Degraded", "Pending"]) {
    await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();
  }
  await expect(page.locator(".cluster-filter-bar .tag-group .chip")).toHaveCount(0);
  const disconnected = page.getByRole("button", { name: "Disconnected · 0", exact: true });
  await expect(disconnected).toHaveClass(/cluster-disconnected-filter/);
  await expect(disconnected).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.locator("thead")).toContainText("Version");
  await expect(page.locator("thead")).toContainText("Nodes");
  await expect(page.locator("thead")).toContainText("Age");
  await expect(page.locator("thead")).not.toContainText("Labels");
  await expect(page.locator("thead")).not.toContainText("Capabilities");
  await expect(page.getByTitle("Node count is not reported by the cluster API").first()).toHaveText("—");

  await disconnected.click();
  await expect(disconnected).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/status=disconnected/);
  await expect(page.getByText("No clusters match this filter.")).toBeVisible();

  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByRole("link", { name: "kind-dev", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Degraded", exact: true }).click();
  await expect(page.getByRole("link", { name: "eks-prod-eu", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "kind-dev", exact: true })).toHaveCount(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
