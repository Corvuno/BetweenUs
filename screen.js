// ── SCREEN ───────────────────────────────────────────────────────────────────
// The card screen: how it follows the window (layout), what lies on the table (faces) and refresh(), the
// one call that shows the game's state after anything changed. The movement itself is in motion.js.

/** @returns {any} */
const $ = id => document.getElementById(id);
const px = v => `${n2(v)}px`;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ease01 = t => smooth(clamp(t, 0, 1));

// ── The shape ── which of the screens this window gets:
//   upright   the card stands: a phone, an upright tablet, a narrow window
//   wide      the card lies, head and foot around it: a computer, a tablet held wide
//   side      a phone on its side: Spotlight, with the question alone
const touchOnly = matchMedia('(hover: none) and (pointer: coarse)');
const TABLET_SHORT_SIDE = 600;
function shapeNow() {
  const W = innerWidth, H = innerHeight;
  if (touchOnly.matches) {
    // both the device and the window: a keyboard or a split screen can make an upright window wider than tall
    const turned = W > H && !screen.orientation?.type.startsWith('portrait');
    if (!turned) return 'upright';
    return Math.min(screen.width, screen.height) >= TABLET_SHORT_SIDE && H >= 500 ? 'wide' : 'side';
  }
  return W >= 500 && (W >= 720 || H < W * 1.6) && (W >= 820 || H >= 500) ? 'wide' : 'upright';
}
let shape = '';
const cardShape = () => (shape === 'wide' ? 'wide' : 'upright');

// What a card holds and where, in card units (GEO in frame.js draws the frame in the same units).
// twist.gap: from the middle of the word Twist to its sentence, as styles.css sets it (.twist b). Together with
// `end` it gives the sentence about as much room above it as it has to the point of the frame's foot.
const FACE = {
  upright: { W: 350, H: 490, nameY: 71, name: 16, side: 38, mid: 245, top: 96, foot: 428, q: [24, 22, 20], lh: 1.3, marks: [48, 302, 444],
    three: { top: 63, end: 415, side: 50, gap: 18, cap: Infinity, sizes: [17, 16, 15] },
    twist: { side: 50, end: 432, gap: 24, air: 24, mid: 245 }, start: 60 },
  wide: { W: 490, H: 350, nameY: 62, name: 17, side: 48, mid: 175, top: 82, foot: 268, q: [32, 29, 26, 23, 20], lh: 1.3, marks: [60, 430, 309],
    three: { top: 52, end: 294, side: 48, gap: 20, cap: 44, sizes: [17, 16, 15] },
    twist: { side: 96, end: 296, gap: 21, air: 14, mid: 152 }, start: 46 },
};

/* What the notch and the home bar take of the window (styles.css, --safe-*). Left and right count alike, so the
   middle of the screen stays the middle. */
function safeArea() {
  const style = getComputedStyle(document.documentElement), at = side => parseFloat(style.getPropertyValue(`--safe-${side}`)) || 0;
  return { top: at('top'), bottom: at('bottom'), side: Math.max(at('left'), at('right')) };
}

// ── Layout ── every measure in one pass. t: the size of words and signs, k: the size of the card.
const G = { W: 0, H: 0, t: 1, k: 1, x: 0, top: 0, w: 0, h: 0, cy: 0, slants: true };
// On a computer, at size 1. deck: the room the deck's name and sentence get, the same for every deck (styles.css, .wide .deck-line),
// so nothing beside them moves when another is picked. clear: from there to the slant. air: from the last fine line to the divider.
const HEAD_ROW = { deck: 170, clear: 21, air: 8 };
const headRow = (top, t) => top - 14 * t;   // the foot of that row, where the slant is nearest the words' end
const TITLE_FITS = 4.3;   // a window too narrow for the title to hang between the slants, in heights of the title, does without them
const FINE_GAP = 6;   // between a slant and its fine lines, in card units
const setBox = (el, box) => Object.assign(el.style, Object.fromEntries(Object.entries(box).map(([k, v]) => [k, typeof v === 'number' ? px(v) : v])));

function layout() {
  holdGlide();
  const next = shapeNow(), W = innerWidth, H = innerHeight;
  if (next !== shape) {
    const from = shape;
    shape = next;
    const root = document.documentElement.classList;
    root.toggle('wide', shape === 'wide');
    root.toggle('upright', shape === 'upright');
    root.toggle('side', shape === 'side');
    drawFrame();
    if (from) shapeChanged(from);
  }
  if (shape === 'side') { layoutSpotlight(); return; }   // the card screen keeps its last measures underneath
  const safe = safeArea();
  if (shape === 'wide') layoutWide(W, H, safe); else layoutUpright(W, H, safe);
  sizeCounter();
  sizeFaces();
  layoutSheet();
  layoutSpotlight();
}

