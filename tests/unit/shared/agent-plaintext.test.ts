import { describe, expect, it } from 'vite-plus/test';

import { RESUME_TEXT_WIDTH, resumePlainText } from '#shared/agents/plaintext';
import { textWidth } from '#shared/agents/text';
import type { CvData } from '#shared/schemas/cv';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const SITE = 'https://niroomand.dev';

const text = resumePlainText(fixtureCv, SITE);
const lines = text.split('\n');

const LONG_WORD = 'x'.repeat(150);

/** A résumé where every field is too long for one line. */
const wideCv: CvData = {
  ...fixtureCv,
  profile: {
    ...fixtureCv.profile,
    name: `Hamed ${'Niroomand '.repeat(12)}`,
    title: `Engineer ${LONG_WORD}`,
    summary: `Summary with a long word ${LONG_WORD} and an address https://example.com/${'a'.repeat(120)}.`,
    links: {
      ...fixtureCv.profile.links,
      email: `${'me'.repeat(50)}@example.com`,
      linkedin: `https://linkedin.com/in/${'n'.repeat(90)}`,
    },
  },
  experience: [
    {
      ...fixtureCv.experience[0]!,
      company: `Acme ${'Holdings '.repeat(14)}`,
      location: `Remote ${'Europe '.repeat(15)}`,
      summary: `Builds ${LONG_WORD} widgets.`,
      roles: [
        { title: `Lead ${'of everything '.repeat(10)}`, start: '2022-09', end: 'present' },
        { title: LONG_WORD, start: '2022-01', end: '2022-09' },
      ],
      stack: Array.from({ length: 30 }, (_, index) => `Technology ${index}`),
      highlights: [
        { ...fixtureCv.experience[0]!.highlights[0]!, title: `Shipped ${'more '.repeat(40)}` },
      ],
    },
  ],
  projects: Array.from({ length: 11 }, (_, index) => ({
    ...fixtureCv.projects[0]!,
    slug: `project-${index}`,
    name: `Project ${index} ${'name '.repeat(index)}`,
    tagline: `Tagline ${'that goes on '.repeat(12)}`,
  })),
  skills: {
    categories: [
      {
        id: 'long',
        label: `Category ${'label '.repeat(10)}`,
        items: Array.from({ length: 25 }, (_, index) => ({
          name: `Skill ${index}`,
          note: 'a note',
        })),
      },
    ],
  },
  education: {
    ...fixtureCv.education,
    degree: `Degree ${'in things '.repeat(12)}`,
    institution: `University ${LONG_WORD}`,
  },
};

