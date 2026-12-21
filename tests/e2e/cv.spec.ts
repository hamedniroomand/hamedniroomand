import { expect, test } from '@playwright/test';

test.describe('résumé document', () => {
  test('is server-rendered with its own canonical and stays out of search', async ({ request }) => {
    const response = await request.get('/cv');
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('<title>Résumé · Hamed Niroomand</title>');
    expect(html).toContain('name="robots" content="noindex, follow"');
    expect(html).toContain('rel="canonical" href="http://localhost:3457/cv"');
    expect(html).toContain('<meta property="og:image" content="http://localhost:3457/og.png">');
    expect(html).toContain('Frontend Team Lead');
    expect(html).toContain('B.Sc. Mechanical Engineering');
  });

  test('has the sections of a résumé in order', async ({ page }) => {
    await page.goto('/cv');
    const sheet = page.locator('.sheet');
    await expect(sheet.getByRole('heading', { level: 1 })).toHaveText('Hamed Niroomand');
    await expect(sheet.getByRole('heading', { level: 2 })).toHaveText([
      'Summary',
      'Experience',
      'Open source',
      'Skills',
      'Education',
      'Languages',
    ]);
    await expect(sheet.locator('.job__head h3')).toHaveText([
      'Jack Westin',
      'Thales MFI GmbH',
      'FARO Creaform',
      'Joorchin Digital Marketing Agency',
      'Xaankoo',
      'B.Sc. Mechanical Engineering',
    ]);
    await expect(sheet).toContainText('concurrent with Jack Westin');
    await expect(sheet.getByRole('link', { name: 'hamed@niroomand.dev' })).toHaveAttribute(
      'href',
      'mailto:hamed@niroomand.dev',
    );
  });

  test('links the other formats and prints', async ({ page }) => {
    await page.goto('/cv');
    const formats = page.getByRole('list', { name: 'Other formats' });
    await expect(formats.getByRole('link', { name: 'PDF' })).toHaveAttribute(
      'download',
      'hamed-niroomand-cv.pdf',
    );
    await expect(formats.getByRole('link', { name: 'JSON' })).toHaveAttribute('href', '/api/cv');
    await expect(formats.getByRole('link', { name: 'Terminal' })).toHaveAttribute('href', '/tty');

    await page.evaluate(() => {
      window.print = () => document.documentElement.setAttribute('data-printed', '');
    });
    await page.getByRole('button', { name: 'Print this page' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-printed', '');
  });

  test('the depth decides how much of each job the page shows', async ({ page }) => {
    await page.goto('/cv?depth=q');
    const points = page.locator('.sheet .job__points').first();
    await expect(points).toBeHidden();
    await expect(page.getByRole('heading', { level: 2, name: 'Open source' })).toBeHidden();

    await page.goto('/cv?depth=d');
    await expect(points).toBeVisible();
    const body = points.locator('li span[data-tier="v"]').first();
    await expect(body).toBeHidden();

    await page.goto('/cv?depth=v');
    await expect(body).toBeVisible();
  });

  test('the printed page has no site chrome and uses dark ink on white', async ({ page }) => {
    await page.goto('/cv');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.site-header')).toBeHidden();
    await expect(page.locator('.site-footer')).toBeHidden();
    await expect(page.locator('.cv__bar')).toBeHidden();
    await expect(page.locator('.sheet')).toBeVisible();
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(background).toBe('rgb(255, 255, 255)');
  });

  test('the PDF is the résumé and not an older file', async ({ request }) => {
    const response = await request.get('/hamed-niroomand-cv.pdf');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    const body = await response.body();
    expect(body.subarray(0, 5).toString()).toBe('%PDF-');
    // The print of the page links the real site, never the server that printed it.
    expect(body.toString('latin1')).not.toContain('localhost');
  });
});

test.describe('terminal résumé', () => {
  test('keeps its own address and stays out of search', async ({ request }) => {
    const html = await (await request.get('/tty')).text();
    expect(html).toContain('name="robots" content="noindex, follow"');
    expect(html).toContain('rel="canonical" href="http://localhost:3457/tty"');
    expect(html).toContain('id="exp-jack-westin"');
  });
});
