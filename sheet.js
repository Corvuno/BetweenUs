// ── THE SHEET ────────────────────────────────────────────────────────────────
// The Deck, the Menu and what opens from it lie on one sheet that slides up over the dimmed card screen. Here:
// how it opens, turns from page to page, is dragged and is set aside, and the drawn parts its pages share.
// A page (PAGES, filled by deck-sheet.js and menu-sheet.js) is { title, html(), acts, … } and is drawn again
// from the app's state after every change, so nothing on it can lag behind.
//
// Two forms. On a phone the sheet is 390 units wide and scrolls as one; from a window of 700 wide it stands on
// the card's outer edges, with parts beside each other. Sizes are in the drawing's own units: 1rem is a
// hundred of them, and layoutSheet() sets what one unit is in this window.

/** @type {Record<string, any>} */
const PAGES = {};
const sheet = { open: false, name: '', form: 'phone', s: 1, W: 390, tall: 0, low: 0, raised: false, shifted: 0, aside: false, margin: 27.75, opener: null };
// shifted: how far a page has scrolled its own list to keep things in place, which raises nothing
const PHONE = { W: 390, margin: 27.75, top: 20, low: 70 };     // top: what stays above a raised sheet; low: how much lower it opens
const DESK_FROM = { width: 700, height: 500 };

