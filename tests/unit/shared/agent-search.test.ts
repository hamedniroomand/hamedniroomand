import { describe, expect, it } from 'vite-plus/test';

import { searchResume, searchTerms, snippetAround } from '#shared/agents/search';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const SITE = 'https://niroomand.dev';

function titles(query: string, limit = 20): string[] {
  return searchResume(fixtureCv, SITE, query, limit).hits.map(hit => hit.title);
}

describe('searchTerms', () => {
  it('splits a query into lower-case words and drops quotes and repeats', () => {
    expect(searchTerms('"Team Lead", team (CI/CD)')).toEqual(['team', 'lead', 'ci/cd']);
  });
});

describe('searchResume', () => {
  it('ignores the case of the query', () => {
    expect(titles('NUXT')).toEqual(titles('nuxt'));
    expect(titles('nuxt')).toEqual(['Acme', 'Skills: Frontend']);
  });

  it('keeps the order of the résumé for hits with the same score', () => {
    expect(titles('bun')).toEqual(['Cue', 'KitDev Space', 'Skills: Backend']);
  });

  it('gives the same result every time', () => {
    expect(searchResume(fixtureCv, SITE, 'typescript bun', 5)).toEqual(
      searchResume(fixtureCv, SITE, 'typescript bun', 5),
    );
  });

  it('puts a match in a title before a match in the text only', () => {
    expect(titles('acme')).toEqual(['Acme', 'Acme: Shipped the thing']);
  });

  it('puts a part with every word before a part with one of them', () => {
    expect(titles('production thing')).toEqual(['Acme: Shipped the thing', 'Summary']);
  });

  it('puts a part that holds the exact phrase first', () => {
    expect(titles('team lead')).toEqual(['Summary', 'Acme']);
  });

  it('links a project to its page and the rest to the résumé', () => {
    const { hits } = searchResume(fixtureCv, SITE, 'fallback', 20);
    expect(hits.map(hit => [hit.kind, hit.url])).toEqual([
      ['project', 'https://niroomand.dev/projects/cue'],
      ['project', 'https://niroomand.dev/projects/kitdev'],
    ]);
    expect(searchResume(fixtureCv, SITE, 'paragraph', 20).hits).toEqual([
      {
        kind: 'about',
        title: 'About',
        url: 'https://niroomand.dev/cv',
        snippet: 'About paragraph one. About paragraph two.',
      },
    ]);
  });

  it('shows the start of the text when only the title matches', () => {
    expect(searchResume(fixtureCv, SITE, 'khayyam', 20).hits).toEqual([
      {
        kind: 'education',
        title: 'B.Sc. Mechanical Engineering, Khayyam University',
        url: 'https://niroomand.dev/cv',
        snippet: 'Studied while working. | Mashhad, Iran',
      },
    ]);
  });

  it('finds highlights and skills with their notes', () => {
    expect(titles('shipped')).toEqual(['Acme: Shipped the thing']);
    expect(titles('apis')).toEqual(['Skills: Backend']);
  });

  it('returns nothing when no part matches', () => {
    expect(searchResume(fixtureCv, SITE, 'cobol', 8)).toEqual({
      query: 'cobol',
      total: 0,
      hits: [],
    });
    expect(searchResume(fixtureCv, SITE, '""', 8).total).toBe(0);
  });

  it('does not search the secrets', () => {
    expect(searchResume(fixtureCv, SITE, 'secret', 20).total).toBe(0);
  });
});

describe('snippetAround', () => {
  const words = Array.from({ length: 80 }, (_, index) => `word${index}`).join(' ');

  it('returns a short text whole', () => {
    expect(snippetAround('Acme builds widgets.', 5)).toBe('Acme builds widgets.');
  });

  it('cuts about 160 characters around the match, between words', () => {
    const at = words.indexOf('word40');
    const snippet = snippetAround(words, at);
    expect(snippet.startsWith('…word')).toBe(true);
    expect(snippet.endsWith('…')).toBe(true);
    expect(snippet).toContain('word40');
    expect(snippet.length).toBeLessThanOrEqual(162);
    expect(snippet.length).toBeGreaterThan(120);
    expect(snippet).not.toMatch(/\s…$/);
  });

  it('starts at the start of the text when the match is near it', () => {
    const snippet = snippetAround(words, words.indexOf('word3'));
    expect(snippet.startsWith('word0 word1')).toBe(true);
    expect(snippet.endsWith('…')).toBe(true);
  });

  it('cuts inside a word when the text has no space to cut at', () => {
    const text = `${'x'.repeat(100)}needle${'y'.repeat(300)}`;
    const snippet = snippetAround(text, 100);
    expect(snippet).toBe(`…${'x'.repeat(40)}needle${'y'.repeat(114)}…`);
  });

  it('ends at the end of the text when the match is near it', () => {
    const snippet = snippetAround(words, words.indexOf('word79'));
    expect(snippet.startsWith('…')).toBe(true);
    expect(snippet.endsWith('word79')).toBe(true);
  });
});
