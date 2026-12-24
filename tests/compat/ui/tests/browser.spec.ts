import { expect, test, type Page } from '@playwright/test';

async function expectReady(page: Page) {
  await page.goto('/acme/extensions');
  const row = page.locator('li.extension-row', { hasText: 'contract-fixture' });
  await expect(row.getByText('Loaded', { exact: true })).toBeVisible();
}

async function expectNoContractSlots(page: Page, mode: 'missing' | 'incompatible') {
  await page.goto(`/acme/catalog?${mode}=1`);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-inari-slot^="contract-"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Contract', exact: true })).toHaveCount(0);
  await page.goto(`/acme/ext/contract?${mode}=1`);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-inari-slot="contract-page"]')).toHaveCount(0);
}

test('slot nav-item:contract-nav and page:contract-page', async ({ page }) => {
  await expectReady(page);
  await page.goto('/acme/ext/contract');
  await expect(page.locator('[data-inari-slot="contract-page"]')).toBeVisible();
  await expect(page.locator('a[href="/acme/ext/contract"]').first()).toHaveCount(1);
});

test('slot catalog-card:contract-card', async ({ page }) => {
  await expectReady(page);
  await page.goto('/acme/catalog');
  await expect(page.locator('[data-inari-slot="contract-card"]').first()).toBeVisible();
});

test('slot cluster-tab:contract-tab', async ({ page }) => {
  await expectReady(page);
  await page.goto('/acme/clusters/cl-kind-dev');
  await page.getByRole('tab', { name: 'Contract', exact: true }).click();
  await expect(page.locator('[data-inari-slot="contract-tab"]')).toBeVisible();
});

test('slot instance-action:contract-action', async ({ page }) => {
  await expectReady(page);
  await page.goto('/acme/deploys/ri-orders-db');
  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  const action = page.getByRole('button', { name: 'Contract action', exact: true });
  await expect(action).toBeVisible();
  await action.click();
});

test('slot form-widget:contract-picker', async ({ page }) => {
  await expectReady(page);
  await page.goto('/acme/catalog/core/postgresql-aws/deploy');
  await expect(page.locator('[data-inari-slot="contract-picker"]')).toBeVisible();
});

test('incompatible extension shows requirements and never mounts', async ({ page }) => {
  await page.goto('/acme/extensions?incompatible=1');
  const row = page.locator('li.extension-row', { hasText: 'contract-fixture' });
  await expect(row.getByText('Incompatible', { exact: true })).toBeVisible();
  await expect(row.getByText(/inari.ui.v1/).first()).toBeVisible();
  await expect(row.getByText(/contract_unsupported/)).toBeVisible();
  await expectNoContractSlots(page, 'incompatible');
});

test('missing extension declaration is required and never mounts', async ({ page }) => {
  await page.goto('/acme/extensions?missing=1');
  const row = page.locator('li.extension-row', { hasText: 'contract-fixture' });
  await expect(row.getByText('Incompatible', { exact: true })).toBeVisible();
  await expect(row.getByText(/contract_required/)).toBeVisible();
  await expectNoContractSlots(page, 'missing');
});
