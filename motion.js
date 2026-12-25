// ── MOTION ───────────────────────────────────────────────────────────────────
// How things move on the table. Everything grows out of the crown: it folds shut, opens in the next card's
// colour, and the colour runs down both sides of the frame to the foot. The gold and the card itself never
// leave. Each movement starts from what is on the screen now, so a press while one runs simply starts the next.

const EASE = { out: 'cubic-bezier(.23,1,.32,1)', move: 'cubic-bezier(.45,0,.25,1)', leave: 'linear' };
const MOVE = {
  leave: 105, fold: 130,                                                     // the old words go, the crown shuts
  open: 340, colour: [620, 40], light: [680, 40], wide: { colour: [740, 40], light: [800, 40] }, name: 200, question: 280, rise: [9, 420],   // the next card
  // the app opens: the crown, the frame it draws, the rows round the card, then the sentence and the logo
  opening: { heart: 420, blades: [620, 240], gold: [1250, 420], light: [1330, 420], ground: [700, 300], brand: [420, 640], head: [420, 800], foot: [420, 1000], words: [460, 950], rise: [10, 640], logo: 600 },
  calm: 150,
  rest: { after: 2000, sink: 1600, breath: 6000, wake: 250 },   // the last card of an arc: a moment as it is, then the lights go down and the frame breathes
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
    const isRun = el.classList.contains('fr-run');
    const look = v => (isRun ? { strokeDasharray: '1 2', strokeDashoffset: String(n2(1 - v)), visibility: v ? 'visible' : 'hidden' } : { '--shown': n2(v) });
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
// The crown's outer blades: folded behind the middle one, or open.
function blades(root, open, duration, easing, delay = 0) {
  root?.querySelectorAll('.fr-blade').forEach(el => {
    const shut = `${el.dataset.fold}deg`, now = getComputedStyle(el).getPropertyValue('--folded');
    el.animate(open ? [{ '--folded': shut, visibility: 'visible' }, { '--folded': '0deg', visibility: 'visible' }]
      : [{ '--folded': now, visibility: 'visible' }, { '--folded': shut, visibility: 'visible', offset: .999 }, { '--folded': shut, visibility: 'hidden' }], { duration, easing, delay, fill: open ? 'backwards' : 'both' });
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

/* What stands under the card changes with it: what was there goes the way the card's words go, what comes follows it.
   `overlaps`: a row of which most stays as it is fades over itself, so what stays never dims. */
/** @param {HTMLElement} el  @param {() => void} change  @param {{ overlaps?: boolean }} [how] */
function changeInPlace(el, change, { overlaps = false } = {}) {
  const { left, top, width, height } = el.getBoundingClientRect(), ghost = /** @type {HTMLElement} */ (el.cloneNode(true)), leave = reducedMotion.matches ? 80 : MOVE.leave;
  const { font, color, letterSpacing, textTransform, webkitTextStroke, opacity: own } = getComputedStyle(el), opacity = +own * +getComputedStyle($('foot')).opacity;   // away from its row it keeps the row's letters
  change();
  if (width) {
    [ghost, ...ghost.querySelectorAll('[id]')].forEach(e => e.removeAttribute('id'));
    ghost.removeAttribute('data-act');
    ghost.setAttribute('aria-hidden', 'true');
    setBox(ghost, { position: 'absolute', left, top, width, height, margin: 0, transform: 'none', opacity: String(opacity), font, color, letterSpacing, textTransform, webkitTextStroke });
    $('table').append(ghost);
    leaveWords(ghost, overlaps ? 2 * leave : leave);
  }
  fadeIn(el, MOVE.name, overlaps ? 0 : leave);
}

let pendingCard = 0;       // the crown is shutting: another press only changes which card comes
let pendingView = null;

function showOnTable(view, from) {
  pendingView = view;
  if (!from) { settleOnTable(view); return; }                   // the app opens: nothing was there to move from
  if (pendingCard) return;
  const old = [...$('faces').children], calm = reducedMotion.matches, fold = calm ? 80 : MOVE.fold;
  old.forEach(el => leaveWords(el, calm ? 80 : MOVE.leave));
  if (!calm) blades($('frColours').lastElementChild, false, MOVE.fold, EASE.move);
  pendingCard = window.setTimeout(() => {
    pendingCard = 0;
    if (calm) calmIn(pendingView);
    else nextIn(pendingView, from);
  }, fold);
}
function settleOnTable(view) {
  clearTimeout(pendingCard);   // a card still on its way in is laid down here
  pendingCard = 0;
  $('faces').replaceChildren();
  setFrameInk(frameInk(view));
  buildFace(view);
}
function calmIn(view) {
  settleOnTable(view);
  animate(currentFace(), [{ opacity: 0 }, { opacity: 1 }], MOVE.calm, EASE.out, 0, 'backwards');
}
/* The app opens: the table is empty, and the card draws itself out of the crown. Every control works from the first moment. */
function openTable() {
  if (reducedMotion.matches) { fadeIn($('table')); return; }
  const M = MOVE.opening, el = currentFace(), layer = $('frColours').lastElementChild, [rise, riseMs] = M.rise;
  animate($('frOver').querySelector('.fr-mid'), [{ transform: 'scale(.72)', opacity: 0 }, { transform: 'none', opacity: 1 }], M.heart, EASE.out, 0, 'backwards');
  blades(layer, true, M.blades[0], EASE.out, M.blades[1]);
  [$('frUnder'), $('frOver'), layer].forEach(part => runAlong(part, M.gold));
  runLight(M.light);
  fadeIn($('cardGround'), ...M.ground);
  ['brand', 'head', 'foot'].forEach(id => fadeIn($(id), ...M[id]));
  fadeIn($('rules'), ...M.brand);
  [el.querySelector('.box'), ...marksOf(el)].forEach(part => fadeIn(part, ...M.words));
  animate(el.querySelector('.q'), [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], riseMs, EASE.out, M.words[1], 'backwards');
  el.getAnimations({ subtree: true }).filter(a => /** @type {CSSAnimation} */ (a).animationName).forEach(a => { a.currentTime = -M.logo; });
}
// The layers under a colour that has run its whole way are no longer seen.
function dropLayersUnder(layer, ms) {
  setTimeout(() => {
    while (layer.isConnected && layer.previousElementSibling) layer.previousElementSibling.remove();
  }, ms);
}
function layColour(view) {
  const ink = frameInk(view), layer = addColourLayer(ink);
  layer.dataset.ink = ink;
  return layer;
}
function nextIn(view, from) {
  const layer = layColour(view), el = buildFace(view), [rise, riseMs] = MOVE.rise, { colour, light } = shape === 'wide' ? MOVE.wide : MOVE;
  blades(layer, true, MOVE.open, EASE.out);
  runAlong(layer, colour);
  runLight(light);
  dropLayersUnder(layer, colour[0] + colour[1] + 20);
  wordsOf(el).forEach(e => fadeIn(e, MOVE.name));
  bodyOf(el).forEach(e => fadeIn(e, MOVE.question));
  marksOf(el).forEach(e => fadeIn(e, MOVE.question));
  el.querySelectorAll('.q').forEach(e => animate(e, [{ transform: `translateY(${rise}px)` }, { transform: 'none' }], riseMs, EASE.out, 0, 'backwards'));
  passRules(light, from === 'start');
}

// ── The lines beside the rows (wide) ── The light that goes round the card lights them as it passes: those at the top
// soon after the crown, those at the foot when it gets there. The fine ones slip behind the card and come out with it.
/** @param {number[]} light  duration and delay of the light round the card  @param {boolean} areNew  the marks beside Back and Next weren't there yet */
function passRules([duration, delay], areNew) {
  if (shape !== 'wide' || reducedMotion.matches) return;
  const { length } = GEO.wide, out = 'cubic-bezier(.22,.8,.3,1)', home = 'translate(0px,0px)';
  const passes = p => delay + duration * Math.max(0, runCurve.findIndex(v => v * (length + LIGHT_TAIL) >= p)) / RUN_STEPS;
  $('rules').querySelectorAll('[data-from]').forEach((/** @type {SVGElement} */ side) => {
    const from = +side.dataset.from, at = passes(side.dataset.side === 'top' ? from : length - from);
    side.querySelectorAll('.run, .fine, .mk').forEach((/** @type {SVGElement} */ el) => {
      const away = `translate(${el.style.getPropertyValue('--x')},${el.style.getPropertyValue('--y')})`;
      if (el.matches('.mk')) {
        const whole = { strokeDasharray: '1 1', strokeDashoffset: 0 }, gone = { strokeDasharray: '1 1', strokeDashoffset: 1 };
        el.animate([{ ...(areNew ? gone : whole), offset: 0 }, { ...gone, offset: MOVE.leave / (at + 420) }, { ...gone, offset: at / (at + 420), easing: out }, { ...whole, offset: 1 }], { duration: at + 420 });
        return;
      }
      if (el.matches('.run')) { el.animate([{ transform: home, opacity: 1 }, { transform: away, opacity: 1 }], { duration: 480, delay: at, easing: 'cubic-bezier(.3,.45,.5,1)' }); return; }
      const ms = 520 + 50 * +el.style.getPropertyValue('--n'), start = Math.max(0, at - ms * .2);   // behind the card as the light comes by
      el.animate([{ transform: home, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: away, offset: .2, easing: out }, { transform: home }], { duration: ms, delay: start });
      el.lastElementChild.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 640, delay: start });
    });
  });
}

// Until that light comes by, marks that weren't there yet stay away.
function holdMarks() {
  if (shape !== 'wide' || reducedMotion.matches) return;
  $('rules').querySelectorAll('.mk').forEach(el => animate(el, [{ opacity: 0 }, { opacity: 0 }], MOVE.fold + 60, EASE.leave, 0, 'none'));
}

// ── Twist on or off ── while its card lies on the table: the question goes to its new place, the rest comes or goes.
/** @param {HTMLElement} face  @param {() => void} change */
function changeTwist(face, change) {
  const calm = reducedMotion.matches, leave = calm ? 80 : MOVE.leave;
  const q = face.querySelector('.box .q'), box = q.closest('.box').cloneNode(true), was = placeOf(q), hadTwist = !face.querySelector('.twist[hidden]');
  const ghost = /** @type {HTMLElement} */ (face.cloneNode(false));
  ghost.className = 'going';
  if (hadTwist) {
    ghost.append(face.querySelector('.lines').cloneNode(true), face.querySelector('.twist').cloneNode(true));
    ghost.querySelector('.beside').remove();
  }
  change();
  const is = placeOf(q);
  if (!calm && breaksAlike(was, is)) animate(q, [{ transform: `translateY(${n2(was.y - is.y)}px) scale(${n2(was.s / is.s)})` }, { transform: 'none' }], 300, EASE.move, 0, 'none');
  else {   // a question that breaks into other lines gives way to itself
    ghost.append(box);
    fadeIn(q, MOVE.question, leave);
  }
  if (ghost.childElementCount) { face.before(ghost); leaveWords(ghost, leave); }
  if (!hadTwist) [...face.querySelectorAll('.lines > :not(.beside)'), face.querySelector('.twist')].forEach(el => fadeIn(el, MOVE.question, calm ? 0 : 120));
}

// ── Rest ── The last card of an arc is a moment to sit. It comes like any other; a moment later the lights go down
// around the question (.resting, styles.css) and the light in the frame, or in Spotlight's crown, fades and swells
// until another card comes. Nothing else ends it, and every control works all the while.
/** @type {Animation | null} */
let restBreath = null;
let restTimer = 0;
/** @param {boolean} isDown @param {number} ms */
function setLights(isDown, ms) {
  document.documentElement.style.setProperty('--dim', `${ms}ms`);
  document.documentElement.classList.toggle('resting', isDown);
  document.documentElement.classList.remove('stirred');
}
// A mouse left lying on Next lights nothing while the lights are down; one that moves does. A browser also sends a
// move when only the page under the mouse changed: that one covers no distance.
document.addEventListener('pointermove', e => {
  const { classList } = document.documentElement;
  if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && classList.contains('resting')) classList.add('stirred');
});
const restLight = () => $(spotVisible() ? 'spCrown' : 'frame');
function restTable() {
  const isLast = isLastOfArc(tableView()), light = isLast ? restLight() : null, { after, sink, breath, wake } = MOVE.rest;
  if (!isLast) {
    clearTimeout(restTimer);
    restTimer = 0;
    setLights(false, wake);
  } else if (!restTimer) restTimer = setTimeout(setLights, after, true, sink);
  const was = /** @type {KeyframeEffect | undefined} */ (restBreath?.effect)?.target ?? null;
  if (was === light) return;
  if (was) {
    const { opacity } = getComputedStyle(was);
    restBreath.cancel();
    restBreath = null;
    animate(was, [{ opacity }, { opacity: 1 }], wake, EASE.out, 0, 'none');
  }
  if (!light || reducedMotion.matches) return;
  restBreath = light.animate([{ opacity: 1 }, { opacity: getComputedStyle(light).getPropertyValue('--sunk-light') }],
    { duration: breath / 2, delay: after, easing: 'ease-in-out', direction: 'alternate', iterations: Infinity });
}
