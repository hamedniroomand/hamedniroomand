import type { CvData } from '#shared/schemas/cv';

/**
 * Skills with proof. A skill is only worth a line when a role or a project used it,
 * so every answer names the places where the résumé itself mentions the skill.
 */
export interface SkillPlace {
  kind: 'experience' | 'project';
  slug: string;
  label: string;
}

export interface SkillRecord {
  name: string;
  note?: string;
  category: string;
  categoryLabel: string;
  places: SkillPlace[];
}

export type SkillAnswer =
  | { status: 'used'; term: string; note?: string; places: SkillPlace[] }
  | { status: 'listed'; term: string; note?: string; categoryLabel: string }
  | { status: 'unknown'; term: string; suggestions: string[] };

type EvidenceSource = Pick<CvData, 'experience' | 'projects'>;
type SkillSource = EvidenceSource & Pick<CvData, 'skills'>;

const MIN_QUERY_LENGTH = 2;
const SUGGESTION_LIMIT = 3;

/**
 * A skill is often named in other words than the résumé uses. Each entry lists the
 * phrases that prove the skill: the migration proves Core Web Vitals with `LCP`, and
 * hiring proves interviewing with `interviewed`. Keys are in lower case.
 */
const PROOF_PHRASES: Record<string, readonly string[]> = {
  'core web vitals': ['lcp', 'total blocking time'],
  'performance optimization': ['code splitting', 'lighthouse performance'],
  'browser extensions': ['chrome extension'],
  'design systems': ['design system', 'design-system'],
  'rest api design': ['api contracts'],
  'technical interviewing': ['interviewed'],
  'technical documentation': ['onboarding docs', 'documented'],
  'testing strategy': ['test coverage', 'testing practices'],
  'sprint planning': ['phased milestones'],
  'npm package publishing': ['npm registry', 'versioned packages'],
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The words to look for. `CSS / Sass` is two terms, and `REST APIs` also matches `REST API`. */
function searchTerms(name: string): string[] {
  const parts = name
    .split(/\s+[/&]\s+/)
    .map(part => part.trim().toLowerCase())
    .filter(Boolean);
  return [
    ...new Set(parts.flatMap(part => (part.endsWith('s') ? [part, part.slice(0, -1)] : [part]))),
  ];
}

/** The search terms of a skill and the phrases that prove it in other words. */
function proofTerms(name: string): string[] {
  return [...searchTerms(name), ...(PROOF_PHRASES[name.trim().toLowerCase()] ?? [])];
}

/** Matches a term as a whole word, so `Git` does not match `GitHub`. */
function mentions(text: string, terms: readonly string[]): boolean {
  return terms.some(term =>
    new RegExp(`(?<![\\w-])${escapeRegExp(term)}(?![\\w-])`, 'i').test(text),
  );
}

/** The roles and projects that mention any of the terms. Roles come first. */
export function findPlaces(name: string, cv: EvidenceSource): SkillPlace[] {
  const terms = proofTerms(name);
  if (terms.length === 0) return [];
  const roles = cv.experience
    .filter(entry =>
      mentions(
        [
          entry.stack.join('\n'),
          entry.body,
          ...entry.highlights.map(highlight => `${highlight.title}\n${highlight.body}`),
        ].join('\n'),
        terms,
      ),
    )
    .map(entry => ({ kind: 'experience' as const, slug: entry.slug, label: entry.company }));
  const projects = cv.projects
    .filter(project => mentions(`${project.stack.join('\n')}\n${project.tagline}`, terms))
    .map(project => ({ kind: 'project' as const, slug: project.slug, label: project.name }));
  return [...roles, ...projects];
}

/** Every listed skill with the places that prove it. */
export function buildSkillIndex(cv: SkillSource): SkillRecord[] {
  return cv.skills.categories.flatMap(category =>
    category.items.map(item => ({
      name: item.name,
      ...(item.note ? { note: item.note } : {}),
      category: category.id,
      categoryLabel: category.label,
      places: findPlaces(item.name, cv),
    })),
  );
}

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findListed(query: string, index: readonly SkillRecord[]): SkillRecord | undefined {
  const exact = index.find(skill => searchTerms(skill.name).includes(query));
  if (exact) return exact;
  return index.find(skill => normalize(skill.name).startsWith(query));
}

function suggest(query: string, index: readonly SkillRecord[]): string[] {
  const head = query.slice(0, MIN_QUERY_LENGTH);
  const close = index.filter(
    skill => normalize(skill.name).includes(head) && skill.places.length > 0,
  );
  const proven = index.filter(skill => skill.places.length > 0);
  return [...new Set([...close, ...proven].map(skill => skill.name))].slice(0, SUGGESTION_LIMIT);
}

/**
 * Answers "can I use Hamed for X?" from the résumé.
 * A term that no role or project mentions gets an honest "no record" with the closest skills.
 * A query that is too short gives null.
 */
export function answerSkill(
  rawQuery: string,
  index: readonly SkillRecord[],
  cv: EvidenceSource,
): SkillAnswer | null {
  const query = normalize(rawQuery);
  if (query.length < MIN_QUERY_LENGTH) return null;
  const listed = findListed(query, index);
  const term = listed?.name ?? rawQuery.trim();
  const note = listed?.note ? { note: listed.note } : {};
  const places = listed ? listed.places : findPlaces(query, cv);
  if (places.length > 0) return { status: 'used', term, ...note, places };
  if (listed) return { status: 'listed', term, ...note, categoryLabel: listed.categoryLabel };
  return { status: 'unknown', term, suggestions: suggest(query, index) };
}
