import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

function depthOption(page: Page, label: string): Locator {
  return page.getByRole('group', { name: 'Reading depth' }).locator('label', { hasText: label });
}

test.describe('reading depth', () => {
  test('the default depth shows the proof and keeps the long text closed', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('radio', { name: '3 min', exact: true })).toBeChecked();
    await expect(page.locator('#proof')).toBeVisible();
    await expect(page.locator('#exp-xaankoo .job__detail')).toBeHidden();
  });

  test('the 30-second depth leaves the brief and the contact section', async ({ page }) => {
    await page.goto('/');
    await depthOption(page, '30 s').click();
    await expect(page.locator('html')).toHaveAttribute('data-depth', 'q');
    await expect(page.locator('#brief')).toBeVisible();
    await expect(page.locator('#contact')).toBeVisible();
    for (const id of ['proof', 'work', 'tools', 'agents', 'skills', 'principles'])
      await expect(page.locator(`#${id}`), id).toBeHidden();

    // The choice is saved, and the page has it before the first paint.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-depth', 'q');
    await expect(page.locator('#proof')).toBeHidden();

    await page.getByRole('button', { name: /Read the 3-minute version/ }).click();
    await expect(page.locator('html')).toHaveAttribute('data-depth', 'd');
    await expect(page.locator('#proof')).toBeVisible();
  });

  test('the full depth adds the long version of every job', async ({ page }) => {
    await page.goto('/');
    await depthOption(page, 'All').click();
    await expect(page.locator('html')).toHaveAttribute('data-depth', 'v');
    await expect(page.locator('#exp-xaankoo .job__detail')).toBeVisible();
  });

  test('a shared link opens the page at its depth', async ({ page }) => {
    await page.goto('/?depth=q');
    await expect(page.locator('html')).toHaveAttribute('data-depth', 'q');
    await expect(page.getByRole('radio', { name: '30 s', exact: true })).toBeChecked();
    await expect(page.locator('#proof')).toBeHidden();
  });

  test('the switch works before the scripts arrive', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('#proof')).toBeVisible();
    await expect(page.locator('#work')).toContainText('Jack Westin');
    await depthOption(page, '30 s').click();
    await expect(page.locator('#proof')).toBeHidden();
    await expect(page.locator('#contact')).toBeVisible();
    await context.close();
  });

  test('only the pages with reading tiers show the switch', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('group', { name: 'Reading depth' })).toHaveCount(0);
    await page.goto('/cv');
    await expect(page.getByRole('group', { name: 'Reading depth' })).toBeVisible();
  });
});

/** A key press before hydration reaches no listener, so press until the mode answers. */
async function pressInspectKey(page: Page): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Inspect', exact: true });
  await expect(async () => {
    if ((await toggle.getAttribute('aria-pressed')) !== 'true') await page.keyboard.press('i');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true', { timeout: 250 });
  }).toPass();
}

test.describe('inspect mode', () => {
  test.skip(({ isMobile }) => isMobile, 'the mode follows a pointer and a keyboard');

  test('names the content file and the command of a block', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Inspect', exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await pressInspectKey(page);

    const panel = page.getByRole('complementary', { name: 'Inspector' });
    await expect(panel).toContainText('Point at a block');
    await page.locator('#brief h1').hover();
    await expect(panel).toContainText('content/profile.json');
    await expect(panel).toContainText('$ whoami');

    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  test('a click pins a block instead of following its link', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Inspect', exact: true }).click();
    const panel = page.getByRole('complementary', { name: 'Inspector' });
    await page.locator('#tools .registry__name a').first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(panel).toContainText('pinned');
    await expect(panel).toContainText('content/projects/layerscope.md');
  });

  test('runs the command of a block in the terminal', async ({ page }) => {
    await page.goto('/');
    await pressInspectKey(page);
    await page.locator('#skills h2').hover();
    const panel = page.getByRole('complementary', { name: 'Inspector' });
    await expect(panel).toContainText('content/skills.json');
    await panel.getByRole('button', { name: 'Run in terminal' }).click();
    await expect(page.getByRole('log')).toContainText('Core frontend');
    await expect(panel).toHaveCount(0);
  });

  test('typing the letter in a field does not turn the mode on', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox', { name: 'Search skills' }).fill('i');
    await page.keyboard.type('i');
    await expect(page.getByRole('button', { name: 'Inspect', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});
