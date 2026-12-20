import type { Experience } from '#shared/schemas/experience';
import type { Project } from '#shared/schemas/project';

import { formatRange, totalYears } from '../cv/format.ts';
import { githubUrl, mailtoUrl } from '../cv/links.ts';
import { projectPath } from '../cv/panel-target.ts';
import { projectActions } from '../cv/project-actions.ts';
import { publicExperience } from '../cv/public-experience.ts';
import { cleanMarkdown, dropTitle, shiftHeadings } from './markdown.ts';
import type { AgentCv } from './resume.ts';
import {
  languagesLine,
  latestRole,
  locationLine,
  projectKind,
  roleRange,
  rolesNewestFirst,
  skillsLine,
} from './resume.ts';
import { firstSentence, oneLine } from './text.ts';
import { listAgentTools } from './tools.ts';
import type { AgentUrls } from './urls.ts';
import { absoluteUrl, agentUrls } from './urls.ts';

/** One line of a link list. `parseToolCatalog` reads the same form. */
function link(title: string, url: string, description: string): string {
  return `- [${title}](${url}): ${oneLine(description)}`;
}

function years(cv: AgentCv): string {
  const count = totalYears(cv.experience);
  return `${count} ${count === 1 ? 'year' : 'years'}`;
}

function latestRoleLine(cv: AgentCv): string {
  const { role, company } = latestRole(cv);
  return `${role.end === 'present' ? 'now' : 'most recently'} ${role.title} at ${company}`;
}

function remoteLine(cv: AgentCv): string {
  return cv.profile.remote ? 'works remotely' : 'works on site';
}

function contactLinks(cv: AgentCv, urls: AgentUrls): string[] {
  const { links, name } = cv.profile;
  return [
    link('Email', mailtoUrl(links.email), links.email),
    link('LinkedIn', links.linkedin, 'The profile on LinkedIn.'),
    link('GitHub', githubUrl(links.github), 'The open source work.'),
    link('Contact form', urls.contact, `A form on the site that sends a message to ${name}.`),
  ];
}

/**
 * The `llms.txt` file: a short map of the site for a language model.
 * It names the person, then lists where the résumé, the projects and the tools for agents are.
 */
export function llmsTxt(cv: AgentCv, siteUrl: string): string {
  const { profile } = cv;
  const urls = agentUrls(siteUrl);
  const toolNames = listAgentTools()
    .map(tool => tool.name)
    .join(', ');
  return [
    `# ${profile.name}`,
    '',
    `> ${firstSentence(profile.summary)}`,
    '',
    `- Role: ${profile.title}`,
    `- Location: ${locationLine(profile)}, ${remoteLine(cv)}`,
    `- Experience: ${years(cv)}, ${latestRoleLine(cv)}`,
    `- Languages: ${languagesLine(profile)}`,
    '',
    '## Résumé',
    '',
    link('Résumé in Markdown', urls.llmsFull, 'The whole résumé in one file. Read this first.'),
    link('Résumé page', urls.resume, 'The résumé as a web page.'),
    link('Résumé PDF', urls.pdf, 'The résumé as a PDF file.'),
    link('Résumé JSON', urls.json, 'The same data as JSON.'),
    link('Résumé in plain text', urls.text, 'The résumé as plain text, 78 columns wide.'),
    '',
    '## Projects',
    '',
    ...cv.projects.map(project =>
      link(project.name, absoluteUrl(siteUrl, projectPath(project.slug)), project.tagline),
    ),
    '',
    '## For agents',
    '',
    link(
      'MCP endpoint',
      urls.mcp,
      `A read-only Model Context Protocol server over Streamable HTTP, with no login. Tools: ${toolNames}.`,
    ),
    '- The pages of the site register the same tools in the browser through WebMCP.',
    '',
    '## Contact',
    '',
    ...contactLinks(cv, urls),
    '',
  ].join('\n');
}

function profileBlocks(cv: AgentCv, urls: AgentUrls): string[] {
  const { profile } = cv;
  const facts = [
    `- Location: ${locationLine(profile)}`,
    `- Remote: ${profile.remote ? 'yes' : 'no'}`,
    ...(profile.openToWork === undefined
      ? []
      : [`- Open to work: ${profile.openToWork ? 'yes' : 'no'}`]),
    `- Experience: ${years(cv)}`,
    `- Languages: ${languagesLine(profile)}`,
    `- Website: ${urls.site}`,
  ];
  return [
    `# ${profile.name}`,
    `> ${profile.title}`,
    facts.join('\n'),
    '## Summary',
    oneLine(profile.summary),
    '## About',
    shiftHeadings(cleanMarkdown(cv.about.body), 2),
  ];
}

