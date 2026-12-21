import { personJsonLd } from '#shared/cv/json-ld';
import { ogCardFile } from '#shared/cv/og-card';
import { CV_PATH, DOTFILES_INDEX, dotfilePath, RESUME_PATH } from '#shared/cv/panel-target';
import type { CvData } from '#shared/schemas/cv';
import type { Dotfile } from '#shared/schemas/dotfile';

const OG_IMAGE = { width: 1200, height: 630 };
const HOME_CARD_ALT =
  'Hamed Niroomand, Senior Frontend Engineer. Work history, projects and contact.';

interface PageSeo {
  title: string;
  description: string;
  path: string;
  siteName: string;
  robots: 'index, follow' | 'noindex, follow';
  ogType: 'website' | 'profile';
  card: string;
  cardAlt: string;
  jsonLd?: object;
}

function applySeo(seo: PageSeo): void {
  const siteUrl = useRuntimeConfig().public.siteUrl;
  const url = `${siteUrl}${seo.path}`;
  const image = `${siteUrl}/${ogCardFile(seo.card)}`;
  useSeoMeta({
    title: seo.title,
    description: seo.description,
    robots: seo.robots,
    ogTitle: seo.title,
    ogDescription: seo.description,
    ogType: seo.ogType,
    ogUrl: url,
    ogSiteName: seo.siteName,
    ogImage: image,
    ogImageSecureUrl: image,
    ogImageType: 'image/png',
    ogImageWidth: OG_IMAGE.width,
    ogImageHeight: OG_IMAGE.height,
    ogImageAlt: seo.cardAlt,
    // Telegram link previews read the Twitter Card image tags, not og:image alone.
    twitterCard: 'summary_large_image',
    twitterImage: image,
    twitterImageAlt: seo.cardAlt,
  });
  useHead({
    link: [{ rel: 'canonical', href: url }],
    script: seo.jsonLd
      ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(seo.jsonLd) }]
      : [],
  });
}

export function useResumeSeo(cv: CvData): void {
  const { profile } = cv;
  applySeo({
    title: `${profile.name} · ${profile.title}`,
    description: profile.description,
    path: RESUME_PATH,
    siteName: profile.name,
    robots: 'noindex, follow',
    ogType: 'profile',
    card: 'resume',
    cardAlt: `${profile.name}, ${profile.title}`,
    jsonLd: personJsonLd(cv, useRuntimeConfig().public.siteUrl),
  });
}

/**
 * The résumé as a document. The home page is the page a search engine should show, so
 * the document stays out of the index and still describes the person to a crawler.
 */
export function useCvSeo(cv: CvData, title: string, description: string): void {
  const { profile } = cv;
  applySeo({
    title,
    description,
    path: CV_PATH,
    siteName: profile.name,
    robots: 'noindex, follow',
    ogType: 'profile',
    card: 'resume',
    cardAlt: `${profile.name}, ${profile.title}`,
    jsonLd: personJsonLd(cv, useRuntimeConfig().public.siteUrl),
  });
}

function dotfilesSeo(title: string, description: string, path: string): void {
  const { profile } = useCv();
  applySeo({
    title,
    description,
    path,
    siteName: profile.name,
    robots: 'index, follow',
    ogType: 'website',
    card: 'dotfiles',
    cardAlt: `Dotfiles by ${profile.name}`,
  });
}

export function useDotfileSeo(dotfile: Dotfile): void {
  const { profile } = useCv();
  dotfilesSeo(`${dotfile.title} · ${profile.name}`, dotfile.description, dotfilePath(dotfile.slug));
}

export function useDotfilesIndexSeo(): void {
  const { profile } = useCv();
  dotfilesSeo(
    `Workbench · ${profile.name}`,
    `The editor settings and extensions ${profile.name} uses every day. Read them in the browser, copy a file, or cat it in the terminal.`,
    DOTFILES_INDEX,
  );
}

export function usePublicSeo(
  title: string,
  description: string,
  path = '/',
  card = 'home',
  cardAlt = HOME_CARD_ALT,
): void {
  applySeo({
    title,
    description,
    path,
    siteName: useCv().profile.name,
    robots: 'index, follow',
    ogType: 'website',
    card,
    cardAlt,
  });
}
