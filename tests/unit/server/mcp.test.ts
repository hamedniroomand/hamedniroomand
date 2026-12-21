import { describe, expect, it } from 'vite-plus/test';

import type { JsonRpcError, JsonRpcResponse, McpRequestHeaders } from '#server/utils/mcp';
import {
  handleMcpBody,
  handleMcpMessage,
  MCP_LATEST_HANDSHAKE_VERSION,
  MCP_LATEST_PROTOCOL_VERSION,
  MCP_PROTOCOL_VERSIONS,
  mcpEndpointInfo,
  mcpParseError,
} from '#server/utils/mcp';
import type { AgentToolContext } from '#shared/agents/tools';
import { fixtureCv } from '~~/tests/unit/fixtures/cv';

const context: AgentToolContext = { cv: fixtureCv, siteUrl: 'https://niroomand.dev' };

const VERSION_KEY = 'io.modelcontextprotocol/protocolVersion';
const CAPABILITIES_KEY = 'io.modelcontextprotocol/clientCapabilities';
const SERVER_INFO_KEY = 'io.modelcontextprotocol/serverInfo';

const SERVER_INFO = {
  name: 'resume',
  title: 'Hamed Niroomand: résumé',
  version: '1.0.0',
  websiteUrl: 'https://niroomand.dev/',
};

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

/** A request of an older protocol version: no version in the body. */
function request(method: string, params?: unknown, id: unknown = 1): Record<string, unknown> {
  return { jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) };
}

/** A request of the stateless protocol: the version and the capabilities are in `_meta`. */
function stateless(
  method: string,
  params: Record<string, unknown> = {},
  meta: Record<string, unknown> = {},
): Record<string, unknown> {
  return request(method, {
    ...params,
    _meta: { [VERSION_KEY]: '2026-07-28', [CAPABILITIES_KEY]: {}, ...meta },
  });
}

function headersFor(method: string, name?: string): McpRequestHeaders {
  return { protocolVersion: '2026-07-28', method, ...(name === undefined ? {} : { name }) };
}

/** The parts of a tool that the tests read. */
interface ToolView {
  name: string;
  inputSchema: { type: string };
  annotations: { readOnlyHint: boolean };
}

/** The parts of a result that the tests read. */
interface ResultView {
  protocolVersion: string;
  instructions: string;
  tools: ToolView[];
  content: { type: string; text: string }[];
  structuredContent: Record<string, unknown>;
  isError: boolean;
}

function result(response: JsonRpcResponse | null): ResultView {
  if (!response || !('result' in response)) throw new Error(JSON.stringify(response));
  return response.result as unknown as ResultView;
}

function failure(response: JsonRpcResponse | null): JsonRpcError {
  if (!response || !('error' in response)) throw new Error(JSON.stringify(response));
  return response.error;
}

/** Sends `initialize` as an older client does. */
function initialize(protocolVersion?: unknown): JsonRpcResponse | null {
  return handleMcpMessage(
    request('initialize', {
      ...(protocolVersion === undefined ? {} : { protocolVersion }),
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' },
    }),
    context,
  );
}

/** Sends `tools/call` as an older client does. */
function callTool(params: unknown): JsonRpcResponse | null {
  return handleMcpMessage(request('tools/call', params, 7), context);
}

/** The HTTP status that a body gets. */
function status(body: unknown, headers?: McpRequestHeaders): number {
  return handleMcpBody(body, context, headers).status;
}

describe('protocol versions', () => {
  it('speaks the stateless revision and the older ones, newest first', () => {
    expect(MCP_PROTOCOL_VERSIONS).toEqual([
      '2026-07-28',
      '2025-11-25',
      '2025-06-18',
      '2025-03-26',
      '2024-11-05',
    ]);
    expect(MCP_LATEST_PROTOCOL_VERSION).toBe('2026-07-28');
    expect(MCP_LATEST_HANDSHAKE_VERSION).toBe('2025-11-25');
  });
});

