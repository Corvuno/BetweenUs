// ── THE DECK ─────────────────────────────────────────────────────────────────
// The sheet that says who is at the table and what may come up: ten decks, the chapters with their categories,
// and how you play. Every press works at once, on the hand still to come; the card on the table stays. Select
// deck starts fresh. The rules of picking are in selection.js.

const DECK_ORDER = ['open', 'balanced', 'newpeople', 'work', 'friends', 'latenight', 'dating', 'partner', 'family_p', 'solo'];
const FIXED_INK = '#d9cfbb';                 // Fixed Sets, while one plays
const NAME_LIFT = .12;                       // a category's name stands a little lighter than its line
const ARC_SIZES = [5, 10, 15, 20, 25, 30];   // how many cards an Arc takes, the stops of the Cards slider
const KEEP_ROW = 32;                         // the height of a row of decks on a phone
const REST_BAND = 54;                        // on a phone, what stays under the title: the row with the picked deck and the room round it

const deckPage = { open: new Set(), row: false, col: 157, right: 334.5, pointY: null, restTimer: 0, saved: null, stays: 0 };

function timeOfDay(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return hour >= 17 && hour < 22 ? 'evening' : 'night';
}

// ── The decks ──
function deckRow(id, name, colours, count, on, width, own = false) {
  const mixed = on && colours.length > 1;
  const ink = mixed ? `background-image:linear-gradient(90deg,${colours})` : '';
  return `<button type="button" class="dk${on ? ' on' : ''}${own ? ' own' : ''}" data-key="${own ? 'own' : id}" ${own ? 'tabindex="-1"' : `data-do="pick" data-id="${id}"`} aria-pressed="${on}" style="--c:${colours[0]}"><span class="ln">${diamond(on, 8)}<span class="list${mixed ? ' mix' : ''}" style="${ink}">${name}</span>${DOTS}<span class="num">${count}</span></span>${on ? linePair(width, colours) : underline(width, '')}</button>`;
}
function deckRows() {
  const none = !state.activeToggles.size, active = none ? null : state.activePreset;
  const rows = DECK_ORDER.map(id => {
    const { name, color } = PRESETS[id], on = id === active;
    return deckRow(id, name, [color], cardCount(on ? levelsPicked() : [...presetSelection(PRESETS[id])]), on, deckPage.col);
  });
  // Custom, or a fixed set: a row of its own, only while it plays
  const outside = !none && !DECK_ORDER.includes(active), counted = isFixedSet() ? [...state.activeToggles] : levelsPicked();
  const wide = onDesk() ? deckPage.col : deckPage.right, own = outside ? deckRow('own', deckName(), deckColours(), cardCount(counted), true, wide, true) : '';
  return onDesk() ? rows.join('') + own : phoneRows(rows, own, DECK_ORDER.indexOf(active));
}
/* On a phone the decks stand in rows of two. The row with the picked deck stays under the title when the list goes on (styles.css); with
   nothing picked that is the row it was in last. */
function phoneRows(decks, own, picked) {
  if (picked >= 0) deckPage.stays = picked >> 1;
  const row = (key, inside, stays) => `<div class="drow${stays ? ' stays' : ''}" data-key="${key}">${inside}</div>`;
  const html = decks.filter((_, i) => i % 2 === 0).map((deck, i) => row(`pair${i}`, deck + decks[2 * i + 1], !own && i === deckPage.stays));
  if (own) html.push(row('own', own, true));
  else if (deckPage.row) html.push(row('room', '', false));
  return html.join('');
}

