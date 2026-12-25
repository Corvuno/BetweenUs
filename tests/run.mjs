#!/usr/bin/env node
// Plain-script regression harness for Between Us. No test framework: a runnable checklist that drives the
// real app in a real browser and asserts on what it does. Every check gets a page of its own, so they run
// side by side and none depends on what another one left behind. The checks are in tests/checks/.
//
// Usage: node tests/run.mjs [file.html] [--smoke] [--only=word,word] [--jobs=4]
//   (default: between-us.html, every check)
//   --smoke         a handful of core checks: the app loads, draws, plays a hand, opens Spotlight and the Menu
//   --only=a,b      only the checks whose name holds one of the words (case-insensitive)

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import rules from './checks/rules.mjs';
import saves from './checks/saves.mjs';
import screens from './checks/screens.mjs';
import sheets from './checks/sheets.mjs';

// Use the local `playwright` (npm install in tests/) when present; otherwise
// fall back to the shared install in the cloud sessions (/opt/node-tools).
const FALLBACK_PW = '/opt/node-tools/node_modules/playwright';
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch (e) {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  ({ chromium } = createRequire(import.meta.url)(FALLBACK_PW));
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARGS = process.argv.slice(2);
const option = name => ARGS.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TARGET = ARGS.find(a => !a.startsWith('--')) || 'between-us.html';
const SMOKE = ['the app opens on the start card', 'a press on the card draws', 'the menu opens', 'spotlight opens by its sign', 'past the last card'];
const WORDS = [...(ARGS.includes('--smoke') ? SMOKE : []), ...(option('only') ?? '').split(',')].map(w => w.trim().toLowerCase()).filter(Boolean);
const JOBS = +(option('jobs') ?? Math.min(4, os.cpus().length));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  try {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise(resolve => { server.listen(0, '127.0.0.1', resolve); });
const URL_BASE = `http://127.0.0.1:${server.address().port}/${TARGET}`;
const browser = await chromium.launch();

export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
export const COMPUTER = { viewport: { width: 1440, height: 900 } };

/* A fresh app. What the checks press for, they mean: the guard against a double press is off unless a check asks
   for it, and so are wildcards, which make a hand one card longer now and then. The phone's real full screen is
   off because a window in full screen can't be resized, and the checks turn the phone by resizing. */
async function openApp({ query = '', guard = false, wildcards = false, storage = {}, init = null, ...options } = {}) {
  const context = await browser.newContext({ ...PHONE, serviceWorkers: 'block', ...options });
  const errors = [];
  await context.addInitScript(({ wildcards, storage }) => {
    Element.prototype.requestFullscreen = undefined;
    try {
      if (localStorage.getItem('checks') === null) Object.entries({ checks: '1', 'bu.wildcards': wildcards ? '1' : '0', ...storage }).forEach(([k, v]) => localStorage.setItem(k, v));
    } catch { /* storage blocked */ }
  }, { wildcards, storage });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  const ready = async () => {
    await page.waitForFunction(() => document.readyState === 'complete' && typeof tableView === 'function');
    if (!guard) await page.evaluate(() => { NEXT_GUARD_MS.draw = NEXT_GUARD_MS.pause = 0; });
    await page.evaluate(() => document.fonts.ready);
  };
  await page.goto(URL_BASE + query);
  await ready();
  return Object.assign(page, { errors, url0: URL_BASE, reopen: async () => { await page.reload(); await ready(); } });
}

export function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

const checks = [];
/** @param {string} name  @param {object} options what the app opens with (openApp)  @param {(page: any) => Promise<void>} run */
const check = (name, options, run) => checks.push({ name, options, run });
[screens, rules, saves, sheets].forEach(add => add({ check, assert, openApp, PHONE, COMPUTER, ROOT }));

const picked = WORDS.length ? checks.filter(({ name }) => WORDS.some(w => name.toLowerCase().includes(w))) : checks;
const queue = [...picked], failed = [];
console.log(`\nBetween Us regression harness — ${TARGET}\n`);
async function worker() {
  for (let next = queue.shift(); next; next = queue.shift()) {
    let page = null;
    try {
      page = await openApp(next.options);
      await next.run(page);
      assert(!page.errors.length, `page errors: ${page.errors.join(' | ')}`);
      console.log(`  \x1b[32m✓\x1b[0m ${next.name}`);
    } catch (e) {
      failed.push(next.name);
      console.log(`  \x1b[31m✗\x1b[0m ${next.name}\n      ${e.message || e}`);
    } finally { await page?.context().close(); }
  }
}
await Promise.all(Array.from({ length: JOBS }, worker));
await browser.close();
server.close();
const skipped = checks.length - picked.length;
console.log(`\n${picked.length - failed.length}/${picked.length} checks passed.${skipped ? ` (${skipped} not picked: --smoke/--only)` : ''}\n`);
process.exit(failed.length || !picked.length ? 1 : 0);
