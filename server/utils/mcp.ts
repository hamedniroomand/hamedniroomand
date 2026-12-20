import type { AgentToolContext } from '#shared/agents/tools';
import { callAgentTool, hasAgentTool, listAgentTools } from '#shared/agents/tools';
import { agentUrls } from '#shared/agents/urls';

/**
 * Protocol versions that put the version and the client capabilities on each request.
 * A client of these versions sends no handshake.
 */
const STATELESS_VERSIONS: readonly string[] = ['2026-07-28'];

/** Older protocol versions. A client of these versions starts with `initialize`. */
const HANDSHAKE_VERSIONS: readonly string[] = [
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
];

/** Every protocol version this server speaks, newest first. */
export const MCP_PROTOCOL_VERSIONS: readonly string[] = [
  ...STATELESS_VERSIONS,
  ...HANDSHAKE_VERSIONS,
];
export const MCP_LATEST_PROTOCOL_VERSION = STATELESS_VERSIONS[0]!;
/** The answer to `initialize` when the client asks for a version this server does not speak. */
export const MCP_LATEST_HANDSHAKE_VERSION = HANDSHAKE_VERSIONS[0]!;
export const MCP_SERVER_VERSION = '1.0.0';

export const JSON_RPC_PARSE_ERROR = -32700;
export const JSON_RPC_INVALID_REQUEST = -32600;
export const JSON_RPC_METHOD_NOT_FOUND = -32601;
export const JSON_RPC_INVALID_PARAMS = -32602;
export const MCP_HEADER_MISMATCH = -32020;
export const MCP_UNSUPPORTED_PROTOCOL_VERSION = -32022;

const META_KEY = '_meta';
export const MCP_VERSION_META_KEY = 'io.modelcontextprotocol/protocolVersion';
export const MCP_CAPABILITIES_META_KEY = 'io.modelcontextprotocol/clientCapabilities';
export const MCP_SERVER_INFO_META_KEY = 'io.modelcontextprotocol/serverInfo';

/** The tools change only with a new build, so a client can keep the list for an hour. */
const CACHE_HINTS = { ttlMs: 60 * 60 * 1000, cacheScope: 'public' };
const CAPABILITIES = { tools: {} };

export type JsonRpcId = string | number;

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcResultResponse {
  jsonrpc: '2.0';
  id: JsonRpcId;
  result: Record<string, unknown>;
}

/** The protocol leaves `id` out when the server could not read the id of the request. */
export interface JsonRpcErrorResponse {
  jsonrpc: '2.0';
  id?: JsonRpcId;
  error: JsonRpcError;
}

export type JsonRpcResponse = JsonRpcResultResponse | JsonRpcErrorResponse;

/** The headers of a POST that repeat values of the body. A proxy can route on them. */
export interface McpRequestHeaders {
  /** `MCP-Protocol-Version` */
  protocolVersion?: string;
  /** `Mcp-Method` */
  method?: string;
  /** `Mcp-Name` */
  name?: string;
}

/** What the HTTP layer sends. A reply with no body means "accepted, nothing to answer". */
export interface McpHttpReply {
  status: number;
  body?: JsonRpcResponse | JsonRpcResponse[];
}

interface McpRequest {
  id: JsonRpcId;
  method: string;
  params: Record<string, unknown>;
}

/** The answer to one message and the HTTP status that goes with it. */
interface Outcome {
  response: JsonRpcResponse | null;
  status: number;
}

/** What a method gives back: a result, or the reason its params are not valid. */
type MethodResult = { result: Record<string, unknown> } | { invalid: string };