/* What moves is drawn as a picture of its own and laid on the screen where it stands; what stands still is drawn on the
   screen's pixels. At whole measures the two are the same, so nothing shifts when a movement ends: the card has an
   even width and stands at a whole place, and so do the name, the question and the marks on it. */
const evenK = (k, width) => 2 * Math.round(width * k / 2) / width;
function placeCard({ W, H, t, k, ...at }) {
  const x = Math.round(at.x), top = Math.round(at.top);
  const { W: cw, H: ch, nameY, name, marks } = FACE[cardShape()], [star, three, row] = marks;
  Object.assign(G, { W, H, t, k, x, top, w: cw * k, h: ch * k, cy: top + ch * k / 2 });
  document.documentElement.style.setProperty('--t', String(n2(t)));
  document.documentElement.style.setProperty('--k', String(k));
  setBox($('card'), { left: x, top, width: G.w, height: G.h });
  const spots = { 'name-y': (nameY - name / 2) * k, 'star-x': star * k, 'three-x': three * k, 'marks-y': row * k, mark: 2 * Math.round(Math.max(44, 40 * k) / 2) };
  Object.entries(spots).forEach(([key, v]) => $('card').style.setProperty(`--${key}`, `${Math.round(v)}px`));
}

// 390 x 750 is the drawing. Everything keeps its place in it; the card takes what the window gives, a smaller
// window makes the words a little smaller too, and height left over goes above and below.
function layoutUpright(W, H, safe) {
  const free = { W: W - 2 * safe.side, H: H - safe.top - safe.bottom };
  const t = clamp(Math.min(free.W / 390, free.H / 750), .82, 1.7), head = 144 * t, foot = 116 * t;
  const k = evenK(Math.max(.5, Math.min((free.W - 40 * Math.min(1, t)) / 350, (free.H - head - foot) / 490)), 350);
  const spare = Math.max(0, free.H - head - foot - 490 * k), up = spare * .42 + safe.top, x = (W - 350 * k) / 2, top = head + up;
  placeCard({ W, H, t, k, x, top });
  // on a card much narrower than the window the words keep the card's edges, but never less room than they need
  const width = Math.max(350 * k, Math.min(free.W - 24, 320 * t)), left = (W - width) / 2 + 7.75 * k, rowW = width - 15.5 * k;
  const dividerW = Math.min(rowW, 334.5 * t);
  setBox($('brand'), { top: 23 * t + safe.top + (up - safe.top) * .75 });
  setBox($('title'), { fontSize: 28 * t });
  setBox($('divider'), { width: dividerW, margin: `${px(68 * t - 37 * t - 14 * t - dividerW * 14 / 334.5)} auto 0` });
  setBox($('head'), { left, width: rowW, top: 83 * t + up, height: 56 * t });
  const footTop = top + 490 * k + 34 * t + Math.min(spare * .14, 14 * t);
  setBox($('foot'), { left, width: rowW, top: footTop, height: 48 * t });
  $('note').style.setProperty('--clear', px(H - footTop - 8 * t));   // between the card and the row, where it covers nothing to press
}

