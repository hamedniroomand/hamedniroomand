import type { ChildProcess } from 'node:child_process';
import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';

import { chromium } from '@playwright/test';

import { CV_PATH } from '../shared/cv/panel-target.ts';
import { DEFAULT_DEPTH, DEPTH_QUERY } from '../shared/depth.ts';
import { PDF_FILE } from '../shared/pdf.ts';
import { DEFAULT_SITE_HOST } from '../shared/site-host.ts';

/**
 * Prints the résumé page of the built site to the PDF that the site offers for download.
 * The PDF is the same page that a visitor prints, so it cannot differ from the other formats.
 * Run `bun run build` first, and run this script again after the content changes.
 */

const SERVER = '.output/server/index.mjs';
const OUT = `public/${PDF_FILE}`;
const PORT = 3459;
const LOCAL = `http://localhost:${PORT}`;
/** The page writes this address into the PDF, and the links in the PDF point at it. */
const SITE_URL = `https://${DEFAULT_SITE_HOST}`;
const START_TIMEOUT_MS = 30_000;
const POLL_MS = 250;

function startServer(): ChildProcess {
  return spawn('bun', [SERVER], {
    env: { ...process.env, PORT: String(PORT), NUXT_PUBLIC_SITE_URL: SITE_URL },
    stdio: 'ignore',
  });
}

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

async function waitForServer(url: string): Promise<void> {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await answers(url)) return;
    await sleep(POLL_MS);
  }
  throw new Error(`[pdf] the built site did not answer at ${url}`);
}

async function print(): Promise<void> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`${LOCAL}${CV_PATH}?${DEPTH_QUERY}=${DEFAULT_DEPTH}`, {
      waitUntil: 'networkidle',
    });
    await page.evaluate(() => document.fonts.ready);
    // A link inside the PDF must open the real site and not the local server that printed it.
    await page.evaluate(siteUrl => {
      for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
        if (link.origin !== location.origin) continue;
        link.href = `${siteUrl}${link.pathname}${link.search}${link.hash}`;
      }
    }, SITE_URL);
    await page.pdf({ path: OUT, preferCSSPageSize: true });
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  await access(SERVER).catch(() => {
    throw new Error(`[pdf] ${SERVER} is missing. Run \`bun run build\` first.`);
  });
  const server = startServer();
  try {
    await waitForServer(`${LOCAL}/api/cv`);
    await print();
    console.warn(`[pdf] wrote ${OUT}`);
  } finally {
    server.kill();
  }
}

await main();
