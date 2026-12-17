import { expect, test } from "@playwright/test";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

test("cluster detail defaults to the designed overview and keeps ordered working tabs", async ({ page }) => {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/acme/clusters/cl-kind-dev", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { name: "kind-dev", exact: true })).toBeVisible();
  const labels = await page.getByRole("tab").allTextContents();
  expect(labels[0]).toBe("Overview");
  expect(labels[1]).toBe("Connect");
  const instancesIndex = labels.indexOf("Instances");
  const auditIndex = labels.indexOf("Audit");
  const capabilitiesIndex = labels.indexOf("Capabilities");
  expect(labels.at(-1)).toBe("Settings");
  expect(instancesIndex).toBeGreaterThan(1);
  expect(auditIndex).toBeGreaterThan(instancesIndex);
  expect(capabilitiesIndex).toBeGreaterThan(auditIndex);
  const argocdIndex = labels.indexOf("ArgoCD");
  if (argocdIndex >= 0) {
    expect(argocdIndex).toBeGreaterThan(instancesIndex);
    expect(argocdIndex).toBeLessThan(auditIndex);
  }
  await expect(page.getByRole("tab", { name: "Overview", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator(".cluster-summary-card")).toHaveCount(4);
  await expect(page.getByTitle("Not reported by the cluster API")).toHaveCount(3);
  await expect(page.locator(".cluster-summary-card").last()).toContainText("Age");
  await expect(page.getByText("Conditions", { exact: true })).toBeVisible();
  await expect(page.getByText("Drift", { exact: true })).toBeVisible();
  await expect(page.getByText("Cluster details", { exact: true })).toBeVisible();
  await expect(page.getByText(/cloud=kind/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Decommission cluster", exact: true })).toHaveCount(0);

  await page.getByRole("tab", { name: "Connect", exact: true }).click();
  await expect(page.getByText("inari cluster connect cl-kind-dev", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Gateway (recommended)", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Direct API server", exact: true })).toBeVisible();
  await expect(page.getByText("Before you start", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Manage in Settings →", exact: true })).toBeVisible();
  await expect(page.locator("#kubectl-access")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Decommission cluster", exact: true })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("cluster-connect.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.01,
  });
  expect(await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )).toBeLessThanOrEqual(1);

  await page.getByRole("link", { name: "Kubectl access", exact: true }).click();
  const settingsTab = page.getByRole("tab", { name: "Settings", exact: true });
  await expect(settingsTab).toHaveAttribute("aria-selected", "true");
  await expect(settingsTab).toBeInViewport();
  await expect(page.locator("#kubectl-access")).toBeVisible();
  await expect(page.getByRole("button", { name: "Disable for this cluster", exact: true })).toHaveText("Disable");
  for (const section of [
    "General",
    "Scheduling",
    "Access",
    "GitOps",
    "Baseline repository",
    "Registration tokens",
    "Danger zone",
  ]) {
    await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Manage tokens", exact: true })).toHaveAttribute(
    "href",
    "/acme/settings/tokens/registration?cluster=cl-kind-dev",
  );
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("cluster-settings.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.01,
  });

  await page.getByRole("tab", { name: "Instances", exact: true }).click();
  await expect(page.getByRole("link", { name: "payments-db", exact: true })).toHaveAttribute(
    "href",
    "/acme/resources/ri-payments-db",
  );
  await expect(page.getByRole("link", { name: "orders-db", exact: true })).toHaveCount(0);

  await page.getByRole("tab", { name: "Audit", exact: true }).click();
  await expect(page.getByText("No audit events for this cluster.", { exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Capabilities", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Capabilities", exact: true })).toBeVisible();
  await expect(page.getByText("certificates.cert-manager.io", { exact: true })).toBeVisible();
  const groupFilter = page.getByLabel("Filter by API group", { exact: true });
  await expect(groupFilter).toBeVisible();
  await groupFilter.selectOption("argoproj.io");
  await expect(page.getByText("applications.argoproj.io", { exact: true })).toBeVisible();
  await expect(page.getByText("certificates.cert-manager.io", { exact: true })).toHaveCount(0);
  await groupFilter.selectOption("all");
  await expect(page.getByText("certificates.cert-manager.io", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Decommission cluster", exact: true })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("cluster-capabilities.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.01,
  });

  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Settings", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("button", { name: "Revoke cluster", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Decommission cluster", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Overview", exact: true }).click();
  await expect(page.getByRole("button", { name: "Decommission cluster", exact: true })).toHaveCount(0);
  await expect(page.locator(".cluster-summary-card")).toHaveCount(4);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
