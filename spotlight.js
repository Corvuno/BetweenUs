// ── SPOTLIGHT ────────────────────────────────────────────────────────────────
// The question alone, under the card's crown. It opens by its sign, and by turning a phone on its side: there
// is no other sideways screen on a phone, so turning back is the way out. What it shows is tableView(), as on
// the card screen; a press on the left of the screen goes back, anywhere else goes on.

const spot = { open: false, face: null, colour: '', restTimer: 0 };   // open: opened by its sign, whatever the phone does
const spotVisible = () => spot.open || shape === 'side';
const SPOT_BACK_SHARE = .28;    // the left part of the screen that goes back
const SPOT_REST_MS = 2800;      // after the last touch the signs sink to a third of their strength; they keep working

// Where everything stands. u: one unit of the drawing; reach: how far the crown's lines run, in units.
function spotPlaces() {
  const W = innerWidth, H = innerHeight;
  if (shape === 'side') {
    const u = clamp(W / 844, .78, 1.2), tall = H > 350 * u, edge = 46 * u, crown = (tall ? 42 : 30) * u, name = (tall ? 96 : 80) * u, row = H - (tall ? 44 : 34) * u;
    const q = [name + (tall ? 18 : 14) * u, H - (tall ? 32 : 22) * u], mid = (q[0] + q[1]) / 2;
    return { W, H, u, v: u, edge, crown, name, q, width: Math.min(656 * u, W - 2 * (edge + 40 * u)), sizes: tall ? [46, 42, 38, 34, 31, 27, 23] : [42, 38, 34, 30, 27, 24, 20], lh: 1.2, balance: true,
      columns: true, three: tall ? [21, 19, 17, 15] : [20, 18, 16, 14], threeEnd: row - 24 * u,
      signs: { back: [edge + 5 * u, mid], next: [W - edge - 5 * u, mid], star: [edge + 11 * u, row], redraw: [edge, row], three: [W - edge - 12 * u, row] } };
  }
  if (shape === 'wide') {
    const u = Math.min(W / 844, H / 400), v = Math.max(u, .9), edge = 46 * u, spare = Math.max(0, H - W * 400 / 844), tall = clamp(spare / (W * .6), 0, 1);
    const crown = 42 * u + spare * .07, name = crown + 54 * u, row = H - Math.max(44 * u, 30) - spare * .02, q = [name + 18 * u, row - 32 * v], mid = (q[0] + q[1]) / 2 - spare * .02;
    const columns = W / H > 1.15, steps = from => Array.from({ length: 14 }, (_, i) => from * .94 ** i);
    return { W, H, u, v, edge, crown, name, q, mid, width: Math.min(W - 2 * (edge + 48 * u), 760 * u), sizes: steps(46 * (1 + .35 * tall)), lh: 1.2, balance: true,
      columns, three: steps((columns ? 24 : 21) * (1 + (columns ? .25 : .6) * tall)), threeEnd: row - 34 * v,
      signs: { back: [edge + 4.6 * v, mid], next: [W - edge - 4.6 * v, mid], star: [edge + 11.5 * v, row], redraw: [edge, row], leave: [W / 2, row], three: [W - edge - 11.5 * v, row] } };
  }
  const u = Math.min(W / 390, H / 750), spare = H - 750 * u, edge = 27.75 * u, crown = 68 * u + spare * .1, name = crown + 57 * u, row = H - 58 * u - spare * .1;
  return { W, H, u, v: u, edge, crown, name, q: [name + 17 * u, row - 64 * u], width: Math.min(W - 2 * edge, 480 * u), sizes: [42, 38, 34, 31, 29, 26, 23], lh: 1.23, balance: false,
    columns: false, three: [22, 20, 18, 16], threeEnd: row - 60 * u,
    signs: { back: [edge + 4.6 * u, row], next: [W - edge - 4.6 * u, row], star: [W / 2, row], redraw: [W / 2, row, true], leave: [W / 2 - 83 * u, row], three: [W / 2 + 83 * u, row] } };
}

const spotLines = (P, card, x, y, far) => {
  const start = halfName(card, 16) + 18.5, length = Math.min(50, far / P.u - start);
  return length > 12 ? `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(P.u)})">${nameLines(0, 0, start - 15, cardColour(card), 15, length)}</g>` : '';
};
// the largest step at which it fits its room
function fitSize(els, sizes, u, fits) {
  for (const s of sizes) {
    els.forEach(e => { e.style.fontSize = px(s * u); });
    if (fits(els.map(e => e.offsetHeight))) break;
  }
}

