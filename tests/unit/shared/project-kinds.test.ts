import { describe, expect, it } from 'vite-plus/test';

import { projectKinds } from '#shared/cv/project-kinds';

describe('projectKinds', () => {
  it('counts each kind once, in the order of first appearance', () => {
    expect(projectKinds(['CLI', 'Library', 'CLI', 'Web app'])).toEqual([
      { id: 'cli', label: 'CLI', count: 2 },
      { id: 'library', label: 'Library', count: 1 },
      { id: 'web-app', label: 'Web app', count: 1 },
    ]);
  });

  it('treats the part after a comma as a note', () => {
    expect(projectKinds(['Case study', 'Case study, freelance'])).toEqual([
      { id: 'case-study', label: 'Case study', count: 2 },
    ]);
  });

  it('returns nothing for an empty list', () => {
    expect(projectKinds([])).toEqual([]);
  });
});