describe('initialize', () => {
  it('answers with the tools capability, the server info and short instructions', () => {
    const response = initialize('2025-11-25');
    expect(response).toMatchObject({ jsonrpc: '2.0', id: 1 });
    expect(result(response)).toEqual({
      protocolVersion: '2025-11-25',
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
      instructions: expect.stringContaining('Start with get_profile.'),
    });
    expect(result(response).instructions).toContain(
      'the résumé of Hamed Niroomand (Frontend Team Lead / Senior TypeScript Engineer)',
    );
  });

  it('answers with the version the client asks for when it speaks that version', () => {
    for (const version of ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'])
      expect(result(initialize(version)).protocolVersion).toBe(version);
  });

  it('answers with its latest handshake version when it does not speak the version', () => {
    expect(result(initialize('2099-01-01')).protocolVersion).toBe('2025-11-25');
    expect(result(initialize('1.0')).protocolVersion).toBe('2025-11-25');
    // The stateless revision has no handshake, so `initialize` cannot select it.
    expect(result(initialize('2026-07-28')).protocolVersion).toBe('2025-11-25');
  });

  it('needs a protocol version', () => {
    expect(failure(initialize())).toEqual({
      code: -32602,
      message: 'initialize needs params.protocolVersion.',
    });
    expect(failure(initialize(20251125)).code).toBe(-32602);
  });
});

describe('notifications', () => {
  it('answers nothing to the initialized notification', () => {
    expect(
      handleMcpMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }, context),
    ).toBeNull();
  });

  it('answers nothing to any other notification', () => {
    const cancelled = {
      jsonrpc: '2.0',
      method: 'notifications/cancelled',
      params: { requestId: 1 },
    };
    expect(handleMcpMessage(cancelled, context)).toBeNull();
    expect(handleMcpMessage({ jsonrpc: '2.0', method: 'anything/else' }, context)).toBeNull();
  });

  it('answers nothing to a response from the client', () => {
    expect(handleMcpMessage({ jsonrpc: '2.0', id: 4, result: {} }, context)).toBeNull();
    const error = { jsonrpc: '2.0', id: 4, error: { code: -1, message: 'no' } };
    expect(handleMcpMessage(error, context)).toBeNull();
  });
});

describe('ping', () => {
  it('answers with an empty result', () => {
    expect(handleMcpMessage(request('ping', undefined, 'p-1'), context)).toEqual({
      jsonrpc: '2.0',
      id: 'p-1',
      result: {},
    });
  });
});

describe('tools/list', () => {
  it('lists every tool as read-only, with its title and input schema', () => {
    const { tools, ...rest } = result(handleMcpMessage(request('tools/list'), context));
    expect(rest).toEqual({});
    expect(tools.map(tool => tool.name)).toEqual(TOOL_NAMES);
    expect(tools[0]).toEqual({
      name: 'get_profile',
      title: 'Get profile',
      description: expect.stringContaining('Start here.'),
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { title: 'Get profile', readOnlyHint: true, openWorldHint: false },
    });
    for (const tool of tools) {
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.inputSchema.type).toBe('object');
    }
  });

  it('accepts a request with empty params or a null cursor', () => {
    expect(result(handleMcpMessage(request('tools/list', {}), context)).tools).toHaveLength(8);
    const withNull = handleMcpMessage(request('tools/list', { cursor: null }), context);
    expect(result(withNull).tools).toHaveLength(8);
  });

  it('rejects a cursor, because the list has one page', () => {
    const response = handleMcpMessage(request('tools/list', { cursor: 'page-2' }), context);
    expect(failure(response)).toEqual({ code: -32602, message: 'Invalid cursor.' });
  });
});