function spotFace(view, P) {
  const el = document.createElement('div');
  el.className = 'sp-face';
  $('spFaces').append(el);
  const add = (html, box) => { el.insertAdjacentHTML('beforeend', html); const e = /** @type {HTMLElement} */ (el.lastElementChild); setBox(e, box); return e; };
  const nameAt = (card, x, y) => add(`<p class="sp-name" style="color:${cardColour(card)}">${nameHTML(card)}</p>`, { left: x, top: y, fontSize: 16 * P.u });
  let art = '';
  if (view.kind === 'three') {
    const n = view.options.length, gap = (shape === 'wide' ? 40 : 36) * P.u, near = 20 * P.u;
    const cw = P.columns ? (P.W - 2 * P.edge - (n - 1) * gap) / n : Math.min(P.W - 2 * P.edge, 620 * P.u), qw = P.columns ? cw - 32 * P.u : cw - 26 * P.u;
    const picks = view.options.map((card, i) => add(`<button type="button" class="sp-pick q" data-act="pick" data-i="${i}" style="--c:${cardColour(card)}"><span>${questionHTML(card.question)}</span>${SIGN.arrow(1)}</button>`,
      { width: qw, left: P.columns ? P.edge + i * (cw + gap) + (cw - qw) / 2 : (P.W - qw) / 2 }));
    const room = P.threeEnd - P.name, total = hs => hs.reduce((a, h) => a + h + near, 0);
    fitSize(picks, P.three, P.u, hs => (P.columns ? Math.max(...hs) + near <= room : total(hs) + (n - 1) * 24 * P.u <= room));
    const hs = picks.map(p => p.offsetHeight), air = P.columns ? 0 : Math.min((room - total(hs)) / Math.max(1, n - 1), 110 * P.u);
    let y = P.columns ? P.name + Math.max(0, (room - near - Math.max(...hs)) * .2) : P.name + Math.max(0, (room - total(hs) - air * (n - 1)) / 2);
    picks.forEach((p, i) => {
      const x = P.columns ? P.edge + i * (cw + gap) + cw / 2 : P.W / 2, card = view.options[i];
      nameAt(card, x, y);
      art += spotLines(P, card, x, y, cw / 2);
      p.style.top = px(y + near);
      if (!P.columns) y += near + hs[i] + air;
    });
  } else if (view.kind === 'start') {
    const box = add(`<div class="box start">${LOGO}<i class="shade"></i><p class="q">${START_LINES.join('<br>')}</p></div>`, { left: 0, width: P.W, top: P.q[0] - 30 * P.u, height: P.q[1] - P.q[0] + 30 * P.u });
    box.style.setProperty('--k', String(P.u * (shape === 'side' ? .82 : 1.05)));
    glow(el);
  } else {
    if (view.card) { nameAt(view.card, P.W / 2, P.name); art = spotLines(P, view.card, P.W / 2, P.name, P.W / 2 - P.edge); }
    const text = view.card ? questionHTML(view.card.question) : view.kind === 'none' ? 'Select at least one category.' : 'Intermezzo';
    const q = add(`<p class="q sp-q">${text}</p>`, { left: (P.W - P.width) / 2, width: P.width });
    q.style.lineHeight = String(P.lh);
    q.style.textWrap = P.balance ? 'balance' : 'pretty';
    fitSize([q], P.sizes, P.u, ([h]) => h <= P.q[1] - P.q[0]);
    q.style.top = px((P.mid ?? (P.q[0] + P.q[1]) / 2) - q.offsetHeight / 2);
  }
  el.insertAdjacentHTML('afterbegin', `<svg class="lines" aria-hidden="true">${art}</svg>`);
  if (view.card && isAfterDark(view.card)) el.insertAdjacentHTML('afterbegin', '<div class="night" aria-hidden="true"></div>');
  spot.face = el;
  return el;
}