describe('resumePlainText', () => {
  it('keeps every line within 78 columns', () => {
    expect(RESUME_TEXT_WIDTH).toBe(78);
    expect(Math.max(...lines.map(textWidth))).toBe(78);
  });

  it('keeps every line within 78 columns when the content is very long', () => {
    const wide = resumePlainText(wideCv, `https://${'sub.'.repeat(30)}example.com`).split('\n');
    expect(wide.length).toBeGreaterThan(60);
    for (const line of wide) expect(textWidth(line)).toBeLessThanOrEqual(78);
  });

  it('starts with a box that holds the name, the title and the contact lines', () => {
    expect(lines.slice(0, 10)).toEqual([
      `┌${'─'.repeat(76)}┐`,
      `│ ${'HAMED NIROOMAND'.padEnd(74)} │`,
      `│ ${'Frontend Team Lead / Senior TypeScript Engineer'.padEnd(74)} │`,
      `│ ${''.padEnd(74)} │`,
      `│ ${'Yerevan, Armenia (UTC+4) · remote · 7 years of experience'.padEnd(74)} │`,
      `│ ${'me@example.com'.padEnd(74)} │`,
      `│ ${'github.com/hamedniroomand'.padEnd(74)} │`,
      `│ ${'linkedin.com/in/example'.padEnd(74)} │`,
      `│ ${'https://niroomand.dev/'.padEnd(74)} │`,
      `└${'─'.repeat(76)}┘`,
    ]);
  });

  it('draws a rule with the name of each section', () => {
    const rules = lines.filter(line => line.startsWith('── '));
    expect(rules.map(rule => rule.replace(/[─ ]+$/, '').slice(3))).toEqual([
      'SUMMARY',
      'EXPERIENCE',
      'PROJECTS',
      'SKILLS',
      'EDUCATION',
      'OTHER FORMATS',
    ]);
    for (const rule of rules) expect(textWidth(rule)).toBe(78);
  });

  it('lines up the dates of the roles at the right edge', () => {
    const acme = lines.indexOf(`${'Acme'.padEnd(58)}  full-time · Remote`);
    expect(acme).toBeGreaterThan(0);
    expect(lines.slice(acme + 1, acme + 3)).toEqual([
      `  ${'Team Lead'.padEnd(55)}  Sep 2022 – Aug 2026`,
      `  ${'Senior Developer'.padEnd(55)}  Jan 2022 – Sep 2022`,
    ]);
    expect(lines).toContain(`  ${'Web Developer'.padEnd(55)}  May 2019 – Jul 2021`);
    expect(lines).toContain(`  ${'B.Sc. Mechanical Engineering'.padEnd(55)}  Sep 2018 – Jun 2022`);
  });

  it('writes a summary, the highlight titles as bullets and the stack of a company', () => {
    const acme = lines.indexOf(`${'Acme'.padEnd(58)}  full-time · Remote`);
    expect(lines.slice(acme + 3, acme + 8)).toEqual([
      '',
      '  Acme builds widgets.',
      '  • Shipped the thing',
      '  Stack: Vue 3, Nuxt 4',
      '',
    ]);
    expect(text).not.toContain('Shipped the thing to production.');
  });

  it('leaves out the stack line of a company with no stack', () => {
    const cv = { ...fixtureCv, experience: [{ ...fixtureCv.experience[1]!, stack: [] }] };
    expect(resumePlainText(cv, SITE)).not.toContain('Stack:');
  });

  it('lists the projects one on each line', () => {
    const at = lines.indexOf('  Cue           Drive coding agents from GitHub labels.');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(at + 1, at + 4)).toEqual([
      '  KitDev Space  Browser-based developer tools.',
      '',
      '  All of them at https://niroomand.dev/projects',
    ]);
  });

  it('shows the first eight projects, cuts a long tagline and counts the rest', () => {
    const wide = resumePlainText(wideCv, SITE).split('\n');
    const rows = wide.filter(line => line.startsWith('  Project '));
    expect(rows).toHaveLength(8);
    expect(rows[0]).toMatch(/^ {2}Project 0 {17}Tagline that goes on .*…$/);
    for (const row of rows) expect(textWidth(row)).toBeLessThanOrEqual(78);
    expect(wide).toContain('  3 more at https://niroomand.dev/projects');
  });

  it('lists the skills next to the label of their category', () => {
    expect(lines).toContain('  Frontend  Vue 3, Nuxt 4');
    expect(lines).toContain('  Backend   Bun, NestJS (APIs)');
  });

  it('keeps wrapped skills next to the label column', () => {
    const wide = resumePlainText(wideCv, SITE).split('\n');
    const first = wide.findIndex(line => line.startsWith('  Category label '));
    expect(wide[first]).toMatch(/^ {2}Category label label la… {2}Skill 0 \(a note\), /);
    expect(wide[first + 1]).toMatch(/^ {28}\S/);
  });

  it('writes the education', () => {
    expect(lines).toContain('  Khayyam University, Mashhad, Iran');
  });

  it('ends with the other formats', () => {
    const at = lines.indexOf('  Web       https://niroomand.dev/cv');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(at)).toEqual([
      '  Web       https://niroomand.dev/cv',
      '  PDF       https://niroomand.dev/hamed-niroomand-cv.pdf',
      '  JSON      https://niroomand.dev/api/cv',
      '  Markdown  https://niroomand.dev/llms-full.txt',
      '  LLMs      https://niroomand.dev/llms.txt',
      '  MCP       https://niroomand.dev/mcp',
      '',
      '  This file: curl https://niroomand.dev/cv.txt',
      '',
    ]);
  });

  it('is plain text: no colour codes, no tabs and no space at the end of a line', () => {
    expect(text).not.toContain('\u001B');
    expect(text).not.toContain('\t');
    for (const line of lines) expect(line).toBe(line.trimEnd());
  });

  it('holds no HTML and no secrets', () => {
    expect(text).not.toMatch(/<\/?[a-z][^>]*>/i);
    expect(text).not.toContain('Secret one');
  });

  it('writes "1 year" for one year and leaves out "remote" for an on-site profile', () => {
    const cv: CvData = {
      ...fixtureCv,
      profile: { ...fixtureCv.profile, remote: false },
      experience: [
        {
          ...fixtureCv.experience[1]!,
          roles: [{ title: 'Web Developer', start: '2020-01', end: '2021-03' }],
        },
      ],
    };
    expect(resumePlainText(cv, SITE)).toContain(
      `│ ${'Yerevan, Armenia (UTC+4) · 1 year of experience'.padEnd(74)} │`,
    );
  });
});