const NOTHING: Outcome = { response: null, status: 202 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRequestId(value: unknown): value is JsonRpcId {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function errorResponse(
  id: JsonRpcId | undefined,
  code: number,
  message: string,
  data?: unknown,
): JsonRpcErrorResponse {
  return {
    jsonrpc: '2.0',
    ...(id === undefined ? {} : { id }),
    error: { code, message, ...(data === undefined ? {} : { data }) },
  };
}

function failure(
  id: JsonRpcId | undefined,
  code: number,
  message: string,
  status: number,
  data?: unknown,
): Outcome {
  return { response: errorResponse(id, code, message, data), status };
}

function success(request: McpRequest, result: Record<string, unknown>): Outcome {
  return { response: { jsonrpc: '2.0', id: request.id, result }, status: 200 };
}

function invalidParams(request: McpRequest, message: string, status = 200): Outcome {
  return failure(request.id, JSON_RPC_INVALID_PARAMS, message, status);
}

function methodNotFound(request: McpRequest, status: number): Outcome {
  return failure(
    request.id,
    JSON_RPC_METHOD_NOT_FOUND,
    `Method not found: ${request.method}`,
    status,
  );
}

function unsupportedVersion(request: McpRequest, requested: string): Outcome {
  return failure(
    request.id,
    MCP_UNSUPPORTED_PROTOCOL_VERSION,
    'Unsupported protocol version',
    400,
    { supported: [...MCP_PROTOCOL_VERSIONS], requested },
  );
}

function serverInfo(context: AgentToolContext): Record<string, unknown> {
  return {
    name: 'resume',
    title: `${context.cv.profile.name}: résumé`,
    version: MCP_SERVER_VERSION,
    websiteUrl: agentUrls(context.siteUrl).site,
  };
}

function instructions(context: AgentToolContext): string {
  const { name, title } = context.cv.profile;
  return [
    `This server is the résumé of ${name} (${title}) as read-only tools.`,
    'Start with get_profile. Use search_resume to check for a skill or a kind of work.',
    'Slugs for get_experience and get_project come from list_experience and list_projects.',
    'No tool sends a message. get_contact returns the ways to write.',
  ].join(' ');
}

function toolDefinitions(): Record<string, unknown>[] {
  return listAgentTools().map(tool => ({
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: { title: tool.title, readOnlyHint: true, openWorldHint: false },
  }));
}

function listTools(request: McpRequest): MethodResult {
  // The list is one page, so this server gives no cursor and accepts none.
  if (request.params.cursor !== undefined && request.params.cursor !== null)
    return { invalid: 'Invalid cursor.' };
  return { result: { tools: toolDefinitions() } };
}

/**
 * Runs a tool. A tool that fails is still a result, with `isError`, so the model can
 * read the message and try again. Only a call that names no known tool is a protocol error.
 */
function callTool(request: McpRequest, context: AgentToolContext): MethodResult {
  const { name, arguments: args } = request.params;
  if (typeof name !== 'string') return { invalid: 'tools/call needs params.name.' };
  if (args !== undefined && !isRecord(args))
    return { invalid: 'params.arguments must be an object.' };
  if (!hasAgentTool(name)) return { invalid: `Unknown tool: ${name}` };
  const outcome = callAgentTool(name, args ?? {}, context);
  if (!outcome.ok)
    return { result: { content: [{ type: 'text', text: outcome.error }], isError: true } };
  return {
    result: {
      content: [{ type: 'text', text: JSON.stringify(outcome.data, null, 2) }],
      ...(isRecord(outcome.data) ? { structuredContent: outcome.data } : {}),
      isError: false,
    },
  };
}

function finish(
  request: McpRequest,
  outcome: MethodResult,
  shape: (result: Record<string, unknown>) => Record<string, unknown> = result => result,
): Outcome {
  return 'invalid' in outcome
    ? invalidParams(request, outcome.invalid)
    : success(request, shape(outcome.result));
}

function initialize(request: McpRequest, context: AgentToolContext): MethodResult {
  const requested = request.params.protocolVersion;
  if (typeof requested !== 'string') return { invalid: 'initialize needs params.protocolVersion.' };
  return {
    result: {
      protocolVersion: HANDSHAKE_VERSIONS.includes(requested)
        ? requested
        : MCP_LATEST_HANDSHAKE_VERSION,
      capabilities: CAPABILITIES,
      serverInfo: serverInfo(context),
      instructions: instructions(context),
    },
  };
}

/** A request of an older protocol version. The result has the form of those versions. */
function answerHandshakeEra(request: McpRequest, context: AgentToolContext): Outcome {
  switch (request.method) {
    case 'initialize':
      return finish(request, initialize(request, context));
    case 'ping':
      return success(request, {});
    case 'tools/list':
      return finish(request, listTools(request));
    case 'tools/call':
      return finish(request, callTool(request, context));
    case 'server/discover':
      return invalidParams(
        request,
        `server/discover needs params._meta["${MCP_VERSION_META_KEY}"].`,
        400,
      );
    default:
      return methodNotFound(request, 200);
  }
}

/** A header can carry a value as Base64 between `=?base64?` and `?=`. */
function decodeHeaderValue(value: string | undefined): string | undefined {
  const encoded = /^=\?base64\?(.*)\?=$/.exec(value ?? '')?.[1];
  if (encoded === undefined) return value;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(encoded), char => char.charCodeAt(0)));
  } catch {
    return undefined;
  }
}

