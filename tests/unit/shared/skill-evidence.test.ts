import { describe, expect, it } from 'vite-plus/test';

import { answerSkill, buildSkillIndex, findPlaces } from '#shared/cv/skill-evidence';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const index = buildSkillIndex(fixtureCv);

describe('findPlaces', () => {
  it('finds a skill in the stack of a role', () => {
    expect(findPlaces('Laravel', fixtureCv)).toEqual([
      { kind: 'experience', slug: 'globex', label: 'Globex' },
    ]);
  });

  it('lists roles before projects', () => {
    const cv = {
      ...fixtureCv,
      experience: [{ ...fixtureCv.experience[0]!, stack: ['Bun'] }],
    };
    expect(findPlaces('Bun', cv).map(place => place.slug)).toEqual(['acme', 'cue', 'kitdev']);
  });

  it('reads the body and the highlights of a role', () => {
    expect(findPlaces('widgets', fixtureCv).map(place => place.slug)).toEqual(['acme']);
    expect(findPlaces('production', fixtureCv).map(place => place.slug)).toEqual(['acme']);
  });

  it('matches whole words only and treats special characters as text', () => {
    expect(findPlaces('Vue', fixtureCv).map(place => place.slug)).toEqual(['acme']);
    expect(findPlaces('Lara', fixtureCv)).toEqual([]);
    expect(findPlaces('C++ (legacy)', fixtureCv)).toEqual([]);
    expect(findPlaces('', fixtureCv)).toEqual([]);
  });

  it('accepts the phrases that prove a skill in other words', () => {
    const cv = {
      ...fixtureCv,
      experience: [
        { ...fixtureCv.experience[0]!, body: 'Interviewed 40 candidates. LCP went from 8s to 1s.' },
      ],
    };
    expect(findPlaces('Technical interviewing', cv).map(place => place.slug)).toEqual(['acme']);
    expect(findPlaces('Core Web Vitals', cv).map(place => place.slug)).toEqual(['acme']);
    expect(findPlaces('Technical interviewing', fixtureCv)).toEqual([]);
  });

  it('splits a combined name and accepts the singular of a plural', () => {
    expect(findPlaces('Rust / Laravel', fixtureCv).map(place => place.slug)).toEqual(['globex']);
    expect(findPlaces('widget & gizmos', fixtureCv)).toEqual([]);
    expect(findPlaces('Agents', fixtureCv).map(place => place.slug)).toEqual(['cue']);
  });
});

describe('buildSkillIndex', () => {
  it('keeps the category and the note of each skill', () => {
    expect(index.map(skill => skill.name)).toEqual(['Vue 3', 'Nuxt 4', 'Bun', 'NestJS']);
    expect(index[3]).toEqual({
      name: 'NestJS',
      note: 'APIs',
      category: 'backend',
      categoryLabel: 'Backend',
      places: [],
    });
    expect(index[0]!.places).toEqual([{ kind: 'experience', slug: 'acme', label: 'Acme' }]);
  });
});

describe('answerSkill', () => {
  it('ignores a query that is too short', () => {
    expect(answerSkill(' ', index, fixtureCv)).toBeNull();
    expect(answerSkill('v', index, fixtureCv)).toBeNull();
  });

  it('answers a listed skill with its places, also from a prefix', () => {
    expect(answerSkill('  nuxt 4 ', index, fixtureCv)).toEqual({
      status: 'used',
      term: 'Nuxt 4',
      places: [{ kind: 'experience', slug: 'acme', label: 'Acme' }],
    });
    expect(answerSkill('bu', index, fixtureCv)).toMatchObject({ status: 'used', term: 'Bun' });
  });

  it('says when a listed skill has no place that proves it', () => {
    expect(answerSkill('nestjs', index, fixtureCv)).toEqual({
      status: 'listed',
      term: 'NestJS',
      note: 'APIs',
      categoryLabel: 'Backend',
    });
  });

  it('finds a term that is not a listed skill', () => {
    expect(answerSkill('Laravel', index, fixtureCv)).toEqual({
      status: 'used',
      term: 'Laravel',
      places: [{ kind: 'experience', slug: 'globex', label: 'Globex' }],
    });
  });

  it('keeps the note of a listed skill that has places', () => {
    const noted = buildSkillIndex({
      ...fixtureCv,
      skills: {
        categories: [{ id: 'be', label: 'Backend', items: [{ name: 'Laravel', note: 'API' }] }],
      },
    });
    expect(answerSkill('laravel', noted, fixtureCv)).toMatchObject({ status: 'used', note: 'API' });
  });

  it('admits that it has no record and suggests proven skills', () => {
    expect(answerSkill('Rust', index, fixtureCv)).toEqual({
      status: 'unknown',
      term: 'Rust',
      suggestions: ['Vue 3', 'Nuxt 4', 'Bun'],
    });
    expect(answerSkill('nuke', index, fixtureCv)).toMatchObject({
      status: 'unknown',
      suggestions: ['Nuxt 4', 'Vue 3', 'Bun'],
    });
  });
});
