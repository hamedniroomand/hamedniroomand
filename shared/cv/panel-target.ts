export type PanelSection =
  | 'top'
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'contact'
  | 'dotfiles';

export interface PanelTarget {
  section: PanelSection;
  slug?: string;
}

export interface PublicNavigation {
  route: string;
  /** True when the route is a section of the page that is already open. */
  samePage: boolean;
}

const SLUG_PREFIXES: Partial<Record<PanelSection, string>> = {
  experience: 'exp',
  projects: 'project',
  dotfiles: 'dotfile',
};

/** The home page section that shows each of these targets. */
const HOME_ANCHORS = {
  about: 'brief',
  experience: 'work',
  skills: 'skills',
  contact: 'contact',
} as const;

export const DOTFILES_INDEX = '/dotfiles';
export const PROJECTS_INDEX = '/projects';
/** How the site is built: the stack, the content source and the review. */
export const COLOPHON_PATH = '/colophon';
/** The résumé as a document: one page to read, to print and to send. */
export const CV_PATH = '/cv';
/** The résumé as a shell: the terminal beside the panel. */
export const RESUME_PATH = '/tty';

export function dotfilePath(slug: string): string {
  return `${DOTFILES_INDEX}/${slug}`;
}

export function projectPath(slug: string): string {
  return `${PROJECTS_INDEX}/${slug}`;
}

export function panelTargetId(target: PanelTarget): string {
  const prefix = target.slug ? SLUG_PREFIXES[target.section] : undefined;
  return prefix ? `${prefix}-${target.slug}` : target.section;
}

/** Public projects and dotfiles have pages. Career content lives in the résumé shell. */
export function panelRoute(target: PanelTarget): string {
  if (target.section === 'dotfiles') return target.slug ? dotfilePath(target.slug) : DOTFILES_INDEX;
  if (target.section === 'projects') return target.slug ? projectPath(target.slug) : '/';
  if (target.section === 'contact') return '/';
  return RESUME_PATH;
}

/**
 * The public page, or the section of a public page, that shows a panel target.
 * Every target but `top` has one. `top` names no content, so the result is null
 * and the visitor stays in place.
 */
export function publicPanelRoute(target: PanelTarget): string | null {
  const { section, slug } = target;
  if (section === 'top') return null;
  if (section === 'dotfiles') return slug ? dotfilePath(slug) : DOTFILES_INDEX;
  if (section === 'projects') return slug ? projectPath(slug) : PROJECTS_INDEX;
  if (section === 'education') return `${CV_PATH}#education`;
  if (section === 'experience' && slug) return `/#exp-${slug}`;
  return `/#${HOME_ANCHORS[section]}`;
}

/** The page of a location, without the query and the hash. */
function pagePath(location: string): string {
  return location.replace(/[?#].*$/, '');
}

/**
 * Why a command names a target. A command that reads content (`bat`, `skills`) opens the
 * page that shows it. A command that looks around (`ls`, `cd`, `tree`) only browses: it may
 * scroll the open page, and it never leaves it.
 */
export type NavigateIntent = 'read' | 'browse';

/**
 * Where the public terminal should go for a target, or null to stay where the visitor is.
 * `current` is the full path of the open page, with the hash. The result is null when the
 * target has no public route, and also when that route is the one already open. A command
 * that opens nothing must not move or hide anything. `samePage` tells the terminal that the
 * route only scrolls the open page, so the window can stay open over it. A command that
 * only browses gets null for a route on another page.
 */
export function publicNavigation(
  target: PanelTarget,
  current: string,
  intent: NavigateIntent = 'read',
): PublicNavigation | null {
  const route = publicPanelRoute(target);
  if (route === null || route === current) return null;
  const samePage = pagePath(route) === pagePath(current);
  if (intent === 'browse' && !samePage) return null;
  return { route, samePage };
}