describe('tools/call', () => {
  it('returns the data as pretty JSON text and as structured content', () => {
    const response = callTool({ name: 'get_contact', arguments: {} });
    const { content, structuredContent, isError } = result(response);
    expect(isError).toBe(false);
    expect(structuredContent).toMatchObject({
      email: 'me@example.com',
      contactForm: 'https://niroomand.dev/#contact',
    });
    expect(content).toEqual([{ type: 'text', text: JSON.stringify(structuredContent, null, 2) }]);
    expect(content[0]?.text).toContain('\n  "email": "me@example.com"');
    expect(response).toMatchObject({ jsonrpc: '2.0', id: 7 });
  });

  it('passes the arguments to the tool', () => {
    const response = callTool({ name: 'search_resume', arguments: { query: 'Nuxt', limit: 1 } });
    expect(result(response).structuredContent).toMatchObject({
      query: 'Nuxt',
      total: 2,
      hits: [{ kind: 'experience', title: 'Acme' }],
    });
  });

  it('reads missing arguments as an empty object', () => {
    expect(result(callTool({ name: 'get_profile' })).structuredContent.name).toBe(
      'Hamed Niroomand',
    );
  });

  it('reports a tool failure as a result with isError, not as a protocol error', () => {
    expect(result(callTool({ name: 'get_experience', arguments: { company: 'initech' } }))).toEqual(
      {
        content: [{ type: 'text', text: 'Unknown company "initech". Valid slugs: acme, globex.' }],
        isError: true,
      },
    );
    const invalid = result(callTool({ name: 'search_resume', arguments: { query: '' } }));
    expect(invalid.isError).toBe(true);
    expect(invalid.content[0]?.text).toBe(
      'Invalid input for search_resume: query: query must not be empty.',
    );
    expect(invalid).not.toHaveProperty('structuredContent');
  });

  it('reports a tool it does not have as invalid params', () => {
    expect(failure(callTool({ name: 'send_message', arguments: {} }))).toEqual({
      code: -32602,
      message: 'Unknown tool: send_message',
    });
  });

  it('reports a call with no name or with arguments that are not an object', () => {
    expect(failure(callTool({ arguments: {} }))).toEqual({
      code: -32602,
      message: 'tools/call needs params.name.',
    });
    expect(failure(callTool(undefined)).code).toBe(-32602);
    expect(failure(callTool({ name: 'get_profile', arguments: ['a'] }))).toEqual({
      code: -32602,
      message: 'params.arguments must be an object.',
    });
  });
});

describe('JSON-RPC errors', () => {
  it('answers invalid request to a message that is not an object', () => {
    for (const message of ['ping', 42, null, true]) {
      expect(handleMcpMessage(message, context)).toEqual({
        jsonrpc: '2.0',
        error: { code: -32600, message: 'A message must be a JSON-RPC 2.0 object.' },
      });
    }
  });

  it('answers invalid request to a wrong version, and keeps the id when it can read it', () => {
    expect(handleMcpMessage({ jsonrpc: '1.0', id: 3, method: 'ping' }, context)).toEqual({
      jsonrpc: '2.0',
      id: 3,
      error: { code: -32600, message: 'jsonrpc must be "2.0".' },
    });
    expect(handleMcpMessage({ id: {}, method: 'ping' }, context)).toEqual({
      jsonrpc: '2.0',
      error: { code: -32600, message: 'jsonrpc must be "2.0".' },
    });
  });

  it('answers invalid request to a message with no method', () => {
    expect(failure(handleMcpMessage({ jsonrpc: '2.0', id: 3 }, context))).toEqual({
      code: -32600,
      message: 'method must be a string.',
    });
    expect(failure(handleMcpMessage({ jsonrpc: '2.0', id: 3, method: 5 }, context)).code).toBe(
      -32600,
    );
  });

  it('answers invalid request to an id that is not a string or a number', () => {
    for (const id of [null, {}, [1], true, Number.NaN]) {
      expect(handleMcpMessage(request('ping', undefined, id), context)).toEqual({
        jsonrpc: '2.0',
        error: { code: -32600, message: 'id must be a string or a number.' },
      });
    }
  });

  it('answers method not found to a method it does not have', () => {
    expect(handleMcpMessage(request('resources/list'), context)).toEqual({
      jsonrpc: '2.0',
      id: 1,
      error: { code: -32601, message: 'Method not found: resources/list' },
    });
  });

  it('answers invalid params to params that are not an object', () => {
    for (const params of [['a'], 'text', 5, null]) {
      expect(handleMcpMessage(request('tools/list', params), context)).toEqual({
        jsonrpc: '2.0',
        id: 1,
        error: { code: -32602, message: 'params must be an object.' },
      });
    }
  });

  it('answers parse error to a body that is not JSON', () => {
    expect(mcpParseError()).toEqual({
      status: 400,
      body: {
        jsonrpc: '2.0',
        error: { code: -32700, message: 'Parse error: the body is not valid JSON.' },
      },
    });
  });
});

