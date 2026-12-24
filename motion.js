// ── MOTION ───────────────────────────────────────────────────────────────────
// How things move on the table. Everything grows out of the crown: it folds shut, opens in the next card's
// colour, and the colour runs down both sides of the frame to the foot. The gold and the card itself never
// leave. Each movement starts from what is on the screen now, so a press while one runs simply starts the next.

const EASE = { out: 'cubic-bezier(.23,1,.32,1)', move: 'cubic-bezier(.45,0,.25,1)', leave: 'linear' };
const MOVE = {
  leave: 105, fold: 130,                                                     // the old words go, the crown shuts
  open: 340, foot: 560, colour: [620, 40], light: [680, 40], name: 200, question: 280, rise: [9, 420],   // the next card
  first: { heart: 420, open: [620, 240], foot: 1460, gold: [1250, 420], colour: [1250, 520], light: [1330, 420], name: [320, 760], question: [460, 950], rise: [10, 640] },
  edge: 34,                                                                  // Spotlight's foot comes from under the screen's edge and goes back there
  calm: 150,
};

/** @returns {Animation | null} */
const animate = (el, frames, duration, easing = EASE.out, delay = 0, fill = 'both') => (el ? el.animate(frames, { duration, easing, delay, fill }) : null);
const fadeIn = (el, ms = 200, delay = 0) => animate(el, [{ opacity: 0 }, { opacity: 1 }], reducedMotion.matches ? MOVE.calm : ms, EASE.out, delay, 'backwards');

const reached = (animation, ms) => { if (animation) animation.currentTime = ms; };   // joins a movement that began ms ago

// How far along the frame a movement is at each share of its time, sampled once per curve: the moment the drawing
// reaches a piece is read back from it.
const bezier = (a, b, c, d) => x => {
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 20; i++) {
    const v = 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * c + t ** 3;
    if (v < x) lo = t; else hi = t;
    t = (lo + hi) / 2;
  }
  return 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * d + t ** 3;
};
const RUN_STEPS = 60;
const runCurve = Array.from({ length: RUN_STEPS + 1 }, (_, i) => bezier(.45, 0, .25, 1)(i / RUN_STEPS));

/* Draws the pieces under `root` as a front runs from the crown to the foot, or from `start` on, with what lies
   before it already there. Each piece carries data-at, the stretch of the bright line it lies along. */
/** @param {Element} root  @param {number[]} time  duration and delay  @param {number} [start] */
function runAlong(root, [duration, delay], start = 0) {
  const end = GEO[cardShape()].end;
  root.querySelectorAll('[data-at]').forEach((/** @type {SVGElement} */ el) => {
    const [from, to] = el.dataset.at.split(' ').map(Number);
    const share = p => clamp((start + p * (end - start) - from) / (to - from), 0, 1);
    const isRun = el.classList.contains('fr-run'), isTop = el.classList.contains('fr-top');
    const look = v => {
      if (isRun) return { strokeDasharray: '1 1', strokeDashoffset: String(n2(1 - v)), visibility: v ? 'visible' : 'hidden' };
      return isTop ? { transform: `scaleX(${n2(v)})` } : { opacity: n2(v) };
    };
    // only the samples where this piece changes, so a long run stays a handful of keyframes
    const shares = runCurve.map(share), frames = [];
    shares.forEach((v, i) => { if (!i || i === RUN_STEPS || v !== shares[i - 1] || v !== shares[i + 1]) frames.push({ ...look(v), offset: i / RUN_STEPS }); });
    el.animate(frames, { duration, delay, fill: 'backwards', easing: 'linear' });
  });
}
/** @param {number[]} time  duration and delay */
function runLight([duration, delay]) {
  const length = GEO[cardShape()].length;
  $('frame').querySelectorAll('.fr-light').forEach((/** @type {SVGElement} */ el) => {
    const long = +el.dataset.len;
    el.animate([{ visibility: 'visible', strokeDasharray: `${long} 9999`, strokeDashoffset: long }, { visibility: 'visible', strokeDasharray: `${long} 9999`, strokeDashoffset: long - length - 160 }], { duration, delay, easing: EASE.move });
  });
}
// The crown's outer blades: folded behind the middle one, or open. On the last card of an arc the foot has them too:
// they open `foot` ms after the crown's, when the colour arrives there, and shut together with the crown.
function blades(root, open, duration, easing, delay = 0, foot = 0) {
  root?.querySelectorAll('.fr-blade').forEach(el => {
    const shut = `rotate(${el.dataset.fold}deg)`, now = getComputedStyle(el).transform;
    el.animate(open ? [{ transform: shut, visibility: 'visible' }, { transform: 'none', visibility: 'visible' }]
      : [{ transform: now, visibility: 'visible' }, { transform: shut, visibility: 'visible', offset: .999 }, { transform: shut, visibility: 'hidden' }], { duration, easing, delay: delay + (el.matches('.at-foot') ? foot : 0), fill: open ? 'backwards' : 'both' });
  });
}

