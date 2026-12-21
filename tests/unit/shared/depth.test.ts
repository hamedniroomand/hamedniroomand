import { describe, expect, it } from 'vite-plus/test';

import { DEFAULT_DEPTH, DEPTHS, isDepth, parseDepth } from '#shared/depth';

describe('isDepth', () => {
  it('accepts every listed depth', () => {
    for (const depth of DEPTHS) expect(isDepth(depth)).toBe(true);
  });

  it('rejects other values', () => {
    for (const value of ['x', '', null, undefined, 3]) expect(isDepth(value)).toBe(false);
  });
});

describe('parseDepth', () => {
  it('keeps a valid depth and falls back to the default', () => {
    expect(parseDepth('q')).toBe('q');
    expect(parseDepth('v')).toBe('v');
    expect(parseDepth('loud')).toBe(DEFAULT_DEPTH);
    expect(parseDepth(null)).toBe(DEFAULT_DEPTH);
  });
});