function drawSpotCrown(view, P) {
  spot.colour = frameInk(view);
  $('spCrown').innerHTML = `<g transform="translate(${n2(P.W / 2)} ${n2(P.crown)}) scale(${n2(P.u)})">${crownAlone(spot.colour, (P.W / 2 - P.edge) / P.u, nextId())}</g>`;
}
function placeSigns(view, P) {
  const el = $('spotlight'), one = view.kind === 'card', three = view.kind === 'three';
  el.style.setProperty('--u', String(n2(P.v)));
  el.style.setProperty('--cat', view.card ? cardColour(view.card) : INK.bright);
  const shown = { back: canGoBack() && !three && !hintIsTaught('back'), next: !three && view.kind !== 'none' && !hintIsTaught('next'), star: one, redraw: three, leave: shape !== 'side', three: !isFixedSet() && (one || three || view.kind === 'start' && shape !== 'side') };
  el.querySelectorAll('.sp-sign').forEach(b => {
    const at = P.signs[b.dataset.sign], on = !!at && shown[b.dataset.sign];
    b.classList.toggle('gone', !on);
    b.disabled = !on;
    if (at) setBox(b, { left: at[0], top: at[1] });
    b.classList.toggle('middle', !!at?.[2]);
  });
  const press = (sign, on) => { const b = el.querySelector(`[data-sign="${sign}"]`); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  press('star', one && isFavouriteCard(view.card));
  press('three', pickMode);
}

function layoutSpotlight() {
  if (!spotVisible()) return;
  const view = tableView(), P = spotPlaces();
  $('spFaces').replaceChildren();
  drawSpotCrown(view, P);
  spotFace(view, P);
  placeSigns(view, P);
  moveSpotlightIn(P);
}
let spotSwap = 0;
function refreshSpotlight(view, isNew) {
  if (!spotVisible()) return;
  const P = spotPlaces();
  placeSigns(view, P);
  if (!isNew) return;
  wakeSpotlight();
  if (spotSwap) return;   // the crown is shutting: this press only changes which card comes
  const calm = reducedMotion.matches;
  [...$('spFaces').children].forEach(f => leaveWords(f, calm ? 80 : MOVE.leave));
  if (!calm) blades($('spCrown'), false, MOVE.fold, EASE.move);
  spotSwap = window.setTimeout(() => {
    spotSwap = 0;
    if (!spotVisible()) return;
    const now = tableView(), places = spotPlaces(), el = (drawSpotCrown(now, places), spotFace(now, places)), [rise, riseMs] = MOVE.rise;
    if (calm) { fadeIn(el); return; }
    blades($('spCrown'), true, MOVE.open, EASE.out);
    animate($('spCrown').querySelector('.cr-tint'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 480, EASE.move, 40, 'backwards');
    el.querySelectorAll('.sp-name, .lines, .night').forEach(e => fadeIn(e, MOVE.name));
    el.querySelectorAll('.q').forEach(e => { fadeIn(e, MOVE.question); animate(e, [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], riseMs, EASE.out, 0, 'backwards'); });
  }, calm ? 80 : MOVE.fold);
}

function wakeSpotlight() {
  $('spotlight').classList.remove('rest');
  clearTimeout(spot.restTimer);
  spot.restTimer = window.setTimeout(() => $('spotlight').classList.add('rest'), SPOT_REST_MS);
}

/* Spotlight comes and goes with the crown as the one thing that stays. By its sign the crown glides from the card
   to its own place; on a turn it stands there at once, the card hanging from it fades, and the lines stretch to
   the new width. Over an open sheet there is no crown to hold on to: everything fades. `wait` gives the phone time
   to finish its own turn of the picture. */
const TURN_WAIT_MS = 180, SPOT_ENTER_MS = 900;
const spotEntry = { at: -SPOT_ENTER_MS, turned: false };
function showSpotlight(turned) {
  const el = $('spotlight');
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  $('table').inert = true;
  Object.assign(spotEntry, { at: performance.now(), turned });
  layoutSpotlight();
  wakeSpotlight();
  keepAwake();
}
// A turning phone changes its window more than once, and each time everything here is drawn anew: the movement is
// laid over the new drawing at the moment it had reached.
function moveSpotlightIn(P) {
  const since = performance.now() - spotEntry.at, { turned } = spotEntry;
  if (since >= SPOT_ENTER_MS) return;
  if (reducedMotion.matches) { reached(fadeIn($('spotlight')), since); return; }
  const wait = turned ? TURN_WAIT_MS : 0, words = wait + (turned ? 90 : 150), crownY = G.top + 13.65 * G.k, crown = $('spCrown').firstElementChild, half = P.W / 2 - G.w / 2;
  const go = (...args) => reached(animate(...args), since);
  if (turned) $('table').style.visibility = sheetOpen() ? 'hidden' : '';
  if (turned && !sheetOpen()) $('table').style.transform = `translate(${px(P.W / 2 - G.W / 2)}, ${px(P.crown - crownY)})`;   // the card hangs from the crown while it fades
  go($('spGround'), [{ opacity: 0 }, { opacity: 1 }], 170, EASE.leave, Math.max(0, wait - 90), 'backwards');
  if (sheetOpen()) reached(fadeIn($('spCrown'), 320, words), since);
  else {
    if (!turned) go(crown, [{ transform: `translate(${px(P.W / 2)}, ${px(crownY)}) scale(${G.k})` }, { transform: `translate(${px(P.W / 2)}, ${px(P.crown)}) scale(${P.u})` }], 420, EASE.move, 0, 'none');
    go($('spCrown'), [{ clipPath: `inset(0 ${px(half)})` }, { clipPath: 'inset(0 0px)' }], 620, EASE.move, wait, 'backwards');
  }
  reached(fadeIn(spot.face, 320, words), since);
  spot.face.querySelectorAll('.q').forEach(q => go(q, [{ transform: 'scale(.95)' }, { transform: 'none' }], 520, EASE.out, words, 'backwards'));
  reached(fadeIn($('spSigns'), 320, wait + 420), since);
}
function hideSpotlight(turned) {
  const el = $('spotlight'), calm = reducedMotion.matches, wait = turned ? TURN_WAIT_MS : 0;
  el.classList.toggle('turned', turned);
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  spotEntry.at = -SPOT_ENTER_MS;
  $('table').inert = sheetOpen();
  Object.assign($('table').style, { transform: '', visibility: '' });
  clearTimeout(spot.restTimer);
  letSleep();
  if (calm) { fadeIn($('table')); return; }
  if (sheetOpen()) { ['table', 'sheet'].forEach(id => fadeIn($(id), 260, wait)); return; }
  // the lines are across the top already; they turn the corners and run down into the card
  const run = [640, wait + 40], from = GEO[cardShape()].at.c1[0], face = currentFace();
  fadeIn($('cardGround'), 320, Math.max(0, wait - 60));
  ['frUnder', 'frOver', 'frColours'].forEach(id => runAlong($(id), run, from));
  fadeIn(face, 300, wait + 130);
  ['brand', 'head', 'foot', 'rules'].forEach(id => fadeIn($(id), 320, wait + 320));
}
function openSpotlight() {
  if (spot.open) return;
  spot.open = true;
  enterFullscreen();
  if (shape !== 'side') showSpotlight(false);
  $('spotlight').focus({ preventScroll: true });
}
function closeSpotlight() {
  if (!spot.open) return;
  spot.open = false;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (shape === 'side') return;
  hideSpotlight(false);
  document.querySelector('[data-act="spotlight"]:not([hidden])')?.focus({ preventScroll: true });
}

// The window became another of the three screens (layout, screen.js).
function shapeChanged(from) {
  tableKey = '';
  const view = tableView();
  tableKey = view.key;
  settleOnTable(view);
  // the measures follow in this same pass (layout), so the movement starts after it
  queueMicrotask(() => {
    if (shape === 'side') { if (!spot.open) showSpotlight(true); setSheetAside(true); }
    else if (from === 'side') { if (!spot.open) hideSpotlight(true); setSheetAside(false); }
  });
}

// ── Full screen and the screen's sleep ──
const canFullscreen = () => touchOnly.matches && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
function enterFullscreen() {
  if (!canFullscreen() || document.fullscreenElement) return;
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}
// The phone's own way out of full screen also leaves Spotlight; on its side there is nothing to go back to, so it stays.
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && spot.open && shape !== 'side') closeSpotlight(); });

let wakeLock = null;
async function keepAwake() {
  try { wakeLock ??= await navigator.wakeLock?.request('screen') ?? null; } catch { /* refused (tab hidden, battery saver): the screen may dim */ }
}
function letSleep() { wakeLock?.release().catch(() => {}); wakeLock = null; }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !spotVisible()) return;
  wakeLock = null;   // the browser lets go of it when the page is hidden
  keepAwake();
});
