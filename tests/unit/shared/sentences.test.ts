import { describe, expect, it } from 'vite-plus/test';

import { leadSentences } from '#shared/cv/sentences';

describe('leadSentences', () => {
  const text = 'I build things. They ship on time! Do they last? Yes, 7.5 years so far.';

  it('keeps the first sentences', () => {
    expect(leadSentences(text, 2)).toBe('I build things. They ship on time!');
  });

  it('does not split at a full stop inside a number', () => {
    expect(leadSentences(text, 4)).toBe(text);
  });

  it('returns the whole text when it has fewer sentences', () => {
    expect(leadSentences('One sentence only.', 3)).toBe('One sentence only.');
  });

  it('keeps one sentence when asked for none', () => {
    expect(leadSentences(text, 0)).toBe('I build things.');
  });

  it('joins lines and trims the ends', () => {
    expect(leadSentences('  First line\nstill first. Second.  ', 1)).toBe(
      'First line still first.',
    );
  });
});