function layoutWide(W, windowH, safe) {
  const H = windowH - safe.bottom, t = clamp(Math.min(W / 1240, (H - safe.top) / 800) ** .8, .94, 2.4), head = 100 * t + safe.top, foot = 62 * t, margin = Math.max(clamp(W * .052, 30, 90), safe.side);
  const k = evenK(Math.min(W - 2 * margin, (H - head - foot) * 490 / 350) / 490, 490), w = 490 * k, h = 350 * k;
  // a tall window leaves height over: the title grows and rises off the row under it, the rest is shared above and below
  const spare = Math.max(0, H - head - foot - h), up = clamp(spare / (150 * t), 0, 1), e = ease01(up), big = 1 + .6 * e;
  const top = head + spare * .58, x = (W - w) / 2;
  placeCard({ W, H: windowH, t, k, x, top });
  const titleH = 32 * t * big, rowTop = top - 70 * t, rise = ease01(up * 1.8);
  const brandAt = divider => {
    const brandH = titleH + divider * 28 / 334.5 + 5 * t * big;
    return { brandH, brandTop: safe.top + (top - safe.top - brandH) / 2 * (1 - rise) + Math.max(14 * t, (rowTop - safe.top + 13 * t - brandH) * .62) * rise };
  };
  // the divider keeps clear of the slants beside it and their fine lines, which stand wider apart the higher it hangs
  const full = Math.min(300 * t * big * (1 + .12 * e), w * .86), { brandH, brandTop } = brandAt(full), above = headRow(top, t) - brandTop - brandH + full * 14 / 334.5;
  const between = w - 2 * ((7.75 + 2 * FINE_GAP) * k + (HEAD_ROW.deck + HEAD_ROW.clear + HEAD_ROW.air) * t - above / RULE.tan);
  G.slants = between >= titleH * TITLE_FITS;
  const alone = w - 2 * (7.75 * k + (HEAD_ROW.deck + 20) * t);   // without slants it only has to miss the words, until it hangs above them
  const dividerW = Math.min(full, G.slants ? between : alone + (full - alone) * ease01(up * 2.2 - 1.2));
  const inset = 7.75 * k;   // the controls stand on the card's outer gold line
  setBox($('title'), { fontSize: titleH });
  setBox($('brand'), { top: brandAt(dividerW).brandTop });
  setBox($('divider'), { width: dividerW, margin: `${px(5 * t * big)} auto 0` });
  setBox($('head'), { left: x + inset, width: w - 2 * inset, top: rowTop, height: 56 * t });
  setBox($('foot'), { left: x + inset, width: w - 2 * inset, top: top + h + 7 * t + Math.min(spare * .12, 14 * t), height: 48 * t });
  layRules();
}

// ── The frame ── the gold stays on the table from card to card; each card lays its own colour layer in it.
let drawingId = 0;
const nextId = () => `d${++drawingId}`;
function drawFrame() {
  const s = cardShape(), g = GEO[s], id = nextId();
  $('frame').setAttribute('viewBox', `0 0 ${FACE[s].W} ${FACE[s].H}`);
  $('frame').innerHTML = `${frameDefs(g, id)}<g transform="translate(${FRAME_IN} ${FRAME_IN})"><g id="frUnder">${frameUnder(g, id)}</g><g id="frColours"></g><g id="frOver">${frameOver(g, id)}</g></g>`;
}
function addColourLayer(colour) {
  const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  layer.innerHTML = frameColour(GEO[cardShape()], colour, nextId());
  $('frColours').append(layer);
  return layer;
}

// ── A card's words ──
const measurer = document.createElement('canvas').getContext('2d');
const LABEL_TRACKING = .28;
const isAfterDark = card => SPICY_LEVELS.includes(card.level);
const plainName = level => (LEVEL_LABELS[level] || level).replace('✦', '').trim();
const nameHTML = card => esc(plainName(card.level)) + (isAfterDark(card) ? SIGN.spark : '');
// half the width of a card's name as it is lettered, with After Dark's star
function halfName(card, size) {
  measurer.font = `500 ${size}px Jost`;
  const word = plainName(card.level).toUpperCase();
  return (measurer.measureText(word).width + size * LABEL_TRACKING * (word.length - 1) + (isAfterDark(card) ? size * 1.5 : 0)) / 2;
}
const cardColour = card => (card.level === WILDCARD_LEVEL ? INK.light : labelColor(levelColor(card.level)));
// a dash stays with the word before it
const questionHTML = text => esc(text).replace(/ —/g, '\u00a0—');

// The colour of the frame's line: the category's; the deck's over three; gold when there is no single one.
function frameInk(view) {
  if (view.kind === 'card' && view.card.level !== WILDCARD_LEVEL) return cardColour(view.card);
  if (view.kind === 'three' && deckColours().length === 1) return deckColours()[0];
  return INK.dark;
}

const markButton = (act, sign, on, label) => `<button type="button" class="mark mark--${act}${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}" aria-label="${label}">${sign}</button>`;
const starMark = card => markButton('star', SIGN.star, isFavouriteCard(card), 'Star this card');
const threeMark = () => (isFixedSet() ? '' : markButton('three', SIGN.three(nextId()), pickMode, 'Three questions to choose from'));

