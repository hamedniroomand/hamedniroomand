import { z } from 'zod';

import type { Experience } from '#shared/schemas/experience';
import type { Project } from '#shared/schemas/project';

import { totalYears } from '../cv/format.ts';
import { githubUrl } from '../cv/links.ts';
import { projectPath } from '../cv/panel-target.ts';
import { publicExperience } from '../cv/public-experience.ts';
import { cleanMarkdown } from './markdown.ts';
import type { AgentCv } from './resume.ts';
import { projectKind, projectLinks, rolesNewestFirst } from './resume.ts';
import { searchResume } from './search.ts';
import { absoluteUrl, agentUrls } from './urls.ts';

export type { AgentCv } from './resume.ts';

/** What a tool reads: the public résumé and the address of the site. */
export interface AgentToolContext {
  cv: AgentCv;
  siteUrl: string;
}

/** A tool as an agent sees it. `inputSchema` is a JSON Schema object. */
export interface AgentToolDescriptor {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export type AgentToolResult = { ok: true; data: unknown } | { ok: false; error: string };

interface ToolDefinition<Schema extends z.ZodType> {
  name: string;
  title: string;
  description: string;
  input: Schema;
  run: (input: z.output<Schema>, context: AgentToolContext) => AgentToolResult;
}

interface RegisteredTool extends AgentToolDescriptor {
  call: (args: unknown, context: AgentToolContext) => AgentToolResult;
}

const ok = (data: unknown): AgentToolResult => ({ ok: true, data });
const fail = (error: string): AgentToolResult => ({ ok: false, error });

function issueLine(issue: z.core.$ZodIssue): string {
  return issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message;
}

/** The JSON Schema of an input. It comes from the Zod schema, so the two can never disagree. */
function inputSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _dialect, ...jsonSchema } = z.toJSONSchema(schema, { io: 'input' });
  return jsonSchema;
}

function defineTool<Schema extends z.ZodType>(tool: ToolDefinition<Schema>): RegisteredTool {
  return {
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: inputSchema(tool.input),
    call(args, context) {
      const parsed = tool.input.safeParse(args ?? {});
      if (parsed.success) return tool.run(parsed.data, context);
      return fail(
        `Invalid input for ${tool.name}: ${parsed.error.issues.map(issueLine).join('; ')}.`,
      );
    },
  };
}

function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function profileView({ cv, siteUrl }: AgentToolContext) {
  const { profile } = cv;
  const urls = agentUrls(siteUrl);
  return {
    name: profile.name,
    title: profile.title,
    ...(profile.tagline ? { tagline: profile.tagline } : {}),
    location: { ...profile.location },
    remote: profile.remote,
    ...(profile.openToWork === undefined ? {} : { openToWork: profile.openToWork }),
    languages: profile.languages,
    summary: profile.summary,
    yearsOfExperience: totalYears(cv.experience),
    links: {
      github: githubUrl(profile.links.github),
      linkedin: profile.links.linkedin,
      email: profile.links.email,
    },
    urls: { site: urls.site, resume: urls.resume, pdf: urls.pdf, json: urls.json },
  };
}

function experienceView(entry: Experience) {
  const overview = publicExperience([entry])[0]!;
  return {
    slug: entry.slug,
    company: entry.company,
    ...(entry.url ? { url: entry.url } : {}),
    location: entry.location,
    type: entry.type,
    range: overview.range,
    roles: rolesNewestFirst(entry).map(({ title, start, end }) => ({ title, start, end })),
    summary: overview.summary,
    stack: entry.stack,
  };
}

function experienceListItem(entry: Experience) {
  return { ...experienceView(entry), highlights: entry.highlights.map(item => item.title) };
}

function experienceDetail(entry: Experience) {
  return {
    ...experienceView(entry),
    body: entry.body.trim(),
    highlights: entry.highlights.map(item => ({ title: item.title, body: item.body.trim() })),
  };
}

function projectView(project: Project, siteUrl: string) {
  return {
    slug: project.slug,
    name: project.name,
    kind: projectKind(project),
    ...(project.client ? { client: project.client } : {}),
    tagline: project.tagline,
    stack: project.stack,
    links: projectLinks(project),
    url: absoluteUrl(siteUrl, projectPath(project.slug)),
  };
}

function contactView({ cv, siteUrl }: AgentToolContext) {
  const { profile } = cv;
  return {
    email: profile.links.email,
    linkedin: profile.links.linkedin,
    github: githubUrl(profile.links.github),
    contactForm: agentUrls(siteUrl).contact,
    location: { ...profile.location },
    remote: profile.remote,
    note: 'No tool sends a message. To write, use the contact form or the email address.',
  };
}

const NoInput = z.strictObject({});

