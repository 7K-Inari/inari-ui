// @p1 @access — per-persona console capability gating.
//
// Seeded access profiles exercise member, team, and IAM management controls
// without changing any assignment. Every surface remains navigable in
// read-only mode; authorization decisions stay on the server.

import { expect, test } from "../../fixtures/failure-dump";
import type { Page } from "@playwright/test";

import { PERSONAS, authFile, type Persona } from "../../fixtures/auth";
import { TENANT_SLUG } from "../../helpers/env";
import { AccessPage } from "../../pages/access/access.page";
import { IAMTabPage } from "../../pages/access/iam.page";
import { IdentityTabPage } from "../../pages/access/identity.page";
import { MembersTabPage } from "../../pages/access/members.page";
import { AppShellPage } from "../../pages/app-shell.page";
import { CatalogPage } from "../../pages/catalog.page";
import { DeploysPage } from "../../pages/deploys.page";
import { SettingsPage } from "../../pages/settings/settings.page";

interface PersonaCase {
  key: keyof typeof PERSONAS;
  label: string;
  canManageMembers: boolean;
  canManageTeams: boolean;
  canManageRbac: boolean;
}

const MATRIX: PersonaCase[] = [
  { key: "devAdmin", label: "administrator", canManageMembers: true, canManageTeams: true, canManageRbac: true },
  { key: "operator", label: "operator", canManageMembers: true, canManageTeams: false, canManageRbac: false },
  { key: "editor", label: "editor", canManageMembers: false, canManageTeams: false, canManageRbac: false },
  { key: "viewer", label: "viewer", canManageMembers: false, canManageTeams: false, canManageRbac: false },
];

async function gotoTenantRoute(page: Page, route: string): Promise<AppShellPage> {
  const shell = new AppShellPage(page);
  await page.goto(`/${TENANT_SLUG}/${route}`, { waitUntil: "domcontentloaded" });
  await shell.waitForBoot();
  return shell;
}

async function expectSettingsReadOnly(
  page: Page,
  route: string,
  heading: string,
  writeButton: string,
): Promise<void> {
  const settings = new SettingsPage(page);
  await gotoTenantRoute(page, route);
  await expect(settings.heading(heading)).toBeVisible();
  await expect(settings.readOnlyNotice()).toBeVisible();
  await expect(page.getByRole("button", { name: writeButton, exact: true })).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(/internal server error|500/i);
}

for (const personaCase of MATRIX) {
  const persona: Persona = PERSONAS[personaCase.key];

  test.describe(`access gating: ${personaCase.label} (${persona.name}) @p1 @access`, () => {
    test.use({ storageState: authFile(persona) });

    test(`control set matches the ${personaCase.label} profile @p1 @access`, async ({ page }) => {
      await gotoTenantRoute(page, "access/members");

      await test.step("Access → Members", async () => {
        const members = new MembersTabPage(page);
        await expect(members.marker()).toBeVisible();
        await expect(members.readOnlyBadge()).toHaveCount(personaCase.canManageMembers ? 0 : 1);
        await expect(members.inviteTeamSelect()).toBeEnabled({ enabled: personaCase.canManageMembers });
        await expect(members.inviteButton()).toBeEnabled({ enabled: personaCase.canManageMembers });
        await expect(members.createTeamNameInput()).toBeEnabled({ enabled: personaCase.canManageTeams });
      });

      await test.step("Access → IAM", async () => {
        const access = new AccessPage(page);
        await access.selectTab(IAMTabPage.LABEL);
        const iam = new IAMTabPage(page);
        await expect(iam.marker()).toBeVisible();
        await expect(iam.readOnlyBadge()).toHaveCount(personaCase.canManageRbac ? 0 : 1);
        await expect(iam.reviewPlanButton()).toBeEnabled({ enabled: personaCase.canManageRbac });
        await expect(iam.inspectAccessButton()).toBeEnabled();
      });

      await test.step("Access → Identity", async () => {
        const access = new AccessPage(page);
        await access.selectTab(IdentityTabPage.LABEL);
        await expect(new IdentityTabPage(page).marker()).toBeVisible();
      });

      await test.step("Settings surface", async () => {
        const settings = new SettingsPage(page);
        await settings.goto();
        await expect(page).toHaveURL(new RegExp(`/${TENANT_SLUG}/settings/`));
        if (personaCase.key === "devAdmin") {
          await expect(settings.navItem("OIDC Clients")).toBeVisible();
          await settings.navItem("OIDC Clients").click();
          await expect(settings.heading("OIDC clients")).toBeVisible();
          await expect(page.getByRole("button", { name: "New client", exact: true })).toBeEnabled();
        } else {
          await expect(settings.navItem("OIDC Clients")).toHaveCount(0);
          await expect(settings.navItem("IdP Brokering")).toHaveCount(0);
        }
      });

      await test.step("Catalog + Deploys read surfaces", async () => {
        const catalog = new CatalogPage(page);
        await catalog.goto();
        await expect(catalog.marker()).toBeVisible();
        const deploys = new DeploysPage(page);
        await deploys.goto();
        await expect(deploys.marker()).toBeVisible();
      });

      if (personaCase.key === "devAdmin") {
        await test.step("positive baseline: write pages are fully usable", async () => {
          const settings = new SettingsPage(page);
          await gotoTenantRoute(page, "settings/notifications");
          await expect(settings.heading("Notifications")).toBeVisible();
          await expect(page.getByRole("button", { name: "New endpoint", exact: true })).toBeEnabled();
          await expect(settings.readOnlyNotice()).toHaveCount(0);
        });
      } else {
        await test.step("negative navigation: direct URLs remain read-only", async () => {
          await expectSettingsReadOnly(page, "settings/identity/clients", "OIDC clients", "New client");
          await expectSettingsReadOnly(page, "settings/notifications", "Notifications", "New endpoint");

          const iam = new IAMTabPage(page);
          await gotoTenantRoute(page, "access/iam");
          await expect(iam.marker()).toBeVisible();
          await expect(iam.reviewPlanButton()).toBeDisabled();
          await expect(iam.inspectAccessButton()).toBeEnabled();
          await expect(page.locator("body")).not.toContainText(/internal server error|500/i);
        });
      }
    });
  });
}
