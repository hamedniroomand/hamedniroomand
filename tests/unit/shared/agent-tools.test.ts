import { describe, expect, it } from 'vite-plus/test';

import type { AgentCv, AgentToolContext, AgentToolResult } from '#shared/agents/tools';
import { callAgentTool, hasAgentTool, listAgentTools } from '#shared/agents/tools';
import type { Project } from '#shared/schemas/project';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const context: AgentToolContext = { cv: fixtureCv, siteUrl: 'https://niroomand.dev' };

const clientProject: Project = {
  slug: 'portal',
  name: 'Acme Portal',
  order: 3,
  client: 'acme',
  site: 'https://acme.test/portal',
  live: [{ label: 'Demo', url: 'https://acme.test/demo' }],
  tagline: 'A portal for the customers of Acme.',
  stack: ['Vue 3'],
  body: '<p align="center"><img src="logo.png" alt=""></p>\n\n# Acme Portal\n\nPrivate source.',
  html: '<h1>Acme Portal</h1>\n<p>Private source.</p>\n',
  readmeSource: 'fallback',
};

const withClient: AgentToolContext = {
  ...context,
  cv: { ...fixtureCv, projects: [...fixtureCv.projects, clientProject] },
};

/** The parts of the data of a tool that the tests read. */
interface DataView {
  slug: string;
  name: string;
  url: string;
  body: string;
  openToWork: boolean;
  highlights: unknown[];
  projects: { slug: string }[];
  categories: { id: string }[];
  hits: unknown[];
  total: number;
}

function data(result: AgentToolResult): DataView {
  if (!result.ok) throw new Error(result.error);
  return result.data as DataView;
}

function error(result: AgentToolResult): string {
  if (result.ok) throw new Error('expected the tool to fail');
  return result.error;
}

const TOOL_NAMES = [
  'get_profile',
  'list_experience',
  'get_experience',
  'list_projects',
  'get_project',
  'get_skills',
  'search_resume',
  'get_contact',
];

/** The input schema of one tool. */
function schema(name: string): Record<string, unknown> {
  return listAgentTools().find(tool => tool.name === name)!.inputSchema;
}

describe('listAgentTools', () => {
  it('lists the tools in a fixed order', () => {
    expect(listAgentTools().map(tool => tool.name)).toEqual(TOOL_NAMES);
    expect(listAgentTools()).toEqual(listAgentTools());
  });

  it('describes each tool with a title, a description and an object schema', () => {
    for (const tool of listAgentTools()) {
      expect(tool.name).toMatch(/^[a-z]+(?:_[a-z]+)*$/);
      expect(tool.title.length).toBeGreaterThan(0);
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.inputSchema.additionalProperties).toBe(false);
      expect(tool.inputSchema).not.toHaveProperty('$schema');
    }
  });

  it('derives the JSON Schema from the input of the tool', () => {
    expect(schema('get_profile')).toEqual({
      type: 'object',
      properties: {},
      additionalProperties: false,
    });
    expect(schema('get_experience').required).toEqual(['company']);
    expect(schema('list_projects').properties).toMatchObject({
      kind: { type: 'string', enum: ['client', 'open-source'] },
    });
    expect(schema('search_resume').required).toEqual(['query']);
    expect(schema('search_resume').properties).toMatchObject({
      limit: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
    });
  });

  it('knows which names are tools', () => {
    expect(hasAgentTool('get_profile')).toBe(true);
    expect(hasAgentTool('send_message')).toBe(false);
  });
});

