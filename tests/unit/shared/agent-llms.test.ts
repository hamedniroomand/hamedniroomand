import { describe, expect, it } from 'vite-plus/test';

import { llmsFullTxt, llmsTxt } from '#shared/agents/llms';
import { parseToolCatalog } from '#shared/cv/tool-catalog';
import type { CvData } from '#shared/schemas/cv';
import type { Project } from '#shared/schemas/project';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const SITE = 'https://niroomand.dev';

const clientProject: Project = {
  slug: 'portal',
  name: 'Acme Portal',
  order: 3,
  client: 'acme',
  site: 'https://acme.test/portal',
  live: [{ label: 'Demo', url: 'https://acme.test/demo' }],
  tagline: 'A portal for the customers of Acme.',
  stack: [],
  body: [
    '<p align="center"><img src="logo.png" alt="logo"></p>',
    '',
    '<h1 align="center">Acme Portal</h1>',
    '',
    'Private <b>source</b>.',
    '',
    '## Install',
    '',
    '```sh',
    '# one command',
    'bun install',
    '```',
  ].join('\n'),
  html: '<h1>Acme Portal</h1>\n<p>Private source.</p>\n',
  readmeSource: 'fallback',
};

function sections(text: string): string[] {
  return text.split('\n').flatMap(line => (line.startsWith('## ') ? [line.slice(3)] : []));
}

/** The text of one company or project: from its heading to the next heading of that level. */
function block(text: string, heading: string): string {
  const start = text.indexOf(`### ${heading}\n`);
  const end = text.slice(start + 4).search(/^#{2,3} /m);
  return text.slice(start, end === -1 ? undefined : start + 4 + end);
}

describe('llmsTxt', () => {
  const text = llmsTxt(fixtureCv, SITE);

  it('starts with the name, a short summary and a few facts', () => {
    expect(text.split('\n').slice(0, 8)).toEqual([
      '# Hamed Niroomand',
      '',
      '> Frontend lead with seven years in production.',
      '',
      '- Role: Frontend Team Lead / Senior TypeScript Engineer',
      '- Location: Yerevan, Armenia (UTC+4), works remotely',
      '- Experience: 7 years, most recently Team Lead at Acme',
      '- Languages: Persian (native), English (professional)',
    ]);
  });

  it('has one section for the résumé, the projects, the agents and the contact', () => {
    expect(sections(text)).toEqual(['Résumé', 'Projects', 'For agents', 'Contact']);
  });

  it('writes each link in the form that the catalog reader knows', () => {
    const catalog = parseToolCatalog(text);
    expect(catalog.labs.map(lab => lab.name)).toEqual([
      'Résumé',
      'Projects',
      'For agents',
      'Contact',
    ]);
    expect(catalog.labs[0]!.tools.map(tool => tool.path)).toEqual([
      'https://niroomand.dev/llms-full.txt',
      'https://niroomand.dev/cv',
      'https://niroomand.dev/hamed-niroomand-cv.pdf',
      'https://niroomand.dev/api/cv',
      'https://niroomand.dev/cv.txt',
    ]);
    expect(catalog.labs[1]!.tools).toEqual([
      {
        name: 'Cue',
        path: 'https://niroomand.dev/projects/cue',
        description: 'Drive coding agents from GitHub labels.',
      },
      {
        name: 'KitDev Space',
        path: 'https://niroomand.dev/projects/kitdev',
        description: 'Browser-based developer tools.',
      },
    ]);
    expect(catalog.total).toBe(12);
  });

  it('points agents at the MCP endpoint, names the tools and mentions WebMCP', () => {
    expect(text).toContain(
      '- [MCP endpoint](https://niroomand.dev/mcp): A read-only Model Context Protocol server over Streamable HTTP, with no login. Tools: get_profile, list_experience, get_experience, list_projects, get_project, get_skills, search_resume, get_contact.',
    );
    expect(text).toContain('register the same tools in the browser through WebMCP');
  });

  it('lists the ways to write', () => {
    expect(text).toContain('- [Email](mailto:me@example.com): me@example.com');
    expect(text).toContain('- [LinkedIn](https://linkedin.com/in/example): ');
    expect(text).toContain('- [GitHub](https://github.com/hamedniroomand): ');
    expect(text).toContain('- [Contact form](https://niroomand.dev/#contact): ');
  });

  it('writes full addresses only', () => {
    const targets = [...text.matchAll(/\]\(([^)]+)\)/g)].map(match => match[1]!);
    expect(targets.length).toBeGreaterThan(10);
    for (const target of targets) expect(target).toMatch(/^(?:https:\/\/|mailto:)/);
  });

  it('does not double the slash when the site address ends with one', () => {
    const withSlash = llmsTxt(fixtureCv, 'https://niroomand.dev/');
    expect(withSlash).toBe(text);
  });

  it('stays compact and ends with one line break', () => {
    expect(text.split('\n').length).toBeLessThan(45);
    expect(text.endsWith('.\n')).toBe(true);
    expect(text.endsWith('\n\n')).toBe(false);
  });

  it('says "now" for a role that has no end and counts one year as "1 year"', () => {
    const cv: CvData = {
      ...fixtureCv,
      profile: { ...fixtureCv.profile, remote: false },
      experience: [
        {
          ...fixtureCv.experience[0]!,
          roles: [{ title: 'Staff Engineer', start: '2025-01', end: '2026-03' }],
        },
      ],
    };
    const past = llmsTxt(cv, SITE);
    expect(past).toContain('- Location: Yerevan, Armenia (UTC+4), works on site');
    expect(past).toContain('- Experience: 1 year, most recently Staff Engineer at Acme');

    const current = llmsTxt(
      {
        ...cv,
        experience: [
          {
            ...cv.experience[0]!,
            roles: [{ title: 'Staff Engineer', start: '2025-01', end: 'present' }],
          },
        ],
      },
      SITE,
    );
    expect(current).toMatch(/- Experience: \d+ years?, now Staff Engineer at Acme/);
  });
});

