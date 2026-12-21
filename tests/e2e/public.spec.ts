import { expect, test } from '@playwright/test';

const PUBLIC_PAGES = [
  '/',
  '/projects',
  '/projects/cpm',
  '/projects/jack-westin',
  '/projects/diba-art-studio',
  '/projects/cue',
  '/projects/waverune',
  '/projects/kitdev',
  '/projects/edgefit',
  '/projects/layerscope',
  '/projects/masir',
  '/projects/vaporfit',
  '/projects/codepic',
  '/projects/action-wire',
  '/projects/webhooky',
  '/cv',
  '/colophon',
  '/dotfiles',
  '/dotfiles/vscode-settings',
];

test('the brief says who Hamed is and how to reach him', async ({ page }) => {
  await page.goto('/');
  const brief = page.locator('#brief');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Hamed Niroomand');
  await expect(brief).toContainText('Senior frontend engineer');
  await expect(brief).toContainText('Frontend Team Lead, Jack Westin');
  const pdf = brief.getByRole('link', { name: 'Download résumé (PDF)' });
  await expect(pdf).toHaveAttribute('href', '/hamed-niroomand-cv.pdf');
  await expect(pdf).toHaveAttribute('download', 'hamed-niroomand-cv.pdf');
  await expect(brief.getByRole('link', { name: 'Send a message' })).toHaveAttribute(
    'href',
    '/#contact',
  );
  await expect(page.getByLabel('Terminal input')).toHaveCount(0);
});

test('the brief offers the résumé in every other format', async ({ page }) => {
  await page.goto('/');
  const brief = page.locator('#brief');
  for (const [name, href] of [
    ['HTML', '/cv'],
    ['JSON', '/api/cv'],
    ['Markdown', '/llms-full.txt'],
    ['Text', '/cv.txt'],
    ['Terminal', '/tty'],
  ] as const)
    await expect(brief.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
});

test('the brief shows how long this page took in the browser', async ({ page }) => {
  await page.goto('/');
  const trace = page.getByRole('figure', { name: 'This page load, measured in your browser' });
  await expect(trace).toContainText(/paint\s*\d+ ms/);
});

test('the home page goes brief, proof, work, tools, agents, skills, principles, contact', async ({
  page,
}) => {
  await page.goto('/');
  const ids = await page
    .locator('.home > section')
    .evaluateAll(sections => sections.map(section => section.id));
  expect(ids).toEqual([
    'brief',
    'proof',
    'work',
    'tools',
    'agents',
    'skills',
    'principles',
    'contact',
  ]);
});

test('the proof shows the measured values before and after', async ({ page }) => {
  await page.goto('/');
  const proof = page.locator('#proof');
  await expect(proof.getByRole('heading', { level: 2 })).toHaveText('36 to 97, on a live product');
  await expect(proof).toContainText('8.5');
  await expect(proof).toContainText('1,570');
  await expect(proof.getByRole('button', { name: /Run the race/ })).toBeVisible();
});

test('the nav reaches every part and the footer keeps the extras', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link')).toHaveText(['Work', 'Projects', 'Agents', 'CV', 'Contact']);
  await expect(nav.getByRole('link', { name: 'CV' })).toHaveAttribute('href', '/cv');
  const footer = page.locator('.site-footer');
  const formats = footer.getByRole('navigation', { name: 'Same résumé, other formats' });
  await expect(formats.getByRole('link')).toHaveText([
    'HTML',
    'PDF',
    'JSON',
    'Markdown',
    'Text',
    'Terminal',
  ]);
  await expect(footer.getByRole('link', { name: 'LinkedIn', exact: true })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Colophon', exact: true })).toHaveAttribute(
    'href',
    '/colophon',
  );
  await footer.getByRole('link', { name: 'Workbench', exact: true }).click();
  await expect(page).toHaveURL(/\/dotfiles$/);
});