describe('callAgentTool', () => {
  it('reports a name that is not a tool', () => {
    expect(error(callAgentTool('send_message', {}, context))).toBe(
      `Unknown tool "send_message". Available tools: ${TOOL_NAMES.join(', ')}.`,
    );
  });

  it('reports an input that is not an object', () => {
    expect(error(callAgentTool('get_profile', 'now', context))).toBe(
      'Invalid input for get_profile: Invalid input: expected object, received string.',
    );
  });

  it('reports a key that the tool does not have', () => {
    expect(error(callAgentTool('get_contact', { to: 'me' }, context))).toBe(
      'Invalid input for get_contact: Unrecognized key: "to".',
    );
  });

  it('reads a missing input as an empty one', () => {
    expect(callAgentTool('get_profile', undefined, context).ok).toBe(true);
    expect(callAgentTool('get_profile', null, context).ok).toBe(true);
  });

  it('returns an error and does not throw when the data is broken', () => {
    const broken = { cv: {} as AgentCv, siteUrl: 'https://niroomand.dev' };
    expect(error(callAgentTool('get_profile', {}, broken))).toMatch(/^get_profile failed: /);
  });

  it('never returns the secrets or the dotfiles', () => {
    const calls: [string, unknown][] = [
      ['get_profile', {}],
      ['list_experience', {}],
      ['get_experience', { company: 'acme' }],
      ['list_projects', {}],
      ['get_project', { slug: 'cue' }],
      ['get_skills', {}],
      ['search_resume', { query: 'secret editor fontSize', limit: 20 }],
      ['get_contact', {}],
    ];
    const output = JSON.stringify(calls.map(([name, args]) => callAgentTool(name, args, context)));
    expect(output).not.toContain('Secret one');
    expect(output).not.toContain('editor.fontSize');
  });
});

describe('get_profile', () => {
  it('returns the profile with full addresses', () => {
    expect(data(callAgentTool('get_profile', {}, context))).toEqual({
      name: 'Hamed Niroomand',
      title: 'Frontend Team Lead / Senior TypeScript Engineer',
      tagline: 'Ships TypeScript.',
      location: { city: 'Yerevan', country: 'Armenia', tz: 'UTC+4' },
      remote: true,
      languages: [
        { name: 'Persian', level: 'native' },
        { name: 'English', level: 'professional' },
      ],
      summary: 'Frontend lead with seven years in production.',
      yearsOfExperience: 7,
      links: {
        github: 'https://github.com/hamedniroomand',
        linkedin: 'https://linkedin.com/in/example',
        email: 'me@example.com',
      },
      urls: {
        site: 'https://niroomand.dev/',
        resume: 'https://niroomand.dev/cv',
        pdf: 'https://niroomand.dev/hamed-niroomand-cv.pdf',
        json: 'https://niroomand.dev/api/cv',
      },
    });
  });

  it('adds openToWork when the profile sets it and leaves out an absent tagline', () => {
    const { tagline: _tagline, ...profile } = fixtureCv.profile;
    const cv = { ...fixtureCv, profile: { ...profile, openToWork: false } };
    const result = data(callAgentTool('get_profile', {}, { ...context, cv }));
    expect(result.openToWork).toBe(false);
    expect(result).not.toHaveProperty('tagline');
    expect(data(callAgentTool('get_profile', {}, context))).not.toHaveProperty('openToWork');
  });
});

describe('list_experience', () => {
  it('returns each company with its roles, newest first, and the highlight titles', () => {
    expect(data(callAgentTool('list_experience', {}, context))).toEqual({
      experience: [
        {
          slug: 'acme',
          company: 'Acme',
          url: 'https://acme.test',
          location: 'Remote',
          type: 'full-time',
          range: 'Jan 2022 – Aug 2026',
          roles: [
            { title: 'Team Lead', start: '2022-09', end: '2026-08' },
            { title: 'Senior Developer', start: '2022-01', end: '2022-09' },
          ],
          summary: 'Acme builds widgets.',
          stack: ['Vue 3', 'Nuxt 4'],
          highlights: ['Shipped the thing'],
        },
        {
          slug: 'globex',
          company: 'Globex',
          location: 'Iran',
          type: 'part-time',
          range: 'May 2019 – Jul 2021',
          roles: [{ title: 'Web Developer', start: '2019-05', end: '2021-07' }],
          summary: 'Globex does SEO.',
          stack: ['Laravel'],
          highlights: [],
        },
      ],
    });
  });
});