// ── The chapters ──
const allOpen = () => chaptersShown().every(id => deckPage.open.has(id));
const chaptersShown = () => Object.keys(CHAPTERS_META).filter(id => shownLevels(id).length);
const chapterExists = id => CHAPTER_LEVELS[id].some(categoryOffered);   // in this version, whatever the deck
// A chapter the picked deck doesn't have stays in the list, folded away, so the others close up instead of jumping.
const section = (key, { on, here, colour }, inside) => `<section class="chap${on ? ' on' : ''}${here ? '' : ' away'}" data-key="${key}" style="--c:${colour}" ${here ? '' : 'inert'}><div>${inside}</div></section>`;
const fold = (open, inside) => `<div class="fold${open ? ' up' : ''}"><div><div class="cats">${inside}</div></div></div>`;
const chapterLine = line => `<div class="cl">${line}</div>`;
const catButton = (act, id, name, line, colour, on) => `<button type="button" class="cat${on ? ' on' : ''}" data-do="${act}" data-id="${id}" aria-pressed="${on}" style="--c:${mixHex(colour, '#ffffff', NAME_LIFT)};--l:${colour}"><span class="list">${typo(name)}</span><span class="say">${typo(line)}</span><i></i></button>`;
/* After Dark's star is a switch of its own on the chapter's row: filled, After Dark comes up about one card in three (deck.js).
   A button can't hold another, so there the row's button lies under its words. */
const SPICE_SAYS = 'A little more, once After Dark is open';
const spiceButton = () => `<button type="button" class="spice${state.spiceMode ? ' on' : ''}" data-do="spice" aria-pressed="${state.spiceMode}" aria-label="${SPICE_SAYS}" title="${SPICE_SAYS}">${SIGN.spark}</button>`;
function chapterName(id, pressed) {
  const { label, line } = CHAPTERS_META[id], does = `data-do="chapter" data-id="${id}" aria-pressed="${pressed}"`, say = `<span class="say">${typo(line)}</span>`;
  if (id !== 'afterdark') return `<button type="button" class="nm" ${does}><span class="ln"><span class="list">${label}</span>${DOTS}</span>${say}</button>`;
  return `<div class="nm holds"><button type="button" class="under" ${does} aria-label="${label}. ${typo(line)}"></button><span class="ln"><span class="list">${label}</span>${spiceButton()}${DOTS}</span>${say}</div>`;
}
function chapterHTML(id) {
  const { label, color } = CHAPTERS_META[id], all = CHAPTER_LEVELS[id].filter(l => DECK_LEVELS.has(l) && l !== 'backup'), shown = shownLevels(id), here = shown.length ? shown : CHAPTER_LEVELS[id].filter(categoryOffered), on = isFixedSet() ? [] : levelsOn(shown), open = deckPage.open.has(id);
  const whole = here.filter(l => !OPT_IN_ONLY.includes(l)).every(l => on.includes(l)), some = whole ? 'true' : 'mixed', pressed = on.length ? some : 'false';
  return section(id, { on: on.length, here: shown.length, colour: color }, `<div class="row">${chapterName(id, pressed)}<button type="button" class="op" data-do="fold" data-id="${id}" aria-expanded="${open}" aria-label="${label}, ${on.length} of ${all.length}"><span class="num">${on.length} / ${all.length}</span>${DOWN}</button></div>`
    + chapterLine(lineShare(deckPage.right, on.length / all.length, color))
    + fold(open, here.map(l => catButton('category', l, plainName(l), CATEGORIES[l].desc, labelColor(levelColor(l)), on.includes(l))).join('')));
}
function wildcardsHTML() {
  const here = wildcardsOffered(), on = here && state.wildcards && !isFixedSet() && !!state.activeToggles.size;
  return section('wild', { on, here, colour: INK.bright }, `<div class="row"><button type="button" class="nm" data-do="wild" aria-pressed="${on}"${isFixedSet() || !state.activeToggles.size ? ' disabled' : ''}><span class="ln"><span class="list">Wildcards</span>${DOTS}${diamond(on)}</span><span class="say">Ask your own question</span></button></div>${chapterLine(lineWhole(deckPage.right, on, INK.bright))}`);
}
function fixedSetsHTML() {
  const on = isFixedSet(), open = deckPage.open.has('fixed');
  return section('fixed', { on, here: true, colour: FIXED_INK }, `<div class="row"><button type="button" class="nm" data-do="fold" data-id="fixed" aria-expanded="${open}"><span class="ln"><span class="list">Fixed Sets</span>${DOTS}${DOWN}</span><span class="say">Start to finish</span></button></div>${chapterLine(lineWhole(deckPage.right, on, FIXED_INK))}`
    + fold(open, FIXED_SEQ_PRESETS.map(id => catButton('pick', id, PRESETS[id].name, CATEGORIES[PRESETS[id].on[0]].desc, PRESETS[id].color, state.activePreset === id)).join('')));
}
const chaptersActs = () => `<div class="acts"><button type="button" data-do="${levelsPicked().length && !isFixedSet() ? 'none' : 'all'}"><span class="list">${levelsPicked().length && !isFixedSet() ? 'None' : 'All'}</span></button><button type="button" data-do="foldAll"><span class="list">${allOpen() ? 'Close all' : 'Open all'}</span></button></div>`;
const chapters = () => Object.keys(CHAPTERS_META).filter(chapterExists).map(chapterHTML).join('') + wildcardsHTML() + fixedSetsHTML();