describe('stateless requests (2026-07-28)', () => {
  it('describes the server with server/discover', () => {
    const response = handleMcpMessage(stateless('server/discover'), context);
    expect(result(response)).toEqual({
      resultType: 'complete',
      supportedVersions: ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'],
      capabilities: { tools: {} },
      instructions: expect.stringContaining('read-only tools'),
      ttlMs: 3_600_000,
      cacheScope: 'public',
      _meta: { [SERVER_INFO_KEY]: SERVER_INFO },
    });
  });

  it('lists the tools with cache hints and no handshake', () => {
    const { tools, ...rest } = result(handleMcpMessage(stateless('tools/list'), context));
    expect(tools.map(tool => tool.name)).toEqual(TOOL_NAMES);
    expect(rest).toEqual({
      resultType: 'complete',
      ttlMs: 3_600_000,
      cacheScope: 'public',
      _meta: { [SERVER_INFO_KEY]: SERVER_INFO },
    });
  });

  it('calls a tool and marks the result as complete', () => {
    const response = handleMcpMessage(stateless('tools/call', { name: 'get_profile' }), context);
    expect(result(response)).toMatchObject({
      resultType: 'complete',
      isError: false,
      structuredContent: { name: 'Hamed Niroomand' },
      _meta: { [SERVER_INFO_KEY]: SERVER_INFO },
    });
    const failed = handleMcpMessage(
      stateless('tools/call', { name: 'get_project', arguments: { slug: 'nope' } }),
      context,
    );
    expect(result(failed)).toMatchObject({ resultType: 'complete', isError: true });
  });

  it('keeps protocol errors for a tool it does not have and for a cursor', () => {
    const unknown = handleMcpMessage(stateless('tools/call', { name: 'nope' }), context);
    expect(failure(unknown)).toEqual({ code: -32602, message: 'Unknown tool: nope' });
    const cursor = handleMcpMessage(stateless('tools/list', { cursor: 'x' }), context);
    expect(failure(cursor).code).toBe(-32602);
  });

  it('has no ping and no initialize', () => {
    for (const method of ['ping', 'initialize']) {
      expect(failure(handleMcpMessage(stateless(method), context))).toEqual({
        code: -32601,
        message: `Method not found: ${method}`,
      });
    }
  });

  it('names the versions it speaks when the request asks for another one', () => {
    const response = handleMcpMessage(
      stateless('tools/list', {}, { [VERSION_KEY]: '1900-01-01' }),
      context,
    );
    expect(response).toEqual({
      jsonrpc: '2.0',
      id: 1,
      error: {
        code: -32022,
        message: 'Unsupported protocol version',
        data: {
          supported: ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'],
          requested: '1900-01-01',
        },
      },
    });
    // An older version needs the handshake, so it is not valid on a single request.
    const older = handleMcpMessage(
      stateless('tools/list', {}, { [VERSION_KEY]: '2025-11-25' }),
      context,
    );
    expect(failure(older).code).toBe(-32022);
  });

  it('rejects a version that is not a string', () => {
    const response = handleMcpMessage(
      stateless('tools/list', {}, { [VERSION_KEY]: 20260728 }),
      context,
    );
    expect(failure(response)).toEqual({
      code: -32602,
      message: `params._meta["${VERSION_KEY}"] must be a string.`,
    });
  });

  it('needs the client capabilities on each request', () => {
    const response = handleMcpMessage(
      request('tools/list', { _meta: { [VERSION_KEY]: '2026-07-28' } }),
      context,
    );
    expect(failure(response)).toEqual({
      code: -32602,
      message: `The request needs params._meta["${CAPABILITIES_KEY}"].`,
    });
  });

  it('needs the version in the body for server/discover', () => {
    for (const params of [undefined, {}, { _meta: 'none' }]) {
      const response = handleMcpMessage(request('server/discover', params), context);
      expect(failure(response)).toEqual({
        code: -32602,
        message: `server/discover needs params._meta["${VERSION_KEY}"].`,
      });
    }
  });
});