const sheetOpen = () => sheet.open;
const sheetPage = () => PAGES[sheet.name];
const onDesk = () => sheet.form === 'desk';
const rem = units => `${+(units / 100).toFixed(4)}rem`;
const sized = (w, h) => `style="width:${rem(w)};height:${rem(h)}"`;
const drawing = (w, h, body, cls = '', box = `0 0 ${n2(w)} ${n2(h)}`) => `<svg class="${cls}" ${sized(w, h)} viewBox="${box}" aria-hidden="true">${body}</svg>`;
const typo = text => esc(text).replace(/&#39;|'/g, '’').replace(/ —/g, '\u00a0—');

// ── Parts ──
const DOTS = '<b class="dots"></b>';
const DOWN = drawing(11, 5.41, '<path d="M0 0V2L5.5 5.41L11 2V0L5.5 3.41Z" fill="currentColor"/>', 'ar down');
const RIGHT = drawing(5.41, 11, '<path d="M0 0H2L5.41 5.5L2 11H0L3.41 5.5Z" fill="currentColor"/>', 'ar right');
const diamond = (on, size = 12) => `<svg class="dia${on ? ' full' : ''}" ${sized(size, size)} viewBox="-6 -6 12 12" aria-hidden="true"><path d="M-5 0L0 -5L5 0L0 5Z" stroke-width="1.25"/></svg>`;
const soft = colour => mixHex(INK.stone, colour, .68);          // a colour that is not picked: most of itself, calmer
const LINE_BOX = w => `0 -5 ${n2(w)} 10`;
const SHALLOW = 20.4 / 37;                                      // the card's shallow slant
const inks = (colours, x1, x2) => {
  if (colours.length < 2) return [colours[0] ?? INK.dark, ''];
  const id = nextId();
  return [`url(#${id})`, `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n2(x1)}" x2="${n2(x2)}" y1="0" y2="0">${colours.map((c, i) => `<stop offset="${i / (colours.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`];
};
// under a row that is out, under one that is in (its end cut on the slant), and under a chapter: the share of it that is in
const lineOut = w => `<path d="M0 0H${n2(w)}" stroke="${INK.off}"/>`;
const lineIn = (w, colour) => `<path d="M0 -.75H${n2(w)}L${n2(w - 3.6)} .75H0Z" fill="${colour}"/>`;
/* A chapter's line keeps its pieces and only moves them (styles.css): the diamond runs to the share that is in and
   the colour comes along behind it. At nothing it has run back to the start. */
function lineShare(w, share, colour) {
  const a = 4.2, x = share ? Math.min(w - 1, Math.max(30, Math.round(w * share))) : 2 * a;
  return underline(w, `${lineOut(w)}<path class="run" d="M0 0H${n2(w)}" stroke="${colour}" stroke-width="1.5" style="transform:scaleX(${((x - 2 * a) / w).toFixed(4)})"/><path class="head${share ? ' in' : ''}" d="M${-a} 0L0 ${-a}L${a} 0L0 ${a}Z" stroke="${colour}" stroke-width="1.5" style="transform:translateX(${n2(x - a)}px)"/>`, 'rl moves');
}
// the same for a row that is in or out as a whole
const lineWhole = (w, on, colour) => underline(w, `${lineOut(w)}<g class="run" style="transform:scaleX(${on ? 1 : 0})">${lineIn(w, colour)}</g>`, 'rl moves');
const underline = (w, body, cls = 'rl') => drawing(w, 10, body, cls, LINE_BOX(w));
// what is picked wears a pair: gold leads and runs out to a point, its own colour runs under it and joins it
function linePair(w, colours) {
  const e = w - 26, [ink, defs] = inks(colours, 0, e);
  return underline(w, `${defs}<path d="M0 -.625H${n2(w - 12)}L${n2(w)} 0L${n2(w - 12)} .625H0Z" fill="${INK.bright}"/><path d="M0 3.2H${n2(e - 3.2 / SHALLOW)}L${n2(e)} .9" fill="none" stroke="${ink}" stroke-width="1.25"/>`);
}
const besideTitle = (dir, w = 50) => drawing(w, 6, `<g${dir < 0 ? ` transform="matrix(-1 0 0 1 ${w} 0)"` : ''}><path d="M0 1H${w}" stroke="${INK.bright}"/><path d="M0 4.2H${n2(w - 14.2 - 3.2 / SHALLOW)}L${n2(w - 14.2)} 1" fill="none" stroke="${INK.bright}" stroke-width=".8"/></g>`);
const CROSS = drawing(14, 14, '<path d="M13.4 .6L.6 13.4M.6 .6L13.4 13.4" stroke="currentColor" stroke-width="1.5"/>');
const CHEVRON = drawing(7.4, 14, '<path d="M6.9 .5L.9 7L6.9 13.5" fill="none" stroke="currentColor" stroke-width="1.5"/>');
function sheetHead(title, line, { back = '', lines = 50 } = {}) {
  return `<header class="sh-head${line ? ' two' : ''}">${back ? `<button type="button" class="sh-sign bk" data-do="go" data-to="${back}" aria-label="Back to ${PAGES[back].title}">${CHEVRON}</button>` : ''}<div class="beam">${besideTitle(-1, lines)}<h2 class="label big">${title}</h2>${besideTitle(1, lines)}</div>${line ? `<p class="say">${typo(line)}</p>` : ''}<button type="button" class="sh-sign x" data-do="close" aria-label="Close">${CROSS}</button></header>`;
}

// ── Surfaces ── a light part lies over the dark sheet and catches a little more light toward the edge that lies on
// top. Where a part begins, its edge makes the card's own sweep, half the size, and points at the part's heading.
const LIP = '#292116', SWEEP = [35, 12.5], CROWN_SWEEP = [70, 25], POINT_REACH = 121.3;
/** @type {(x: number, y: number, size: number[]) => string} */
const sweep = (x, y, [half, deep]) => {
  const r = n2((half * half + deep * deep) / (2 * deep));
  return `L${n2(x - half)} ${n2(y)}A${r} ${r} 0 0 1 ${n2(x)} ${n2(y + deep)}A${r} ${r} 0 0 1 ${n2(x + half)} ${n2(y)}`;
};
const fade = (id, from, to, axis) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${axis}><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const pointAt = (x, y) => {
  const l = POINT_REACH, t = 12;
  return `<path d="M${n2(x - l + t)} ${n2(y)}${sweep(x, y, SWEEP)}L${n2(x + l - t)} ${n2(y)}" fill="none" stroke="${INK.bright}" stroke-width="1.25" stroke-miterlimit="12"/><path d="M${n2(x - l)} ${n2(y)}l${t + .2} -.625v1.25ZM${n2(x + l)} ${n2(y)}l${-t - .2} -.625v1.25Z" fill="${INK.bright}"/>`;
};
const backdrop = (w, h, body) => `<svg viewBox="0 0 ${n2(w)} ${n2(h)}" ${sized(w, h)} aria-hidden="true">${body}</svg>`;
// a surface that ends in the sweep, h down; plain: one that ends straight
function surfaceDown(w, h, { plain = false } = {}) {
  const id = nextId();
  return backdrop(w, h, `<defs>${fade(id, INK.surface, LIP, `x1="0" x2="0" y1="${n2(Math.max(0, h - 72))}" y2="${n2(h)}"`)}</defs><path class="cast" d="M0 0V${n2(h)}${plain ? `H${n2(w)}` : `${sweep(w / 2, h, SWEEP)}L${n2(w)} ${n2(h)}`}V0Z" fill="url(#${id})"/>${plain ? '' : pointAt(w / 2, h)}`);
}
// a surface that begins in the sweep: the dark of the sheet dips into it
function surfaceUp(w, h, { plain = false } = {}) {
  const id = nextId();
  return backdrop(w, h, `<defs>${fade(id, LIP, INK.surface, 'x1="0" x2="0" y1="0" y2="72"')}</defs><path class="cast up" d="M0 0${plain ? '' : sweep(w / 2, 0, SWEEP)}L${n2(w)} 0V${n2(h)}H0Z" fill="url(#${id})"/>${plain ? '' : pointAt(w / 2, 0)}`);
}
/* Head and left part as one surface, x wide under a head of `head`; its edge makes the sweep sideways, at y, level
   with what is picked there. half 0: nothing is picked and the edge runs straight. */
function surfaceSide(w, h, { x, y, head, end, half = SWEEP[0] }) {
  const a = nextId(), b = nextId(), deep = SWEEP[1] * half / SWEEP[0], r = half ? n2((half * half + deep * deep) / (2 * deep)) : 0;
  const bend = half > 1 ? `V${n2(y - half)}A${r} ${r} 0 0 0 ${n2(x + deep)} ${n2(y)}A${r} ${r} 0 0 0 ${n2(x)} ${n2(y + half)}` : '';
  // the gold runs as far up from the point as down, and ends in the same tip on both sides; close to the head the tips lie on the sweep
  const reach = Math.min(POINT_REACH, y - head - 3, end - 2 - y), tip = 12;
  const bentBy = d => { const u = Math.max(0, half - d); return r - Math.sqrt(r * r - u * u); };
  const spot = (d, dir, aside = 0) => `${n2(x + bentBy(d) + aside)} ${n2(y + dir * d)}`;
  const tipAt = dir => {
    const steps = [0, 1, 2, 3, 4].map(i => i / 4), side = to => steps.map(t => spot(reach - tip * t, dir, to * .625 * t));
    return `M${[...side(-1), ...side(1).reverse()].join('L')}Z`;
  };
  const run = reach - tip, turn = Math.min(half, run), arc = to => `A${r} ${r} 0 0 0 ${to}`;
  const edge = () => `<path d="M${spot(run, -1)}L${spot(turn, -1)}${arc(spot(0, 1))}${arc(spot(turn, 1))}L${spot(run, 1)}" fill="none" stroke="${INK.bright}" stroke-width="1.25" stroke-miterlimit="12"/><path d="${tipAt(-1)}${tipAt(1)}" fill="${INK.bright}"/>`;
  return backdrop(w, h, `<defs>${fade(a, INK.surface, LIP, `x1="${n2(x - 90)}" x2="${n2(x)}" y1="0" y2="0"`)}${fade(b, INK.surface, '#221b12', `x1="0" x2="0" y1="${head - 40}" y2="${head}"`)}</defs><g class="cast"><path d="M0 0H${n2(w)}V${head}H0Z" fill="url(#${b})"/><path d="M0 ${head - .5}H${n2(x)}${bend}V${n2(h)}H0Z" fill="url(#${a})"/></g>`
    + (bend ? edge() : ''));
}
// The sheet's top edge is the card's: dark gold outside, bright gold under it with the crown's sweep; in it the short
// line in the deck's colour, where the finger pulls. A sheet narrower than the window has dark gold sides.
function drawSheetEdge() {
  const { W, tall: H } = sheet, c = W / 2, [ink, defs] = inks(deckColours(), c - 20, c + 20), sides = W * sheet.s < innerWidth - 1;
  $('sheetEdge').setAttribute('viewBox', `0 0 ${n2(W)} ${n2(H)}`);
  $('sheetEdge').innerHTML = `${defs}<path d="${sides ? `M.75 ${n2(H)}V.75H${n2(W - .75)}V${n2(H)}` : `M0 .75H${n2(W)}`}" fill="none" stroke="${INK.dark}" stroke-width="1.5"/><path d="M${sides ? 1.5 : 0} 6.75${sweep(c, 6.75, CROWN_SWEEP)}L${n2(W - (sides ? 1.5 : 0))} 6.75" fill="none" stroke="${INK.bright}" stroke-width="1.75" stroke-miterlimit="12"/><path d="M${n2(c - 20)} 9h40l-4.8 2h-30.4Z" fill="${ink}"/>`;
}

// ── Drawing a page again ── only what changed is touched, so a press fades instead of jumping, and focus, scroll and
// open folds stay. An element with data-own is filled by its page's place() and left alone here; a drawing is drawn
// anew, except one that `moves`: its pieces stay and go to their new place.
function morph(from, to) {
  const now = [...from.childNodes], next = [...to.childNodes];
  next.forEach((b, i) => {
    const a = now[i];
    if (!a) { from.append(b); return; }
    if (a.nodeName !== b.nodeName || a.dataset?.key !== b.dataset?.key) { a.replaceWith(b); return; }
    if (a.isEqualNode(b) || a.dataset?.own !== undefined) return;
    if (a.nodeType === Node.TEXT_NODE) { a.data = b.data; return; }
    [...b.attributes].forEach(({ name, value }) => { if (a.getAttribute(name) !== value) a.setAttribute(name, value); });
    [...a.attributes].forEach(({ name }) => { if (!b.hasAttribute(name)) a.removeAttribute(name); });
    if (a instanceof SVGElement && !a.closest('.moves')) { if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; } else morph(a, b);
  });
  now.slice(next.length).forEach(e => e.remove());
}
function parse(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  return t.content;
}

const pageEl = () => /** @type {HTMLElement} */ ($('sheetPages').lastElementChild);
function buildPage() {
  const el = document.createElement('section');
  el.className = `page page--${sheet.name}${sheetPage().desk.fills ? ' fills' : ''}`;
  el.append(parse(sheetPage().html()));
  $('sheetPages').append(el);
  $('sheet').setAttribute('aria-label', sheetPage().title);
  el.querySelector('.scroll')?.addEventListener('scroll', onSheetScroll, { passive: true });
  return el;
}
function refreshSheet() {
  if (!sheet.open || sheet.aside || !pageEl()) return;
  morph(pageEl(), parse(sheetPage().html()));
  placePage();
}

// ── Size and place ──
/* The form and the unit for this window. On the desk the sheet's sentences are as large as the one under the deck's
   name, and it is as wide as the card, or wider where the card is too small for what stands side by side. */
function measureSheet() {
  const { W, t, k, w, top } = G, safe = safeArea(), H = G.H - safe.bottom, page = sheetPage(), el = $('sheet');
  sheet.form = shape === 'wide' && W >= DESK_FROM.width && H >= DESK_FROM.height ? 'desk' : 'phone';
  if (onDesk()) {
    const base = page.desk.width;
    let s = t * 15.5 / 13;
    const wide = Math.max(w, Math.min(base * s, W - 60));
    s = Math.min(s, wide / base, Math.max(1.25, (H - top) / page.desk.height));
    Object.assign(sheet, { s, W: wide / s, tall: (H - top) / s, low: 0, margin: wide > w ? 20 : Math.max(20, Math.min(20.25 * k / s, 44)) });
  } else {
    const s = shape === 'wide' ? Math.min(W / PHONE.W, Math.max(1, H / 750)) : Math.min(W / PHONE.W, Math.max(k, 1.15));
    Object.assign(sheet, { s, W: PHONE.W, tall: (H - safe.top) / s - PHONE.top, low: page.oneHeight ? 0 : PHONE.low, margin: PHONE.margin });
  }
  document.documentElement.style.fontSize = px(100 * sheet.s);
  el.classList.toggle('desk', onDesk());
  el.classList.toggle('phone', !onDesk());
  setBox(el, { left: (W - sheet.W * sheet.s) / 2, width: sheet.W * sheet.s, height: sheet.tall * sheet.s });
  el.style.setProperty('--m', rem(sheet.margin));
  page.measured?.();
}
// How much of the sheet stands in view: all of a page that fits; a longer one up to the height it opens at, or
// raised. `tuck` keeps what stands at the foot of a lowered sheet in view.
let sheetDown = 0;
// a fold that is on its way counts as it will be, so the sheet goes up or down along with it
const foldsToGo = el => [...el.querySelectorAll('.fold')].reduce((sum, f) => sum + (f.classList.contains('up') ? f.firstElementChild.scrollHeight : 0) - f.offsetHeight, 0);
// a page's own height: its parts, with a list at its full length less what it lies under the head and the foot
const underParts = list => { const { marginTop, marginBottom } = getComputedStyle(list); return parseFloat(marginTop) + parseFloat(marginBottom); };
const naturalHeight = el => [...el.children].filter(e => e.dataset.own === undefined)
  .reduce((sum, e) => sum + (e.matches('.scroll') ? [...e.children].reduce((a, c) => a + c.offsetHeight, underParts(e)) : e.offsetHeight), foldsToGo(el)) / sheet.s;
function settleSheet() {
  const natural = naturalHeight(pageEl()), fits = natural <= sheet.tall;
  const upTo = sheet.tall - (sheet.raised ? 0 : sheet.low);
  let seen = fits ? natural : upTo;
  if (onDesk() && sheetPage().desk.fills) seen = sheet.tall;
  sheetDown = sheet.tall - seen;
  $('sheet').style.setProperty('--tuck', rem(fits ? 0 : sheetDown));
  $('sheet').style.transform = `translateY(${rem(sheet.open || reducedMotion.matches ? sheetDown : sheet.tall + 40)})`;
}
function placePage() {
  sheetPage().place?.(pageEl());
  drawSheetEdge();
  settleSheet();
  onSheetScroll();
  listGrows.disconnect();
  pageEl().querySelectorAll('.scroll > *').forEach(part => listGrows.observe(part));
}

function layoutSheet() {
  if (!sheet.open || sheet.aside || shape === 'side') return;
  measureSheet();
  still(() => { morph(pageEl(), parse(sheetPage().html())); placePage(); });
}
function still(change) {
  $('sheet').classList.add('still');
  change();
  $('sheet').getBoundingClientRect();
  requestAnimationFrame(() => $('sheet').classList.remove('still'));
}

/* Scrolling a phone's sheet raises it to its full height. */
function onSheetScroll() {
  const el = pageEl(), scroll = el?.querySelector('.scroll');
  if (!scroll) return;
  const gone = Math.max(0, scroll.scrollTop), left = Math.max(0, scroll.scrollHeight - scroll.clientHeight - gone);
  if (!onDesk()) shadeEdges(el, scroll, gone, left);
  el.classList.toggle('more', left > 3);
  el.classList.toggle('gone-by', gone > 2);
  if (!onDesk() && !sheet.raised && scroll.scrollTop - sheet.shifted > 6) raiseSheet();
}
const EDGE_ROOM = 2;   // in units: what the head and the foot leave free for the edge that rests on them
/* The light on a card's edge runs into the head or the foot along with the card (styles.css), step for step with the finger. */
const EDGE = 72, SHADOW = 14;   // in units: how far the lighter edge reaches, and over how much the head and the foot come to throw their shadow
/* What comes to rest under the head or on the foot slows down on its way there and speeds up again as it leaves, with the finger and in
   no time of its own. From BRAKE before its place to BRAKE past it, each step of the finger moves it a little less. The browser
   moves it (styles.css); restsAt tells it where in the list that is, and braked says where it then is. */
const BRAKE = 64, brakes = CSS.supports('animation-timeline: scroll()');   // in units
const brakeFor = at => brakes && !reducedMotion.matches ? clamp(at, 0, BRAKE) : 0;
const braked = (way, brake) => Math.abs(way) < brake ? (way + brake) ** 2 / (4 * brake) : Math.max(0, way);
function restsAt(part, at) {
  part?.style.setProperty('--at', rem(at));
  part?.style.setProperty('--brake', rem(brakeFor(at)));
}
function shadeEdges(el, scroll, gone, left) {
  const high = part => /** @type {HTMLElement | null} */ (scroll.querySelector(part))?.offsetHeight ?? 0;
  const { marginTop, marginBottom } = getComputedStyle(scroll);
  const seen = { head: (high('.leaf:not(.up)') + parseFloat(marginTop) - gone) / sheet.s, foot: (high('.leaf.up') + parseFloat(marginBottom) - left) / sheet.s }, { rests } = sheetPage();
  if (rests !== undefined) {
    const down = seen.head - rests + gone / sheet.s, up = gone / sheet.s - seen.foot;
    restsAt(scroll.querySelector('.edge'), down);
    restsAt(scroll.querySelector('.edge.up'), up);
    seen.head = rests + braked(seen.head - rests, brakeFor(down));
    seen.foot = braked(seen.foot, brakeFor(up));
  }
  sheetPage().scrolled?.(el, gone / sheet.s, seen.head);
  // a card that has come further than its own point fills the whole foot
  el.querySelector('.sh-foot')?.classList.toggle('filled', seen.foot >= SWEEP[1]);
  Object.entries(seen).forEach(([edge, units]) => {
    const part = /** @type {HTMLElement | null} */ (el.querySelector(`.sh-${edge}`));
    part?.style.setProperty('--seen', rem(clamp(units, 0, EDGE)));   // on the part itself, so the list's rows aren't styled anew at every step
    part?.style.setProperty('--shadow', String(clamp((-units - (edge === 'head' ? SWEEP[1] : 0)) / SHADOW, 0, 1)));   // never on the card itself, nor on its point
  });
}
function raiseSheet() {
  sheet.raised = true;
  settleSheet();
  onSheetScroll();
}

// ── Open, turn, close ──
const SHEET_AWAY_MS = 240;
let awayTimer = 0;
function openSheet(name) {
  if (sheet.open) return;
  clearTimeout(awayTimer);
  hideNote();
  Object.assign(sheet, { name, raised: false, shifted: 0, opener: document.activeElement });
  $('sheetPages').replaceChildren();
  sheetPage().opened?.();
  measureSheet();
  buildPage();
  $('sheet').classList.add('still');
  placePage();
  $('sheet').getBoundingClientRect();
  $('sheet').classList.remove('still');
  sheet.open = true;
  $('sheet').classList.add('open');
  $('dim').classList.add('open');
  $('sheet').inert = false;
  $('table').inert = true;
  placePage();
  $('sheet').focus({ preventScroll: true });
}
function closeSheet() {
  if (!sheet.open) return;
  sheet.open = false;
  $('sheet').classList.remove('open', 'dragged');
  $('dim').classList.remove('open');
  if (!reducedMotion.matches) $('sheet').style.transform = `translateY(${rem(sheet.tall + 40)})`;   // otherwise it fades where it stands
  $('sheet').inert = true;
  $('table').inert = spotVisible();
  sheet.opener?.focus?.({ preventScroll: true });
  const page = sheetPage();
  awayTimer = window.setTimeout(() => { $('sheetPages').replaceChildren(); page.closed?.(); }, SHEET_AWAY_MS);
}
// To another page: the one there fades while the sheet takes the height of the next. `focus`: what to come back to.
function turnTo(name, focus = '') {
  const old = pageEl(), from = sheet.name;
  sheetPage().closed?.();
  Object.assign(sheet, { name, raised: false, shifted: 0 });
  old.classList.add('leaving');
  old.inert = true;
  setTimeout(() => old.remove(), 120);
  sheetPage().opened?.(from);
  measureSheet();
  const el = buildPage();
  fadeIn(el, 240, 60);
  placePage();
  const back = focus && /** @type {HTMLElement | null} */ (el.querySelector(focus));
  (back || $('sheet')).focus({ preventScroll: true });
}
// One step back: from a page to the one it opened from, from the first page to the card.
function sheetBack() {
  const { back } = sheetPage();
  if (back) turnTo(back, `[data-to="${sheet.name}"]`);
  else closeSheet();
}
function sheetKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); sheetBack(); }
}
/* A phone turned on its side shows only the question: the sheet waits, unseen and as it was, and is there again when
   the phone is turned back. */
