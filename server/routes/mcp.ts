import type { H3Event } from 'nitro/h3';
import { defineEventHandler, getRequestIP, noContent } from 'nitro/h3';
import { useRuntimeConfig } from 'nitro/runtime-config';

import { getPublicCv } from '#server/utils/cv';
import type { McpHttpReply, McpRequestHeaders } from '#server/utils/mcp';
import { handleMcpBody, mcpEndpointInfo, mcpParseError } from '#server/utils/mcp';
import { createRateLimiter } from '#server/utils/rate-limit';

const ALLOWED_METHODS = 'POST, OPTIONS';
const MINUTE_MS = 60 * 1000;
/** The tools only read, so the limit is high. It stops a client that loops. */
const limiter = createRateLimiter({ limit: 120, windowMs: MINUTE_MS });

function mirroredHeaders(event: H3Event): McpRequestHeaders {
  const header = (name: string): string | undefined => event.req.headers.get(name) ?? undefined;
  return {
    protocolVersion: header('mcp-protocol-version'),
    method: header('mcp-method'),
    name: header('mcp-name'),
  };
}

function send(event: H3Event, reply: McpHttpReply) {
  if (reply.body === undefined) return noContent(reply.status);
  event.res.status = reply.status;
  return reply.body;
}

function methodNotAllowed(event: H3Event, siteUrl: string) {
  event.res.status = 405;
  event.res.headers.set('Allow', ALLOWED_METHODS);
  return mcpEndpointInfo(siteUrl);
}

function tooManyRequests(event: H3Event, retryAfterMs: number) {
  event.res.status = 429;
  event.res.headers.set('Retry-After', String(Math.ceil(retryAfterMs / 1000)));
  return { error: 'Too Many Requests', message: 'Too many messages. Try again in a minute.' };
}

async function readJson(event: H3Event): Promise<{ body: unknown } | undefined> {
  try {
    return { body: await event.req.json() };
  } catch {
    return undefined;
  }
}

/**
 * The MCP endpoint. It keeps no session and opens no stream: one POST holds one message
 * and gets one JSON answer. The data is public and the tools only read, so any origin may call.
 */
export default defineEventHandler(async event => {
  const { siteUrl } = useRuntimeConfig().public;
  if (event.req.method === 'OPTIONS') return noContent();
  if (event.req.method !== 'POST') return methodNotAllowed(event, siteUrl);

  const limit = limiter.hit(getRequestIP(event, { xForwardedFor: true }) ?? 'unknown');
  if (!limit.allowed) return tooManyRequests(event, limit.retryAfterMs);

  const parsed = await readJson(event);
  if (!parsed) return send(event, mcpParseError());
  return send(
    event,
    handleMcpBody(parsed.body, { cv: getPublicCv(), siteUrl }, mirroredHeaders(event)),
  );
});