/** A highlight as one list item. The lines after the first one move in, so they stay in the item. */
function highlightItem(title: string, body: string): string {
  return `- **${title}:** ${cleanMarkdown(body).replace(/\n/g, '\n  ')}`;
}

function experienceBlocks(entry: Experience): string[] {
  const overview = publicExperience([entry])[0]!;
  const facts = [
    `- Period: ${overview.range}`,
    `- Type: ${entry.type}`,
    `- Location: ${entry.location}`,
    ...(entry.url ? [`- Website: ${entry.url}`] : []),
    ...(entry.stack.length > 0 ? [`- Stack: ${entry.stack.join(', ')}`] : []),
  ];
  const roles = rolesNewestFirst(entry).map(role => `- ${role.title}, ${roleRange(role)}`);
  const highlights = entry.highlights.map(item => highlightItem(item.title, item.body));
  return [
    `### ${entry.company}`,
    facts.join('\n'),
    `Roles:\n\n${roles.join('\n')}`,
    shiftHeadings(cleanMarkdown(entry.body), 3),
    ...(highlights.length > 0 ? [`Highlights:\n\n${highlights.join('\n')}`] : []),
  ];
}

function projectBlocks(project: Project, siteUrl: string): string[] {
  const facts = [
    ...(project.stack.length > 0 ? [`- Stack: ${project.stack.join(', ')}`] : []),
    `- Page: ${absoluteUrl(siteUrl, projectPath(project.slug))}`,
    ...projectActions(project).map(action => `- ${action.label}: ${action.href}`),
  ];
  return [
    `### ${project.name}`,
    oneLine(project.tagline),
    facts.join('\n'),
    shiftHeadings(dropTitle(cleanMarkdown(project.body)), 2),
  ];
}

function projectSection(title: string, projects: readonly Project[], siteUrl: string): string[] {
  if (projects.length === 0) return [];
  return [`## ${title}`, ...projects.flatMap(project => projectBlocks(project, siteUrl))];
}

function educationBlocks(cv: AgentCv): string[] {
  const { education } = cv;
  return [
    '## Education',
    `### ${education.degree} ${education.field}, ${education.institution}`,
    [
      `- Period: ${formatRange(education.start, education.end)}`,
      `- Location: ${education.location}`,
    ].join('\n'),
    shiftHeadings(cleanMarkdown(education.body), 3),
  ];
}

function closingBlocks(cv: AgentCv, urls: AgentUrls): string[] {
  const { profile } = cv;
  return [
    '## Contact',
    [
      `- Email: ${profile.links.email}`,
      `- LinkedIn: ${profile.links.linkedin}`,
      `- GitHub: ${githubUrl(profile.links.github)}`,
      `- Contact form: ${urls.contact}`,
      `- Time zone: ${profile.location.tz}`,
    ].join('\n'),
    '## Other formats',
    [
      `- Web page: ${urls.resume}`,
      `- PDF: ${urls.pdf}`,
      `- JSON: ${urls.json}`,
      `- Plain text: ${urls.text}`,
      `- Index for language models: ${urls.llms}`,
      `- MCP endpoint, read-only: ${urls.mcp}`,
    ].join('\n'),
  ];
}

/**
 * The `llms-full.txt` file: the whole résumé as one Markdown text for a language model.
 * The work history keeps the order of the data, which is newest first.
 * Client work comes before open source. The text holds no HTML.
 */
export function llmsFullTxt(cv: AgentCv, siteUrl: string): string {
  const urls = agentUrls(siteUrl);
  const blocks = [
    ...profileBlocks(cv, urls),
    '## Experience',
    ...cv.experience.flatMap(experienceBlocks),
    ...projectSection(
      'Client work',
      cv.projects.filter(project => projectKind(project) === 'client'),
      siteUrl,
    ),
    ...projectSection(
      'Open source',
      cv.projects.filter(project => projectKind(project) === 'open-source'),
      siteUrl,
    ),
    '## Skills',
    cv.skills.categories
      .map(category => `- **${category.label}:** ${skillsLine(category)}`)
      .join('\n'),
    ...educationBlocks(cv),
    ...closingBlocks(cv, urls),
  ];
  return `${blocks.filter(block => block !== '').join('\n\n')}\n`;
}