function setSheetAside(aside) {
  if (!sheet.open || sheet.aside === aside) return;
  sheet.aside = aside;
  $('sheet').inert = aside;
  ['sheet', 'dim'].forEach(id => $(id).classList.toggle('aside', aside));
  if (aside) { $('sheet').style.left = px((innerWidth - sheet.W * sheet.s) / 2); return; }
  $('table').inert = true;
  layoutSheet();
}

// ── Presses ── a control on a page names what it does in data-do
const SHEET_ACTS = {
  close: () => closeSheet(),
  go: d => (d.to === sheetPage().back ? sheetBack() : turnTo(d.to)),
};
$('sheet').innerHTML = '<svg id="sheetEdge" class="sheet-edge" aria-hidden="true"></svg><div id="sheetPages"></div>';
$('sheet').addEventListener('click', e => {
  const button = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-do]'));
  if (!button || !sheet.open) return;
  const act = sheetPage().acts?.[button.dataset.do] ?? SHEET_ACTS[button.dataset.do];
  act(button.dataset, button);
});
$('dim').addEventListener('click', closeSheet);
// a list that grows or shrinks ends somewhere else, at every moment of it, and may no longer fit the sheet it opened in
const listGrows = new ResizeObserver(() => {
  if (!sheet.open || sheet.aside) return;
  settleSheet();
  onSheetScroll();
});