// ── How you play ──
const setting = (name, options, say) => `<div class="set" role="group" aria-label="${name}"><span class="sn">${name}</span>${DOTS}<div class="opts">${options.map(([word, act, value, on]) => `<button type="button" class="list" data-do="${act}" data-v="${value}" aria-pressed="${on}">${word}</button>`).join('')}</div><p class="say">${say}</p></div>`;
const offOn = (act, on) => [['Off', act, 0, !on], ['On', act, 1, on]];
// A row of stops under a finger: `look` gives each one's class, the slider over them does the moving.
const stopsHTML = (count, look, input) => `<span class="stops">${Array.from({ length: count }, (_, i) => `<i class="${look(i)}" style="left:${n2(100 * i / (count - 1))}%"></i>`).join('')}<input type="range" step="1" ${input}></span>`;
const arcStop = () => Math.max(0, ARC_SIZES.filter(n => n <= (state.cardLimit ?? state.colbertPrevLimit)).length - 1);
function arcLengthHTML(arc) {
  const at = arcStop(), size = ARC_SIZES[at];
  const look = i => {
    if (i === at) return 'at';
    return i < at ? 'lit' : '';
  };
  return `<div class="set length${arc ? '' : ' idle'}" role="group" aria-label="Cards" ${arc ? '' : 'inert'}><span class="sn">Cards</span><span class="gap"></span><div class="opts">${stopsHTML(ARC_SIZES.length, look, `data-sets="cards" min="0" max="${ARC_SIZES.length - 1}" value="${at}" aria-label="How many cards an arc takes" aria-valuetext="${size}"`)}<span class="list end on">${size}</span></div><p class="say">How many cards that takes.</p></div>`;
}
function leanHTML() {
  const at = Math.round(intentFocus * LEAN_STEPS);
  const look = i => {
    const step = i - LEAN_STEPS, lit = at > 0 ? step > 0 && step < at : step < 0 && step > at;
    return `${step ? '' : 'zero'}${step === at ? ' at' : ''}${lit ? ' lit' : ''}`;
  };
  return `<div class="set lean" role="group" aria-label="About"><span class="sn">About</span><span class="gap"></span><div class="opts"><span class="list end${at < 0 ? ' on' : ''}">You</span>${stopsHTML(2 * LEAN_STEPS + 1, look, `data-sets="lean" min="${-LEAN_STEPS}" max="${LEAN_STEPS}" value="${at}" aria-label="Who the questions are about, from you to the two of you"`)}<span class="list end${at > 0 ? ' on' : ''}">Us</span></div><p class="say">The one answering, or the two of you.</p></div>`;
}
function settingsHTML() {
  const arc = state.randomMode === 'arc';
  // both sentences keep their room, so Shuffle and what stands beside it stay where they are
  const shuffleSays = `<span${arc ? '' : ' class="unsaid"'}>Slowly goes deep, then back to light.</span><span${arc ? ' class="unsaid"' : ''}>Any order.</span>`;
  return `<div class="sets${isFixedSet() ? ' no' : ''}" ${isFixedSet() ? 'inert' : ''}>`
    + setting('Shuffle', [['Arc', 'shuffle', 'arc', arc], ['Random', 'shuffle', 'wild', !arc]], shuffleSays)
    + arcLengthHTML(arc)
    + setting('Three', offOn('three', pickMode), 'Pick one of three questions.')
    + setting('Twist', offOn('twist', twistOn), 'Same question, new angle.') + leanHTML() + '</div>';
}
// Select deck wears the picked deck's pair on both sides, run out to the edges
function wayOn(dir) {
  const w = 95, e = w - 26 - 5 / SHALLOW, span = 2 * w + 132, [ink, defs] = inks(deckColours(), dir > 0 ? w - span : span, dir > 0 ? w : 0);
  const lead = `M0 -.8H${w - 12}L${w} 0L${w - 12} .8H0Z`, under = dir > 0 ? `M0 5H${n2(e)}L${n2(e + 5 / SHALLOW)} .4` : `M${w} 5H${n2(w - e)}L${n2(w - e - 5 / SHALLOW)} .4`;
  return drawing(w, 12, `${defs}<path ${dir < 0 ? `transform="matrix(-1 0 0 1 ${w} 0)"` : ''} d="${lead}" fill="${INK.bright}"/><path d="${under}" fill="none" stroke="${ink}" stroke-width="1.25"/>`, '', `0 -3 ${w} 12`);
}
const selectHTML = () => `<div class="select${state.activeToggles.size ? '' : ' no'}">${wayOn(-1)}<button type="button" data-do="select" ${state.activeToggles.size ? '' : 'disabled'}><span class="press">Select deck</span></button>${wayOn(1)}</div>`;