test('the work history shows every job with its roles and filters by kind of work', async ({
  page,
}) => {
  await page.goto('/');
  const work = page.locator('#work');
  await expect(work.locator('.job')).toHaveCount(5);
  const job = work.locator('#exp-jack-westin');
  await expect(job).toContainText('Frontend Team Lead');
  await expect(job).toContainText('Senior Frontend Developer');
  await expect(work.locator('#exp-thales')).toContainText(
    'Technical Consultant & Software Engineer',
  );
  await expect(work).not.toContainText(/full[- ]stack/i);

  const lenses = work.getByRole('group', { name: 'Kind of work' });
  const highlights = work.locator('.job__highlights > li:visible');
  await expect(highlights).toHaveCount(17);
  await lenses.getByRole('button', { name: /^AI/ }).click();
  await expect(lenses.getByRole('button', { name: /^AI/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(highlights).toHaveCount(2);
  await lenses.getByRole('button', { name: /^All/ }).click();
  await expect(highlights).toHaveCount(17);
});

test('a highlight opens to its full text', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('#exp-jack-westin .job__highlights details').first();
  await expect(first).not.toHaveAttribute('open');
  await first.locator('summary').click();
  await expect(first).toHaveAttribute('open');
  await expect(first).toContainText('Lighthouse');
});

test('the tools section shows open source apart from client work', async ({ page }) => {
  await page.goto('/');
  const tools = page.locator('#tools');
  await expect(tools.locator('.registry__name a')).toHaveCount(10);
  const cases = tools.locator('.case');
  await expect(cases).toHaveCount(3);
  await expect(cases.first()).toHaveAttribute('id', 'project-jack-westin');
  await expect(tools.locator('#project-cpm')).toBeVisible();
  await expect(tools.getByRole('link', { name: /All 13 projects/ })).toHaveAttribute(
    'href',
    '/projects',
  );
  await tools.getByRole('link', { name: 'Explore Jack Westin' }).click();
  await expect(page).toHaveURL(/\/projects\/jack-westin$/);
  await expect(page.getByRole('link', { name: /Flashcards/ })).toHaveAttribute(
    'href',
    'https://jackwestin.com/flashcards/browse',
  );
  await expect(page.getByRole('link', { name: /Chrome extension/ })).toHaveAttribute(
    'href',
    /chromewebstore\.google\.com/,
  );
  await expect(page.getByText('Private source', { exact: true })).toBeVisible();
});

test('the skills search answers from the work history', async ({ page }) => {
  await page.goto('/');
  const skills = page.locator('#skills');
  const answer = skills.getByRole('status');
  await expect(answer).toContainText('Nothing typed yet');
  await skills.getByRole('searchbox', { name: 'Search skills' }).fill('Nuxt');
  await expect(answer).toContainText('Yes.');
  await expect(answer.getByRole('link', { name: 'role Jack Westin' })).toHaveAttribute(
    'href',
    '/#exp-jack-westin',
  );
  await skills.getByRole('searchbox', { name: 'Search skills' }).fill('Rust');
  await expect(answer).toContainText('No.');
  await expect(answer).toContainText('No record of Rust');
});

test('the projects page lists every project and filters by kind', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All 13 projects');
  const cards = page.locator('.projects__grid .case');
  await expect(cards).toHaveCount(13);
  const filters = page.getByRole('group', { name: 'Kind of project' });
  await filters.getByRole('button', { name: /^CLI/ }).click();
  await expect(cards).toHaveCount(3);
  await expect(page.getByText('3 of 13 shown')).toBeVisible();
  await filters.getByRole('button', { name: /^Case study/ }).click();
  await expect(cards).toHaveCount(3);
  await page.locator('#project-cpm').getByRole('heading').getByRole('link').click();
  await expect(page).toHaveURL(/\/projects\/cpm$/);
});

test('public terminal opens on demand and closes with focus restored', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Open terminal', exact: true });
  await trigger.click();
  const input = page.getByLabel('Terminal input');
  await expect(input).toBeVisible();
  await expect(page.getByRole('log')).toContainText("'menu' for guided mode");
  await input.fill('ls experience');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('jack-westin');
  await page.getByRole('button', { name: 'Close terminal' }).click();
  await expect(input).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(input).toBeFocused();
});

