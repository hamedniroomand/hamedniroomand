import { describe, expect, it } from 'vite-plus/test';

import {
  firstSentence,
  oneLine,
  padColumns,
  textWidth,
  truncate,
  wrapIndented,
  wrapText,
} from '#shared/agents/text';

describe('oneLine', () => {
  it('joins lines and drops extra spaces', () => {
    expect(oneLine('  one\n two   three\n\nfour ')).toBe('one two three four');
  });
});

describe('firstSentence', () => {
  it('returns the first sentence of the first paragraph', () => {
    expect(firstSentence('Acme builds widgets. It also ships.\n\nSecond paragraph.')).toBe(
      'Acme builds widgets.',
    );
  });

  it('returns the whole paragraph when it has no full stop', () => {
    expect(firstSentence('No full stop here\n\nNext.')).toBe('No full stop here');
  });
});

describe('textWidth', () => {
  it('counts an accented letter and a box character as one column', () => {
    expect(textWidth('résumé')).toBe(6);
    expect(textWidth('┌─┐')).toBe(3);
  });
});

describe('padColumns', () => {
  it('adds spaces up to the width', () => {
    expect(padColumns('é', 3)).toBe('é  ');
  });

  it('leaves a text that is already too wide', () => {
    expect(padColumns('wide', 2)).toBe('wide');
  });
});

describe('truncate', () => {
  it('keeps a text that fits', () => {
    expect(truncate('short', 5)).toBe('short');
  });

  it('cuts a long text and ends it with an ellipsis', () => {
    const cut = truncate('Browser-based developer tools', 14);
    expect(cut).toBe('Browser-based…');
    expect(textWidth(cut)).toBeLessThanOrEqual(14);
  });

  it('does not leave a space before the ellipsis', () => {
    expect(truncate('one two three', 5)).toBe('one…');
  });
});

describe('wrapText', () => {
  it('breaks between words', () => {
    expect(wrapText('one two three four', 9)).toEqual(['one two', 'three', 'four']);
  });

  it('fills a line to the exact width', () => {
    expect(wrapText('abc def', 7)).toEqual(['abc def']);
  });

  it('cuts a word that is wider than a line', () => {
    expect(wrapText('see https://example.com/a-long-path now', 10)).toEqual([
      'see',
      'https://ex',
      'ample.com/',
      'a-long-pat',
      'h now',
    ]);
  });

  it('returns one empty line for a text with no words', () => {
    expect(wrapText('  \n ', 10)).toEqual(['']);
  });

  it('treats a width below one as one', () => {
    expect(wrapText('ab', 0)).toEqual(['a', 'b']);
  });
});

describe('wrapIndented', () => {
  it('starts the first line and the other lines with different text', () => {
    expect(wrapIndented('one two three', 9, '• ', '  ')).toEqual(['• one two', '  three']);
  });

  it('uses the same indent for every line by default', () => {
    expect(wrapIndented('one two three', 9, '  ')).toEqual(['  one two', '  three']);
  });
});
