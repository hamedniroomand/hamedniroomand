import type { CvData } from '#shared/schemas/cv';

import {
  COLOPHON_PATH,
  DOTFILES_INDEX,
  PROJECTS_INDEX,
  dotfilePath,
  projectPath,
} from './panel-target.ts';

type IndexableContent = Pick<CvData, 'projects' | 'dotfiles'>;

/**
 * Every page that a search engine may index.
 * The résumé document and the résumé shell are not here. They carry a `noindex` tag,
 * because the home page is the page a search engine should show.
 */
export function indexableRoutes(cv: IndexableContent): string[] {
  return [
    '/',
    PROJECTS_INDEX,
    ...cv.projects.map(project => projectPath(project.slug)),
    DOTFILES_INDEX,
    ...cv.dotfiles.map(dotfile => dotfilePath(dotfile.slug)),
    COLOPHON_PATH,
  ];
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Builds the sitemap.
 * The addresses come from the same value as the canonical tags, so the two always agree.
 */
export function sitemapXml(siteUrl: string, routes: readonly string[]): string {
  const origin = siteUrl.replace(/\/+$/, '');
  const entries = routes
    .map(route => `  <url>\n    <loc>${escapeXml(`${origin}${route}`)}</loc>\n  </url>`)
    .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries,
    '</urlset>',
    '',
  ].join('\n');
}
