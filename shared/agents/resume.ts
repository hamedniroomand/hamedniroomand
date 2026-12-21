import type { CvData } from '#shared/schemas/cv';
import type { Experience } from '#shared/schemas/experience';
import type { Profile } from '#shared/schemas/profile';
import type { Project } from '#shared/schemas/project';
import type { SkillCategory } from '#shared/schemas/skills';

import { formatRange } from '../cv/format.ts';
import { githubUrl } from '../cv/links.ts';

/** The public part of the résumé. It has no secrets, so a page and the server can both hold it. */
export type AgentCv = Pick<
  CvData,
  'profile' | 'about' | 'experience' | 'projects' | 'skills' | 'education'
>;

export type Role = Experience['roles'][number];
export type ProjectKind = 'client' | 'open-source';

/** The links of a project as full addresses. */
export interface ProjectLinks {
  site?: string;
  docs?: string;
  repo?: string;
  live?: { label: string; url: string }[];
}

/** A project with a client is client work. The schema makes every other project open source. */
export function projectKind(project: Pick<Project, 'client'>): ProjectKind {
  return project.client ? 'client' : 'open-source';
}

export function projectLinks(
  project: Pick<Project, 'site' | 'docs' | 'repo' | 'live'>,
): ProjectLinks {
  return {
    ...(project.site ? { site: project.site } : {}),
    ...(project.docs ? { docs: project.docs } : {}),
    ...(project.repo ? { repo: githubUrl(project.repo) } : {}),
    ...(project.live ? { live: project.live.map(({ label, url }) => ({ label, url })) } : {}),
  };
}

export function rolesNewestFirst(entry: Pick<Experience, 'roles'>): Role[] {
  return [...entry.roles].sort((a, b) => b.start.localeCompare(a.start));
}

export function roleRange(role: Role): string {
  return formatRange(role.start, role.end);
}

/** The newest role of the newest company. The work history is in order, newest first. */
export function latestRole(cv: Pick<AgentCv, 'experience'>): { role: Role; company: string } {
  const entry = cv.experience[0]!;
  return { role: rolesNewestFirst(entry)[0]!, company: entry.company };
}

export function locationLine(profile: Pick<Profile, 'location'>): string {
  const { city, country, tz } = profile.location;
  return `${city}, ${country} (${tz})`;
}

export function languagesLine(profile: Pick<Profile, 'languages'>): string {
  return profile.languages.map(language => `${language.name} (${language.level})`).join(', ');
}

/** The items of a skill category on one line. A note goes in brackets after its item. */
export function skillsLine(category: Pick<SkillCategory, 'items'>): string {
  return category.items
    .map(item => (item.note ? `${item.name} (${item.note})` : item.name))
    .join(', ');
}
