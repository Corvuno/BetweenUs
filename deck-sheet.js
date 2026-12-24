// ── THE DECK ─────────────────────────────────────────────────────────────────
// The sheet that says who is at the table and what may come up: ten decks, the chapters with their categories,
// and how you play. Every press works at once, on the hand still to come; the card on the table stays. Select
// deck starts fresh. The rules of picking are in selection.js.

const DECK_ORDER = ['open', 'balanced', 'newpeople', 'work', 'friends', 'latenight', 'dating', 'partner', 'family_p', 'solo'];
const FIXED_INK = '#d9cfbb';                 // Fixed Sets, while one plays
const NAME_LIFT = .12;                       // a category's name stands a little lighter than its line
const ARC_SIZES = [5, 10, 15, 20, 25, 30];   // how many cards an Arc takes, the stops of the Cards slider
const KEEP_ROW = 32;                         // the height of the row a deck outside the ten gets on a phone

const deckPage = { open: new Set(), row: false, col: 157, right: 334.5, pointY: null, restTimer: 0, saved: null };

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
  }).join('');
  // Custom, or a fixed set: a row of its own, only while it plays
  if (none || DECK_ORDER.includes(active)) return rows + (deckPage.row && !onDesk() ? '<span class="dk own" data-key="room"></span>' : '');
  return rows + deckRow('own', deckName(), deckColours(), cardCount(isFixedSet() ? [...state.activeToggles] : levelsPicked()), true, onDesk() ? deckPage.col : deckPage.right, true);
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
  return `${head}<div class="scroll"><div class="leaf">${BG}<div class="decks">${deckRows()}</div></div><div class="dark">${chaptersTitle}${chaptersActs()}${chapters()}</div><div class="leaf up${isFixedSet() ? ' no' : ''}">${BG}${play}${settingsHTML()}</div></div><div class="sh-foot">${selectHTML()}</div>`;
}

// ── Place ── on the desk everything but the chapters is always in view: in a lower window the rows of the list stand
// closer, then the two headings go, and only in a very low one the settings' sentences.
function placeDeck(el) {
  // once touched, a slider no longer follows its attribute
  el.querySelectorAll('input[type="range"]').forEach((/** @type {HTMLInputElement} */ range) => { range.value = range.getAttribute('value'); });
  const s = sheet.s, bgs = el.querySelectorAll('.bg');
  if (!onDesk()) {
    const [leaf, up] = el.querySelectorAll('.leaf');
    bgs[0].innerHTML = surfaceDown(sheet.W, leaf.offsetHeight / s);
    bgs[1].innerHTML = surfaceUp(sheet.W, up.offsetHeight / s);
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
  const to = clamp(DESK_HEAD + (row.offsetTop + row.offsetHeight / 2) / sheet.s, DESK_HEAD + half + 2, end - half - 2), from = deckPage.pointY;
  if (from === null || !moves || reducedMotion.matches || Math.abs(to - from) < 1) { draw(to); return; }
  const start = performance.now(), step = now => {
    const p = Math.min(1, (now - start) / 240);
    draw(from + (to - from) * (1 - (1 - p) ** 3));
    if (p < 1) pointRun = requestAnimationFrame(step);
  };
  pointRun = requestAnimationFrame(step);
}

// ── Presses ──
/* On a phone the row for a deck outside the ten comes above what is being pressed. The list is moved by the row's
   height in the same frame, so nothing under the finger shifts; the room then stays until a deck is picked. */
function keepPlace(change) {
  const scroll = pageEl().querySelector('.scroll'), before = !!pageEl().querySelector('.dk.own'), had = deckPage.row;
  change();
  deckPage.row = !onDesk() && (had || !!pageEl().querySelector('.dk.own'));
  if (onDesk() || before || !deckPage.row) return;
  sheet.shifted = KEEP_ROW * sheet.s;
  scroll.scrollTop += sheet.shifted;
}
// a chapter that opens past the foot of the list comes up into view
const FOLD_MS = 260;
const FADE_OVER_FOOT = 2;   // on a phone the list dissolves before it reaches the foot: how many foots high it reads again
function showFold(button) {
  setTimeout(() => {
    const list = button.closest('.scroll'), chap = button.closest('.chap');
    if (!list || !chap) return;
    const phoneFoot = /** @type {HTMLElement | null} */ (pageEl().querySelector('.sh-foot'));
    const box = list.getBoundingClientRect(), at = chap.getBoundingClientRect(), foot = onDesk() ? 20 * sheet.s : FADE_OVER_FOOT * phoneFoot.offsetHeight;
    const over = at.bottom + foot - (onDesk() ? box.bottom : innerHeight), room = at.top - box.top - 12 * sheet.s;
    if (over > 0) list.scrollBy({ top: Math.min(over, room), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }, FOLD_MS + 10);
}
PAGES.deck = {
  title: 'The Deck', html: deckHTML, place: placeDeck, measured: measureDeck,
  desk: { width: 600, height: 760, fills: true },
  opened: () => { deckPage.saved = getStoredSessions().find(s => s.id === state.activeSessionId) ?? null; deckPage.row = false; deckPage.pointY = null; deckPage.open.clear(); if (isFixedSet()) deckPage.open.add('fixed'); },
  // on a phone the list dissolves above Select deck, less and less as its end comes near
  scrolled: el => {
    const list = el.querySelector('.scroll'), left = list.scrollHeight - list.clientHeight - list.scrollTop;
    if (!onDesk()) list.style.setProperty('--to', px(clamp(left, 0, el.querySelector('.sh-foot').offsetHeight)));
  },
  closed: () => { deckPage.row = false; $('sheet').classList.remove('low', 'mid'); },
  acts: {
    pick: d => {
      if (d.id === state.activePreset && state.activeToggles.size) return;
      if (!FIXED_SEQ_PRESETS.includes(d.id)) {
        deckPage.row = false;
        deckPage.open.delete('fixed');
        pickDeck(d.id);
        if (onDesk()) pageEl().querySelector('.what').scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      } else keepPlace(() => pickDeck(d.id));
    },
    chapter: d => keepPlace(() => toggleChapter(d.id)),
    category: d => keepPlace(() => toggleCategory(d.id)),
    none: () => keepPlace(selectNone),
    all: () => keepPlace(selectAll),
    wild: toggleWildcards,
    spice: toggleSpice,
    fold: (d, button) => {
      const opens = !deckPage.open.delete(d.id);
      if (opens) deckPage.open.add(d.id);
      refreshSheet();
      if (opens) showFold(button);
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