function mismatch(header: string, value: string | undefined, expected: string): string {
  return value === undefined
    ? `Header mismatch: ${header} header is missing`
    : `Header mismatch: ${header} header value '${value}' does not match body value '${expected}'`;
}

/** The headers of a stateless request must say the same as its body. Returns what is wrong. */
function headerProblem(request: McpRequest, headers: McpRequestHeaders): string | undefined {
  if (headers.method !== request.method)
    return mismatch('Mcp-Method', headers.method, request.method);
  const { name } = request.params;
  if (request.method !== 'tools/call' || typeof name !== 'string') return undefined;
  return decodeHeaderValue(headers.name) === name
    ? undefined
    : mismatch('Mcp-Name', headers.name, name);
}

/** A request of the stateless protocol. Each result says it is complete and names the server. */
function answerStateless(
  request: McpRequest,
  version: string,
  meta: Record<string, unknown>,
  context: AgentToolContext,
  headers: McpRequestHeaders | undefined,
): Outcome {
  if (headers && headers.protocolVersion !== version)
    return failure(
      request.id,
      MCP_HEADER_MISMATCH,
      mismatch('MCP-Protocol-Version', headers.protocolVersion, version),
      400,
    );
  if (!STATELESS_VERSIONS.includes(version)) return unsupportedVersion(request, version);
  if (!isRecord(meta[MCP_CAPABILITIES_META_KEY]))
    return invalidParams(
      request,
      `The request needs params._meta["${MCP_CAPABILITIES_META_KEY}"].`,
      400,
    );
  const problem = headers ? headerProblem(request, headers) : undefined;
  if (problem) return failure(request.id, MCP_HEADER_MISMATCH, problem, 400);

  const complete = (result: Record<string, unknown>): Record<string, unknown> => ({
    resultType: 'complete',
    ...result,
    [META_KEY]: { [MCP_SERVER_INFO_META_KEY]: serverInfo(context) },
  });
  switch (request.method) {
    case 'server/discover':
      return success(
        request,
        complete({
          supportedVersions: [...MCP_PROTOCOL_VERSIONS],
          capabilities: CAPABILITIES,
          instructions: instructions(context),
          ...CACHE_HINTS,
        }),
      );
    case 'tools/list':
      return finish(request, listTools(request), result => complete({ ...result, ...CACHE_HINTS }));
    case 'tools/call':
      return finish(request, callTool(request, context), complete);
    default:
      return methodNotFound(request, 404);
  }
}

/**
 * Finds the protocol version of a request and answers in the form of that version.
 * A stateless request holds the version in `_meta`. An older client sends it only as a
 * header, and sends no version at all with `initialize`.
 */