describe('HTTP headers', () => {
  it('accepts a stateless request when the headers match the body', () => {
    const list = handleMcpMessage(stateless('tools/list'), context, headersFor('tools/list'));
    expect(result(list).tools).toHaveLength(8);
    const call = handleMcpMessage(
      stateless('tools/call', { name: 'get_profile' }),
      context,
      headersFor('tools/call', 'get_profile'),
    );
    expect(result(call).isError).toBe(false);
  });

  it('accepts a tool name that the header carries as Base64', () => {
    const call = handleMcpMessage(
      stateless('tools/call', { name: 'get_profile' }),
      context,
      headersFor('tools/call', `=?base64?${btoa('get_profile')}?=`),
    );
    expect(result(call).isError).toBe(false);
  });

  it('rejects a version header that is missing or different from the body', () => {
    const missing = handleMcpMessage(stateless('tools/list'), context, { method: 'tools/list' });
    expect(failure(missing)).toEqual({
      code: -32020,
      message: 'Header mismatch: MCP-Protocol-Version header is missing',
    });
    const different = handleMcpMessage(stateless('tools/list'), context, {
      protocolVersion: '2025-11-25',
      method: 'tools/list',
    });
    expect(failure(different)).toEqual({
      code: -32020,
      message:
        "Header mismatch: MCP-Protocol-Version header value '2025-11-25' does not match body value '2026-07-28'",
    });
  });

  it('rejects a method header that is missing or different from the body', () => {
    const missing = handleMcpMessage(stateless('tools/list'), context, {
      protocolVersion: '2026-07-28',
    });
    expect(failure(missing)).toEqual({
      code: -32020,
      message: 'Header mismatch: Mcp-Method header is missing',
    });
    const different = handleMcpMessage(stateless('tools/list'), context, headersFor('tools/call'));
    expect(failure(different).message).toBe(
      "Header mismatch: Mcp-Method header value 'tools/call' does not match body value 'tools/list'",
    );
  });

  it('rejects a name header that is missing, different or not valid Base64', () => {
    const body = stateless('tools/call', { name: 'get_profile' });
    expect(failure(handleMcpMessage(body, context, headersFor('tools/call')))).toEqual({
      code: -32020,
      message: 'Header mismatch: Mcp-Name header is missing',
    });
    const different = handleMcpMessage(body, context, headersFor('tools/call', 'get_contact'));
    expect(failure(different).message).toBe(
      "Header mismatch: Mcp-Name header value 'get_contact' does not match body value 'get_profile'",
    );
    const broken = handleMcpMessage(body, context, headersFor('tools/call', '=?base64?%%%?='));
    expect(failure(broken).code).toBe(-32020);
  });

  it('checks the name header only when the call has a name', () => {
    const response = handleMcpMessage(stateless('tools/call'), context, headersFor('tools/call'));
    expect(failure(response)).toEqual({ code: -32602, message: 'tools/call needs params.name.' });
  });

  it('serves an older client that sends its version as a header only', () => {
    const response = handleMcpMessage(request('tools/list'), context, {
      protocolVersion: '2025-06-18',
    });
    expect(result(response)).not.toHaveProperty('resultType');
    expect(result(response).tools).toHaveLength(8);
  });

  it('rejects a version header that it does not speak', () => {
    const response = handleMcpMessage(request('tools/list'), context, {
      protocolVersion: '2030-01-01',
    });
    expect(failure(response)).toMatchObject({ code: -32022, data: { requested: '2030-01-01' } });
  });

  it('needs the version in the body when the header names the stateless revision', () => {
    const response = handleMcpMessage(request('tools/list'), context, headersFor('tools/list'));
    expect(failure(response)).toEqual({
      code: -32602,
      message: `The request needs params._meta["${VERSION_KEY}"].`,
    });
  });
});

