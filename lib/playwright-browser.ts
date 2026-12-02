import fs from 'node:fs';
import { chromium, type Browser } from 'playwright-core';

const CANDIDATE_BROWSER_PATHS = [
  // Windows Chrome & Edge
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA
    ? `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`
    : '',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  // macOS
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  // Linux
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export function findBrowserExecutable(): string | undefined {
  for (const candidate of CANDIDATE_BROWSER_PATHS) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore permission or path errors
    }
  }
  return undefined;
}

export async function launchHeadlessBrowser(): Promise<Browser> {
  const executablePath = findBrowserExecutable();
  return chromium.launch({
    ...(executablePath ? { executablePath } : { channel: 'chrome' }),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
}

export function normalizeAuditUrl(rawUrl: string): URL {
  let targetUrl = (rawUrl || '').trim();
  if (!targetUrl) {
    throw new Error('Please provide a valid URL.');
  }
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = `https://${targetUrl}`;
  }
  return new URL(targetUrl);
}