test('public pages fit the viewport and keep the main navigation', async ({ page }) => {
  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    // A visual hides its overflow, so clipped content never widens the page. Check the frame.
    const clipped = await page.locator('.project-visual').evaluateAll(
      frames =>
        frames.filter(frame => {
          const line = frame.querySelector('.visual-bottomline');
          return (
            line && line.getBoundingClientRect().bottom > frame.getBoundingClientRect().bottom + 1
          );
        }).length,
    );
    expect(clipped, path).toBe(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      path,
    ).toBe(true);
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  }
});

test('public pages fit a tablet in portrait', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the tablet width is set from the desktop project');
  await page.setViewportSize({ width: 744, height: 1000 });
  for (const path of ['/', '/projects', '/projects/cue', '/cv', '/colophon', '/dotfiles']) {
    await page.goto(path);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      path,
    ).toBe(true);
  }
});

test('every public page has one main heading and no repeated id', async ({ page }) => {
  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }), path).toHaveCount(1);
    const repeated = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
      return ids.filter((id, index) => ids.indexOf(id) !== index);
    });
    expect(repeated, path).toEqual([]);
  }
});

test('the public terminal explores without moving the page', async ({ page }) => {
  await page.goto('/projects/cue');
  await page.getByRole('button', { name: 'Open terminal', exact: true }).click();
  const input = page.getByLabel('Terminal input');

  // These look around or print to the window. None of them opens a page.
  for (const command of ['cd ~', 'whoami', 'ls ~/projects', 'cd ~/experience/thales', 'tree ~']) {
    await input.fill(command);
    await input.press('Enter');
  }
  await expect(page.getByRole('log')).toContainText('Senior Frontend Engineer');
  await expect(page).toHaveURL(/\/projects\/cue$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cue');
  await expect(page.locator('#public-terminal')).not.toHaveClass(/terminal-dock--minimized/);
});

test('a career command shows its section of the home page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone opens the terminal over the whole page');
  await page.goto('/');
  await page.getByRole('button', { name: 'Open terminal', exact: true }).click();
  const input = page.getByLabel('Terminal input');
  await input.fill('bat ~/experience/thales/README.md');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('Thales MFI GmbH');
  await expect(page).toHaveURL(/\/#exp-thales$/);
  await expect(page.locator('#exp-thales')).toBeInViewport();
  // The page is the same one, so the window stays where it is.
  await expect(page.locator('#public-terminal')).not.toHaveClass(/terminal-dock--minimized/);
});

test('the project page leads with the product and keeps the repository secondary', async ({
  page,
}) => {
  await page.goto('/projects/kitdev');
  const actions = page.locator('.project__head .actions a');
  await expect(actions.first()).toHaveText(/Visit KitDev Space/);
  await expect(actions.first()).not.toHaveClass(/btn-ghost/);
  const repo = page.getByRole('link', { name: /View on GitHub/ });
  await expect(repo).toHaveClass(/btn-ghost/);
  await expect(repo).toHaveAttribute('href', 'https://github.com/hamedniroomand/kitdev-space');
});

