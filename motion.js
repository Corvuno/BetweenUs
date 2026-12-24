// ── MOTION ───────────────────────────────────────────────────────────────────
// How things move on the table. Everything grows out of the crown: it folds shut, opens in the next card's
// colour, and the colour runs down both sides of the frame to the foot. The gold and the card itself never
// leave. Each movement starts from what is on the screen now, so a press while one runs simply starts the next.

const EASE = { out: 'cubic-bezier(.23,1,.32,1)', move: 'cubic-bezier(.45,0,.25,1)', leave: 'linear' };
const MOVE = {
  leave: 105, fold: 130,                                                     // the old words go, the crown shuts
  open: 340, foot: 560, colour: [620, 40], light: [680, 40], wide: { foot: 660, colour: [740, 40], light: [800, 40] }, name: 200, question: 280, rise: [9, 420],   // the next card
  first: { heart: 420, open: [620, 240], foot: 1460, gold: [1250, 420], colour: [1250, 520], light: [1330, 420], name: [320, 760], question: [460, 950], rise: [10, 640] },
  edge: 34,                                                                  // Spotlight's foot comes from under the screen's edge and goes back there
  calm: 150,
};   // wide: a card the size of a computer's window takes the colour a little longer to go round

/** @returns {Animation | null} */
const animate = (el, frames, duration, easing = EASE.out, delay = 0, fill = 'both') => (el ? el.animate(frames, { duration, easing, delay, fill }) : null);
const fadeIn = (el, ms = 200, delay = 0) => animate(el, [{ opacity: 0, offset: 0 }], reducedMotion.matches ? MOVE.calm : ms, EASE.out, delay, 'backwards');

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
   before it already there; `back` rolls them up again. Each piece carries data-at, the stretch of the bright line
   it lies along. */
/** @param {Element} root  @param {number[]} time  duration and delay  @param {number} [start]  @param {boolean} [back] */
function runAlong(root, [duration, delay], start = 0, back = false) {
  const end = GEO[cardShape()].end;
  return Array.from(root.querySelectorAll('[data-at]'), (/** @type {SVGElement} */ el) => {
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
    return el.animate(frames, { duration, delay, easing: 'linear', ...(back ? { direction: 'reverse', fill: 'both' } : { fill: 'backwards' }) });
  });
}
const LIGHT_TAIL = 160;   // it runs on until its longest streak is past the foot
/** @param {number[]} time  duration and delay */
function runLight([duration, delay]) {
  const length = GEO[cardShape()].length;
  $('frame').querySelectorAll('.fr-light').forEach((/** @type {SVGElement} */ el) => {
    const long = +el.dataset.len;
    el.animate([{ visibility: 'visible', strokeDasharray: `${long} 9999`, strokeDashoffset: long }, { visibility: 'visible', strokeDasharray: `${long} 9999`, strokeDashoffset: long - length - LIGHT_TAIL }], { duration, delay, easing: EASE.move });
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
  const layer = addColourLayer(view), el = buildFace(view), [rise, riseMs] = MOVE.rise, { colour, light, foot } = shape === 'wide' ? MOVE.wide : MOVE;
  blades(layer, true, MOVE.open, EASE.out, 0, foot);
  runAlong(layer, colour);
  runLight(light);
  dropLayersUnder(layer, colour[0] + colour[1] + 20);
  wordsOf(el).forEach(e => fadeIn(e, MOVE.name));
  bodyOf(el).forEach(e => fadeIn(e, MOVE.question));
  marksOf(el).forEach(e => fadeIn(e, MOVE.question));
  el.querySelectorAll('.q').forEach(e => animate(e, [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], riseMs, EASE.out, 0, 'backwards'));
  passRules(light);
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
  passRules(M.light);
}

// ── The lines beside the rows (wide) ── The light that goes round the card lights them as it passes: those at the top
// soon after the crown, those at the foot when it gets there. The fine ones slip behind the card and come out with it.
/** @param {number[]} light  duration and delay of the light round the card */
function passRules([duration, delay]) {
  if (shape !== 'wide' || reducedMotion.matches) return;
  const { length } = GEO.wide, out = 'cubic-bezier(.22,.8,.3,1)', home = 'translate(0px,0px)';
  const passes = p => delay + duration * Math.max(0, runCurve.findIndex(v => v * (length + LIGHT_TAIL) >= p)) / RUN_STEPS;
  $('rules').querySelectorAll('[data-from]').forEach((/** @type {SVGElement} */ side) => {
    const from = +side.dataset.from, at = passes(side.dataset.side === 'top' ? from : length - from);
    side.querySelectorAll('.run, .fine, .mk').forEach((/** @type {SVGElement} */ el) => {
      const away = `translate(${el.style.getPropertyValue('--x')},${el.style.getPropertyValue('--y')})`;
      if (el.matches('.mk')) {
        const whole = { strokeDasharray: '1 1', strokeDashoffset: 0 }, gone = { strokeDasharray: '1 1', strokeDashoffset: 1 };
        el.animate([{ ...whole, offset: 0 }, { ...gone, offset: MOVE.leave / (at + 420) }, { ...gone, offset: at / (at + 420), easing: out }, { ...whole, offset: 1 }], { duration: at + 420 });
        return;
      }
      if (el.matches('.run')) { el.animate([{ transform: home, opacity: 1 }, { transform: away, opacity: 1 }], { duration: 480, delay: at, easing: 'cubic-bezier(.3,.45,.5,1)' }); return; }
      const ms = 520 + 50 * +el.style.getPropertyValue('--n'), start = Math.max(0, at - ms * .2);   // behind the card as the light comes by
      el.animate([{ transform: home, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: away, offset: .2, easing: out }, { transform: home }], { duration: ms, delay: start });
      el.lastElementChild.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 640, delay: start });
    });
  });
}