const wordsOf = el => [...el.querySelectorAll('.name, .lines, .pick b, .twist')];
const bodyOf = el => [...el.querySelectorAll('.box, .pick .q, .pick .arrow, .night, .wild')];
const marksOf = el => [...el.querySelectorAll('.mark, .card-id')];
function leaveWords(el, ms) {
  if (el.inert) return;   // already on its way
  el.inert = true;
  const now = getComputedStyle(el).opacity;
  animate(el, [{ opacity: now }, { opacity: 0 }], ms, EASE.leave);
  setTimeout(() => el.remove(), ms + 20);
}

let pendingCard = 0;       // the crown is shutting: another press only changes which card comes
let pendingView = null;
let firstOfHand = false;   // Select deck starts a hand on a fresh table (deck-sheet.js)
function startFreshTable() { firstOfHand = true; }

function showOnTable(view, from) {
  pendingView = view;
  const isFirst = view.kind !== 'start' && view.kind !== 'none' && (from === 'start' || firstOfHand);
  if (view.kind !== 'start') firstOfHand = false;
  if (!from) { settleOnTable(view); return; }                   // the app opens: nothing was there to move from
  if (pendingCard) return;
  const old = [...$('faces').children], calm = reducedMotion.matches, fold = calm ? 80 : MOVE.fold;
  old.forEach(el => leaveWords(el, calm ? 80 : MOVE.leave));
  if (!calm) blades($('frColours').lastElementChild, false, MOVE.fold, EASE.move);
  if (isFirst && !calm) animate($('frame'), [{ opacity: 1 }, { opacity: 0 }], MOVE.fold, EASE.leave, 0, 'none');
  pendingCard = window.setTimeout(() => {
    pendingCard = 0;
    if (calm) calmIn(pendingView);
    else if (isFirst) firstIn(pendingView);
    else nextIn(pendingView);
  }, fold);
}
function settleOnTable(view) {
  clearTimeout(pendingCard);   // a card still on its way in is laid down here
  pendingCard = 0;
  $('faces').replaceChildren();
  setFrameInk(view);
  buildFace(view);
}
function calmIn(view) {
  settleOnTable(view);
  animate(currentFace(), [{ opacity: 0 }, { opacity: 1 }], MOVE.calm, EASE.out, 0, 'backwards');
}
// The layers under a colour that has run its whole way are no longer seen.
function dropLayersUnder(layer, ms) {
  setTimeout(() => {
    while (layer.isConnected && layer.previousElementSibling) layer.previousElementSibling.remove();
  }, ms);
}
function nextIn(view) {
  const layer = addColourLayer(view), el = buildFace(view), [rise, riseMs] = MOVE.rise;
  blades(layer, true, MOVE.open, EASE.out, 0, MOVE.foot);
  runAlong(layer, MOVE.colour);
  runLight(MOVE.light);
  dropLayersUnder(layer, MOVE.colour[0] + MOVE.colour[1] + 20);
  wordsOf(el).forEach(e => fadeIn(e, MOVE.name));
  bodyOf(el).forEach(e => fadeIn(e, MOVE.question));
  marksOf(el).forEach(e => fadeIn(e, MOVE.question));
  el.querySelectorAll('.q').forEach(e => animate(e, [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], riseMs, EASE.out, 0, 'backwards'));
  passRules(1);
}
// The first card of a hand: the whole frame draws itself out of the crown.
function firstIn(view) {
  const M = MOVE.first, [rise, riseMs, riseDelay] = [M.rise[0], M.rise[1], M.question[1]];
  $('frColours').replaceChildren();
  const layer = addColourLayer(view), el = buildFace(view);
  animate($('frOver').querySelector('.fr-mid'), [{ transform: 'scale(.72)', opacity: 0 }, { transform: 'none', opacity: 1 }], M.heart, EASE.out, 0, 'backwards');
  blades(layer, true, M.open[0], EASE.out, M.open[1], M.foot);
  runAlong($('frUnder'), M.gold);
  runAlong($('frOver'), M.gold);
  runAlong(layer, M.colour);
  runLight(M.light);
  wordsOf(el).forEach(e => fadeIn(e, ...M.name));
  [...bodyOf(el), ...marksOf(el)].forEach(e => fadeIn(e, ...M.question));
  el.querySelectorAll('.q').forEach(e => animate(e, [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], riseMs, EASE.out, riseDelay, 'backwards'));
  passRules(1);
}

// ── The lines beside the rows (wide) ── the fine ones slip behind the card and come out again with one run of light.
function passRules(dir) {
  if (shape !== 'wide' || reducedMotion.matches) return;
  $('rules').querySelectorAll('.run, .fine, .mk').forEach((/** @type {SVGElement} */ el) => {
    const at = `translate(${el.style.getPropertyValue('--x')},${el.style.getPropertyValue('--y')})`, home = 'translate(0px,0px)', go = 'cubic-bezier(.22,.8,.3,1)';
    if (el.matches('.mk')) el.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 420, delay: 140, easing: go, fill: 'backwards' });
    else if (el.matches('.run')) el.animate([{ transform: home, opacity: 1 }, { transform: at, opacity: 1 }], { duration: 480, delay: 60, easing: 'cubic-bezier(.3,.45,.5,1)', direction: dir > 0 ? 'normal' : 'reverse' });
    else {
      el.animate([{ transform: home, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: at, offset: .2, easing: go }, { transform: home }], { duration: 520 + 50 * +el.style.getPropertyValue('--n') });
      el.lastElementChild.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 640 });
    }
  });
}
