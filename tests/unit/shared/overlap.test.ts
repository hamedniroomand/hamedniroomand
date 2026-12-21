import { describe, expect, it } from 'vite-plus/test';

import { workOverlap } from '#shared/cv/overlap';

const YEREVAN = 4 * 60;

describe('workOverlap', () => {
  it('shares the whole day with a visitor in the same zone', () => {
    const overlap = workOverlap(YEREVAN, YEREVAN);
    expect(overlap.ahead).toBe(0);
    expect(overlap.hours).toBe(9);
    expect(overlap.ranges).toEqual(['09:00–18:00']);
    expect(overlap.cells).toHaveLength(48);
  });

  it('puts my day earlier on the clock of a visitor to the west', () => {
    // Berlin in winter is three hours behind Yerevan: 09:00–18:00 there is 06:00–15:00 here.
    const overlap = workOverlap(YEREVAN, 60);
    expect(overlap.ahead).toBe(3);
    expect(overlap.hours).toBe(6);
    expect(overlap.ranges).toEqual(['09:00–15:00']);
    expect(overlap.cells[12]).toEqual({ mine: true, yours: false });
    expect(overlap.cells[30]).toEqual({ mine: false, yours: true });
  });

  it('puts my day later on the clock of a visitor to the east', () => {
    const overlap = workOverlap(YEREVAN, 9 * 60);
    expect(overlap.ahead).toBe(-5);
    expect(overlap.hours).toBe(4);
    expect(overlap.ranges).toEqual(['14:00–18:00']);
  });

  it('wraps my day around midnight for a visitor far to the west', () => {
    // New York in winter is nine hours behind: my day ends at 09:00 there.
    const overlap = workOverlap(YEREVAN, -5 * 60);
    expect(overlap.ahead).toBe(9);
    expect(overlap.hours).toBe(0);
    expect(overlap.ranges).toEqual([]);
    expect(overlap.cells[0]!.mine).toBe(true);
    expect(overlap.cells[17]!.mine).toBe(true);
    expect(overlap.cells[18]!.mine).toBe(false);
  });

  it('keeps a half-hour zone on the half hour', () => {
    // India is ninety minutes ahead of Yerevan.
    const overlap = workOverlap(YEREVAN, 5.5 * 60);
    expect(overlap.ahead).toBe(-1.5);
    expect(overlap.hours).toBe(7.5);
    expect(overlap.ranges).toEqual(['10:30–18:00']);
  });

  it('puts a quarter-hour zone on a half hour', () => {
    // Nepal is UTC+5:45, an hour and three quarters ahead of Yerevan.
    const overlap = workOverlap(YEREVAN, 5.75 * 60);
    expect(overlap.ahead).toBe(-1.5);
    expect(overlap.ranges).toEqual(['10:30–18:00']);
  });
});