describe('get_experience', () => {
  it('returns the body and the highlights as text', () => {
    const result = data(callAgentTool('get_experience', { company: 'acme' }, context));
    expect(result.slug).toBe('acme');
    expect(result.body).toBe('Acme builds widgets.');
    expect(result.highlights).toEqual([
      { title: 'Shipped the thing', body: 'Shipped the thing to production.' },
    ]);
    expect(JSON.stringify(result)).not.toContain('<p>');
  });

  it('finds a company by slug or by name, in any case', () => {
    expect(data(callAgentTool('get_experience', { company: ' ACME ' }, context)).slug).toBe('acme');
    const cv = {
      ...fixtureCv,
      experience: [{ ...fixtureCv.experience[1]!, slug: 'globex-corp', company: 'Globex Corp' }],
    };
    const found = callAgentTool('get_experience', { company: 'globex corp' }, { ...context, cv });
    expect(data(found).slug).toBe('globex-corp');
  });

  it('lists the valid slugs for a company it does not know', () => {
    expect(error(callAgentTool('get_experience', { company: 'initech' }, context))).toBe(
      'Unknown company "initech". Valid slugs: acme, globex.',
    );
  });

  it('needs a company', () => {
    expect(error(callAgentTool('get_experience', {}, context))).toBe(
      'Invalid input for get_experience: company: Invalid input: expected string, received undefined.',
    );
    expect(error(callAgentTool('get_experience', { company: '  ' }, context))).toBe(
      'Invalid input for get_experience: company: company must not be empty.',
    );
  });
});

describe('list_projects', () => {
  it('returns each project with its links and the address of its page', () => {
    expect(data(callAgentTool('list_projects', {}, context))).toEqual({
      projects: [
        {
          slug: 'cue',
          name: 'Cue',
          kind: 'open-source',
          tagline: 'Drive coding agents from GitHub labels.',
          stack: ['TypeScript', 'Bun'],
          links: {
            docs: 'https://hamedniroomand.github.io/cue',
            repo: 'https://github.com/hamedniroomand/cue',
          },
          url: 'https://niroomand.dev/projects/cue',
        },
        {
          slug: 'kitdev',
          name: 'KitDev Space',
          kind: 'open-source',
          tagline: 'Browser-based developer tools.',
          stack: ['TypeScript', 'Bun'],
          links: {
            site: 'https://kitdev.space',
            repo: 'https://github.com/hamedniroomand/kitdev-space',
          },
          url: 'https://niroomand.dev/projects/kitdev',
        },
      ],
    });
  });

  it('filters by kind', () => {
    const client = data(callAgentTool('list_projects', { kind: 'client' }, withClient));
    expect(client.projects).toEqual([
      {
        slug: 'portal',
        name: 'Acme Portal',
        kind: 'client',
        client: 'acme',
        tagline: 'A portal for the customers of Acme.',
        stack: ['Vue 3'],
        links: {
          site: 'https://acme.test/portal',
          live: [{ label: 'Demo', url: 'https://acme.test/demo' }],
        },
        url: 'https://niroomand.dev/projects/portal',
      },
    ]);
    const open = data(callAgentTool('list_projects', { kind: 'open-source' }, withClient));
    expect(open.projects.map(project => project.slug)).toEqual(['cue', 'kitdev']);
  });

  it('rejects a kind it does not know', () => {
    expect(error(callAgentTool('list_projects', { kind: 'secret' }, context))).toBe(
      'Invalid input for list_projects: kind: Invalid option: expected one of "client"|"open-source".',
    );
  });
});

describe('get_project', () => {
  it('returns the project with its body as Markdown', () => {
    const result = data(callAgentTool('get_project', { slug: 'cue' }, context));
    expect(result.name).toBe('Cue');
    expect(result.url).toBe('https://niroomand.dev/projects/cue');
    expect(result.body).toBe('# Cue\n\nFallback readme.');
  });

  it('takes the HTML out of a body', () => {
    const result = data(callAgentTool('get_project', { slug: 'portal' }, withClient));
    expect(result.body).toBe('# Acme Portal\n\nPrivate source.');
  });

  it('finds a project by slug or by name, in any case', () => {
    expect(data(callAgentTool('get_project', { slug: 'KITDEV' }, context)).slug).toBe('kitdev');
    expect(data(callAgentTool('get_project', { slug: 'kitdev space' }, context)).slug).toBe(
      'kitdev',
    );
  });

  it('lists the valid slugs for a project it does not know', () => {
    expect(error(callAgentTool('get_project', { slug: 'nope' }, context))).toBe(
      'Unknown project "nope". Valid slugs: cue, kitdev.',
    );
  });

  it('needs a slug', () => {
    expect(error(callAgentTool('get_project', { slug: 7 }, context))).toBe(
      'Invalid input for get_project: slug: Invalid input: expected string, received number.',
    );
  });
});