function answer(
  request: McpRequest,
  context: AgentToolContext,
  headers: McpRequestHeaders | undefined,
): Outcome {
  const given = request.params[META_KEY];
  const meta = isRecord(given) ? given : {};
  const inBody = meta[MCP_VERSION_META_KEY];
  if (typeof inBody === 'string') return answerStateless(request, inBody, meta, context, headers);
  if (inBody !== undefined)
    return invalidParams(request, `params._meta["${MCP_VERSION_META_KEY}"] must be a string.`, 400);

  const inHeader = headers?.protocolVersion;
  if (inHeader === undefined || HANDSHAKE_VERSIONS.includes(inHeader))
    return answerHandshakeEra(request, context);
  if (!STATELESS_VERSIONS.includes(inHeader)) return unsupportedVersion(request, inHeader);
  return invalidParams(request, `The request needs params._meta["${MCP_VERSION_META_KEY}"].`, 400);
}

function dispatch(
  message: unknown,
  context: AgentToolContext,
  headers: McpRequestHeaders | undefined,
): Outcome {
  const invalid = (id: JsonRpcId | undefined, reason: string): Outcome =>
    failure(id, JSON_RPC_INVALID_REQUEST, reason, 400);
  if (!isRecord(message)) return invalid(undefined, 'A message must be a JSON-RPC 2.0 object.');
  const { id, method, params } = message;
  const knownId = isRequestId(id) ? id : undefined;
  if (message.jsonrpc !== '2.0') return invalid(knownId, 'jsonrpc must be "2.0".');
  if (typeof method !== 'string') {
    // A response from the client answers nothing this server asked, so it needs no reply.
    if ('result' in message || 'error' in message) return NOTHING;
    return invalid(knownId, 'method must be a string.');
  }
  if (id === undefined) return NOTHING;
  if (knownId === undefined) return invalid(undefined, 'id must be a string or a number.');
  if (params !== undefined && !isRecord(params))
    return failure(knownId, JSON_RPC_INVALID_PARAMS, 'params must be an object.', 200);
  return answer({ id: knownId, method, params: params ?? {} }, context, headers);
}

/**
 * Answers one JSON-RPC message of the Model Context Protocol. The server keeps no state:
 * each message holds all it needs. A notification gets no answer, so the result is null.
 * Give `headers` when the message came over HTTP. The function then checks them against the body.
 */
export function handleMcpMessage(
  message: unknown,
  context: AgentToolContext,
  headers?: McpRequestHeaders,
): JsonRpcResponse | null {
  return dispatch(message, context, headers).response;
}

/**
 * Answers the parsed body of a POST. The body is one message, or a list of messages
 * from a client of protocol version 2025-03-26. The reply has no body when every
 * message was a notification.
 */
export function handleMcpBody(
  body: unknown,
  context: AgentToolContext,
  headers?: McpRequestHeaders,
): McpHttpReply {
  if (!Array.isArray(body)) {
    const { response, status } = dispatch(body, context, headers);
    return response ? { status, body: response } : { status };
  }
  if (body.length === 0)
    return {
      status: 400,
      body: errorResponse(
        undefined,
        JSON_RPC_INVALID_REQUEST,
        'A batch must hold one message or more.',
      ),
    };
  const responses = body
    .map(message => dispatch(message, context, undefined).response)
    .filter(response => response !== null);
  return responses.length > 0 ? { status: 200, body: responses } : { status: 202 };
}

/** The reply to a body that is not JSON. */
export function mcpParseError(): McpHttpReply {
  return {
    status: 400,
    body: errorResponse(
      undefined,
      JSON_RPC_PARSE_ERROR,
      'Parse error: the body is not valid JSON.',
    ),
  };
}

/** The body of the reply to GET and DELETE. It tells a person or a client how to connect. */
export function mcpEndpointInfo(siteUrl: string): Record<string, unknown> {
  const urls = agentUrls(siteUrl);
  return {
    error: 'Method Not Allowed',
    message:
      'This is a stateless MCP endpoint (Streamable HTTP). Send each JSON-RPC 2.0 message with POST. There is no event stream to open and no session to delete.',
    endpoint: urls.mcp,
    protocolVersions: [...MCP_PROTOCOL_VERSIONS],
    documentation: urls.llms,
  };
}
