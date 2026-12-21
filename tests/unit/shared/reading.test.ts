import { describe, expect, it } from 'vite-plus/test';

import { formatClock, readCost, readSeconds, wordCount } from '#shared/cv/reading';

describe('wordCount', () => {
  it('counts words separated by any whitespace', () => {
    expect(wordCount('  LCP went from 8.5s\n to 1.0s  ')).toBe(6);
    expect(wordCount('')).toBe(0);
    expect(wordCount('   ')).toBe(0);
  });
});

describe('readSeconds', () => {
  it('uses 200 words per minute', () => {
    expect(readSeconds(200)).toBe(60);
    expect(readSeconds(100)).toBe(30);
    expect(readSeconds(0)).toBe(0);
    expect(readSeconds(-5)).toBe(0);
  });
});

describe('formatClock', () => {
  it('pads minutes and seconds', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(30)).toBe('00:30');
    expect(formatClock(185)).toBe('03:05');
    expect(formatClock(-3)).toBe('00:00');
    expect(formatClock(59.6)).toBe('01:00');
  });
});

describe('readCost', () => {
  it('shows seconds under a minute and minutes above it', () => {
    expect(readCost(100)).toBe('100 words · 30 s');
    expect(readCost(500)).toBe('500 words · 2.5 min');
  });
});
