import { expect, test } from '@playwright/test';

const SECTIONS = ['proof', 'work', 'tools', 'agents', 'skills', 'principles', 'contact'];

test('reduced motion stops every timed animation and hides no content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const id of SECTIONS) {
    const heading = page.locator(`#${id}`).getByRole('heading', { level: 2 });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading, id).toBeVisible();
    expect(await heading.evaluate(element => getComputedStyle(element).opacity), id).toBe('1');
  }
  // The reading ruler follows the scroll position, so it moves only when the visitor does.
  const timed = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          animation =>
            animation.playState === 'running' && animation.timeline instanceof DocumentTimeline,
        ).length,
  );
  expect(timed).toBe(0);
});

test('a section that enters the screen is readable, with or without scroll timelines', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  for (const id of SECTIONS) {
    const heading = page.locator(`#${id}`).getByRole('heading', { level: 2 });
    await heading.evaluate(element => element.scrollIntoView({ block: 'center' }));
    await expect(heading, id).toBeVisible();
    await expect
      .poll(() => heading.evaluate(element => Number(getComputedStyle(element).opacity)), {
        message: id,
      })
      .toBeGreaterThan(0.9);
  }
});

test('the footer prints what the page cost over the wire', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('.site-footer');
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toContainText('This page cost');
  await expect(footer).toContainText(/\d+(\.\d+)? (kB|MB)/);
});

test('the theme follows the visitor to every public page', async ({ page }) => {
  await page.goto('/');
  await page.locator('.theme-picker > summary').click();
  await page.getByRole('button', { name: 'light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  for (const path of ['/projects', '/cv', '/colophon']) {
    await page.goto(path);
    await expect(page.locator('html'), path).toHaveAttribute('data-theme', 'light');
  }
});