const LOGO = (() => {
  const line = (cls, d, w, more = '') => `<path class="${cls}" pathLength="1" d="${d}" stroke-width="${w}" ${more}/>`;
  const run = ['M54 100H4', 'M146 100H196', 'M72 82H20', 'M128 82H180', 'M72 118H20', 'M128 118H180', 'M90 64H36', 'M110 64H164', 'M90 136H36', 'M110 136H164'];
  const fine = ['M63 91H44', 'M137 91H156', 'M63 109H44', 'M137 109H156'];
  // A dashed line gets no corner where it closes, so each diamond runs on a little past its first point.
  const outline = x => `M${x} 100L${x + 36} 64L${x + 72} 100L${x + 36} 136L${x} 100l4 -4`;
  return `<svg class="logo" viewBox="0 56 200 88" fill="none" stroke="${INK.bright}" aria-hidden="true"><defs><linearGradient id="lgFade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="0">`
    + [[0, 0], [.22, 1], [.78, 1], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${INK.bright}" stop-opacity="${a}"/>`).join('') + '</linearGradient></defs>'
    + `<path class="lg-heart" d="M74 100L100 74L126 100L100 126Z" stroke="none"/>${line('lg-a', outline(54), 3.4)}${line('lg-b', outline(74), 3.4)}`
    + `<g class="lg-lines" stroke="url(#lgFade)">${run.map(d => line('', d, 2.2)).join('')}${fine.map(d => line('', d, 1.2, 'opacity=".6"')).join('')}</g></svg>`;
})();

function faceHTML(view) {
  const q = (text, cls = '') => `<div class="box ${cls}"><p class="q">${text}</p></div>`;
  switch (view.kind) {
    case 'card': {
      const { card } = view, colour = cardColour(card), wild = card.level === WILDCARD_LEVEL;
      return `${wild ? '<div class="wild" aria-hidden="true">?</div>' : ''}<svg class="lines" aria-hidden="true"></svg><p class="name" style="color:${colour}">${nameHTML(card)}</p>${q(questionHTML(card.question))}`
        + `<div class="twist" hidden><b>Twist</b><p class="q"></p></div>${starMark(card)}${threeMark()}${window.SHOW_CARD_ID ? `<p class="card-id">${cardIdLine(card)}</p>` : ''}`;
    }
    case 'three':
      return `<svg class="lines" aria-hidden="true"></svg>${view.options.map((card, i) => `<button type="button" class="pick" data-act="pick" data-i="${i}" style="--c:${cardColour(card)}"><b>${nameHTML(card)}</b><span class="q">${questionHTML(card.question)}</span>${SIGN.arrow(1)}</button>`).join('')}${threeMark()}`;
    case 'none': return q('Select at least one category.');
    case 'pause': return q('Intermezzo');
    default: return `<div class="box start">${LOGO}<i class="shade"></i><p class="q">${START_LINES.join('<br>')}</p></div>${threeMark()}`;
  }
}
// Dev version only: the card's place in its category and its question number.
function cardIdLine(card) {
  const live = CARDS_BY_ID.get(card.id);
  return live ? `${plainName(live.level)} ${cardPlace(live)} · Question ${live.id}` : '';
}

/* The measures only a rendered face can give: the question steps down until it fits, Twist takes its room from
   the foot, three questions share the card with equal air between them. */
function sizeFace(el) {
  const s = cardShape(), F = FACE[s], k = G.k, kind = el.dataset.kind, view = el.view;
  const lines = el.querySelector('.lines');
  if (lines) lines.setAttribute('viewBox', `0 0 ${F.W} ${F.H}`);
  if (kind === 'three') { sizeThree(el, F, k); return; }
  const box = el.querySelector('.box'), q = box.querySelector('.q');
  if (kind !== 'card') { setBox(box, { left: F.side * k, right: F.side * k, top: F.start * k, bottom: F.start * k }); return; }
  let art = `<g class="beside">${nameLines(F.W / 2, F.nameY, halfName(view.card, F.name), cardColour(view.card))}</g>`, end = F.foot, mid = F.mid;
  const twist = el.querySelector('.twist');
  twist.hidden = !twistLine;
  if (twistLine) {
    twist.lastElementChild.textContent = twistLine;
    setBox(twist, { left: F.twist.side * k, right: F.twist.side * k, bottom: (F.H - F.twist.end) * k });
    const labelY = F.twist.end - twist.lastElementChild.offsetHeight / k - F.twist.gap;
    measurer.font = `500 ${F.name}px Jost`;
    art += nameLines(F.W / 2, labelY, (measurer.measureText('TWIST').width + F.name * LABEL_TRACKING * 4) / 2, INK.dark);
    end = labelY - 8 - F.twist.air;
    mid = F.twist.mid;
  }
  setBox(box, { left: Math.round(F.side * k), right: Math.round(F.side * k) });   // its width first: the question is measured in it
  let height = 0;
  for (const size of F.q) {
    q.style.fontSize = px(size * k);
    q.style.lineHeight = px(Math.round(size * k * F.lh));
    height = q.offsetHeight / k;
    if (height <= end - F.top) break;
  }
  mid = Math.min(mid, end - height / 2);
  if (height / 2 > mid - F.top) mid = F.top + height / 2;   // a long question grows down from under the name
  setBox(box, { top: Math.round((mid - height / 2) * k), bottom: 'auto' });
  lines.innerHTML = art;
}
function sizeThree(el, F, k) {
  const T = F.three, picks = [...el.querySelectorAll('.pick')];
  let heights = [], air = 0;
  for (const size of T.sizes) {
    picks.forEach(p => { setBox(p, { left: T.side * k, right: T.side * k }); p.style.setProperty('--q', px(size * k)); });
    heights = picks.map(p => p.offsetHeight / k);
    air = (T.end - T.top - heights.reduce((a, h) => a + h, 0)) / Math.max(1, picks.length - 1);
    if (air >= T.gap) break;
  }
  const gap = Math.min(air, T.cap);
  let y = T.top + (air - gap) * (picks.length - 1) / 2, art = '';
  picks.forEach((p, i) => {
    const card = el.view.options[i];
    p.style.top = px(y * k);
    p.querySelector('.arrow').style.top = px(p.offsetHeight - p.querySelector('.q').offsetHeight / 2);
    art += `<g>${nameLines(F.W / 2, y + 8, halfName(card, 16), cardColour(card))}</g>`;
    y += heights[i] + gap;
  });
  el.querySelector('.lines').innerHTML = art;
}
const sizeFaces = () => document.querySelectorAll('#faces .face').forEach(sizeFace);

// ── The words round the card ──
const letters = (word, cols) => (cols.length < 2 ? esc(word) : [...word].map((ch, i) => {
  const at = (i + .5) / word.length * (cols.length - 1), n = Math.min(cols.length - 2, Math.floor(at));
  return `<span style="color:${mixHex(cols[n], cols[n + 1], at - n)}">${esc(ch)}</span>`;
}).join(''));
let deckShown = '';
function renderDeckWords() {
  const cols = deckColours(), ink = cols.length ? cols : [INK.stone], key = [deckName(), deckSubtitle(), ...ink].join('|');
  if (key === deckShown) return;
  deckShown = key;
  $('deckName').innerHTML = letters(deckName(), ink);
  $('deckLine').textContent = deckSubtitle();
  $('btnDeck').style.setProperty('--deck', ink.at(-1));
  $('btnDeck').setAttribute('aria-label', `${deckName()}, change deck`);
  $('divider').innerHTML = dividerSvg(ink);
}

/* What the counter counts: the arc or fixed set the card on the table belongs to. Random has no end to count to, so
   there it is every card drawn in the game and one empty stone for the next, and it flows on. */
const counterFlows = () => state.randomMode !== 'arc' && !orderedSoloLevel() && !state.queryDeckActive;
function counted(view) {
  let at = state.currentIndex;
  if (view.kind === 'three') at = state.pickOptions.step;
  else if (view.kind === 'start' || view.kind === 'none') at = -1;
  if (!counterFlows()) {
    if (lookingBack) return { cards: state.pastHands[lookingBack.hand], at: lookingBack.place };
    return { cards: state.visibleDeck, at };
  }
  const before = lookingBack ? state.pastHands.slice(0, lookingBack.hand) : state.pastHands;
  if (lookingBack) at = lookingBack.place;
  return { cards: [...state.pastHands.flat(), ...state.visibleDeck.slice(0, state.reachedIdx + 1)], at: at < 0 ? at : at + before.flat().length };
}
/* The last card of an arc, where the screen comes to rest (motion.js); also when Back returns to it. Random and a
   fixed set have no arc, and a card brought back from Played stands outside it. */
function isLastOfArc(view) {
  if (view.kind !== 'card' || broughtBack || state.randomMode !== 'arc' || orderedSoloLevel() || state.queryDeckActive) return false;
  const { cards, at } = counted(view);
  return at === cards.length - 1;
}
function counterWords(at, total) {
  if (counterFlows()) return at < 0 ? 'No card yet' : `Card ${at + 1}`;
  return at < 0 ? `${total} cards` : `Card ${Math.min(at + 1, total)} of ${total}`;
}
let counterShown = '';
function renderCounter(view) {
  const { cards, at } = counted(view), total = counterFlows() ? Math.max(cards.length, at + 1) + 1 : cards.length || state.cardLimit;   // in Random one more always follows
  const row = counterSvg(total, at, i => cardColour(cards[i]), view.kind === 'card' && cards[at] ? cardColour(cards[at]) : INK.light);
  if (row === counterShown) return;
  const draw = () => { $('count').innerHTML = row; sizeCounter(); };
  if (counterShown) changeInPlace($('count'), draw, { overlaps: true }); else draw();
  counterShown = row;
  $('count').setAttribute('aria-label', counterWords(at, total));
}
function sizeCounter() {
  const svg = $('count').firstElementChild;
  if (!svg) return;
  // on a narrow phone it gives way to the words beside it
  const foot = $('foot').offsetWidth, words = [...$('foot').querySelectorAll('.go')].map(b => (b.offsetWidth ? b.offsetWidth - 24 * G.t : 0));
  const room = foot - 2 * (Math.max(...words) + 10 * G.t), scale = Math.min((shape === 'wide' ? 1.5 : 1.055) * G.t, room / svg.viewBox.baseVal.width);
  setBox(svg, { width: svg.viewBox.baseVal.width * scale, height: 26 * scale });
}

// The start card's logo glows in the deck's colour, a shade deeper than its name. Custom passes from one of its
// colours to the next at the faint point of a breath.
const BREATH_MS = 3200;
function deeper(hex) {
  const [h, s, l] = hexHsl(hex);
  return hslCss([h, s, l > .45 ? Math.max(.45, l - .07) : l]);
}
function glow(el) {
  const cols = (deckColours().length ? deckColours() : [INK.bright]).map(deeper), m = cols.length;
  const heart = el.querySelector('.lg-heart'), shade = el.querySelector('.shade');
  if (!heart) return;
  [heart, shade].forEach(e => e.getAnimations().filter(a => a.id === 'colours').forEach(a => a.cancel()));
  el.style.setProperty('--heart', cols[0]);
  if (m < 2 || reducedMotion.matches) return;
  const frames = prop => [{ [prop]: cols[0], offset: 0 },
    ...cols.flatMap((c, i) => [{ [prop]: c, offset: (i + .32) / m }, { [prop]: cols[(i + 1) % m], offset: (i + .68) / m }]), { [prop]: cols[0], offset: 1 }];
  const time = { duration: BREATH_MS * m, delay: 2400, iterations: Infinity, id: 'colours' };
  heart.animate(frames('fill'), time);
  shade.animate(frames('--heart'), time);
}

// ── refresh ── shows the game as it is now. Something new on the table moves in; the same thing again only
// has its marks and words brought up to date.
let tableKey = '', tableKind = '';
function refresh() {
  if (!shape) return;   // the app is still starting: the first layout shows it
  const view = tableView(), isNew = view.key !== tableKey, opens = isNew && tableKind === 'start';
  if (isNew) {
    if (view.card) twistLine = twistFor(view.card);
    const from = tableKind;
    tableKey = view.key;
    tableKind = view.kind;
    showOnTable(view, from);
  } else updateFace(view);
  restTable();
  renderDeckWords();
  $('btnBack').disabled = !canGoBack();
  $('btnNext').disabled = view.kind === 'none';
  renderFoot(view);
  renderCounter(view);
  if (shape === 'wide') layRules();
  if (opens) holdMarks();
  refreshSpotlight(view, isNew);
  refreshSheet();
  syncAwake();
}
// The words and signs of the row under the card: what the card on the table calls for.
const FOOT_LEFT = ['btnWays', 'btnSpot', 'btnBack'];
function renderFoot(view) {
  const foot = $('foot'), word = $('nextWord'), begins = view.kind === 'start' || (view.kind === 'none' && !handBegun()), says = nextWord(view);
  if (foot.classList.contains('begin') !== begins) {
    const shown = () => FOOT_LEFT.map(id => $(id)).find(el => el.offsetWidth), was = shown(), change = () => foot.classList.toggle('begin', begins);
    if (!was) change();
    else { changeInPlace(was, change); fadeIn(shown(), MOVE.name, MOVE.leave); }
  }
  if (word.textContent === says) return;
  if (!word.textContent) { word.textContent = says; return; }   // the app opens: nothing stood here
  changeInPlace(word, () => { word.textContent = says; });
}
// What the way on is called: with no card on the table yet, there is nothing to be next to. A game from the last visit goes on where it was.
const NEXT_WORD = { start: 'Draw', none: 'Draw', three: 'Redraw' };
const nextWord = view => (view.carriesOn ? 'Continue' : NEXT_WORD[view.kind] ?? 'Next');
function buildFace(view) {
  const el = /** @type {any} */ (document.createElement('div'));
  el.className = `face face--${view.kind}`;
  el.dataset.kind = view.kind;
  el.view = view;
  el.innerHTML = faceHTML(view);
  if (view.card && isAfterDark(view.card)) el.insertAdjacentHTML('afterbegin', `<div class="night" aria-hidden="true">${SIGN.spark}</div>`);
  $('faces').append(el);
  sizeFace(el);
  if (view.kind === 'start') glow(el);
  return el;
}
const currentFace = () => $('faces').lastElementChild;
function updateFace(view) {
  const el = currentFace();
  if (!el) return;
  if (pendingCard) { twistLine = twistOn ? twistLine || twistFor(view.card) : ''; return; }   // the face still there is the last one: what changes now shows on the one that is coming
  const mark = (act, on) => { const b = el.querySelector(`[data-act="${act}"]`); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } };
  if (view.card) {
    mark('star', isFavouriteCard(view.card));
    const wants = twistOn && view.card.level !== WILDCARD_LEVEL;
    if (wants !== !!twistLine) changeTwist(el, () => { twistLine = wants ? twistFor(view.card) : ''; sizeFace(el); });
  }
  // a deck picked behind the sheet changes what a face may offer
  const three = el.querySelector('[data-act="three"]');
  if (three && isFixedSet()) three.remove();
  else if (!three && !isFixedSet() && view.kind !== 'none' && view.kind !== 'pause') el.insertAdjacentHTML('beforeend', threeMark());
  mark('three', pickMode);
  if (view.kind === 'start') glow(el);
  if (view.kind === 'three') followDeckInk(view);
}
// Three questions wear the deck's colour, which another deck changes.
function followDeckInk(view) {
  const ink = frameInk(view);
  if ($('frColours').lastElementChild?.dataset.ink !== ink) setFrameInk(ink);
}
function setFrameInk(ink) {
  $('frColours').replaceChildren();
  addColourLayer(ink).dataset.ink = ink;
}

