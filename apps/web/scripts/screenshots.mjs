/**
 * Regenerates the report / slides screenshots by driving the real app in a phone-sized browser.
 *
 *   1. Start the worker (apps/worker: npm run dev) and the web app (apps/web: npm run dev).
 *   2. From apps/web: HAVEN_PASSCODE=<value from .dev.vars> node scripts/screenshots.mjs
 *
 * Output: docs/screenshots/*.png (390×844 at 2×, light mode). Names match the report figures; see docs/REPORT-UPDATES.md.
 * Uses the locally installed Microsoft Edge through playwright-core, so no browser download is needed.
 * The agent screens use whatever LLM the local worker is configured with (.dev.vars). Typed text is fictional.
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const BASE = process.env.HAVEN_URL ?? 'http://localhost:5173';
const PASSCODE = process.env.HAVEN_PASSCODE ?? '';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/screenshots');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  colorScheme: 'light',
  reducedMotion: 'reduce',
});
const page = await context.newPage();
page.setDefaultTimeout(20_000);

const settle = () => page.waitForTimeout(450);
const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const tap = async (name) => {
  await button(name).first().click();
  await settle();
};

/** Viewport shot, or the whole scrolling screen when `full` (long screens such as the proposal). */
async function shot(name, { full = false } = {}) {
  await settle();
  if (full) {
    await page.addStyleTag({
      content: '.phone,.app,.host{height:auto!important;position:static!important;overflow:visible!important} .screen{position:static!important;overflow:visible!important}',
      // tagged so it can be removed afterwards
    });
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    await page.evaluate(() => document.querySelectorAll('style').forEach((s) => s.textContent?.includes('.phone,.app,.host') && s.remove()));
  } else {
    await page.screenshot({ path: `${OUT}/${name}.png` });
  }
  console.log('saved', name);
}

// ---- onboarding ----
await page.goto(BASE);
await shot('welcome');
await tap('Get started');
await shot('privacy');
await tap('I understand');
await button(/^Student/).click();
await shot('role');
await tap('Continue');
await shot('setpin');
await tap('Skip for now');
await page.getByText('No sessions booked').waitFor();
await shot('home-first');

// ---- check-in ----
await tap('Start check-in');
await tap('Low');
await shot('ci-mood');
await tap('Next');
await button(/^Low/).click();
await shot('ci-energy');
await tap('Next');
await tap('Exams');
await tap('Sleep');
await shot('ci-tags');
await tap('Save check-in');
await shot('ci-done', { full: true });
await tap('Back to home');
await shot('home');
await tap(/Mood/);
await shot('mood', { full: true });

// ---- manual booking ----
await tap(/Book$/);
await page.getByText('Next free').first().waitFor();
await shot('book');
await shot('book-full', { full: true });
await page.getByRole('button', { name: /Mr\. Zhou Yang/ }).click();
await page.locator('.slot:not([disabled])').first().waitFor();
await page.locator('.day').nth(1).click();
await page.locator('.slot:not([disabled])').first().click();
await shot('counsellor');
await tap('Review booking');
await page.getByLabel(/Anything you'd like your counsellor/).fill('Exam stress before finals');
await shot('confirm', { full: true });
await tap('Confirm booking');
await page.getByText("You're booked").waitFor();
await shot('booked');
await tap('Done');
await page.getByText('Your next session').waitFor();
await page.getByRole('button', { name: /Your next session/ }).click();
await page.getByText('What your counsellor can see').waitFor();
await shot('session', { full: true });

// ---- SOS, breathing ----
await tap(/SOS/);
await shot('sos', { full: true });
await page.locator('.svc:not(.closed) .callbtn').first().click();
await page.waitForTimeout(2600);
await shot('calling');
await tap('End call');
const hold = page.locator('.hold');
await hold.hover();
await page.mouse.down();
await page.waitForTimeout(2400);
await page.mouse.up();
await page.getByText('Campus Security is on the way').waitFor();
await shot('alerted');
await tap('Back'); // → SOS
await tap('Back'); // → session
await tap('Back'); // → home
await tap(/Breathe for 1 minute/);
await shot('breathe');
await tap('Finish');

// ---- Haven Agent (uses the local worker's LLM) ----
await tap('Find me a counsellor');
await page.getByLabel(/What has been going on/).fill(
  'Finals are next week and I cannot sleep. My roommate Li Na brings friends over late at night. I also borrowed money from my parents again and feel guilty.',
);
await tap('中文');
await tap('Video');
await page.getByLabel(/Names Haven must never share/).fill('Li Na');
await shot('agent-start', { full: true });
await tap('Find me a counsellor');
await page.getByText('What your counsellor will see').waitFor({ timeout: 90_000 });
await shot('agent-proposal');
await shot('agent-proposal-full', { full: true });
await tap('How Haven got here');
await shot('agent-trace', { full: true });
await tap('Confirm booking');
await page.getByText("You're booked").waitFor({ timeout: 30_000 });
const agentCounsellor = (await page.locator('.kv dd').first().textContent())?.trim() ?? '';
await shot('agent-booked');
await tap('Done');
await page.getByRole('button', { name: /Your next session/ }).waitFor();
await tap(/Me$/);
await page.getByRole('button', { name: new RegExp(agentCounsellor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click();
await page.getByText('What your counsellor can see').waitFor();
await shot('agent-session', { full: true });
await button('Stop sharing').first().click();
await page.getByText('No longer shared').first().waitFor();
await shot('agent-session-revoked', { full: true });

// ---- counsellor view (demo) ----
if (PASSCODE) {
  await tap('Back');
  await tap('Counsellor view (demo)');
  await page.getByRole('button', { name: agentCounsellor }).click();
  await page.getByLabel('Demo passcode').fill(PASSCODE);
  await tap('Show bookings');
  await page.locator('.ref').first().waitFor();
  await shot('counsellor-view', { full: true });
  await tap('Back');
} else {
  console.log('skipped counsellor-view (set HAVEN_PASSCODE)');
}

// ---- Me, app lock ----
await page.getByRole('button', { name: /Me$/ }).waitFor();
await tap(/Me$/);
await shot('me', { full: true });
await page.getByRole('switch', { name: 'App lock' }).click();
await settle();
for (const d of '12341234') await tap(d);
await page.waitForTimeout(600);
await tap(/Me$/);
await tap('Lock now');
await shot('lock');
for (const d of '1234') await tap(d);
await page.waitForTimeout(600);

// ---- Chinese ----
await tap(/Me$/);
await button('中文').first().click();
await settle();
await tap(/首页/);
await shot('home-zh');
await tap(/SOS/);
await shot('sos-zh', { full: true });

await browser.close();
console.log('done →', OUT);
