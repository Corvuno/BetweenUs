#!/usr/bin/env node
// Plain-script regression harness for Between Us. No test framework — a
// runnable checklist that drives the real app in a real browser and asserts
// on real DOM state. Deliberately dependency-light: this app has no build
// step, so its tests shouldn't need one either.
//
// Usage: node tests/run.mjs [file.html] [--smoke] [--only=word,word]
//   (default: between-us.html, every check)
//   --smoke         a handful of core checks: the app loads, draws, plays a hand, opens Spotlight and the menu
//   --only=a,b      only the checks whose name holds one of the words (case-insensitive)
// A build runs what its change can reach plus --smoke; GitHub runs everything on main.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ARGS = process.argv.slice(2);
const TARGET = ARGS.find(a => !a.startsWith('--')) || 'between-us.html';
const ONLY = (ARGS.find(a => a.startsWith('--only='))?.slice(7) ?? '').toLowerCase().split(',').map(w => w.trim()).filter(Boolean);
// The smoke set: parts of check names. Keep it short — a few minutes at most.
const SMOKE = ['initial load shows', 'first tap on the card draws', 'tapping the card advances',
  'menu drawer opens', 'fullscreen party mode: enter', 'end of hand: the card shows its back',
  'no uncaught page errors'];
const PICK = ARGS.includes('--smoke') ? [...SMOKE.map(w => w.toLowerCase()), ...ONLY] : ONLY;
let skipped = 0;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent(req.url.split('?')[0]);
        const filePath = path.join(ROOT, urlPath === '/' ? '/between-us.html' : urlPath);
        if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
        const data = await readFile(filePath);
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      } catch (e) {
        res.writeHead(404); res.end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// ── assertion bookkeeping ──────────────────────────────────────────────────
const results = [];
async function check(name, fn) {
  if (PICK.length && !name.startsWith('no uncaught page errors') && !PICK.some(w => name.toLowerCase().includes(w))) { skipped++; return; }
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  } catch (e) {
    results.push({ name, ok: false, error: e.message || String(e) });
    console.log(`  \x1b[31m✗\x1b[0m ${name}\n      ${e.message || e}`);
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

// ── in-page helpers ─────────────────────────────────────────────────────────
// Read the real state instead of parsing the rendered "n / total"
// (#progCountNum): more robust, and works before any card is drawn
// (index -1).
async function cardParts(page) {
  return page.evaluate(() => ({ index: state.currentIndex + 1, total: state.visibleDeck.length }));
}
async function questionText(page) { return (await page.locator('#card-question').textContent()).replace(/\u00A0/g, ' ').trim(); }
// Polls real DOM state instead of sleeping a fixed duration — the draw
// animation's length is a styling detail, not a contract, so a test that
// waits for it to *finish* (rather than guessing how long it takes) doesn't
// need re-tuning every time that duration changes.
async function waitForCardIndex(page, n, timeout = 3000) {
  await page.waitForFunction((expected) => state.currentIndex + 1 === expected, n, { timeout });
}

// Dispatch a synthetic touch swipe on an element, optionally followed by the
// synthetic 'click' mobile browsers fire after a touch gesture — this is
// exactly the double-fire scenario the app's swipe handling exists to
// prevent. A real browser skips that synthetic click when touchend's
// preventDefault() was called, so `thenClick` mimics that faithfully
// instead of firing the click unconditionally.
async function swipe(page, selector, dx, dy, { thenClick = false } = {}) {
  await page.evaluate(({ selector, dx, dy, thenClick }) => {
    const el = document.querySelector(selector);
    const rect = el.getBoundingClientRect();
    const x0 = rect.left + rect.width / 2, y0 = rect.top + rect.height / 2;
    const x1 = x0 + dx, y1 = y0 + dy;
    function touchEvt(type, x, y) {
      const touch = new Touch({ identifier: Date.now() + Math.random(), target: el, clientX: x, clientY: y });
      return new TouchEvent(type, {
        touches: type === 'touchend' ? [] : [touch],
        changedTouches: [touch],
        bubbles: true, cancelable: true,
      });
    }
    el.dispatchEvent(touchEvt('touchstart', x0, y0));
    const endEvt = touchEvt('touchend', x1, y1);
    el.dispatchEvent(endEvt);
    if (thenClick && !endEvt.defaultPrevented) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }, { selector, dx, dy, thenClick });
}

// A real drag with touch events: touchstart, a run of touchmoves spread over `ms`, then (unless `release` is false) touchend.
// Reports how far the card's wrapper (.card-area) sat from its place just before the finger lifted, and whether the
// page would have drawn a card from the click a browser sends after a touch that did not move. A drag slower than
// 400ms is not a flick.
async function drag(page, dx, dy, { ms = 500, release = true } = {}) {
  return page.evaluate(async ({ dx, dy, ms, release }) => {
    const el = document.getElementById('card');
    const rect = el.getBoundingClientRect();
    const x0 = rect.left + rect.width / 2, y0 = rect.top + rect.height / 2;
    const touch = (x, y) => new Touch({ identifier: 7, target: el, clientX: x, clientY: y });
    const fire = (type, x, y) => { const e = new TouchEvent(type, { touches: type === 'touchend' ? [] : [touch(x, y)], changedTouches: [touch(x, y)], bubbles: true, cancelable: true }); el.dispatchEvent(e); return e; };
    fire('touchstart', x0, y0);
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      fire('touchmove', x0 + dx * i / steps, y0 + dy * i / steps);
      await new Promise(r => setTimeout(r, ms / steps));
    }
    const area = el.parentElement;
    const out = { offset: new DOMMatrix(getComputedStyle(area).transform).m41, width: rect.width, cardTransform: el.style.transform };
    if (release) {
      const end = fire('touchend', x0 + dx, y0 + dy);
      if (!end.defaultPrevented && Math.hypot(dx, dy) <= 10) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }
    return out;
  }, { dx, dy, ms, release });
}
const areaOffset = page => page.evaluate(() => new DOMMatrix(getComputedStyle(document.getElementById('card').parentElement).transform).m41);

// Three lives in The Deck sheet and Twist in the menu now. Most checks flip Three through its own element's click (what key 3 and the
// fixed-set switch-off do); the check "Three is set in The Deck" taps the real Off/On words.
const toggleThree = page => page.evaluate(() => document.getElementById('pickToggle').click());
// Back has no button any more: a swipe right on the card (or the arrow key).
const goBack = page => swipe(page, '#card', 120, 0);
// Twist: its line in the menu (the menu closes by itself when it worked)
async function twistFromMenu(page) {
  await page.locator('#btn-menu').click(); await page.waitForTimeout(900);
  await page.locator('[data-menu="twist"]:visible').click(); await page.waitForTimeout(500);
}

// Three and Spotlight wait for the first card of a hand — draw it.
async function drawFirstIfNeeded(page) {
  if ((await cardParts(page)).index === 0) { await page.locator('#btn-next').click(); await page.waitForFunction(() => state.currentIndex >= 0, null, { timeout: 4000 }); }
}

async function run() {
  const server = await startServer();
  const port = server.address().port;
  const browser = await chromium.launch();
  // A wildcard makes a hand one card longer, and a hand holds one in about every second draw, so every
  // context starts with the Wildcards switch off (the checks count cards) unless it asks for them
  // ({ wildcards: true }, the wildcard checks at the end). The init script only sets what the device has not chosen.
  const newContext = browser.newContext.bind(browser);
  // The double-press guard (NEXT_GUARD_MS in deck.js) is off in every page unless the context asks for it ({ guard: true },
  // the double-press checks): the checks press again within a few hundred ms and mean every press.
  // The Intermezzo (off in the app until the players turn it on) is on in every context unless it asks otherwise
  // ({ intermezzo: false }, the checks for going straight on): most end-of-hand checks look at the pause itself.
  // The real full screen (Spotlight on a phone) is off unless the context asks for it ({ fullscreen: true }, the
  // full-screen check): a window in full screen cannot be resized, and the checks turn the phone by resizing.
  browser.newContext = async ({ wildcards = false, guard = false, fullscreen = false, intermezzo = true, ...options } = {}) => {
    const ctx = await newContext(options);
    if (!fullscreen) await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
    if (!guard) ctx.on('page', p => p.on('load', () => p.evaluate(() => { NEXT_GUARD_MS.draw = 0; NEXT_GUARD_MS.pause = 0; }).catch(() => {})));
    if (intermezzo) await ctx.addInitScript(() => { try { if (localStorage.getItem('bu.intermezzo') === null) localStorage.setItem('bu.intermezzo', '1'); } catch { /* storage blocked */ } });
    if (!wildcards) await ctx.addInitScript(() => { try { if (localStorage.getItem('bu.wildcards') === null) localStorage.setItem('bu.wildcards', '0'); } catch { /* storage blocked */ } });
    return ctx;
  };
  // Between Us is designed mobile-first ("hand it to someone" — see README);
  // a desktop-width viewport leaves category-sheet elements sitting under
  // pointer-events:none, which isn't a real bug, just an untested layout.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  console.log(`\nBetween Us regression harness — ${TARGET}\n`);

  await page.goto(`http://127.0.0.1:${port}/${TARGET}`);
  await page.waitForSelector('#card', { state: 'visible' });
  await page.waitForTimeout(500); // entrance animations / initDeck settle

  // ── A. Initial load ──────────────────────────────────────────────────────
  // Between Us has no intro screen (deliberately) — it loads categories active
  // but no card drawn yet, waiting for the first tap. See "NO INTRO" comment
  // near the top of the file.
  await check('initial load shows the "draw a card" placeholder, not a card', async () => {
    const q = await questionText(page);
    assert(/draw a card|door, left slightly open/i.test(q), `expected the draw-to-begin placeholder, got "${q}"`);
    const { index } = await cardParts(page);
    assert(index === 0, `expected no card drawn yet (index 0, i.e. currentIndex -1), got index ${index}`);
  });

  await check('card back: the start card has one drawing from the seven, in both densities, and no id repeats in the page', async () => {
    const info = await page.evaluate(() => {
      const art = document.querySelector('#cardBack .cb-streams');
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
      return {
        pick: art.dataset.back, pool: Backs.START_POOL, ph: art.querySelectorAll('svg.cb-ph').length, dk: art.querySelectorAll('svg.cb-dk').length,
        paths: art.querySelectorAll('path.d').length, areas: art.querySelectorAll('.a').length,
        shown: getComputedStyle(art).display, dup: ids.filter((id, i) => ids.indexOf(id) !== i),
      };
    });
    assert(info.pool.length === 7 && info.pool.includes(info.pick), `start back "${info.pick}" is not from the pool ${info.pool}`);
    assert(info.ph === 1 && info.dk === 1, `start back drawings: ${info.ph} phone, ${info.dk} computer`);
    assert(info.paths > 0 && info.areas > 0 && info.shown === 'block', `start back has no drawing: ${JSON.stringify(info)}`);
    assert(info.dup.length === 0, `repeated ids: ${info.dup}`);
  });

  await check('first tap on the card draws card 1 of the hand', async () => {
    await page.locator('#card').click();
    // the first draw of a hand plays the (longer) shuffle animation rather
    // than the plain 175ms flip — see .card.drawing-in in styles.css; wait for
    // the actual reveal instead of guessing its duration
    await waitForCardIndex(page, 1);
    const { index, total } = await cardParts(page);
    assert(index === 1, `expected card 1, got ${index}`);
    assert(total > 0, 'deck total is 0');
  });

  // ── B. Card tap advances ─────────────────────────────────────────────────
  await check('tapping the card advances to the next one', async () => {
    const before = await cardParts(page);
    const beforeQ = await questionText(page);
    await page.locator('#card').click();
    await page.waitForTimeout(300);
    const after = await cardParts(page);
    const afterQ = await questionText(page);
    assert(after.index === before.index + 1, `index ${before.index} -> ${after.index}`);
    assert(afterQ !== beforeQ, 'question text did not change');
  });

  // ── C. Keyboard arrows ────────────────────────────────────────────────────
  await check('ArrowLeft/ArrowRight move the deck cursor', async () => {
    const before = await cardParts(page);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    const afterRight = await cardParts(page);
    assert(afterRight.index === before.index + 1, `ArrowRight: ${before.index} -> ${afterRight.index}`);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(300);
    const afterLeft = await cardParts(page);
    assert(afterLeft.index === before.index, `ArrowLeft did not return to ${before.index}, got ${afterLeft.index}`);
  });

  // ── D. Swipe left/right, with the mobile synthetic-click-after-touch guard ─
  await check('swipe left advances exactly one card (no double-fire from synthetic click)', async () => {
    const before = await cardParts(page);
    await swipe(page, '#card', -120, 0, { thenClick: true });
    await page.waitForTimeout(300);
    const after = await cardParts(page);
    assert(after.index === before.index + 1, `expected +1, got ${before.index} -> ${after.index}`);
  });

  await check('swipe right (on the card body) goes back one card', async () => {
    const before = await cardParts(page);
    await swipe(page, '#card', 120, 0, { thenClick: true });
    await page.waitForTimeout(300);
    const after = await cardParts(page);
    assert(after.index === before.index - 1, `expected -1, got ${before.index} -> ${after.index}`);
  });

  // A thumb rarely swipes a straight line: a slanted back swipe is still a back swipe (#117).
  await check('slanted swipe: mostly sideways always goes back or forward; a long diagonal does nothing', async () => {
    for (const [dx, dy, expect] of [[120, 90, -1], [110, 100, -1], [90, 70, -1], [-110, 100, 1], [-90, 80, 1]]) {
      const before = await cardParts(page);
      await swipe(page, '#card', dx, dy, { thenClick: true });
      await page.waitForTimeout(350);
      const after = await cardParts(page);
      assert(after.index === before.index + expect, `swipe (${dx}, ${dy}): expected ${expect > 0 ? 'forward' : 'back'} one card, got ${before.index} -> ${after.index}`);
      if (expect < 0) { await swipe(page, '#card', -120, 0); await page.waitForTimeout(350); } else { await swipe(page, '#card', 120, 0); await page.waitForTimeout(350); }
    }
    // a long diagonal that is mostly down does nothing
    const before = await cardParts(page);
    await swipe(page, '#card', 60, 100);
    await page.waitForTimeout(350);
    const after = await cardParts(page);
    assert(after.index === before.index && after.total === before.total, `a diagonal swipe did something: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  });

  // ── E. The card follows the finger sideways (real touches: start, moves, end) ─────────────────
  const dragApp = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', ...opts });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => consoleErrors.push(e.message));
    await pg.goto(`http://127.0.0.1:${port}/${TARGET}`);
    await pg.waitForSelector('#card', { state: 'visible' });
    await pg.waitForTimeout(500);
    // three cards in: Back and Next both have somewhere to go
    for (let i = 0; i < 3; i++) {
      await pg.evaluate(() => nextCard());
      await pg.waitForFunction(n => state.currentIndex === n, i, { timeout: 4000 });
      await pg.waitForTimeout(700);
    }
    return { ctx, pg };
  };

  await check('dragging the card sideways past the point: it leans a little toward the finger on its wrapper, then Next (left) or Back (right) happens and the card eases back to its place', async () => {
    const { ctx, pg } = await dragApp();
    try {
      for (const [dx, step] of [[-130, 1], [130, -1]]) {
        const before = await cardParts(pg);
        const d = await drag(pg, dx, 6);
        assert(Math.sign(d.offset) === Math.sign(dx) && Math.abs(d.offset) > d.width * .04 && Math.abs(d.offset) <= d.width * .06, `the card did not lean a little for a ${dx}px drag: ${JSON.stringify(d)}`);
        assert(d.cardTransform === '', `the drag moved #card itself: ${d.cardTransform}`);
        await pg.waitForTimeout(80);
        assert(Math.abs(await areaOffset(pg)) < Math.abs(d.offset), 'the card did not start easing back at release');
        await pg.waitForTimeout(400);
        const after = await cardParts(pg);
        assert(after.index === before.index + step, `drag ${dx}: expected ${step > 0 ? 'Next' : 'Back'}, got ${before.index} -> ${after.index}`);
        assert(await areaOffset(pg) === 0 && await pg.evaluate(() => document.getElementById('card').parentElement.getAnimations().length === 0), 'the card did not come back to its place');
        await pg.waitForTimeout(600);
      }
    } finally { await ctx.close(); }
  });

  await check('dragging the card and letting go before the point: it leans, eases back, and nothing happens (also Back on the first card, with resistance from the start)', async () => {
    const { ctx, pg } = await dragApp();
    try {
      for (const dx of [-45, 45]) {
        const before = await cardParts(pg);
        const d = await drag(pg, dx, 0);
        assert(Math.sign(d.offset) === Math.sign(dx) && Math.abs(d.offset) > 4 && Math.abs(d.offset) < d.width * .06, `the card did not lean a little before the point: ${JSON.stringify(d)}`);
        await pg.waitForTimeout(450);
        assert(JSON.stringify(await cardParts(pg)) === JSON.stringify(before) && await areaOffset(pg) === 0, `an early release changed something (${dx})`);
      }
      // far past the point the card still only leans
      const far = await drag(pg, -300, 0, { release: false });
      assert(Math.abs(far.offset) <= far.width * .06, `the card ran away with the finger: ${JSON.stringify(far)}`);
      await pg.evaluate(() => document.getElementById('card').dispatchEvent(new TouchEvent('touchcancel', { bubbles: true })));
      await pg.waitForTimeout(400);
      assert(await areaOffset(pg) === 0, 'a cancelled touch left the card out of place');
      // Back with nothing behind: the first card
      await pg.evaluate(() => { state.currentIndex = 0; flipToCard(state.visibleDeck[0]); });
      await pg.waitForTimeout(700);
      const d = await drag(pg, 160, 0);
      assert(d.offset > 0 && d.offset <= d.width * .03, `Back with nothing to go back to: the card should lean half as much: ${JSON.stringify(d)}`);
      await pg.waitForTimeout(450);
      assert((await cardParts(pg)).index === 1 && await areaOffset(pg) === 0, 'Back on the first card did something or the card stayed out of place');
    } finally { await ctx.close(); }
  });

  await check('the opening card takes no swipe: dragged either way it does not move, nothing is drawn, and a tap still opens it', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => consoleErrors.push(e.message));
    try {
      await pg.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await pg.waitForSelector('#card', { state: 'visible' });
      await pg.waitForTimeout(500);
      assert(await pg.evaluate(() => state.currentIndex === -1 && !handBegun()), 'the page did not open on the opening card');
      for (const dx of [-140, 140]) {
        const d = await drag(pg, dx, 0, { ms: 200 });
        assert(d.offset === 0, `the opening card moved for a ${dx}px drag: ${JSON.stringify(d)}`);
        await pg.waitForTimeout(450);
        assert(await pg.evaluate(() => state.currentIndex === -1 && !handBegun()), `a ${dx}px swipe on the opening card did something`);
      }
      await drag(pg, 0, 0);
      await pg.waitForFunction(() => state.currentIndex === 0, null, { timeout: 4000 });
    } finally { await ctx.close(); }
  });

  await check('a downward drag, a long diagonal and the arrow down do nothing: the card does not move, nothing is skipped, no Undo anywhere', async () => {
    const { ctx, pg } = await dragApp();
    try {
      const before = await cardParts(pg);
      for (const [dx, dy] of [[0, 120], [60, 130], [-70, 130]]) {
        const d = await drag(pg, dx, dy);
        assert(d.offset === 0, `the card moved for a (${dx}, ${dy}) drag: ${JSON.stringify(d)}`);
        await pg.waitForTimeout(450);
        assert(JSON.stringify(await cardParts(pg)) === JSON.stringify(before), `a (${dx}, ${dy}) drag changed the hand`);
      }
      await pg.keyboard.press('ArrowDown');
      await pg.waitForTimeout(300);
      assert(JSON.stringify(await cardParts(pg)) === JSON.stringify(before), 'arrow down changed the hand');
      assert(await pg.evaluate(() => !document.getElementById('note').classList.contains('visible') && !document.body.textContent.includes('Undo skip')), 'an Undo note or "Undo skip" appeared');
    } finally { await ctx.close(); }
  });

  await check('a fast flick still does Next and Back, with and without moves in between', async () => {
    const { ctx, pg } = await dragApp();
    try {
      let at = (await cardParts(pg)).index;
      await drag(pg, -70, 0, { ms: 120 });
      await pg.waitForTimeout(700);
      assert((await cardParts(pg)).index === at + 1, 'a flick left did not go forward');
      at++;
      await drag(pg, 70, 0, { ms: 120 });
      await pg.waitForTimeout(700);
      assert((await cardParts(pg)).index === at - 1, 'a flick right did not go back');
      await drag(pg, -70, 0, { ms: 600 });   // the same distance, slow: not a flick, short of the point
      await pg.waitForTimeout(500);
      assert((await cardParts(pg)).index === at - 1, 'a slow short drag counted as a flick');
    } finally { await ctx.close(); }
  });

  await check('reduced motion: the card stays still under the finger, and swipes (past the point or flicks) still work', async () => {
    const { ctx, pg } = await dragApp({ reducedMotion: 'reduce' });
    try {
      let at = (await cardParts(pg)).index;
      const d = await drag(pg, -130, 0);
      assert(d.offset === 0, `the card followed the finger under reduced motion: ${JSON.stringify(d)}`);
      await pg.waitForTimeout(700);
      assert((await cardParts(pg)).index === at + 1, 'a drag past the point did not go forward');
      at++;
      await drag(pg, 70, 0, { ms: 120 });
      await pg.waitForTimeout(700);
      assert((await cardParts(pg)).index === at - 1, 'a flick right did not go back');
      await drag(pg, -40, 0);
      await pg.waitForTimeout(500);
      assert((await cardParts(pg)).index === at - 1 && await areaOffset(pg) === 0, 'a short drag did something');
    } finally { await ctx.close(); }
  });

  // ── F. Category toggle reshuffles the deck and updates the token line ──────
  // Categories live in a sheet overlay (#cat-area), opened via the #tokCats
  // token — not the legacy #catLabel, which the adaptation layer left behind
  // display:none. This split (dead old control, live new one) is exactly the
  // kind of thing the refactor is meant to clean up.
  async function openCategorySheet() {
    const catArea = page.locator('#cat-area');
    if (!(await catArea.evaluate(el => el.classList.contains('sheet-open')))) {
      await page.locator('#tokCats').click();
      await page.waitForTimeout(300);
    }
    // the sheet has an opacity/transform transition; wait it out so later
    // clicks don't race a still-animating overlay
    await catArea.evaluate(el => new Promise(res => {
      const cs = getComputedStyle(el);
      if (parseFloat(cs.opacity) >= 0.99) return res();
      const done = () => { el.removeEventListener('transitionend', done); res(); };
      el.addEventListener('transitionend', done);
      setTimeout(done, 500);
    }));
  }
  async function closeCategorySheet() {
    const catArea = page.locator('#cat-area');
    if (await catArea.evaluate(el => el.classList.contains('sheet-open'))) {
      await page.locator('#catClose').click();
      await page.waitForTimeout(300);
    }
    // Belt-and-braces: every later test needs this sheet out of the way, and
    // an overlay left open (e.g. by a click that landed a beat early) blocks
    // every click after it, so verify and force-close if it's still up.
    if (await catArea.evaluate(el => el.classList.contains('sheet-open'))) {
      await page.locator('#catClose').click({ force: true });
      await page.waitForTimeout(300);
    }
  }

  // The token now shows a computed "mood" word rather than a raw count, so
  // it doesn't necessarily change on every toggle (two selections can land
  // in the same mood band) — check the underlying state directly instead.
  // `state` is a top-level `const` in a classic script, so it's not on
  // `window` — but page.evaluate() shares that same global lexical scope,
  // so the bare identifier resolves fine.
  async function activeToggleCount() { return page.evaluate(() => state.activeToggles.size); }

  await check('tapping a chapter row switches its categories on or off and reshuffles the deck; the fold target only opens it', async () => {
    try {
      await openCategorySheet();
      // Each chapter row switches the whole chapter; its right-hand count + chevron
      // unfolds the chapter's categories in place without touching the selection.
      const row = page.locator('.chapter[data-chapter="surface"]');
      assert(await row.count() > 0, 'expected a "surface" chapter row');
      const before = await activeToggleCount();
      await row.locator('.ch-fold').click();
      await page.waitForTimeout(450);
      assert((await activeToggleCount()) === before, 'unfolding a chapter changed the selection');
      assert(await page.locator('.chapter-panel[data-chapter="surface"] .toggle-btn').count() > 0, 'unfolded chapter shows no categories');
      await row.locator('.ch-hit').click({ force: true });
      await page.waitForTimeout(300);
      const after = await activeToggleCount();
      assert(after !== before, `active category count did not change (${before})`);
      // A toggle change calls initDeck(), which resets to the "draw a card"
      // placeholder (no auto-drawn first card — see the NO INTRO note up top).
      const { index: resetIndex } = await cardParts(page);
      assert(resetIndex === 0, `deck did not reset to the draw-to-begin placeholder, currentIndex+1 was ${resetIndex}`);
      // restore for later tests
      await row.locator('.ch-hit').click({ force: true });
      await page.waitForTimeout(300);
      assert((await activeToggleCount()) === before, 'active category count did not restore');
    } finally {
      await closeCategorySheet();
    }
  });

  await check('a single category in an unfolded chapter toggles on its own, the count beside the chapter follows, and None clears everything', async () => {
    try {
      await openCategorySheet();
      const row = page.locator('.chapter[data-chapter="surface"]');
      // folds keep their state between visits to the sheet — open it only if it is shut
      if (!(await row.locator('.ch-fold').evaluate(el => el.classList.contains('open')))) {
        await row.locator('.ch-fold').click();
        await page.waitForTimeout(450);
      }
      const cat = page.locator('.chapter-panel[data-chapter="surface"] .toggle-btn:visible').first();
      const was = await cat.evaluate(el => el.classList.contains('on'));
      const metal = () => row.locator('.ch-ct').textContent();   // how many of the chapter's categories are on
      const ctBefore = await metal();
      await cat.click();
      await page.waitForTimeout(300);
      assert((await cat.evaluate(el => el.classList.contains('on'))) !== was, 'category did not toggle');
      assert((await metal()) !== ctBefore, 'the count beside the chapter did not follow the category');
      await cat.click(); await page.waitForTimeout(300);
      assert((await metal()) === ctBefore, 'the count beside the chapter did not restore');
      const keep = await page.evaluate(() => ({ t: [...state.activeToggles], p: state.activePreset }));
      await page.locator('#deselectAll').click();
      await page.waitForTimeout(300);
      assert((await activeToggleCount()) === 0, 'None did not clear every category');
      await page.evaluate(k => { applyPreset(k.p); state.activeToggles = new Set(k.t); document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === k.p)); applyToggleUI(); initDeck(); }, keep);
    } finally {
      await closeCategorySheet();
    }
  });

  await check('the deck reads "Custom" when the selection leaves the preset, undoing the edit brings the preset back, None is Custom, and picking a preset names it', async () => {
    try {
      await openCategorySheet();
      const token = () => page.locator('#valCats').textContent().then(s => s.trim());
      await page.locator('.mode-btn[data-mode="balanced"]').click();
      await page.waitForTimeout(300);
      assert((await token()) === 'Balanced', 'Balanced did not name the deck');
      await page.evaluate(() => document.querySelector('.chapter[data-chapter="surface"] .ch-fold')?.classList.contains('open') ||
        document.querySelector('.chapter[data-chapter="surface"] .ch-fold').click());
      await page.waitForTimeout(450);
      const cat = page.locator('.chapter-panel[data-chapter="surface"] .toggle-btn:visible').first();
      await cat.click(); await page.waitForTimeout(300);
      assert((await token()) === 'Custom', 'one category tap did not make the deck Custom');
      assert((await page.locator('.mode-btn.active').count()) === 0, 'a preset stayed highlighted while Custom');
      await cat.click(); await page.waitForTimeout(300);
      assert((await token()) === 'Balanced', 'undoing the tap did not bring Balanced back');
      assert(await page.locator('.mode-btn[data-mode="balanced"]').evaluate(el => el.classList.contains('active')), 'Balanced not highlighted again');
      await page.locator('#deselectAll').click(); await page.waitForTimeout(300);
      assert((await token()) === 'Custom', 'None did not make the deck Custom');
      await page.locator('.mode-btn[data-mode="friends"]').click(); await page.waitForTimeout(300);
      assert((await token()) === 'Friends', 'picking Friends did not name the deck');
      await page.locator('.mode-btn[data-mode="balanced"]').click(); await page.waitForTimeout(300);
    } finally {
      await closeCategorySheet();
    }
  });

  await check('After Dark keeps the preset (Partner + Flesh stays Partner, Balanced + Flesh stays Balanced); Us: Intimate in Balanced and any other category still make it Custom', async () => {
    try {
      await openCategorySheet();
      const token = () => page.locator('#valCats').textContent().then(s => s.trim());
      // the same path a category button takes: toggle, then re-read the preset
      const toggle = lvl => page.evaluate(l => {
        state.activeToggles[state.activeToggles.has(l) ? 'delete' : 'add'](l);
        syncActivePreset(); applyToggleUI(); initDeck();
      }, lvl);
      const pick = async mode => { await page.locator(`.mode-btn[data-mode="${mode}"]`).click(); await page.waitForTimeout(300); };
      await pick('partner');
      await page.evaluate(() => openAfterDark());
      await toggle('flesh');
      assert((await token()) === 'Partner', `Partner + Flesh read "${await token()}"`);
      assert(await page.locator('.mode-btn[data-mode="partner"]').evaluate(el => el.classList.contains('active')), 'Partner lost its active button');
      await toggle('flesh');
      assert((await token()) === 'Partner', 'removing Flesh again lost Partner');
      await toggle('usintimate');
      assert((await token()) === 'Partner', `Partner + Us: Intimate read "${await token()}"`);
      await toggle('usintimate');
      await pick('balanced');
      await page.evaluate(() => openAfterDark());
      await toggle('flesh');
      assert((await token()) === 'Balanced', `Balanced + Flesh read "${await token()}"`);
      await toggle('usintimate');
      assert((await token()) === 'Custom', `Balanced + Us: Intimate read "${await token()}"`);
      await toggle('usintimate');
      assert((await token()) === 'Balanced', 'removing Us: Intimate did not bring Balanced back');
      await toggle('culture');
      assert((await token()) === 'Custom', 'Balanced without Culture did not read Custom');
      await pick('balanced');
    } finally {
      await closeCategorySheet();
    }
  });

  await check('the None control turns into All once nothing is on, and All switches on every category the limits allow (After Dark included, Coworkers stays within its limits)', async () => {
    try {
      await openCategorySheet();
      const label = () => page.locator('#deselectAll').textContent().then(s => s.trim());
      const click = async () => { await page.locator('#deselectAll').click(); await page.waitForTimeout(300); };
      const shownCats = () => page.evaluate(() => [...document.querySelectorAll('.toggle-btn')]
        .filter(b => b.dataset.level && b.style.display !== 'none' && !OPT_IN_ONLY.includes(b.dataset.level)).map(b => b.dataset.level));
      const onCats = () => page.evaluate(() => [...state.activeToggles]);
      await page.locator('.mode-btn[data-mode="balanced"]').click(); await page.waitForTimeout(300);
      assert((await label()) === 'None', 'label was not None while categories are on');
      await click();
      assert((await label()) === 'All' && (await onCats()).length === 0, 'None did not clear everything and read All');
      await click();
      assert((await label()) === 'None', 'All did not flip the label back to None');
      const shown = await shownCats(), on = await onCats();
      assert(shown.every(l => on.includes(l)), 'All left a shown category off');
      assert(await page.evaluate(() => SAFE_BLOCKED_LEVELS.some(l => state.activeToggles.has(l))), 'All did not switch After Dark categories on');
      assert((await page.locator('#subtitle').textContent()).trim() === 'Off script.', 'All did not leave the deck Custom');
      // switching the last category off by hand also reads All
      await page.evaluate(() => { state.activeToggles.clear(); applyToggleUI(); });
      assert((await label()) === 'All', 'an empty selection did not read All');
      await page.locator('.mode-btn[data-mode="work"]').click(); await page.waitForTimeout(300);
      await click(); await click();
      const workOn = await onCats();
      assert(workOn.length > 0 && !workOn.includes('deep') && !(await page.evaluate(() => SAFE_BLOCKED_LEVELS.some(l => state.activeToggles.has(l)))), 'All in Coworkers went past its limits');
      assert(await page.evaluate(() => state.safeMode), 'All in Coworkers opened After Dark');
      await page.locator('.mode-btn[data-mode="balanced"]').click(); await page.waitForTimeout(300);
    } finally {
      await closeCategorySheet();
    }
  });

  await check('presets limit the sheet: Coworkers hides Into the Deep and After Dark, Family hides After Dark, Custom keeps the limits and reads "Off script.", Open all opens the shown chapters', async () => {
    try {
      await openCategorySheet();
      const shown = ch => page.locator(`.chapter-group[data-group="${ch}"]`).evaluate(el => getComputedStyle(el).display !== 'none' && !el.classList.contains('ch-hidden'));
      const subtitle = () => page.locator('#subtitle').textContent().then(s => s.trim());
      const visibleCats = () => page.evaluate(() => [...document.querySelectorAll('.toggle-btn')].filter(b => b.style.display !== 'none').map(b => b.dataset.level));
      await page.locator('.mode-btn[data-mode="work"]').click(); await page.waitForTimeout(300);
      assert(!(await shown('deeper')) && !(await shown('afterdark')), 'Coworkers still shows Into the Deep or After Dark');
      assert((await shown('surface')) && (await shown('warmup')), 'Coworkers lost a chapter it can reach');
      assert(await shown('aboutus'), 'Coworkers should show the Between Us chapter for Us: Colleagues');
      assert((await subtitle()) === 'Professional, mostly.', 'Coworkers subtitle missing');
      const allowedOff = await page.evaluate(() => PRESETS.work.available.filter(l => DECK_LEVELS.has(l) && !SAFE_BLOCKED_LEVELS.includes(l) && document.querySelector(`.toggle-btn[data-level="${l}"]`)));
      const vis = await visibleCats();
      assert(allowedOff.length > 0 && allowedOff.every(l => vis.includes(l)), 'allowed-but-off categories are not shown');
      assert(!vis.includes('deep') && !vis.includes('carnal'), 'a category outside Coworkers is shown');
      // one change: the deck is Custom, the limits stay, the preset's tagline gives way
      const row = page.locator('.chapter[data-chapter="surface"]');
      // scrolled to the middle first: the settings at the foot of the sheet can sit over the row, as for a player who scrolls
      await row.evaluate(el => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
      await row.locator('.ch-hit').click(); await page.waitForTimeout(300);
      assert((await page.locator('#valCats').textContent()).trim() === 'Custom', 'a change from Coworkers did not make the deck Custom');
      assert((await subtitle()) === 'Off script.', `Custom subtitle was "${await subtitle()}"`);
      assert(!(await shown('deeper')) && !(await shown('afterdark')), 'going Custom lifted the Coworkers limits');
      assert(!(await visibleCats()).includes('deep'), 'a chapter tap unhid a locked category');
      await row.locator('.ch-hit').click({ force: true }); await page.waitForTimeout(300);
      assert((await subtitle()) === 'Professional, mostly.', 'undoing the change did not bring the Coworkers subtitle back');
      // Open all / Close all
      const folds = () => page.evaluate(() => [...document.querySelectorAll('.chapter-group:not(.ch-hidden):not(.chapter-group--fixed) .chapter .ch-fold')].map(f => f.classList.contains('open')));
      const foldAll = page.locator('#foldAll');
      if ((await foldAll.textContent()) === 'Close all') { await foldAll.click(); await page.waitForTimeout(450); }
      assert((await foldAll.textContent()) === 'Open all', 'fold control should offer Open all');
      await foldAll.click(); await page.waitForTimeout(450);
      const opened = await folds();
      assert(opened.length === 4 && opened.every(Boolean), `Open all left shown chapters shut: ${opened}`);
      assert((await page.locator('.chapter-group[data-group="deeper"] .chapter-panel.open').count()) === 0, 'Open all opened a hidden chapter');
      assert((await foldAll.textContent()) === 'Close all', 'control should read Close all once everything is open');
      await foldAll.click(); await page.waitForTimeout(450);
      assert((await folds()).every(o => !o), 'Close all left a chapter open');
      await page.locator('.mode-btn[data-mode="family_p"]').click(); await page.waitForTimeout(300);
      assert(!(await shown('afterdark')) && (await shown('deeper')), 'Family should hide only After Dark');
      await page.locator('.mode-btn[data-mode="open"]').click(); await page.waitForTimeout(300);
      assert(await shown('deeper'), 'Everything lost Into the Deep');
    } finally {
      await page.locator('.mode-btn[data-mode="balanced"]').click(); await page.waitForTimeout(300);
      await closeCategorySheet();
    }
  });

  // ── G. Draw-three picker ─────────────────────────────────────────────────
  await check('draw-three picker opens instantly on toggle and choosing an option advances to it', async () => {
    await closeCategorySheet(); // idempotent — guards against a sheet left open by a prior step
    // Three waits for the first card of a hand: draw one, then turn it on
    // (turning pick mode on then draws the three options itself)
    await drawFirstIfNeeded(page);
    await toggleThree(page);
    await page.waitForTimeout(400);
    const picker = page.locator('#cardPicker');
    assert(await picker.evaluate(el => el.classList.contains('open')), 'picker did not open');
    const opts = page.locator('#pickerOptions .pick-opt');
    const n = await opts.count();
    assert(n >= 2, `expected >=2 pick options, got ${n}`);
    const chosenText = await opts.nth(0).locator('.pick-opt-q').textContent();
    await opts.nth(0).click();
    await page.waitForTimeout(300);
    assert(!(await picker.evaluate(el => el.classList.contains('open'))), 'picker did not close');
    const q = await questionText(page);
    assert(q === chosenText.trim(), `card did not flip to chosen option (${q} vs ${chosenText})`);
    await toggleThree(page); // turn pick mode back off
    await page.waitForTimeout(300);
  });

  // ── H. Drawer overlay click closes the drawer ───────────────────────────
  await check('menu drawer opens on btn-menu and closes on overlay click', async () => {
    await closeCategorySheet();
    await page.locator('#btn-menu').click();
    await page.waitForTimeout(300);
    const drawer = page.locator('#menuDrawer');
    assert(await drawer.evaluate(el => el.classList.contains('open')), 'menu drawer did not open');
    // #overlay spans the full viewport, so a default center-point click can
    // land on drawer content instead of exposed backdrop once the drawer
    // has enough rows to reach the middle of the screen — pinned to the
    // top-left corner instead, which stays clear of the drawer regardless
    // of how tall its content grows.
    await page.locator('#overlay').click({ force: true, position: { x: 10, y: 10 } });
    await page.waitForTimeout(300);
    assert(!(await drawer.evaluate(el => el.classList.contains('open'))), 'menu drawer did not close on overlay click');
  });

  // ── I. After Dark toggle ─────────────────────────────────────────────────
  // #afterDarkToggle itself is legacy now (kept only so the old preset /
  // hard-safe-mode logic still has something to read — its row is
  // permanently display:none, see .cat-topbar--legacy). The real, current
  // entry point is the "After Dark" chapter row in the sheet.
  await check('the After Dark chapter row adds adult categories to the active set', async () => {
    const legacyBtn = page.locator('#afterDarkToggle');
    if (await legacyBtn.evaluate(el => el.style.display === 'none')) {
      console.log('  \x1b[33m·\x1b[0m (hard-locked in this profile — skipped, counted as pass)');
      return;
    }
    try {
      await openCategorySheet();
      const bucket = page.locator('.chapter[data-chapter="afterdark"]');
      assert(await bucket.count() > 0, 'expected an "afterdark" chapter row');
      const before = await activeToggleCount();
      await bucket.locator('.ch-hit').click({ force: true });
      await page.waitForTimeout(300);
      const after = await activeToggleCount();
      assert(after !== before, `active category count did not change after toggling After Dark (${before})`);
      await bucket.locator('.ch-hit').click({ force: true }); // restore
      await page.waitForTimeout(300);
      assert((await activeToggleCount()) === before, 'active category count did not restore');
    } finally {
      await closeCategorySheet();
    }
  });

  // After Dark categories you switched on stay on when you pick another preset.
  await check('After Dark categories you had on carry over to the next preset; the ones you left off stay off', async () => {
    if (await page.evaluate(() => window.SPICE_MODE || MASTER_SAFE || WORKPLACE_MODE)) {
      console.log('  \x1b[33m·\x1b[0m (After Dark is not player-controlled in this profile — skipped, counted as pass)');
      return;
    }
    const AD = ['usintimate', 'flesh', 'carnal', 'bare', 'kinks'];
    const adOn = () => page.evaluate(levels => levels.filter(l => state.activeToggles.has(l)), AD);
    const pick = async mode => { await page.locator(`.mode-btn[data-mode="${mode}"]`).click(); await page.waitForTimeout(300); };
    const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    try {
      await openCategorySheet();
      await pick('balanced'); await pick('partner');
      assert((await adOn()).length === 0, 'opening a preset switched an After Dark category on by itself');
      await page.locator('.chapter[data-chapter="afterdark"] .ch-hit').click({ force: true });
      await page.waitForTimeout(300);
      assert(same(await adOn(), AD), 'the After Dark chapter did not switch all five on in Partner');
      await pick('latenight');
      assert(same(await adOn(), AD), `Late Night lost After Dark categories: ${await adOn()}`);
      // only Flesh on, then Dating (which offers Flesh, Carnal and Bare)
      await pick('partner');
      await page.evaluate(levels => { levels.forEach(l => state.activeToggles.delete(l)); state.activeToggles.add('flesh'); }, AD);
      await pick('dating');
      assert(same(await adOn(), ['flesh']), `Dating should keep only Flesh, got: ${await adOn()}`);
      // New people hides After Dark; coming back to Partner restores what was on
      await pick('newpeople');
      assert((await adOn()).length === 0, 'New people kept an After Dark category on');
      await pick('partner');
      assert(same(await adOn(), ['flesh']), `Partner after New people should bring Flesh back, got: ${await adOn()}`);
      // nothing on: a preset switch leaves them all off
      await page.evaluate(levels => { levels.forEach(l => state.activeToggles.delete(l)); applyToggleUI(); }, AD);
      await pick('latenight');
      assert((await adOn()).length === 0, `Late Night switched After Dark on although none was: ${await adOn()}`);
    } finally {
      await pick('balanced');
      await closeCategorySheet();
    }
  });

  // ── J. Fullscreen party tap zones ────────────────────────────────────────
  await check('fullscreen party mode: enter, tap zones move the deck, exit', async () => {
    await closeCategorySheet();
    await drawFirstIfNeeded(page);   // Spotlight waits for the first card of a hand
    await page.locator('#btnParty').click();
    await page.waitForTimeout(300);
    const overlay = page.locator('#partyOverlay');
    assert(await overlay.evaluate(el => el.classList.contains('open')), 'party overlay did not open');
    const before = await cardParts(page);
    const countBefore = await page.locator('#party-count').textContent();
    await page.locator('#partyOverlay .party-card').click();
    await page.waitForTimeout(300);
    const after = await cardParts(page);
    assert(after.index === before.index + 1, `party tap did not advance: ${before.index} -> ${after.index}`);
    const countAfter = await page.locator('#party-count').textContent();
    assert(countAfter !== countBefore, `#party-count did not update on advance: "${countBefore}" -> "${countAfter}"`);
    await page.locator('#partyExit').click();
    await page.waitForTimeout(300);
    assert(!(await overlay.evaluate(el => el.classList.contains('open'))), 'party overlay did not close');
  });

  // ── J2. Spotlight mirrors the main screen: star lights, Twist keeps its icon and key hint ──
  await check('Spotlight: tapping the star lights #partyStar; Twist and Three buttons keep their icon and show their state, no key legends', async () => {
    await closeCategorySheet();
    await drawFirstIfNeeded(page);
    await page.locator('#btnParty').click();
    await page.waitForTimeout(300);
    const starOn = () => page.evaluate(() => document.getElementById('partyStar').classList.contains('on'));
    const was = await starOn();
    await page.locator('#partyStar').click();
    await page.waitForTimeout(200);
    assert((await starOn()) === !was, 'tapping the star in Spotlight did not toggle #partyStar');
    assert((await page.evaluate(() => document.getElementById('cardStar').classList.contains('active'))) === !was, '#cardStar out of step with #partyStar');
    await page.locator('#partyStar').click();   // put it back
    await page.waitForTimeout(150);
    assert((await starOn()) === was, 'star did not toggle back');
    await page.locator('#partyBtnTwist').click();
    await page.waitForTimeout(200);
    const tw = await page.evaluate(() => ({ line: document.getElementById('party-number').textContent.trim().length > 0, on: document.getElementById('partyBtnTwist').classList.contains('on'),
      icons: ['partyBtnTwist', 'partyPick'].every(id => !!document.querySelector(`#${id} svg`)), keys: document.querySelectorAll('.party-key').length }));
    assert(tw.line && tw.on && tw.icons && tw.keys === 0, 'Spotlight shows the Twist line and its on state, and both buttons keep their icon and show no key legend: ' + JSON.stringify(tw));
    await page.locator('#partyBtnTwist').click();
    await page.locator('#partyExit').click();
    await page.waitForTimeout(300);
  });

  // ── K. End of hand: Intermezzo, a tap on the card turns it to the list and back, one tap on Next hand continues ──
  const imAtEnd = async () => await page.evaluate(() => document.body.classList.contains('showing-hand-summary'));
  const imSide = async () => await page.evaluate(() => state.handSide);
  const imWaitSide = async (side) => { await page.waitForFunction(s => state.handSide === s, side, { timeout: 3000 }); await page.waitForTimeout(1000); };   // the turn takes 0.9s, face swaps at 450ms
  const imNextHand = async () => { await page.locator('#btn-next').click(); await page.waitForTimeout(400); };
  // A tap: press and release, then the click a tap leaves behind.
  const imTap = async (selector) => {
    await page.evaluate(sel => document.querySelector(sel).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), selector);
    await page.waitForTimeout(80);
    await page.evaluate(sel => {
      const el = document.querySelector(sel);
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }, selector);
    await page.waitForTimeout(1000);   // the turn takes 0.9s
  };
  const imBtn = async () => (await page.locator('#btn-next').textContent()).trim();

  await check('end of hand: the card shows its back with the pause mark and INTERMEZZO; the old summary is gone; Next hand', async () => {
    // Run the current hand out to its end (tap through, waiting out the
    // 175ms flip animation each time so we don't race the DOM update),
    // then the end message and its fade before showHandSummary().
    for (let i = 0; i < 20 && !(await page.evaluate(() => state.currentIndex >= state.visibleDeck.length)); i++) {
      await page.locator('#card').click();
      await page.waitForTimeout(300);
    }
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 }).catch(() => {});   // the message, then the turn
    await page.waitForTimeout(600);
    assert(await imAtEnd(), `did not reach the end of the hand after 20 taps (${await questionText(page)})`);
    assert((await imSide()) === 'intermezzo', `end of hand did not open on Intermezzo: ${await imSide()}`);
    assert(await page.locator('#card-wrap').isVisible(), 'card-wrap disappeared at the end of the hand');
    assert(await page.locator('#btnSave').isVisible(), 'Save did not appear in Spotlight\'s place');
    assert(!(await page.locator('#btnParty').isVisible()), 'Spotlight stayed visible at the end of the hand');
    assert(!(await page.locator('#btnChange').count()) && !(await page.locator('#handActionsRow').count()), 'Change or the old end-of-hand row is still in the page');
    const cls = await page.locator('#card').evaluate(el => [...el.classList]);
    assert(cls.includes('is-start') && cls.includes('is-intermezzo') && !cls.includes('is-hand-list'), `card classes at Intermezzo: ${cls}`);
    assert(await page.locator('#card .cb-fermata').isVisible(), 'the pause mark is not visible on the back');
    assert(await page.locator('#card .cb-caption').isVisible(), 'the INTERMEZZO word is not visible');
    assert((await page.locator('#card .cb-caption').evaluate(el => getComputedStyle(el).textTransform)) === 'uppercase', 'the caption is not in capitals');
    assert(!(await page.locator('#card .cb-mark:not(.cb-fermata)').first().isVisible()), 'the start logo shows on the Intermezzo back');
    const bodyText = await page.locator('body').innerText();
    assert(!/set is finished|You began at|cards? you starred/i.test(bodyText), 'old end-of-hand summary text is still on screen');
    assert(await page.locator('#card .es-chip, #card .hs-wrap').count() === 0, 'old summary markup is still in the card');
    // the diamond takes the last drawn card's category colour (lifted for legibility)
    const want = await page.evaluate(() => {
      const last = state.visibleDeck[state.visibleDeck.length - 1];
      return labelColor(levelColor(last.level)).toLowerCase();
    });
    const got = await page.evaluate(() => document.body.style.getPropertyValue('--im-color').trim().toLowerCase());
    assert(got === want, `--im-color ${got} is not the last card's category colour ${want}`);
    assert((await imBtn()) === 'Next hand', `button reads "${await imBtn()}"`);
    assert((await page.locator('#endHint').textContent()).trim() === 'Next hand', 'the end hint does not follow the button');
  });

  await check('end of hand: a tap on the card turns it to the list (stars, no title, no corner star) and a tap on the card again turns it back; the button reads Next hand on both sides', async () => {
    await imTap('#card');
    assert((await imSide()) === 'list', `a tap on the card did not flip to the list: ${await imSide()}`);
    assert((await imBtn()) === 'Next hand', `button reads "${await imBtn()}" on the list side`);
    const info = await page.evaluate(() => ({
      rows: document.querySelectorAll('#card-question .hd-row').length, n: state.visibleDeck.length,
      texts: [...document.querySelectorAll('#card-question .hd-q')].map(e => e.textContent),
      qs: state.visibleDeck.map(c => c.question),
      level: document.getElementById('card-level').textContent,
      cls: [...document.getElementById('card').classList],
    }));
    assert(info.rows === info.n && info.n > 0, `list has ${info.rows} rows for a hand of ${info.n}`);
    assert(JSON.stringify(info.texts) === JSON.stringify(info.qs), 'list rows are not this hand\'s questions in order');
    assert(info.level === '' && info.cls.includes('is-hand-list') && !info.cls.includes('is-start'), `list side state wrong: ${JSON.stringify(info)}`);
    assert(!(await page.locator('#cardStar').isVisible()), 'the card\'s corner star shows on the list side');
    assert(await page.locator('#card .hd-star').first().isVisible(), 'row stars are not visible');
    // a tap on the list turns the card back to Intermezzo, and the hand does not move
    await page.locator('#card .hd-q').first().click();
    await page.waitForTimeout(1000);
    assert((await imSide()) === 'intermezzo', 'a tap on the list did not turn the card back to Intermezzo');
    assert((await imBtn()) === 'Next hand', `button reads "${await imBtn()}" on Intermezzo again`);
    assert(await page.evaluate(() => state.currentIndex === state.visibleDeck.length), 'the turn moved the hand');
    await imTap('#card');
    assert((await imSide()) === 'list', 'could not turn to the list again');
  });

  await check('card back: the Intermezzo back is the Eye or one of its two drawings, and the turn to the list and back keeps it', async () => {
    const read = () => page.evaluate(() => {
      const el = document.getElementById('card');
      const visible = sel => { const n = el.querySelector(sel); return !!n && getComputedStyle(n).display !== 'none'; };
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
      return {
        pick: el.dataset.imBack, circles: visible('.cb-circles'), ornament: visible('.cb-ornament'), drawn: el.querySelectorAll('.cb-ornament svg').length,
        ornamentName: el.querySelector('.cb-ornament .cb-fill')?.dataset.back, dup: ids.filter((id, i) => ids.indexOf(id) !== i),
      };
    });
    const startedOnList = (await imSide()) === 'list';
    if (startedOnList) await imTap('#card');
    assert((await imSide()) === 'intermezzo', 'could not turn back to Intermezzo');
    const first = await read();
    assert(['eye', 'turnByTurn', 'bookmatched'].includes(first.pick), `Intermezzo back "${first.pick}" is not one of the three`);
    if (first.pick === 'eye') assert(first.circles && !first.ornament, `the Eye is not the only one shown: ${JSON.stringify(first)}`);
    else assert(!first.circles && first.ornament && first.ornamentName === first.pick && first.drawn === 2, `the drawing is not shown: ${JSON.stringify(first)}`);
    assert(first.dup.length === 0, `repeated ids: ${first.dup}`);
    await imTap('#card');
    assert((await imSide()) === 'list', 'could not turn to the list');
    await imTap('#card');
    assert((await imSide()) === 'intermezzo', 'could not turn back again');
    assert(JSON.stringify(await read()) === JSON.stringify(first), 'the Intermezzo back changed when flipping to the list and back');
    if (startedOnList) await imTap('#card');   // leave the card on the side the next check expects
  });

  await check('hand list: a row star toggles the same favourite the card star uses; the list scrolls; scrolling does not move the hand', async () => {
    const q0 = await page.evaluate(() => state.visibleDeck[0].question);
    const was = await page.evaluate(q => state.favourites.some(f => f.question === q), q0);
    await page.locator('#card .hd-star').first().click();
    await page.waitForTimeout(150);
    const now = await page.evaluate(q => ({ fav: state.favourites.some(f => f.question === q), starred: state.handStarred.has(cardByWording(q).id), on: document.querySelector('#card .hd-star').classList.contains('on'), side: state.handSide, idx: state.currentIndex }), q0);
    assert(now.fav === !was && now.on === !was, `star did not toggle the favourite: ${JSON.stringify(now)}`);
    assert(now.side === 'list' && now.idx === await page.evaluate(() => state.visibleDeck.length), 'tapping a star moved the hand or flipped the card');
    await page.locator('#card .hd-star').first().click();
    await page.waitForTimeout(150);
    assert(await page.evaluate(q => state.favourites.some(f => f.question === q), q0) === was, 'second tap did not undo the star');
    // the star on the list and the card's own star share one store
    await page.evaluate(() => { state.currentIndex = 0; });   // (state only) the card star acts on the card at the index
    await page.evaluate(() => toggleFavourite());
    assert(await page.locator('#card .hd-star').first().evaluate(el => el.classList.contains('on')) === !was, 'the card star did not show on the list star');
    await page.evaluate(() => { toggleFavourite(); state.currentIndex = state.visibleDeck.length; });
    // scrolling: give the list more rows than fit, scroll it, nothing else moves
    const sc = await page.evaluate(() => { const l = document.querySelector('#card .hd-list'); return { over: l.scrollHeight - l.clientHeight, h: l.clientHeight }; });
    if (sc.over > 4) {
      await page.evaluate(() => { document.querySelector('#card .hd-list').scrollTop = 40; });
      assert((await imSide()) === 'list', 'scrolling moved the card');
    }
  });

  await check('end of hand: Back on the list side (button, arrow key, swipe right) turns to Intermezzo; on Intermezzo it goes back a card as before', async () => {
    await goBack(page); await imWaitSide('intermezzo');
    assert(await page.locator('#card').evaluate(el => el.classList.contains('is-start') && !el.classList.contains('is-hand-list')), 'not back on the Intermezzo card');
    assert((await imBtn()) === 'Next hand', 'button does not read "Next hand" on Intermezzo');
    await page.locator('#card').click(); await page.waitForTimeout(1000);   // a tap on the card flips as well (0.9s turn)
    assert((await imSide()) === 'list', 'a tap on the card did not flip to the list');
    await page.keyboard.press('ArrowLeft'); await imWaitSide('intermezzo');
    await imTap('#card'); assert((await imSide()) === 'list', 'could not flip again');
    // swipe right on the card
    await page.evaluate(() => {
      const c = document.getElementById('card');
      const mk = (type, x) => c.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [new Touch({ identifier: 1, target: c, clientX: x, clientY: 300 })], changedTouches: [new Touch({ identifier: 1, target: c, clientX: x, clientY: 300 })] }));
      mk('touchstart', 80); mk('touchend', 220);
    });
    await imWaitSide('intermezzo');
    // Intermezzo: Back is the old Back — the last card of the hand
    const n = await page.evaluate(() => state.visibleDeck.length);
    await goBack(page);
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => ({ side: state.handSide, idx: state.currentIndex, back: document.getElementById('card').classList.contains('is-start'), body: document.body.classList.contains('showing-hand-summary') }));
    assert(st.side === null && st.idx === n - 1 && !st.back && !st.body, `Back from Intermezzo: ${JSON.stringify(st)}`);
    // and forward again to the end of the hand
    await page.locator('#card').click();
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 }).catch(() => {});   // message, then the turn
    await page.waitForTimeout(400);
    assert((await imSide()) === 'intermezzo', 'did not come back to Intermezzo after stepping forward');
  });

  await check('end of hand: Save gives ONE file (name, readable list, state at the end); Open a list restores the whole evening and adds it to Saved; the old plain list and the old state file still open', async () => {
    const fsp = await import('node:fs/promises');
    const files = [];
    const onDl = d => files.push(d);
    page.on('download', onDl);
    await page.locator('#btnSave').click();
    await page.waitForTimeout(1500);
    page.off('download', onDl);
    const names = files.map(f => f.suggestedFilename());
    assert(files.length === 1 && /^between-us-\d{4}-\d{2}-\d{2}\.txt$/.test(names[0]), `Save gave ${files.length} files: ${names}`);
    const text = await fsp.readFile(await files[0].path(), 'utf8');
    const live = await page.evaluate(() => ({ q: state.visibleDeck.map(c => c.question), ids: state.visibleDeck.map(c => c.id), log: state.sessionLog.map(c => c.question), name: eveningName() }));
    assert(text.split('\n')[0] === live.name, `the first line should be the evening's name "${live.name}", got "${text.split('\n')[0]}"`);
    const mark = text.indexOf('you can ignore everything below this line');
    assert(mark > 0 && live.log.every(q => text.indexOf(q) > -1 && text.indexOf(q) < mark), 'the readable list is not above the state block');
    const json = JSON.parse(text.slice(text.indexOf('{', mark)));
    assert(json.format === 'between-us-state' && json.version === 2 && JSON.stringify(json.data.deckIds) === JSON.stringify(live.ids) && json.data.deckQuestions === undefined, 'the state block does not hold this hand');
    assert(json.data.position === live.q.length - 1, `state position ${json.data.position} (at the end of a hand it is the last card)`);
    // wreck the live state, then open the file
    await page.evaluate(() => { localStorage.removeItem('bu-sessions'); setActiveSessionId(''); document.getElementById('d-reshuffle').click(); });
    await page.waitForTimeout(500);
    const openFile = async path => {
      await page.locator('#btn-menu').click(); await page.locator('#d-played').click(); await page.waitForTimeout(700);
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#btnImport').click()]);
      await chooser.setFiles(path); await page.waitForTimeout(800);
    };
    await openFile(await files[0].path());
    const back = await page.evaluate(() => ({ q: state.visibleDeck.map(c => c.question), idx: state.currentIndex, log: state.sessionLog.map(c => c.question), saved: getStoredSessions().map(s => s.name), active: getStoredSessions().find(s => s.id === state.activeSessionId)?.name }));
    assert(JSON.stringify(back.q) === JSON.stringify(live.q) && back.idx === live.q.length - 1, `opening the file did not restore the hand: idx ${back.idx}`);
    assert(JSON.stringify(back.log) === JSON.stringify(live.log), 'opening the file did not restore the drawn list');
    assert(back.saved.length === 1 && back.saved[0] === live.name && back.active === live.name, `Saved after opening: ${JSON.stringify(back)}`);
    await page.evaluate(() => { localStorage.removeItem('bu-sessions'); setActiveSessionId(''); closeAllDrawers(); });
    // an old state file (JSON) still restores the state, and adds nothing to Saved
    const jsonPath = (await import('node:os')).tmpdir() + '/bu-old-state.json';
    await fsp.writeFile(jsonPath, JSON.stringify({ format: 'between-us-state', version: 1, data: json.data }));
    await page.evaluate(() => { document.getElementById('d-reshuffle').click(); });
    await page.waitForTimeout(500);
    await openFile(jsonPath);
    const old = await page.evaluate(() => ({ q: state.visibleDeck.map(c => c.question), saved: getStoredSessions().length }));
    assert(JSON.stringify(old.q) === JSON.stringify(live.q) && old.saved === 0, `old state file: ${JSON.stringify({ same: JSON.stringify(old.q) === JSON.stringify(live.q), saved: old.saved })}`);
    // an old plain list (.txt) still restores the list
    const txtPath = (await import('node:os')).tmpdir() + '/bu-old-list.txt';
    await fsp.writeFile(txtPath, `Between Us — 1/1/2026\n${'─'.repeat(40)}\n\n${live.log.map((q, i) => `${i + 1}. [Culture]\n   ${q}`).join('\n\n')}`);
    await page.evaluate(() => { window.__logKeep = { log: state.sessionLog, from: state.seenFrom, logged: state.loggedQuestions }; state.sessionLog = []; });
    await openFile(txtPath);
    assert(await page.evaluate(n => state.sessionLog.length === n, live.log.length), 'the old plain list loaded the wrong list');
    // put the history back as it was: the import replaces it, and later checks count on the real one
    await page.evaluate(() => { const k = window.__logKeep; state.sessionLog = k.log; state.seenFrom = k.from; state.loggedQuestions = k.logged; renderLog(); closeAllDrawers(); });
    // back to the end of the hand for the next check
    await page.evaluate(() => { state.currentIndex = state.visibleDeck.length; showHandSummary(); });
    await page.waitForTimeout(300);
  });

  await check('end of hand: one tap on Next hand on the list side starts a fresh hand (card face back, flip state cleared)', async () => {
    await imTap('#card'); assert((await imSide()) === 'list', 'not on the list side');
    await page.locator('#btn-next').click();
    await waitForCardIndex(page, 1);
    const { index, total } = await cardParts(page);
    assert(index === 1 && total > 0, `the tap did not start a fresh hand, got ${index}/${total}`);
    await page.waitForTimeout(600);
    const st = await page.evaluate(() => ({ side: state.handSide, body: document.body.className, cls: [...document.getElementById('card').classList], par: [...document.getElementById('partyOverlay').classList] }));
    assert(st.side === null && !/showing-hand-summary|hand-side-list/.test(st.body) && !st.cls.some(c => /^is-(start|intermezzo|hand-list)$/.test(c)) && !st.par.some(c => /^is-(hand|intermezzo)/.test(c)), `end-of-hand state left behind: ${JSON.stringify(st)}`);
    assert((await imBtn()) !== 'Next hand', 'button still in end-of-hand mode');
  });

  await check('end of hand: one tap on Next hand at Intermezzo skips the list and starts a fresh hand, with no flip first; a tap on the card flips instead; a tap on the card while the end message is up does nothing', async () => {
    for (const sel of ['#btn-next']) {
      await page.evaluate(() => { state.currentIndex = state.visibleDeck.length; showHandSummary(); });
      await page.waitForTimeout(400);
      assert((await imSide()) === 'intermezzo', 'not on Intermezzo');
      const seen = await page.evaluate(() => { window.__sides = []; const o = flipHandList; window.flipHandList = function () { window.__sides.push('flip'); return o.apply(this, arguments); }; return true; });
      await page.locator(sel).click();
      await waitForCardIndex(page, 1);
      const st = await page.evaluate(() => { const r = { side: state.handSide, flips: window.__sides.length, idx: state.currentIndex }; return r; });
      await page.evaluate(() => { delete window.flipHandList; });
      assert(st.side === null && st.flips === 0 && st.idx === 0, `a tap on ${sel} at Intermezzo: ${JSON.stringify(st)}`);
      await page.waitForTimeout(400);
    }
    await page.evaluate(() => { state.currentIndex = state.visibleDeck.length; showHandSummary(); });
    await page.waitForTimeout(400);
    await page.locator('#card').click(); await page.waitForTimeout(1000);
    assert((await imSide()) === 'list', 'a tap on the card at Intermezzo did not turn it to the list');
    await page.evaluate(() => { startNewHand(); });
    await page.waitForTimeout(600);
    // the gap after the last card: Intermezzo is not up yet, a tap must not flip
    await page.evaluate(() => { state.currentIndex = state.visibleDeck.length - 2; });
    await page.evaluate(() => { nextCard(); });
    await page.waitForTimeout(150);
    await page.locator('#card').click(); await page.waitForTimeout(100);
    assert(await page.evaluate(() => state.handSide) === null && await page.evaluate(() => state.currentIndex === state.visibleDeck.length), 'a tap on the card before Intermezzo flipped it or started a hand');
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 }).catch(() => {});
    assert((await imSide()) === 'intermezzo', 'Intermezzo did not come up after the gap');
  });

  await check('end of hand: the message after the last card is the exact words, centred, then the card turns over into Intermezzo; same in fullscreen', async () => {
    for (const fs of [false, true]) {
      await freshHand({ three: false });
      await page.locator('#btn-next').click(); await waitForCardIndex(page, 1);
      await page.waitForTimeout(1200);
      if (fs) { await page.locator('#btnParty').click(); await page.waitForTimeout(500); }
      const n = await page.evaluate(() => state.visibleDeck.length);
      await page.evaluate(() => { state.currentIndex = state.visibleDeck.length - 2; _nextCardBase(); });   // draw the last card, then step past it
      await page.waitForTimeout(300);
      await page.evaluate(() => { nextCard(); });
      await page.waitForTimeout(900);
      const sel = fs ? '#party-question .end-msg' : '#card-question .end-msg';
      const t = await page.locator(sel).first().textContent();
      const want = n === 1 ? 'That was your 1 card.' : `Those were your ${n} cards.`;
      const fresh = await page.evaluate(() => _unseenCount(state.fullDeck));
      if (fresh > 0) assert(t.trim() === want, `end message: "${t}" (wanted "${want}")`);
      const al = await page.locator(sel).first().evaluate(el => getComputedStyle(el).textAlign);
      assert(al === 'center', `end message not centred: ${al}`);
      const ms = await page.evaluate(() => window.__x = state.handSide);
      assert(ms === null, 'Intermezzo came up while the message should still be on screen');
      // the card closes (no turn): the back builds over the faded message, the face is painted at 700ms
      await page.waitForFunction(() => document.getElementById('card').classList.contains('mv-build'), null, { timeout: 6000 });
      assert((await page.evaluate(() => state.handSide)) === null, 'the face was painted before the closing reached the handover');
      assert(!(await page.evaluate(() => document.getElementById('card').classList.contains('turning'))), 'the closing turned the card');
      await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 3000 });
      await page.waitForFunction(() => !document.getElementById('card').classList.contains('mv-keep'), null, { timeout: 3000 });
      // the closing really ends: nothing is left running or held, and the word is up
      await page.waitForFunction(() => !document.getElementById('card').classList.contains('mv-live'), null, { timeout: 5000 });
      const end = await page.evaluate(() => ({ cls: [...document.getElementById('card').classList], q: document.getElementById('card-question').className, word: +getComputedStyle(document.querySelector('#card .cb-caption')).opacity }));
      assert(!end.cls.includes('mv-keep') && !end.q.includes('mv-fade') && end.word === 1, `closing did not end cleanly: ${JSON.stringify(end)}`);
      if (fs) { await page.evaluate(() => document.getElementById('partyOverlay').classList.contains('open')); }
      const left = await page.locator('.end-msg').count();
      assert(left === 0, 'the end message is still in the DOM after Intermezzo came up');
      if (fs) { await page.locator('#partyOverlay').evaluate(() => {}); await page.evaluate(() => exitParty()); await page.waitForTimeout(300); }
    }
  });

  // ends a fresh hand on its message, then waits until the closing has started (before the face is painted)
  const startClosing = async () => {
    await freshHand({ three: false });
    await page.locator('#btn-next').click(); await waitForCardIndex(page, 1);
    await page.waitForTimeout(1200);
    await page.evaluate(() => { state.currentIndex = state.visibleDeck.length - 2; _nextCardBase(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { nextCard(); });
    await page.waitForFunction(() => document.getElementById('card').classList.contains('mv-build'), null, { timeout: 6000 });
  };
  const closingClasses = () => page.evaluate(() => [...document.getElementById('card').classList, ...document.getElementById('card-question').classList].filter(c => /^mv-/.test(c)));
  await check('end of hand: a tap during the closing lands on the list, with the Intermezzo finished (im-still) and no closing classes', async () => {
    await startClosing();
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 3000 });
    await page.evaluate(() => flipHandList());
    await page.waitForTimeout(1200);
    const st = await page.evaluate(() => ({ side: state.handSide, cls: [...document.getElementById('card').classList] }));
    assert(st.side === 'list' && st.cls.includes('im-still') && st.cls.includes('is-hand-list'), `tap during the closing: ${JSON.stringify(st)}`);
    assert((await closingClasses()).length === 0, `closing classes left after the tap: ${await closingClasses()}`);
  });
  await check('end of hand: Back or a new hand during the closing leaves no closing classes behind', async () => {
    for (const leave of ['prevCard()', 'startNewHand()']) {
      await startClosing();
      await page.waitForTimeout(300);
      await page.evaluate(leave);
      await page.waitForTimeout(1500);
      assert((await closingClasses()).length === 0, `${leave} during the closing left: ${await closingClasses()}`);
    }
  });
  await check('end of hand: changing a preset or the card limit from Intermezzo or the list clears the end state', async () => {
    for (const side of ['intermezzo', 'list']) {
      await page.evaluate(() => { const l = state.visibleDeck.length; state.currentIndex = l; showHandSummary(); });
      if (side === 'list') { await page.evaluate(() => flipHandList()); }
      await page.waitForTimeout(1000);
      assert((await imSide()) === side, `not on ${side}`);
      await page.evaluate(() => document.getElementById('d-reshuffle').click());   // a settings-style rebuild of the hand
      await page.waitForTimeout(500);
      const st = await page.evaluate(() => ({ side: state.handSide, body: document.body.className, start: document.getElementById('card').classList.contains('is-start'), im: document.getElementById('card').classList.contains('is-hand-list') }));
      assert(st.side === null && !/showing-hand-summary|hand-side-list/.test(st.body) && !st.im, `after a rebuild from ${side}: ${JSON.stringify(st)}`);
    }
  });

  await check('fullscreen end of hand: Intermezzo, tap flips to the list and back, stars work, Back returns, Next hand continues', async () => {
    await freshHand({ three: false });
    await page.locator('#btn-next').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1200);
    await page.locator('#btnParty').click();
    await page.waitForTimeout(500);
    for (let i = 0; i < 8 && !(await page.evaluate(() => state.currentIndex >= state.visibleDeck.length)); i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(450); }
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 }).catch(() => {});   // message, then the turn
    await page.waitForTimeout(500);
    assert((await imSide()) === 'intermezzo', `fullscreen did not end on Intermezzo: ${await imSide()}`);
    const ov = page.locator('#partyOverlay');
    assert(await ov.locator('.cb-fermata').isVisible() && (await ov.locator('.im-word').textContent()).trim().toLowerCase() === 'intermezzo', 'fullscreen Intermezzo has no mark and word');
    assert(!/Arc complete|Draw complete/.test(await ov.innerText()), 'old fullscreen summary text is still there');
    assert(/Next hand/.test(await page.locator('#endHint').textContent()), 'fullscreen hint does not say Next hand');
    const cardPt = await ov.locator('.party-card').evaluate(el => { const r = el.getBoundingClientRect(); return [r.x + r.width * 0.7, r.y + r.height / 2]; });
    /* the card turns for 0.9s (TURN_END_MS); the stars only hold still once it has */
    const turnDone = () => page.waitForFunction(() => !document.querySelector('#partyOverlay .party-card').classList.contains('turning'), null, { timeout: 3000 });
    await page.touchscreen.tap(cardPt[0], cardPt[1]); await page.waitForTimeout(500);
    assert((await imSide()) === 'list', 'a tap in fullscreen did not flip to the list');
    await turnDone();
    assert(await ov.locator('.hd-row').count() === await page.evaluate(() => state.visibleDeck.length), 'fullscreen list rows differ from the hand');
    const q0 = await page.evaluate(() => state.visibleDeck[0].question);
    const was = await page.evaluate(q => state.favourites.some(f => f.question === q), q0);
    const pt = await ov.locator('.hd-star').first().evaluate(el => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.touchscreen.tap(pt[0], pt[1]); await page.waitForTimeout(300);
    assert(await page.evaluate(q => state.favourites.some(f => f.question === q), q0) === !was, 'tapping a fullscreen star did not toggle the favourite');
    assert((await imSide()) === 'list', 'a star tap in fullscreen moved the card');
    await page.touchscreen.tap(pt[0], pt[1]); await page.waitForTimeout(300);
    await page.keyboard.press('ArrowLeft'); await imWaitSide('intermezzo'); await turnDone();
    await page.mouse.click(cardPt[0], cardPt[1]); await page.waitForTimeout(500);   // mouse tap flips too
    assert((await imSide()) === 'list', 'a mouse click in fullscreen did not flip to the list');
    await turnDone();   // the turn (0.9s) outlasts the double-tap guard (0.5s); a tap at exactly 0.5s may still be ignored
    await page.mouse.click(cardPt[0], cardPt[1]); await page.waitForTimeout(1000);   // a tap on the list turns it back
    assert((await imSide()) === 'intermezzo', 'a tap on the fullscreen list did not turn it back to Intermezzo');
    assert(/Next hand/.test(await ov.locator('.party-end-hint').textContent()), 'the fullscreen hint does not say Next hand');
    await page.locator('#partyNext').click(); await waitForCardIndex(page, 1);
    const st = await page.evaluate(() => ({ side: state.handSide, ov: document.getElementById('partyOverlay').className }));
    assert(st.side === null && !/is-hand|is-intermezzo/.test(st.ov), `fullscreen end state left behind: ${JSON.stringify(st)}`);
    await page.locator('#partyExit').click(); await page.waitForTimeout(300);
  });

  await check('the You–Us lean: a preset moves it and the About slider, it stays through chapter and category taps; leaning to Us brings Us cards forward', async () => {
    const r = await page.evaluate(() => {
      const keep = { fo: intentFocus, preset: state.activePreset, on: new Set(state.activeToggles) };
      const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      click(document.querySelector('.mode-btn[data-mode="partner"]'));
      const afterPartner = intentFocus;
      const slider = document.getElementById('leanSlider');
      const sliderAtPartner = slider.value, usLit = document.querySelector('.lean-word[data-end="us"]').classList.contains('on');
      click(document.querySelector('.chapter[data-chapter]'));
      const chip = document.querySelector('.chapter-panel .toggle-btn'); if (chip) click(chip);
      const afterTaps = intentFocus;
      click(document.querySelector('.mode-btn[data-mode="solo"]'));
      const afterSolo = intentFocus, sliderAtSolo = slider.value;
      slider.value = '1'; slider.dispatchEvent(new Event('input', { bubbles: true })); slider.dispatchEvent(new Event('change', { bubbles: true }));
      const afterSlide = intentFocus;
      // lean statistics on the whole deck: share of Us cards (focus 1) in the first ten of the order
      const pool = ALL_CARDS.filter(c => !SPICY_LEVELS.includes(c.level));
      const usShare = lean => { intentFocus = lean; let n = 0; for (let i = 0; i < 200; i++) n += applyIntent(pool).slice(0, 10).filter(c => levelFocus(c.level) === 1).length; return n / 2000; };
      const mid = usShare(0), us = usShare(1), you = usShare(-1);
      // back to the room the run was in, for the checks that follow
      const back = document.querySelector(`.mode-btn[data-mode="${keep.preset || 'balanced'}"]`); if (back) click(back);
      state.activeToggles = keep.on; intentFocus = keep.fo; applyToggleUI(); initDeck();
      return { afterPartner, afterTaps, afterSolo, sliderAtPartner, usLit, sliderAtSolo, afterSlide, mid, us, you };
    });
    assert(r.afterPartner === 0.5 && r.afterTaps === 0.5 && r.afterSolo === -1, `lean did not follow the presets or did not stay: ${JSON.stringify(r)}`);
    assert(r.sliderAtPartner === '2' && r.usLit && r.sliderAtSolo === '-4' && r.afterSlide === 0.25, `the About slider does not show or set the lean: ${JSON.stringify(r)}`);
    assert(r.us > r.mid * 2 && r.you < r.mid / 2 && r.you > 0, `lean did not weight the draw as expected: ${JSON.stringify(r)}`);
  });

  await check('hand size: with most cards seen and the lean moved, a hand of 5 is 5 and All is every unseen card; running out starts a fresh pass', async () => {
    const r = await page.evaluate(() => {
      const keep = { lim: state.cardLimit, log: state.sessionLog, from: state.seenFrom, fo: intentFocus };
      intentFocus = 0.75;
      const sel = getFilteredCards(), unseenN = 12;
      const seed = () => { state.sessionLog = shuffle(sel).slice(0, sel.length - unseenN).map(c => entryOf(c)); state.seenFrom = 0; };
      const out = { sizes: [] };
      state.cardLimit = 5; seed();
      for (let i = 0; i < 3; i++) { initDeck(true); out.sizes.push(state.visibleDeck.length); state.visibleDeck.forEach(c => state.sessionLog.push(entryOf(c))); }
      const logLen = state.sessionLog.length;
      initDeck(true);
      out.fresh = { size: state.visibleDeck.length, seenFrom: state.seenFrom, logLen, logKept: state.sessionLog.length === logLen };
      state.cardLimit = null; seed(); initDeck(true); out.all = state.visibleDeck.length;
      state.cardLimit = keep.lim; state.sessionLog = keep.log; state.seenFrom = keep.from;
      intentFocus = keep.fo;
      return out;
    });
    assert(r.sizes.join() === '5,5,2', `hands of 5 from 12 unseen: got ${r.sizes.join()}`);
    assert(r.fresh.size === 5 && r.fresh.seenFrom === r.fresh.logLen && r.fresh.logKept, `fresh pass after the last unseen card: ${JSON.stringify(r.fresh)}`);
    assert(r.all === 12, `All should be every unseen card (12), got ${r.all}`);
  });

  await check('start screen: Ways to play stands in Spotlight\'s place and opens the Menu\'s ways to play (closing returns, no card drawn); Spotlight has no ways view; Twist and Three are live; Spotlight is back after the first card', async () => {
    await page.evaluate(() => { document.querySelector('.limit-btn').click(); });   // fresh hand, nothing drawn
    await page.waitForTimeout(300);
    assert((await cardParts(page)).index === 0, 'expected no card drawn yet');
    const slot = await page.evaluate(() => { const on = id => document.getElementById(id).offsetParent !== null; return { ways: on('btnWays'), spot: on('btnParty'), save: on('btnSave'), label: document.querySelector('#btnWays .row-lbl').textContent.trim() }; });
    assert(slot.ways && !slot.spot && !slot.save && slot.label === 'Ways to play', `the start screen should show Ways to play alone in Spotlight's place: ${JSON.stringify(slot)}`);
    await page.locator('#btnWays').click();
    await page.waitForTimeout(700);
    const w = await page.evaluate(() => ({ open: document.getElementById('helpDrawer').classList.contains('open'), tiles: document.querySelectorAll('#helpDrawer .hp-tile').length, party: document.getElementById('partyOverlay').classList.contains('open'), drawn: state.currentIndex }));
    assert(w.open && w.tiles === 7 && !w.party && w.drawn === -1, `Ways to play did not open the Menu's sheet, or a card was drawn: ${JSON.stringify(w)}`);
    await page.evaluate(() => closeAllDrawers());
    await page.waitForTimeout(600);
    assert(await page.evaluate(() => !document.getElementById('helpDrawer').classList.contains('open') && state.currentIndex === -1), 'closing the ways to play did not return to the start screen');
    await page.mouse.move(1, 1); await page.waitForTimeout(700);   // a hint goes once hands are off its control
    assert(await page.evaluate(() => document.body.classList.contains('hint-ways-word-taught')), 'tapping Ways to play did not retire its hint');
    await page.evaluate(() => hintsReset());
    assert(await page.evaluate(() => !document.body.classList.contains('hint-ways-word-taught')), 'Show hints again did not bring the Ways to play hint back');
    // Three and Twist are live at the start screen: Three is never dimmed, Twist's menu line is not dimmed either, and it switches on without a card
    const three = await page.evaluate(() => ({ op: +getComputedStyle(document.getElementById('pickToggle')).opacity }));
    assert(three.op === 1, `Three dimmed at the start screen: ${JSON.stringify(three)}`);
    await page.evaluate(() => fillMenu());
    const tw = await page.evaluate(() => ({ op: +getComputedStyle(document.getElementById('d-twist')).opacity }));
    assert(tw.op === 1, `Twist line dimmed at the start screen: ${JSON.stringify(tw)}`);
    await page.evaluate(() => toggleTwist());
    assert(await page.evaluate(() => twistOn && currentTwist === null), 'Twist did not switch on at the start screen without a card');
    await page.evaluate(() => toggleTwist());
    await page.evaluate(() => { document.querySelector('.limit-btn').click(); });   // back to the start screen for the rest of the check
    await page.waitForTimeout(300);
    await drawFirstIfNeeded(page);
    await page.waitForTimeout(1200);
    for (const id of ['pickToggle', 'btnParty']) {
      assert(!(await page.locator('#' + id).evaluate(el => el.classList.contains('disabled'))), `${id} still dimmed after the first card`);
    }
    assert(await page.evaluate(() => document.getElementById('btnParty').offsetParent !== null && document.getElementById('btnWays').offsetParent === null && !document.getElementById('partyWays')), 'after the first card Spotlight should stand in the place, with no ways view inside it');
    // Spotlight opened after the first draw leaves the card's category title showing
    await page.click('#btnParty');
    await page.waitForTimeout(200);
    await page.click('#partyExit');
    await page.waitForTimeout(600);
    const t = await page.evaluate(() => { const e = document.getElementById('card-level'); return { text: e.textContent.trim(), op: +getComputedStyle(e).opacity }; });
    assert(t.text.length > 0 && t.op > 0.9, `category title missing or transparent: ${JSON.stringify(t)}`);
  });

  // ── Three, inside the hand ────────────────────────────────────────────────
  // A fresh hand of 5 (Arc), nothing seen, Three off, no Spotlight; optionally Three on before the first draw.
  async function freshHand({ three = false, mode = 'arc' } = {}) {
    await page.evaluate(({ three, mode }) => {
      if (state.partyMode) exitParty();
      closePicker(); state.pickOptions = null;
      setTwist(false);
      pickMode = three;
      document.getElementById('pickToggle').classList.toggle('on', three);
      state.randomMode = mode; state.cardLimit = 5; syncLimitButtons();
      state.sessionLog = []; state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {};
      renderLog(); initDeck(); renderShell();
    }, { three, mode });
    await page.waitForTimeout(250);
  }
  const waitPicker = (open = true) => page.waitForFunction((o) => state.pickerOpen === o, open, { timeout: 3000 });
  const pickInfo = () => page.evaluate(() => ({ step: state.pickOptions.step, qs: state.pickOptions.options.map(c => c.question), planned: state.pickOptions.planned.question, depths: state.pickOptions.options.map(c => levelDepth(c.level)), pDepth: levelDepth(state.pickOptions.planned.level) }));

  await check('Three inside a 5-card Arc hand: 5 picks of 3 options at the planned step\'s depth, then the end screen', async () => {
    await freshHand({ three: true });
    const picked = [];
    for (let i = 0; i < 5; i++) {
      if (i === 0) await page.locator('#card').click(); else await page.locator('#btn-next').click();
      await waitPicker(true);
      const before = await page.evaluate(() => { const pl = state.pickOptions.planned; const hand = new Set(state.visibleDeck.map(c => c.question)); const seen = _seenSet(); return { n: getFilteredCards().filter(c => levelDepth(c.level) === levelDepth(pl.level) && !hand.has(c.question) && !seen.has(c.id) && !_sittingOut(c) && !state.handOffered.has(c.id)).length, handLen: state.visibleDeck.length }; });
      const info = await pickInfo();
      assert(info.step === i, `options were for step ${info.step}, expected ${i}`);
      assert(info.qs.length === 3 && new Set(info.qs).size === 3, `step ${i}: expected 3 distinct options, got ${info.qs.length}`);
      assert(info.qs.includes(info.planned), `step ${i}: the planned card is not among the options`);
      if (before.n >= 2) assert(info.depths.every(d => d === info.pDepth), `step ${i}: options at depths ${info.depths} but the planned card's is ${info.pDepth} (${before.n} others at that depth exist)`);
      assert(before.handLen === 5, `hand length ${before.handLen}`);
      const opts = page.locator('#cardPicker .pick-opt');
      assert(await opts.count() === 3, 'the picker did not show 3 options');
      const text = (await opts.nth(i % 3).locator('.pick-opt-q').textContent()).trim();
      await opts.nth(i % 3).click();
      await waitForCardIndex(page, i + 1);
      await page.waitForTimeout(300);
      assert(await questionText(page) === text, `step ${i}: the card is not the picked option`);
      picked.push(text);
    }
    const st = await page.evaluate(() => ({ len: state.visibleDeck.length, logged: state.sessionLog.length, idx: state.currentIndex, open: state.pickerOpen }));
    assert(st.len === 5 && st.logged === 5 && st.idx === 4 && !st.open, `after 5 picks: ${JSON.stringify(st)}`);
    await page.locator('#card').click();   // after the last step: the normal end screen, no sixth pick
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 }).catch(() => {});   // message, fade, turn
    assert(await page.evaluate(() => document.body.classList.contains('showing-hand-summary') && !state.pickerOpen), 'no end screen after the 5th pick');
  });

  await check('Three late in a pass (7 unseen left, 5-card hand): three options on every step, no repeats, no card from the hand, seen cards logged once', async () => {
    for (const mode of ['arc', 'wild']) {
      await page.evaluate((mode) => {
        if (state.partyMode) exitParty();
        closePicker(); state.pickOptions = null;
        pickMode = true; document.getElementById('pickToggle').classList.add('on');
        state.randomMode = mode; state.cardLimit = 5; syncLimitButtons();
        state.sitOut = {}; state.skippedSeen.clear(); state.seenFrom = 0;
        state.loggedQuestions.clear();
        const all = getFilteredCards();
        state.sessionLog = all.slice(0, all.length - 7).map(c => entryOf(c));
        state.sessionLog.forEach(c => state.loggedQuestions.add(c.id));
        renderLog(); initDeck(); renderShell();
      }, mode);
      await page.waitForTimeout(250);
      assert(await page.evaluate(() => state.visibleDeck.length) === 5, `${mode}: the hand is not 5 cards`);
      const logged0 = await page.evaluate(() => state.sessionLog.length);
      const offered = new Set();
      for (let i = 0; i < 5; i++) {
        if (i === 0) await page.locator('#card').click(); else await page.locator('#btn-next').click();
        await waitPicker(true);
        const o = await page.evaluate(() => ({ step: state.pickOptions.step, qs: state.pickOptions.options.map(c => c.question), hand: state.visibleDeck.map(c => c.question), planned: state.pickOptions.planned.question }));
        assert(o.step === i && o.qs.length === 3 && new Set(o.qs).size === 3, `${mode} step ${i}: expected 3 distinct options, got ${o.qs.length}`);
        o.qs.filter(q => q !== o.planned).forEach(q => {
          assert(!o.hand.includes(q), `${mode} step ${i}: an extra option is a card of the hand`);
          assert(!offered.has(q), `${mode} step ${i}: an extra option was already offered this hand`);
          offered.add(q);
        });
        await page.locator('#cardPicker .pick-opt').nth(0).click();
        await waitForCardIndex(page, i + 1);
        await page.waitForTimeout(250);
      }
      const uniq = await page.evaluate(() => new Set(state.sessionLog.map(c => c.question)).size === state.sessionLog.length);
      assert(uniq, `${mode}: a card was logged twice: ${await page.evaluate(() => JSON.stringify(state.sessionLog.map(c => c.question).filter((q, i, a) => a.indexOf(q) !== i)))}`);
      assert(await page.evaluate(() => state.sessionLog.length) <= logged0 + 5, `${mode}: more than 5 cards logged for the hand`);
    }
  });

  await check('Three offers three different categories (broad selection, fresh pass, Arc and Wild, many draws); late in a pass an unseen same-category card beats a seen different-category one', async () => {
    const r = await page.evaluate(() => {
      const out = { bad: [], cats: 0, late: [] };
      if (state.partyMode) exitParty();
      closePicker(); state.pickOptions = null;
      state.cardLimit = 5; state.sitOut = {}; state.skippedSeen.clear(); state.seenFrom = 0;
      const resetSeen = () => { state.sessionLog = []; state.loggedQuestions.clear(); };
      for (const mode of ['arc', 'wild']) {
        state.randomMode = mode;
        out.cats = new Set(getFilteredCards().map(c => c.level)).size;
        for (let n = 0; n < 40; n++) {
          resetSeen(); state.handOffered = new Set(); initDeck();
          for (let step = 0; step < state.visibleDeck.length; step++) {
            const o = buildPickOptions(step);
            const lv = new Set(o.map(c => c.level));
            if (o.length !== 3 || lv.size !== 3) out.bad.push(`${mode} hand ${n} step ${step}: ${o.map(c => c.level).join(' / ')}`);
          }
        }
        // late in a pass: everything seen except cards of the planned card's own category
        for (const step of [2, 3]) {
          resetSeen(); state.handOffered = new Set(); initDeck();
          const planned = state.visibleDeck[step], hand = new Set(state.visibleDeck.map(c => c.question));
          const same = getFilteredCards().filter(c => c.level === planned.level && !hand.has(c.question));
          getFilteredCards().filter(c => c.level !== planned.level).forEach(c => { state.sessionLog.push(entryOf(c)); state.loggedQuestions.add(c.id); });
          const o = buildPickOptions(step);
          const extras = o.filter(c => c.question !== planned.question);
          out.late.push({ mode, step, n: same.length, ok: extras.length === 2 && extras.every(c => c.level === planned.level) });
        }
      }
      resetSeen(); initDeck();
      return out;
    });
    assert(r.cats >= 3, `the default selection has only ${r.cats} categories`);
    assert(r.bad.length === 0, `options from repeated categories: ${r.bad.slice(0, 5).join('; ')} (${r.bad.length} in all)`);
    r.late.forEach(l => { if (l.n >= 2) assert(l.ok, `${l.mode} step ${l.step}: an unseen same-category card was passed over for a seen one of another category`); });
    await freshHand({ three: false });
  });

  await check('category spread: a hand never stacks 3+ cards of one category while other unseen categories exist (Wild 5/10/20/All, Arc 5; Three options too)', async () => {
    const r = await page.evaluate(() => {
      if (state.partyMode) exitParty();
      closePicker(); state.pickOptions = null;
      const out = { bad: 0, hands: 0, short: 0, worst: 0, threeBad: 0, threeTried: 0, cappedOnly: null };
      const all = getFilteredCards();
      const lv = [...new Set(all.map(c => c.level))];
      const big = lv.includes('family') ? 'family' : lv[0];
      const others = lv.filter(l => l !== big).slice(0, 10);
      const setPool = (levels, perOther, perBig) => {
        const keep = new Set();
        levels.forEach(l => all.filter(c => c.level === l).slice(0, l === big ? perBig : perOther).forEach(c => keep.add(c.question)));
        state.sessionLog = all.filter(c => !keep.has(c.question)).map(c => entryOf(c));
        state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {};
        return keep.size;
      };
      const maxRun = (hand) => { let w = 0; for (let i = 0; i < hand.length; i += 5) { const m = {}; hand.slice(i, i + 5).forEach(c => { m[c.level] = (m[c.level] || 0) + 1; }); w = Math.max(w, ...Object.values(m)); } return w; };
      for (const [mode, lim] of [['arc', 5], ['wild', 5], ['wild', 10]]) {
        state.randomMode = mode; state.cardLimit = lim; pickMode = false;
        for (let i = 0; i < 150; i++) {
          const n = setPool([big, ...others], 2, 10);
          state.handNo++;
          const b = buildFullDeck(); const hand = sliceVisibleDeck(b.deck, b.unseen);
          out.hands++;
          if (hand.length !== Math.min(lim, n)) out.short++;
          const w = maxRun(hand); out.worst = Math.max(out.worst, w);
          if (w > 2) out.bad++;
        }
      }
      /* Three: the options for a step must not push its run of five past two */
      state.randomMode = 'arc'; state.cardLimit = 5;
      for (let i = 0; i < 60; i++) {
        setPool([big, ...others], 2, 10); state.handNo++;
        const b = buildFullDeck(); state.fullDeck = b.deck; state.drawUnseen = b.unseen;
        state.visibleDeck = sliceVisibleDeck(b.deck, b.unseen); state.handOffered.clear();
        for (let step = 0; step < 5; step++) {
          const opts = buildPickOptions(step);
          const rest = state.visibleDeck.filter((c, k) => k !== step);
          out.threeTried++;
          opts.forEach(o => { const cnt = rest.filter(c => c.level === o.level).length; if (cnt >= 2) out.threeBad++; });
        }
      }
      /* crowded long hands: whenever the unseen cards CAN fill the hand at two per category
         per run (exact max-flow/min-cut check), no run may hold a third */
      const fillable = (counts, size) => {
        const runs = Array.from({ length: Math.ceil(size / 5) }, (_, i) => Math.min(5, size - i * 5)).sort((x, y) => y - x);
        const sum = (xs) => xs.reduce((a, b) => a + b, 0);
        return Math.min(...Array.from({ length: runs.length + 1 }, (_, k) =>
          sum(runs.slice(k)) + sum(counts.map(n => Math.min(n, sum(runs.slice(0, k).map(r => Math.min(2, r))))))));
      };
      out.crowded = { hands: 0, avoidable: 0, short: 0 };
      intentFocus = 0; state.spiceMode = false; state.handOffered.clear();
      const shapes = [[3, 6, 6, 11, 4, 4], [8, 3, 3, 3, 3], [10, 3, 3, 3, 3, 3], [12, 12, 12, 12, 12, 12], [9, 9, 2, 2, 2]];
      for (const mode of ['wild']) for (const lim of [null, 20]) for (const shape of shapes) for (let i = 0; i < 24; i++) {
        state.randomMode = mode; state.cardLimit = lim;
        const keep = new Set();
        lv.slice().sort(() => Math.random() - 0.5).slice(0, shape.length).forEach((l, j) => all.filter(c => c.level === l).slice(0, shape[j]).forEach(c => keep.add(c.question)));
        state.sessionLog = all.filter(c => !keep.has(c.question)).map(c => entryOf(c));
        state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {}; state.handNo++;
        const b = buildFullDeck(); const hand = sliceVisibleDeck(b.deck, b.unseen);
        const counts = Object.values(Object.groupBy(b.deck.slice(0, b.unseen), c => c.level)).map(g => g.length);
        out.crowded.hands++;
        if (hand.length !== Math.min(lim ?? Infinity, keep.size)) out.crowded.short++;
        if (maxRun(hand) > 2 && fillable(counts, hand.length) >= hand.length) out.crowded.avoidable++;
      }
      /* After Dark joining an Arc hand: it never opens, and the hand still climbs from the lightest depth and lands on medium */
      const savedToggles = new Set(state.activeToggles), savedSpice = state.spiceMode, savedSafe = state.safeMode;
      SPICY_LEVELS.forEach(l => state.activeToggles.add(l));
      state.spiceMode = true; state.safeMode = false; intentFocus = 0; state.randomMode = 'arc'; state.cardLimit = 5;
      out.shape = { hands: 400, broken: 0 };
      const bandsOn = [...new Set(getFilteredCards().map(c => levelDepth(c.level)))].sort((a, b) => a - b);
      for (let i = 0; i < out.shape.hands; i++) {
        state.sessionLog = []; state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {}; state.handNo++;
        const b = buildFullDeck();
        const h = sliceVisibleDeck(b.deck, b.unseen), d = h.map(c => levelDepth(c.level));
        if (SPICY_LEVELS.includes(h[0].level) || d[0] !== bandsOn[0] || d.at(-1) !== bandsOn[Math.floor((bandsOn.length - 1) / 2)]) out.shape.broken++;
      }
      state.activeToggles = savedToggles; state.spiceMode = savedSpice; state.safeMode = savedSafe;
      /* only two categories selected: hands still fill to the size picked (long Arc too) */
      state.randomMode = 'arc'; state.cardLimit = 10;
      const n2 = setPool([big, others[0]], 8, 8);
      state.handNo++;
      const b2 = buildFullDeck(); out.cappedOnly = { n: n2, got: sliceVisibleDeck(b2.deck, b2.unseen).length };
      return out;
    });
    assert(r.short === 0, `hands came out short: ${r.short}/${r.hands}`);
    assert(r.bad === 0, `${r.bad} of ${r.hands} hands had 3+ cards of one category in a run of five (worst ${r.worst})`);
    assert(r.crowded.short === 0, `crowded hands came out short: ${r.crowded.short}/${r.crowded.hands}`);
    assert(r.crowded.avoidable === 0, `${r.crowded.avoidable} of ${r.crowded.hands} crowded long hands stacked 3+ of a category although the unseen cards could avoid it`);
    assert(r.shape.broken === 0, `${r.shape.broken} of ${r.shape.hands} Arc hands with After Dark opened on After Dark or lost their lightest-first, medium-last shape`);
    assert(r.threeBad === 0, `${r.threeBad} Three options would stack a third card of a category`);
    assert(r.cappedOnly.got === Math.min(10, r.cappedOnly.n), `two-category selection did not fill: ${JSON.stringify(r.cappedOnly)}`);
    await page.evaluate(() => { state.sessionLog = []; state.seenFrom = 0; state.sitOut = {}; state.skippedSeen.clear(); state.cardLimit = 5; state.randomMode = 'arc'; initDeck(); renderShell(); });
  });

  await check('Arc curve: 5, 10 and 20 open on the lightest depth, reach the deepest only after the climb and never twice side by side, end on medium, no category twice in a row; All is Wild-only and Arc lands on 20', async () => {
    const r = await page.evaluate(() => {
      if (state.partyMode) exitParty();
      closePicker(); state.pickOptions = null; pickMode = false;
      const saved = new Set(state.activeToggles), keepIntent = intentFocus;
      const out = { hands: 0, len: 0, shape: 0, repeats: 0, deepMiddle: 0, tops: {} };
      const broad = Object.keys(CATEGORIES).filter(k => !CATEGORIES[k].optIn && !CATEGORIES[k].gate && k !== 'backup');
      for (const sel of [saved, new Set(broad)]) for (const lim of [5, 10, 20]) for (let i = 0; i < 120; i++) {
        state.activeToggles = new Set(sel); state.randomMode = 'arc'; state.cardLimit = lim;
        state.sessionLog = []; state.seenFrom = 0; state.sitOut = {}; state.skippedSeen.clear(); state.handNo++;
        const b = buildFullDeck(); const h = sliceVisibleDeck(b.deck, b.unseen);
        out.hands++;
        if (h.length !== lim) out.len++;
        const d = h.map(c => levelDepth(c.level));
        const bands = [...new Set(getFilteredCards().map(c => levelDepth(c.level)))].sort((a, b) => a - b);
        const top = bands.at(-1), medium = bands[Math.floor((bands.length - 1) / 2)];
        const early = d.slice(0, Math.floor(lim * 0.4));
        if (d[0] !== bands[0] || d.at(-1) !== medium || early.includes(top) || d.some((x, k) => k && x === top && d[k - 1] === top)) out.shape++;
        if (!d.includes(top)) out.deepMiddle++;
        const tops = d.filter(x => x === top).length;
        out.tops[lim] = Math.max(out.tops[lim] ?? 0, tops);
        h.forEach((c, k) => { if (k && c.level === h[k - 1].level) out.repeats++; });
      }
      /* a one-card hand (the last unseen card), After Dark or not, comes back as that card */
      out.single = [ALL_CARDS.find(c => !SPICY_LEVELS.includes(c.level)), ALL_CARDS.find(c => SPICY_LEVELS.includes(c.level))]
        .every(c => { const h = _arcRuns([c], 5); return h.length === 1 && h[0] === c; });
      state.activeToggles = saved; intentFocus = keepIntent;
      /* All: hidden in Arc, back in Wild; Arc with All picked lands on 20 */
      const allBtn = document.querySelector('#limitBtnsDrawer .limit-btn[data-limit="all"]');
      state.randomMode = 'wild'; state.cardLimit = null; initDeck();
      const wild = { hidden: allBtn.hidden, lim: state.cardLimit, len: state.visibleDeck.length };
      state.randomMode = 'arc'; initDeck();
      const arc = { hidden: allBtn.hidden, lim: state.cardLimit, len: state.visibleDeck.length, active: document.querySelector('#limitBtnsDrawer .limit-btn.active')?.dataset.limit };
      return { out, wild, arc };
    });
    assert(r.out.tops[5] === 1 && r.out.tops[10] <= 2 && r.out.tops[20] <= 4, `too many of the deepest depth in a hand: ${JSON.stringify(r.out.tops)}`);
    assert(r.out.len === 0, `${r.out.len} Arc hands came out short`);
    assert(r.out.single, 'a one-card Arc hand did not come back as that card');
    /* Arc is the base: nothing may bend the shape, the After Dark opener swap included */
    assert(r.out.shape === 0, `${r.out.shape} of ${r.out.hands} Arc hands did not climb from the lightest, peak after the climb with no two deepest side by side, and end on medium`);
    assert(r.out.deepMiddle === 0, `${r.out.deepMiddle} Arc hands never reached the deepest selected depth`);
    assert(r.out.repeats === 0, `${r.out.repeats} back-to-back repeats of a category in Arc hands`);
    assert(!r.wild.hidden && r.wild.lim === null, `All is not available in Wild: ${JSON.stringify(r.wild)}`);
    assert(r.arc.hidden && r.arc.lim === 20 && r.arc.len === 20 && r.arc.active === '20', `Arc did not hide All and land on 20: ${JSON.stringify(r.arc)}`);
    await page.evaluate(() => { state.sessionLog = []; state.seenFrom = 0; state.sitOut = {}; state.skippedSeen.clear(); state.cardLimit = 5; state.randomMode = 'arc'; initDeck(); renderShell(); });
  });

  await check('spread look-ahead: _canFillRuns (three cut points) agrees with trying every k, on random states incl. short final runs, mid-run states and an inRun of 3', async () => {
    const r = await page.evaluate(() => {
      const every = (left, places, runRoom, inRun, plan) => {
        const roomIn = level => Math.max(0, Math.min(RUN_CAP - (inRun.get(level) ?? 0), runRoom));
        const holds = (k, withCurrent) => {
          let supply = plan.outside[k] + (withCurrent ? 0 : runRoom);
          for (const [level, n] of left) supply += Math.min(n, plan.cap[k] + (withCurrent ? roomIn(level) : 0));
          return supply >= places;
        };
        return plan.cap.every((_, k) => holds(k, false) && holds(k, true));
      };
      const rnd = (n) => Math.floor(Math.random() * (n + 1));
      let states = 0, disagree = 0, firstBad = null, fillable = 0;
      for (let i = 0; i < 4000; i++) {
        const after = rnd(40), runRoom = rnd(5);
        const left = new Map(), inRun = new Map();
        const cats = 1 + rnd(8);
        for (let c = 0; c < cats; c++) { left.set('c' + c, rnd(14)); inRun.set('c' + c, rnd(3)); }
        if (i % 7 === 0) inRun.set('c0', 3);
        const plan = _laterRunsPlan(after);
        const places = Math.max(0, runRoom + after - rnd(3));
        const a = _canFillRuns(left, places, runRoom, inRun, plan), b = every(left, places, runRoom, inRun, plan);
        states++; if (b) fillable++;
        if (a !== b) { disagree++; firstBad ??= JSON.stringify({ after, runRoom, places, left: [...left], inRun: [...inRun] }); }
      }
      return { states, disagree, firstBad, fillable };
    });
    assert(r.disagree === 0, `${r.disagree} of ${r.states} states differ; first: ${r.firstBad}`);
    assert(r.fillable > 200 && r.fillable < r.states - 200, `the random states are one-sided (${r.fillable} of ${r.states} fillable)`);
  });

  await check('card screen (phone): Next card is a gold word with no bar, Spotlight left and Next card right on one row on the plane, Selected deck with Menu opposite it above the card, the ticker between; plain 44px words; no Back, Three or Twist buttons', async () => {
    await closeCategorySheet();
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    const r = await page.evaluate(() => {
      const box = id => { const b = document.getElementById(id).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
      const next = getComputedStyle(document.getElementById('btn-next')), app = getComputedStyle(document.querySelector('.app'), '::before');
      return { next: box('btn-next'), spot: box('btnParty'), menu: box('btn-menu'), card: box('card'), tok: box('tokCats'), tick: box('ticker'), gone: ['btn-prev', 'btnPick', 'btnTwist'].filter(id => document.getElementById(id).offsetParent !== null),
        word: { bg: next.backgroundImage, bgc: next.backgroundColor, color: next.color, border: next.borderTopWidth }, plane: { bg: app.backgroundColor, bottom: document.querySelector('.app').getBoundingClientRect().bottom },
        icons: [...document.querySelectorAll('#btnParty svg, #btn-menu svg')].filter(e => e.getBoundingClientRect().width).length, hints: [...document.querySelectorAll('.row-hint')].filter(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(e => e.parentElement.id) };
    });
    const vw = await page.evaluate(() => innerWidth);
    assert(!r.gone.length, `a computer-only button shows on the phone: ${r.gone}`);
    assert(r.word.bg === 'none' && r.word.bgc === 'rgba(0, 0, 0, 0)' && r.word.border === '0px', `Next card still has a bar or a box: ${JSON.stringify(r.word)}`);
    assert(r.word.color === 'rgb(201, 168, 76)', `Next card's word is not gold: ${r.word.color}`);
    assert(r.plane.bg === 'rgb(22, 19, 16)' && r.plane.bottom >= await page.evaluate(() => innerHeight) - 1, `the plane is not --surface or does not reach the bottom edge: ${JSON.stringify(r.plane)}`);
    assert(r.icons === 0, 'Spotlight or Menu has an icon');
    assert(r.hints.every(id => id === 'btnParty'), `a hint shows under a word other than Spotlight (whose hint shows until it is used): ${r.hints}`);
    for (const [name, b] of [['Spotlight', r.spot], ['Menu', r.menu], ['Next card', r.next]]) assert(b.h >= 44 && b.w >= 44, `${name}'s tap area is ${b.w} x ${b.h}`);
    assert(r.spot.r <= r.next.l && Math.abs((r.spot.t + r.spot.b) / 2 - (r.next.t + r.next.b) / 2) <= 2, 'Spotlight and Next card are not on one row, Spotlight left');
    assert(r.menu.b <= r.card.t && r.menu.r >= r.card.r - 2 && r.tok.l <= r.card.l + 2 && r.tok.b <= r.card.t, 'Selected deck and Menu are not on one row above the card, on its edges');
    assert(r.tick.t >= r.card.b && r.tick.b <= r.spot.t && Math.abs((r.tick.l + r.tick.r) / 2 - vw / 2) <= 2, 'the ticker is not centred between the card and the bottom row');
    assert(r.next.r >= r.card.r - 2 && r.spot.l <= r.card.l + 2, 'the bottom row is not on the card\'s edges');
  });

  await check('card screen: Next card keeps one place and type through a hand (Draw Card to Next hand), and its word takes the pause colour at the end of a hand and goes back to gold on the next', async () => {
    await closeCategorySheet();
    await freshHand({ three: false });
    const bar = () => page.evaluate(() => {
      const e = document.getElementById('btn-next'), r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      return { label: e.textContent.trim(), key: [r.right.toFixed(1), r.top.toFixed(1), r.height.toFixed(1), cs.fontSize, cs.letterSpacing].join(' '), oneLine: e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth, color: cs.color };
    });
    const seen = new Map();
    const note = async () => { const b = await bar(); assert(b.oneLine, `"${b.label}" does not fit on one line`); seen.set(b.label, b); return b; };
    await note();
    for (let i = 0; i < 20 && !(await page.evaluate(() => state.currentIndex >= state.visibleDeck.length)); i++) {
      await page.locator('#card').click(); await page.waitForTimeout(300); await note();
    }
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
    await page.waitForTimeout(900);
    await note();
    await imTap('#card'); await note();   // the list side: the same words
    for (const l of ['Draw Card', 'Next Card', 'End of hand', 'Next hand']) assert(seen.has(l), `the walk never showed "${l}" (${[...seen.keys()]})`);
    const keys = new Set([...seen.values()].map(b => b.key));
    assert(keys.size === 1, `the word changes place or type between states: ${[...seen].map(([l, b]) => `${l}: ${b.key}`).join(' | ')}`);
    assert(seen.get('Draw Card').color === 'rgb(201, 168, 76)', `the word is not gold in play: ${seen.get('Draw Card').color}`);
    const end = seen.get('Next hand').color;
    assert(end !== 'rgb(201, 168, 76)', `the word is still gold at the end of a hand: ${end}`);
    const hb = await page.locator('#btn-next').boundingBox();
    await page.mouse.click(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.waitForTimeout(1000);
    assert((await bar()).color === 'rgb(201, 168, 76)', 'the word did not go back to gold on the next hand');
  });

  await check('Three is set in The Deck: Off and On words in the settings line at the end of the list, above Select deck; it can be set at the start screen', async () => {
    await closeCategorySheet();
    await freshHand({ three: false });
    await page.evaluate(() => openCats());
    await page.waitForTimeout(900);
    // only Draw Cards is fixed at the foot; the settings line scrolls with the list, so go to its end
    await page.evaluate(() => { const p = document.querySelector('.pane-play.on'); if (p) p.scrollTop = p.scrollHeight; });
    await page.waitForTimeout(300);
    const lay = await page.evaluate(() => { const t = document.getElementById('pickToggle').getBoundingClientRect(), g = document.getElementById('catGoBtn').getBoundingClientRect(), s = document.getElementById('shuffleToggle').getBoundingClientRect(); return { tb: t.bottom, gt: g.top, vis: t.height > 0, sameLine: Math.abs(t.top - s.top) < 200, labels: [...document.querySelectorAll('#pickToggle .three-opt')].map(e => e.textContent.trim()) }; });
    assert(lay.vis && lay.tb <= lay.gt && lay.labels.join() === 'Off,On', `Three setting in The Deck: ${JSON.stringify(lay)}`);
    // at the start screen it is not dimmed: a tap on On sets Three and draws nothing by itself
    assert(!(await page.evaluate(() => document.getElementById('pickToggle').classList.contains('disabled'))), 'Three dimmed at the start screen');
    await page.locator('#pickToggle .three-opt[data-pick="on"]').click();
    await page.waitForTimeout(500);
    const start = await page.evaluate(() => ({ mode: pickMode, idx: state.currentIndex, open: state.pickerOpen, active: document.querySelector('#pickToggle .three-opt.active').dataset.pick }));
    assert(start.mode && start.active === 'on' && start.idx === -1 && !start.open, `On at the start screen: ${JSON.stringify(start)}`);
    // Draw Cards then starts the hand with three options as the first card
    await page.locator('#catGoBtn').click();
    await waitPicker(true);
    const first = await page.evaluate(() => ({ step: state.pickOptions.step, n: document.querySelectorAll('#cardPicker .pick-opt').length }));
    assert(first.step === 0 && first.n === 3, `first card after Draw Cards: ${JSON.stringify(first)}`);
    await closeCategorySheet();
    await toggleThree(page);   // Off: the planned card takes the step
    await page.waitForTimeout(1500);
    await page.evaluate(() => openCats());
    await page.waitForTimeout(900);
    await page.locator('#pickToggle .three-opt[data-pick="on"]').click();
    await waitPicker(true);
    const on = await page.evaluate(() => ({ mode: pickMode, active: document.querySelector('#pickToggle .three-opt.active').dataset.pick }));
    assert(on.mode && on.active === 'on', `after tapping On: ${JSON.stringify(on)}`);
    await page.locator('#pickToggle .three-opt[data-pick="off"]').click();
    await page.waitForTimeout(400);
    const off = await page.evaluate(() => ({ mode: pickMode, active: document.querySelector('#pickToggle .three-opt.active').dataset.pick, open: state.pickerOpen }));
    assert(!off.mode && off.active === 'off' && !off.open, `after tapping Off: ${JSON.stringify(off)}`);
    await closeCategorySheet();
  });

  await check('Twist is a setting in the menu: it shows Off, tapping it switches it On and closes the menu, every card after has a line, tapping again switches it Off', async () => {
    await closeCategorySheet();
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    await page.locator('#btn-menu').click(); await page.waitForTimeout(900);
    assert((await page.locator('#twistAct').textContent()) === 'Off', 'the Twist line does not show Off while Twist is off');
    await page.locator('[data-menu="twist"]:visible').click(); await page.waitForTimeout(500);
    assert(await page.evaluate(() => twistOn && !!currentTwist && document.getElementById('twistSentence').textContent.length > 0 && !document.querySelector('#menuDrawer.open')), 'Twist from the menu did not switch on, twist the card and close the menu');
    await page.locator('#btn-menu').click(); await page.waitForTimeout(900);
    assert((await page.locator('#twistAct').textContent()) === 'On', 'the Twist line does not show On while Twist is on');
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    // three more cards: each has a line, none the same as the one before
    const lines = [await page.evaluate(() => document.getElementById('twistSentence').textContent)];
    for (let i = 0; i < 3; i++) {
      await page.locator('#card').click(); await page.waitForTimeout(1300);
      lines.push(await page.evaluate(() => document.getElementById('twistSentence').textContent));
    }
    assert(lines.every(l => l.length > 0) && lines.every((l, i) => !i || l !== lines[i - 1]), `Twist lines over four cards: ${JSON.stringify(lines)}`);
    await page.locator('#btn-menu').click(); await page.waitForTimeout(900);
    await page.locator('[data-menu="twist"]:visible').click(); await page.waitForTimeout(500);
    assert(await page.evaluate(() => !twistOn && !currentTwist && document.getElementById('twistSentence').textContent === ''), 'a second tap on the Twist line did not switch it off');
    await page.locator('#card').click(); await page.waitForTimeout(1300);
    assert(await page.evaluate(() => document.getElementById('twistSentence').textContent === ''), 'a card after switching Twist off still has a line');
  });

  await check('Three is live right after the first draw and the 3 key toggles it on the main screen', async () => {
    await freshHand({ three: false });
    await page.locator('#btn-next').click();
    await page.waitForTimeout(150);   // well inside the ~1s draw animation
    await page.keyboard.press('3');
    await waitPicker(true);
    assert(await page.evaluate(() => pickMode), 'the 3 key did not switch Three on');
    await page.keyboard.press('3');
    await page.waitForTimeout(400);
    assert(!(await page.evaluate(() => pickMode || state.pickerOpen)), 'the 3 key did not switch Three off');
    assert((await questionText(page)).length > 0 && !/door, left slightly open/i.test(await questionText(page)), 'the card face is wrong after toggling during the first draw');
  });

  await check('Three on and off mid-hand acts from the next card: no restart, card count unchanged, off with options up shows the planned card', async () => {
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    const before = await page.evaluate(() => ({ hand: state.handNo, deck: state.visibleDeck.map(c => c.question), lim: state.cardLimit }));
    await toggleThree(page);   // on: the very next card is three options
    await waitPicker(true);
    let mid = await page.evaluate(() => ({ hand: state.handNo, deck: state.visibleDeck.map(c => c.question), lim: state.cardLimit, step: state.pickOptions.step, planned: state.pickOptions.planned.question, idx: state.currentIndex, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' ').trim() }));
    assert(mid.hand === before.hand && mid.lim === before.lim && mid.lim === 5, `switching on changed the hand or the limit: ${JSON.stringify({ b: before.hand, m: mid.hand, lim: mid.lim })}`);
    assert(mid.deck.join('|') === before.deck.join('|') && mid.step === 1 && mid.idx === 0, 'switching on restarted or changed the hand');
    assert(!/door, left slightly open|draw a card/i.test(mid.q), 'switching on went back to the start card');
    await toggleThree(page);   // off with the options up: the planned card takes the step
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => ({ open: state.pickerOpen, idx: state.currentIndex, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' ').trim(), cur: state.visibleDeck[state.currentIndex].question, sit: Object.keys(state.sitOut).length, hand: state.handNo, len: state.visibleDeck.length, lim: state.cardLimit, qq: [...state.sessionLog].map(c => c.question) }));
    assert(!after.open && after.idx === 1 && after.cur === mid.planned, 'off with options up did not show the planned card for that step');
    assert(after.sit === 0, 'the two put back were made to sit out');
    assert(after.hand === before.hand && after.len === 5 && after.lim === 5, 'switching off changed the hand or the limit');
    assert(after.qq.includes(mid.planned) && after.qq.length === 2, 'planned card not logged as the step\'s card');
    await page.locator('#btn-next').click();   // next: one card at that step
    await page.waitForTimeout(400);
    assert(!(await page.evaluate(() => state.pickerOpen)) && (await cardParts(page)).index === 3, 'with Three off the next card was not a single card');
    await toggleThree(page);   // on again: next card is three again
    await waitPicker(true);
    assert((await pickInfo()).step === 3, 'switching on again did not offer the next step');
    await toggleThree(page);
    await page.waitForTimeout(500);
  });

  await check('cards passed over in a Three pick sit out the next hand and are drawable again from the one after; not logged as seen', async () => {
    await freshHand({ three: true });
    await page.locator('#card').click();
    await waitPicker(true);
    const info = await pickInfo();
    const passed = info.qs.filter(q => q !== info.qs[0]);
    await page.locator('#cardPicker .pick-opt').nth(0).click();
    await page.waitForTimeout(400);
    const r = await page.evaluate((passed) => {
      const unseenPart = () => new Set(state.fullDeck.slice(0, state.drawUnseen).map(c => c.question));
      const logged = state.sessionLog.map(c => c.question);
      const out = { loggedPassed: passed.some(q => logged.includes(q)), sit: passed.map(q => state.sitOut[cardByWording(q).id]), hand: state.handNo };
      initDeck(true);   // hand 2
      out.h2 = passed.some(q => unseenPart().has(q) || state.visibleDeck.some(c => c.question === q));
      initDeck(true);   // hand 3
      out.h3 = passed.every(q => unseenPart().has(q));
      out.h3sit = passed.some(q => cardByWording(q).id in state.sitOut);
      return out;
    }, passed);
    assert(!r.loggedPassed, 'a passed-over card was logged as seen');
    assert(r.sit.every(v => v === r.hand + 2), `sit-out marks wrong: ${r.sit} (hand ${r.hand})`);
    assert(!r.h2, 'a passed-over card is in the next hand');
    assert(r.h3 && !r.h3sit, 'passed-over cards are not drawable again from the hand after');
  });

  // A 5-card Arc hand with Three on, played to its last card through the real controls.
  async function playHandWithThree() {
    await freshHand({ three: true });
    for (let i = 0; i < 5; i++) {
      if (i === 0) await page.locator('#card').click(); else await page.locator('#btn-next').click();
      await waitPicker(true);
      await page.locator('#cardPicker .pick-opt').nth(0).click();
      await waitForCardIndex(page, i + 1);
    }
  }
  const newHandPick = () => page.evaluate(() => ({ open: state.pickerOpen, step: state.pickOptions?.step, n: state.pickOptions?.options.length, idx: state.currentIndex, hand: state.handNo, sit: Object.keys(state.sitOut).length }));

  await check('Three on: the first card of the next hand is three options too, after Next hand and after Draw more', async () => {
    await playHandWithThree();
    const handBefore = await page.evaluate(() => state.handNo);
    await page.locator('#card').click();   // past the last card: end message, then Intermezzo
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
    await page.evaluate(() => { nextCard(); });
    await waitPicker(true);
    let r = await newHandPick();
    assert(r.step === 0 && r.n === 3 && r.idx === -1 && r.hand === handBefore + 1, `after Next hand: ${JSON.stringify(r)}`);
    const chrome = await page.evaluate(() => ({ label: document.getElementById('btn-next').textContent.trim(), start: document.getElementById('btn-next').classList.contains('btn-draw--start'), count: document.getElementById('progCountNum').textContent.replace(/\s+/g, '') }));
    assert(chrome.label === 'Three others' && !chrome.start, `first-card options show the start state: ${JSON.stringify(chrome)}`);
    await page.keyboard.press('ArrowLeft');
    assert(await page.evaluate(() => state.pickerOpen), 'Back with the first card\'s options up closed them and left the start card showing');
    assert(r.sit === 10, `the first hand's ten unpicked cards should sit out the new hand: ${r.sit}`);
    await page.locator('#cardPicker .pick-opt').nth(1).click();
    await waitForCardIndex(page, 1);
    assert(!(await page.evaluate(() => state.pickerOpen)), 'picker still open after choosing at step 1');
    // Draw more, mid-hand
    await page.evaluate(() => drawMore());
    await waitPicker(true);
    r = await newHandPick();
    assert(r.step === 0 && r.n === 3 && r.idx === -1 && r.hand === handBefore + 2, `after Draw more: ${JSON.stringify(r)}`);
    // With Three off the first card of the next hand stays a single card
    await toggleThree(page);
    assert(!(await page.evaluate(() => state.pickerOpen)) && (await page.evaluate(() => state.currentIndex)) === 0, 'Three off with the first card of the hand\'s options up: the planned card should take the step');
    await page.evaluate(() => drawMore());
    await page.waitForTimeout(300);
    r = await newHandPick();
    assert(!r.open && r.idx === 0, `Three off, Draw more: ${JSON.stringify(r)}`);
  });

  await check('Spotlight open/close with Three options up: the options move along, Next stays put, Close/Back/Next are tappable over them', async () => {
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    await page.locator('#card').click();   // step 1 shown
    await waitForCardIndex(page, 2);
    await page.waitForTimeout(400);
    await toggleThree(page);   // Three on: options for step 2
    await waitPicker(true);
    const qs0 = (await pickInfo()).qs;
    await page.locator('#btnParty').click();
    await page.waitForTimeout(500);
    let s = await page.evaluate(() => ({ party: document.getElementById('partyPicker').classList.contains('open'), main: document.getElementById('cardPicker').classList.contains('open'), qs: [...document.querySelectorAll('#partyPickerOptions .pick-opt-q')].map(e => e.textContent.trim()), open: state.pickerOpen }));
    assert(s.party && !s.main && s.open, 'options did not move into Spotlight');
    const texts = await page.evaluate((qs) => qs.map(q => translateQ({ question: q })), qs0);
    assert(s.qs.length === 3 && s.qs.every(t => texts.includes(t)), 'Spotlight shows different options');
    // each control is the topmost thing at its own centre (not covered by the options)
    for (const id of ['partyExit', 'partyPrevBtn', 'partyNext', 'partyStar']) {
      const ok = await page.evaluate((id) => { const el = document.getElementById(id); const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === el || el.contains(t)); }, id);
      assert(ok, `#${id} is covered while the options show`);
    }
    // Next gives three others (no card drawn without a pick); Twist still works
    const idx = await page.evaluate(() => state.currentIndex);
    await page.locator('#partyNext').click();
    await page.waitForTimeout(300);
    assert(await page.evaluate(() => state.pickerOpen && state.currentIndex) === idx, 'Next drew a card under the options');
    const qs1 = (await pickInfo()).qs;
    assert(qs1.length === 3 && qs1.every(q => !qs0.includes(q)), 'Next did not give three others');
    texts.splice(0, texts.length, ...await page.evaluate((qs) => qs.map(q => translateQ({ question: q })), qs1));
    await page.keyboard.press('t');   // the T key, as the Twist button
    await page.waitForTimeout(200);
    assert(await page.evaluate(() => !!currentTwist), 'Twist did not respond over the options');
    await page.locator('#partyExit').click();   // Close: the options go back to the main screen
    await page.waitForTimeout(500);
    s = await page.evaluate(() => ({ party: document.getElementById('partyPicker').classList.contains('open'), main: document.getElementById('cardPicker').classList.contains('open'), qs: [...document.querySelectorAll('#pickerOptions .pick-opt-q')].map(e => e.textContent.trim()), pm: state.partyMode }));
    assert(s.main && !s.party && !s.pm && s.qs.length === 3 && s.qs.every(t => texts.includes(t)), 'options did not come back to the main screen');
    await page.locator('#btnParty').click();   // and in again, then switch Three off from inside Spotlight with the options up
    await page.waitForTimeout(400);
    await page.keyboard.press('3');   // key 3: Three has no button in Spotlight
    await page.waitForTimeout(500);
    s = await page.evaluate(() => ({ open: state.pickerOpen, three: pickMode, idx: state.currentIndex, sit: Object.keys(state.sitOut).length }));
    assert(!s.open && !s.three && s.idx === 2 && s.sit === 3, `Three off in Spotlight with options up: ${JSON.stringify(s)}`);
    await page.locator('#partyExit').click();
    await page.waitForTimeout(400);
    // "‹ One card" is gone; Three's setting does that job
    assert(await page.locator('#partyPickerBack').count() === 0, '#partyPickerBack ("‹ One card") is still in the page');
    await toggleThree(page);
    await waitPicker(true);
    await page.locator('#btnParty').click();
    await page.waitForTimeout(400);
    s = await page.evaluate(() => { const c = document.querySelector('#partyOverlay .party-count-wrap').getBoundingClientRect(); return { countShown: getComputedStyle(document.getElementById('party-count')).visibility !== 'hidden' && c.height > 0 }; });
    assert(s.countShown, 'the count is hidden while picking');
    await page.keyboard.press('3');
    await page.waitForTimeout(500);
    s = await page.evaluate(() => ({ open: state.pickerOpen, three: pickMode }));
    assert(!s.open && !s.three, 'key 3 did not switch Three off from the options');
    await page.locator('#partyExit').click();
    await page.waitForTimeout(300);
  });

  await check('Spotlight layout: arrows in the bottom corners, celadon Close between, Twist and Three buttons in the top corners, star under the count, no line under the question; Sideways switch turns the layout; PC stacks the options', async () => {
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    await page.locator('#btnParty').click();
    await page.waitForTimeout(500);
    const box = id => page.evaluate(id => { const r = document.querySelector(id).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, cx: (r.left + r.right) / 2 }; }, id);
    const [pv, ex, nx, st, ct] = await Promise.all(['#partyPrevBtn', '#partyExit', '#partyNext', '#partyStar', '#party-count'].map(box));
    assert(pv.l < ex.l && ex.r < nx.r && Math.abs(pv.t - ex.t) < 30 && ex.t > 844 - 140, 'back / Close / next are not in one bottom row');
    assert(Math.abs(ex.cx - 195) < 4, 'Close is not centred at the bottom');
    const [tb, pb] = await Promise.all(['#partyBtnTwist', '#partyPick'].map(box));
    assert(tb.l < 60 && pb.r > 330 && tb.t < 120 && pb.t < 120 && tb.r < ct.l && pb.l > ct.r, `Twist top left and Three top right are missing or misplaced: ${JSON.stringify({ tb, pb, ct })}`);
    assert(Math.abs(ct.l + ct.r - 390) < 6, 'the count is not centred at the top');
    assert(st.t >= ct.b - 2 && Math.abs(st.cx - ct.cx) < 6, 'the star is not under the count');
    assert(await page.evaluate(() => getComputedStyle(document.querySelector('.twist-div')).display === 'none'), 'the divider under the question is showing without a Twist');
    assert(await page.evaluate(() => !!document.querySelector('#partyExit svg') && getComputedStyle(document.getElementById('partyExit')).color === 'rgb(169, 199, 182)'), 'Close is not celadon (like the main Spotlight button) with the Spotlight symbol');
    // the Sideways switch
    const vis = () => page.evaluate(() => { const o = document.getElementById('partyOrient'); return { shown: getComputedStyle(o).display !== 'none', word: [...o.querySelectorAll('[data-s]')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent).join(''), land: document.getElementById('partyOverlay').classList.contains('orient-landscape') }; });
    let o = await vis();
    assert(o.shown && o.word === 'Sideways' && !o.land, `switch in portrait: ${JSON.stringify(o)}`);
    await page.locator('#partyOrientBtn').click();
    o = await vis();
    assert(o.land && o.word === 'Upright', `after Sideways: ${JSON.stringify(o)}`);
    await page.locator('#partyOrientBtn').click();
    o = await vis();
    assert(!o.land && o.word === 'Sideways', `after Upright: ${JSON.stringify(o)}`);
    // the word really turns the content: the overlay takes the swapped screen size and is rotated a quarter
    await page.locator('#partyOrientBtn').click();
    const turned = await page.evaluate(() => { const ov = document.getElementById('partyOverlay'); return { turn: ov.dataset.turn, w: ov.offsetWidth, h: ov.offsetHeight, tf: getComputedStyle(ov).transform }; });
    assert(turned.turn === 'cw' && turned.w === 844 && turned.h === 390 && turned.tf !== 'none', `Sideways did not turn the content a quarter: ${JSON.stringify(turned)}`);
    // Three up in the turned frame: three columns, vertical dividers, like a real sideways phone
    await page.keyboard.press('3');
    await waitPicker(true);
    await page.waitForTimeout(300);
    const cols = await page.evaluate(() => {
      const opts = [...document.querySelectorAll('#partyPickerOptions .pick-opt')].map(e => ({ w: e.offsetWidth, x: e.offsetLeft, y: e.offsetTop }));
      return { opts, q: getComputedStyle(document.querySelector('#partyPickerOptions .pick-opt-q')).fontSize, div: getComputedStyle(document.querySelector('#partyPickerOptions .pick-div')).opacity };
    });
    assert(cols.opts.length === 3 && cols.opts[0].x < cols.opts[1].x && cols.opts[1].x < cols.opts[2].x && cols.opts.every(c => c.y === cols.opts[0].y), `turned Three is not three columns: ${JSON.stringify(cols.opts)}`);
    assert(cols.q === '21px' && cols.div === '0.65', `turned Three sizes: ${cols.q} / ${cols.div}`);
    await page.locator('#partyOrientBtn').click();
    assert(await page.evaluate(() => !document.getElementById('partyOverlay').dataset.turn), 'Upright did not drop the turn');
    await page.keyboard.press('3');
    await page.waitForTimeout(400);
    // PC: no switch, options stacked one above the other
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);
    assert(!(await vis()).shown, 'the Sideways switch shows on a PC');
    await page.keyboard.press('3');
    await waitPicker(true);
    await page.waitForTimeout(300);
    const rows = await page.evaluate(() => [...document.querySelectorAll('#partyPickerOptions .pick-opt')].map(e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom }; }));
    assert(rows.length === 3 && rows[0].b <= rows[1].t + 1 && rows[1].b <= rows[2].t + 1 && Math.abs(rows[0].l - rows[2].l) < 2, `PC options not stacked: ${JSON.stringify(rows)}`);
    assert(await page.evaluate(() => document.querySelectorAll('#partyPickerOptions .pick-div').length === 2), 'expected 2 dividers between 3 options');
    await page.keyboard.press('3');
    await page.waitForTimeout(300);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#partyExit').click();
    await page.waitForTimeout(300);
  });

  await check('key 3 in Spotlight switches Three on and off; arrows are not blocked while Three is on', async () => {
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    await page.locator('#btnParty').click();
    await page.waitForTimeout(400);
    await page.keyboard.press('3');
    await waitPicker(true);
    await page.keyboard.press('3');
    await page.waitForTimeout(400);
    assert(await page.evaluate(() => !pickMode && !state.pickerOpen && state.currentIndex === 1), 'key 3 did not switch Three off with options up');
    await page.keyboard.press('3');
    await waitPicker(true);
    await page.keyboard.press('ArrowLeft');   // Back leaves the options
    await page.waitForTimeout(300);
    assert(await page.evaluate(() => pickMode && !state.pickerOpen), 'ArrowLeft was blocked or misbehaved with Three on');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.evaluate(() => { if (pickMode) document.getElementById('pickToggle').click(); });
  });

  await check('cards an older version skipped still count as seen, are not in the history, and a fresh pass empties them', async () => {
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    const r = await page.evaluate(() => {
      const c = ALL_CARDS.find(x => !state.sessionLog.some(e => e.id === x.id));
      state.skippedSeen = new Set([c.id]);
      return { seen: _seenSet().has(c.id), inLog: state.sessionLog.some(e => e.id === c.id), inDrawer: document.getElementById('logList').textContent.replace(/\u00A0/g, ' ').includes(c.question) };
    });
    assert(r.seen && !r.inLog && !r.inDrawer, `old skipped card state: ${JSON.stringify(r)}`);
    // when the whole selection is used up (skipped ones included) a fresh pass starts and empties the set
    const f = await page.evaluate(() => {
      const sel = getFilteredCards();
      state.sessionLog = sel.slice(1).map(c => entryOf(c)); state.seenFrom = 0;
      state.skippedSeen = new Set(); state.skippedSeen.add(sel[0].id);
      initDeck(true);
      return { seenFrom: state.seenFrom, len: state.sessionLog.length, sk: state.skippedSeen.size, hand: state.visibleDeck.length };
    });
    assert(f.seenFrom === f.len && f.sk === 0 && f.hand === 5, `fresh pass: ${JSON.stringify(f)}`);
  });

  await check('start screen: Three switches both ways without drawing', async () => {
    await freshHand({ three: true });
    assert((await cardParts(page)).index === 0, 'expected no card drawn yet');
    const st = () => page.evaluate(() => { const b = document.getElementById('pickToggle'); return { on: b.classList.contains('on'), top: +getComputedStyle(b).opacity, mode: pickMode }; });
    let s = await st();
    assert(s.on && s.mode && s.top === 1, `Three on at start: ${JSON.stringify(s)}`);
    await toggleThree(page);
    await page.waitForTimeout(450);
    s = await st();
    assert(!s.on && !s.mode && s.top === 1, `after switching off at start: ${JSON.stringify(s)}`);
    assert((await cardParts(page)).index === 0, 'switching off at start drew a card');
    await toggleThree(page);   // off again: on, nothing drawn
    s = await st();
    assert(s.on && s.mode && (await cardParts(page)).index === 0 && !(await page.evaluate(() => state.pickerOpen)), `switching on at start: ${JSON.stringify(s)}`);
    await freshHand({ three: false });
  });

  await check('Spotlight Twist divider: two bars (card colour, soft celadon), no diamond, old ornament gone', async () => {
    await freshHand({ three: false });
    await page.locator('#card').click();
    await waitForCardIndex(page, 1);
    await page.waitForTimeout(1100);
    await page.locator('#btnParty').click();
    await page.waitForTimeout(500);
    const none = await page.evaluate(() => getComputedStyle(document.querySelector('.twist-div')).display);
    assert(none === 'none', `divider shows without a Twist (${none})`);
    await page.evaluate(() => { currentTwist = MODIFIERS[0]; renderTwist(); });
    await page.waitForTimeout(100);
    const r = await page.evaluate(() => {
      const d = document.querySelector('.twist-div'), cs = getComputedStyle(d);
      const a = getComputedStyle(d, '::before'), b = getComputedStyle(d, '::after');
      return { display: cs.display, kids: d.children.length, old: !!document.querySelector('.party-ornament, .po-svg'),
        a: a.backgroundColor, b: b.backgroundColor, aw: a.width, bw: b.width, level: getComputedStyle(document.getElementById('party-level')).color };
    });
    assert(r.display === 'block' && r.aw !== '0px' && r.bw !== '0px', `divider not drawn with two bars: ${JSON.stringify(r)}`);
    assert(r.kids === 0 && !r.old, `a diamond / old ornament is still there: ${JSON.stringify(r)}`);
    assert(r.a !== r.b && r.b !== 'rgba(0, 0, 0, 0)', `bars not distinct: ${JSON.stringify(r)}`);
    await page.evaluate(() => { clearTwist(); });
    await page.locator('#partyExit').click();
    await page.waitForTimeout(400);
  });

  await check('English only: no language switch, page language is en, no Dutch UI or Twist text', async () => {
    assert(await page.locator('#d-lang').count() === 0, 'a language switch (#d-lang) still exists in the menu');
    assert(await page.evaluate(() => document.documentElement.lang) === 'en', 'document language is not en');
    assert(await page.evaluate(() => typeof state.lang === 'undefined' && typeof setLang === 'undefined'), 'state.lang / setLang still exist');
    const dutch = await page.evaluate(() => /Nederlands|Trek kaart|Volgende kaart|Wending|Houd vast/.test(document.body.innerText + document.body.innerHTML));
    assert(!dutch, 'Dutch UI text found in the page');
    assert(await page.evaluate(() => MODIFIERS.every(m => Object.keys(m).join() === 'en')), 'a Twist still carries a non-English text');
    const draw = (await page.locator('#btn-next').textContent()).trim();
    assert(/^(Draw Card|Next Card|Summary|Next hand)$/.test(draw), `unexpected draw button text: ${draw}`);
  });

  await check('new version: picked up out of sight or on coming back, between hands only (not as the hand ends, mid-hand, offline, with a drawer open, or twice for the same version), and the player lands on the same screen', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    let served = null;   // the stamp a page fetch finds; page navigations always get the real file
    await ctx.route(`http://127.0.0.1:${port}/${TARGET}`, async route => {
      const res = await route.fetch();
      const body = await res.text();
      const fetched = route.request().resourceType() === 'fetch';
      await route.fulfill({ response: res, body: fetched && served ? body.replace(/\?v=[\w.-]+/g, `?v=${served}`) : body });
    });
    const upd = await ctx.newPage();
    await upd.goto(`http://127.0.0.1:${port}/${TARGET}`);
    await upd.waitForSelector('#card', { state: 'visible' });
    const mark = () => upd.evaluate(() => { window.__same = true; });
    const alive = () => upd.evaluate(() => window.__same === true).catch(() => false);
    const backToFront = () => upd.evaluate(() => {   // a minute later, the app comes to the front
      const t = Date.now(); Date.now = () => t + 6e7;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const toBackground = () => upd.evaluate(() => {   // the app goes to the background (and is at once back in view for the next step)
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.visibilityState;
    });
    /* the new page counts as loaded only when its scripts have all run (the restore is the last of them) */
    const reloaded = () => upd.waitForFunction(() => window.__same !== true && document.readyState === 'complete', null, { timeout: 5000 });
    await mark();
    await backToFront();   // same version served: nothing happens
    await upd.waitForTimeout(500);
    assert(await alive(), 'reloaded although the version is unchanged');

    served = 'NEWVERSION';
    await upd.evaluate(() => _nextCardBase());   // mid-hand: a card on screen
    await backToFront();
    await upd.waitForTimeout(800);
    assert(await alive(), 'reloaded in the middle of a hand');

    await upd.evaluate(() => { while (state.currentIndex < state.visibleDeck.length - 1) _nextCardBase(); });
    await toggleThree(upd);   // Three on: it has to survive the reload
    await ctx.setOffline(true);
    await upd.evaluate(() => showHandSummary());   // Intermezzo, but offline
    await toBackground();
    await upd.waitForTimeout(500);
    assert(await alive(), 'reloaded while offline');

    await ctx.setOffline(false);
    await upd.evaluate(() => document.getElementById('playedDrawer').classList.add('open'));
    await toBackground();
    await upd.waitForTimeout(500);
    assert(await alive(), 'reloaded with a drawer open');

    // the hand ending, or a screen change at Intermezzo, never applies it: the reload would cut through the drawing
    await upd.evaluate(() => { document.getElementById('playedDrawer').classList.remove('open'); state.handSide = null; state.currentIndex = state.visibleDeck.length - 1; nextCard(); });
    await upd.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
    await upd.evaluate(() => updateDrawMore());
    await upd.waitForTimeout(800);
    assert(await alive(), 'reloaded as the hand ended');

    await toBackground();   // out of sight at Intermezzo: now it goes in
    await reloaded();
    let at = await upd.evaluate(() => ({ side: state.handSide, idx: state.currentIndex, len: state.visibleDeck.length, body: document.body.classList.contains('showing-hand-summary'), recorded: sessionStorage.getItem('bu-reloaded-for') }));
    assert(at.side === 'intermezzo' && at.idx === at.len && at.body && at.recorded === 'NEWVERSION', `after the reload: ${JSON.stringify(at)}`);
    assert(await upd.evaluate(() => pickMode && document.getElementById('pickToggle').classList.contains('on')), 'Three was not on after the reload');
    await upd.evaluate(() => { nextCard(); });
    await upd.waitForFunction(() => state.pickerOpen && state.pickOptions.step === 0 && state.pickOptions.options.length === 3, null, { timeout: 3000 });
    await upd.evaluate(() => { closePicker(); state.pickOptions = null; state.handSide = null; while (state.currentIndex < state.visibleDeck.length - 1) _nextCardBase(); showHandSummary(); });   // back to an Intermezzo for the list case below

    await mark();   // the same version is still being served: no second reload
    await backToFront();
    await upd.waitForTimeout(800);
    assert(await alive(), 'reloaded twice for the same version');

    served = 'NEWVERSION2';   // another version, picked up from the list side
    await upd.evaluate(() => flipHandList());
    await upd.waitForTimeout(300);
    await backToFront();
    await reloaded();
    at = await upd.evaluate(() => ({ side: state.handSide, idx: state.currentIndex, len: state.visibleDeck.length }));
    assert(at.side === 'list' && at.idx === at.len, `after the reload from the list: ${JSON.stringify(at)}`);

    // no sessionStorage, no loop guard: no update check at all
    const bare = await ctx.newPage();
    await bare.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } }));
    await bare.goto(`http://127.0.0.1:${port}/${TARGET}`);
    await bare.waitForSelector('#card', { state: 'visible' });
    await bare.evaluate(() => { window.__same = true; });
    await bare.waitForTimeout(1200);
    assert(await bare.evaluate(() => window.__same === true), 'reloaded without sessionStorage');
    await ctx.unrouteAll({ behavior: 'ignoreErrors' });   // let a request still inside the route finish before the context closes
    await ctx.close();
  });

  await check('new version: a reload at the start screen keeps Three on', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    let served = null;
    await ctx.route(`http://127.0.0.1:${port}/${TARGET}`, async route => {
      const res = await route.fetch();
      const body = await res.text();
      await route.fulfill({ response: res, body: route.request().resourceType() === 'fetch' && served ? body.replace(/\?v=[\w.-]+/g, `?v=${served}`) : body });
    });
    const upd = await ctx.newPage();
    await upd.goto(`http://127.0.0.1:${port}/${TARGET}`);
    await upd.waitForFunction(() => document.readyState === 'complete');
    await upd.evaluate(() => setPickMode(true));   // Three on, nothing drawn yet
    assert(await upd.evaluate(() => state.currentIndex === -1 && pickMode), 'not at the start screen with Three on');
    served = 'NEWVERSION';
    await upd.evaluate(() => { window.__same = true; const t = Date.now(); Date.now = () => t + 6e7; document.dispatchEvent(new Event('visibilitychange')); });
    await upd.waitForFunction(() => window.__same !== true && document.readyState === 'complete', null, { timeout: 5000 });
    const r = await upd.evaluate(() => ({ on: pickMode, lit: document.getElementById('pickToggle').classList.contains('on'), idx: state.currentIndex, side: state.handSide }));
    assert(r.on && r.lit && r.idx === -1 && r.side === null, `after the reload at the start screen: ${JSON.stringify(r)}`);
    await ctx.unrouteAll({ behavior: 'ignoreErrors' });   // let a request still inside the route finish before the context closes
    await ctx.close();
  });

  await check('Spotlight opened with the first card\'s Three options up (after the intermezzo): nothing is drawn, the options move along and back', async () => {
    await playHandWithThree();
    await page.locator('#card').click();
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
    await page.evaluate(() => { nextCard(); });
    await waitPicker(true);
    const read = () => page.evaluate(() => ({ idx: state.currentIndex, count: document.getElementById('progCountNum').textContent.replace(/\s+/g, ''), open: state.pickerOpen, step: state.pickOptions?.step, inParty: document.getElementById('partyPicker').classList.contains('open'), main: document.getElementById('cardPicker').classList.contains('open') }));
    const before = await read();
    await page.locator('#btnParty').click();
    await page.waitForTimeout(400);
    let r = await read();
    assert(r.idx === -1 && r.count === before.count && r.open && r.step === 0 && r.inParty && !r.main, `in Spotlight: ${JSON.stringify(r)} (before ${JSON.stringify(before)})`);
    await page.locator('#partyExit').click();
    await page.waitForTimeout(400);
    r = await read();
    assert(r.idx === -1 && r.count === before.count && r.open && r.step === 0 && !r.inParty && r.main, `back on the main screen: ${JSON.stringify(r)}`);
  });

  await check('damaged saved favourites: the app still loads and the drawer shows empty', async () => {
    const damaged = [
      ['null', 'null'],
      ['an object', '{"a":1}'],
      ['not JSON', '{oops'],
      ['entries without text', '[null, 5, {"level":"light"}]'],
    ];
    for (const [label, value] of damaged) {
      const damagedPage = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage();
      const errors = [];
      damagedPage.on('pageerror', (e) => errors.push(e.message));
      await damagedPage.addInitScript((v) => {
        localStorage.setItem('bu-favourites', v);
      }, value);
      await damagedPage.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await damagedPage.waitForSelector('#card', { state: 'visible' });
      assert(errors.length === 0, `${label}: page errors on load: ${errors.join(' | ')}`);
      const shown = await damagedPage.evaluate(() => {
        renderFavourites();
        return {
          favs: document.querySelector('#favsList').textContent.trim(),
        };
      });
      assert(/Nothing starred yet/.test(shown.favs), `${label}: favourites drawer not empty: ${shown.favs}`);
      await damagedPage.context().close();
    }
  });

  // ── Spotlight turning: tilt readings, no permission phones, swipes in the turned frame ──
  // A phone whose sensors work: Chrome 151+ has the permission method too and only gives tilt once the
  // sensor permission is granted (its default here is "ask"), so the page gets it granted, as on an Android phone.
  // The iPhone case passes sensors = false: Safari has no such permission, only the popup.
  const tiltPage = async (initScript, sensors = true) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    if (sensors) await ctx.grantPermissions(['accelerometer', 'gyroscope']);
    const pg = await ctx.newPage();
    if (initScript) await pg.addInitScript(initScript);
    await pg.goto(`http://127.0.0.1:${port}/${TARGET}`);
    await pg.waitForSelector('#card', { state: 'visible' });
    await pg.locator('#card').click();
    await pg.waitForFunction(() => state.currentIndex >= 0);
    await pg.waitForTimeout(1200);
    await pg.locator('#btnParty').click();
    await pg.waitForTimeout(400);
    return pg;
  };
  const tilt = (pg, beta, gamma) => pg.evaluate(([beta, gamma]) => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta, gamma, alpha: 0 })), [beta, gamma]);
  const spot = pg => pg.evaluate(() => { const o = document.getElementById('partyOverlay'), w = document.getElementById('partyOrient'); return { turn: o.dataset.turn ?? null, land: o.classList.contains('orient-landscape'), wordShown: getComputedStyle(w).display !== 'none' }; });

  await check('Spotlight tilt: on its side turns the content (towards the tilt) after a moment, upright turns it back, flat and in-between change nothing; the word hides', async () => {
    const pg = await tiltPage();
    assert((await spot(pg)).wordShown, 'the word is hidden before any reading arrived');
    await tilt(pg, null, null);   // a desktop browser's empty reading proves nothing
    assert((await spot(pg)).wordShown, 'an empty reading hid the word');
    await tilt(pg, 85, 2);        // upright
    assert(!(await spot(pg)).wordShown, 'the word is still shown after a real reading');
    await tilt(pg, 2, -82);       // on its side, left edge down: top to the left
    assert((await spot(pg)).turn === null, 'turned at once, without waiting for the tilt to hold');
    await pg.waitForTimeout(1000);
    let s = await spot(pg);
    assert(s.turn === 'cw' && s.land, `tilt left: ${JSON.stringify(s)}`);
    await tilt(pg, 3, 0);         // flat on the table
    await tilt(pg, 40, -45);      // somewhere in between
    await pg.waitForTimeout(1000);
    assert((await spot(pg)).turn === 'cw', 'flat / in-between readings changed the turn');
    await tilt(pg, 80, 3);        // upright again
    await pg.waitForTimeout(1000);
    s = await spot(pg);
    assert(s.turn === null && !s.land, `back upright: ${JSON.stringify(s)}`);
    await tilt(pg, 2, 82);        // the other side
    await pg.waitForTimeout(1000);
    assert((await spot(pg)).turn === 'ccw', 'tilt right did not turn the other way');
    await tilt(pg, 85, 0); await tilt(pg, 2, 85);   // a dip upright that does not hold
    await pg.waitForTimeout(1000);
    assert((await spot(pg)).turn === 'ccw', 'a flicker that never held changed the turn');
    await pg.locator('#partyExit').click();
    await pg.waitForTimeout(400);
    assert((await spot(pg)).turn === null, 'closing Spotlight did not return to upright');
    await pg.context().close();
  });

  await check('Spotlight tilt: readings while Spotlight is closed turn nothing; a phone that needs a permission popup is never turned by itself and keeps the word', async () => {
    const ios = await tiltPage(() => { window.DeviceOrientationEvent = Object.assign(function () {}, { requestPermission: () => Promise.resolve('granted') }); }, false);
    await tilt(ios, 2, -85);
    await ios.waitForTimeout(1000);
    const s = await spot(ios);
    assert(s.turn === null && s.wordShown, `permission-style phone: ${JSON.stringify(s)}`);
    await ios.locator('#partyOrientBtn').click();
    assert((await spot(ios)).turn === 'cw', 'the word does not turn on a permission-style phone');
    await ios.context().close();
    const pg = await tiltPage();
    await pg.locator('#partyExit').click();
    await pg.waitForTimeout(400);
    await tilt(pg, 2, -85);
    await pg.waitForTimeout(1000);
    assert((await spot(pg)).turn === null, 'tilt turned a closed Spotlight');
    await pg.context().close();
  });

  await check('Spotlight tilt: closing within the hold time leaves no stray turn behind, and a phone still on its side turns again on reopening', async () => {
    const pg = await tiltPage();
    await tilt(pg, 2, -85);
    await pg.locator('#partyExit').click();
    await pg.waitForTimeout(1000);   // longer than the hold time
    await pg.locator('#btnParty').click();
    await pg.waitForTimeout(100);
    assert((await spot(pg)).turn === null, 'the closed Spotlight was turned by a tilt that was still settling');
    await tilt(pg, 2, -85);
    await pg.waitForTimeout(1000);
    assert((await spot(pg)).turn === 'cw', 'on reopening with the phone on its side, the first reading did not turn it');
    assert(await pg.evaluate(() => document.getElementById('partyOrientBtn').getAttribute('aria-pressed')) === 'true', 'the switch does not say it is pressed while turned');
    await pg.context().close();
  });

  await check('Spotlight on a phone that turns its own screen: never an own turn on top of the browser\'s, and none from tilt afterwards', async () => {
    const pg = await tiltPage();
    await tilt(pg, 2, -82);                                    // phone goes on its side: the tilt arrives first
    await pg.waitForTimeout(300);
    await pg.setViewportSize({ width: 844, height: 390 });     // ...then the browser turns the screen
    await pg.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
    await pg.waitForTimeout(1200);                             // past the hold time: a late own turn would show now
    let s = await spot(pg);
    assert(s.turn === null && s.land, `after the browser turned the screen: ${JSON.stringify(s)}`);
    assert(await pg.evaluate(() => getComputedStyle(document.getElementById('partyOverlay')).transform) === 'none', 'the overlay is still turned on a screen the browser turned');
    assert(await pg.evaluate(() => localStorage.getItem('bu-screen-rotates')) === '1', 'the phone was not remembered as turning its own screen');
    await pg.setViewportSize({ width: 390, height: 844 });     // phone back upright
    await pg.waitForTimeout(300);
    await tilt(pg, 85, 0);
    await tilt(pg, 2, -82);                                    // on its side again, this time the screen stays upright for a while
    await pg.waitForTimeout(1300);
    assert((await spot(pg)).turn === null, 'a tilt turned the content on a phone that turns its own screen');
    await pg.waitForTimeout(1200);                             // held long enough: the rotation lock must be on now
    assert((await spot(pg)).turn === 'cw', 'a long tilt with the screen staying upright did not allow own turning again');
    await pg.context().close();
  });

  await check('Spotlight word then the browser turns the screen: one sideways view, no turn left over', async () => {
    const pg = await tiltPage();
    await pg.locator('#partyOrientBtn').click();
    assert((await spot(pg)).turn === 'cw', 'the word did not turn');
    await pg.setViewportSize({ width: 844, height: 390 });
    // the browser sends its resize event with the next frame, not as setViewportSize returns: wait for that frame, not a guessed time
    await pg.waitForFunction(() => document.getElementById('partyOverlay').classList.contains('orient-landscape') && document.getElementById('partyOverlay').dataset.turn === undefined, null, { timeout: 2000 }).catch(() => {});
    const s = await spot(pg);
    assert(s.turn === null && s.land, `right after the browser turned the screen: ${JSON.stringify(s)}`);
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.waitForTimeout(300);
    assert((await spot(pg)).turn === null, 'a turn came back when the screen turned upright again');
    await pg.context().close();
  });

  await check('Spotlight turned: a swipe is read in the turned frame, a real sideways screen is left alone', async () => {
    const pg = await tiltPage();
    await pg.locator('#partyOrientBtn').click();   // cw: content right = screen down, content left = screen up
    await pg.evaluate(() => { state.currentIndex = 2; updatePartyDisplay(state.visibleDeck[2]); });
    const swipe = (from, to) => pg.evaluate(([from, to]) => {
      const t = (x, y) => new Touch({ identifier: 1, target: document.querySelector('#partyOverlay .party-card'), clientX: x, clientY: y });
      const fire = (type, x, y) => document.querySelector('#partyOverlay .party-card').dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t(x, y)], changedTouches: [t(x, y)] }));
      fire('touchstart', ...from); fire('touchend', ...to);
    }, [from, to]);
    await swipe([195, 600], [195, 400]);   // finger up the screen = to the content's left = forward
    await pg.waitForTimeout(500);
    assert(await pg.evaluate(() => state.currentIndex) === 3, 'a swipe up the screen did not go forward in the turned Spotlight');
    await swipe([195, 400], [195, 600]);   // down = to the content's right = back
    await pg.waitForTimeout(500);
    assert(await pg.evaluate(() => state.currentIndex) === 2, 'a swipe down the screen did not go back in the turned Spotlight');
    await swipe([100, 400], [300, 400]);   // across the screen is up/down for the content: not a swipe, counts as a tap (forward)
    await pg.waitForTimeout(500);
    assert(await pg.evaluate(() => state.currentIndex) === 3, 'a drag across the screen was read as a swipe in the turned Spotlight');
    await pg.setViewportSize({ width: 844, height: 390 });   // the browser turns the screen itself
    await pg.waitForTimeout(400);
    const real = await pg.evaluate(() => { const o = document.getElementById('partyOverlay'); return { turn: o.dataset.turn ?? null, land: o.classList.contains('orient-landscape'), tf: getComputedStyle(o).transform, w: o.offsetWidth }; });
    assert(real.turn === null && real.land && real.tf === 'none' && real.w === 844, `real sideways screen: ${JSON.stringify(real)}`);
    await pg.context().close();
  });

  await check('end of hand: from the first frame of the end message, the button, --im-color and --im-target carry THIS hand\'s last card colour (not the previous hand\'s); the last-card button reads End of hand', async () => {
    let lastLabel = '';
    const playHand = async (levels) => {
      await page.evaluate((lv) => {
        const by = {}; ALL_CARDS.forEach(c => { (by[c.level] = by[c.level] || []).push(c); });
        hideHandSummary(); try { pickMode = false; } catch (e) {} state.pickerOpen = false; state.visibleDeck = lv.map((l, i) => by[l][i + 3]); state.currentIndex = -1; state.handSide = null; updateDrawMore();
      }, levels);
      for (let i = 0; i < levels.length; i++) {
        await page.locator('#btn-next').click({ force: true });
        await page.waitForTimeout(450);
        if (i === levels.length - 1) { await page.waitForFunction(() => state.currentIndex === state.visibleDeck.length - 1, null, { timeout: 3000 }); await page.waitForTimeout(1200); lastLabel = await imBtn(); }
      }
      await page.locator('#btn-next').click({ force: true });
      // the first frame of the end message
      await page.waitForFunction(() => document.querySelector('#card-question .end-msg'), null, { timeout: 3000 });
      const first = await page.evaluate(() => {
        const last = state.visibleDeck[state.visibleDeck.length - 1];
        return {
          want: labelColor(levelColor(last.level)).toLowerCase(),
          tgt: getComputedStyle(document.getElementById('btn-next')).getPropertyValue('--im-target').trim().toLowerCase(),
          im: document.body.style.getPropertyValue('--im-color').trim().toLowerCase(),
        };
      });
      await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
      await page.waitForTimeout(900);
      return first;
    };
    const a = await playHand(['life', 'life', 'life']);
    assert(a.tgt === a.want && a.im === a.want, `hand 1 end message: --im-target ${a.tgt}, --im-color ${a.im}, want ${a.want}`);
    await imNextHand();
    const b = await playHand(['work', 'work', 'work']);
    assert(b.want !== a.want, 'the test hands must end in different colours');
    assert(b.tgt === b.want && b.im === b.want, `hand 2 end message still holds the previous hand's colour: --im-target ${b.tgt}, --im-color ${b.im}, want ${b.want} (hand 1 was ${a.want})`);
    await imNextHand();
    assert(lastLabel === 'End of hand', `the button on the last card reads "${lastLabel}"`);
  });

  await check('Spotlight in a phone browser takes the real full screen; Close, and the phone leaving full screen, both return to the card screen at the same card; a computer stays windowed', async () => {
    const open = async opts => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', fullscreen: true, ...opts });
      const p = await ctx.newPage();
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      await p.locator('#btn-next').click();
      await p.waitForFunction(() => state.currentIndex === 0);
      return { ctx, p };
    };
    const full = p => p.evaluate(() => !!document.fullscreenElement);
    const spot = p => p.evaluate(() => state.partyMode && document.getElementById('partyOverlay').classList.contains('open'));
    const phone = await open({ isMobile: true, hasTouch: true });
    try {
      const { p } = phone;
      const question = await p.evaluate(() => state.visibleDeck[state.currentIndex].question);
      await p.locator('#btnParty').click();
      await p.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 3000 });
      assert(await spot(p), 'Spotlight did not open');
      await p.locator('#partyExit').click();
      await p.waitForFunction(() => !document.fullscreenElement, null, { timeout: 3000 });
      assert(!(await spot(p)), 'Close left Spotlight open');
      // the phone's own way out (back, or the edge swipe) ends full screen without a tap on Close
      await p.locator('#btnParty').click();
      await p.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 3000 });
      await p.evaluate(() => document.exitFullscreen());
      await p.waitForFunction(() => !state.partyMode, null, { timeout: 3000 });
      assert(!(await full(p)), 'still full screen after leaving Spotlight');
      const now = await p.evaluate(() => state.visibleDeck[state.currentIndex].question);
      assert(now === question, `the card changed on the way out of Spotlight: "${question}" became "${now}"`);
    } finally { await phone.ctx.close(); }
    const computer = await open({ viewport: { width: 1440, height: 900 } });
    try {
      await computer.p.locator('#btnParty').click();
      await computer.p.waitForTimeout(400);
      assert(await spot(computer.p), 'Spotlight did not open on a computer');
      assert(!(await full(computer.p)), 'a computer went full screen');
    } finally { await computer.ctx.close(); }
  });

  await check('The Deck: Shuffle, Cards, Three and About each carry a hint until they are used; it stays gone after a reload and Show hints again brings it back (phone 360 and computer)', async () => {
    for (const viewport of [{ width: 360, height: 640 }, { width: 1440, height: 900 }]) {
      const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 800, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      try {
        const where = `${viewport.width}px`;
        const openDeck = async () => {
          await p.locator('#tokCats').click({ force: true });
          await p.waitForFunction(() => document.getElementById('cat-area').classList.contains('sheet-open'));
          await p.waitForTimeout(500);
        };
        const shown = name => p.evaluate(n => {
          const el = document.querySelector(`.seg-hint[data-hint="${n}"]`);
          // a retired hint folds away once hands are off; it counts as gone once it is retired and on its way
          return !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none' && !document.body.classList.contains(HINTS[n].cls);
        }, name);
        await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
        await p.waitForSelector('#card', { state: 'visible' });
        await openDeck();
        const words = await p.evaluate(() => [...document.querySelectorAll('.seg-hint')].map(h => `${h.dataset.hint}: ${h.textContent.trim()}`));
        assert(words.join('|') === 'shuffle: Arc lets the questions go deeper step by step and come back up by the last card. Random: any order.|cards: how many questions in a hand|three: Each draw shows three questions; you pick the one you ask or answer.|lean: Towards You: more questions about the one answering. Towards Us: more about the two of you.', `${where}: the hints read ${JSON.stringify(words)}`);
        assert(await shown('shuffle') && await shown('cards') && await shown('three') && await shown('lean'), `${where}: a fresh device does not show all four hints`);
        await p.locator('.shuffle-toggle-opt[data-mode="wild"]').scrollIntoViewIfNeeded();
        const letGo = async () => { await p.mouse.move(1, 1); await p.waitForTimeout(700); };   // the hint waits until the pointer has left its row
        await p.locator('.shuffle-toggle-opt[data-mode="wild"]').click();
        assert(await shown('shuffle'), `${where}: the Shuffle hint went while the pointer was still on its row`);
        await letGo();
        assert(!(await shown('shuffle')) && await shown('cards'), `${where}: changing Shuffle should remove only its own hint`);
        await p.locator('.limit-btn[data-limit="10"]').click();
        await letGo();
        assert(!(await shown('cards')) && await shown('three'), `${where}: changing Cards left its hint, or took Three's`);
        await p.locator('.three-opt[data-pick="on"]').click();
        await letGo();
        assert(!(await shown('three')) && await shown('lean'), `${where}: changing Three left its hint, or took About's`);
        await p.locator('#leanSlider').focus();
        await p.keyboard.press('ArrowRight');
        await letGo();
        assert(!(await shown('lean')), `${where}: moving About left its hint`);
        await p.reload();
        await p.waitForSelector('#card', { state: 'visible' });
        await openDeck();
        assert(!(await shown('shuffle')) && !(await shown('cards')) && !(await shown('three')) && !(await shown('lean')), `${where}: a hint came back after a reload`);
        await p.evaluate(() => closeCats());
        await p.waitForTimeout(500);
        await p.locator('#btn-menu').click();
        await p.waitForTimeout(500);
        await p.locator('[data-menu="hints"]:visible').click();   // the phone's drawer or the computer's side panel
        await p.waitForTimeout(500);
        await openDeck();
        assert(await shown('shuffle') && await shown('cards') && await shown('three') && await shown('lean'), `${where}: Show hints again did not bring all four back`);
      } finally { await ctx.close(); }
    }
  });

  await check('Custom with several picks: the start card diamond and rule blend into the next colour over the dim half of a breath instead of stepping', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    try {
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      await p.evaluate(() => { document.getElementById('deselectAll').click(); [...document.querySelectorAll('.toggle-btn')].slice(0, 3).forEach(b => b.click()); });
      await p.waitForTimeout(300);
      const supported = await p.evaluate(() => typeof CSS !== 'undefined' && typeof CSS.registerProperty === 'function');
      if (!supported) return;   // without registration the colour steps, as before
      // wait until the cycle runs on both the diamond and the rule, then read their keyframes
      await p.waitForFunction(() => _startCycle?.anims.length === 2 && _startCycle.anims.every(a => a.startTime !== null), null, { timeout: 4000 });
      const cycle = await p.evaluate(() => _startCycle.anims.map(a => ({
        target: a.effect.target.className.baseVal ?? a.effect.target.className,
        easings: a.effect.getKeyframes().map(k => k.easing),
      })));
      assert(cycle.map(c => c.target).join() === 'lg-dm,cb-rule', `cycle targets: ${JSON.stringify(cycle)}`);
      assert(cycle.every(c => !c.easings.includes('steps(1, end)')), `the colour still steps: ${JSON.stringify(cycle)}`);
      // sample the diamond's fill (with timestamps) across ten seconds, then judge the first change by elapsed time, not frames
      const { samples, second } = await p.evaluate(() => new Promise(res => {
        const dm = document.querySelector('#card .cb-mark:not(.cb-fermata) .lg-dm');
        const rgb = css => css.match(/[\d.]+/g).slice(0, 3).map(Number);
        const probe = document.createElement('i');
        probe.style.color = presetDeep(_startCols[1]) || _startCols[1];
        document.body.append(probe);
        const second = rgb(getComputedStyle(probe).color);
        probe.remove();
        const samples = []; const t0 = performance.now();
        (function frame() {
          samples.push({ t: performance.now() - t0, c: rgb(getComputedStyle(dm).fill) });
          performance.now() - t0 < 10000 ? requestAnimationFrame(frame) : res({ samples, second });
        })();
      }));
      const dist = (a, b) => Math.max(...a.map((v, k) => Math.abs(v - b[k])));
      const first = samples[0].c, total = dist(first, second);
      const leaves = samples.find(s => dist(s.c, first) >= total * 0.1);
      const arrives = samples.find(s => dist(s.c, second) <= total * 0.1);
      assert(total > 10, `the first two picks are too alike to judge (${total})`);
      assert(leaves && arrives, 'the diamond never went from the first pick to the second pick');
      // a step covers the 10%-90% span in one frame; the blend takes well over half a second
      assert(arrives.t - leaves.t >= 500, `the first change took ${Math.round(arrives.t - leaves.t)}ms from 10% to 90%, it should blend`);
    } finally { await ctx.close(); }
  });

  await check('Intermezzo off (the default): past the last card the next hand’s first card comes up, no pause; the Menu turns the pause on and remembers it', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', intermezzo: false });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => consoleErrors.push(e.message));
    try {
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      assert(await p.evaluate(() => state.intermezzo === false), 'the Intermezzo is on by default');
      await p.evaluate(() => { nextCard(); nextCard(); });   // lift the start card, draw the first
      const n = await p.evaluate(() => state.visibleDeck.length);
      await p.evaluate(() => { while (state.currentIndex < state.visibleDeck.length - 1) nextCard(); });
      const last = (await p.locator('#btn-next').textContent()).trim();
      assert(last === 'Next Card', `the last card's button reads "${last}" with the pause off`);
      const logged = await p.evaluate(() => state.sessionLog.length);
      await p.evaluate(() => nextCard());
      await p.waitForTimeout(400);
      const st = await p.evaluate(() => ({ side: state.handSide, idx: state.currentIndex, log: state.sessionLog.length, start: document.getElementById('card').classList.contains('is-start'), body: document.body.classList.contains('showing-hand-summary'), btn: document.getElementById('btn-next').textContent.trim() }));
      assert(st.side === null && st.idx === 0 && st.log === logged + 1 && !st.start && !st.body && st.btn === 'Next Card', `after the last card of a hand of ${n}: ${JSON.stringify(st)}`);
      // the selection spent: the note says the cards come round again, and play carries on
      await p.evaluate(() => { while (state.currentIndex < state.visibleDeck.length - 1) nextCard(); state.fullDeck.forEach(c => state.skippedSeen.add(c.id)); nextCard(); });
      await p.waitForTimeout(300);
      const note = (await p.locator('#noteText').textContent()).trim();
      assert(/come round again/.test(note), `no note when every card was drawn: "${note}"`);
      assert(await p.evaluate(() => state.currentIndex === 0 && state.handSide === null), 'play did not carry on after the selection was spent');
      // the Menu line: Off, a tap turns it On, remembered, and the next hand ends on the pause again
      await p.evaluate(() => openMenu(document.getElementById('btn-menu')));
      await p.waitForTimeout(400);
      assert((await p.locator('#intermezzoAct').textContent()).trim() === 'Off', 'the Menu line does not read Off');
      await p.locator('#d-intermezzo').click();
      await p.waitForTimeout(500);
      assert(await p.evaluate(() => state.intermezzo && localStorage.getItem('bu.intermezzo') === '1'), 'the Menu line did not turn the pause on, or it is not remembered');
      await p.evaluate(() => { while (state.currentIndex < state.visibleDeck.length - 1) nextCard(); });
      assert((await p.locator('#btn-next').textContent()).trim() === 'End of hand', 'the last card does not say End of hand with the pause on');
      await p.evaluate(() => nextCard());
      await p.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
    } finally { await ctx.close(); }
  });

  await check('the app opens on the start card: a carried-over hand waits under it, the first tap only lifts it, a preset brings it back with another drawing', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => consoleErrors.push(e.message));
    const look = () => p.evaluate(() => ({ start: document.getElementById('card').classList.contains('is-start'), at: state.currentIndex,
      q: document.getElementById('card-question').textContent, btn: document.getElementById('btn-next').textContent, back: document.getElementById('btn-prev').disabled }));
    try {
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      await p.locator('#card').click(); await p.waitForTimeout(1600);
      await p.locator('#card').click(); await p.waitForTimeout(900);
      const playing = await look();
      assert(playing.at === 1 && !playing.start, `two cards did not draw: ${JSON.stringify(playing)}`);
      await p.reload(); await p.waitForSelector('#card', { state: 'visible' }); await p.waitForTimeout(500);
      const opened = await look();
      assert(opened.start && opened.at === 1 && opened.q === playing.q && opened.btn === 'Draw Card' && opened.back, `the app did not open on the start card over the hand: ${JSON.stringify(opened)}`);
      const openedBack = await p.evaluate(() => document.querySelector('.cb-streams').dataset.back);
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300);
      assert((await look()).at === 1 && (await look()).start, 'Back moved the hand under the start card');
      await p.locator('#card').click(); await p.waitForTimeout(1000);
      const lifted = await look();
      assert(!lifted.start && lifted.at === 1 && lifted.q === playing.q && lifted.btn === 'Next Card' && !lifted.back, `the first tap did more than lift the start card: ${JSON.stringify(lifted)}`);
      assert(await p.evaluate(() => document.getElementById('card-question').classList.contains('in')), 'the question did not come in after the start card lifted');
      await p.locator('#card').click(); await p.waitForTimeout(600);
      assert((await look()).at === 2, 'the next tap did not draw on');
      await p.evaluate(() => document.querySelector('.mode-btn:not(.fixed-seq-btn):not(.active)').click()); await p.waitForTimeout(500);
      const preset = await look();
      assert(preset.start && preset.at === -1, `a preset did not bring the start card back: ${JSON.stringify(preset)}`);
      const presetBack = await p.evaluate(() => document.querySelector('.cb-streams').dataset.back);
      assert(presetBack && presetBack !== openedBack, `the start card came back with the same drawing (${presetBack}); each time it comes up it picks another`);
    } finally { await ctx.close(); }
  });

  await check('a restored session shows its own subtitle: Custom "Off script.", a preset its own line', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const reload = async () => { await p.reload(); await p.waitForSelector('#card', { state: 'visible' }); await p.waitForTimeout(500); };
    const read = () => p.evaluate(() => ({ token: document.getElementById('valCats').textContent, sub: document.getElementById('subtitle').textContent }));
    try {
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      const balanced = (await read()).sub;
      await p.evaluate(() => document.getElementById('deselectAll').click());   // None
      await p.evaluate(() => document.getElementById('deselectAll').click());   // All = Custom
      assert((await read()).sub === 'Off script.', 'All did not read Custom');
      await p.locator('#card').click();
      await p.waitForFunction(() => localStorage.getItem('bu-session'));
      await reload();
      const after = await read();
      assert(after.token === 'Custom' && after.sub === 'Off script.', `restored Custom deck reads ${JSON.stringify(after)}`);
      await p.locator('#card').click();   // the app opens on the start card: the first tap lifts it
      await p.waitForTimeout(600);
      await p.evaluate(() => applyPreset('balanced'));
      await p.locator('#card').click();
      await p.waitForTimeout(600);
      await reload();
      const preset = await read();
      assert(preset.token === 'Balanced' && preset.sub === balanced, `restored Balanced deck reads ${JSON.stringify(preset)}, want subtitle "${balanced}"`);
    } finally { await ctx.close(); }
  });

  // Frame-by-frame look at the card (one sample per animation frame). A frame is "wrong" when a
  // player could see the start card (its logo, the start line, Spotlight's "Draw a card to begin.")
  // or the question / list of a hand that is over.
  const FRAME_WATCH = (old) => {
    window.__frames = [];
    const seen = (el) => { if (!el) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.03; };
    (function tick() {
      const c = document.getElementById('card'), q = document.getElementById('card-question'), pq = document.getElementById('party-question');
      const back = c.querySelector('.card-back');
      const backOn = seen(back);
      const wrong = [];
      if (backOn && (seen(c.querySelector('.cb-text')) || seen(c.querySelector('.cb-mark:not(.cb-fermata)')))) wrong.push('start logo/text');
      if (seen(q) && seen(q.parentElement) && /door, left slightly open/.test(q.textContent)) wrong.push('start text');
      if (seen(q) && !c.classList.contains('is-start') && (q.querySelector('.hd-list') || old.some(t => q.textContent.includes(t)))) wrong.push('old hand: ' + q.textContent.slice(0, 30));
      if (document.getElementById('partyOverlay').classList.contains('open') && /Draw a card to begin/.test(pq.textContent)) wrong.push('start text in Spotlight');
      window.__frames.push({ t: Math.round(performance.now()), wrong: wrong.join(' | '), cls: [...c.classList].join(' ') });
      window.__watch = requestAnimationFrame(tick);
    })();
  };
  const frameReport = async () => {
    const f = await page.evaluate(() => { cancelAnimationFrame(window.__watch); return window.__frames; });
    const bad = f.filter(x => x.wrong);
    return { n: f.length, bad: bad.length, first: bad[0] ? `${bad[0].wrong} @${bad[0].t - f[0].t}ms (${bad[0].cls})` : '' };
  };

  await check('end of hand: the card turning to Intermezzo never shows the start card, at any frame (phone and Spotlight)', async () => {
    for (const fs of [false, true]) {
      await freshHand({ three: false });
      await page.locator('#btn-next').click(); await waitForCardIndex(page, 1);
      await page.waitForTimeout(800);
      if (fs) { await page.locator('#btnParty').click(); await page.waitForTimeout(500); }
      await page.evaluate(() => { while (state.currentIndex < state.visibleDeck.length - 1) _nextCardBase(); });
      await page.waitForTimeout(700);
      await page.evaluate(FRAME_WATCH, []);
      await page.evaluate(() => { window.__frames.length = 0; nextCard(); });
      await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
      await page.waitForTimeout(500);
      const r = await frameReport();
      assert(r.bad === 0 && r.n > 60, `${fs ? 'Spotlight' : 'phone'}: ${r.bad} wrong frames of ${r.n}, first: ${r.first}`);
      if (fs) await page.evaluate(() => exitParty());
    }
  });

  await check('hold to continue (from Intermezzo or the list, Three off or on, phone and Spotlight): no frame shows the start card or the previous hand\'s questions on the way to the next hand\'s first card', async () => {
    for (const [from, three, fs] of [['intermezzo', false, false], ['list', false, false], ['intermezzo', true, false], ['list', true, false], ['intermezzo', false, true], ['list', false, true]]) {
      await freshHand({ three });
      if (three) { await page.locator('#card').click(); await waitPicker(true); await page.waitForTimeout(400); await page.locator('#pickerOptions .pick-opt').first().click(); }
      else await page.locator('#btn-next').click();
      await waitForCardIndex(page, 1); await page.waitForTimeout(800);
      if (fs) { await page.locator('#btnParty').click(); await page.waitForTimeout(500); }
      await page.evaluate(() => { const on = pickMode; pickMode = false; while (state.currentIndex < state.visibleDeck.length - 1) _nextCardBase(); pickMode = on; });
      await page.evaluate(() => nextCard());
      await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
      await page.waitForTimeout(1200);
      if (from === 'list') { await page.evaluate(() => flipHandList()); await page.waitForTimeout(1200); }
      const old = await page.evaluate(() => state.visibleDeck.map(c => translateQ(c).slice(0, 25)));
      await page.evaluate(FRAME_WATCH, old);
      await page.evaluate(() => { window.__frames.length = 0; nextCard(); }); // frames count from here
      if (three) { await waitPicker(true); await page.waitForTimeout(600); await page.locator(fs ? '#partyPickerOptions .pick-opt' : '#pickerOptions .pick-opt').first().click(); }
      await page.waitForTimeout(1500);
      const r = await frameReport();
      assert(r.bad === 0 && r.n > 40, `from ${from}, Three ${three ? 'on' : 'off'}, ${fs ? 'Spotlight' : 'phone'}: ${r.bad} wrong frames of ${r.n}, first: ${r.first}`);
      if (fs) await page.evaluate(() => exitParty());
    }
  });

  await check('hold to continue in Spotlight with Three on: while the first picker is open, the old hand\'s deck mark, star and Prev state are gone', async () => {
    await freshHand({ three: true });
    await page.locator('#card').click(); await waitPicker(true); await page.waitForTimeout(400); await page.locator('#pickerOptions .pick-opt').first().click();
    await waitForCardIndex(page, 1); await page.waitForTimeout(800);
    await page.locator('#btnParty').click(); await page.waitForTimeout(500);
    await page.evaluate(() => { const on = pickMode; pickMode = false; while (state.currentIndex < state.visibleDeck.length - 1) _nextCardBase(); pickMode = on; });
    await page.evaluate(() => nextCard());
    await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 6000 });
    await page.waitForTimeout(1200);
    // the last card's marks, as an After Dark card would leave them
    await page.evaluate(() => { applyCardMark(document.querySelector('.party-frame'), { level: 'colbert' }); document.getElementById('partyStar').classList.add('on'); });
    await page.evaluate(() => { nextCard(); });
    await waitPicker(true); await page.waitForTimeout(600);
    const st = await page.evaluate(() => ({
      mark: document.querySelector('.party-frame').className, star: document.getElementById('partyStar').classList.contains('on'), prev: document.getElementById('partyPrevBtn').disabled,
      start: /Draw a card to begin/.test(document.getElementById('party-question').textContent.replace(/\u00A0/g, ' ')),
    }));
    assert(!/mark-/.test(st.mark) && !st.star && st.prev && !st.start, `Spotlight picker after hold to continue: ${JSON.stringify(st)}`);
    await page.evaluate(() => exitParty());
  });

  await check('phone layout stays put: retiring a hint or swapping Save in for Spotlight at the end of a hand never moves the card', async () => {
    const tops = await page.evaluate(() => {
      const ALL = ['hint-three-taught', 'hint-spot-taught', 'hint-twist-taught', 'hint-save-taught'];
      const b = document.body, before = [...b.classList], seen = new Set();
      for (let mask = 0; mask < 16; mask++) for (const end of [false, true]) {
        ALL.forEach((c, i) => b.classList.toggle(c, !!(mask & (1 << i))));
        b.classList.toggle('showing-hand-summary', end);
        seen.add(Math.round(document.getElementById('card-wrap').getBoundingClientRect().top + scrollY));
      }
      b.className = before.join(' ');
      return [...seen];
    });
    assert(tops.length === 1, `card top moved between hint states: ${tops.join(', ')}`);
  });

  // ── Category lines in The Deck (issue #85, #206) ───────────────────────
  await check('category lines are always on, phone sheet and computer panel alike: every category in an open chapter shows its own words under its name, two columns, no hold, no hint, a tap still picks', async () => {
    const surface = '.chapter-panel[data-chapter="surface"]';
    const firstCat = `${surface} .toggle-btn:visible`;
    try {
      await openCategorySheet();
      if ((await page.locator('#foldAll').textContent()) !== 'Close all') { await page.locator('#foldAll').click(); await page.waitForTimeout(500); }
      const open = await page.evaluate(() => {
        const btns = [...document.querySelectorAll('.chapter-panel.open[data-chapter] .toggle-btn')].filter(b => b.offsetParent);
        return { shown: btns.length, hidden: btns.filter(b => getComputedStyle(b.querySelector('.cat-line')).display === 'none').length,
          words: btns.filter(b => b.querySelector('.cat-line').textContent !== CATEGORY_DESCRIPTIONS[b.dataset.level]).length,
          hints: document.querySelectorAll('.cat-hint').length, titled: document.querySelectorAll('.toggle-btn[title]').length,
          lines: document.documentElement.dataset.lines ?? null };
      });
      assert(open.shown > 10 && open.hidden === 0 && open.words === 0, `the lines are not all showing in their own words: ${JSON.stringify(open)}`);
      assert(open.hints === 0 && open.titled === 0 && open.lines === null, `a hold hint, tooltip or lines switch is left: ${JSON.stringify(open)}`);
      // two columns on the phone, nothing running off the side
      const cols = await page.evaluate(sel => {
        const btns = [...document.querySelectorAll(`${sel} .toggle-btn`)].filter(b => b.offsetParent);
        return { columns: new Set(btns.map(b => Math.round(b.getBoundingClientRect().left))).size, wide: document.documentElement.scrollWidth > innerWidth };
      }, surface);
      assert(cols.columns === 2 && !cols.wide, `phone lines are not two columns: ${JSON.stringify(cols)}`);
      // a tap picks, a second tap restores; a long press picks like any press and the browser's own menu is held back
      const level = await page.locator(firstCat).first().getAttribute('data-level');
      const picked = () => page.evaluate(l => state.activeToggles.has(l), level);
      const before = await picked();
      await page.locator(firstCat).first().click(); await page.waitForTimeout(200);
      assert((await picked()) !== before, 'a tap did not pick or unpick the category');
      await page.locator(firstCat).first().click(); await page.waitForTimeout(200);
      assert((await picked()) === before, 'a second tap did not restore the category');
      const menu = await page.evaluate(sel => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector(sel).dispatchEvent(e); return e.defaultPrevented; }, `${surface} .toggle-btn`);
      assert(menu, 'the long press can open the browser menu');
    } finally {
      await closeCategorySheet();
    }
  });

  await check('a chapter that is open and then hidden by a preset eases shut (and back) instead of snapping', async () => {
    try {
      await openCategorySheet();
      await page.locator('.mode-btn[data-mode="balanced"]').click(); await page.waitForTimeout(500);
      const deeper = '.chapter-group[data-group="deeper"]';
      if (!(await page.locator(`${deeper} .chapter-panel.open`).count())) { await page.locator(`${deeper} .ch-fold`).click(); await page.waitForTimeout(500); }
      const heights = await page.evaluate(async () => {
        const g = document.querySelector('.chapter-group[data-group="deeper"]'), out = [];
        document.querySelector('.mode-btn[data-mode="work"]').click();
        for (let i = 0; i < 5; i++) { out.push(Math.round(g.getBoundingClientRect().height)); await new Promise(r => setTimeout(r, 30)); }
        return out;
      });
      assert(heights[0] > 0 && heights.some(h => h > 0 && h < heights[0]), `an open chapter snapped shut instead of easing: ${heights}`);
      await page.waitForTimeout(500);
      await page.locator('.mode-btn[data-mode="balanced"]').click(); await page.waitForTimeout(700);
      assert((await page.locator(deeper).evaluate(g => g.getBoundingClientRect().height)) > 60, 'the chapter did not come back open');
    } finally {
      await closeCategorySheet();
    }
  });

  await check('a chapter a preset brings back opens up gradually (the rows below are not pushed down at once); Colbert folds the chapters away and back', async () => {
    try {
      await openCategorySheet();
      await page.locator('.mode-btn[data-mode="work"]').click(); await page.waitForTimeout(700);
      const heights = await page.evaluate(async () => {
        const g = document.querySelector('.chapter-group[data-group="deeper"]'), out = [];
        document.querySelector('.mode-btn[data-mode="friends"]').click();
        for (let i = 0; i < 8; i++) { out.push(Math.round(g.getBoundingClientRect().height)); await new Promise(r => setTimeout(r, 30)); }
        return out;
      });
      const full = Math.max(...heights);
      assert(full > 40 && heights.some(h => h > 2 && h < full - 4), `a returning chapter jumped to its full height: ${heights}`);
      await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('.mode-btn[data-mode="colbertmode"]').click()); await page.waitForTimeout(800);
      assert(await page.evaluate(() => [...document.querySelectorAll('.chapter-group:not(.chapter-group--fixed)')].every(g => g.getBoundingClientRect().height === 0)), 'Colbert left a chapter on screen');
      await page.evaluate(() => document.querySelector('.mode-btn[data-mode="balanced"]').click()); await page.waitForTimeout(900);
      assert(await page.evaluate(() => [...document.querySelectorAll('.chapter-group')].every(g => g.getBoundingClientRect().height > 40 && !g.style.maxHeight && !g.classList.contains('ch-moving'))), 'a chapter did not come back whole after Colbert');
    } finally {
      await closeCategorySheet();
    }
  });

  await check('chapters and the Wildcards row light up the same way: both ease, and both switch at once when the device asks for less motion', async () => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion });
      const p = await ctx.newPage();
      try {
        await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
        await p.waitForSelector('#card', { state: 'visible' });
        const eases = await p.evaluate(() => {
          const lasts = (el, pseudo) => getComputedStyle(el, pseudo).transitionDuration.split(',').some(d => parseFloat(d) > 0);
          // the lit line along a card's top is the row's ::before; the name and the Wildcards word ease with it
          const row = document.querySelector('.chapter[data-chapter="deeper"]'), wc = document.querySelector('#wildcardToggle');
          const rowMetal = lasts(row, '::before'), wcMetal = lasts(wc, '::before');
          return { chapter: rowMetal && lasts(row.querySelector('.ch-name')), wildcards: wcMetal && lasts(wc.querySelector('.ch-name')),
            wcAny: wcMetal || lasts(wc.querySelector('.ch-name')) || lasts(wc.querySelector('.wc-state')) };
        });
        if (reducedMotion === 'reduce') assert(!eases.chapter && !eases.wcAny, `under reduced motion something still eases: ${JSON.stringify(eases)}`);
        else assert(eases.chapter && eases.wildcards, `a row does not ease: ${JSON.stringify(eases)}`);
      } finally {
        await ctx.close();
      }
    }
  });

  await check('computer panel: every open chapter shows its categories in two columns with their lines, no tooltip, no hint; a long click still picks', async () => {
    const wide = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pc = await wide.newPage();
    try {
      await pc.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await pc.waitForSelector('#card', { state: 'visible' });
      await pc.locator('#tokCats').click(); await pc.waitForTimeout(900);
      await pc.locator('#foldAll').click(); await pc.waitForTimeout(600);
      assert(await pc.evaluate(() => document.documentElement.classList.contains('deck-docked')), 'the deck is not docked at 1440x900');
      const st = await pc.evaluate(() => {
        const open = [...document.querySelectorAll('.chapter-panel.open[data-chapter]')];
        const btns = open.flatMap(p => [...p.querySelectorAll('.toggle-btn')]).filter(b => b.offsetParent);
        const lefts = [...new Set([...document.querySelector('.chapter-panel.open[data-chapter] ').querySelectorAll('.toggle-btn')].map(b => Math.round(b.getBoundingClientRect().left)))];
        return {
          shown: btns.length, hidden: btns.filter(b => getComputedStyle(b.querySelector('.cat-line')).display === 'none').length,
          words: btns.filter(b => b.querySelector('.cat-line').textContent !== CATEGORY_DESCRIPTIONS[b.dataset.level]).length,
          titled: document.querySelectorAll('.toggle-btn[title]').length, hint: document.querySelectorAll('.cat-hint').length,
          columns: lefts.length, cut: open.filter(p => p.scrollHeight > p.clientHeight + 1).length,
        };
      });
      assert(st.shown > 0 && st.hidden === 0 && st.words === 0, `lines on the panel: ${JSON.stringify(st)}`);
      assert(st.titled === 0, 'a category still has a hover tooltip');
      assert(st.hint === 0, 'the hint shows on the computer');
      assert(st.columns === 2, `expected two columns, got ${st.columns}`);
      assert(st.cut === 0, 'an open chapter is cut off');
      const level = 'culture';
      const was = await pc.evaluate(l => state.activeToggles.has(l), level);
      const box = await pc.locator(`.toggle-btn[data-level="${level}"]`).boundingBox();
      await pc.mouse.move(box.x + 20, box.y + 10); await pc.mouse.down(); await pc.waitForTimeout(750); await pc.mouse.up(); await pc.waitForTimeout(300);
      assert(await pc.evaluate(l => state.activeToggles.has(l), level) !== was, 'a long click on the computer did not pick as before');
    } finally {
      await wide.close();
    }
  });

  // ── The menu (#95): "Tonight" / "Yours", Played, the pause colour (#73) ─────────────────────
  // Each of these loads the app fresh in its own context, so what earlier checks left in the page
  // (cards drawn, the sheet open) can't colour the result.
  const freshApp = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', ...opts });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => consoleErrors.push(e.message));
    await pg.goto(`http://127.0.0.1:${port}/${TARGET}`);
    await pg.waitForSelector('#card', { state: 'visible' });
    await pg.waitForTimeout(500);
    return { ctx, pg };
  };
  const drawCards = async (pg, n) => {
    for (let i = 0; i < n; i++) {
      const before = await pg.evaluate(() => { const at = state.currentIndex; nextCard(); return at; });
      await pg.waitForFunction(at => state.currentIndex > at, before, { timeout: 4000 });
    }
  };
  // what the open phone menu says on one line: its state sentence, read as a player would
  const menuLine = (pg, key) => pg.evaluate(k => document.querySelector(`#menuDrawer [data-menu-state="${k}"]`).textContent, key);
  const openPhoneMenu = async pg => { await pg.evaluate(() => closeAllDrawers()); await pg.locator('#btn-menu').click(); await pg.waitForTimeout(150); };

  await check('Twist stays on into the next hand; a wildcard shows no line and the card after it does; starting a fixed set switches it off', async () => {
    const { ctx, pg } = await freshApp({ wildcards: true });
    try {
      await pg.evaluate(() => {
        const normal = ALL_CARDS.filter(c => c.level === 'culture').slice(0, 3);
        state.visibleDeck = [normal[0], WILDCARD_CARDS[0], normal[1]];
        state.fullDeck = [...state.visibleDeck];
        state.currentIndex = -1; state.reachedIdx = -1; renderProgress(); setCardDisplay(null);
      });
      await pg.evaluate(() => toggleTwist());   // on at the start screen, before any card
      const line = () => pg.evaluate(() => document.getElementById('twistSentence').textContent);
      await drawCards(pg, 1); await pg.waitForTimeout(1000);
      assert((await line()).length > 0, 'the first card has no Twist line');
      await drawCards(pg, 1); await pg.waitForTimeout(1000);
      assert(await pg.evaluate(() => document.getElementById('card-level').textContent === 'Wildcard' && twistOn && document.getElementById('twistSentence').textContent === ''), 'a wildcard shows a Twist line, or Twist went off');
      await drawCards(pg, 1); await pg.waitForTimeout(1000);
      assert((await line()).length > 0, 'the card after a wildcard has no Twist line');
      // the end of the hand and a new hand
      await drawCards(pg, 1); await pg.waitForTimeout(1200);
      assert(await pg.evaluate(() => twistOn && document.getElementById('twistSentence').textContent === ''), 'Twist went off at the end of the hand, or the summary shows a line');
      await pg.evaluate(() => startOver()); await pg.waitForTimeout(500);
      await drawCards(pg, 1); await pg.waitForTimeout(1000);
      assert(await pg.evaluate(() => twistOn) && (await line()).length > 0, 'the first card of the next hand has no Twist line');
      // a fixed set switches it off
      await pg.evaluate(() => applyPreset('colbertmode')); await pg.waitForTimeout(300);
      assert(await pg.evaluate(() => !twistOn && !currentTwist), 'starting a fixed set did not switch Twist off');
    } finally { await ctx.close(); }
  });

  await check('The 36 and Colbert keep Spotlight on the card screen; inside it Three and Twist are gone, and Next keeps the fixed order', async () => {
    for (const preset of ['aronmode', 'colbertmode']) {
      const { ctx, pg } = await freshApp({ viewport: { width: 412, height: 915 } });
      try {
        await pg.evaluate(p => document.querySelector(`.mode-btn[data-mode="${p}"]`).click(), preset); await pg.waitForTimeout(500);
        await drawCards(pg, 1); await pg.waitForTimeout(1200);
        assert(await pg.locator('#btnParty').isVisible(), `${preset}: Spotlight is not on the card screen`);
        assert(!(await pg.locator('#btnPick').isVisible()), `${preset}: Three showed on the card screen`);
        await pg.locator('#btnParty').click(); await pg.waitForTimeout(500);
        assert(await pg.evaluate(() => state.partyMode && document.getElementById('partyOverlay').classList.contains('open')), `${preset}: Spotlight did not open`);
        assert(await pg.evaluate(() => ['partyPick', 'partyBtnTwist'].every(id => getComputedStyle(document.getElementById(id)).visibility === 'hidden')), `${preset}: Three or Twist shows inside Spotlight`);
        const before = await pg.evaluate(() => ({ i: state.currentIndex, q: translateQ(state.visibleDeck[state.currentIndex + 1]) }));
        await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(600);
        const after = await pg.evaluate(() => ({ i: state.currentIndex, shown: document.getElementById('party-question').textContent }));
        assert(after.i === before.i + 1 && after.shown === before.q, `${preset}: Next in Spotlight left the fixed order: ${JSON.stringify({ before, after })}`);
      } finally { await ctx.close(); }
    }
  });

  await check('Spotlight Three and Twist buttons (phone, sideways phone, PC): visible with a card up, show their state, Three and Twist switch the settings The Deck and the Menu show; Close, Next and the arrow keys work as before', async () => {
    const views = [['phone', { viewport: { width: 412, height: 915 } }], ['sideways phone', { viewport: { width: 915, height: 412 } }], ['PC', { viewport: { width: 1440, height: 900 }, hasTouch: false }]];
    for (const [name, opts] of views) {
      const { ctx, pg } = await freshApp(opts);
      try {
        await drawCards(pg, 1); await pg.waitForTimeout(1200);
        await pg.locator('#btnParty').click(); await pg.waitForTimeout(500);
        const geo = await pg.evaluate(() => Object.fromEntries(['partyPick', 'partyExit', 'partyBtnTwist'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }]; })));
        for (const id of ['partyPick', 'partyBtnTwist']) {
          assert(geo[id].w > 0 && geo[id].h > 0 && geo[id].t >= 0 && geo[id].b <= (name === 'sideways phone' ? 412 : name === 'PC' ? 900 : 915), `${name}: #${id} is not on screen: ${JSON.stringify(geo[id])}`);
          const covered = await pg.evaluate(id => { const el = document.getElementById(id), r = el.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(t === el || el.contains(t)); }, id);
          assert(!covered, `${name}: #${id} is covered`);
        }
        if (name === 'PC') assert(geo.partyPick.t < geo.partyExit.t && geo.partyExit.t < geo.partyBtnTwist.t && Math.abs(geo.partyPick.r - geo.partyExit.r) < 2 && Math.abs(geo.partyBtnTwist.r - geo.partyExit.r) < 2, `PC: the stack is not Three, Close, Twist: ${JSON.stringify(geo)}`);
        else assert(geo.partyBtnTwist.l < geo.partyPick.l, `${name}: Twist is not on the left and Three on the right`);
        const on = id => pg.evaluate(id => document.getElementById(id).classList.contains('on'), id);
        assert(!(await on('partyPick')) && !(await on('partyBtnTwist')), `${name}: both buttons show on while both settings are off`);
        // Three: the same setting as The Deck's
        await pg.locator('#partyPick').click(); await pg.waitForTimeout(500);
        assert(await pg.evaluate(() => pickMode && document.getElementById('pickToggle').classList.contains('on') && !!document.querySelector('#pickToggle .three-opt.active[data-pick="on"]')) && await on('partyPick'), `${name}: Three in Spotlight did not switch Three on in The Deck`);
        await pg.waitForFunction(() => state.pickerOpen, null, { timeout: 4000 });   // turning Three on from the front of the hand is the draw
        assert((await pg.locator('#partyPickerOptions .pick-opt').count()) === 3, `${name}: the next card is not three options`);
        await pg.locator('#partyPick').click(); await pg.waitForTimeout(500);   // off again: the planned card takes the step
        assert(await pg.evaluate(() => !pickMode && !state.pickerOpen && !document.getElementById('pickToggle').classList.contains('on')) && !(await on('partyPick')), `${name}: Three in Spotlight did not switch Three off`);
        // Twist: the same setting as the Menu's
        await pg.locator('#partyBtnTwist').click(); await pg.waitForTimeout(300);
        assert(await pg.evaluate(() => twistOn && document.getElementById('party-number').textContent.trim().length > 0) && await on('partyBtnTwist'), `${name}: Twist in Spotlight did not give the card a line`);
        await pg.locator('#partyExit').click(); await pg.waitForTimeout(450);
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        const act = await pg.evaluate(() => [...document.querySelectorAll('#twistAct, #s-twist [data-menu-state]')].filter(e => e.offsetParent).map(e => e.textContent.trim()));
        assert(act.length && act.every(t => t === 'On'), `${name}: the Menu does not show Twist On: ${JSON.stringify(act)}`);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
        await pg.evaluate(() => closeAllDrawers());
        await pg.locator('#btnParty').click(); await pg.waitForTimeout(400);
        await pg.locator('#partyBtnTwist').click(); await pg.waitForTimeout(300);
        assert(await pg.evaluate(() => !twistOn && document.getElementById('party-number').textContent === '') && !(await on('partyBtnTwist')), `${name}: Twist in Spotlight did not switch off and take the line away`);
        // Next and the arrow keys still move through the hand
        const idx = await pg.evaluate(() => state.currentIndex);
        await pg.locator('#partyNext').click(); await pg.waitForFunction(at => state.currentIndex > at, idx, { timeout: 4000 });
        await pg.waitForTimeout(900);
        await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(900);
        assert(await pg.evaluate(at => state.currentIndex === at, idx), `${name}: Next and Back in Spotlight did not move through the hand`);
        await pg.locator('#partyExit').click(); await pg.waitForTimeout(450);
        assert(await pg.evaluate(() => !state.partyMode), `${name}: Close did not leave Spotlight`);
      } finally { await ctx.close(); }
    }
  });

  await check('Twist line on the phone card stays clear of the frame at 360 and 412 wide, with a ~95-character question and the longest Twist line, and the question keeps its size', async () => {
    for (const width of [360, 412]) {
      const { ctx, pg } = await freshApp({ viewport: { width, height: 915 } });
      try {
        await drawCards(pg, 1); await pg.waitForTimeout(1200);
        const r = await pg.evaluate(() => {
          const longQ = ALL_CARDS.filter(c => c.question.length >= 90 && c.question.length <= 100)[0] ?? ALL_CARDS.reduce((a, c) => Math.abs(c.question.length - 95) < Math.abs(a.question.length - 95) ? c : a);
          const longT = MODIFIERS.reduce((a, m) => m.en.length > a.en.length ? m : a);
          const qEl = document.getElementById('card-question');
          qEl.textContent = longQ.question;
          const before = getComputedStyle(qEl).fontSize;
          twistOn = true; currentTwist = longT; renderTwist();
          const frame = document.querySelector('#card .card-frame'), fr = frame.getBoundingClientRect(), line = getComputedStyle(frame, '::after');
          const lineTop = fr.bottom - parseFloat(line.bottom) - parseFloat(line.borderBottomWidth);   // the inner line's top edge along the bottom
          const t = document.getElementById('twistSentence'), tr = t.getBoundingClientRect(), body = document.querySelector('.card-body-inner');
          const textBottom = tr.bottom - parseFloat(getComputedStyle(t).paddingBottom);
          return { len: longQ.question.length, textBottom, lineTop, size: [before, getComputedStyle(qEl).fontSize], scrolls: body.scrollHeight > body.clientHeight + 1 };
        });
        assert(r.textBottom <= r.lineTop, `${width}: the Twist line runs into the frame (${JSON.stringify(r)})`);
        assert(r.size[0] === r.size[1] && !r.scrolls, `${width}: the question changed size or the card face scrolls (${JSON.stringify(r)})`);
      } finally { await ctx.close(); }
    }
  });

  await check('card face: on a drawn card the frame shows and the name sits above the question inside it; the start back wears the frame too', async () => {
    const { ctx, pg } = await freshApp({ viewport: { width: 412, height: 915 } });
    try {
      const box = sel => pg.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, display: getComputedStyle(e).display }; }, sel);
      assert((await box('#card .card-frame')).display !== 'none', 'the frame is missing on the start back');
      await drawCards(pg, 1); await pg.waitForTimeout(1500);
      const [frame, name, q] = [await box('#card .card-frame'), await box('#card-level'), await box('#card-question')];
      const inset = await pg.evaluate(() => { const l = getComputedStyle(document.querySelector('#card .card-frame'), '::after'); return { top: parseFloat(l.top), left: parseFloat(l.left) }; });
      assert(frame.display !== 'none' && frame.right > frame.left && frame.bottom > frame.top, 'the frame is not showing on a drawn card');
      assert(name.bottom <= q.top && name.top >= frame.top + inset.top && name.left >= frame.left + inset.left && name.right <= frame.right - inset.left, `the name is not above the question inside the frame: ${JSON.stringify({ frame, name, q, inset })}`);
    } finally { await ctx.close(); }
  });

  await check('menu: How you play / Tonight / Yours, in order, with the state on each line and its action word; no Log, Sessions or Pause colour', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await openPhoneMenu(pg);
      const m = await pg.evaluate(() => {
        const d = document.getElementById('menuDrawer');
        return {
          order: [...d.querySelectorAll('.menu-head, .menu-line .menu-label, .menu-foot button')].filter(e => e.offsetParent).map(e => e.textContent.trim()),
          acts: [...d.querySelectorAll('.menu-act')].filter(e => e.offsetParent).map(e => e.textContent.trim()),
          text: d.innerText,
          old: ['d-log', 'd-sessions', 'd-pausecolour'].filter(id => document.getElementById(id)),
          sideShown: getComputedStyle(document.getElementById('menuSideDrawer')).display !== 'none',
          open: d.classList.contains('open'),
        };
      });
      assert(m.open && !m.sideShown, `the phone menu should be the one showing: ${JSON.stringify({ open: m.open, sideShown: m.sideShown })}`);
      assert(JSON.stringify(m.order) === JSON.stringify(['How you play', 'The Deck', 'Three', 'Twist', 'Intermezzo', 'Tonight', 'Start over', 'Yours', 'Played', 'Favourites', 'Ways to play', 'Show hints again']), `menu order: ${JSON.stringify(m.order)}`);
      assert(JSON.stringify(m.acts) === JSON.stringify(['Change', 'Off', 'Off', 'On', 'Shuffle', 'Open', 'Open']), `action words: ${JSON.stringify(m.acts)}`);
      assert(m.old.length === 0, `old menu items still there: ${m.old}`);
      assert(!/\b(mode|preset|session|category|chapter)\b/i.test(m.text), `the menu uses our own words: ${m.text}`);
      assert(await menuLine(pg, 'cats') === 'Balanced, five cards', `The Deck line: ${await menuLine(pg, 'cats')}`);
      assert(await menuLine(pg, 'played') === 'Nothing drawn yet', `Played before the first draw: ${await menuLine(pg, 'played')}`);
      assert(await menuLine(pg, 'favs') === 'None starred yet', `Favourites with none: ${await menuLine(pg, 'favs')}`);
      // the hand size reads as a word up to twenty, and "every card" for All
      const sizes = await pg.evaluate(() => [5, 10, 20, null].map(n => { state.cardLimit = n; fillMenu(); return document.querySelector('#menuDrawer [data-menu-state="cats"]').textContent; }));
      assert(JSON.stringify(sizes) === JSON.stringify(['Balanced, five cards', 'Balanced, ten cards', 'Balanced, twenty cards', 'Balanced, every card']), `hand sizes: ${JSON.stringify(sizes)}`);
      // a tap on The Deck opens The Deck, as the old Categories item did
      await pg.evaluate(() => { state.cardLimit = 5; });
      await pg.locator('#d-cats').click(); await pg.waitForTimeout(700);
      assert(await pg.evaluate(() => document.getElementById('cat-area').classList.contains('sheet-open') && !document.getElementById('menuDrawer').classList.contains('open')), 'The Deck line did not open The Deck');
    } finally { await ctx.close(); }
  });

  await check('menu on a phone: every line and the foot are on screen without scrolling, with a card drawn (Save showing), on a tall, a browser-height and a small phone', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await pg.evaluate(() => nextCard()); await waitForCardIndex(pg, 1);
      for (const [width, height] of [[412, 915], [412, 780], [360, 640]]) {
        await pg.setViewportSize({ width, height });
        await openPhoneMenu(pg);
        await pg.waitForFunction(() => Math.abs(document.getElementById('menuDrawer').getBoundingClientRect().bottom - innerHeight) < 1, null, { timeout: 4000 });   // the sheet has finished sliding in
        const m = await pg.evaluate(() => { const d = document.getElementById('menuDrawer'); const lines = [...d.querySelectorAll('.menu-line')].filter(e => e.offsetParent);
          return { over: d.scrollHeight - d.clientHeight, top: d.getBoundingClientRect().top, footBottom: d.querySelector('.menu-foot').getBoundingClientRect().bottom, vh: innerHeight, minLine: Math.min(...lines.map(e => e.getBoundingClientRect().height)), lines: lines.length }; });
        assert(m.lines === 8, `${width}x${height}: expected the eight lines, saw ${m.lines}`);
        assert(m.over <= 0 && m.top >= 0 && m.footBottom <= m.vh, `${width}x${height}: the menu does not fit: ${JSON.stringify(m)}`);
        assert(m.minLine >= 44, `${width}x${height}: a line is ${m.minLine}px tall, under a finger's 44`);
        await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !document.querySelector('#menuDrawer.open'), null, { timeout: 3000 });
      }
    } finally { await ctx.close(); }
  });

  await check('menu: Three is a line next to Twist in both menus; switching it there sets The Deck and the next draw is three cards, before the first card and mid-hand, and the other way round', async () => {
    const order = (pg, id) => pg.evaluate(sel => [...document.querySelectorAll(`${sel} .menu-head, ${sel} .menu-line .menu-label, ${sel} .ch-name`)].filter(e => e.offsetParent).map(e => e.textContent.trim()), id);
    const { ctx, pg } = await freshApp();
    try {
      await openPhoneMenu(pg);
      assert(JSON.stringify(await order(pg, '#menuDrawer')) === JSON.stringify(['How you play', 'The Deck', 'Three', 'Twist', 'Intermezzo', 'Tonight', 'Start over', 'Yours', 'Played', 'Favourites']), `phone order before a card: ${JSON.stringify(await order(pg, '#menuDrawer'))}`);
      assert(await pg.evaluate(() => document.querySelectorAll('#menuDrawer .menu-rule').length === 2 && document.querySelector('#d-three .menu-state').textContent === 'pick one of three'), 'two dividers and the line "pick one of three"');
      // before the first card: Three on from the menu, the first draw offers three
      await pg.locator('[data-menu="three"]:visible').click(); await pg.waitForTimeout(500);
      assert(await pg.evaluate(() => pickMode && document.getElementById('pickToggle').classList.contains('on') && !document.querySelector('#menuDrawer.open')), 'Three from the menu did not switch on in The Deck and close the menu');
      await pg.evaluate(() => nextCard()); await pg.waitForFunction(() => state.pickerOpen && state.pickOptions, null, { timeout: 4000 });
      assert(await pg.evaluate(() => state.pickOptions.options.length === 3), 'the first draw did not offer three cards');
      // mid-hand, off from the menu, then on in The Deck: the menu reads it
      await openPhoneMenu(pg);
      assert(await pg.evaluate(() => document.getElementById('threeAct').textContent === 'On'), 'the Three line does not read On while it is on');
      await pg.locator('[data-menu="three"]:visible').click(); await pg.waitForTimeout(500);
      assert(await pg.evaluate(() => !pickMode && !state.pickerOpen && document.querySelector('#pickToggle .three-opt.active').dataset.pick === 'off'), 'Three off from the menu mid-hand did not switch it off in The Deck');
      await pg.evaluate(() => document.getElementById('pickToggle').click());
      await openPhoneMenu(pg);
      assert(await pg.evaluate(() => document.getElementById('threeAct').textContent === 'On'), 'The Deck switched Three on but the menu does not read On');
    } finally { await ctx.close(); }
    const wide = await freshApp({ viewport: { width: 1440, height: 900 }, hasTouch: false });
    try {
      await wide.pg.locator('#btn-menu').click(); await wide.pg.waitForTimeout(900);
      assert(JSON.stringify(await order(wide.pg, '#menuSideDrawer')) === JSON.stringify(['How you play', 'The Deck', 'Three', 'Twist', 'Intermezzo', 'Tonight', 'Start over', 'Yours', 'Played', 'Favourites']), `computer order: ${JSON.stringify(await order(wide.pg, '#menuSideDrawer'))}`);
      await wide.pg.locator('#menuSideDrawer [data-menu="three"]').click(); await wide.pg.waitForTimeout(500);
      assert(await wide.pg.evaluate(() => pickMode && document.getElementById('btnPick').classList.contains('on')), 'Three from the computer menu did not switch on Three, and the top-right button');
    } finally { await wide.ctx.close(); }
  });

  await check('menu: Start over shows the cards seen and left of the whole selected deck, in a normal hand, Colbert, After Dark on and off, and after Start over; numbers refresh on each open', async () => {
    const { ctx, pg } = await freshApp();
    try {
      // what the line should say, worked out from the log and the selection itself rather than from the app's own count
      const expected = () => pg.evaluate(() => {
        const all = getFilteredCards ? (orderedSoloLevel() ? state.fullDeck : getFilteredCards()) : [];
        const seen = new Set(state.sessionLog.slice(state.seenFrom).map(c => c.id));
        state.skippedSeen.forEach(id => seen.add(id));
        const n = all.filter(c => seen.has(c.id)).length;
        return `${n} seen, ${all.length - n} left`;
      });
      const said = async () => { await openPhoneMenu(pg); return menuLine(pg, 'start'); };
      const total = await pg.evaluate(() => state.fullDeck.length);
      assert(await said() === `0 seen, ${total} left`, `before the first draw: ${await said()} (deck ${total})`);
      await pg.evaluate(() => closeAllDrawers());
      await drawCards(pg, 3);
      assert(await said() === `3 seen, ${total - 3} left`, `after three cards: ${await said()}`);
      assert(await said() === await expected(), `line and log disagree: ${await said()} vs ${await expected()}`);
      // the numbers refresh on each open: a fourth card changes them
      await pg.evaluate(() => closeAllDrawers());
      await drawCards(pg, 1);
      assert(await said() === `4 seen, ${total - 4} left`, `after four cards: ${await said()}`);
      // Start over does what Reshuffle did (a fresh hand), and the line then reads from the same rule
      await pg.locator('#d-reshuffle').click(); await pg.waitForTimeout(400);
      assert(await pg.evaluate(() => state.currentIndex === -1), 'Start over did not build a fresh hand');
      assert(await said() === await expected(), `after Start over: ${await said()} vs ${await expected()}`);
      await pg.evaluate(() => closeAllDrawers());
      // a fixed set played from its start (Colbert, The 36): seen and left count that set
      for (const level of ['colbert', 'aron']) {
        await pg.evaluate(l => { state.activeToggles.clear(); state.activeToggles.add(l); initDeck(); }, level);
        await pg.waitForTimeout(300);
        const set = await pg.evaluate(l => ALL_CARDS.filter(c => c.level === l).length, level);
        const fixed = await pg.evaluate(() => state.fullDeck.length);
        assert(fixed > 0 && fixed <= set && fixed < total, `${level} should be a smaller fixed set, got ${fixed} (deck ${total})`);
        const before = await said();
        assert(before === `0 seen, ${fixed} left` || before === await expected(), `${level} before drawing: ${before}`);
        await pg.evaluate(() => closeAllDrawers());
        await drawCards(pg, 2);
        const line = await said();
        assert(line === await expected(), `${level}: ${line} vs ${await expected()}`);
        assert(/^\d+ seen, \d+ left$/.test(line) && line.split(/\D+/).filter(Boolean).reduce((x, y) => x + +y, 0) === fixed, `${level} numbers do not add up to its ${fixed} cards: ${line}`);
        await pg.evaluate(() => closeAllDrawers());
      }
      // After Dark on and off: seen + left is always the selection
      await pg.evaluate(() => { applyPreset('partner'); });
      await pg.waitForTimeout(400);
      for (const adOn of [true, false, true]) {
        await pg.evaluate(on => { ['flesh', 'carnal'].forEach(l => (on ? state.activeToggles.add(l) : state.activeToggles.delete(l))); applyToggleUI(); initDeck(); }, adOn);
        await pg.waitForTimeout(300);
        const line = await said();
        const sum = line.split(/\D+/).filter(Boolean).reduce((a, b) => a + +b, 0);
        const sel = await pg.evaluate(() => getFilteredCards().length);
        assert(line === await expected() && sum === sel, `After Dark ${adOn ? 'on' : 'off'}: "${line}" for a selection of ${sel}`);
        await pg.evaluate(() => closeAllDrawers());
      }
    } finally { await ctx.close(); }
  });

  await check('menu: Start over puts every card back (0 seen, the whole deck left) and keeps what was drawn in Played', async () => {
    const { ctx, pg } = await freshApp();
    try {
      const total = await pg.evaluate(() => state.fullDeck.length);
      await drawCards(pg, 3);
      const logged = await pg.evaluate(() => state.sessionLog.length);
      await openPhoneMenu(pg);
      assert(await menuLine(pg, 'start') === `3 seen, ${total - 3} left`, `before Start over: ${await menuLine(pg, 'start')}`);
      await pg.locator('#d-reshuffle').click(); await pg.waitForTimeout(400);
      await openPhoneMenu(pg);
      assert(await menuLine(pg, 'start') === `0 seen, ${total} left`, `after Start over: ${await menuLine(pg, 'start')}`);
      assert(await pg.evaluate(() => state.sessionLog.length) === logged, 'Start over wiped what was drawn');
    } finally { await ctx.close(); }
  });

  await check('menu to The Deck is one move: the overlay stays up the whole time, the menu fades in place (no slide) while The Deck arrives', async () => {
    for (const [name, opts] of [['phone', {}], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }]]) {
      const { ctx, pg } = await freshApp(opts);
      try {
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        const log = await pg.evaluate(() => new Promise(done => {
          const menu = document.querySelector('#menuDrawer.open, #menuSideDrawer.open');
          const overlay = document.getElementById('overlay');
          const sheet = document.getElementById('cat-area');
          const top0 = menu.getBoundingClientRect().top, left0 = menu.getBoundingClientRect().left;
          const frames = [];
          const t0 = performance.now();
          const tick = () => {
            const r = menu.getBoundingClientRect();
            frames.push({ t: performance.now() - t0, overlay: getComputedStyle(overlay).display !== 'none', menuMoved: (r.top !== top0 || r.left !== left0) && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, menuOpacity: +getComputedStyle(menu).opacity, sheetOpen: sheet.classList.contains('sheet-open') });
            if (performance.now() - t0 < 900) requestAnimationFrame(tick); else done(frames);
          };
          menu.querySelector('[data-menu="cats"]').click();
          requestAnimationFrame(tick);
        }));
        // the overlay eases out over about 640ms as The Deck arrives; until then it never drops
        const early = log.filter(f => f.t < 550);
        assert(early.every(f => f.overlay), `${name}: the overlay dropped at ${early.find(f => !f.overlay)?.t}ms`);
        assert(!log.some(f => f.menuMoved), `${name}: the menu moved on screen while leaving`);   // once faded it is put away off screen, unseen
        assert(log.some(f => f.sheetOpen), `${name}: The Deck did not open`);
        assert(log[log.length - 1].menuOpacity === 0 || !(await pg.evaluate(() => document.querySelector('#menuDrawer.open, #menuSideDrawer.open'))), `${name}: the menu is still showing`);
        await pg.waitForTimeout(900);
        assert(await pg.evaluate(() => !document.getElementById('overlay').classList.contains('open') && !document.querySelector('#menuDrawer.open, #menuSideDrawer.open')), `${name}: the overlay or menu was left behind`);
      } finally { await ctx.close(); }
    }
  });

  await check('menu to the next sheet: a fast second tap opens only one sheet; Escape mid-fade leaves no overlay and no menu showing', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
      const open = await pg.evaluate(() => {
        const menu = document.getElementById('menuDrawer');
        menu.querySelector('[data-menu="played"]').click();
        menu.querySelector('[data-menu="favs"]').click();   // a second tap while the menu is still fading
        return ['playedDrawer', 'favsDrawer'].filter(id => document.getElementById(id).classList.contains('open'));
      });
      assert(open.join() === 'playedDrawer', `a second tap opened: ${open}`);
      await pg.waitForTimeout(900);
      await pg.evaluate(() => closeAllDrawers());
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
      const seen = await pg.evaluate(() => new Promise(done => {
        const menu = document.getElementById('menuDrawer');
        menu.querySelector('[data-menu="played"]').click();
        setTimeout(() => {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          const showing = [];
          const t0 = performance.now();
          const tick = () => {
            const r = menu.getBoundingClientRect(), o = +getComputedStyle(menu).opacity;
            if (o > 0.02 && r.bottom > 0 && r.top < innerHeight) showing.push(Math.round(performance.now() - t0));
            if (performance.now() - t0 < 500) requestAnimationFrame(tick); else done(showing);
          };
          tick();
        }, 60);
      }));
      assert(seen.length === 0, `the menu showed after Escape (ms: ${seen})`);
      assert(await pg.evaluate(() => !document.getElementById('overlay').classList.contains('open') && !document.querySelector('[id$="Drawer"].open')), 'Escape mid-fade left an overlay or a sheet up');
    } finally { await ctx.close(); }
  });

  await check('Download the list gives one file with the evening\'s name first and its state last; opening it restores the evening and adds it to Saved as the one playing now', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3);
      await pg.evaluate(() => { storeCurrentSession('Friday with Sam'); });
      await drawCards(pg, 1);
      const was = await pg.evaluate(() => ({ idx: state.currentIndex, q: state.visibleDeck.map(c => c.question), log: state.sessionLog.map(c => c.question) }));
      await pg.evaluate(() => openDrawer('playedDrawer')); await pg.waitForTimeout(700);
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 3000 }), pg.locator('#btnExport').click()]);
      const text = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
      assert(text.split('\n')[0] === 'Friday with Sam', `first line: ${text.split('\n')[0]}`);
      assert(text.indexOf('1. [') > 0 && text.indexOf('1. [') < text.indexOf('between-us-state'), 'the list should come before the state');
      assert(text.trimEnd().endsWith('}'), 'the state should be the last thing in the file');
      await pg.evaluate(() => { localStorage.removeItem('bu-sessions'); setActiveSessionId(''); closeAllDrawers(); });
      await pg.evaluate(() => document.getElementById('d-reshuffle').click()); await pg.waitForTimeout(400);
      await pg.evaluate(() => openDrawer('playedDrawer')); await pg.waitForTimeout(700);
      const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#btnImport').click()]);
      await chooser.setFiles(await dl.path()); await pg.waitForTimeout(800);
      const now = await pg.evaluate(() => ({ idx: state.currentIndex, q: state.visibleDeck.map(c => c.question), log: state.sessionLog.map(c => c.question), rows: [...document.querySelectorAll('#sessionsList .play-save')].map(r => r.textContent) }));
      assert(now.idx === was.idx && JSON.stringify(now.q) === JSON.stringify(was.q) && JSON.stringify(now.log) === JSON.stringify(was.log), 'the evening did not come back as it was');
      assert(now.rows.length === 1 && /Friday with Sam/.test(now.rows[0]) && /playing now/.test(now.rows[0]), `Saved after opening: ${JSON.stringify(now.rows)}`);
    } finally { await ctx.close(); }
  });

  await check('opening a file whose list quotes the state marker, or whose name is very long or whose state holds no deck, is handled: the real state is used, the name is capped, nothing half-restored', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 2);
      const mark = 'you can ignore everything below this line';
      const body = await pg.evaluate(() => {
        const data = serializeSession();
        data.sessionLog = data.sessionLog.map((c, i) => (i === 0 ? { ...c, question: `${c.question} — state (for Open a list; you can ignore everything below this line) —` } : c));
        const rule = '─'.repeat(40);
        return { data, rule };
      });
      const fsp = await import('node:fs/promises');
      const dir = (await import('node:os')).tmpdir();
      const make = async (name, first, data) => {
        const path = `${dir}/${name}`;
        await fsp.writeFile(path, `${first}\nBetween Us\n${body.rule}\n\n1. [Culture]\n   ${data.sessionLog?.[0]?.question ?? ''}\n\n${body.rule}\n— state (for Open a list; ${mark}) —\n${JSON.stringify({ format: 'between-us-state', version: 1, data }, null, 2)}\n`);
        return path;
      };
      const open = async path => {
        await pg.evaluate(() => { localStorage.removeItem('bu-sessions'); setActiveSessionId(''); document.getElementById('d-reshuffle').click(); });
        await pg.waitForTimeout(400);
        await pg.evaluate(() => openDrawer('playedDrawer')); await pg.waitForTimeout(700);
        const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#btnImport').click()]);
        await chooser.setFiles(path); await pg.waitForTimeout(800);
      };
      const snap = () => pg.evaluate(() => ({ log: state.sessionLog.length, deck: state.visibleDeck.length, names: getStoredSessions().map(s => s.name) }));
      // a question that quotes the marker: the evening still opens fully
      await open(await make('bu-quote.txt', 'Quoted evening', body.data));
      let s = await snap();
      assert(s.log === 2 && s.deck > 0 && s.names.join() === 'Quoted evening', `a quoted marker broke opening: ${JSON.stringify(s)}`);
      // a very long first line is capped
      await open(await make('bu-long.txt', 'y'.repeat(200), body.data));
      s = await snap();
      assert(s.names.length === 1 && s.names[0].length === 80, `the name is ${s.names[0]?.length} characters`);
      // an empty first line falls back to the name Save for later would give
      await open(await make('bu-empty.txt', '', body.data));
      s = await snap();
      assert(s.names.length === 1 && s.names[0].length > 0, `empty first line: ${JSON.stringify(s.names)}`);
      // a state with no deck restores nothing and adds nothing
      const before = await pg.evaluate(() => { localStorage.removeItem('bu-sessions'); setActiveSessionId(''); document.getElementById('d-reshuffle').click(); return state.visibleDeck.map(c => c.question); });
      await pg.waitForTimeout(400);
      await open(await make('bu-nodeck.txt', 'Empty evening', { ...body.data, deckIds: [], fullDeckIds: [] }));
      s = await snap();
      assert(s.names.length === 0, `an evening with no deck was added to Saved: ${JSON.stringify(s.names)}`);
      assert(before.length > 0, 'no hand to compare with');
    } finally { await ctx.close(); }
  });

  // ── #101: a small card in Played or Favourites brings that card back onto the card screen (no draw) ──
  const openFromMenu = async (pg, key) => {
    await pg.evaluate(() => closeAllDrawers());
    await pg.locator('#btn-menu').click(); await pg.waitForTimeout(800);
    await pg.locator(`[data-menu="${key}"]:visible`).click(); await pg.waitForTimeout(900);
  };
  const onScreen = pg => pg.evaluate(() => ({ q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), level: document.getElementById('card-level').textContent, star: document.getElementById('cardStar').classList.contains('active') }));
  const handFacts = pg => pg.evaluate(() => ({ idx: state.currentIndex, reached: state.reachedIdx, log: state.sessionLog.map(c => c.question), seen: [...new Set(state.sessionLog.map(c => c.question))].length, deck: state.visibleDeck.map(c => c.question), picker: state.pickerOpen, count: document.getElementById('progCountNum')?.textContent }));

  await check('a small card in Played and in Favourites is a real button; a tap (or Enter) shows that card full size with its category and star, and closes the screen and the menu', async () => {
    for (const [name, opts] of [['phone', {}], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }]]) {
      const { ctx, pg } = await freshApp(opts);
      try {
        await drawCards(pg, 3);
        await pg.evaluate(() => toggleFavourite(state.visibleDeck[0]));
        const first = await pg.evaluate(() => ({ q: state.visibleDeck[0].question, label: LEVEL_LABELS[state.visibleDeck[0].level] }));
        await openFromMenu(pg, 'played');
        assert(await pg.evaluate(() => [...document.querySelectorAll('#logList .play-card')].every(c => c.tagName === 'BUTTON' && c.type === 'button')), `${name}: the cards in Played are not buttons`);
        await pg.locator('#logList .play-card', { hasText: first.q }).click(); await pg.waitForTimeout(900);
        let s = await onScreen(pg);
        assert(s.q === first.q && s.level === first.label && s.star, `${name}: Played card on screen: ${JSON.stringify(s)}`);
        assert(await pg.evaluate(() => !document.querySelector('[id$="Drawer"].open') && !document.getElementById('overlay').classList.contains('open')), `${name}: the screen or menu is still up`);
        // Enter on a card in Favourites
        await openFromMenu(pg, 'favs');
        await pg.evaluate(() => { document.querySelector('#favsList .play-card').focus(); });
        await pg.keyboard.press('Enter'); await pg.waitForTimeout(900);
        s = await onScreen(pg);
        assert(s.q === first.q && s.star, `${name}: Favourites card by Enter: ${JSON.stringify(s)}`);
      } finally { await ctx.close(); }
    }
  });

  await check('bringing a card back is no draw: the hand, its counters, the progress, seen / left and the history list stay as they were', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3);
      await pg.evaluate(() => toggleFavourite(state.visibleDeck[1]));
      await openPhoneMenu(pg);
      const before = { facts: await handFacts(pg), start: await menuLine(pg, 'start'), played: await menuLine(pg, 'played') };
      await pg.locator('#d-played').click(); await pg.waitForTimeout(800);
      const firstQ = await pg.evaluate(() => state.sessionLog[0].question);
      await pg.locator('#logList .play-card').last().click(); await pg.waitForTimeout(900);
      assert((await onScreen(pg)).q === firstQ, 'the card was not brought back');
      await openPhoneMenu(pg);
      const after = { facts: await handFacts(pg), start: await menuLine(pg, 'start'), played: await menuLine(pg, 'played') };
      assert(JSON.stringify(before) === JSON.stringify(after), `the hand moved: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
    } finally { await ctx.close(); }
  });

  await check('after a brought-back card, Draw carries on the hand where it was and Back returns to where you were', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3);
      const hand = await handFacts(pg);   // standing on card 3 of 5
      await pg.evaluate(() => toggleFavourite(state.visibleDeck[0]));
      // Back: the hand's own card again, nothing moved
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await goBack(pg); await pg.waitForTimeout(900);
      assert((await onScreen(pg)).q === hand.deck[2] && (await handFacts(pg)).idx === 2, 'Back did not return to the card we were on');
      // Draw: the next card of the hand
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await pg.locator('#btn-next').click(); await pg.waitForTimeout(900);
      assert((await onScreen(pg)).q === hand.deck[3] && (await handFacts(pg)).idx === 3, 'Draw did not carry on the hand');
      // the start card: Back returns to it, and the first Draw is still card 1
      await pg.evaluate(() => { initDeck(); });
      await pg.waitForTimeout(500);
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await goBack(pg); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => state.currentIndex === -1 && document.getElementById('card').classList.contains('is-start')), 'Back did not return to the start card');
    } finally { await ctx.close(); }
  });

  await check('a brought-back card in Three (the options come back with Back), in Spotlight, and at the end-of-hand screen', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 2);
      await pg.evaluate(() => toggleFavourite(state.visibleDeck[0]));
      await toggleThree(pg); await pg.waitForTimeout(200);
      await pg.evaluate(() => nextCard()); await pg.waitForFunction(() => state.pickerOpen, null, { timeout: 4000 });
      const options = await pg.evaluate(() => state.pickOptions.options.map(c => c.question));
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      const shown = await pg.evaluate(() => ({ picker: state.pickerOpen, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), fav: state.favourites[0].question }));
      assert(!shown.picker && shown.q === shown.fav, `Three: the card is not the single current card: ${JSON.stringify(shown)}`);
      await goBack(pg); await pg.waitForTimeout(700);
      assert(await pg.evaluate(o => state.pickerOpen && JSON.stringify(state.pickOptions.options.map(c => c.question)) === JSON.stringify(o), options), 'Back did not return the same three options');
      await pg.evaluate(() => { choosePick(state.pickOptions.options[0], state.pickOptions.options, state.pickOptions.step); });
      await pg.waitForTimeout(700);
      await toggleThree(pg);   // Three off again
      // Spotlight shows the brought-back card, and the star is that card's
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await pg.locator('#btnParty').click(); await pg.waitForTimeout(700);
      assert(await pg.evaluate(() => document.getElementById('party-question').textContent.replace(/\u00A0/g, ' ') === state.favourites[0].question && document.getElementById('partyStar').classList.contains('on')), 'Spotlight does not show the brought-back card');
      await pg.evaluate(() => document.getElementById('partyOverlay').classList.contains('open') && exitParty());
      await pg.waitForTimeout(500);
      // the end-of-hand screen: the card shows, Back returns to the screen, Draw then does what it would have
      await pg.evaluate(() => { state.currentIndex = state.visibleDeck.length; showHandSummary(); });
      await pg.waitForTimeout(500);
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => document.getElementById('card-question').textContent.replace(/\u00A0/g, ' ') === state.favourites[0].question && !state.handSide && state.currentIndex === state.visibleDeck.length), 'the end-of-hand screen does not show the brought-back card');
      await goBack(pg); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => state.handSide === 'intermezzo' && state.currentIndex === state.visibleDeck.length), 'Back did not return to the end-of-hand screen');
    } finally { await ctx.close(); }
  });

  await check('a brought-back card: the Undo note is let go, the star is the brought-back card\'s, Twist and Spotlight work on it, Back in Spotlight returns, the arrow keys act on the hand, not on the wrong card', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3);
      await pg.evaluate(() => toggleFavourite(state.visibleDeck[0]));
      const fav = await pg.evaluate(() => state.favourites[0].question);
      // a Clear the list Undo is up, then a card is brought back inside the Undo bar's life
      await pg.evaluate(() => showNote('List cleared', { undo: () => {} }));
      assert(await pg.evaluate(() => document.getElementById('note').classList.contains('visible')), 'no Undo bar');
      const lenBefore = await pg.evaluate(() => state.visibleDeck.length);
      await pg.evaluate(() => { renderFavourites(); openDrawer('favsDrawer'); });
      await pg.waitForTimeout(700);
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(600);
      assert(await pg.evaluate(() => !document.getElementById('note').classList.contains('visible')), 'the Undo bar is still up over a brought-back card');
      // the star is the brought-back card's
      await pg.locator('#cardStar').click(); await pg.waitForTimeout(200);
      assert(await pg.evaluate(q => !state.favourites.some(f => f.question === q), fav), 'the star acted on another card');
      await pg.locator('#cardStar').click(); await pg.waitForTimeout(200);
      // Twist on the brought-back card
      await twistFromMenu(pg);
      assert(await pg.evaluate(() => document.getElementById('twistSentence').textContent.length > 0), 'Twist does not work on a brought-back card');
      // a swipe down does nothing to the brought-back card
      await drag(pg, 0, 100); await pg.waitForTimeout(900);
      let h = await pg.evaluate(() => ({ len: state.visibleDeck.length, idx: state.currentIndex, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), own: state.visibleDeck[state.currentIndex]?.question, back: !!broughtBack }));
      assert(h.len === lenBefore && h.back, `swipe-down on a brought-back card: ${JSON.stringify(h)}`);
      await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(900);
      h = await pg.evaluate(() => ({ len: state.visibleDeck.length, idx: state.currentIndex, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), own: state.visibleDeck[state.currentIndex]?.question }));
      assert(h.q === h.own, `Back from the brought-back card: ${JSON.stringify(h)}`);
      // arrow keys: Right draws the hand's next card; Left after a bring-back returns to where we were
      const at = h.idx;
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(900);
      h = await pg.evaluate(() => ({ idx: state.currentIndex, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), own: state.visibleDeck[state.currentIndex]?.question }));
      assert(h.q === h.own && h.idx === at, `ArrowLeft after a bring-back: ${JSON.stringify(h)}`);
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(900);
      h = await pg.evaluate(() => ({ idx: state.currentIndex, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), own: state.visibleDeck[state.currentIndex]?.question }));
      assert(h.idx === at + 1 && h.q === h.own, `ArrowRight after a bring-back: ${JSON.stringify(h)}`);
      // the start card: Spotlight opens on the brought-back card, and Back in Spotlight returns to the start card
      await pg.evaluate(() => { initDeck(); });
      await pg.waitForTimeout(500);
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await pg.locator('#btnParty').click(); await pg.waitForTimeout(700);
      assert(await pg.evaluate(() => state.currentIndex === -1 && document.getElementById('party-question').textContent.replace(/\u00A0/g, ' ') === state.favourites[0].question), 'Spotlight did not open on the brought-back card (or drew the first card)');
      await pg.locator('#partyPrevBtn').click(); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => state.currentIndex === -1 && document.getElementById('card').classList.contains('is-start')), 'Back in Spotlight did not return to the start card');
    } finally { await ctx.close(); }
  });

  await check('a brought-back card at the end of a hand: Twist works on it, and Back returns to the side (Intermezzo or the list) the hand was on, without replaying the closing', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 2);
      await pg.evaluate(() => toggleFavourite(state.visibleDeck[0]));
      await pg.evaluate(() => { state.currentIndex = state.visibleDeck.length; showHandSummary(); });
      await pg.waitForTimeout(600);
      await pg.evaluate(() => flipHandList());
      await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => state.handSide === 'list'), 'not on the list side');
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await goBack(pg); await pg.waitForTimeout(900);
      const back = await pg.evaluate(() => ({ side: state.handSide, closing: document.getElementById('card').classList.contains('mv-build') || document.getElementById('card').classList.contains('mv-live') }));
      assert(back.side === 'list' && !back.closing, `Back landed on ${JSON.stringify(back)}`);
      await openFromMenu(pg, 'favs');
      await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(900);
      await twistFromMenu(pg);
      assert(await pg.evaluate(() => document.getElementById('twistSentence').textContent.length > 0), 'Twist does not work at the end of a hand on a brought-back card');
    } finally { await ctx.close(); }
  });

  await check('real taps: draw, star, Start over, Favourites, tap the card, then Back (at once, and after everything settles) returns to the start card with Back disabled and Ways to play in Spotlight\'s place as on a fresh start card; also with Three\'s options up', async () => {
    for (const [name, opts] of [['phone', {}], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }]]) {
      for (const settle of [150, 2500]) {
        const { ctx, pg } = await freshApp(opts);
        try {
          const flags = () => pg.evaluate(() => [!canGoBack(), document.body.classList.contains('before-first-card') && document.getElementById('btnWays').offsetParent !== null]);
          await pg.locator('#btn-next').click(); await pg.waitForTimeout(2500);
          await pg.locator('#cardStar').click(); await pg.waitForTimeout(300);
          await toggleThree(pg); await pg.waitForTimeout(200);   // Three on (it cannot be switched on at the start card)
          const startOver = async () => { await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900); await pg.locator('[data-menu="start"]:visible').click(); await pg.waitForTimeout(1200); };
          const bringAndBack = async () => {
            await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
            await pg.locator('[data-menu="favs"]:visible').click(); await pg.waitForTimeout(1000);
            await pg.locator('#favsList .play-card').first().click(); await pg.waitForTimeout(settle);
            await goBack(pg); await pg.waitForTimeout(2500);   // everything settles
          };
          await startOver();
          const fresh = await flags();
          assert(fresh.every(Boolean), `${name}: a fresh start card should have Back disabled and Ways to play in Spotlight's place: ${fresh}`);
          await bringAndBack();
          assert(await pg.evaluate(() => state.currentIndex === -1 && document.getElementById('card').classList.contains('is-start')), `${name} (${settle}ms): Back did not return to the start card`);
          assert(JSON.stringify(await flags()) === JSON.stringify(fresh), `${name} (${settle}ms): after Back to the start card: ${await flags()}`);
          // Three's options up for the first card
          await pg.evaluate(() => nextCard()); await pg.waitForFunction(() => state.pickerOpen, null, { timeout: 4000 });
          const withOptions = await flags();
          await bringAndBack();
          assert(await pg.evaluate(() => state.pickerOpen), `${name} (${settle}ms): the options did not come back`);
          assert(JSON.stringify(await flags()) === JSON.stringify(withOptions), `${name} (${settle}ms): after Back to Three's options at the start: ${await flags()} (was ${withOptions})`);
        } finally { await ctx.close(); }
      }
    }
  });

  await check('after Start over, or after Clear the list, Save for later adds a new saved evening and the open one stays as it was saved', async () => {
    for (const how of ['start', 'clear']) {
      const { ctx, pg } = await freshApp();
      try {
        await drawCards(pg, 2);
        await pg.evaluate(() => { storeCurrentSession('First'); });
        const kept = await pg.evaluate(() => JSON.stringify(getStoredSessions()[0].data.sessionLog));
        if (how === 'start') await pg.evaluate(() => document.getElementById('d-reshuffle').click());
        else { await pg.evaluate(() => openDrawer('playedDrawer')); await pg.waitForTimeout(700); await pg.locator('#btnClearLog').click(); }
        await pg.waitForTimeout(400);
        await drawCards(pg, 1);
        await pg.evaluate(() => storeCurrentSession());
        const rows = await pg.evaluate(() => getStoredSessions().map(s => ({ name: s.name, log: JSON.stringify(s.data.sessionLog) })));
        assert(rows.length === 2, `${how}: Saved has ${rows.length} rows after saving again`);
        const first = rows.find(r => r.name === 'First');
        assert(first && first.log === kept, `${how}: the first saved evening was written over`);
      } finally { await ctx.close(); }
    }
  });

  await check('menu: Played holds what was drawn now and what was saved; Played and Favourites lines count right; the old Log and Sessions drawers are gone', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 2);
      await pg.evaluate(() => toggleFavourite(state.visibleDeck[0]));
      await openPhoneMenu(pg);
      assert(await menuLine(pg, 'played') === '2 drawn so far', `Played line: ${await menuLine(pg, 'played')}`);
      assert(await menuLine(pg, 'favs') === '1 starred', `Favourites line: ${await menuLine(pg, 'favs')}`);
      await pg.locator('#d-played').click(); await pg.waitForTimeout(700);
      const p = await pg.evaluate(() => {
        const d = document.getElementById('playedDrawer');
        return {
          open: d.classList.contains('open'),
          title: d.querySelector('.drawer-title').textContent,
          heads: [...d.querySelectorAll('.menu-head')].map(e => e.textContent),
          buttons: ['btnExport', 'btnImport', 'btnClearLog', 'storeSessionBtn'].map(id => d.querySelector('#' + id)?.textContent.trim()),
          rows: d.querySelectorAll('#logList .play-card').length,
          gone: ['logDrawer', 'sessionsDrawer'].filter(id => document.getElementById(id)),
        };
      });
      assert(p.open && p.title === 'Played', `Played did not open: ${JSON.stringify(p)}`);
      assert(JSON.stringify(p.heads) === JSON.stringify(['Saved', 'Drawn so far']), `Played headings: ${p.heads}`);
      assert(JSON.stringify(p.buttons) === JSON.stringify(['Download the list', 'Open a list', 'Clear the list', 'Save for later']), `Played buttons: ${p.buttons}`);
      assert(p.rows === 2 && p.gone.length === 0, `Played rows / old drawers: ${JSON.stringify(p)}`);
      // save, and the saved list sits in the same screen with open / rename / delete
      await pg.locator('#storeSessionBtn').click(); await pg.waitForTimeout(200);
      const saved = await pg.evaluate(() => {
        const d = document.getElementById('playedDrawer');
        return { rows: d.querySelectorAll('#sessionsList [data-id]').length, actions: [...d.querySelectorAll('#sessionsList [data-action]')].map(e => e.dataset.action), text: d.innerText };
      });
      assert(saved.rows === 1 && saved.actions.join() === 'open,rename,delete', `saved list: ${JSON.stringify(saved)}`);
      assert(!/evening|tonight|earlier/i.test(saved.text), `Played guesses when something was saved: ${saved.text}`);
      assert(!/\b(log|session|category|chapter)\b/i.test(saved.text), `Played uses our own words: ${saved.text}`);
      assert(!await pg.evaluate(() => document.querySelector('#playedDrawer .session-live-tag, #playedDrawer .session-rename-btn, #playedDrawer .drawer-remove-btn, #playedDrawer .session-btn')), 'the old pencil, cross, LIVE tag or boxed buttons are still there');
      await pg.evaluate(() => closeAllDrawers());
      await openPhoneMenu(pg);
      assert(await menuLine(pg, 'played') === '2 drawn so far, 1 saved', `Played line after saving: ${await menuLine(pg, 'played')}`);
      // delete it again: the empty line reads with no number
      await pg.locator('#d-played').click(); await pg.waitForTimeout(700);
      await pg.locator('#sessionsList [data-action="delete"]').click(); await pg.waitForTimeout(150);
      assert((await pg.locator('#sessionsList').textContent()).includes('Nothing saved yet'), 'the empty saved list should say so');
      // the end-of-hand Export still goes straight to a file, with no drawer in between
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 3000 }), pg.locator('#btnExport').click()]);
      assert(/^between-us-\d{4}-\d{2}-\d{2}\.txt$/.test(dl.suggestedFilename()), `Export file name: ${dl.suggestedFilename()}`);
    } finally { await ctx.close(); }
  });

  await check('Played and Favourites: small cards (count, order, star on starred ones), two across on the phone and three on a computer panel, Played in the order Saved, Save for later, saved rows, Drawn so far, the tools, the cards', async () => {
    for (const [name, opts] of [['phone', {}], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }]]) {
      const { ctx, pg } = await freshApp(opts);
      try {
        await drawCards(pg, 5);
        const asked = await pg.evaluate(() => state.sessionLog.map(c => c.question));
        await pg.evaluate(() => { toggleFavourite(state.visibleDeck[1]); toggleFavourite(state.visibleDeck[3]); });
        await pg.evaluate(() => { storeCurrentSession(); setActiveSessionId(''); storeCurrentSession(); });
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        await pg.locator('[data-menu="played"]:visible').click(); await pg.waitForTimeout(900);
        const p = await pg.evaluate(() => {
          const d = document.getElementById('playedDrawer');
          const cards = [...d.querySelectorAll('#logList .play-card')];
          const r = d.getBoundingClientRect();
          return {
            qs: cards.map(c => c.querySelector('.play-q').textContent.replace(/\u00A0/g, ' ')), stars: cards.map(c => !!c.querySelector('.play-star')),
            cols: getComputedStyle(d.querySelector('#logList')).gridTemplateColumns.split(' ').length,
            saves: d.querySelectorAll('#sessionsList .play-save').length,
            order: (([h1, h2]) => [h1, d.querySelector('#storeSessionBtn'), d.querySelector('#sessionsList'), h2, d.querySelector('#btnExport'), d.querySelector('#logList')])(d.querySelectorAll('.menu-head')).map(e => e.getBoundingClientRect().top).every((y, i, all) => i === 0 || y >= all[i - 1]),
            heads: [...d.querySelectorAll('.menu-head')].map(e => e.textContent), left: r.left, width: r.width,
          };
        });
        assert(JSON.stringify(p.qs) === JSON.stringify([...asked].reverse()), `${name}: cards not newest first: ${JSON.stringify(p.qs)}`);
        const starredNewestFirst = [false, true, false, true, false];   // drawn 1..5, stars on 2 and 4, shown reversed
        assert(JSON.stringify(p.stars) === JSON.stringify(starredNewestFirst), `${name}: stars ${JSON.stringify(p.stars)}`);
        assert(p.cols === (name === 'phone' ? 2 : 3), `${name}: ${p.cols} cards across`);
        assert(p.saves === 2, `${name}: ${p.saves} saved rows`);
        assert(p.order && p.heads.join() === 'Saved,Drawn so far', `${name}: Played is not in the order Saved, Save for later, rows, Drawn so far, tools, cards (${p.heads})`);
        if (name === 'computer') assert(p.left === 0 && p.width > 500, `computer: Played is not the left side panel (${p.left}, ${p.width})`);
        // Favourites: the starred cards, as the same small cards
        await pg.evaluate(() => closeAllDrawers());
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        await pg.locator('[data-menu="favs"]:visible').click(); await pg.waitForTimeout(900);
        const f = await pg.evaluate(() => {
          const cards = [...document.querySelectorAll('#favsList .play-card')];
          return { n: cards.length, stars: cards.every(c => c.querySelector('.play-star')), cols: getComputedStyle(document.getElementById('favsList')).gridTemplateColumns.split(' ').length, left: document.getElementById('favsDrawer').getBoundingClientRect().left };
        });
        assert(f.n === 2 && f.stars, `${name}: favourites ${JSON.stringify(f)}`);
        assert(f.cols === (name === 'phone' ? 2 : 3), `${name}: favourites ${f.cols} across`);
        if (name === 'computer') assert(f.left === 0, 'computer: Favourites is not the left side panel');
      } finally { await ctx.close(); }
    }
  });

  await check('Played: Download the list, Open a list, Clear the list, Save for later, open a saved one by its row, Rename and Delete all still work', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3);
      const asked = await pg.evaluate(() => state.sessionLog.map(c => c.question));
      await pg.evaluate(() => openDrawer('playedDrawer')); await pg.waitForTimeout(700);
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 3000 }), pg.locator('#btnExport').click()]);
      const file = await dl.path();
      const body = await (await import('node:fs/promises')).readFile(file, 'utf8');
      assert(asked.every(q => body.includes(q)), 'the downloaded list is missing a card');
      await pg.locator('#btnClearLog').click(); await pg.waitForTimeout(150);
      assert(await pg.evaluate(() => state.sessionLog.length === 0 && /Nothing drawn yet/.test(document.getElementById('logList').textContent)), 'Clear the list did not empty it');
      const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#btnImport').click()]);
      await chooser.setFiles(file); await pg.waitForTimeout(600);
      assert(await pg.evaluate(qs => JSON.stringify(state.sessionLog.map(c => c.question)) === JSON.stringify(qs), asked), 'Open a list did not bring the cards back');
      assert(await pg.evaluate(() => document.getElementById('playedDrawer').classList.contains('open')), 'Played should show the opened list');
      await pg.locator('#storeSessionBtn').click(); await pg.waitForTimeout(200);
      await pg.locator('#sessionsList [data-action="rename"]').click(); await pg.waitForTimeout(200);
      await pg.keyboard.type('Friday with Sam'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
      assert((await pg.locator('#sessionsList .play-save-name').textContent()).includes('Friday with Sam'), 'Rename did not rename');
      assert((await pg.locator('#sessionsList .play-save-now').textContent()) === 'playing now', 'the open one does not say playing now');
      await drawCards(pg, 1);
      await pg.locator('#sessionsList .play-save-main').click(); await pg.waitForTimeout(500);
      assert(await pg.evaluate(() => !document.getElementById('playedDrawer').classList.contains('open')), 'tapping a saved row did not open it');
      await pg.evaluate(() => openDrawer('playedDrawer')); await pg.waitForTimeout(700);
      await pg.locator('#sessionsList [data-action="delete"]').click(); await pg.waitForTimeout(150);
      assert((await pg.locator('#sessionsList').textContent()).includes('Nothing saved yet'), 'Delete did not remove it');
    } finally { await ctx.close(); }
  });

  // ── #158: Save, Clear and Start over say what they did (the note), and Rename happens in place ──
  const noteNow = pg => pg.evaluate(() => {
    const n = document.getElementById('note'), r = n.getBoundingClientRect();
    return { visible: n.classList.contains('visible'), text: document.getElementById('noteText').textContent, undo: !document.getElementById('noteUndo').hidden, box: { l: r.left, t: r.top, r: r.right, b: r.bottom } };
  });
  // every visible button, link and field, and the question, that the shown note overlaps
  const noteOver = pg => pg.evaluate(() => {
    const n = document.getElementById('note').getBoundingClientRect();
    const hit = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left < n.right && r.right > n.left && r.top < n.bottom && r.bottom > n.top; };
    return [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], #card-question')]
      .filter(el => !el.closest('#note') && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && hit(el))
      .map(el => el.id || el.className || el.tagName);
  });
  const noteGone = (pg, timeout = 7000) => pg.waitForFunction(() => !document.getElementById('note').classList.contains('visible'), null, { timeout });
  const evening = pg => pg.evaluate(() => ({ log: state.sessionLog.map(c => c.question), seenFrom: state.seenFrom, skipped: [...state.skippedSeen], idx: state.currentIndex, deck: state.visibleDeck.map(c => c.id), face: document.getElementById('card-question').textContent, active: state.activeSessionId, saved: getStoredSessions().map(s => ({ id: s.id, name: s.name })), seen: _seenSet().size, stars: [...state.handStarred], starOn: document.getElementById('cardStar').classList.contains('active') }));
  const openPlayed = pg => openFromMenu(pg, 'played');
  const tapSaveForLater = async pg => { await openPlayed(pg); await pg.locator('#storeSessionBtn').click(); };
  const tinyFile = async (name, text) => { const f = `${(await import('node:os')).tmpdir()}/${name}`; await (await import('node:fs/promises')).writeFile(f, text); return f; };

  await check('note: Save and Save for later each show their note, which leaves by itself and never covers the question, on a small phone and a computer; Save on an empty list shows none', async () => {
    for (const [name, vp] of [['phone', { width: 360, height: 640 }], ['tall phone', { width: 412, height: 915 }], ['computer', { width: 1440, height: 900 }]]) {
      const { ctx, pg } = await freshApp({ viewport: vp, hasTouch: name !== 'computer' });
      try {
        // nothing drawn: Download the list has nothing to save and says nothing
        await openPlayed(pg);
        await pg.locator('#btnExport').click(); await pg.waitForTimeout(400);
        assert(!(await noteNow(pg)).visible, `${name}: a note showed for a Save with nothing to save`);
        await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(500);
        await drawCards(pg, 2); await pg.waitForTimeout(1500);
        const asked = await pg.evaluate(() => document.getElementById('card-question').getBoundingClientRect().toJSON());
        await openPhoneMenu(pg); await pg.waitForTimeout(700);
        const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 3000 }), pg.locator('[data-menu="save"]:visible').click()]);
        assert(dl, 'no file');
        await pg.waitForTimeout(500);
        let n = await noteNow(pg);
        assert(n.visible && n.text === 'Saved as a file' && !n.undo, `${name}: Save note: ${JSON.stringify(n)}`);
        assert(n.box.l >= 0 && n.box.r <= vp.width && n.box.t >= 0 && n.box.b <= vp.height, `${name}: the note is off screen: ${JSON.stringify(n.box)}`);
        assert(n.box.t >= asked.bottom || n.box.b <= asked.top || n.box.r <= asked.left || n.box.l >= asked.right, `${name}: the note covers the question: ${JSON.stringify([n.box, asked])}`);
        // on every layout the note stands over the hand's count, centred on the ticker
        const t = await pg.evaluate(() => { const r = document.getElementById('ticker').getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
        assert(Math.abs((n.box.l + n.box.r) / 2 - t.x) < 2 && Math.abs((n.box.t + n.box.b) / 2 - t.y) < 2, `${name}: the note is not on the ticker: ${JSON.stringify([n.box, t])}`);
        assert((await noteOver(pg)).length === 0, `${name}: the note sits over ${await noteOver(pg)}`);
        await noteGone(pg, 4000);
        await tapSaveForLater(pg); await pg.waitForTimeout(500);
        n = await noteNow(pg);
        assert(n.visible && n.text === 'Kept in Played' && !n.undo, `${name}: Save for later note: ${JSON.stringify(n)}`);
        assert(await pg.evaluate(() => document.getElementById('playedDrawer').classList.contains('open')), `${name}: Played is not open under the note`);
        assert((await noteOver(pg)).length === 0, `${name}: with Played open the note sits over ${await noteOver(pg)}`);
        await noteGone(pg, 4000);
      } finally { await ctx.close(); }
    }
  });

  await check('note: Undo after Clear the list, Delete and Start over puts back exactly what was there; Undo goes after 5 seconds, with a new note and when a card is drawn', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 4); await pg.waitForTimeout(1200);
      await tapSaveForLater(pg); await pg.waitForTimeout(300);
      await pg.evaluate(() => { setActiveSessionId(''); storeCurrentSession('Second'); });
      await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(500);
      await pg.evaluate(() => { openStoredSession(getStoredSessions()[0].id); closeAllDrawers(); }); await pg.waitForTimeout(600);
      const was = await evening(pg);
      assert(was.log.length === 4 && was.saved.length === 2 && was.active === was.saved[0].id, `set-up: ${JSON.stringify(was)}`);

      // Clear the list
      await openPlayed(pg); await pg.locator('#btnClearLog').click(); await pg.waitForTimeout(400);
      let n = await noteNow(pg);
      assert(n.visible && n.text === 'List cleared' && n.undo, `Clear note: ${JSON.stringify(n)}`);
      assert((await noteOver(pg)).length === 0, `the Undo note sits over ${await noteOver(pg)}`);
      assert((await evening(pg)).log.length === 0, 'Clear did not clear');
      await pg.locator('#noteUndo').click(); await pg.waitForTimeout(300);
      assert(JSON.stringify(await evening(pg)) === JSON.stringify(was), `Undo after Clear did not put the list back: ${JSON.stringify(await evening(pg))} vs ${JSON.stringify(was)}`);
      assert(!(await noteNow(pg)).visible, 'the note stayed after Undo');

      // Delete: the playing-now evening, first in the stored list
      const before = await pg.evaluate(() => JSON.stringify(getStoredSessions()));
      await pg.locator('#sessionsList .play-save.now [data-action="delete"]').click(); await pg.waitForTimeout(300);
      n = await noteNow(pg);
      assert(n.visible && n.text === 'Evening deleted' && n.undo, `Delete note: ${JSON.stringify(n)}`);
      assert(await pg.evaluate(() => getStoredSessions().length === 1 && state.activeSessionId === ''), 'Delete did not delete');
      await pg.locator('#noteUndo').click(); await pg.waitForTimeout(300);
      assert(await pg.evaluate(b => JSON.stringify(getStoredSessions()) === b, before), 'the evening did not come back with its name, data and place in the list');
      assert(await pg.evaluate(() => /playing now/.test(document.querySelector('#sessionsList .play-save.now')?.textContent ?? '')), 'the playing-now link did not come back');

      // a new note takes the place of the old one, and its Undo with it
      await pg.locator('#sessionsList .play-save [data-action="delete"]').last().click(); await pg.waitForTimeout(200);
      await pg.locator('#btnClearLog').click(); await pg.waitForTimeout(300);
      assert((await noteNow(pg)).text === 'List cleared', 'the new note did not replace the old');
      await pg.locator('#noteUndo').click(); await pg.waitForTimeout(300);
      assert(await pg.evaluate(() => getStoredSessions().length === 1 && state.sessionLog.length === 4), 'the replaced note\'s Undo was still live (or Clear\'s Undo failed)');
      await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(500);

      // Start over (with a star in the hand: Undo brings it back too)
      await pg.locator('#cardStar').click(); await pg.waitForTimeout(300);
      const hand = await evening(pg);
      assert(hand.stars.length === 1, `set-up: no star in the hand ${JSON.stringify(hand.stars)}`);
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(800);
      await pg.locator('[data-menu="start"]:visible').click(); await pg.waitForTimeout(600);
      n = await noteNow(pg);
      assert(n.visible && n.text === 'Every card back in' && n.undo, `Start over note: ${JSON.stringify(n)}`);
      assert((await noteOver(pg)).length === 0, `the Start over note sits over ${await noteOver(pg)}`);
      assert((await evening(pg)).seen === 0, 'Start over did not put every card back in');
      await pg.locator('#noteUndo').click(); await pg.waitForTimeout(700);
      const back = await evening(pg);
      assert(JSON.stringify(back) === JSON.stringify(hand), `Undo after Start over: ${JSON.stringify(back)} vs ${JSON.stringify(hand)}`);

      // drawing a card lets the Undo go
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(800);
      await pg.locator('[data-menu="start"]:visible').click(); await pg.waitForTimeout(500);
      assert((await noteNow(pg)).undo, 'no Undo after Start over');
      await drawCards(pg, 1);
      assert(!(await noteNow(pg)).visible, 'the Undo stayed after a card was drawn');

      // the Undo goes by itself after 5 seconds
      await openPlayed(pg); await pg.locator('#btnClearLog').click();
      const shown = Date.now();
      await pg.waitForTimeout(4000);
      assert((await noteNow(pg)).visible, 'the Undo went before 5 seconds');
      await noteGone(pg, 2500);
      assert(Date.now() - shown >= 4800, `the Undo went after ${Date.now() - shown}ms`);
    } finally { await ctx.close(); }
  });

  await check('note: opening a file that is not a Between Us list says so and changes nothing (plain text, broken JSON, wrong format, damaged state block); a real list still opens', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3); await pg.waitForTimeout(1200);
      await tapSaveForLater(pg); await pg.waitForTimeout(300);
      await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(500);
      const mark = '— state (for Open a list; you can ignore everything below this line) —';
      const files = {
        'plain.txt': 'Grocery list\nmilk\neggs\n',
        'broken.json': '{ "format": "between-us-state", "data": ',
        'wrong.json': '{"format":"something-else","data":{"deckIds":[1,2]}}',
        'damaged.txt': `Evening\n\n1. [Culture]\n   A question\n\n${'─'.repeat(40)}\n${mark}\n{"format":"between-us-state","version":2,"data":{"deckIds":"nope"}}\n`,
      };
      const was = await evening(pg);
      for (const [name, body] of Object.entries(files)) {
        await openPlayed(pg);
        const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#btnImport').click()]);
        await chooser.setFiles(await tinyFile(`bu158-${name}`, body)); await pg.waitForTimeout(600);
        const n = await noteNow(pg);
        assert(n.visible && n.text === "That file isn't a Between Us list" && !n.undo, `${name}: note ${JSON.stringify(n)}`);
        assert(JSON.stringify(await evening(pg)) === JSON.stringify(was), `${name}: something changed`);
        await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(500);
      }
      // a file that is a list opens, with no note
      await openPlayed(pg);
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 3000 }), pg.locator('#btnExport').click()]);
      await noteGone(pg, 4000);
      const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#btnImport').click()]);
      await chooser.setFiles(await dl.path()); await pg.waitForTimeout(800);
      assert(!(await noteNow(pg)).visible, 'a real list said it was not one');
    } finally { await ctx.close(); }
  });

  await check('rename in place: Rename turns the name into an editable line where it stands; Enter or tapping elsewhere keeps the new name, Escape and an empty name keep the old; no browser box appears', async () => {
    const { ctx, pg } = await freshApp();
    try {
      let dialogs = 0;
      pg.on('dialog', d => { dialogs++; d.dismiss(); });
      await drawCards(pg, 2); await pg.waitForTimeout(1200);
      await tapSaveForLater(pg); await pg.waitForTimeout(400);
      const nameBox = () => pg.locator('#sessionsList .play-save-name').evaluate(el => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return { l: r.left, t: r.top, font: c.fontFamily, size: c.fontSize, tag: el.tagName }; });
      const names = () => pg.evaluate(() => getStoredSessions().map(s => s.name));
      const startName = (await names())[0];
      const rename = async finish => {
        const at = await nameBox();
        await pg.locator('#sessionsList [data-action="rename"]').click(); await pg.waitForTimeout(150);
        const edit = await nameBox();
        assert(edit.tag === 'INPUT' && await pg.evaluate(() => document.activeElement === document.querySelector('#sessionsList input')), 'Rename did not open an editable line with the cursor in it');
        assert(Math.abs(edit.l - at.l) <= 1 && Math.abs(edit.t - at.t) <= 4 && edit.font === at.font && edit.size === at.size, `the line is not where and how the name was: ${JSON.stringify([at, edit])}`);
        await finish();
        await pg.waitForTimeout(200);
        assert(await pg.evaluate(() => !document.querySelector('#sessionsList input')), 'the editable line stayed');
      };
      await rename(async () => { await pg.keyboard.type('Escaped'); await pg.keyboard.press('Escape'); });
      assert((await names())[0] === startName && await pg.evaluate(() => document.getElementById('playedDrawer').classList.contains('open')), 'Escape did not keep the old name (or closed Played)');
      await rename(async () => { await pg.keyboard.press('Control+a'); await pg.keyboard.press('Backspace'); await pg.keyboard.press('Enter'); });
      assert((await names())[0] === startName, 'an empty name replaced the old one');
      await rename(async () => { await pg.keyboard.type('Friday with Sam'); await pg.keyboard.press('Enter'); });
      assert((await names())[0] === 'Friday with Sam', `Enter did not keep the new name: ${(await names())[0]}`);
      await rename(async () => { await pg.keyboard.type('Saturday'); await pg.locator('#playedDrawer .drawer-title').click(); });
      assert((await names())[0] === 'Saturday', `tapping elsewhere did not keep the new name: ${(await names())[0]}`);
      assert((await pg.locator('#sessionsList .play-save-now').textContent()) === 'playing now', 'the playing-now tag went');
      assert(dialogs === 0, 'a browser box appeared');
    } finally { await ctx.close(); }
  });

  await check('menu: Ways to play carries its once-only hint until first tapped; Show hints again brings it back', async () => {
    const { ctx, pg } = await freshApp();
    try {
      const hintShown = () => pg.evaluate(() => getComputedStyle(document.querySelector('#menuDrawer .menu-hint')).visibility !== 'hidden');
      await openPhoneMenu(pg);
      assert(await hintShown() && /seven ways round the table/.test(await pg.locator('#menuDrawer .menu-hint').textContent()), 'the hint is not there at first');
      await pg.locator('#d-help').click(); await pg.mouse.move(1, 1); await pg.waitForTimeout(1600);   // the pause after letting go, then about a second of fading and folding
      assert(await pg.evaluate(() => document.getElementById('helpDrawer').classList.contains('open')), 'Ways to play did not open');
      await pg.evaluate(() => closeAllDrawers());
      await openPhoneMenu(pg);
      assert(!(await hintShown()), 'the hint stayed after Ways to play was tapped');
      await pg.locator('#d-hints').click(); await pg.waitForTimeout(300);
      await openPhoneMenu(pg);
      assert(await hintShown(), 'Show hints again did not bring the hint back');
    } finally { await ctx.close(); }
  });

  await check('layout by device: a computer keeps the computer layout unless the window is phone-shaped or too small for it, a phone and an upright tablet get the phone layout, a tablet held wide the computer one; hints at the scale\'s hint size; room under the tagline', async () => {
    const cases = [
      ['computer, tall window', { width: 1100, height: 1240 }, false, true],
      ['computer, narrow window', { width: 640, height: 900 }, false, true],
      ['computer, narrow and short', { width: 720, height: 500 }, false, true],
      ['computer, phone-shaped window', { width: 580, height: 1160 }, false, false],
      ['computer, too narrow for it', { width: 480, height: 700 }, false, false],
      ['computer, too small a card', { width: 700, height: 480 }, false, false],
      ['computer, short window', { width: 1300, height: 520 }, false, true],
      ['phone', { width: 412, height: 915 }, true, false],
      ['phone on its side', { width: 915, height: 412 }, true, false],
      ['tablet upright', { width: 800, height: 1280 }, true, false],
      ['tablet wide', { width: 1280, height: 800 }, true, true],
    ];
    for (const [name, viewport, touch, pc] of cases) {
      const { ctx, pg } = await freshApp({ viewport, screen: viewport, hasTouch: touch, isMobile: touch });
      try {
        const g = await pg.evaluate(() => {
          const r = el => document.querySelector(el).getBoundingClientRect();
          return { pc: document.documentElement.classList.contains('pc'), over: document.documentElement.scrollWidth - innerWidth,
            hint: parseFloat(getComputedStyle(document.querySelector('#screenRow .row-hint')).fontSize), gap: r('.card').top - r('.subtitle').bottom };
        });
        assert(g.pc === pc, `${name}: computer layout ${g.pc}, wanted ${pc}`);
        assert(g.over <= 0, `${name}: the page scrolls sideways by ${g.over}px`);
        if (pc) {
          assert(g.hint >= 15, `${name}: hints are ${g.hint}px`);
          assert(g.gap >= 20, `${name}: only ${g.gap}px between the tagline and the card`);
          if (!touch) {
            await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
            const m = await pg.evaluate(() => ({ side: Math.round(document.getElementById('menuSideDrawer').getBoundingClientRect().left), phone: getComputedStyle(document.getElementById('menuDrawer')).display }));
            assert(m.side === 0 && m.phone === 'none', `${name}: the menu is not the panel from the left: ${JSON.stringify(m)}`);
          }
        }
      } finally { await ctx.close(); }
    }
  });

  await check('menu on a computer: a side panel eased in from the left with the state in the count column; the phone drawer is not shown; overlay and Escape close it', async () => {
    const { ctx, pg } = await freshApp({ viewport: { width: 1440, height: 900 }, hasTouch: false });
    try {
      await drawCards(pg, 2);
      const total = await pg.evaluate(() => state.fullDeck.length);
      await pg.locator('#btn-menu').click();
      // mid-slide, not a snap: the panel is partly in view a moment after the click
      await pg.waitForTimeout(120);
      const mid = await pg.evaluate(() => { const r = document.getElementById('menuSideDrawer').getBoundingClientRect(); return { left: r.left, width: r.width, ms: getComputedStyle(document.getElementById('menuSideDrawer')).transitionDuration }; });
      assert(mid.left > -mid.width && mid.left < 0, `the panel should be part-way in: ${JSON.stringify(mid)}`);
      assert(parseFloat(mid.ms) > 0, `no slide: transition ${mid.ms}`);
      await pg.waitForTimeout(800);
      const m = await pg.evaluate(() => {
        const side = document.getElementById('menuSideDrawer');
        const r = side.getBoundingClientRect();
        return {
          open: side.classList.contains('open'), left: r.left, top: r.top, height: r.height, phoneShown: getComputedStyle(document.getElementById('menuDrawer')).display !== 'none',
          rows: [...side.querySelectorAll('.chapter')].map(c => [c.querySelector('.ch-name').textContent, c.querySelector('.ch-ct').innerText.replace(/\s+/g, ' ').trim()]),
          focus: document.activeElement === side,
        };
      });
      assert(m.open && m.left === 0 && m.top === 0 && m.height === 900 && !m.phoneShown, `side panel: ${JSON.stringify(m)}`);
      assert(m.focus, 'focus did not move into the menu');
      assert(JSON.stringify(m.rows) === JSON.stringify([['The Deck', 'BALANCED five cards'], ['Three', 'Off'], ['Twist', 'Off'], ['Intermezzo', 'On'], ['Start over', `2 seen ${total - 2} left`], ['Save', 'Save'], ['Played', '2 drawn so far'], ['Favourites', 'None starred yet']]), `count column: ${JSON.stringify(m.rows)}`);
      await pg.locator('#overlay').click({ position: { x: 1200, y: 400 } }); await pg.waitForTimeout(800);
      assert(!(await pg.evaluate(() => document.getElementById('menuSideDrawer').classList.contains('open'))), 'overlay click did not close the panel');
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(800);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
      assert(!(await pg.evaluate(() => document.getElementById('menuSideDrawer').classList.contains('open'))), 'Escape did not close the panel');
      // a tap anywhere on a row (here: Favourites) opens what it shows
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(800);
      await pg.locator('#menuSideDrawer .chapter', { hasText: 'Favourites' }).click(); await pg.waitForTimeout(800);
      assert(await pg.evaluate(() => document.getElementById('favsDrawer').classList.contains('open')), 'a tap on the Favourites row did not open Favourites');
    } finally { await ctx.close(); }
    // reduced motion: no slide at all
    const calm = await freshApp({ viewport: { width: 1440, height: 900 }, hasTouch: false, reducedMotion: 'reduce' });
    try {
      assert(await calm.pg.evaluate(() => getComputedStyle(document.getElementById('menuSideDrawer')).transitionDuration === '0s'), 'the panel still slides under reduced motion');
    } finally { await calm.ctx.close(); }
  });

  // ── End of a hand and the computer's top right (#127, #128) ──────────────────────────────────
  const finishHand = async pg => {
    await pg.evaluate(() => { state.cardLimit = 5; });
    for (let i = 0; i < 14 && !(await pg.evaluate(() => state.currentIndex >= state.visibleDeck.length)); i++) { await pg.evaluate(() => nextCard()); await pg.waitForTimeout(350); }
    await pg.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 8000 });
    await pg.waitForTimeout(900);
  };
  const figure = pg => pg.evaluate(() => {
    // the count and the Next card word are aligned to a right edge: their left edge follows their own words, so only the right edge, top and bottom are held
    const box = id => { const b = document.getElementById(id).getBoundingClientRect(); return [id === 'progCount' || id === 'btn-next' ? '' : b.left, b.top, b.right, b.bottom].map(v => v === '' ? '' : Math.round(+v)).join(','); };
    return ['card', 'progress', 'progCount', 'btn-next', 'btn-menu'].map(box).join(' | ');
  });
  const saved = async (pg, click) => {
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 4000 }), click()]);
    return /^between-us-\d{4}-\d{2}-\d{2}\.txt$/.test(dl.suggestedFilename());
  };

  for (const [name, opts] of [['phone', {}], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }]]) {
    await check(`end of a hand (${name}): Save stands in Spotlight's place, Change is gone, nothing moves between the card and the pause, Save downloads the file, and Spotlight is back on the next hand`, async () => {
      const { ctx, pg } = await freshApp(opts);
      try {
        await drawCards(pg, 2);
        await pg.waitForTimeout(900);
        const spot = await pg.evaluate(() => { const b = document.getElementById('btnParty').getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round).join(','); });
        const during = await figure(pg);
        await finishHand(pg);
        const at = await pg.evaluate(() => { const b = document.getElementById('btnSave').getBoundingClientRect(); return { box: [b.left, b.top, b.width, b.height].map(Math.round).join(','), spot: document.getElementById('btnParty').offsetParent !== null, change: !!document.getElementById('btnChange') || !!document.getElementById('handActionsRow') }; });
        assert(!at.spot && !at.change, `at the pause Spotlight shows or Change remains: ${JSON.stringify(at)}`);
        assert(await pg.locator('#btnSave').isVisible(), 'Save does not show at the pause');
        const [sl, st] = spot.split(','), [vl, vt] = at.box.split(',');
        assert(Math.abs(+st - +vt) <= 1 && (name === 'computer' ? Math.abs((+sl + +spot.split(',')[2]) - (+vl + +at.box.split(',')[2])) <= 1 : Math.abs(+sl - +vl) <= 8), `Save is not in Spotlight's place: ${spot} vs ${at.box}`);
        assert(await figure(pg) === during, `the card, ticks, count or bar moved between a card and the pause:\n${during}\n${await figure(pg)}`);
        assert(await saved(pg, () => pg.locator('#btnSave').click()), 'Save did not download the evening file');
        const hint = () => pg.evaluate(() => getComputedStyle(document.querySelector('#btnSave .row-hint')).visibility);
        await pg.mouse.move(1, 1); await pg.waitForTimeout(1200);   // a hint goes once hands are off its control: the pause, then its fade
        if (name === 'phone') assert(await hint() === 'hidden', 'the hint stayed after the first tap');
        await pg.evaluate(() => { openMenu(document.getElementById('btn-menu')); }); await pg.waitForTimeout(900);
        await pg.locator('[data-menu="hints"]:visible').click(); await pg.waitForTimeout(500);
        if (name === 'phone') assert(await hint() === 'visible', 'Show hints again did not bring the hint back');
        await pg.evaluate(() => { state.handSide = null; hideHandSummary(); }); await pg.waitForTimeout(300);
        assert(await pg.evaluate(() => document.getElementById('btnParty').offsetParent !== null && document.getElementById('btnSave').offsetParent === null), 'Spotlight did not come back');
      } finally { await ctx.close(); }
    });
  }

  for (const [name, opts] of [['phone 412', { viewport: { width: 412, height: 915 } }], ['phone 360', { viewport: { width: 360, height: 800 } }], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }]]) {
    await check(`Spotlight's place (${name}): Ways to play before the first card, Spotlight from the first card, Save at the end of a hand; one place, nothing moves; Ways to play opens the Menu's sheet and its hint follows the hint rules`, async () => {
      const { ctx, pg } = await freshApp(opts);
      const wide = name === 'computer';
      try {
        // the word's place: its top, and the edge it hangs from (right edge on a computer, centre on a phone)
        // The whole page settles once after load (web fonts arriving re-flow the header, card and bar together), so a
        // measurement waits until the page has stopped moving: the card's top, the bar's top and the slot's top equal for 3 samples.
        const settled = async () => {
          let last = '', still = 0;
          for (let i = 0; i < 40 && still < 3; i++) {
            const now = await pg.evaluate(() => ['card', 'btn-next', 'screenRow'].map(id => document.getElementById(id).getBoundingClientRect().top.toFixed(1)).join());
            still = now === last ? still + 1 : 0; last = now;
            await pg.waitForTimeout(150);
          }
        };
        const place = async id => {
          await settled();
          return pg.evaluate(({ id, wide }) => { const b = document.getElementById(id).getBoundingClientRect(); return { shown: document.getElementById(id).offsetParent !== null, top: Math.round(b.top), h: Math.round(b.height), x: Math.round(wide ? b.right : b.left) }; }, { id, wide });
        };
        // on a phone the word has no hint: its top and left edge are compared there
        const same = (a, b, what) => assert(a.shown && b.shown && Math.abs(a.top - b.top) <= 1 && (!wide || a.h === b.h) && Math.abs(a.x - b.x) <= 1, `${name}: ${what} is not in the same place: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
        const hintOf = () => pg.evaluate(() => { const h = document.querySelector('#btnWays .row-hint'); const cs = getComputedStyle(h); return { vis: cs.visibility, op: +cs.opacity, text: h.textContent }; });
        const ways = await place('btnWays');
        assert(ways.shown && !(await place('btnParty')).shown && !(await place('btnSave')).shown, `${name}: Ways to play is not alone in the place before the first card`);
        const h0 = await hintOf();
        assert(/seven ways round the table/.test(h0.text) && h0.vis === 'visible' && (wide ? h0.op === 0 : h0.op === 1), `${name}: first-visit hint wrong: ${JSON.stringify(h0)}`);
        if (wide) {
          await pg.locator('#btnWays').hover(); await pg.waitForTimeout(400);
          assert((await hintOf()).op === 1, 'computer: the hint does not show on hover');
          await pg.mouse.move(5, 5);
        }
        await pg.locator('#btnWays').click(); await pg.waitForTimeout(800);
        assert(await pg.evaluate(() => document.getElementById('helpDrawer').classList.contains('open') && state.currentIndex === -1), `${name}: tapping Ways to play did not open the sheet`);
        await pg.mouse.move(1, 1); await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(1200);
        if (!wide) assert((await hintOf()).vis === 'hidden', 'phone: the hint stayed after the first tap');
        await pg.evaluate(() => hintsReset());
        if (!wide) assert((await hintOf()).vis === 'visible', 'phone: Show hints again did not bring the hint back');
        await drawCards(pg, 2); await pg.waitForTimeout(900);
        const spot = await place('btnParty');
        assert(!(await place('btnWays')).shown, `${name}: Ways to play still shows with a card up`);
        same(ways, spot, 'Spotlight (against Ways to play)');
        await finishHand(pg);
        const save = await place('btnSave');
        assert(!(await place('btnParty')).shown && !(await place('btnWays')).shown, `${name}: Spotlight or Ways to play shows at the end of a hand`);
        same(ways, save, 'Save (against Ways to play)');
        await pg.evaluate(() => { openMenu(document.getElementById('btn-menu')); }); await pg.waitForTimeout(900);
        await pg.locator('[data-menu="start"]:visible').click(); await pg.waitForTimeout(1500);
        same(ways, await place('btnWays'), 'Ways to play after Start over');
      } finally { await ctx.close(); }
    });
  }

  await check('The Deck on a computer: only Select deck stays fixed; Shuffle, Cards and Three scroll at the end of the list and show above it, uncovered', async () => {
    const { ctx, pg } = await freshApp({ viewport: { width: 1366, height: 768 }, hasTouch: false });
    try {
      await pg.evaluate(() => openCats()); await pg.waitForTimeout(900);
      const top = await pg.evaluate(() => ({ pos: getComputedStyle(document.querySelector('.play-sect--2')).position, go: getComputedStyle(document.querySelector('.cat-go-bar')).position }));
      assert(top.pos !== 'sticky' && top.pos !== 'fixed', `Shuffle, Cards and Three are still fixed at the foot (${top.pos})`);
      await pg.evaluate(() => { const p = document.getElementById('panePlay'); p.scrollTop = p.scrollHeight; }); await pg.waitForTimeout(300);
      const r = await pg.evaluate(() => {
        const box = el => el.getBoundingClientRect();
        const rows = ['shuffleToggle', 'limitBtnsDrawer', 'pickToggle'].map(id => box(document.getElementById(id)));
        const go = box(document.querySelector('.cat-go-bar')), pane = box(document.getElementById('panePlay'));
        return { rows: rows.map(b => [Math.round(b.top), Math.round(b.bottom)]), goTop: Math.round(go.top), paneBottom: Math.round(pane.bottom), paneH: Math.round(pane.height) };
      });
      assert(r.rows.every(([t, b]) => t >= 0 && b <= r.goTop + 1) && r.paneBottom <= r.goTop + 1, `at the end of the list the settings are covered by Select deck: ${JSON.stringify(r)}`);
    } finally { await ctx.close(); }
  });

  await check('menu: Save is the last line of Tonight, after Start over, from the first card on, absent on the start screen, and downloads the evening file (phone drawer and computer panel)', async () => {
    for (const [name, opts, menu] of [['phone', {}, 'menuDrawer'], ['computer', { viewport: { width: 1440, height: 900 }, hasTouch: false }, 'menuSideDrawer']]) {
      const { ctx, pg } = await freshApp(opts);
      try {
        const line = `#${menu} [data-menu="save"]`;
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        assert(!(await pg.locator(line).isVisible()), `${name}: the Save line shows on the start screen`);
        await pg.evaluate(() => closeAllDrawers()); await pg.waitForTimeout(700);
        await drawCards(pg, 1); await pg.waitForTimeout(600);
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        const first = await pg.evaluate(m => document.querySelector(`#${m} [data-menu="save"]`).closest('#d-save, #s-save').textContent.replace(/\s+/g, ' ').trim(), menu);
        assert(/^Save/.test(first) && /take this evening with you/i.test(first), `${name}: the Save line reads wrong: ${first}`);
        assert(await saved(pg, () => pg.locator(line).first().click()), `${name}: the Save line did not download the file`);
        await pg.waitForTimeout(800);
        assert(!(await pg.evaluate(m => document.getElementById(m).classList.contains('open'), menu)), `${name}: the menu stayed open after Save`);
      } finally { await ctx.close(); }
    }
  });

  await check('computer: one plane with Selected deck and Menu high on the left of the card, Three, Spotlight and Twist stacked high on the right, and under the card Back on its left edge, the ticker centred and Next card on its right edge; Menu and The Deck both open from the left', async () => {
    for (const [w, h] of [[1366, 768], [1440, 900], [1920, 1080]]) {
      const { ctx, pg } = await freshApp({ viewport: { width: w, height: h }, hasTouch: false });
      try {
        await drawCards(pg, 2); await pg.waitForTimeout(900);
        const g = await pg.evaluate(() => {
          const r = id => document.getElementById(id).getBoundingClientRect();
          return { card: r('card'), tok: r('tokCats'), spot: r('btnParty'), pick: r('btnPick'), twist: r('btnTwist'), back: r('btn-prev'), prog: r('progress'), menu: r('btn-menu'), next: r('btn-next'), count: r('progCount'), plane: getComputedStyle(document.querySelector('.app'), '::before').backgroundColor,
            hints: [...document.querySelectorAll('#screenRow .row-hint')].map(e => +getComputedStyle(e).opacity), over: document.documentElement.scrollWidth - innerWidth };
        });
        const near = (a, b) => Math.abs(a - b) <= 4;
        assert(g.tok.right <= g.card.left && g.menu.right <= g.card.left && g.pick.left >= g.card.right && g.spot.left >= g.card.right && g.twist.left >= g.card.right && g.tok.top < g.card.top + g.card.height / 4 && g.pick.top < g.card.top + g.card.height / 4, `${w}: Selected deck, Menu and Three, Spotlight, Twist are not high on either side of the card`);
        assert(g.pick.bottom <= g.spot.top + 1 && g.spot.bottom <= g.twist.top + 1 && g.menu.top >= g.tok.bottom - 1 && g.menu.bottom < g.card.bottom, `${w}: Three, Spotlight, Twist are not stacked, or Menu is not under Selected deck`);
        assert(near(g.back.left, g.card.left) && near(g.next.right, g.card.right) && Math.abs((g.prog.left + g.prog.right) / 2 - (g.card.left + g.card.right) / 2) <= 2 && g.back.top >= g.card.bottom && g.next.top >= g.card.bottom && g.prog.top >= g.card.bottom && g.count.top >= g.prog.bottom - 1 && g.over <= 0, `${w}: bottom row: ${JSON.stringify({ over: g.over, back: g.back.left, next: g.next.right, card: [g.card.left, g.card.right] })}`);
        assert(g.plane === 'rgb(22, 19, 16)' && g.card.width > w * .4 && g.card.height > h * .5, `${w}: the plane is ${g.plane} or the card is small: ${g.card.width} x ${g.card.height}`);
        assert(g.hints.every(o => o === 0), `${w}: a hint shows at rest: ${g.hints}`);
        if (w === 1440) {
          // once Spotlight has worked its hint is retired on the phone, but on a computer hovering it still shows the hint
          await pg.evaluate(() => hintRetire('spotlight'));
          await pg.hover('#btnParty'); await pg.waitForTimeout(400);
          const shown = await pg.evaluate(() => { const h = document.querySelector('#btnParty .row-hint'); const cs = getComputedStyle(h); return cs.visibility === 'visible' && +cs.opacity > .9; });
          assert(shown, 'hovering Spotlight after its hint was retired does not show the hint');
          await pg.mouse.move(700, 450); await pg.waitForTimeout(400);
          assert(await pg.evaluate(() => +getComputedStyle(document.querySelector('#btnParty .row-hint')).opacity === 0), 'the hint shows at rest after hover');
        }
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        assert(await pg.evaluate(() => Math.round(document.getElementById('menuSideDrawer').getBoundingClientRect().left) === 0), `${w}: Menu is not a panel from the left`);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
        await pg.locator('#tokCats').click(); await pg.waitForTimeout(1000);
        assert(await pg.evaluate(() => Math.round(document.getElementById('cat-area').getBoundingClientRect().left) === 0), `${w}: The Deck is not a panel from the left`);
      } finally { await ctx.close(); }
    }
  });

  await check('computer: clicking Back with the mouse shows the previous card (and is unavailable on the first); Three and Twist switch from the top right and agree with The Deck and the menu; the phone has none of the three', async () => {
    const { ctx, pg } = await freshApp({ viewport: { width: 1440, height: 900 }, hasTouch: false });
    try {
      await drawCards(pg, 3); await pg.waitForTimeout(900);
      const asked = await pg.evaluate(() => state.visibleDeck.slice(0, 3).map(c => c.question));
      await pg.locator('#btn-prev').click(); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => state.currentIndex) === 1 && await questionText(pg) === asked[1].replace(/ /g, ' ').trim(), 'clicking Back did not show the previous card');
      await pg.locator('#btn-prev').click(); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => state.currentIndex) === 0 && await questionText(pg) === asked[0].replace(/ /g, ' ').trim(), 'a second click on Back did not show the card before');
      assert(await pg.locator('#btn-prev').isDisabled(), 'Back looks available on the first card');
      // Three and Twist: the words top right switch the same settings as The Deck's Three and the menu's Twist, and show it
      const on = id => pg.evaluate(id => document.getElementById(id).getAttribute('aria-pressed') === 'true' && document.getElementById(id).classList.contains('on'), id);
      await pg.locator('#btnTwist').click(); await pg.waitForTimeout(200);
      assert(await pg.evaluate(() => twistOn) && await on('btnTwist') && await on('partyBtnTwist'), 'the top-right Twist did not switch Twist on everywhere');
      await pg.evaluate(() => openMenu(document.getElementById('btn-menu'))); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => document.querySelector('#menuSideDrawer [data-menu-state="twist"]').textContent.trim()) === 'On', 'the menu does not say Twist is on');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
      await pg.locator('#btnTwist').click(); await pg.waitForTimeout(200);
      assert(!(await pg.evaluate(() => twistOn)) && !(await on('btnTwist')), 'the top-right Twist did not switch Twist off');
      await pg.locator('#btnPick').click(); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => pickMode && document.getElementById('pickToggle').classList.contains('on')) && await on('btnPick'), 'the top-right Three did not switch Three on in The Deck too');
      await pg.evaluate(() => document.getElementById('pickToggle').click()); await pg.waitForTimeout(500);
      assert(!(await pg.evaluate(() => pickMode)) && !(await on('btnPick')), 'switching Three off in The Deck did not show on the top-right Three');
    } finally { await ctx.close(); }
    const ph = await freshApp({});
    try {
      assert(await ph.pg.evaluate(() => ['btn-prev', 'btnPick', 'btnTwist'].every(id => document.getElementById(id).offsetParent === null)), 'the phone shows Back, Three or Twist');
    } finally { await ph.ctx.close(); }
  });

  await check('the pause takes the last card\'s colour, whatever the old Pause colour setting left on the device; the test switch is gone', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('bu-pause-colour', 'chapter'); } catch (e) { /* storage blocked */ } });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => consoleErrors.push(e.message));
    try {
      await pg.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await pg.waitForSelector('#card', { state: 'visible' });
      await pg.waitForTimeout(400);
      assert(await pg.evaluate(() => !document.getElementById('d-pausecolour')), 'the Pause colour switch is still in the menu');
      const r = await pg.evaluate(() => {
        // a card whose category colour is not its chapter's colour, so the two settings could be told apart
        const card = ALL_CARDS.find(c => CATEGORIES[c.level] && CHAPTERS_META[CATEGORIES[c.level].chapter] && CHAPTERS_META[CATEGORIES[c.level].chapter].color.toLowerCase() !== levelColor(c.level).toLowerCase());
        state.visibleDeck = [card];
        return { got: handEndColors().raw, want: levelColor(card.level), chapter: CHAPTERS_META[CATEGORIES[card.level].chapter].color };
      });
      assert(r.got === r.want && r.got.toLowerCase() !== r.chapter.toLowerCase(), `the pause colour is ${r.got}; the last card's is ${r.want} (its chapter's is ${r.chapter})`);
    } finally { await ctx.close(); }
  });

  // ── Wildcards (#76) ──────────────────────────────────────────────────────────────────────────
  // hands as the app builds them (no screen involved), as a list of "is it a wildcard" per place
  const wildcardHands = (pg, n, limit) => pg.evaluate(({ n, limit }) => {
    state.cardLimit = limit;
    return Array.from({ length: n }, () => { const b = buildFullDeck(); return sliceVisibleDeck(b.deck, b.unseen).map(c => c.level === WILDCARD_LEVEL); });
  }, { n, limit });

  await check('wildcards: in normal hands only, at most one a hand, never first, now and then; none in Coworkers, New people or the fixed sets', async () => {
    const { ctx, pg } = await freshApp({ wildcards: true });
    try {
      for (const limit of [5, 10, 20]) {
        const hands = await wildcardHands(pg, 150, limit);
        assert(hands.every(h => !h[0]), `a wildcard came first (limit ${limit})`);
        assert(hands.every(h => h.filter(Boolean).length <= 1), `a hand held two wildcards (limit ${limit})`);
        const withOne = hands.filter(h => h.some(Boolean)).length;
        assert(withOne > 5 && withOne < 45, `${withOne} of 150 hands had a wildcard (limit ${limit}): not about one in seven`);
      }
      const texts = await pg.evaluate(() => WILDCARD_CARDS.map(c => c.question));
      assert(JSON.stringify(texts) === JSON.stringify(["Ask anyone here the question you've been saving.", "Ask someone at the table what you really want to know."]), `wildcard texts: ${texts}`);
      for (const preset of ['work', 'newpeople', 'colbertmode', 'aronmode']) {
        await pg.evaluate(p => { applyPreset(p); }, preset);
        const hands = await wildcardHands(pg, 100, 5);
        assert(hands.every(h => !h.some(Boolean)), `a wildcard came up in ${preset}`);
      }
      await pg.evaluate(() => { state.activeToggles = new Set(['magic']); });
      assert((await wildcardHands(pg, 100, 5)).every(h => !h.some(Boolean)), 'a wildcard came up in Magical played alone');
    } finally { await ctx.close(); }
  });

  await check('wildcards: the switch in The Deck sits above Fixed Sets, starts on, turns them off (and the hand redraws), is remembered after a reload, and a Coworkers hand has none either way', async () => {
    const { ctx, pg } = await freshApp({ wildcards: true });
    try {
      await pg.locator('#btn-menu').click(); await pg.waitForTimeout(300);
      await pg.locator('#d-cats').click(); await pg.waitForTimeout(900);
      const row = pg.locator('#wildcardToggle');
      const r = await pg.evaluate(() => {
        const t = document.getElementById('wildcardToggle'), fixed = document.getElementById('fixedSeqToggle');
        return { name: t.querySelector('.ch-name').textContent, state: t.querySelector('.wc-state').textContent, on: t.getAttribute('aria-checked'),
          above: !!(t.compareDocumentPosition(fixed) & Node.DOCUMENT_POSITION_FOLLOWING), sameHeight: t.offsetHeight === fixed.offsetHeight, gap: fixed.getBoundingClientRect().top - t.getBoundingClientRect().bottom };
      });
      assert(r.name === 'Wildcards' && r.state === 'On' && r.on === 'true' && r.above, `row: ${JSON.stringify(r)}`);
      assert(r.sameHeight && r.gap < 20, `row shape: ${JSON.stringify(r)}`);
      await row.scrollIntoViewIfNeeded(); await row.click(); await pg.waitForTimeout(300);
      const off = await pg.evaluate(() => ({ on: state.wildcards, label: document.querySelector('#wildcardToggle .wc-state').textContent, stored: localStorage.getItem('bu.wildcards') }));
      assert(!off.on && off.label === 'Off' && off.stored === '0', `after a tap: ${JSON.stringify(off)}`);
      assert((await wildcardHands(pg, 150, 5)).every(h => !h.some(Boolean)), 'a wildcard came up with the switch off');
      await pg.reload(); await pg.waitForSelector('#card', { state: 'visible' }); await pg.waitForTimeout(400);
      assert(await pg.evaluate(() => !state.wildcards && document.getElementById('wildcardToggle').getAttribute('aria-checked') === 'false'), 'the switch was not remembered');
      await pg.evaluate(() => { setWildcardSwitch(true); });
      await pg.evaluate(() => { applyPreset('work'); });
      assert((await wildcardHands(pg, 100, 5)).every(h => !h.some(Boolean)), 'Coworkers got a wildcard with the switch on');
    } finally { await ctx.close(); }
  });

  await check('wildcards: the face says "Wildcard" on the card and in Spotlight, in gold; Twist does not apply; Three, favourites, the hand list and a saved hand carry it', async () => {
    const { ctx, pg } = await freshApp({ wildcards: true });
    try {
      const wild = await pg.evaluate(() => {
        const normal = ALL_CARDS.filter(c => c.level === 'culture').slice(0, 2);
        state.visibleDeck = [normal[0], WILDCARD_CARDS[0], normal[1]];
        state.fullDeck = [...state.visibleDeck];
        state.currentIndex = -1; state.reachedIdx = -1; renderProgress(); setCardDisplay(null);
        return WILDCARD_CARDS[0].question;
      });
      await drawCards(pg, 2);
      await pg.waitForTimeout(900);
      const f = await pg.evaluate(() => {
        const lvl = document.getElementById('card-level'), c = document.getElementById('card');
        return { level: lvl.textContent, q: document.getElementById('card-question').textContent.replace(/\u00A0/g, ' '), mark: c.classList.contains('mark-wildcard'),
          font: getComputedStyle(lvl).fontFamily, inlineColour: lvl.style.color, q2: document.getElementById('card-level').textContent,
          tick: document.querySelectorAll('.progress-tick')[1].style.getPropertyValue('--tick-color'), watermark: getComputedStyle(document.querySelector('#card .wc-mark')).display };
      });
      assert(f.level === 'Wildcard' && f.q === wild, `face: ${JSON.stringify(f)}`);
      assert(f.mark && /Federo/.test(f.font) && f.inlineColour === '' && f.watermark === 'flex', `look: ${JSON.stringify(f)}`);
      assert(f.tick.toLowerCase() === '#c9a84c', `the wildcard's place in the progress line is ${f.tick}, not gold`);
      // Twist switched on shows no line on it
      await pg.evaluate(() => toggleTwist());
      assert(await pg.evaluate(() => twistOn && currentTwist === null), 'Twist applied to a wildcard');
      await pg.evaluate(() => toggleTwist());
      // the next card is a normal one: the wildcard look goes with it
      await drawCards(pg, 1); await pg.waitForTimeout(900);
      assert(await pg.evaluate(() => !document.getElementById('card').classList.contains('mark-wildcard') && document.getElementById('card-level').textContent === 'Culture' ), 'the wildcard look stayed on the next card');
      // Spotlight, on the wildcard
      await pg.evaluate(() => { prevCard(); }); await pg.waitForTimeout(900);
      await pg.locator('#btnParty').click(); await pg.waitForTimeout(700);
      const sp = await pg.evaluate(() => ({ level: document.getElementById('party-level').textContent, mark: document.querySelector('.party-frame').classList.contains('mark-wildcard'), q: document.getElementById('party-question').textContent.replace(/\u00A0/g, ' ') }));
      assert(sp.level === 'Wildcard' && sp.mark && sp.q === wild, `Spotlight: ${JSON.stringify(sp)}`);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
      // favourite, hand list, saved hand
      await pg.evaluate(() => toggleFavourite());
      const other = await pg.evaluate(() => {
        const fav = document.querySelector('#favsList .play-card');
        const list = handListHTML().includes(WILDCARD_CARDS[0].question);
        const data = JSON.parse(JSON.stringify(serializeSession()));
        state.visibleDeck = []; restoreSessionData(data);
        return { fav: fav && fav.querySelector('.play-cat').textContent, list, restored: state.visibleDeck.map(c => c.level) };
      });
      assert(other.fav === 'Wildcard' && other.list, `favourites / list: ${JSON.stringify(other)}`);
      assert(JSON.stringify(other.restored) === JSON.stringify(['culture', 'wildcard', 'culture']), `a saved hand lost its wildcard: ${other.restored}`);
    } finally { await ctx.close(); }
  });

  await check('wildcards in a real hand (Arc and Random, 5 and 10): played card by card with Next to the end message and a new hand; counter, progress line, end message and deck label agree with the hand, a wildcard never starts a hand', async () => {
    const { ctx, pg } = await freshApp({ wildcards: true });
    const facts = () => pg.evaluate(() => ({
      idx: state.currentIndex, len: state.visibleDeck.length, wild: state.visibleDeck.map(c => c.level === WILDCARD_LEVEL),
      count: document.getElementById('progCountNum').textContent.replace(/\s+/g, ''),
      ticks: document.querySelectorAll('#progress .progress-tick:not(.end)').length,
      label: document.getElementById('deckCount').textContent, total: state.fullDeck.length,
      level: document.getElementById('card-level').textContent,
    }));
    // a hand the app builds by itself, as often as it takes to get one with a wildcard
    const drawHandWithWildcard = () => pg.evaluate(() => { for (let i = 0; i < 200; i++) { initDeck(); if (state.visibleDeck.some(c => c.level === WILDCARD_LEVEL)) return true; } return false; });
    try {
      for (const [mode, size] of [['arc', 5], ['arc', 10], ['wild', 5], ['wild', 10]]) {
        const tag = `${mode} ${size}`;
        await pg.evaluate(({ mode, size }) => { state.randomMode = mode; shuffleModeIdx = SHUFFLE_MODES.indexOf(mode); state.cardLimit = size; syncLimitButtons(); }, { mode, size });
        assert(await drawHandWithWildcard(), `${tag}: no hand with a wildcard in 60 hands`);
        const hand = await facts();
        assert(hand.len === size + 1 && !hand.wild[0] && hand.wild.filter(Boolean).length === 1, `${tag}: hand ${JSON.stringify(hand)}`);
        assert(hand.label === `${size} / ${hand.total}` || hand.label === `${size} cards`, `${tag}: deck label "${hand.label}" for ${size} cards of ${hand.total}`);
        for (let i = 0; i < hand.len; i++) {
          await pg.locator('#btn-next').click();
          await pg.waitForFunction(at => state.currentIndex === at, i, { timeout: 5000 });
          await pg.waitForTimeout(i === 0 ? 1600 : 700);
          const f = await facts();
          assert(f.count === `${i + 1}/${hand.len}` && f.ticks === hand.len, `${tag} card ${i + 1}: counter ${f.count}, ${f.ticks} ticks, hand of ${hand.len}`);
          assert((f.level === 'Wildcard') === hand.wild[i], `${tag} card ${i + 1}: title "${f.level}"`);
        }
        await pg.locator('#btn-next').click();   // past the last card: the end message
        await pg.waitForFunction(() => document.querySelector('#card-question .end-msg'), null, { timeout: 4000 });
        const msg = (await pg.locator('#card-question .end-msg').textContent()).trim();
        assert(msg === `Those were your ${hand.len} cards.`, `${tag}: end message "${msg}"`);
        // a new hand, the way a completed hold draws it
        await pg.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 7000 });
        await pg.evaluate(() => { nextCard(); });
        await pg.waitForFunction(() => state.currentIndex === 0, null, { timeout: 5000 });
        await pg.waitForTimeout(900);
        const next = await facts();
        assert(next.idx === 0 && next.level !== 'Wildcard' && next.count === `1/${next.len}` && next.ticks === next.len, `${tag}: new hand ${JSON.stringify(next)}`);
      }
    } finally { await ctx.close(); }
  });

  // ── #139: every card has a question number; saves, stars and Three's memory keep the number, not the wording ──
  await check('card numbers: every card has its own whole number, no number is both live and retired, and slots are worked out from the category names', async () => {
    const r = await page.evaluate(() => {
      const ids = KNOWN_CARDS.map(c => c.id), retired = RETIRED_CARDS.map(c => c.id);
      return {
        badId: KNOWN_CARDS.filter(c => !Number.isInteger(c.id)).map(c => c.question),
        dupes: ids.filter((id, i) => ids.indexOf(id) !== i),
        retiredDupes: retired.filter((id, i) => retired.indexOf(id) !== i),
        both: ids.filter(id => retired.includes(id)),
        retiredBad: RETIRED_CARDS.filter(c => !Number.isInteger(c.id) || typeof c.question !== 'string' || typeof c.level !== 'string').length,
        next: nextFreeCardId(), top: Math.max(...ids, ...retired),
        slots: [CARDS_BY_ID.get(1), WILDCARD_CARDS[0], WILDCARD_CARDS[1], ALL_CARDS.filter(c => c.level === 'aron')[4], ALL_CARDS.filter(c => c.level === 'usfriend')[3]].map(cardSlot),
        optional: COLBERT_OPTIONAL.map(id => CARDS_BY_ID.get(id)?.question),
        allSlotsOnce: new Set(KNOWN_CARDS.map(cardSlot)).size === KNOWN_CARDS.length,
        stored: (json => KNOWN_CARDS.some(c => json.includes(`"${cardSlot(c)}"`)))(JSON.stringify(serializeSession())),
      };
    });
    assert(!r.badId.length, `cards without a whole-number id: ${r.badId.join(' | ')}`);
    assert(!r.dupes.length, `a question number is used twice: ${r.dupes}`);
    assert(!r.retiredDupes.length && !r.both.length && !r.retiredBad, `retired cards: repeated ${r.retiredDupes}, also live ${r.both}, malformed ${r.retiredBad}`);
    assert(r.next === r.top + 1, `next free number ${r.next}, expected ${r.top + 1}`);
    assert(r.slots.join() === `${r.slots[0]},wildcard-1,wildcard-2,the36-5,usfriends-4` && /^[a-z0-9]+-1$/.test(r.slots[0]), `slots: ${r.slots}`);
    assert(r.allSlotsOnce, 'two cards share a slot');
    assert(r.optional.join('|') === 'Window or aisle?|Earliest memory?|Cats or dogs?', `Colbert's optional cards: ${r.optional}`);
    assert(!r.stored, 'a slot was written into a save');
  });

  const goToLink = async query => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => consoleErrors.push(e.message));
    await pg.goto(`http://127.0.0.1:${port}/${TARGET}${query}`);
    await pg.waitForSelector('#card', { state: 'visible' });
    await pg.waitForTimeout(500);
    return { ctx, pg };
  };
  await check('test link: ?q= lowercase, ?Q=, a question number, a slot with or without its hyphen, a display-name slot and an old code-key slot all pull up the card', async () => {
    const want = await page.evaluate(() => {
      const nth = (level, n) => ALL_CARDS.filter(c => c.level === level)[n - 1].id;
      return { number: CARDS_BY_ID.get(214).id, friendship7: nth('friends', 7), usfriends4: nth('usfriend', 4), the365: nth('aron', 5), date3: nth('date', 3), kinks2: nth('kinks', 2), wild: WILDCARD_CARDS[1].id };
    });
    const links = [
      ['?q=214', [214]],
      ['?Q=214', [214]],
      ['?q=Friendship-7', [want.friendship7]],
      ['?q=friendship7,USFRIENDS4', [want.friendship7, want.usfriends4]],
      ['?q=the36-5', [want.the365]],
      ['?q=date3,kinks2', [want.date3, want.kinks2]],
      ['?q=wildcard-2,nonsense,99999,214', [want.wild, 214]],
    ];
    for (const [query, ids] of links) {
      const { ctx, pg } = await goToLink(query);
      try {
        const got = await pg.evaluate(() => ({ ids: state.visibleDeck.map(c => c.id), active: state.queryDeckActive }));
        assert(got.active && JSON.stringify(got.ids) === JSON.stringify(ids), `${query} gave ${JSON.stringify(got.ids)}, expected ${JSON.stringify(ids)}`);
      } finally { await ctx.close(); }
    }
  });

  await check('a reworded card keeps its place in a saved evening, its star and its entry in Played; a retired card is left out of the hand and still reads in Favourites and Played', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 3);
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => {
        const out = {};
        const second = state.visibleDeck[1], fourth = state.visibleDeck[3], third = state.visibleDeck[2];
        toggleFavourite(second);
        const data = JSON.parse(JSON.stringify(serializeSession()));
        out.keys = Object.keys(data).filter(k => /Questions$/.test(k));
        out.logHasIds = data.sessionLog.every(c => Number.isInteger(c.id) && c.question && c.level);
        out.favHasIds = JSON.parse(localStorage.getItem('bu-favourites')).every(c => Number.isInteger(c.id));
        // the wording is improved after the evening was saved
        const was = second.question;
        second.question = 'A reworded question, after the evening was saved';
        const oldWording = third.question;
        state.visibleDeck = []; state.fullDeck = []; state.sessionLog = []; state.favourites = [];
        restoreSessionData(data); loadFavourites();
        out.pos = state.currentIndex; out.expectPos = data.position;
        out.sameCards = state.visibleDeck.map(c => c.id).join() === data.deckIds.join();
        out.logWording = state.sessionLog[1].question;
        out.favWording = state.favourites[0].question;
        out.starred = isFavouriteCard(second) && document.getElementById('cardStar').classList.contains('active') === isFavouriteCard(shownCard());
        out.drawer = (renderFavourites(), document.getElementById('favsList').textContent.includes('A reworded question'));
        second.question = was;
        // a card retired after the save: left out of the hand, position follows the card the player was on
        const retired = { id: 90001, level: 'life', question: 'A question that was retired' };
        const withRetired = { ...data, deckIds: [data.deckIds[0], retired.id, ...data.deckIds.slice(1)], position: data.position + 1,
          sessionLog: [...data.sessionLog, retired], seenFrom: 0 };
        localStorage.setItem('bu-favourites', JSON.stringify([retired, ...JSON.parse(localStorage.getItem('bu-favourites'))]));
        restoreSessionData(withRetired); loadFavourites();
        out.retiredLeftOut = state.visibleDeck.length === data.deckIds.length && state.visibleDeck.every(c => c.id !== retired.id);
        out.samePlace = state.currentIndex === data.position && state.visibleDeck[state.currentIndex].id === data.deckIds[data.position];
        out.retiredLog = state.sessionLog.at(-1).question;
        out.retiredFav = state.favourites[0].question;
        out.retiredNeverSeen = !state.loggedQuestions.has(null);
        void fourth; void oldWording;
        return out;
      });
      assert(!r.keys.length, `a save still holds cards by wording: ${r.keys}`);
      assert(r.logHasIds && r.favHasIds, 'the log or the favourites were saved without question numbers');
      assert(r.sameCards && r.pos === r.expectPos, `restored hand differs: same cards ${r.sameCards}, position ${r.pos} of ${r.expectPos}`);
      assert(r.logWording.startsWith('A reworded question') && r.favWording.startsWith('A reworded question'), `Played reads "${r.logWording}", Favourites "${r.favWording}"`);
      assert(r.starred && r.drawer, 'the star did not hold on the reworded card');
      assert(r.retiredLeftOut && r.samePlace, `retired card: left out ${r.retiredLeftOut}, same place ${r.samePlace}`);
      assert(r.retiredLog === 'A question that was retired' && r.retiredFav === 'A question that was retired', `retired wording: "${r.retiredLog}" / "${r.retiredFav}"`);
    } finally { await ctx.close(); }
  });

  await check('older saves that hold the wording still open: matched once by wording, written with numbers from then on; an unmatched entry is dropped from the hand and kept in Played and Favourites', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await drawCards(pg, 2);
      const r = await pg.evaluate(() => {
        const [a, b, c] = state.visibleDeck;
        const out = {};
        const legacy = {
          deckQuestions: [a.question, 'A question no card has any more', b.question.toUpperCase() + '  ', c.question],
          fullDeckQuestions: [a.question, b.question, c.question],
          position: 3, toggles: [...state.activeToggles], randomMode: 'wild', cardLimit: 5, activePreset: state.activePreset,
          sessionLog: [{ question: a.question, level: a.level }, { question: 'A question no card has any more', level: 'life' }],
          seenFrom: 0, skippedSeen: [c.question], handNo: 2, sitOut: { [b.question]: 9, 'not a card': 9 },
        };
        localStorage.setItem('bu-favourites', JSON.stringify([{ question: a.question, level: a.level }, { question: 'A question no card has any more', level: 'life' }]));
        state.visibleDeck = []; state.fullDeck = []; state.sessionLog = []; state.favourites = [];
        restoreSessionData(JSON.parse(JSON.stringify(legacy))); loadFavourites();
        out.deck = state.visibleDeck.map(x => x.id).join() === [a, b, c].map(x => x.id).join();
        out.pos = state.currentIndex; out.onC = state.visibleDeck[state.currentIndex]?.id === c.id;
        out.full = state.fullDeck.length;
        out.log = state.sessionLog.map(x => [x.id, x.question === a.question || x.question]);
        out.skipped = [...state.skippedSeen].join() === String(c.id);
        out.sit = JSON.stringify(state.sitOut) === JSON.stringify({ [b.id]: 9 });
        out.favs = state.favourites.map(x => x.id === a.id ? 'live' : x.id === null ? x.question : 'other');
        out.starred = isFavouriteCard(a);
        const saved = JSON.parse(JSON.stringify(serializeSession()));
        out.rewritten = Array.isArray(saved.deckIds) && saved.deckQuestions === undefined && saved.sessionLog[0].id === a.id;
        return out;
      });
      assert(r.deck && r.onC && r.pos === 2 && r.full === 3, `old hand: same cards ${r.deck}, position ${r.pos}, on the last card ${r.onC}, full deck ${r.full}`);
      assert(JSON.stringify(r.log) === JSON.stringify([[r.log[0][0], true], [null, 'A question no card has any more']]) && Number.isInteger(r.log[0][0]), `old log: ${JSON.stringify(r.log)}`);
      assert(r.skipped && r.sit, `old skipped / sit-out memory: skipped ${r.skipped}, sit out ${r.sit}`);
      assert(r.favs.join('|') === 'live|A question no card has any more' && r.starred, `old favourites: ${r.favs}`);
      assert(r.rewritten, 'the next save did not write numbers');
      // an old state file (version 1, wording) and an old plain list open the same way
      const opened = await pg.evaluate(() => {
        const [a, b] = state.visibleDeck;
        const file = `Old evening\n${'─'.repeat(40)}\n\n1. [Life]\n   ${a.question}\n\n${'─'.repeat(40)}\n${STATE_BLOCK_MARK}\n` + JSON.stringify({ format: STATE_FILE_FORMAT, version: 1, data: { deckQuestions: [a.question, b.question], position: 1, sessionLog: [], toggles: [...state.activeToggles] } });
        state.visibleDeck = []; state.fullDeck = [];
        const ok = openEveningFile(file);
        return { ok, ids: state.visibleDeck.map(c => c.id).join(), want: [a.id, b.id].join() };
      });
      assert(opened.ok && opened.ids === opened.want, `an old state file opened as ${opened.ids}, expected ${opened.want}`);
    } finally { await ctx.close(); }
  });

  await check('older saves are rewritten with card numbers at load, with no draw or star; a duplicate favourite becomes one; a later rewording keeps the star and the card in the evening', async () => {
    const { ctx, pg } = await freshApp();
    try {
      const old = await pg.evaluate(() => {
        const [a, b, c] = ALL_CARDS.filter(x => x.level === 'life');
        const data = { deckQuestions: [a.question, b.question, c.question], fullDeckQuestions: [a.question, b.question, c.question], position: 1, toggles: ['life'], randomMode: 'wild', cardLimit: 5, activePreset: '',
          sessionLog: [{ question: a.question, level: a.level }, { question: 'Gone for good', level: 'life' }], seenFrom: 0, skippedSeen: [c.question], handNo: 1, sitOut: { [c.question]: 4 }, savedAt: new Date().toISOString() };
        localStorage.setItem('bu-session', JSON.stringify(data));
        localStorage.setItem('bu-sessions', JSON.stringify([{ id: 'sess-old', name: 'Old evening', savedAt: data.savedAt, data }]));
        localStorage.setItem('bu-favourites', JSON.stringify([{ question: b.question, level: b.level }, { question: ` ${b.question.toUpperCase()} `, level: b.level }, { question: 'Gone for good', level: 'life' }]));
        return { ids: [a.id, b.id, c.id], bq: b.question };
      });
      await pg.reload(); await pg.waitForSelector('#card', { state: 'visible' }); await pg.waitForTimeout(700);
      const read = () => pg.evaluate(() => ({ session: JSON.parse(localStorage.getItem('bu-session')), sessions: JSON.parse(localStorage.getItem('bu-sessions')), favs: JSON.parse(localStorage.getItem('bu-favourites')), raw: ['bu-session', 'bu-sessions', 'bu-favourites'].map(k => localStorage.getItem(k)) }));
      const s = await read();
      const inIds = d => d.deckIds?.join() === old.ids.join() && d.fullDeckIds?.join() === old.ids.join() && d.deckQuestions === undefined && d.position === 1
        && d.sessionLog[0].id === old.ids[0] && d.sessionLog[1].id === null && d.sessionLog[1].question === 'Gone for good' && d.skippedSeen.join() === String(old.ids[2]) && JSON.stringify(d.sitOut) === JSON.stringify({ [old.ids[2]]: 4 });
      assert(inIds(s.session) && inIds(s.sessions[0].data), `saves not in number form after load: ${JSON.stringify(s.session).slice(-260)} / ${JSON.stringify(s.sessions[0].data).slice(-260)}`);
      assert(s.favs.length === 2 && s.favs[0].id === old.ids[1] && s.favs[0].question === old.bq && s.favs[1].id === null, `favourites after load: ${JSON.stringify(s.favs)}`);
      await pg.reload(); await pg.waitForSelector('#card', { state: 'visible' }); await pg.waitForTimeout(700);
      assert(JSON.stringify((await read()).raw) === JSON.stringify(s.raw), 'a second load wrote the saves again');
    } finally { await ctx.close(); }
    // the same card reworded afterwards: the star and the evening's card follow it
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => consoleErrors.push(e.message));
    try {
      await p2.goto(`http://127.0.0.1:${port}/${TARGET}`); await p2.waitForSelector('#card', { state: 'visible' });
      const b = await p2.evaluate(() => {
        const [a, b, c] = ALL_CARDS.filter(x => x.level === 'life');
        const data = { deckQuestions: [a.question, b.question, c.question], position: 1, toggles: ['life'], randomMode: 'wild', cardLimit: 5, savedAt: new Date().toISOString() };
        localStorage.setItem('bu-sessions', JSON.stringify([{ id: 'sess-old', name: 'Old evening', savedAt: data.savedAt, data }]));
        localStorage.setItem('bu-favourites', JSON.stringify([{ question: b.question, level: b.level }]));
        return { id: b.id, q: b.question };
      });
      await p2.reload(); await p2.waitForSelector('#card', { state: 'visible' }); await p2.waitForTimeout(500);
      await p2.route('**/questions.js*', async route => {
        const text = await (await import('node:fs/promises')).readFile(path.join(ROOT, 'questions.js'), 'utf8');
        await route.fulfill({ contentType: 'text/javascript', body: text.replace(b.q.replace(/"/g, '\\"'), 'Reworded after the move to numbers') });
      });
      await p2.reload(); await p2.waitForSelector('#card', { state: 'visible' }); await p2.waitForTimeout(700);
      const r = await p2.evaluate(() => { openStoredSession('sess-old'); return { fav: state.favourites[0].question, starred: isFavouriteCard(state.visibleDeck[1]), at: state.visibleDeck[state.currentIndex].question, n: state.visibleDeck.length }; });
      assert(r.fav === 'Reworded after the move to numbers' && r.starred && r.at === r.fav && r.n === 3, `after the rewording: ${JSON.stringify(r)}`);
    } finally { await ctx2.close(); }
  });

  await check('the dev build names the card on the card screen ("Friendship 7 · Question 214"); the public and work builds show nothing', async () => {
    for (const [profile, shows] of [['editor', true], ['public', false], ['work', false]]) {
      const { ctx, pg } = await goToLink(`?profile=${profile}&q=friendship-7`);
      try {
        // The card is shown once its question is on the face; the dev line is painted with it.
        await pg.waitForFunction(() => document.getElementById('card-question').textContent === ALL_CARDS.filter(c => c.level === 'friends')[6].question, null, { timeout: 5000 });
        if (shows) await pg.waitForFunction(() => document.getElementById('cardId').textContent !== '', null, { timeout: 5000 });
        const r = await pg.evaluate(() => {
          const el = document.getElementById('cardId'), card = ALL_CARDS.filter(c => c.level === 'friends')[6];
          return { text: el.textContent, shown: getComputedStyle(el).display !== 'none', want: `Friendship 7 · Question ${card.id}` };
        });
        assert(r.shown === shows && (shows ? r.text === r.want : r.text === ''), `${profile}: line "${r.text}" ${r.shown ? 'shown' : 'hidden'}, expected ${shows ? r.want : 'nothing'}`);
      } finally { await ctx.close(); }
    }
  });

  // ── Playing without thinking about the app (#180) ──
  await check('next hand: one tap on Next hand shows the first card of a new hand, on the main screen, with the keyboard and in Spotlight; no hold is ever needed', async () => {
    const toEnd = async () => {
      for (let i = 0; i < 12 && !(await page.evaluate(() => state.currentIndex >= state.visibleDeck.length)); i++) { await page.locator('#btn-next').click(); await page.waitForTimeout(250); }
      await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 8000 });
      await page.waitForTimeout(600);
    };
    for (const how of ['button', 'ArrowRight', 'Spotlight']) {
      await freshHand({ three: false });
      await page.locator('#btn-next').click(); await waitForCardIndex(page, 1);
      await page.waitForTimeout(1200);
      if (how === 'Spotlight') { await page.locator('#btnParty').click(); await page.waitForTimeout(400); }
      for (let i = 0; i < 12 && !(await page.evaluate(() => state.currentIndex >= state.visibleDeck.length)); i++) {
        if (how === 'Spotlight') await page.locator('#partyNext').click(); else await page.locator('#btn-next').click();
        await page.waitForTimeout(250);
      }
      await page.waitForFunction(() => state.handSide === 'intermezzo', null, { timeout: 8000 });
      await page.waitForTimeout(600);
      const handBefore = await page.evaluate(() => state.handNo);
      assert((await imBtn()) === 'Next hand', `${how}: button reads "${await imBtn()}"`);
      if (how === 'button') await page.locator('#btn-next').click();
      else if (how === 'ArrowRight') await page.keyboard.press('ArrowRight');
      else await page.locator('#partyNext').click();
      await waitForCardIndex(page, 1);
      const st = await page.evaluate(() => ({ hand: state.handNo, side: state.handSide, total: state.visibleDeck.length }));
      assert(st.hand === handBefore + 1 && st.side === null && st.total > 0, `${how}: one tap did not start a new hand: ${JSON.stringify(st)}`);
      if (how === 'Spotlight') { await page.locator('#partyExit').click(); await page.waitForTimeout(300); }
    }
  });

  await check('double press: two presses within a blink on Next card draw one card; the tail of a double tap on End of hand does not run through the pause', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', guard: true });
    const p = await ctx.newPage();
    try {
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      await p.evaluate(() => { state.cardLimit = 5; syncLimitButtons(); initDeck(); });
      await p.waitForTimeout(300);
      const idx = () => p.evaluate(() => state.currentIndex + 1);
      await p.locator('#btn-next').dblclick(); await p.waitForTimeout(1300);
      assert((await idx()) === 1, `a double tap on Draw Card drew ${await idx()} cards`);
      await p.locator('#btn-next').dblclick(); await p.waitForTimeout(700);
      assert((await idx()) === 2, `a double tap on Next Card moved to card ${await idx()}`);
      await p.locator('#btn-next').click(); await p.waitForTimeout(700);
      assert((await idx()) === 3, 'a press after the pause of half a second was ignored');
      await p.locator('#btn-next').click(); await p.waitForTimeout(700);
      await p.locator('#btn-next').click(); await p.waitForTimeout(700);
      assert((await idx()) === 5 && (await p.locator('#btn-next').textContent()).trim() === 'End of hand', 'could not walk to the last card');
      const hand = await p.evaluate(() => state.handNo);
      await p.locator('#btn-next').dblclick();   // End of hand, then the tail of the double tap
      await p.waitForTimeout(600);
      await p.locator('#btn-next').click();   // still inside the second the pause arrives in
      await p.waitForTimeout(300);
      const st = await p.evaluate(() => ({ hand: state.handNo, end: state.currentIndex >= state.visibleDeck.length }));
      assert(st.end && st.hand === hand, `a press at the pause started a hand or went back: ${JSON.stringify(st)}`);
    } finally { await ctx.close(); }
  });

  await check('three others: with the three choices up the gold button says Three others and gives three different questions, at the start of a hand and mid-hand; the words return when the choices close', async () => {
    await freshHand({ three: true });
    const opts = () => page.evaluate(() => ({ qs: state.pickOptions.options.map(c => c.question), step: state.pickOptions.step, label: document.getElementById('btn-next').textContent.trim(), shown: [...document.querySelectorAll('#cardPicker .pick-opt-q')].map(e => e.textContent) }));
    await page.locator('#card').click(); await waitPicker(true);
    for (const at of ['the start of a hand', 'mid-hand']) {
      if (at === 'mid-hand') {
        await page.locator('#cardPicker .pick-opt').nth(0).click(); await waitForCardIndex(page, 1);
        assert((await imBtn()) === 'Next Card', `after a pick the button reads "${await imBtn()}"`);
        await page.waitForTimeout(300);
        await page.locator('#btn-next').click(); await waitPicker(true);
      }
      const first = await opts();
      assert(first.label === 'Three others', `${at}: button reads "${first.label}"`);
      await page.locator('#btn-next').click(); await page.waitForTimeout(300);
      const second = await opts();
      assert(second.step === first.step && second.qs.length === 3 && new Set(second.qs).size === 3, `${at}: ${second.qs.length} options after Three others`);
      assert(second.qs.every(q => !first.qs.includes(q)), `${at}: Three others showed a question from the three before`);
      assert(second.shown.length === 3, `${at}: the screen shows ${second.shown.length} options`);
      assert(await page.evaluate(q => q.every(x => { const c = cardByWording(x); return state.handOffered.has(c.id) && state.sitOut[c.id] > state.handNo; }), first.qs), `${at}: the three passed over are not counted as passed over`);
      assert((await imBtn()) === 'Three others', `${at}: the button lost its words after Three others`);
    }
    await page.keyboard.press('ArrowLeft'); await waitPicker(false);
    assert((await imBtn()) === 'Next Card', `after the choices closed the button reads "${await imBtn()}"`);
    // Spotlight: its next arrow gives three others too
    await page.locator('#btn-next').click(); await waitPicker(true);
    await page.locator('#btnParty').click(); await page.waitForTimeout(400);
    const before = await page.evaluate(() => state.pickOptions.options.map(c => c.question));
    await page.locator('#partyNext').click(); await page.waitForTimeout(300);
    const after = await page.evaluate(() => state.pickOptions.options.map(c => c.question));
    assert(after.length === 3 && after.every(q => !before.includes(q)), 'Spotlight: Next did not give three others');
    await page.locator('#partyExit').click(); await page.waitForTimeout(300);
  });

  await check('back button: back closes the Menu, a sheet and The Deck and stays in the app; a layer closed by its own control leaves no stale entry', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    try {
      const url = `http://127.0.0.1:${port}/${TARGET}`;
      await p.goto(url);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      const open = () => p.evaluate(() => ({ drawer: !!document.querySelector('[id$="Drawer"].open'), deck: document.getElementById('cat-area').classList.contains('sheet-open'), party: state.partyMode }));
      const len0 = await p.evaluate(() => history.length);
      await p.locator('#btn-menu').click(); await p.waitForTimeout(900);
      assert((await open()).drawer, 'the Menu did not open');
      await p.goBack(); await p.waitForTimeout(500);
      assert(p.url() === url && !(await open()).drawer && await p.locator('#card').isVisible(), `back from the Menu: ${p.url()} ${JSON.stringify(await open())}`);
      await p.locator('#btn-menu').click(); await p.waitForTimeout(900);
      await p.locator('#d-played').click(); await p.waitForTimeout(900);
      assert(await p.evaluate(() => document.getElementById('playedDrawer').classList.contains('open')), 'Played did not open');
      await p.goBack(); await p.waitForTimeout(500);
      assert(p.url() === url && !(await open()).drawer, 'back from a sheet left it open or left the app');
      await p.locator('#tokCats').click(); await p.waitForTimeout(900);
      assert((await open()).deck, 'The Deck did not open');
      await p.goBack(); await p.waitForTimeout(700);
      assert(p.url() === url && !(await open()).deck && await p.locator('#card').isVisible(), `back from The Deck: ${p.url()} ${JSON.stringify(await open())}`);
      await p.locator('#btn-next').click(); await p.waitForTimeout(1300);
      await p.locator('#btnParty').click(); await p.waitForTimeout(500);
      assert((await open()).party, 'Spotlight did not open');
      await p.goBack(); await p.waitForTimeout(500);
      assert(p.url() === url && !(await open()).party, 'back from Spotlight left it open or left the app');
      // closed by its own control: no entry left behind
      await p.locator('#btn-menu').click(); await p.waitForTimeout(900);
      await p.keyboard.press('Escape'); await p.waitForTimeout(700);
      assert(!(await open()).drawer, 'Escape did not close the Menu');
      const st = await p.evaluate(() => ({ len: history.length, mark: !!history.state?.buLayer }));
      assert(!st.mark, `a stale entry is left after closing the Menu: ${JSON.stringify(st)}`);
      assert(st.len <= len0 + 1, `history grew: ${len0} -> ${st.len}`);
    } finally { await ctx.close(); }
  });

  await check('reload after the last card: the button reads End of hand', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    try {
      await p.goto(`http://127.0.0.1:${port}/${TARGET}`);
      await p.waitForSelector('#card', { state: 'visible' });
      await p.waitForTimeout(500);
      await p.evaluate(() => { state.cardLimit = 3; syncLimitButtons(); initDeck(); });
      await p.waitForTimeout(300);
      const label = async () => (await p.locator('#btn-next').textContent()).trim();
      for (let i = 0; i < 3; i++) { await p.locator('#btn-next').click(); await p.waitForTimeout(1300); }
      assert((await label()) === 'End of hand', `before the reload the last card reads "${await label()}"`);
      await p.locator('#btn-next').click(); await p.waitForTimeout(1500);   // the message shows
      await p.reload(); await p.waitForSelector('#card', { state: 'visible' }); await p.waitForTimeout(900);
      const st = await p.evaluate(() => ({ idx: state.currentIndex, last: state.visibleDeck.length - 1 }));
      assert(st.idx === st.last, `the last card is not shown after the reload: ${JSON.stringify(st)}`);
      assert((await label()) === 'End of hand', `after the reload the last card reads "${await label()}"`);
    } finally { await ctx.close(); }
  });

  // ── Design review fixes: nothing cut silently, hints that teach and go, the note off the title, Jost and 44px, fixed sets ──
  await check('a long question with Twist on a phone is never cut silently: question and Twist scroll together, the edge it carries on past fades', async () => {
    for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      const { ctx, pg } = await freshApp({ viewport: vp });
      try {
        await pg.locator('#btn-next').click(); await pg.waitForTimeout(1600);
        await twistFromMenu(pg);
        await pg.evaluate(() => { const c = ALL_CARDS.slice().sort((a, b) => translateQ(b).length - translateQ(a).length)[0]; setCardDisplay(c); });
        await pg.waitForTimeout(200);
        const top = await pg.evaluate(() => { const b = document.querySelector('#card .card-body-inner'); return { below: b.classList.contains('more-below'), above: b.classList.contains('more-above'), inside: b.contains(document.getElementById('twistSentence')), twist: document.getElementById('twistSentence').textContent }; });
        assert(top.twist && top.inside, `${vp.width}: the Twist line is not with the question: ${JSON.stringify(top)}`);
        assert(top.below && !top.above, `${vp.width}: a question running past the card's foot shows no sign of more: ${JSON.stringify(top)}`);
        await pg.locator('#card .card-body-inner').evaluate(b => { b.scrollTop = b.scrollHeight; }); await pg.waitForTimeout(200);
        const end = await pg.evaluate(() => { const b = document.querySelector('#card .card-body-inner'), t = document.getElementById('twistSentence').getBoundingClientRect(), r = b.getBoundingClientRect(); return { below: b.classList.contains('more-below'), above: b.classList.contains('more-above'), twistIn: t.bottom <= r.bottom + 1 && t.top >= r.top }; });
        assert(end.above && !end.below && end.twistIn, `${vp.width}: scrolled to the end, the Twist line is not reachable or the fades are wrong: ${JSON.stringify(end)}`);
        await pg.evaluate(() => nextCard()); await pg.waitForTimeout(700);
        assert(await pg.evaluate(() => document.querySelector('#card .card-body-inner').scrollTop === 0), `${vp.width}: the next question did not start at its first line`);
      } finally { await ctx.close(); }
    }
  });

  await check('hints beside the card: the phone shows Spotlight\'s until it is used, then it fades; a computer retires Spotlight\'s, Three\'s and Twist\'s hover hints once used', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await pg.locator('#btn-next').click(); await pg.waitForTimeout(1600);
      const shown = () => pg.evaluate(() => { const h = document.querySelector('#btnParty .row-hint'); return h.checkVisibility({ opacityProperty: true, visibilityProperty: true }); });
      assert(await shown(), 'the phone shows no hint under Spotlight before it is used');
      await pg.locator('#btnParty').click(); await pg.waitForTimeout(600);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(1600);
      assert(!(await shown()), 'Spotlight\'s hint is still there after Spotlight was used');
    } finally { await ctx.close(); }
    const pc = await freshApp({ viewport: { width: 1440, height: 900 }, hasTouch: false });
    try {
      const p = pc.pg;
      await p.locator('#btn-next').click(); await p.waitForTimeout(1600);
      const hoverShows = async id => { await p.locator(id).hover(); await p.waitForTimeout(350); const v = await p.evaluate(s => document.querySelector(`${s} .row-hint`).checkVisibility({ opacityProperty: true, visibilityProperty: true }), id); await p.mouse.move(2, 2); await p.waitForTimeout(900); return v; };
      for (const id of ['#btnPick', '#btnParty', '#btnTwist']) assert(await hoverShows(id), `${id}: no hint on hover before it is used`);
      await p.locator('#btnTwist').click(); await p.waitForTimeout(200);
      await p.locator('#btnPick').click(); await p.waitForTimeout(200);
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      await p.locator('#btnParty').click(); await p.waitForTimeout(600);
      await p.keyboard.press('Escape'); await p.waitForTimeout(600);
      await p.mouse.move(2, 2); await p.waitForTimeout(1200);
      for (const id of ['#btnPick', '#btnParty', '#btnTwist']) assert(!(await hoverShows(id)), `${id}: the hover hint still shows after the word was used`);
    } finally { await pc.ctx.close(); }
  });

  await check('note on every layout: Start over\'s note stands clear of the title, the card and every control, on phones upright and sideways and on computers', async () => {
    for (const vp of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }, { width: 1024, height: 768 }, { width: 360, height: 640 }, { width: 412, height: 915 }, { width: 844, height: 390 }, { width: 640, height: 360 }]) {
      const { ctx, pg } = await freshApp({ viewport: vp, hasTouch: vp.width < 900 });
      try {
        await pg.locator('#btn-next').click(); await pg.waitForTimeout(1600);
        await pg.locator('#btn-menu').click(); await pg.waitForTimeout(900);
        await pg.locator('[data-menu="start"]:visible').click(); await pg.waitForTimeout(700);
        const r = await pg.evaluate(() => {
          const box = s => document.querySelector(s).getBoundingClientRect();
          const n = box('#note'), hit = o => o.left < n.right && o.right > n.left && o.top < n.bottom && o.bottom > n.top;
          const controls = [...document.querySelectorAll('button, a[href], input')].filter(el => !el.closest('#note') && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && hit(el.getBoundingClientRect())).map(el => el.id || el.className);
          return { visible: document.getElementById('note').classList.contains('visible'), title: hit(box('.title')), sub: hit(box('.subtitle')), card: hit(box('#card')), controls, inside: n.left >= 0 && n.right <= innerWidth && n.top >= 0 && n.bottom <= innerHeight };
        });
        assert(r.visible && r.inside && !r.title && !r.sub && !r.card && !r.controls.length, `${vp.width}x${vp.height}: ${JSON.stringify(r)}`);
      } finally { await ctx.close(); }
    }
  });

  await check('The Deck: preset names are set in Jost, and every choice on the plate gives a finger at least 44px each way', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await pg.evaluate(() => window.openCats()); await pg.waitForTimeout(900);
      const font = await pg.evaluate(() => getComputedStyle(document.querySelector('.preset-row .pick-word')).fontFamily);
      assert(/^"?Jost/.test(font), `preset names are in ${font}`);
      const small = await pg.evaluate(() => [...document.querySelectorAll('#cat-area :is(.shuffle-toggle-opt,.limit-btn,.three-opt)')].filter(el => el.checkVisibility()).map(el => {
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect(); let w = 0, h = 0;
        for (let x = r.left - 40; x < r.right + 40; x++) if (document.elementFromPoint(x, r.top + r.height / 2) === el) w++;
        for (let y = r.top - 30; y < r.bottom + 30; y++) if (document.elementFromPoint(r.left + r.width / 2, y) === el) h++;
        return { t: el.textContent.trim(), w, h };
      }).filter(o => o.w < 44 || o.h < 44));
      assert(!small.length, `plate choices under 44px: ${JSON.stringify(small)}`);
    } finally { await ctx.close(); }
  });

  await check('fixed sets: picking The 36 lights it and leaves The Deck open with no plate and no None / Open all; Select deck starts it at question 1', async () => {
    const { ctx, pg } = await freshApp();
    try {
      await pg.evaluate(() => window.openCats()); await pg.waitForTimeout(900);
      await pg.locator('#fixedSeqToggle').click(); await pg.waitForTimeout(600);
      await pg.locator('.mode-btn[data-mode="aronmode"]').click(); await pg.waitForTimeout(800);
      const st = await pg.evaluate(() => ({ open: document.getElementById('cat-area').classList.contains('sheet-open'), idx: state.currentIndex, lit: document.querySelector('.mode-btn[data-mode="aronmode"]').classList.contains('active'),
        shown: ['.play-sect--2', '#deselectAll', '#foldAll'].filter(s => document.querySelector(s).checkVisibility()) }));
      assert(st.open && st.idx === -1 && st.lit, `picking The 36 did not just light it: ${JSON.stringify(st)}`);
      assert(!st.shown.length, `still on screen with a fixed set: ${st.shown}`);
      await pg.locator('#catGoBtn').click(); await pg.waitForTimeout(1800);
      const after = await pg.evaluate(() => ({ idx: state.currentIndex, first: state.visibleDeck[0]?.id === ALL_CARDS.find(c => c.level === 'aron').id, open: document.getElementById('cat-area').classList.contains('sheet-open') }));
      assert(after.idx === 0 && after.first && !after.open, `Select deck did not start The 36: ${JSON.stringify(after)}`);
    } finally { await ctx.close(); }
  });

  await check('no uncaught page errors were raised during the run', async () => {
    assert(consoleErrors.length === 0, `page errors: ${consoleErrors.join(' | ')}`);
  });

  await browser.close();
  server.close();

  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.${skipped ? ` (${skipped} not picked: --smoke/--only)` : ''}\n`);
  if (failed.length) process.exit(1);
}

run().catch((e) => { console.error(e); process.exit(1); });