describe('get_skills', () => {
  it('returns every category', () => {
    expect(data(callAgentTool('get_skills', {}, context))).toEqual({
      categories: [
        { id: 'frontend', label: 'Frontend', items: [{ name: 'Vue 3' }, { name: 'Nuxt 4' }] },
        {
          id: 'backend',
          label: 'Backend',
          items: [{ name: 'Bun' }, { name: 'NestJS', note: 'APIs' }],
        },
      ],
    });
  });

  it('returns one category by id or by label', () => {
    const byId = data(callAgentTool('get_skills', { category: 'backend' }, context));
    expect(byId.categories.map(category => category.id)).toEqual(['backend']);
    const byLabel = data(callAgentTool('get_skills', { category: 'FRONTEND' }, context));
    expect(byLabel.categories.map(category => category.id)).toEqual(['frontend']);
  });

  it('lists the valid categories for one it does not know', () => {
    expect(error(callAgentTool('get_skills', { category: 'cooking' }, context))).toBe(
      'Unknown category "cooking". Valid categories: frontend, backend.',
    );
  });
});

describe('search_resume', () => {
  it('returns ranked hits with a snippet and an address', () => {
    expect(data(callAgentTool('search_resume', { query: 'Nuxt' }, context))).toEqual({
      query: 'Nuxt',
      total: 2,
      hits: [
        {
          kind: 'experience',
          title: 'Acme',
          url: 'https://niroomand.dev/cv',
          snippet:
            'Acme builds widgets. | Roles: Team Lead, Senior Developer | Stack: Vue 3, Nuxt 4',
        },
        {
          kind: 'skills',
          title: 'Skills: Frontend',
          url: 'https://niroomand.dev/cv',
          snippet: 'Vue 3, Nuxt 4',
        },
      ],
    });
  });

  it('returns at most `limit` hits and counts all of them', () => {
    const result = data(callAgentTool('search_resume', { query: 'e', limit: 2 }, context));
    expect(result.hits).toHaveLength(2);
    expect(result.total).toBeGreaterThan(2);
  });

  it('returns eight hits when the caller gives no limit', () => {
    const result = data(callAgentTool('search_resume', { query: 'e' }, context));
    expect(result.total).toBeGreaterThan(8);
    expect(result.hits).toHaveLength(8);
  });

  it('rejects an empty query', () => {
    expect(error(callAgentTool('search_resume', { query: '   ' }, context))).toBe(
      'Invalid input for search_resume: query: query must not be empty.',
    );
  });

  it('rejects a limit outside 1 to 20 and names every problem', () => {
    expect(error(callAgentTool('search_resume', { query: 'vue', limit: 0 }, context))).toBe(
      'Invalid input for search_resume: limit: Too small: expected number to be >=1.',
    );
    expect(error(callAgentTool('search_resume', { query: '', limit: 21, page: 2 }, context))).toBe(
      'Invalid input for search_resume: query: query must not be empty; limit: Too big: expected number to be <=20; Unrecognized key: "page".',
    );
  });
});

describe('get_contact', () => {
  it('returns the ways to write and says that no tool sends a message', () => {
    expect(data(callAgentTool('get_contact', {}, context))).toEqual({
      email: 'me@example.com',
      linkedin: 'https://linkedin.com/in/example',
      github: 'https://github.com/hamedniroomand',
      contactForm: 'https://niroomand.dev/#contact',
      location: { city: 'Yerevan', country: 'Armenia', tz: 'UTC+4' },
      remote: true,
      note: 'No tool sends a message. To write, use the contact form or the email address.',
    });
  });
});
