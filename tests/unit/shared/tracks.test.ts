import { describe, expect, it } from 'vite-plus/test';

import { buildTracks, DEGREE_SLUG } from '#shared/cv/tracks';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const NOW = new Date(Date.UTC(2026, 11, 20));

function oneRole(start: string, end: string) {
  return [{ title: 'Role', start, end }];
}

describe('buildTracks', () => {
  const tracks = buildTracks(fixtureCv.experience, fixtureCv.education, NOW);

  it('starts the axis in January of the first year and ends it in December of the last', () => {
    expect(tracks.startYear).toBe(2018);
    expect(tracks.years).toEqual([2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    expect(tracks.months).toBe(9 * 12);
  });

  it('puts full-time work on the main lane and part-time work beside it', () => {
    const lanes = Object.fromEntries(tracks.bars.map(bar => [bar.slug, bar.lane]));
    expect(lanes).toEqual({ acme: 'main', globex: 'parallel', [DEGREE_SLUG]: 'degree' });
  });

  it('measures a bar in months from the start of the axis, in date order', () => {
    expect(tracks.bars.map(bar => bar.slug)).toEqual([DEGREE_SLUG, 'globex', 'acme']);
    const acme = tracks.bars.find(bar => bar.slug === 'acme')!;
    expect(acme.offset).toBe(4 * 12);
    expect(acme.months).toBe(4 * 12 + 8);
    expect(acme.range).toBe('Jan 2022 – Aug 2026');
    expect(acme.roles.map(role => role.title)).toEqual(['Senior Developer', 'Team Lead']);
    expect(acme.roles[1]).toMatchObject({
      offset: 4 * 12 + 8,
      months: 48,
      range: 'Sep 2022 – Aug 2026',
    });
  });

  it('names the degree and gives it no roles', () => {
    const degree = tracks.bars.find(bar => bar.slug === DEGREE_SLUG)!;
    expect(degree.label).toBe('B.Sc. Mechanical Engineering');
    expect(degree.roles).toEqual([]);
    expect(degree.range).toBe('Sep 2018 – Jun 2022');
  });

  it('finds the longest stretch with the most bars at one time', () => {
    expect(tracks.peak).toEqual({
      slugs: ['globex', DEGREE_SLUG],
      offset: 16,
      months: 27,
      range: 'May 2019 – Jul 2021',
    });
  });

  it('uses the current month for a role that has not ended', () => {
    const open = buildTracks(
      [
        {
          slug: 'now',
          company: 'Now Inc',
          type: 'contract',
          roles: [{ title: 'Engineer', start: '2026-10', end: 'present' }],
        },
      ],
      undefined,
      NOW,
    );
    expect(open.bars[0]).toMatchObject({
      lane: 'parallel',
      offset: 9,
      months: 3,
      range: 'Oct 2026 – Present',
    });
    expect(open.bars[0]!.roles[0]!.range).toBe('Oct 2026 – Present');
    expect(open.peak).toBeUndefined();
  });

  it('prefers a stretch with more bars over a longer one', () => {
    const busy = buildTracks(
      [
        { slug: 'a', company: 'A', type: 'full-time', roles: oneRole('2020-01', '2020-12') },
        { slug: 'b', company: 'B', type: 'part-time', roles: oneRole('2020-03', '2020-10') },
        { slug: 'c', company: 'C', type: 'contract', roles: oneRole('2020-06', '2020-07') },
      ],
      undefined,
      NOW,
    );
    expect(busy.peak).toMatchObject({ slugs: ['a', 'b', 'c'], offset: 5, months: 2 });
  });
});
