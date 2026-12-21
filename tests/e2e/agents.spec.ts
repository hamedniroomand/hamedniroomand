import { expect, test } from '@playwright/test';

test.describe('agents section', () => {
  test('lists the agent work and the machine-readable addresses', async ({ page }) => {
    await page.goto('/');
    const agents = page.locator('#agents');
    await expect(agents.locator('.pieces h3')).toHaveText([
      'Cue',
      'Action Wire',
      'Private MCP server · Thales MFI',
      'AI chat tutor · Jack Westin',
    ]);
    for (const href of ['/llms.txt', '/cv.txt', '/api/cv'])
      await expect(agents.locator(`.speaks__rows a[href="${href}"]`)).toBeVisible();
  });

  test('the tool console calls the MCP endpoint of this site', async ({ page }) => {
    await page.goto('/');
    const tools = page.locator('#agents .console');
    const output = tools.locator('.console__output');
    await expect(output).toContainText('Pick a tool');

    const request = page.waitForRequest(
      candidate => candidate.url().endsWith('/mcp') && candidate.method() === 'POST',
    );
    await tools.getByRole('button', { name: 'Call get_profile' }).click();
    expect((await request).postDataJSON()).toMatchObject({
      method: 'tools/call',
      params: { name: 'get_profile' },
    });
    await expect(output.locator('pre')).toContainText('Hamed Niroomand');
  });

  test('a tool with an argument sends it and shows the answer', async ({ page }) => {
    await page.goto('/');
    const tools = page.locator('#agents .console');
    const tool = tools
      .getByRole('group', { name: 'Tools' })
      .getByRole('button', { name: 'search_resume' });
    await tool.click();
    await expect(tool).toHaveAttribute('aria-pressed', 'true');
    await tools.locator('.console__field input').first().fill('hydration');
    await tools.getByRole('button', { name: 'Call search_resume' }).click();
    await expect(tools.locator('.console__output pre')).toContainText(/hydration/i);
  });

  test('the pipeline demo stops at each human gate until it is approved', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const trace = page.locator('#agents .agents__trace');
    const status = trace.getByRole('status');
    await trace.getByRole('button', { name: /Start a run/ }).click();
    await expect(status).toContainText('Paused at a human gate');
    await trace.getByRole('button', { name: /Approve plan/ }).click();
    await expect(status).toContainText('Paused at a human gate');
    await trace.getByRole('button', { name: /Approve for merge/ }).click();
    await expect(trace.getByRole('button', { name: /Run it again/ })).toBeVisible();
    await expect(trace.locator('.cue__row[data-state="done"]')).toHaveCount(
      await trace.locator('.cue__row').count(),
    );
  });
});