describe('handleMcpBody', () => {
  it('answers one request with one response', () => {
    expect(handleMcpBody(request('ping'), context)).toEqual({
      status: 200,
      body: { jsonrpc: '2.0', id: 1, result: {} },
    });
  });

  it('accepts a notification and sends no body', () => {
    const reply = handleMcpBody({ jsonrpc: '2.0', method: 'notifications/initialized' }, context);
    expect(reply).toEqual({ status: 202 });
    expect(reply).not.toHaveProperty('body');
  });

  it('answers a batch with a list, in order, with no entry for a notification', () => {
    const reply = handleMcpBody(
      [
        request('ping', undefined, 'a'),
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        request('nope', undefined, 'b'),
        'broken',
        request('tools/list', undefined, 'c'),
      ],
      context,
      headersFor('tools/list'),
    );
    expect(reply.status).toBe(200);
    const body = reply.body as JsonRpcResponse[];
    expect(body).toHaveLength(4);
    expect(body[0]).toEqual({ jsonrpc: '2.0', id: 'a', result: {} });
    expect(failure(body[1]!).code).toBe(-32601);
    expect(body[2]).toEqual({
      jsonrpc: '2.0',
      error: { code: -32600, message: 'A message must be a JSON-RPC 2.0 object.' },
    });
    expect(result(body[3]!).tools).toHaveLength(8);
  });

  it('accepts a batch of notifications and sends no body', () => {
    const reply = handleMcpBody(
      [
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        { jsonrpc: '2.0', method: 'notifications/cancelled' },
      ],
      context,
    );
    expect(reply).toEqual({ status: 202 });
  });

  it('rejects an empty batch', () => {
    expect(handleMcpBody([], context)).toEqual({
      status: 400,
      body: {
        jsonrpc: '2.0',
        error: { code: -32600, message: 'A batch must hold one message or more.' },
      },
    });
  });

  it('sends 400 for a message that is not a valid request', () => {
    expect(handleMcpBody({ id: 1, method: 'ping' }, context).status).toBe(400);
    expect(handleMcpBody('text', context).status).toBe(400);
  });

  it('sends 200 with the error for an older client', () => {
    expect(handleMcpBody(request('resources/list'), context).status).toBe(200);
    const unknownTool = handleMcpBody(request('tools/call', { name: 'nope' }), context);
    expect(unknownTool.status).toBe(200);
    expect(handleMcpBody(request('tools/list', 'text'), context).status).toBe(200);
  });

  it('sends the status that the stateless revision asks for', () => {
    expect(status(stateless('tools/list'), headersFor('tools/list'))).toBe(200);
    expect(status(stateless('prompts/list'), headersFor('prompts/list'))).toBe(404);
    expect(status(stateless('tools/list', {}, { [VERSION_KEY]: '1900-01-01' }))).toBe(400);
    expect(status(stateless('tools/list'), headersFor('tools/call'))).toBe(400);
    expect(status(request('tools/list', { _meta: { [VERSION_KEY]: '2026-07-28' } }))).toBe(400);
    expect(status(request('server/discover'))).toBe(400);
    expect(status(request('tools/list'), { protocolVersion: '2030-01-01' })).toBe(400);
    expect(status(stateless('tools/call', { name: 'nope' }))).toBe(200);
  });
});

describe('mcpEndpointInfo', () => {
  it('tells a caller of GET how to connect', () => {
    expect(mcpEndpointInfo('https://niroomand.dev/')).toEqual({
      error: 'Method Not Allowed',
      message: expect.stringContaining('stateless MCP endpoint'),
      endpoint: 'https://niroomand.dev/mcp',
      protocolVersions: ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'],
      documentation: 'https://niroomand.dev/llms.txt',
    });
  });
});
