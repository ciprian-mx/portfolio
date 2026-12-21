// Captures the agency websites shown on the postcards at the back of the notebook.
//
//   npm run shots                 # every site
//   npm run shots -- evrika       # just one (by slug)
//
// Uses the Chrome or Edge already installed on this machine (puppeteer-core, no browser download).
// Set CHROME_PATH if yours lives somewhere else. Raw PNGs land in tools/.shots/ and are then
// converted to web-sized WebP files in public/sites/ by tools/optimize-shots.py.

import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '.shots');
mkdirSync(out, { recursive: true });

export const SITES = [
  { slug: 'therapydent', url: 'https://therapydent.ro/' },
  { slug: 'evrika', url: 'https://scoala-evrika.ro/' },
  { slug: 'ionmarin', url: 'https://ionmarin.ro/' },
  { slug: 'pasiprinlume', url: 'https://pasiprinlume.org/' },
  { slug: 'seasunandfun', url: 'https://seasunandfun.com/' },
  { slug: 'author', url: 'https://ciprian-mitoceanu.com/' },
  { slug: 'enkidu', url: 'https://enkidumedia.com/' },
  { slug: 'vremevet', url: 'https://www.farmacieveterinara.vremevet.ro/' },
];

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');

// Cookie banners and marketing pop-ups are hidden for the photo, never clicked:
// nobody consents to anything on the client's behalf.
const HIDE_CSS = `
  [id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i],
  [id*="gdpr" i], [class*="gdpr" i], #CybotCookiebotDialog, .cky-consent-container,
  #cmplz-cookiebanner-container, .cmplz-cookiebanner, #moove_gdpr_cookie_info_bar,
  .pum-overlay, .popmake, [class*="popup-overlay" i], .elementor-popup-modal,
  #onesignal-slidedown-container, .grecaptcha-badge, [class*="chat-widget" i],
  iframe[src*="tawk"], #tawkchat-container, .fb_dialog, .tidio-chat, #tidio-chat
  { display: none !important; visibility: hidden !important; }
  /* entrance animations that only fire for a real scrolling visitor */
  .elementor-invisible, [data-aos], .wow { visibility: visible !important; opacity: 1 !important; }
`;

// Some hosts show a "please wait" page for a few seconds before the real site.
// We just wait for the real page to arrive, like any visitor would.
async function waitForRealPage(page) {
  await page
    .waitForFunction(() => !/checking your browser|please wait/i.test(document.body?.innerText || ''), {
      timeout: 30000,
      polling: 500,
    })
    .catch(() => console.warn('  still on a waiting page'));
  await page.waitForNetworkIdle({ idleTime: 800, timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
}

async function settle(page) {
  // Scroll the whole page once so lazy images and scroll-triggered sections load.
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(innerHeight * 0.8));
    const max = () => document.documentElement.scrollHeight;
    for (let y = 0; y < Math.min(max(), 14000); y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 160));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
  await new Promise((r) => setTimeout(r, 1200));
}

async function shoot(browser, site, { width, height, dpr, suffix, longMax }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: dpr, isMobile: width < 600, hasTouch: width < 600 });
  if (width < 600) {
    await page.setUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
    );
  }
  try {
    await page.goto(site.url, { waitUntil: 'networkidle2', timeout: 60000 });
  } catch (e) {
    console.warn(`  ${site.slug}: load timeout, shooting what we have`);
  }
  await waitForRealPage(page);
  await page.addStyleTag({ content: HIDE_CSS }).catch(() => {});
  await settle(page);
  await page.addStyleTag({ content: HIDE_CSS }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(out, `${site.slug}${suffix}.png`) });
  if (longMax) {
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    const h = Math.min(full, longMax);
    await page.screenshot({
      path: path.join(out, `${site.slug}${suffix}-long.png`),
      clip: { x: 0, y: 0, width, height: h },
      captureBeyondViewport: true,
    });
  }
  await page.close();
}

const only = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--hide-scrollbars', '--disable-notifications', '--lang=ro-RO,ro,en'],
});
try {
  for (const site of SITES) {
    if (only.length && !only.includes(site.slug)) continue;
    console.log(`> ${site.slug}  ${site.url}`);
    await shoot(browser, site, { width: 1440, height: 900, dpr: 1, suffix: '', longMax: 5200 });
    await shoot(browser, site, { width: 390, height: 844, dpr: 2, suffix: '-m', longMax: 0 });
  }
} finally {
  await browser.close();
}
console.log('done → tools/.shots/');
