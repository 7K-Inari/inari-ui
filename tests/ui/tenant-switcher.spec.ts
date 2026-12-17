import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

const FIXED_NOW = new Date("2026-10-13T12:00:00Z");

test("organization switcher uses a semantic panel and preserves active context", async ({ page }) => {
  await page.clock.install({ now: FIXED_NOW });
  await page.route("**/extensions/**/remoteEntry.js", (route) =>
    route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/all/overview", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "All tenants", exact: true })).toBeVisible();

  const trigger = page.getByRole("button", { name: /tenant context/i });
  await trigger.click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("border-top-width", "1px");
  await expect(menu).toHaveCSS("border-top-color", "rgba(255, 255, 255, 0.1)");
  await expect(menu).toHaveCSS("background-color", "rgb(19, 19, 24)");
  const radius = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.borderRadius = "var(--radius-md)";
    document.body.appendChild(probe);
    const value = getComputedStyle(probe).borderTopLeftRadius;
    probe.remove();
    return value;
  });
  expect(radius).not.toBe("");
  await expect(menu).toHaveCSS("border-radius", radius);
  await expect(menu.getByRole("menuitem", { name: "All tenants", exact: true })).toHaveClass(
    /active/,
  );

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
  await expect(page).toHaveScreenshot("organization-switcher.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.01,
  });

  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
