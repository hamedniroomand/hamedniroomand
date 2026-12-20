import { Buffer } from 'node:buffer';

import type { APIRequestContext, APIResponse } from '@playwright/test';
import { expect, test } from '@playwright/test';

const TEXT_PLAIN = 'text/plain; charset=utf-8';
const VERSION_KEY = 'io.modelcontextprotocol/protocolVersion';
const CAPABILITIES_KEY = 'io.modelcontextprotocol/clientCapabilities';
const STATELESS_VERSION = '2026-07-28';

const TOOL_NAMES = [
  'get_profile',
  'list_experience',
  'get_experience',
  'list_projects',
  'get_project',
  'get_skills',
  'search_resume',
  'get_contact',
];

/** Sends one JSON-RPC message the way a client of an older protocol version does. */
function rpc(
  request: APIRequestContext,
  method: string,
  params?: Record<string, unknown>,
  id = 1,
): Promise<APIResponse> {
  return request.post('/mcp', {
    headers: { accept: 'application/json, text/event-stream' },
    data: { jsonrpc: '2.0', id, method, ...(params ? { params } : {}) },
  });
}

/** Sends one request of the stateless protocol: the version is in the body and in the headers. */
function statelessRpc(
  request: APIRequestContext,
  method: string,
  params: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Promise<APIResponse> {
  return request.post('/mcp', {
    headers: {
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': STATELESS_VERSION,
      'mcp-method': method,
      ...headers,
    },
    data: {
      jsonrpc: '2.0',
      id: 1,
      method,
      params: {
        ...params,
        _meta: { [VERSION_KEY]: STATELESS_VERSION, [CAPABILITIES_KEY]: {} },
      },
    },
  });
}

test.describe('agents api', () => {
  test.skip(({ isMobile }) => isMobile, 'runs once');

  test('GET /llms.txt is the index for agents', async ({ request, baseURL }) => {
    const res = await request.get('/llms.txt');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe(TEXT_PLAIN);
    const text = await res.text();
    expect(text.startsWith('# Hamed Niroomand\n\n> ')).toBe(true);
    expect(text).toContain('## Résumé');
    expect(text).toContain('## Projects');
    expect(text).toContain('## For agents');
    expect(text).toContain(`(${baseURL}/llms-full.txt)`);
    expect(text).toContain(`(${baseURL}/cv.txt)`);
    expect(text).toContain(`(${baseURL}/api/cv)`);
    expect(text).toContain(`[MCP endpoint](${baseURL}/mcp)`);
    expect(text).toContain(`(${baseURL}/projects/jack-westin)`);
  });

  test('GET /llms-full.txt is the whole resume in Markdown', async ({ request, baseURL }) => {
    const res = await request.get('/llms-full.txt');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe(TEXT_PLAIN);
    const text = await res.text();
    expect(text.startsWith('# Hamed Niroomand\n')).toBe(true);
    for (const heading of [
      'Summary',
      'Experience',
      'Client work',
      'Open source',
      'Skills',
      'Education',
    ])
      expect(text).toContain(`\n## ${heading}\n`);
    expect(text).toContain('\n### Jack Westin\n');
    expect(text).toContain(`${baseURL}/projects/jack-westin`);
    // One top heading: the headings of each project are moved below its own heading.
    const prose = text.replaceAll(/^```.*?^```/gms, '');
    expect(prose.match(/^# /gm)).toHaveLength(1);
  });

  test('GET /cv.txt is the resume in 78 columns of plain text', async ({ request }) => {
    const res = await request.get('/cv.txt');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe(TEXT_PLAIN);
    const text = await res.text();
    const lines = text.split('\n');
    expect(lines[0]).toBe(`┌${'─'.repeat(76)}┐`);
    expect(lines[1]).toMatch(/^│ HAMED NIROOMAND +│$/);
    expect(Math.max(...lines.map(line => Array.from(line).length))).toBe(78);
    expect(text).toContain('── EXPERIENCE ──');
    expect(text).toContain('── SKILLS ──');
    expect(text).not.toContain('\u001B');
    expect(text).not.toContain('\t');
  });

  test('robots.txt points agents to /llms.txt', async ({ request }) => {
    expect(await (await request.get('/robots.txt')).text()).toContain('/llms.txt');
  });

  test('POST /mcp answers initialize, tools/list and tools/call', async ({ request, baseURL }) => {
    const initialize = await rpc(request, 'initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'e2e', version: '1.0.0' },
    });
    expect(initialize.status()).toBe(200);
    expect(initialize.headers()['content-type']).toContain('application/json');
    expect(initialize.headers()['access-control-allow-origin']).toBe('*');
    const handshake = await initialize.json();
    expect(handshake).toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'resume', websiteUrl: `${baseURL}/` },
      },
    });
    expect(handshake.result.instructions).toContain('get_profile');

    const initialized = await request.post('/mcp', {
      data: { jsonrpc: '2.0', method: 'notifications/initialized' },
    });
    expect(initialized.status()).toBe(202);
    expect(await initialized.text()).toBe('');

    const list = await (await rpc(request, 'tools/list', undefined, 2)).json();
    expect(list.id).toBe(2);
    expect(list.result.tools.map((tool: { name: string }) => tool.name)).toEqual(TOOL_NAMES);
    for (const tool of list.result.tools) {
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.annotations.readOnlyHint).toBe(true);
    }

    const call = await rpc(request, 'tools/call', { name: 'get_profile', arguments: {} }, 3);
    expect(call.status()).toBe(200);
    const { result } = await call.json();
    expect(result.isError).toBe(false);
    expect(result.structuredContent.name).toBe('Hamed Niroomand');
    expect(JSON.parse(result.content[0].text)).toEqual(result.structuredContent);
    expect(JSON.stringify(result)).not.toContain('secrets');
  });

  test('POST /mcp answers an unknown version with the latest handshake version', async ({
    request,
  }) => {
    const res = await rpc(request, 'initialize', {
      protocolVersion: '1999-01-01',
      capabilities: {},
      clientInfo: { name: 'e2e', version: '1.0.0' },
    });
    expect((await res.json()).result.protocolVersion).toBe('2025-11-25');
  });

  test('POST /mcp searches the resume and reports a tool failure in the result', async ({
    request,
  }) => {
    const found = await rpc(request, 'tools/call', {
      name: 'search_resume',
      arguments: { query: 'Nuxt', limit: 3 },
    });
    const search = (await found.json()).result;
    expect(search.isError).toBe(false);
    expect(search.structuredContent.query).toBe('Nuxt');
    expect(search.structuredContent.hits).toHaveLength(3);
    expect(search.structuredContent.total).toBeGreaterThanOrEqual(3);

    const missing = await rpc(request, 'tools/call', {
      name: 'get_project',
      arguments: { slug: 'no-such-project' },
    });
    expect(missing.status()).toBe(200);
    const failed = (await missing.json()).result;
    expect(failed.isError).toBe(true);
    expect(failed.content[0].text).toContain('Valid slugs: ');

    const unknown = await rpc(request, 'tools/call', { name: 'send_message', arguments: {} });
    expect((await unknown.json()).error).toEqual({
      code: -32602,
      message: 'Unknown tool: send_message',
    });
  });

  test('POST /mcp answers JSON-RPC errors', async ({ request }) => {
    // A buffer goes out as it is. A string would be sent as a JSON string.
    const notJson = await request.post('/mcp', {
      headers: { 'content-type': 'application/json' },
      data: Buffer.from('{not json'),
    });
    expect(notJson.status()).toBe(400);
    expect((await notJson.json()).error.code).toBe(-32700);

    const notRequest = await request.post('/mcp', { data: { id: 1, method: 'ping' } });
    expect(notRequest.status()).toBe(400);
    expect((await notRequest.json()).error.code).toBe(-32600);

    const noMethod = await rpc(request, 'resources/list');
    expect(noMethod.status()).toBe(200);
    expect((await noMethod.json()).error.code).toBe(-32601);

    expect(await (await rpc(request, 'ping', undefined, 9)).json()).toEqual({
      jsonrpc: '2.0',
      id: 9,
      result: {},
    });
  });

  test('POST /mcp serves the stateless protocol with no handshake', async ({ request }) => {
    const discover = await statelessRpc(request, 'server/discover');
    expect(discover.status()).toBe(200);
    const described = (await discover.json()).result;
    expect(described.resultType).toBe('complete');
    expect(described.supportedVersions).toContain(STATELESS_VERSION);
    expect(described.capabilities).toEqual({ tools: {} });

    const list = (await (await statelessRpc(request, 'tools/list')).json()).result;
    expect(list.resultType).toBe('complete');
    expect(list.tools).toHaveLength(TOOL_NAMES.length);
    expect(list.ttlMs).toBeGreaterThan(0);

    const call = await statelessRpc(
      request,
      'tools/call',
      { name: 'get_contact', arguments: {} },
      { 'mcp-name': 'get_contact' },
    );
    const contact = (await call.json()).result;
    expect(contact.resultType).toBe('complete');
    expect(contact.structuredContent.email).toContain('@');

    const mismatch = await statelessRpc(
      request,
      'tools/call',
      { name: 'get_contact', arguments: {} },
      { 'mcp-name': 'get_profile' },
    );
    expect(mismatch.status()).toBe(400);
    expect((await mismatch.json()).error.code).toBe(-32020);

    const noMethod = await statelessRpc(request, 'prompts/list');
    expect(noMethod.status()).toBe(404);
    expect((await noMethod.json()).error.code).toBe(-32601);
  });

  test('GET /mcp answers 405 and says how to connect', async ({ request, baseURL }) => {
    const res = await request.get('/mcp');
    expect(res.status()).toBe(405);
    expect(res.headers().allow).toBe('POST, OPTIONS');
    expect(await res.json()).toMatchObject({
      endpoint: `${baseURL}/mcp`,
      documentation: `${baseURL}/llms.txt`,
    });
    expect((await request.delete('/mcp')).status()).toBe(405);
  });

  test('OPTIONS /mcp answers the preflight of a browser client', async ({ request }) => {
    const res = await request.fetch('/mcp', {
      method: 'OPTIONS',
      headers: {
        origin: 'https://example.com',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type, mcp-protocol-version',
      },
    });
    expect(res.status()).toBe(204);
    const headers = res.headers();
    expect(headers['access-control-allow-origin']).toBe('*');
    expect(headers['access-control-allow-methods']).toContain('POST');
    expect(headers['access-control-allow-headers']).toContain('MCP-Protocol-Version');
    expect(headers['access-control-allow-headers']).toContain('Mcp-Session-Id');
    expect(headers['access-control-allow-headers']).toContain('Content-Type');
  });
});
