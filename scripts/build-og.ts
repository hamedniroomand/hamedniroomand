import { readFile, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

import {
  listMarkdown,
  readJson,
  readMarkdown,
  slugOf,
  validate,
} from '../modules/cv-content/read.ts';
import { ogCardFile } from '../shared/cv/og-card.ts';
import type { Profile } from '../shared/schemas/profile.ts';
import { ProfileSchema } from '../shared/schemas/profile.ts';
import { ProjectFrontmatter } from '../shared/schemas/project.ts';
import { DEFAULT_SITE_HOST } from '../shared/site-host.ts';

interface Card {
  file: string;
  /** The small line above the heading. */
  eyebrow: string;
  /** The path shown at the right of the eyebrow row. */
  path: string;
  heading: string;
  /** The second part of the heading. It takes the cold data colour. */
  accent: string;
  line: string;
}

const WIDTH = 1200;
const HEIGHT = 630;
const FONT_FILES = 'node_modules/@fontsource-variable';
const FONTS = {
  display: `${FONT_FILES}/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2`,
  mono: `${FONT_FILES}/martian-mono/files/martian-mono-latin-wdth-normal.woff2`,
  sans: `${FONT_FILES}/geist/files/geist-latin-wght-normal.woff2`,
};

/** The dark theme of the site. Keep these values equal to `app/assets/css/themes.css`. */
const THEME = {
  bg: '#0b0c0e',
  fg: '#eef0f2',
  dim: '#9ba3ae',
  hot: '#ff5a36',
  cold: '#7de3ff',
  border: '#2b3038',
};

interface CardFonts {
  display: string;
  mono: string;
  sans: string;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Each project gets a card of its own, so a shared link shows the project and not the home page. */
async function projectCards(): Promise<Card[]> {
  const projectList: Card[] = [];
  for (const name of await listMarkdown('content/projects')) {
    const file = `content/projects/${name}`;
    const project = validate(ProjectFrontmatter, (await readMarkdown(file)).data, file);
    const slug = slugOf(name);
    const client = project.client !== undefined;
    projectList.push({
      file: `public/${ogCardFile(slug)}`,
      eyebrow: client ? 'Client work' : 'Project',
      path: `~/projects/${slug}`,
      heading: `${project.name}.`,
      accent: project.tagline,
      line: `${client ? 'Client work' : 'A project'} by Hamed Niroomand. Read it at ${DEFAULT_SITE_HOST}.`,
    });
  }
  return projectList;
}

function cards(profile: Profile): Card[] {
  return [
    {
      file: `public/${ogCardFile('home')}`,
      eyebrow: 'Personal site',
      path: '~/hamed',
      heading: `${profile.name}.`,
      accent: 'Senior Frontend Engineer.',
      line: 'Measured results, work history, open source and agent tooling. The brief takes 30 seconds.',
    },
    {
      file: `public/${ogCardFile('resume')}`,
      eyebrow: 'Résumé',
      path: '~/hamed/cv',
      heading: profile.name,
      accent: profile.title,
      line: profile.tagline ?? '',
    },
    {
      file: `public/${ogCardFile('dotfiles')}`,
      eyebrow: 'Workbench',
      path: '~/.config',
      heading: 'Workbench.',
      accent: 'Borrow what is useful.',
      line: `The configuration files that ${profile.name} uses every day.`,
    },
  ];
}

/** A long line needs a smaller size, or it fills the whole card. */
function lineSize(text: string): number {
  if (text.length > 60) return 56;
  if (text.length > 44) return 68;
  if (text.length > 30) return 84;
  return 112;
}

function cardHtml(card: Card, fonts: CardFonts): string {
  return `<!doctype html>
<style>
  @font-face { font-family: 'Display'; font-weight: 200 800; font-stretch: 75% 100%; src: url(data:font/woff2;base64,${fonts.display}) format('woff2'); }
  @font-face { font-family: 'Mono'; font-weight: 100 800; font-stretch: 75% 112.5%; src: url(data:font/woff2;base64,${fonts.mono}) format('woff2'); }
  @font-face { font-family: 'Sans'; font-weight: 100 900; src: url(data:font/woff2;base64,${fonts.sans}) format('woff2'); }
  html, body { margin: 0; }
  body {
    position: relative; isolation: isolate; overflow: hidden;
    width: ${WIDTH}px; height: ${HEIGHT}px; box-sizing: border-box; padding: 60px 76px 56px;
    display: flex; flex-direction: column; justify-content: space-between;
    background: ${THEME.bg}; color: ${THEME.fg};
    font-family: 'Sans', system-ui, sans-serif;
  }
  /* The ticks of the time axis that the site draws behind its charts. */
  body::before {
    content: ''; position: absolute; z-index: -1; inset: 0;
    background-image: linear-gradient(90deg, rgb(238 240 242 / 5%) 1px, transparent 1px);
    background-size: 76px 100%; background-position: 76px 0;
  }
  .label {
    font: 500 19px / 1 'Mono', monospace; font-stretch: 100%;
    letter-spacing: 0.08em; text-transform: uppercase; color: ${THEME.dim};
  }
  .top { display: flex; justify-content: space-between; }
  .top span:last-child { text-transform: none; letter-spacing: 0; }
  h1 {
    margin: 0; font: 800 ${lineSize(card.heading)}px / 0.96 'Display', sans-serif;
    font-stretch: 75%; letter-spacing: -0.022em;
  }
  h1 span { display: block; margin-top: 8px; line-height: 1.04; font-size: ${lineSize(card.accent)}px; color: ${THEME.cold}; }
  p { margin: 28px 0 0; font-size: 27px; line-height: 1.45; color: ${THEME.dim}; max-width: 880px; }
  /* The mark of the site: the long span is before, the short span is after. */
  .spans { display: grid; gap: 8px; margin-bottom: 22px; }
  .spans i { display: block; height: 14px; border-radius: 2px; }
  .spans i:first-child { width: 100%; background: ${THEME.hot}; }
  .spans i:last-child { width: 27%; background: ${THEME.cold}; }
  .foot { display: flex; justify-content: space-between; }
  .foot span:first-child { color: ${THEME.fg}; text-transform: none; letter-spacing: 0; }
</style>
<div class="top label"><span>${escapeHtml(card.eyebrow)}</span><span>${escapeHtml(card.path)}</span></div>
<div>
  <h1>${escapeHtml(card.heading)}<span>${escapeHtml(card.accent)}</span></h1>
  <p>${escapeHtml(card.line)}</p>
</div>
<footer>
  <div class="spans"><i></i><i></i></div>
  <div class="foot label"><span>${DEFAULT_SITE_HOST}</span><span>before / after</span></div>
</footer>`;
}

async function readFont(file: string): Promise<string> {
  return (await readFile(file)).toString('base64');
}

async function main(): Promise<void> {
  const profile = validate(
    ProfileSchema,
    await readJson('content/profile.json'),
    'content/profile.json',
  );
  const fonts = {
    display: await readFont(FONTS.display),
    mono: await readFont(FONTS.mono),
    sans: await readFont(FONTS.sans),
  };
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
  });
  for (const card of [...cards(profile), ...(await projectCards())]) {
    await page.setContent(cardHtml(card, fonts));
    await page.evaluate(() => document.fonts.ready);
    await writeFile(card.file, await page.screenshot({ type: 'png' }));
    console.warn(`[og] wrote ${card.file}`);
  }
  await browser.close();
}

await main();
