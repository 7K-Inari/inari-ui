// @p1 @settings — tenant git config write path (e2e plan P1-3).
//
// Live e2e environment topology (post kind): inari-server runs with
// INARI_GIT_PROVIDER=local and writes real bare repos (go-git) into the
// shared RWX PVC at <root>/<repo>.git; the git-service Deployment serves
// that PVC over the git protocol (git daemon --export-all, ClusterIP :9418
// — E2E_GIT_URL). The tenant's default state repo (the bare-name convention
// e2e-org-inari-state) is materialized by the tenant-created RBAC
// materialization the seed triggers, so before exercising the UI write path
// this spec asserts the CURRENT config's repo is actually served — the
// precondition proves server -> PVC -> daemon end to end. (Skipped when
// GIT_URL is unset — the legacy kind local loop has no daemon.)
//
// As dev-admin in tenant "E2E Org" (slug e2e-org): set a NEW unique
// scaffoldGitOrg through Settings → Git, save, then poll
// GET /api/v1/tenants/{org}/git-config (helpers/api.ts) until the server
// reports the new value while the configured state repo stays unchanged. The
// config is SHARED, so the spec restores the original values through the same
// UI path before it exits (spec independence — see README rule 4).
//
// scaffoldGitOrg is an owner/default used by later scaffold runs, not a new
// state-repo name. No repository materialization is asserted for this field.

import { expect, test } from "../../fixtures/failure-dump";

import { uniqueName } from "../../fixtures/org";
import { ApiClient } from "../../helpers/api";
import { GIT_URL, TENANT_SLUG } from "../../helpers/env";
import { lsRemote } from "../../helpers/git";
import { poll } from "../../helpers/poll";
import { AppShellPage } from "../../pages/app-shell.page";
import { GitConfigSettingsPage } from "../../pages/settings/git-config.page";

const NEW_SCAFFOLD_GIT_ORG = uniqueName("scaffold");

interface TenantGitConfig {
  repo: string;
  baseBranch?: string;
  commitPolicy?: string;
  scaffoldGitOrg?: string;
}

test("git config write path persists via the local provider @p1 @settings", async ({
  page,
}) => {
  test.setTimeout(120_000);

  const api = await ApiClient.forPersona();
  const readConfig = () =>
    api
      .get<{ config?: TenantGitConfig }>(`/api/v1/tenants/${TENANT_SLUG}/git-config`)
      .then((b) => b.config);
  const original = await readConfig();
  expect(original?.repo, "current git config resolvable via API").toBeTruthy();

  // Precondition (live env): the tenant's configured state repo is served
  // by the in-cluster git service — the git write path is alive before the
  // UI mutates the config. ls-remote resolves with [] for a ref-less repo,
  // so the assertion is reachability, not content.
  if (GIT_URL) {
    await poll(
      async () => {
        const refs = await lsRemote(`${GIT_URL}/${original!.repo}.git`);
        expect(Array.isArray(refs)).toBe(true);
      },
      { timeout: 60_000, interval: 5_000, message: "git service serves the tenant state repo" },
    );
  }

  // Boot the console as dev-admin and land on Settings → Git.
  const shell = new AppShellPage(page);
  await page.goto(`/${TENANT_SLUG}/settings/org/git`, { waitUntil: "domcontentloaded" });
  await shell.waitForBoot();
  await shell.waitPastLoading();
  const git = new GitConfigSettingsPage(page);

  // --- mutate through the UI ---
  await git.editDefaults();
  await poll(async () => expect(git.scaffoldGitOrgInput()).toHaveValue(original!.scaffoldGitOrg ?? ""), {
    timeout: 20_000,
    interval: 1_000,
    message: "git form loaded with current scaffold owner",
  });
  await git.setScaffoldGitOrg(NEW_SCAFFOLD_GIT_ORG);
  await git.save();
  await poll(async () => expect(git.savedMessage()).toBeVisible(), {
    timeout: 20_000,
    interval: 1_000,
    message: "git config save confirmation",
  });

  // --- persisted without changing the configured state repo ---
  await poll(
    async () => {
      const cfg = await readConfig();
      expect(cfg?.scaffoldGitOrg).toBe(NEW_SCAFFOLD_GIT_ORG);
      expect(cfg?.repo).toBe(original!.repo);
    },
    { timeout: 30_000, interval: 2_000, message: "scaffold owner persisted via API" },
  );

  // --- restore the original config through the same UI path (shared org) ---
  // Saving returns the card to its read-only view, so enter edit mode again.
  await git.editDefaults();
  await git.setScaffoldGitOrg(original!.scaffoldGitOrg ?? "");
  await git.save();
  // The second save resets `saved` on submit, then unmounts the edit form and
  // returns to the read-only card. Require the success text and Edit Defaults.
  await poll(
    async () => {
      await expect(git.savedMessage()).toBeVisible();
      await expect(git.editDefaultsButton()).toBeVisible();
    },
    { timeout: 20_000, interval: 1_000, message: "git config restore confirmation" },
  );
  await poll(
    async () => {
      const cfg = await readConfig();
      expect(cfg?.scaffoldGitOrg ?? "").toBe(original!.scaffoldGitOrg ?? "");
      expect(cfg?.repo).toBe(original!.repo);
    },
    { timeout: 30_000, interval: 2_000, message: "git config restored via API" },
  );
});