describe('llmsFullTxt', () => {
  const text = llmsFullTxt(fixtureCv, SITE);
  const withClient = llmsFullTxt(
    { ...fixtureCv, projects: [...fixtureCv.projects, clientProject] },
    SITE,
  );

  it('starts with the name, the title and the facts of the profile', () => {
    expect(text.split('\n').slice(0, 9)).toEqual([
      '# Hamed Niroomand',
      '',
      '> Frontend Team Lead / Senior TypeScript Engineer',
      '',
      '- Location: Yerevan, Armenia (UTC+4)',
      '- Remote: yes',
      '- Experience: 7 years',
      '- Languages: Persian (native), English (professional)',
      '- Website: https://niroomand.dev/',
    ]);
  });

  it('holds the whole résumé in order', () => {
    expect(sections(text)).toEqual([
      'Summary',
      'About',
      'Experience',
      'Open source',
      'Skills',
      'Education',
      'Contact',
      'Other formats',
    ]);
    expect(text).toContain('## Summary\n\nFrontend lead with seven years in production.\n');
    expect(text).toContain('## About\n\nAbout paragraph one.\n\nAbout paragraph two.\n');
  });

  it('puts client work before open source', () => {
    expect(sections(withClient).slice(3, 5)).toEqual(['Client work', 'Open source']);
    expect(withClient.indexOf('### Acme Portal')).toBeLessThan(withClient.indexOf('### Cue'));
  });

  it('keeps the work history in the order of the data', () => {
    expect(text.indexOf('### Acme\n')).toBeGreaterThan(0);
    expect(text.indexOf('### Acme\n')).toBeLessThan(text.indexOf('### Globex\n'));
  });

  it('writes a company with its facts, roles, body and highlights', () => {
    expect(block(text, 'Acme')).toBe(
      [
        '### Acme',
        '',
        '- Period: Jan 2022 – Aug 2026',
        '- Type: full-time',
        '- Location: Remote',
        '- Website: https://acme.test',
        '- Stack: Vue 3, Nuxt 4',
        '',
        'Roles:',
        '',
        '- Team Lead, Sep 2022 – Aug 2026',
        '- Senior Developer, Jan 2022 – Sep 2022',
        '',
        'Acme builds widgets.',
        '',
        'Highlights:',
        '',
        '- **Shipped the thing:** Shipped the thing to production.',
        '',
        '',
      ].join('\n'),
    );
  });

  it('leaves out the website, the stack and the highlights that a company does not have', () => {
    const cv = {
      ...fixtureCv,
      experience: [fixtureCv.experience[0]!, { ...fixtureCv.experience[1]!, stack: [] }],
    };
    const globex = block(llmsFullTxt(cv, SITE), 'Globex');
    expect(globex).toContain(
      '- Period: May 2019 – Jul 2021\n- Type: part-time\n- Location: Iran\n\n',
    );
    expect(globex).toContain('- Web Developer, May 2019 – Jul 2021');
    expect(globex).not.toContain('Website');
    expect(globex).not.toContain('Stack');
    expect(globex).not.toContain('Highlights');
  });

  it('keeps the later lines of a long highlight inside its list item', () => {
    const cv = {
      ...fixtureCv,
      experience: [
        {
          ...fixtureCv.experience[0]!,
          highlights: [
            { ...fixtureCv.experience[0]!.highlights[0]!, body: 'First part.\n\nSecond part.\n' },
          ],
        },
      ],
    };
    expect(llmsFullTxt(cv, SITE)).toContain(
      '- **Shipped the thing:** First part.\n  \n  Second part.\n',
    );
  });

  it('writes a project with its tagline, stack, links and body', () => {
    expect(block(text, 'Cue')).toBe(
      [
        '### Cue',
        '',
        'Drive coding agents from GitHub labels.',
        '',
        '- Stack: TypeScript, Bun',
        '- Page: https://niroomand.dev/projects/cue',
        '- Documentation: https://hamedniroomand.github.io/cue',
        '- View on GitHub: https://github.com/hamedniroomand/cue',
        '',
        'Fallback readme.',
        '',
        '',
      ].join('\n'),
    );
  });

  it('cleans the body of a project and moves its headings under the project', () => {
    expect(block(withClient, 'Acme Portal')).toBe(
      [
        '### Acme Portal',
        '',
        'A portal for the customers of Acme.',
        '',
        '- Page: https://niroomand.dev/projects/portal',
        '- Visit Acme Portal: https://acme.test/portal',
        '- Demo: https://acme.test/demo',
        '',
        'Private source.',
        '',
        '#### Install',
        '',
        '```sh',
        '# one command',
        'bun install',
        '```',
        '',
        '',
      ].join('\n'),
    );
  });

  it('holds no HTML and no secrets', () => {
    for (const output of [text, withClient]) {
      expect(output).not.toMatch(/<\/?[a-z][^>]*>/i);
      expect(output).not.toContain('Secret one');
      expect(output).not.toContain('editor.fontSize');
    }
  });

  it('lists the skills, the education, the contact and the other formats', () => {
    expect(text).toContain(
      '## Skills\n\n- **Frontend:** Vue 3, Nuxt 4\n- **Backend:** Bun, NestJS (APIs)\n',
    );
    expect(text).toContain(
      [
        '## Education',
        '',
        '### B.Sc. Mechanical Engineering, Khayyam University',
        '',
        '- Period: Sep 2018 – Jun 2022',
        '- Location: Mashhad, Iran',
        '',
        'Studied while working.',
        '',
        '## Contact',
        '',
        '- Email: me@example.com',
        '- LinkedIn: https://linkedin.com/in/example',
        '- GitHub: https://github.com/hamedniroomand',
        '- Contact form: https://niroomand.dev/#contact',
        '- Time zone: UTC+4',
        '',
        '## Other formats',
        '',
        '- Web page: https://niroomand.dev/cv',
        '- PDF: https://niroomand.dev/hamed-niroomand-cv.pdf',
        '- JSON: https://niroomand.dev/api/cv',
        '- Plain text: https://niroomand.dev/cv.txt',
        '- Index for language models: https://niroomand.dev/llms.txt',
        '- MCP endpoint, read-only: https://niroomand.dev/mcp',
        '',
      ].join('\n'),
    );
  });

  it('separates blocks with one empty line and ends with one line break', () => {
    expect(text).not.toMatch(/\n{3,}/);
    expect(text.endsWith('/mcp\n')).toBe(true);
  });

  it('says if the person is open to work only when the profile says so', () => {
    expect(text).not.toContain('Open to work');
    const open = { ...fixtureCv, profile: { ...fixtureCv.profile, openToWork: true } };
    expect(llmsFullTxt(open, SITE)).toContain('- Remote: yes\n- Open to work: yes\n');
    const closed = {
      ...fixtureCv,
      profile: { ...fixtureCv.profile, remote: false, openToWork: false },
    };
    expect(llmsFullTxt(closed, SITE)).toContain('- Remote: no\n- Open to work: no\n');
  });

  it('leaves out the project sections when there are no projects', () => {
    const none = llmsFullTxt({ ...fixtureCv, projects: [] }, SITE);
    expect(sections(none)).not.toContain('Open source');
    expect(sections(none)).not.toContain('Client work');
  });
});