const BG = '<i class="bg" data-own></i>';
function deckHTML() {
  const head = sheetHead('The Deck', `What kind of ${timeOfDay()}?`), chaptersTitle = '<h3 class="label">Chapters</h3>', play = '<h3 class="label">How you play</h3>';
  if (onDesk()) return `${BG}${head}<div class="body"><div class="left">${deckRows()}</div><div class="right">${chaptersTitle}${chaptersActs()}<div class="scroll what">${chapters()}</div></div></div><div class="sh-foot">${BG}${play}${settingsHTML()}${selectHTML()}</div>`;
  return `${head}<div class="scroll"><div class="plan"><div class="leaf"><div class="decks">${deckRows()}</div></div><i class="edge" data-own></i><div class="dark">${chaptersTitle}${chaptersActs()}${chapters()}</div><i class="edge up" data-own></i><div class="leaf up">${play}${settingsHTML()}</div></div></div><div class="sh-foot">${selectHTML()}</div>`;
}

// ── Place ── on the desk everything but the chapters is always in view: in a lower window the rows of the list stand
// closer, then the two headings go, and only in a very low one the settings' sentences.
function placeDeck(el) {
  // once touched, a slider no longer follows its attribute
  el.querySelectorAll('input[type="range"]').forEach((/** @type {HTMLInputElement} */ range) => { range.value = range.getAttribute('value'); });
  const s = sheet.s, bgs = el.querySelectorAll('.bg');
  if (!onDesk()) {
    const [down, up] = el.querySelectorAll('.edge'), foot = /** @type {HTMLElement} */ (el.querySelector('.sh-foot'));
    down.innerHTML = surfaceDown(sheet.W, EDGE);
    up.innerHTML = surfaceUp(sheet.W, EDGE);
    // the foot leaves the edge that rests on it in view, with the point cut out of it
    const w = sheet.W * s, cut = EDGE_ROOM * s, high = foot.offsetHeight;
    foot.style.setProperty('--cut', `path("M0 ${n2(cut)}${sweep(w / 2, cut, SWEEP.map(v => v * s))}L${n2(w)} ${n2(cut)}V${high}H0Z")`);
  } else {
    const foot = el.querySelector('.sh-foot').offsetHeight / s;
    bgs[1].innerHTML = surfaceUp(sheet.W, foot, { plain: deckPage.bare });
    pointAtDeck(el, true);
  }
}
const DESK_HEAD = 84;
function measureDeck() {
  if (!onDesk()) { Object.assign(deckPage, { col: 157, right: 334.5 }); return; }
  const inner = sheet.W - 2 * sheet.margin, col = Math.round(clamp(150 + (inner - 560) * .2, 150, 215)), low = sheet.tall < 486, mid = !low && sheet.tall < 552, bare = low || mid;
  let foot = 185;
  if (low) foot = 99;
  else if (mid) foot = 139;
  const pad = bare ? 12 : 16, row = clamp((sheet.tall - DESK_HEAD - foot - pad - 9) / 11, 22, 33);
  Object.assign(deckPage, { col, bare, left: sheet.margin + col + 20, half: Math.min(SWEEP[0], pad + row / 2 - 2) });
  deckPage.right = sheet.W - sheet.margin - deckPage.left - 30;
  const el = $('sheet');
  el.classList.toggle('low', low);
  el.classList.toggle('mid', mid);
  Object.entries({ '--col': rem(col), '--row': rem(row), '--pad': rem(pad), '--left': rem(deckPage.left), '--stops': rem(sheet.W < 640 ? 58 : 72), '--n': String(deckPage.right > 420 ? 3 : 2) }).forEach(([name, value]) => el.style.setProperty(name, value));
}
// The gold point on the island's edge stands level with the picked deck and travels when another is picked.
let pointRun = 0;
function pointAtDeck(el, moves) {
  cancelAnimationFrame(pointRun);
  const row = el.querySelector('.left .dk.on'), end = sheet.tall - el.querySelector('.sh-foot').offsetHeight / sheet.s, { half, left } = deckPage;
  const draw = (y, open = 1) => { deckPage.pointY = y; el.querySelector('.bg').innerHTML = surfaceSide(sheet.W, sheet.tall, { x: left, y, head: DESK_HEAD, end, half: half * open }); };
  if (!row) { draw(deckPage.pointY ?? DESK_HEAD + 60, 0); deckPage.pointY = null; return; }
  const onEdge = y => clamp(y, DESK_HEAD + half + 2, end - half - 2);   // a window made lower leaves the old place outside the edge
  const to = onEdge(DESK_HEAD + (row.offsetTop + row.offsetHeight / 2) / sheet.s), from = deckPage.pointY === null ? null : onEdge(deckPage.pointY);
  if (from === null || !moves || reducedMotion.matches || Math.abs(to - from) < 1) { draw(to); return; }
  const start = performance.now(), step = now => {
    const p = clamp((now - start) / 240, 0, 1);   // on a busy computer the first frame can carry a time from before the start
    draw(from + (to - from) * (1 - (1 - p) ** 3));
    if (p < 1) pointRun = requestAnimationFrame(step);
  };
  pointRun = requestAnimationFrame(step);
}