// ── Dragging ── the head follows the finger: down closes, up raises a sheet that has more to show.
const PULL = { close: 90, raise: 24, flick: .55 };
/** @type {{ y: number, t: number, id: number, by: number } | null} */
let pull = null;
$('sheet').addEventListener('pointerdown', e => {
  if (onDesk() || !e.isPrimary || !(/** @type {Element} */ (e.target)).closest('.sh-head') || (/** @type {Element} */ (e.target)).closest('button')) return;
  pull = { y: e.clientY, t: performance.now(), id: e.pointerId, by: 0 };
  $('sheet').setPointerCapture(e.pointerId);
});
$('sheet').addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return;
  const by = e.clientY - pull.y;
  pull.by = Math.max(by, sheetDown ? -sheetDown * sheet.s : 0);   // up only as far as there is more to show
  $('sheet').classList.add('dragged');
  $('sheet').style.transform = `translateY(calc(${rem(sheetDown)} + ${px(pull.by)}))`;
});
const endPull = e => {
  if (!pull || e.pointerId !== pull.id) return;
  const { by, t } = pull, speed = by / Math.max(1, performance.now() - t);
  pull = null;
  $('sheet').classList.remove('dragged');
  if (by > PULL.close * sheet.s || (speed > PULL.flick && by > PULL.raise)) { closeSheet(); return; }
  if (by < -PULL.raise) sheet.raised = true;
  settleSheet();
};
$('sheet').addEventListener('pointerup', endPull);
$('sheet').addEventListener('pointercancel', endPull);
