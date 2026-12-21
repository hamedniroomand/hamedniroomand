import { expect, it } from 'vite-plus/test';

import { AGENT_TEXT_ROUTES, absoluteUrl, agentUrls } from '#shared/agents/urls';

it('joins the site address and a path', () => {
  expect(absoluteUrl('https://niroomand.dev', '/cv')).toBe('https://niroomand.dev/cv');
});

it('does not double the slash when the site address ends with one', () => {
  expect(absoluteUrl('https://niroomand.dev//', '/cv')).toBe('https://niroomand.dev/cv');
});

it('builds every address for agents from the site address', () => {
  expect(agentUrls('https://niroomand.dev/')).toEqual({
    site: 'https://niroomand.dev/',
    resume: 'https://niroomand.dev/cv',
    pdf: 'https://niroomand.dev/hamed-niroomand-cv.pdf',
    json: 'https://niroomand.dev/api/cv',
    text: 'https://niroomand.dev/cv.txt',
    llms: 'https://niroomand.dev/llms.txt',
    llmsFull: 'https://niroomand.dev/llms-full.txt',
    mcp: 'https://niroomand.dev/mcp',
    projects: 'https://niroomand.dev/projects',
    contact: 'https://niroomand.dev/#contact',
  });
});

it('lists the text files that the build writes', () => {
  expect(AGENT_TEXT_ROUTES).toEqual(['/llms.txt', '/llms-full.txt', '/cv.txt']);
});