// ── Presses ──
/* On a phone the row for a deck outside the ten comes above what is being pressed. The list is moved by the row's
   height in the same frame, so nothing under the finger shifts; the room then stays until a deck is picked. */
function keepPlace(change) {
  const scroll = pageEl().querySelector('.scroll'), before = !!pageEl().querySelector('.dk.own'), had = deckPage.row, stayed = pageEl().querySelector('.drow.stays');
  const resting = stayed && [...stayed.parentElement.children].indexOf(stayed) * KEEP_ROW * sheet.s < scroll.scrollTop, was = resting && stayed.cloneNode(true);
  const page = pageEl();
  page.classList.add('keeps');   // the browser would move the list as well (styles.css)
  requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('keeps')));   // once this change is on screen
  change();
  deckPage.row = !onDesk() && (had || !!pageEl().querySelector('.dk.own'));
  if (was) passOver(was, pageEl().querySelector('.drow.stays'));
  if (onDesk() || before || !deckPage.row) return;
  sheet.shifted = KEEP_ROW * sheet.s;
  scroll.scrollTop += sheet.shifted;
}
// While the list is scrolled, another row takes the place under the title: the one that was there fades out before it comes.
function passOver(was, now) {
  if (!now || now.dataset.key === was.dataset.key) return;
  was.className = 'was';
  was.inert = true;
  [...now.children].forEach(deck => fadeIn(deck, 200, 80));
  now.append(was);
  was.addEventListener('animationend', e => { if (e.target === was) was.remove(); });
}
PAGES.deck = {
  title: 'The Deck', html: deckHTML, place: placeDeck, measured: measureDeck,
  desk: { width: 600, height: 760, fills: true },
  opened: () => { deckPage.saved = getStoredSessions().find(s => s.id === state.activeSessionId) ?? null; deckPage.row = false; deckPage.pointY = null; deckPage.open.clear(); if (isFixedSet()) deckPage.open.add('fixed'); },
  // on a phone, how far the gold edge lies under the row that stays: that row carries the same brown (styles.css)
  scrolled: (el, gone, edge) => {
    const row = /** @type {HTMLElement | null} */ (el.querySelector('.drow.stays'));
    if (!row) return;
    const at = [...row.parentElement.children].indexOf(row) * KEEP_ROW, below = braked(at - gone, brakeFor(at));
    restsAt(row, at);
    row.style.setProperty('--edge', rem(edge - below));
    row.style.setProperty('--holds', at > gone ? 'none' : 'auto');   // until it rests, a press beside it is for the row above
  },
  rests: REST_BAND,
  oneHeight: true,   // on a phone it opens as high as it goes: a list this long is always scrolled, and would lift the sheet a second time
  closed: () => { deckPage.row = false; $('sheet').classList.remove('low', 'mid'); },
  acts: {
    pick: d => {
      if (d.id === state.activePreset && state.activeToggles.size) return;
      if (!FIXED_SEQ_PRESETS.includes(d.id)) {
        deckPage.row = false;
        deckPage.open.delete('fixed');
        pickDeck(d.id);
      } else keepPlace(() => pickDeck(d.id));
    },
    chapter: d => keepPlace(() => toggleChapter(d.id)),
    category: d => keepPlace(() => toggleCategory(d.id)),
    none: () => keepPlace(selectNone),
    all: () => keepPlace(selectAll),
    wild: toggleWildcards,
    spice: toggleSpice,
    fold: d => {
      if (!deckPage.open.delete(d.id)) deckPage.open.add(d.id);
      refreshSheet();
    },
    foldAll: () => { const open = !allOpen(); chaptersShown().forEach(id => deckPage.open[open ? 'add' : 'delete'](id)); refreshSheet(); },
    shuffle: d => setShuffle(d.v),
    three: d => setThree(d.v === '1', { later: true }),
    twist: d => setTwist(d.v === '1'),
    select: () => {
      clearTimeout(deckPage.restTimer);
      if (deckPage.saved) putBackSavedData(deckPage.saved);
      setActiveSessionId('');
      closeSheet();
      dropBroughtBack();
      startCovered = false;
      startNewHand();
    },
  },
};
// About and Cards are dragged: the stops follow at once, the hand is drawn anew once the slider rests.
const SLIDER_REST_MS = 350;
$('sheet').addEventListener('input', e => {
  const range = /** @type {HTMLInputElement} */ (e.target);
  if (range.type !== 'range') return;
  if (range.dataset.sets === 'cards') state.cardLimit = ARC_SIZES[+range.value];
  else setLean(+range.value);
  refreshSheet();
  clearTimeout(deckPage.restTimer);
  deckPage.restTimer = window.setTimeout(rebuildHand, SLIDER_REST_MS);
});
