import { projectPath } from '../cv/panel-target.ts';
import { markdownToText } from './markdown.ts';
import type { AgentCv } from './resume.ts';
import { rolesNewestFirst, skillsLine } from './resume.ts';
import { absoluteUrl, agentUrls } from './urls.ts';

export type SearchKind =
  | 'profile'
  | 'about'
  | 'experience'
  | 'highlight'
  | 'project'
  | 'skills'
  | 'education';

export interface SearchHit {
  kind: SearchKind;
  title: string;
  url: string;
  snippet: string;
}

export interface SearchResult {
  query: string;
  /** The number of parts of the résumé that match. `hits` can hold fewer. */
  total: number;
  hits: SearchHit[];
}

/** One part of the résumé that a search can find. */
interface SearchDocument {
  kind: SearchKind;
  title: string;
  url: string;
  text: string;
}

const SNIPPET_LENGTH = 160;
/** The number of characters of a snippet that come before the match. */
const SNIPPET_LEAD = 40;
const TITLE_WEIGHT = 10;
/** A term counts at most this many times in one text, so a long README does not win by size. */
const TERM_CAP = 5;
const ALL_TERMS_BONUS = 100;
const PHRASE_BONUS = 50;

function parts(...values: (string | undefined)[]): string {
  return values.filter(Boolean).join(' | ');
}

function documents(cv: AgentCv, siteUrl: string): SearchDocument[] {
  const { resume } = agentUrls(siteUrl);
  const { profile, education } = cv;
  return [
    {
      kind: 'profile',
      title: 'Summary',
      url: resume,
      text: parts(profile.summary, profile.title, profile.tagline),
    },
    { kind: 'about', title: 'About', url: resume, text: markdownToText(cv.about.body) },
    ...cv.experience.flatMap((entry): SearchDocument[] => [
      {
        kind: 'experience',
        title: entry.company,
        url: resume,
        text: parts(
          markdownToText(entry.body),
          entry.summary,
          `Roles: ${rolesNewestFirst(entry)
            .map(role => role.title)
            .join(', ')}`,
          `Stack: ${entry.stack.join(', ')}`,
        ),
      },
      ...entry.highlights.map((highlight): SearchDocument => ({
        kind: 'highlight',
        title: `${entry.company}: ${highlight.title}`,
        url: resume,
        text: markdownToText(highlight.body),
      })),
    ]),
    ...cv.projects.map((project): SearchDocument => ({
      kind: 'project',
      title: project.name,
      url: absoluteUrl(siteUrl, projectPath(project.slug)),
      text: parts(
        project.tagline,
        markdownToText(project.body),
        `Stack: ${project.stack.join(', ')}`,
      ),
    })),
    ...cv.skills.categories.map((category): SearchDocument => ({
      kind: 'skills',
      title: `Skills: ${category.label}`,
      url: resume,
      text: skillsLine(category),
    })),
    {
      kind: 'education',
      title: `${education.degree} ${education.field}, ${education.institution}`,
      url: resume,
      text: parts(markdownToText(education.body), education.location),
    },
  ];
}

/** The words of a query in lower case, each one a single time. */
export function searchTerms(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/["'“”‘’,;()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return [...new Set(words)];
}

function count(text: string, term: string): number {
  let total = 0;
  for (let at = text.indexOf(term); at !== -1; at = text.indexOf(term, at + term.length)) total++;
  return total;
}

function score(document: SearchDocument, terms: readonly string[]): number {
  const title = document.title.toLowerCase();
  const text = document.text.toLowerCase();
  let total = 0;
  let matched = 0;
  for (const term of terms) {
    const points =
      (title.includes(term) ? TITLE_WEIGHT : 0) + Math.min(count(text, term), TERM_CAP);
    if (points > 0) matched++;
    total += points;
  }
  if (matched === 0) return 0;
  if (matched === terms.length) total += ALL_TERMS_BONUS;
  if (terms.length > 1 && text.includes(terms.join(' '))) total += PHRASE_BONUS;
  return total;
}

/** The place of the first term that the text holds, or the start of the text. */
function firstMatch(text: string, terms: readonly string[]): number {
  const lower = text.toLowerCase();
  const places = terms.map(term => lower.indexOf(term)).filter(place => place !== -1);
  return places.length > 0 ? Math.min(...places) : 0;
}

/**
 * About 160 characters around a match. The cut goes between words where it can.
 * Near the end of a text the window moves back, so a short text comes back whole.
 */
export function snippetAround(text: string, at: number): string {
  let start = Math.max(0, Math.min(at - SNIPPET_LEAD, text.length - SNIPPET_LENGTH));
  if (start > 0) {
    const space = text.indexOf(' ', start);
    if (space !== -1 && space < at) start = space + 1;
  }
  let end = Math.min(text.length, start + SNIPPET_LENGTH);
  if (end < text.length) {
    const space = text.lastIndexOf(' ', end);
    if (space > at) end = space;
  }
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

/**
 * Looks for the words of a query in the résumé. The case of a letter does not matter.
 * A part that holds every word comes before a part that holds some of them.
 * Two parts with the same score stay in the order of the résumé, so the result never changes.
 */
export function searchResume(
  cv: AgentCv,
  siteUrl: string,
  query: string,
  limit: number,
): SearchResult {
  const terms = searchTerms(query);
  const ranked = documents(cv, siteUrl)
    .map(document => ({ document, points: score(document, terms) }))
    .filter(entry => entry.points > 0)
    .sort((a, b) => b.points - a.points);
  return {
    query,
    total: ranked.length,
    hits: ranked.slice(0, limit).map(({ document }) => ({
      kind: document.kind,
      title: document.title,
      url: document.url,
      snippet: snippetAround(document.text, firstMatch(document.text, terms)),
    })),
  };
}
