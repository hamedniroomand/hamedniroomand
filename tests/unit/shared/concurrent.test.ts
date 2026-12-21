import { describe, expect, it } from 'vite-plus/test';

import { concurrentCompany } from '#shared/cv/concurrent';

const NOW = new Date(Date.UTC(2026, 11, 1));

function job(
  slug: string,
  type: 'full-time' | 'part-time' | 'contract',
  start: string,
  end: string,
) {
  return { slug, company: slug.toUpperCase(), type, roles: [{ title: 'Engineer', start, end }] };
}

describe('concurrentCompany', () => {
  const main = job('main', 'full-time', '2022-01', '2026-08');
  const early = job('early', 'full-time', '2021-08', '2022-01');
  const side = job('side', 'part-time', '2024-01', '2026-04');

  it('names the full-time job a part-time job ran beside', () => {
    expect(concurrentCompany(side, [main, early, side], NOW)).toBe('MAIN');
  });

  it('gives nothing for a full-time job', () => {
    expect(concurrentCompany(main, [main, early, side], NOW)).toBeUndefined();
  });

  it('gives nothing when no full-time job covers the same months', () => {
    const alone = job('alone', 'contract', '2019-01', '2019-06');
    expect(concurrentCompany(alone, [main, early, alone], NOW)).toBeUndefined();
  });

  it('prefers the longest overlap', () => {
    const bridge = job('bridge', 'part-time', '2021-08', '2022-03');
    expect(concurrentCompany(bridge, [main, early, bridge], NOW)).toBe('EARLY');
  });

  it('counts a shared single month as an overlap', () => {
    const touch = job('touch', 'part-time', '2026-08', '2026-10');
    expect(concurrentCompany(touch, [main, touch], NOW)).toBe('MAIN');
  });

  it('reads `present` as the current month', () => {
    const now = job('now', 'full-time', '2026-09', 'present');
    const freelance = job('freelance', 'contract', '2026-11', 'present');
    expect(concurrentCompany(freelance, [now, freelance], NOW)).toBe('NOW');
  });
});