test('the project page has a spec sheet and leads to the next project', async ({ page }) => {
  await page.goto('/projects/cue');
  const spec = page.locator('.project__spec');
  await expect(spec).toContainText('Kind');
  await expect(spec).toContainText('Built with');
  const pager = page.getByRole('navigation', { name: 'More projects' });
  await expect(pager.getByRole('link', { name: /All projects/ })).toHaveAttribute(
    'href',
    '/projects',
  );
  await pager.getByRole('link', { name: /Next/ }).click();
  await expect(page).toHaveURL(/\/projects\/kitdev$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('KitDev Space');
});

test('the private client project links the company site and has no repository', async ({
  page,
}) => {
  await page.goto('/projects/cpm');
  const visit = page.getByRole('link', { name: /Visit Customer Portfolio Management/ });
  await expect(visit).toHaveAttribute('href', 'https://thales-mfi.com');
  await expect(page.getByRole('link', { name: /View on GitHub/ })).toHaveCount(0);
  await expect(page.getByText('Private source', { exact: true })).toBeVisible();
});

test('the terminal window minimizes, maximizes and keeps its session', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open terminal', exact: true }).click();
  const input = page.getByLabel('Terminal input');
  await input.fill('ls projects');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('cue');

  const dock = page.locator('#public-terminal');
  // A phone has no room for a small window, so the terminal opens at full size there.
  await expect(dock).toHaveClass(isMobile ? /terminal-dock--maximized/ : /terminal-dock--normal/);
  if (isMobile) {
    await page.getByRole('button', { name: 'Restore terminal size' }).click();
    await expect(dock).toHaveClass(/terminal-dock--normal/);
  }

  await page.getByRole('button', { name: 'Maximize terminal' }).click();
  await expect(dock).toHaveClass(/terminal-dock--maximized/);
  await page.getByRole('button', { name: 'Restore terminal size' }).click();
  await expect(dock).toHaveClass(/terminal-dock--normal/);

  await page.getByRole('button', { name: 'Minimize terminal' }).click();
  await expect(dock).toHaveClass(/terminal-dock--minimized/);
  await expect(input).toBeHidden();

  // The window comes back at the size it had, and the shell session is still there.
  await page.getByRole('button', { name: 'Restore terminal', exact: true }).click();
  await expect(dock).toHaveClass(/terminal-dock--normal/);
  await expect(input).toBeVisible();
  await expect(page.getByRole('log')).toContainText('cue');
});

test('the terminal minimizes when a command opens another page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open terminal', exact: true }).click();
  const dock = page.locator('#public-terminal');
  await expect(dock).not.toHaveClass(/terminal-dock--minimized/);

  const input = page.getByLabel('Terminal input');
  await input.fill('cat ~/.vscode/extensions.txt');
  await input.press('Enter');

  await expect(page).toHaveURL(/\/dotfiles\/vscode-extensions$/);
  await expect(dock).toHaveClass(/terminal-dock--minimized/);

  // The session is still there when the window comes back.
  await page.getByRole('button', { name: 'Restore terminal', exact: true }).click();
  await expect(page.getByRole('log')).toContainText('vue.volar');
});

test('a command for the page already open leaves the terminal alone', async ({ page }) => {
  await page.goto('/projects/cue');
  const dock = page.locator('#public-terminal');

  // The path button runs `bat ~/projects/cue/README.md`, whose page is this one.
  await page.getByRole('button', { name: /~\/projects\/cue/ }).click();
  await expect(page.getByRole('log')).toContainText('Cue');
  await expect(page).toHaveURL(/\/projects\/cue$/);
  await expect(dock).not.toHaveClass(/terminal-dock--minimized/);

  // A command whose page is a different one still steps out of the way.
  const input = page.getByLabel('Terminal input');
  await input.fill('cat ~/.config/Code/User/settings.json');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/dotfiles\/vscode-settings$/);
  await expect(dock).toHaveClass(/terminal-dock--minimized/);
});

test('the colophon says how the site is built', async ({ page, request }) => {
  const html = await (await request.get('/colophon')).text();
  expect(html).toContain('<title>Colophon · Hamed Niroomand</title>');
  expect(html).toContain('rel="canonical" href="http://localhost:3457/colophon"');

  await page.goto('/colophon');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How this site is built');
  await expect(page.getByRole('heading', { level: 2, name: 'One content source' })).toBeVisible();
  const facts = page.getByRole('complementary', { name: 'This build' });
  await expect(facts).toContainText('Agent tools');
  await expect(facts.getByRole('link', { name: /Open the workbench/ })).toHaveAttribute(
    'href',
    '/dotfiles',
  );
});

test('an unknown address answers 404 with a way back', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing at this address');
  await expect(page.locator('.error-page')).toContainText('404');
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#brief')).toBeVisible();
});

test('the name fits the page on every screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the widths are set from the desktop project');
  for (const width of [320, 390, 700, 701, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.locator('.hero-name').evaluate(name => {
      const edge = name.getBoundingClientRect().right;
      return [...name.querySelectorAll('.hero-name__word')].map(word =>
        Math.max(0, Math.round(word.getBoundingClientRect().right - edge)),
      );
    });
    expect(Math.max(...overflow), `at ${width}px`).toBe(0);
  }
});
