import type { Experience } from '#shared/schemas/experience';

import { formatRange, totalYears } from '../cv/format.ts';
import { githubUrl, linkLabel } from '../cv/links.ts';
import { publicExperience } from '../cv/public-experience.ts';
import type { AgentCv } from './resume.ts';
import { locationLine, roleRange, rolesNewestFirst, skillsLine } from './resume.ts';
import { padColumns, textWidth, truncate, wrapIndented, wrapText } from './text.ts';
import { agentUrls } from './urls.ts';

/** No line of the plain-text résumé is wider than this. It fits a terminal of 80 columns. */
export const RESUME_TEXT_WIDTH = 78;

const WIDTH = RESUME_TEXT_WIDTH;
const INDENT = '  ';
const GAP = '  ';
/** The number of projects in the list. The rest are on the site. */
const TOP_PROJECTS = 8;
/** A label column is never wider than this, so the text next to it keeps room. */
const LABEL_LIMIT = 24;

/** A frame around some lines. An empty string makes an empty row. */
function box(lines: readonly string[]): string[] {
  const inner = WIDTH - 4;
  const rows = lines.flatMap(line => wrapText(line, inner));
  return [
    `┌${'─'.repeat(WIDTH - 2)}┐`,
    ...rows.map(row => `│ ${padColumns(row, inner)} │`),
    `└${'─'.repeat(WIDTH - 2)}┘`,
  ];
}

/** A line across the page with the name of a section in it. */
function rule(title: string): string[] {
  const head = `── ${truncate(title.toUpperCase(), WIDTH - 8)} `;
  return ['', `${head}${'─'.repeat(WIDTH - textWidth(head))}`, ''];
}

/**
 * Puts one text at the left and one at the right end of the line.
 * The right ends line up, so the dates of the roles make one column.
 */
function leftRight(left: string, right: string, indent = ''): string[] {
  const end = truncate(right, WIDTH - textWidth(indent) - textWidth(GAP) - 1);
  const room = WIDTH - textWidth(indent) - textWidth(GAP) - textWidth(end);
  const lines = wrapText(left, room);
  return [
    `${indent}${padColumns(lines[0]!, room)}${GAP}${end}`,
    ...lines.slice(1).map(line => `${indent}${line}`),
  ];
}

/** Rows with a label at the left. The text of each row wraps and stays next to the labels. */
function labelled(rows: readonly (readonly [label: string, text: string])[]): string[] {
  const column = Math.min(LABEL_LIMIT, Math.max(0, ...rows.map(([label]) => textWidth(label))));
  return rows.flatMap(([label, text]) =>
    wrapIndented(
      text,
      WIDTH,
      `${INDENT}${padColumns(truncate(label, column), column)}${GAP}`,
      `${INDENT}${' '.repeat(column)}${GAP}`,
    ),
  );
}

function header(cv: AgentCv, siteUrl: string): string[] {
  const { profile } = cv;
  const count = totalYears(cv.experience);
  return box([
    profile.name.toUpperCase(),
    profile.title,
    '',
    [
      locationLine(profile),
      ...(profile.remote ? ['remote'] : []),
      `${count} ${count === 1 ? 'year' : 'years'} of experience`,
    ].join(' · '),
    profile.links.email,
    linkLabel(githubUrl(profile.links.github)),
    linkLabel(profile.links.linkedin),
    agentUrls(siteUrl).site,
  ]);
}

function experience(entry: Experience): string[] {
  const overview = publicExperience([entry])[0]!;
  return [
    ...leftRight(entry.company, `${entry.type} · ${entry.location}`),
    ...rolesNewestFirst(entry).flatMap(role => leftRight(role.title, roleRange(role), INDENT)),
    '',
    ...wrapIndented(overview.summary, WIDTH, INDENT),
    ...entry.highlights.flatMap(item =>
      wrapIndented(item.title, WIDTH, `${INDENT}• `, `${INDENT}  `),
    ),
    ...(entry.stack.length > 0
      ? wrapIndented(`Stack: ${entry.stack.join(', ')}`, WIDTH, INDENT, `${INDENT}  `)
      : []),
    '',
  ];
}

/** The first projects, one on each line. A tagline that is too long ends with `…`. */
function projects(cv: AgentCv, siteUrl: string): string[] {
  const top = cv.projects.slice(0, TOP_PROJECTS);
  const column = Math.min(LABEL_LIMIT, Math.max(0, ...top.map(project => textWidth(project.name))));
  const room = WIDTH - textWidth(INDENT) - column - textWidth(GAP);
  const more = cv.projects.length - top.length;
  return [
    ...top.map(
      project =>
        `${INDENT}${padColumns(truncate(project.name, column), column)}${GAP}${truncate(project.tagline, room)}`,
    ),
    '',
    ...wrapIndented(
      `${more > 0 ? `${more} more at` : 'All of them at'} ${agentUrls(siteUrl).projects}`,
      WIDTH,
      INDENT,
    ),
  ];
}

function education(cv: AgentCv): string[] {
  const { degree, field, institution, location, start, end } = cv.education;
  return [
    ...leftRight(`${degree} ${field}`, formatRange(start, end), INDENT),
    ...wrapIndented(`${institution}, ${location}`, WIDTH, INDENT),
  ];
}

function formats(siteUrl: string): string[] {
  const urls = agentUrls(siteUrl);
  return [
    ...labelled([
      ['Web', urls.resume],
      ['PDF', urls.pdf],
      ['JSON', urls.json],
      ['Markdown', urls.llmsFull],
      ['LLMs', urls.llms],
      ['MCP', urls.mcp],
    ]),
    '',
    ...wrapIndented(`This file: curl ${urls.text}`, WIDTH, INDENT),
  ];
}

/**
 * The résumé as plain text for `curl`. No line is wider than 78 columns.
 * The text has no colour codes, so it reads the same in a terminal, a file or a pipe.
 */
export function resumePlainText(cv: AgentCv, siteUrl: string): string {
  return [
    ...header(cv, siteUrl),
    ...rule('Summary'),
    ...wrapText(cv.profile.summary, WIDTH),
    ...rule('Experience'),
    ...cv.experience.flatMap(experience).slice(0, -1),
    ...rule('Projects'),
    ...projects(cv, siteUrl),
    ...rule('Skills'),
    ...labelled(
      cv.skills.categories.map((category): [string, string] => [
        category.label,
        skillsLine(category),
      ]),
    ),
    ...rule('Education'),
    ...education(cv),
    ...rule('Other formats'),
    ...formats(siteUrl),
    '',
  ]
    .map(line => line.trimEnd())
    .join('\n');
}