// ── The lines beside the rows (wide) ── Four slants come out from behind the card on the card's own 65 degrees and
// give the title and the counter the middle; finer lines gather beside the title. Back and Next wear the mark a
// category wears on the card, from the word to the slant. A line that can't pass the divider stops short of it.
let rulesDrawn = '';
const RULE = { tan: tanDeg(65), sin: Math.sin(65 * Math.PI / 180) };
function layRules() {
  if (shape !== 'wide' || !G.k) return;
  const { W, H, t, k, h, x, top, cy } = G, half = h / 2, gap = FINE_GAP * k, row = headRow(top, t), divider = $('divider'), brand = $('brand'), foot = $('foot');
  const dx = W / 2 - divider.offsetWidth / 2, dy = brand.offsetTop + divider.offsetTop + divider.offsetHeight / 2;   // the divider's left point
  const inner = x + 7.75 * k + (HEAD_ROW.deck + HEAD_ROW.clear) * t + (cy - row) / RULE.tan;   // clear of the deck's own words
  const firm = Math.max(1.3, 1.15 * k), thin = Math.max(.9, .65 * k);
  let defs = '', ids = 0;
  // distances are measured up (dir 1) or down (dir -1) from the card's middle; at is where a line would cross it
  const line = (at, dir, a, b, w) => {
    const hw = w / (2 * RULE.sin), X = d => at - d / RULE.tan, Y = d => cy - dir * d;
    return poly([[X(a) - hw, Y(a)], [X(b) - hw, Y(b)], [X(b) - hw, Y(b + 2 * hw * RULE.tan)], [X(a) + hw, Y(a)]], 1);
  };
  const lit = (at, dir, a, b, stops) => {
    defs += `<linearGradient id="rl${++ids}" gradientUnits="userSpaceOnUse" x1="${n2(at - a / RULE.tan)}" y1="${n2(cy - dir * a)}" x2="${n2(at - b / RULE.tan)}" y2="${n2(cy - dir * b)}">${stops.map(([o, op]) => `<stop offset="${o}" stop-color="${INK.light}" stop-opacity="${op}"/>`).join('')}</linearGradient>`;
    return `url(#rl${ids})`;
  };
  const obstacle = { 1: [dx, dy, divider.offsetHeight / 2 + 9 * t], [-1]: [W / 2 - 75 * t, foot.offsetTop + 24 * t, 24 * t] };
  const reach = (at, dir, far, share) => {
    const [left, y, tall] = obstacle[dir], d = dir * (cy - y), free = ease01((left - (at - d / RULE.tan) - 4 * t) / (6 * t)), stop = half + Math.max(4 * k, (d - tall - half) * share);
    return far <= stop ? far : stop + (far - stop) * free;
  };
  const slant = (dir, room, fines) => {
    const [left, y] = obstacle[dir], d = dir * (cy - y), clear = left - (inner - d / RULE.tan), passes = ease01((clear - 4 * t) / (10 * t)), air = ease01((clear - fines.length * gap) / (HEAD_ROW.air * t));
    const end = reach(inner, dir, half + room, 1), run = end - half, tail = Math.max(46 * k, run * .55), step = v => `--x:${n2(v / RULE.tan)}px;--y:${n2(dir * v)}px`;
    const light = `<path class="run" style="${step(-(run + tail + 12 * k))}" d="${line(inner, dir, half - 8 * k - tail, half - 8 * k, firm * 1.25)}" fill="${lit(inner, dir, half - 8 * k - tail, half - 8 * k, [[0, 0], [.8, .95], [1, .5]])}"/>`;
    const fine = air ? fines.map((share, i) => {
      const at = inner + gap * (i + 1), a = half - 8 * k, b = reach(at, dir, half + room * share, share), from = Math.max(a, b - 40 * k);
      return `<g opacity="${n2(air)}"><g class="fine" style="${step(b - a + 3 * k)};--n:${i}">${fill(line(at, dir, a, b, thin), INK.fine)}<path class="tip" d="${line(at, dir, from, b, thin * 1.3)}" fill="${lit(at, dir, from, b, [[0, 0], [1, 1]])}"/></g></g>`;
    }).join('') : '';
    return `<g opacity="${n2(passes)}">${fill(line(inner, dir, half - 8 * k, end < half + room - .5 ? end : end + 8, firm), INK.dark)}${light}${fine}</g>`;
  };
  const wordMark = button => {
    const y = foot.offsetTop + 24 * t, from = x + 7.75 * k + button.offsetWidth - 10 * t, slantAt = v => inner - (v - cy) / RULE.tan - firm * .5, drop = 5.2 * t, room = slantAt(y) - from;
    if (room <= 22 * t) return '';
    const bend = from + room * .34, mark = d => `<path class="mk" pathLength="1" d="${d}" fill="none" stroke="${INK.fine}" stroke-width="${n2(thin)}"/>`;
    return `<g opacity="${n2(ease01((room - 22 * t) / (12 * t)))}">${mark(`M${n2(slantAt(y))} ${n2(y)}H${n2(from)}`)}${mark(`M${n2(slantAt(y + drop))} ${n2(y + drop)}H${n2(bend + drop / tanDeg(25))}L${n2(bend)} ${n2(y)}`)}</g>`;
  };
  // where the light round the card comes by them, along the card's line from its middle
  const from = n2((W / 2 - inner + half / RULE.tan) / k), above = `<g data-side="top" data-from="${from}">${G.slants ? slant(1, top, [.72, .46]) : ''}</g>`, below = mark => `<g data-side="foot" data-from="${from}">${slant(-1, H - top - h, [])}${mark}</g>`;
  // Ways to play can fill its side: then Draw goes without its line as well
  const begin = !$('btnBack').offsetWidth, left = wordMark($(begin ? 'btnWays' : 'btnBack')), right = begin && !left ? '' : wordMark($('btnNext'));
  const drawn = `<defs>${defs}</defs>${above}${below(left)}<g transform="translate(${W} 0) scale(-1 1)">${above}${below(right)}</g>`;
  if (drawn === rulesDrawn) return;   // a line that moves goes on moving
  rulesDrawn = drawn;
  $('rules').innerHTML = drawn;
}

// ── The note ── the one short line that says what just happened, and may offer to take it back. A new note
// replaces the one showing; a note with Undo is let go by anything that changes what that Undo would bring back.
const NOTE_MS = { plain: 2500, undo: 5000 };
let noteTimer = 0;
/** @type {(() => void) | null} */
let noteUndo = null;
/** @param {string} text  @param {{ undo?: () => void }} [opts] */
function showNote(text, { undo } = {}) {
  clearTimeout(noteTimer);
  noteUndo = undo ?? null;
  $('note').inert = false;
  $('noteText').textContent = text;
  $('noteUndo').hidden = !undo;
  $('note').classList.add('visible');
  noteTimer = window.setTimeout(hideNote, undo ? NOTE_MS.undo : NOTE_MS.plain);
}
function hideNote() {
  clearTimeout(noteTimer);
  noteUndo = null;
  $('note').classList.remove('visible');
  $('note').inert = true;
}
function retireNote() { if (noteUndo) hideNote(); }
