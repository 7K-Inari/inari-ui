// @p0 @smoke — console boot and Access tab navigation.
//
// Drives a real browser through the "E2E Org" tenant card and the Access
// section's Members / IAM / Identity tabs, asserting each tab's real content
// renders. The IAM marker also guards against serving a stale pre-V2 bundle.

import { expect, test } from "../../fixtures/failure-dump";

import { TENANT_NAME } from "../../helpers/env";
import { AccessPage } from "../../pages/access/access.page";
import { IAMTabPage } from "../../pages/access/iam.page";
import { IdentityTabPage } from "../../pages/access/identity.page";
import { MembersTabPage } from "../../pages/access/members.page";
import { AppShellPage } from "../../pages/app-shell.page";

test("access tabs render their markers @p0 @smoke", async ({ page }) => {
  const shell = new AppShellPage(page);

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await shell.waitForBoot();

  await shell.openTenant(TENANT_NAME);
  const access = new AccessPage(page);
  await access.goto();

  const tabs = [
    { label: MembersTabPage.LABEL, marker: () => new MembersTabPage(page).marker() },
    { label: IAMTabPage.LABEL, marker: () => new IAMTabPage(page).marker() },
    { label: IdentityTabPage.LABEL, marker: () => new IdentityTabPage(page).marker() },
  ];

  for (const { label, marker } of tabs) {
    await test.step(`tab "${label}"`, async () => {
      await access.selectTab(label);
      await expect(marker()).toBeVisible();
    });
  }
});
