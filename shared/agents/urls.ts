import { PROJECTS_INDEX } from '../cv/panel-target.ts';
import { PDF_PATH } from '../pdf.ts';

/** The résumé as a web page. */
const RESUME_PAGE_PATH = '/cv';
export const LLMS_PATH = '/llms.txt';
export const LLMS_FULL_PATH = '/llms-full.txt';
export const RESUME_TEXT_PATH = '/cv.txt';
export const RESUME_JSON_PATH = '/api/cv';
export const MCP_PATH = '/mcp';
export const CONTACT_PATH = '/#contact';

/** The text files for agents. The build writes each one a single time, like the sitemap. */
export const AGENT_TEXT_ROUTES: readonly string[] = [LLMS_PATH, LLMS_FULL_PATH, RESUME_TEXT_PATH];

/** Joins the site address and a path. The site address may end with a slash. */
export function absoluteUrl(siteUrl: string, path: string): string {
  return `${siteUrl.replace(/\/+$/, '')}${path}`;
}

/** Every address that the files and the tools for agents point to. */
export interface AgentUrls {
  site: string;
  resume: string;
  pdf: string;
  json: string;
  text: string;
  llms: string;
  llmsFull: string;
  mcp: string;
  projects: string;
  contact: string;
}

export function agentUrls(siteUrl: string): AgentUrls {
  const at = (path: string): string => absoluteUrl(siteUrl, path);
  return {
    site: at('/'),
    resume: at(RESUME_PAGE_PATH),
    pdf: at(PDF_PATH),
    json: at(RESUME_JSON_PATH),
    text: at(RESUME_TEXT_PATH),
    llms: at(LLMS_PATH),
    llmsFull: at(LLMS_FULL_PATH),
    mcp: at(MCP_PATH),
    projects: at(PROJECTS_INDEX),
    contact: at(CONTACT_PATH),
  };
}
