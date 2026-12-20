import { defineEventHandler, noContent } from 'nitro/h3';

import { MCP_PATH } from '#shared/agents/urls';

const API_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

/**
 * The headers an MCP client in a browser sends. GET and DELETE are in the list of methods
 * so that a client of an older protocol version can read the 405 that tells it to use POST.
 */
const MCP_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id',
  'Access-Control-Max-Age': '86400',
};

function corsHeaders(pathname: string): Record<string, string> | undefined {
  if (pathname.startsWith('/api/')) return API_HEADERS;
  return pathname === MCP_PATH ? MCP_HEADERS : undefined;
}

export default defineEventHandler(event => {
  const headers = corsHeaders(event.url.pathname);
  if (!headers) return undefined;
  for (const [name, value] of Object.entries(headers)) event.res.headers.set(name, value);
  return event.req.method === 'OPTIONS' ? noContent() : undefined;
});
