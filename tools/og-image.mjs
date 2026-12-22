// Renders the social preview (public/og.jpg, 1200x630) from the running site.
//
//   npm run dev            # in one terminal
//   npm run og             # in another (or pass a URL: npm run og -- http://127.0.0.1:4173/)
//
// Uses the Chrome or Edge already installed (puppeteer-core). Set CHROME_PATH if needed.

import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] || 'http://127.0.0.1:5173/';
const out = path.join(here, '..', 'public', 'og.jpg');

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
  .filter(Boolean)
  .find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  // a quiet desk: no sound, no "drag the desk" tip
  await page.evaluateOnNewDocument(() => localStorage.setItem('nb-muted', '1'));
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForSelector('#loader.is-done', { timeout: 120000 });
  // hide the HUD chrome except the name badge, let the camera settle
  await page.addStyleTag({ content: '.rail, .links, .plaque--open, .pickup-hint, .toasts { display: none !important; }' });
  await new Promise((r) => setTimeout(r, 3500));
  await page.screenshot({ path: out, type: 'jpeg', quality: 86 });
  console.log('wrote', path.relative(process.cwd(), out));
} finally {
  await browser.close();
}
