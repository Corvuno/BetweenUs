// ── SPOTLIGHT ────────────────────────────────────────────────────────────────
// The question alone, under the card's crown. It opens by its sign, and by turning a phone on its side: there
// is no other sideways screen on a phone. Turning back brings back what was there; the way-out sign brings the card. What it shows is tableView(), as on
// the card screen; a press on the left of the screen goes back, anywhere else goes on.

const spot = { open: false, face: null, colour: '', restTimer: 0 };   // open: opened by its sign, whatever the phone does
const spotVisible = () => spot.open || shape === 'side';
const SPOT_BACK_SHARE = .28;    // the left part of the screen that goes back
const SPOT_REST_MS = 2800;      // after the last touch the signs sink to a third of their strength; they keep working

// Where everything stands. u: one unit of the drawing; reach: how far the crown's lines run, in units.
const SPOT_PLACES = { side: spotPlacesSide, wide: spotPlacesWide, upright: spotPlacesUpright };
const spotPlaces = () => SPOT_PLACES[shape](innerWidth, innerHeight);
function spotPlacesSide(W, H) {
  const u = clamp(W / 844, .78, 1.2), tall = H > 350 * u, edge = 46 * u;
  // a phone with its browser bar in view has less height: everything stands a little closer
  const [crown, name, up, air] = (tall ? [40, 92, 38, 16] : [28, 76, 30, 13]).map(v => v * u), row = H - up, q = [name + air, row - 25 * u], mid = (q[0] + q[1]) / 2;
  return { W, H, u, v: u, edge, crown, name, q, width: Math.min(656 * u, W - 2 * (edge + 40 * u)), sizes: tall ? [46, 42, 38, 34, 31, 27, 23] : [42, 38, 34, 30, 27, 24, 20], lh: 1.2, balance: true,
    columns: true, three: tall ? [21, 19, 17, 15] : [20, 18, 16, 14], threeEnd: row - 24 * u,
    signs: { back: [edge + 5 * u, mid], next: [W - edge - 5 * u, mid], star: [edge + 11 * u, row], redraw: [edge, row], leave: [W / 2, row], three: [W - edge - 12 * u, row] } };
}
function spotPlacesWide(W, H) {
  const u = Math.min(W / 844, H / 400), v = Math.max(u, .9), edge = 46 * u, spare = Math.max(0, H - W * 400 / 844), tall = clamp(spare / (W * .6), 0, 1);
  const crown = 42 * u + spare * .07, name = crown + 54 * u, row = H - Math.max(44 * u, 30) - spare * .02, q = [name + 18 * u, row - 32 * v], mid = (q[0] + q[1]) / 2 - spare * .02;
  const columns = W / H > 1.15, steps = from => Array.from({ length: 14 }, (_, i) => from * .94 ** i);
  const three = columns ? 24 * (1 + .25 * tall) : 21 * (1 + .6 * tall);
  return { W, H, u, v, edge, crown, name, q, mid, width: Math.min(W - 2 * (edge + 48 * u), 760 * u), sizes: steps(46 * (1 + .35 * tall)), lh: 1.2, balance: true,
    columns, three: steps(three), threeEnd: row - 34 * v,
    signs: { back: [edge + 4.6 * v, mid], next: [W - edge - 4.6 * v, mid], star: [edge + 11.5 * v, row], redraw: [edge, row], leave: [W / 2, row], three: [W - edge - 11.5 * v, row] } };
}
function spotPlacesUpright(W, H) {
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

const spotAdd = (el, html, box) => { el.insertAdjacentHTML('beforeend', html); const added = /** @type {HTMLElement} */ (el.lastElementChild); setBox(added, box); return added; };
const spotName = (el, P, card, x, y) => spotAdd(el, `<p class="sp-name" style="color:${cardColour(card)}">${nameHTML(card)}</p>`, { left: x, top: y, fontSize: 16 * P.u });
// Each of these fills a face and gives back the lines beside the names in it.
function spotQuestion(el, view, P) {
  let text = view.kind === 'none' ? 'Select at least one category.' : 'Intermezzo';
  if (view.card) { spotName(el, P, view.card, P.W / 2, P.name); text = questionHTML(view.card.question); }
  const q = spotAdd(el, `<p class="q sp-q">${text}</p>`, { left: (P.W - P.width) / 2, width: P.width });
  q.style.lineHeight = String(P.lh);
  q.style.textWrap = P.balance ? 'balance' : 'pretty';
  fitSize([q], P.sizes, P.u, ([h]) => h <= P.q[1] - P.q[0]);
  q.style.top = px((P.mid ?? (P.q[0] + P.q[1]) / 2) - q.offsetHeight / 2);
  return view.card ? spotLines(P, view.card, P.W / 2, P.name, P.W / 2 - P.edge) : '';
}
function spotStart(el, view, P) {
  const box = spotAdd(el, `<div class="box start">${LOGO}<i class="shade"></i><p class="q">${START_LINES.join('<br>')}</p></div>`, { left: 0, width: P.W, top: P.q[0] - 30 * P.u, height: P.q[1] - P.q[0] + 30 * P.u });
  box.style.setProperty('--k', String(P.u * (shape === 'side' ? .82 : 1.05)));
  glow(el);
  return '';
}
const spotPick = (card, i) => `<button type="button" class="sp-pick q" data-act="pick" data-i="${i}" style="--c:${cardColour(card)}"><span>${questionHTML(card.question)}</span>${SIGN.arrow(1)}</button>`;
// three questions, beside each other where the window is wide enough
function spotColumns(el, { options }, P) {
  const n = options.length, gap = (shape === 'wide' ? 40 : 36) * P.u, near = 20 * P.u, cw = (P.W - 2 * P.edge - (n - 1) * gap) / n, room = P.threeEnd - P.name;
  const picks = options.map((card, i) => spotAdd(el, spotPick(card, i), { width: cw - 32 * P.u, left: P.edge + i * (cw + gap) + 16 * P.u }));
  fitSize(picks, P.three, P.u, hs => Math.max(...hs) + near <= room);
  const y = P.name + Math.max(0, (room - near - Math.max(...picks.map(p => p.offsetHeight))) * .2);
  return options.map((card, i) => {
    const x = P.edge + i * (cw + gap) + cw / 2;
    picks[i].style.top = px(y + near);
    spotName(el, P, card, x, y);
    return spotLines(P, card, x, y, cw / 2);
  }).join('');
}
// or under each other
function spotRows(el, { options }, P) {
  const n = options.length, near = 20 * P.u, cw = Math.min(P.W - 2 * P.edge, 620 * P.u), width = cw - 26 * P.u, room = P.threeEnd - P.name, total = hs => hs.reduce((a, h) => a + h + near, 0);
  const picks = options.map((card, i) => spotAdd(el, spotPick(card, i), { width, left: (P.W - width) / 2 }));
  fitSize(picks, P.three, P.u, hs => total(hs) + (n - 1) * 24 * P.u <= room);
  const hs = picks.map(p => p.offsetHeight), air = Math.min((room - total(hs)) / Math.max(1, n - 1), 110 * P.u);
  let y = P.name + Math.max(0, (room - total(hs) - air * (n - 1)) / 2);
  return options.map((card, i) => {
    const at = y;
    picks[i].style.top = px(at + near);
    spotName(el, P, card, P.W / 2, at);
    y += near + hs[i] + air;
    return spotLines(P, card, P.W / 2, at, cw / 2);
  }).join('');
}
function spotFace(view, P) {
  const el = document.createElement('div');
  el.className = 'sp-face';
  $('spFaces').append(el);
  let fillFace = spotQuestion;
  if (view.kind === 'start') fillFace = spotStart;
  else if (view.kind === 'three') fillFace = P.columns ? spotColumns : spotRows;
  el.insertAdjacentHTML('afterbegin', `<svg class="lines" aria-hidden="true">${fillFace(el, view, P)}</svg>`);
  if (view.card && isAfterDark(view.card)) el.insertAdjacentHTML('afterbegin', '<div class="night" aria-hidden="true"></div>');
  spot.face = el;
  return el;
}

function drawSpotCrown(view, P) {
  spot.colour = frameInk(view);
  $('spCrown').innerHTML = `<g style="transform:${crownAs({ x: P.W / 2, y: P.crown, s: P.u })}">${crownAlone(spot.colour, (P.W / 2 - P.edge) / P.u, nextId())}</g>`;
}
function placeSigns(view, P) {
  const el = $('spotlight'), one = view.kind === 'card', three = view.kind === 'three';
  el.style.setProperty('--u', String(n2(P.v)));
  el.style.setProperty('--cat', view.card ? cardColour(view.card) : INK.bright);
  const shown = { back: canGoBack() && !three && !hintIsTaught('back'), next: !three && view.kind !== 'none' && !hintIsTaught('next'), star: one, redraw: three, leave: shape !== 'side' || canTurnPicture(), three: !isFixedSet() && (one || three || view.kind === 'start' && shape !== 'side') };
  el.querySelectorAll('.sp-sign').forEach((/** @type {HTMLButtonElement} */ b) => {
    const at = P.signs[b.dataset.sign], on = !!at && shown[b.dataset.sign];
    b.classList.toggle('gone', !on);
    b.disabled = !on;
    if (at) setBox(b, { left: at[0], top: at[1] });
    b.classList.toggle('middle', !!at?.[2]);
    b.classList.toggle('new', shape === 'side' && b.dataset.sign === 'leave' && !hintIsTaught('leave'));
  });
  const press = (sign, on) => { const b = el.querySelector(`[data-sign="${sign}"]`); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  el.querySelector('[data-sign="next"]').setAttribute('aria-label', nextWord(view));
  press('star', one && isFavouriteCard(view.card));
  press('three', pickMode);
}

/** @param {{ crown: any, parts: any } | null} [seen]  what the card shows, when Spotlight comes from it */
function layoutSpotlight(seen = null) {
  if (glide.way === 'out') { moveSpotlightOut(seenInSpotlight(), GLIDE.again, EASE.out); return; }   // the window changed on the way out
  if (!spotVisible()) return;
  const from = seen ?? (glide.way === 'in' && !glide.turned ? seenInSpotlight() : null);
  clearTimeout(spotSwap);   // a card still on its way in is drawn here, at once
  spotSwap = 0;
  const view = tableView(), P = spotPlaces();
  $('spFaces').replaceChildren();
  drawSpotCrown(view, P);
  spotFace(view, P);
  placeSigns(view, P);
  if (glide.way === 'in') moveSpotlightIn(P, from, !seen);
}
let spotSwap = 0;
function refreshSpotlight(view, isNew) {
  if (isNew && glide.way === 'out') endGlide();   // the next card is already coming
  if (!spotVisible()) return;
  const P = spotPlaces();
  placeSigns(view, P);
  if (!isNew) return;
  wakeSpotlight();
  if (spotSwap) return;   // the crown is shutting: this press only changes which card comes
  const calm = reducedMotion.matches;
  if (glide.way === 'in' && !calm) fadeAway($('table'), MOVE.leave);   // the card is still in sight
  [...$('spFaces').children].forEach(f => leaveWords(f, calm ? 80 : MOVE.leave));
  if (!calm) blades($('spCrown'), false, MOVE.fold, EASE.move);
  spotSwap = window.setTimeout(() => {
    spotSwap = 0;
    if (!spotVisible()) return;
    const crown = $('spCrown').firstElementChild, was = getComputedStyle(crown).transform, isMoving = glide.way === 'in' && crown.getAnimations().length > 0;
    const now = tableView(), places = spotPlaces(), el = (drawSpotCrown(now, places), spotFace(now, places)), [rise, riseMs] = MOVE.rise;
    if (isMoving) animate($('spCrown').firstElementChild, [{ transform: was, offset: 0 }], GLIDE.again);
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

/* ── Going in and coming out ── One movement, there and back. The crown, the category's name, the question, the star
   and the three cards are on the card and in Spotlight alike, so each travels from where it is seen to where it
   stands next; only what the other side doesn't have fades. The frame rolls up into the crown and runs down from it
   again. On a turn the crown stands in its new place at once, the card hanging from it. Over an open sheet there is
   nothing to hold on to: everything fades. */
const GLIDE = { ms: 420, again: 300, lines: 560, open: 900, roll: 250, turn: 180 };   // again: picked up after a change of window; roll: the frame going up; turn: the phone's own turn of the picture comes first
const BAR_SHARE = .7;   // the part of the height that full screen gives which lies above the page: the bars at the top
// moves: where things are, holds included; fades: what comes and goes. alone: a turn with Spotlight there before and after.
const glide = { way: '', turned: false, alone: false, at: 0, height: 0, timer: 0, moves: [], fades: [], crossing: new Set() };
const CROWN_Y = A + 1.65;   // the bright line's height in the card, its frame drawn that much in
const cancelAll = list => list.splice(0).forEach(a => a.cancel());
function endGlide() {
  clearTimeout(glide.timer);
  cancelAll(glide.moves);
  if (glide.way === 'in') cancelAll(glide.fades);   // on the way out the card's lines are still running
  glide.way = '';
  $('spotlight').classList.remove('leaving');
}
function startGlide(way, turned, alone = false) {
  endGlide();
  cancelAll(glide.fades);
  glide.crossing.clear();
  Object.assign(glide, { way, turned, alone, at: performance.now(), height: innerHeight });
  glide.timer = window.setTimeout(endGlide, way === 'in' ? GLIDE.open : GLIDE.ms);
}
// `late`: joins a movement that began that long ago, on a drawing made since
function glideBy(list, el, frames, ms, easing, delay = 0, late = 0) {
  const a = animate(el, frames, ms, easing, delay);
  reached(a, late);
  list.push(a);
}
const fadeAway = (el, ms, delay = 0, from = getComputedStyle(el).opacity) => glideBy(glide.fades, el, [{ opacity: from }, { opacity: 0 }], ms, EASE.leave, delay);
const fadeUp = (el, ms, delay = 0, late = 0, from = 0) => glideBy(glide.fades, el, [{ opacity: from, offset: 0 }], ms, EASE.leave, delay, late);
const holdHidden = el => glideBy(glide.moves, el, [{ opacity: 0 }, { opacity: 0 }], 1, EASE.leave);

// The parts both sides have, by the same key.
function sharedParts(face, marks, names, bodies) {
  /** @type {Record<string, HTMLElement>} */
  const parts = {};
  face.querySelectorAll(names).forEach((el, i) => { parts[`name${i}`] = el; });
  face.querySelectorAll(bodies).forEach((el, i) => { parts[`body${i}`] = el; });
  ['star', 'three'].forEach(act => { const el = marks.querySelector(`[data-act="${act}"]:not(.gone)`); if (el) parts[act] = el; });
  return parts;
}
const BOX_PARTS = '.box .q, .box .logo, .box .shade';
const cardParts = () => sharedParts(currentFace(), currentFace(), '.name, .pick b', `${BOX_PARTS}, .pick .q`);
const spotParts = () => sharedParts(spot.face, $('spSigns'), '.sp-name', `${BOX_PARTS}, .sp-q, .sp-pick`);
const cardOwn = () => currentFace().querySelectorAll('.lines, .twist, .pick .arrow, .night, .wild, .card-id');

// Where a part is seen now: its middle, how far its own transform sets it off its point, its size, and for words how they break into lines.
function placeOf(el) {
  const box = el.getBoundingClientRect(), style = getComputedStyle(el), own = new DOMMatrix(style.transform);
  const at = { x: box.left + box.width / 2, y: box.top + box.height / 2, ownX: own.e, ownY: own.f };
  if (el.matches('.logo, .shade')) return { ...at, s: box.width, breaks: 0 };
  if (el.matches('.mark, .sp-sign')) return { ...at, s: el.firstElementChild.getBoundingClientRect().width, breaks: 0 };
  const size = parseFloat(style.fontSize), range = document.createRange();
  range.selectNodeContents(el.querySelector('span') ?? el);
  const s = size * box.height / el.offsetHeight;
  return { ...at, s, breaks: range.getBoundingClientRect().width / s };   // the widest line tells
}
const placesOf = parts => Object.fromEntries(Object.entries(parts).map(([key, el]) => [key, placeOf(el)]));
const breaksAlike = (a, b) => Math.abs(a.breaks / b.breaks - 1) < .03 || a.breaks === b.breaks;

// What can't travel crosses over: words that break into other lines, and three questions that change from rows to columns.
const crosses = (key, was, next, columns) => !/^(star|three)$/.test(key) && !(was && breaksAlike(was, next) && !columns);

// Moves a part that stands at `rest` by itself. One that is centred on its point by its own transform grows round that point.
function travel(el, rest, from, to, ms, easing, delay = 0, late = 0) {
  const step = ({ x, y, s }) => {
    const size = s / rest.s;
    return { translate: `${(x - rest.x + rest.ownX * (1 - size)).toFixed(2)}px ${(y - rest.y + rest.ownY * (1 - size)).toFixed(2)}px`, scale: size.toFixed(4) };
  };
  glideBy(glide.moves, el, [step(from), step(to)], ms, easing, delay, late);
}
const crownAs = ({ x, y, s }) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
const cardCrown = () => ({ x: G.x + G.w / 2, y: G.top + CROWN_Y * G.k, s: G.k });
function travelCrown(from, to, ms, easing) {
  glideBy(glide.moves, $('spCrown').firstElementChild, [{ transform: crownAs(from) }, { transform: crownAs(to) }], ms, easing);
  hangCard(from, to, ms, easing);
}
// The card hangs from its crown, wherever that is.
function hangCard(from, to, ms, easing) {
  const home = cardCrown(), hung = at => ({ transform: crownAs({ x: at.x - home.x, y: at.y - home.y, s: at.s / home.s }) });
  glideBy(glide.moves, $('card'), [hung(from), hung(to)], ms, easing);
}
// The two lines beside the name go with it. In card and Spotlight alike they are one drawing the size of the screen.
function travelLines(rest, from, to, ms, easing, delay, late) {
  const lines = spot.face.querySelector('.lines');
  lines.style.transformOrigin = `${px(rest.x)} ${px(rest.y)}`;
  travel(lines, { ...rest, ownX: 0, ownY: 0 }, from, to, ms, easing, delay, late);
}
function seenInSpotlight() {
  const m = new DOMMatrix(getComputedStyle($('spCrown').firstElementChild).transform), crown = { x: m.e, y: m.f, s: m.a }, parts = placesOf(spotParts());
  // full screen moves the page itself up or down the phone: what is seen lies that much lower or higher in it
  const slid = touchOnly.matches ? (innerHeight - glide.height) * BAR_SHARE : 0;
  [crown, ...Object.values(parts)].forEach(p => { p.y += slid; });
  glide.height = innerHeight;
  return { crown, parts };
}
// The start card's logo has drawn itself and breathes: its twin goes on from there.
function joinLogo() {
  const own = face => face.getAnimations({ subtree: true }).filter(a => a.animationName || a.id === 'colours'), there = own(currentFace());
  own(spot.face).forEach((a, i) => { if (there[i]) a.currentTime = there[i].currentTime; });
}
const ROWS = ['brand', 'head', 'foot', 'rules'];
const FRAME_LAYERS = ['frUnder', 'frOver', 'frColours'];
const cornerAt = () => GEO[cardShape()].at.c1[0];

function showSpotlight(turned, alone = false) {
  const el = $('spotlight'), seen = turned ? null : { crown: cardCrown(), parts: placesOf(cardParts()) };
  startGlide('in', turned, alone);
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  el.inert = false;
  $('table').inert = true;
  layoutSpotlight(seen);
  if (!alone && !sheetOpen() && !reducedMotion.matches) cardLeaves();
  joinLogo();
  restTable();
  wakeSpotlight();
  keepAwake();
}
function cardLeaves() {
  const { turned, crossing } = glide, wait = turned ? GLIDE.turn : 0, away = 100;
  ROWS.forEach(id => (turned ? holdHidden($(id)) : fadeAway($(id), 150)));
  FRAME_LAYERS.forEach(id => glide.fades.push(...runAlong($(id), [GLIDE.roll, wait], cornerAt(), true)));
  fadeAway($('cardGround'), 260, wait + 40);
  fadeAway($('frame'), 140, wait + GLIDE.ms - 140);
  Object.entries(cardParts()).forEach(([key, part]) => (crossing.has(key) ? fadeAway(part, away, wait) : holdHidden(part)));
  cardOwn().forEach(part => fadeAway(part, away, wait));
}
/* A window can change more than once while Spotlight comes (a turn, full screen), and each time all of it is drawn
   anew: the movement goes on over the new drawing, from what was seen. */
function moveSpotlightIn(P, seen, isNewDrawing) {
  const late = performance.now() - glide.at, { turned, alone, crossing } = glide, wait = turned ? GLIDE.turn : 0;
  if (reducedMotion.matches) { reached(fadeIn($('spotlight')), late); return; }
  if (sheetOpen()) { [$('spGround'), $('spCrown'), spot.face, $('spSigns')].forEach(el => fadeUp(el, 260, wait, late)); return; }
  const crown = { x: P.W / 2, y: P.crown, s: P.u }, isAgain = !turned && isNewDrawing, run = isAgain ? [GLIDE.again, EASE.out, 0, 0] : [GLIDE.ms, EASE.move, wait, late];
  let from = seen?.parts ?? {};
  if (!turned) travelCrown(seen.crown, crown, run[0], run[1]);
  else if (!alone) {
    hangCard(crown, crown, 1, EASE.leave);
    from = placesOf(cardParts());
    delete from.star;   // these two lie below the turned window
    delete from.three;
  }
  if (!alone) glideBy(glide.fades, $('spGround'), [{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], wait + GLIDE.ms, EASE.leave, 0, late);
  const cut = G.k ? Math.max(0, P.W / 2 - G.w / 2 * P.u / G.k) : 0;
  glideBy(glide.fades, $('spCrown'), [{ clipPath: `inset(0 ${px(cut)})` }, { clipPath: 'inset(0 0px)' }], GLIDE.lines, EASE.move, wait, late);
  $('spSigns').getAnimations({ subtree: true }).forEach(a => a.cancel());   // which signs show changed while nobody saw it
  const parts = spotParts(), rest = placesOf(parts), isColumns = P.columns && !!parts.name1, words = wait + (alone ? -60 : 100);
  if (!isAgain) Object.keys(parts).forEach(key => { if (crosses(key, from[key], rest[key], isColumns) && !(alone && key.startsWith('name'))) crossing.add(key); });
  partsArrive({ parts, rest, from, isColumns, run, words, signs: wait + 300, late });
}
function partsArrive({ parts, rest, from, isColumns, run, words, signs, late }) {
  const { crossing } = glide;
  Object.entries(parts).forEach(([key, el]) => {
    if (from[key] && !(isColumns && crossing.has(key))) travel(el, rest[key], from[key], rest[key], ...run);
    if (crossing.has(key)) fadeUp(el, 260, words, late);
  });
  if (parts.name1) fadeUp(spot.face.querySelector('.lines'), 260, words + 130, late);
  else if (from.name0 && parts.name0) travelLines(rest.name0, from.name0, rest.name0, ...run);
  spot.face.querySelectorAll('.night, .sp-pick .arrow').forEach(el => fadeUp(el, 260, words, late));
  $('spSigns').querySelectorAll('.sp-sign:not(.gone)').forEach((/** @type {HTMLElement} */ el) => { if (!from[el.dataset.act] || !parts[el.dataset.act]) fadeUp(el, 260, signs, late); });
  foldSignIn(signs, late);
}
// Someone new to the sideways screen sees its way out come together: the two halves of the Spotlight sign close.
const SIGN_FOLD = { ms: 800, from: 15 };
function foldSignIn(delay, late) {
  $('spSigns').querySelectorAll('.sp-sign.new:not(.gone) svg > g').forEach((half, i) => {
    const away = i ? -SIGN_FOLD.from : SIGN_FOLD.from;
    reached(animate(half, [{ translate: `${away}px ${-away}px` }, { translate: '0px 0px' }], SIGN_FOLD.ms, EASE.out, delay), late);
  });
}

// Called back while it still comes: every part goes back from how far it had got.
function seenHalfway() {
  const age = performance.now() - glide.at, isHalf = glide.way === 'in' && !glide.turned && age < GLIDE.ms, start = cornerAt(), { end } = GEO[cardShape()];
  const shown = new Map([...ROWS, 'cardGround', 'frame'].map(id => [id, isHalf ? +getComputedStyle($(id)).opacity : 0]));
  const lit = new Map([...$('spSigns').children, ...Object.values(spotParts())].map(el => [el, +getComputedStyle(el).opacity])), { clipPath } = getComputedStyle($('spCrown'));
  const left = isHalf ? runCurve[Math.round(clamp(1 - age / GLIDE.roll, 0, 1) * RUN_STEPS)] : 0;
  return { shown, lit, cut: clipPath === 'none' ? 'inset(0 0px)' : clipPath, front: start + left * (end - start) };
}
function hideSpotlight(turned) {
  const el = $('spotlight'), calm = reducedMotion.matches, wait = turned ? GLIDE.turn : 0, isGlide = !turned && !calm && !sheetOpen();
  const seen = isGlide ? seenInSpotlight() : null, { shown, lit, cut, front } = seenHalfway();
  startGlide('out', turned);
  if (!isGlide) endGlide();
  el.classList.toggle('leaving', isGlide);
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  el.inert = true;
  $('table').inert = sheetOpen();
  clearTimeout(spot.restTimer);
  letSleep();
  restTable();
  if (calm) { fadeIn($('table')); return; }
  if (sheetOpen()) { ['table', 'sheet'].forEach(id => fadeIn($(id), 260, wait)); return; }
  // the lines are across the top already; they turn the corners and run down into the card
  FRAME_LAYERS.forEach(id => runAlong($(id), [600, wait + 40], front));
  fadeUp($('cardGround'), 260, Math.max(0, wait - 150), 0, shown.get('cardGround'));
  ROWS.forEach(id => fadeUp($(id), 280, wait + 220, 0, shown.get(id)));
  cardOwn().forEach(part => fadeUp(part, 260, isGlide ? 130 : wait - 90));
  if (!isGlide) {
    Object.entries(cardParts()).forEach(([key, part]) => { if (!key.startsWith('name')) fadeUp(part, 260, wait - 90); });
    return;
  }
  fadeUp($('frame'), 140, 0, 0, shown.get('frame'));
  glideBy(glide.fades, $('spCrown'), [{ clipPath: cut }, { clipPath: `inset(0 ${px(Math.max(0, innerWidth / 2 - G.w / 2))})` }], GLIDE.ms, EASE.move);
  spotlightLeaves(lit);
  moveSpotlightOut(seen, GLIDE.ms, EASE.move);
}
function spotlightLeaves(lit) {
  const parts = spotParts(), twins = cardParts(), rest = placesOf(parts), home = placesOf(twins), isColumns = !!parts.name1 && spotPlaces().columns, away = 100;
  Object.entries(parts).forEach(([key, el]) => {
    if (!crosses(key, home[key], rest[key], isColumns)) return;
    glide.crossing.add(key);
    fadeAway(el, away, 0, lit.get(el));
    if (twins[key]) fadeUp(twins[key], 260, 60);
  });
  spot.face.querySelectorAll(parts.name1 ? '.lines, .night, .sp-pick .arrow' : '.night').forEach(el => fadeAway(el, away));
  [...$('spSigns').children].forEach(el => { if (!(el === parts.star && home.star) && !(el === parts.three && home.three)) fadeAway(el, 130, 0, lit.get(el)); });
}
function moveSpotlightOut(seen, ms, easing) {
  cancelAll(glide.moves);
  const parts = spotParts(), twins = cardParts(), rest = placesOf(parts), home = placesOf(twins), isColumns = !!parts.name1 && spotPlaces().columns;
  travelCrown(seen.crown, cardCrown(), ms, easing);
  Object.entries(parts).forEach(([key, el]) => {
    const isCrossing = glide.crossing.has(key);
    if (home[key] && !(isColumns && isCrossing)) travel(el, rest[key], seen.parts[key], home[key], ms, easing);
    if (home[key] && !isCrossing) holdHidden(twins[key]);
  });
  if (parts.name0 && !parts.name1) travelLines(rest.name0, seen.parts.name0, home.name0, ms, easing);
}
function openSpotlight() {
  if (spot.open) return;
  spot.open = true;
  if (hold.standing) {   // the card was called back and the phone hasn't been upright since
    hold.standing = false;
    if (hold.now === 'side') turnPicture('landscape'); else screen.orientation.unlock();
  }
  enterFullscreen();
  watchHold();
  if (shape !== 'side') showSpotlight(false);
  $('spotlight').focus({ preventScroll: true });
}
function closeSpotlight() {
  if (shape === 'side') { standUp(); return; }
  if (!spot.open) return;
  spot.open = false;
  hold.standing = false;
  leaveFullscreen();
  hideSpotlight(false);
  document.querySelectorAll('#table [data-act="spotlight"]').forEach((/** @type {HTMLElement} */ b) => b.focus({ preventScroll: true }));   // the one this shape shows takes it
}

// The window became another of the three screens (layout, screen.js).
function shapeChanged(from) {
  tableKey = '';
  const view = tableView();
  tableKey = view.key;
  settleOnTable(view);
  // the measures follow in this same pass (layout), so the movement starts after it
  queueMicrotask(() => {
    if (shape !== 'side' && from !== 'side') return;
    if (from === 'side') hintRetire('leave');   // out once, by the sign or by turning back
    if (spot.open || shape === 'side') showSpotlight(true, spot.open);
    else hideSpotlight(true);
    setSheetAside(shape === 'side');
  });
}

// ── How the phone is held ──
/* Spotlight turns along with the phone, also when the phone's rotation lock keeps the picture upright, and its
   way-out sign stands the card up while the phone still lies on its side. A page may turn the picture only in full
   screen (an installed app too), and never on an iPhone. The motion sensor tells how the phone is held; only a
   change counts, so someone lying down opens Spotlight and it stays the way they hold it. */
const HOLD_MS = 400;         // held another way for this long, it is meant
const HOLD_FLAT = 4;         // m/s²: less than this along the screen and the phone lies flat, which says nothing
const HOLD_SLANT = 1.5;      // so much more along one edge than along the other
const hold = { now: '', next: '', timer: 0, isWatched: false, standing: false };   // standing: the card was called back, the picture is kept upright
let turnRefused = false;
const canTurnPicture = () => !turnRefused && 'lock' in (screen.orientation ?? {}) && !!document.documentElement.requestFullscreen;
async function turnPicture(way) {
  try {
    await /** @type {any} */ (screen.orientation).lock(way);
    return true;
  } catch (e) {
    if (e.name === 'NotSupportedError') turnRefused = true;
    return false;
  }
}
function heldAs({ x, y }) {
  const across = Math.abs(x), along = Math.abs(y);
  if (Math.hypot(across, along) < HOLD_FLAT) return '';
  if (across > along * HOLD_SLANT) return 'side';
  return along > across * HOLD_SLANT ? 'upright' : '';
}
function readHold({ accelerationIncludingGravity: pull }) {
  const as = pull && pull.x !== null ? heldAs(pull) : '';
  if (!as || as === hold.next) return;
  hold.next = as;
  clearTimeout(hold.timer);
  if (hold.now) hold.timer = window.setTimeout(holdChanged, HOLD_MS);
  else { hold.now = as; if (hold.standing) holdChanged(); }
}
function holdChanged() {
  hold.now = hold.next;
  if (hold.standing) {
    if (hold.now === 'upright') letCardGo();
    return;
  }
  if (!spot.open || !document.fullscreenElement) return;
  if (hold.now === 'side' && shape === 'upright') turnPicture('landscape');
  else if (hold.now === 'upright' && shape === 'side') screen.orientation.unlock();
}
function watchHold() {
  const wanted = touchOnly.matches && canTurnPicture() && (spot.open || hold.standing);
  if (wanted === hold.isWatched) return;
  hold.isWatched = wanted;
  clearTimeout(hold.timer);
  Object.assign(hold, { now: '', next: '' });
  if (wanted) addEventListener('devicemotion', readHold); else removeEventListener('devicemotion', readHold);
}
// From its side to the card (or the sheet that waited), however Spotlight was opened: the turned window does the rest (shapeChanged).
async function standUp() {
  spot.open = false;
  if (!canTurnPicture()) { watchHold(); return; }
  hold.standing = true;
  watchHold();
  await enterFullscreen();
  const turned = await turnPicture('portrait');
  if (!turned || hold.now === 'upright') letCardGo();
}
// The phone is upright again: the picture follows the phone's own setting from here.
function letCardGo() {
  hold.standing = false;
  leaveFullscreen();
}

// ── Full screen and the screen's sleep ──
async function enterFullscreen() {
  if (!touchOnly.matches || document.fullscreenElement) return;
  try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* refused: Spotlight works in the window as it is */ }
}
function leaveFullscreen() {
  watchHold();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});   // the picture is let go with it
}
// The phone's own way out of full screen also leaves Spotlight; on its side it stays, for the picture may turn by itself now.
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) return;
  hold.standing = false;
  if (spot.open && shape !== 'side') closeSpotlight();
  watchHold();
});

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