const REGISTRY: readonly RegisteredTool[] = [
  defineTool({
    name: 'get_profile',
    title: 'Get profile',
    description:
      'Who the résumé is about: name, title, location, languages, a summary, years of experience, and the addresses of the résumé as a page, a PDF and JSON. Start here.',
    input: NoInput,
    run: (_input, context) => ok(profileView(context)),
  }),
  defineTool({
    name: 'list_experience',
    title: 'List experience',
    description:
      'The work history, newest first. Each company has its roles with dates, a one-line summary, the stack and the titles of its highlights. Use get_experience for the full text.',
    input: NoInput,
    run: (_input, { cv }) => ok({ experience: cv.experience.map(experienceListItem) }),
  }),
  defineTool({
    name: 'get_experience',
    title: 'Get experience',
    description:
      'One company from the work history in full: the roles, the description and every highlight with its text.',
    input: z.strictObject({
      company: z
        .string()
        .trim()
        .min(1, 'company must not be empty')
        .describe('A slug from list_experience, or the name of the company.'),
    }),
    run({ company }, { cv }) {
      const entry = cv.experience.find(
        item => sameText(item.slug, company) || sameText(item.company, company),
      );
      if (entry) return ok(experienceDetail(entry));
      return fail(
        `Unknown company "${company}". Valid slugs: ${cv.experience.map(item => item.slug).join(', ')}.`,
      );
    },
  }),
  defineTool({
    name: 'list_projects',
    title: 'List projects',
    description:
      'The projects: client work and open source. Each one has a tagline, the stack, its links and the address of its page. Use get_project for the full description.',
    input: z.strictObject({
      kind: z
        .enum(['client', 'open-source'])
        .optional()
        .describe('Return only client work or only open source. Leave it out for both.'),
    }),
    run({ kind }, { cv, siteUrl }) {
      const projects = cv.projects.filter(project => !kind || projectKind(project) === kind);
      return ok({ projects: projects.map(project => projectView(project, siteUrl)) });
    },
  }),
  defineTool({
    name: 'get_project',
    title: 'Get project',
    description: 'One project in full, with its description as Markdown.',
    input: z.strictObject({
      slug: z
        .string()
        .trim()
        .min(1, 'slug must not be empty')
        .describe('A slug from list_projects, or the name of the project.'),
    }),
    run({ slug }, { cv, siteUrl }) {
      const project = cv.projects.find(
        item => sameText(item.slug, slug) || sameText(item.name, slug),
      );
      if (project)
        return ok({ ...projectView(project, siteUrl), body: cleanMarkdown(project.body) });
      return fail(
        `Unknown project "${slug}". Valid slugs: ${cv.projects.map(item => item.slug).join(', ')}.`,
      );
    },
  }),
  defineTool({
    name: 'get_skills',
    title: 'Get skills',
    description: 'The skills in categories. Each item has a name and sometimes a note.',
    input: z.strictObject({
      category: z
        .string()
        .trim()
        .min(1, 'category must not be empty')
        .optional()
        .describe('The id or the label of one category. Leave it out for every category.'),
    }),
    run({ category }, { cv }) {
      const { categories } = cv.skills;
      if (category === undefined) return ok({ categories });
      const found = categories.filter(
        item => sameText(item.id, category) || sameText(item.label, category),
      );
      if (found.length > 0) return ok({ categories: found });
      return fail(
        `Unknown category "${category}". Valid categories: ${categories.map(item => item.id).join(', ')}.`,
      );
    },
  }),
  defineTool({
    name: 'search_resume',
    title: 'Search résumé',
    description:
      'Looks for keywords in the whole résumé: the summary, the work history, the highlights, the projects and the skills. Returns the best matches, each with a short snippet and an address. Use it to check for a technology or a kind of work, for example "Nuxt" or "team lead".',
    input: z.strictObject({
      query: z
        .string()
        .trim()
        .min(1, 'query must not be empty')
        .max(200, 'query must be 200 characters or fewer')
        .describe('One or more words. The case of a letter does not matter.'),
      limit: z
        .number()
        .int()
        .min(1)
        .max(20)
        .default(8)
        .describe('The largest number of matches to return.'),
    }),
    run: ({ query, limit }, { cv, siteUrl }) => ok(searchResume(cv, siteUrl, query, limit)),
  }),
  defineTool({
    name: 'get_contact',
    title: 'Get contact',
    description:
      'How to reach the person: email, LinkedIn, GitHub, the contact form and the time zone. No tool sends a message.',
    input: NoInput,
    run: (_input, context) => ok(contactView(context)),
  }),
];

const BY_NAME = new Map(REGISTRY.map(tool => [tool.name, tool]));

/** Every tool, in an order that does not change. A client can keep the list. */
export function listAgentTools(): AgentToolDescriptor[] {
  return REGISTRY.map(({ name, title, description, inputSchema: schema }) => ({
    name,
    title,
    description,
    inputSchema: schema,
  }));
}

export function hasAgentTool(name: string): boolean {
  return BY_NAME.has(name);
}

/**
 * Runs one tool. Each tool only reads the résumé.
 * A name that is not a tool and an input that is not valid both return an error. Nothing throws.
 */
export function callAgentTool(
  name: string,
  args: unknown,
  context: AgentToolContext,
): AgentToolResult {
  const tool = BY_NAME.get(name);
  if (!tool)
    return fail(`Unknown tool "${name}". Available tools: ${[...BY_NAME.keys()].join(', ')}.`);
  try {
    return tool.call(args, context);
  } catch (error) {
    return fail(`${name} failed: ${String(error)}`);
  }
}
