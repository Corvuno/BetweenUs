// ── THE MENU ─────────────────────────────────────────────────────────────────
// The Menu and what opens from it: Played with the saved games, Favourites and Ways to play. On a phone the
// saved games have a page of their own; on the desk they stand in Played, the games left and the picked one right.

const HINT_BACK = 'Press a question to put it back on the table.';
const NOW = 'now';               // the game on the table, when it isn't saved
const GAMES_SHOWN = 4;           // on a phone; the rest is under Older
const GAME_ROW = 59, OLDER_ROW = 38;   // on a phone, the heights of a row of games and of Older
const GAME_BAND = 69;                  // and what stays under the title: the row with the game on the table and the room round it
// order: how the games stand while the page is open, so the one that is pressed stays under the finger; before: the game played before a press
const menuPage = { order: [], before: '', older: false, device: false, renaming: false, way: 0, favourites: [], col: 157, left: 0, picStep: 1 };

// ── The games ──
/* A game's name without the deck it was given with it, which stands beside it already (and may have changed since):
   "Strangers · Sat 19 Dec, 21:40" is "Sat 19 Dec, 21:40" there. */
function gameTitle(name) {
  const deck = [...Object.values(PRESETS).map(p => p.name), CUSTOM_NAME].find(d => name.startsWith(`${d} · `));
  return deck ? name.slice(deck.length + 3) : name;
}
function savedGames() {
  const live = state.activeSessionId;
  return getStoredSessions().map(({ id, name, savedAt, data }) => {
    const deck = deckName(data.activePreset), playing = id === live;
    return { id, name, deck, playing, saved: true, savedAt, data, title: gameTitle(name), colour: PRESETS[data.activePreset]?.color ?? INK.bright, cards: playing ? state.sessionLog : (data.sessionLog ?? []) };
  }).sort((a, b) => Number(b.playing) - Number(a.playing) || String(b.savedAt).localeCompare(String(a.savedAt)));
}
const currentGame = () => ({ id: NOW, name: eveningName(), deck: deckName(), title: 'Playing now', playing: true, saved: false, data: null, colour: deckColours()[0] ?? INK.stone, cards: state.sessionLog });
// the games to choose from: the one on the table first, saved or not
function gamesHere() {
  const saved = savedGames(), games = saved[0]?.playing || !state.sessionLog.length ? saved : [currentGame(), ...saved], place = g => menuPage.order.indexOf(g.id);
  return games.sort((a, b) => place(a) - place(b));
}
// the game on the table is the picked one; there is none before the first card
const pickedGame = () => gamesHere().find(g => g.playing);
const cardsWord = n => (n === 1 ? '1 card' : `${n} cards`);

// ── Shared rows ──
const cardColourSoft = card => soft(labelColor(levelColor(card.level)));
const listButton = (act, word, cls = 'gold', more = '') => `<button type="button" data-do="${act}" ${more}><span class="list ${cls}">${word}</span></button>`;
// a question in a list, the same everywhere: its category, the question, and the card's own star
function questionRow(card) {
  const on = isFavouriteCard(card), ref = card.id ?? esc(card.question);
  return `<div class="qu"><button type="button" class="qq" data-do="put" data-card="${ref}"><span class="label" style="color:${cardColourSoft(card)}">${esc(plainName(card.level))}</span><span class="qt">${questionHTML(card.question)}</span></button><button type="button" class="st${on ? ' on' : ''}" data-do="star" data-card="${ref}" aria-pressed="${on}" aria-label="Star this question">${SIGN.star}</button></div>`;
}
const findCard = ref => [...state.sessionLog, ...menuPage.favourites, ...(pickedGame()?.cards ?? [])].find(c => String(c.id ?? c.question) === ref);
const questionActs = {
  put: d => { const card = findCard(d.card); closeSheet(); if (card) playNext(card); },
  star: d => { const card = findCard(d.card); if (card) toggleFavourite(card); },
};

// Save, on the Menu and in Played: the button turning into Saved is the answer, and only a failure needs words.
const sayNotSaved = () => { if (storageFull) showNote('Not saved. Your device is full.'); };
function saveGame() {
  if (storeCurrentSession()) return true;
  sayNotSaved();
  return false;
}

// ── The Menu ──
function menuItem(name, say, { to = '', act = '', count = null, off = false, done = false } = {}) {
  const live = done ? 'cream' : 'gold', ink = off ? 'rest' : live;
  return `<button type="button" class="it" ${to ? `data-do="go" data-to="${to}"` : `data-do="${act}"`} ${off || done ? 'disabled' : ''}><span class="ln"><span class="list ${ink}">${name}</span>${done ? diamond(true) : ''}${to || count !== null ? DOTS : ''}${count === null ? '' : `<span class="num y">${count}</span>`}${to ? RIGHT : ''}</span><span class="say">${say}</span></button>`;
}
function menuHTML() {
  const drawn = state.sessionLog.length, saved = !!state.activeSessionId, touched = drawn > 0 || state.currentIndex >= 0;
  const items = menuItem('Played', 'This game, and saved ones.', { to: 'played', count: drawn })
    + menuItem('Favourites', 'The ones you starred.', { to: 'favourites', count: state.favourites.length })
    + menuItem(saved ? 'Saved' : 'Save', drawn ? 'Find it again in Played.' : 'Once a card is drawn.', { act: 'save', off: !drawn, done: saved && drawn > 0 })
    + menuItem('Start over', touched ? 'All cards back, new list.' : 'Every card is still in.', { act: 'startOver', off: !touched, count: touched ? `${_unseenCount(state.fullDeck)} left` : null });
  const pause = state.intermezzo ? 'On: a pause after each arc.' : 'Off: arcs run on.', dev = window.SHOW_CARD_ID ? menuItem('Intermezzo', pause, { act: 'intermezzo' }) : '';
  return `${sheetHead('Menu')}<div class="scroll"><div class="leaf">${BG}<div class="items">${items}</div></div><div class="dark"><h3 class="label">How it works</h3><div class="items two">${menuItem('Ways to play', 'Six ways round the table.', { to: 'ways' })}${dev}</div></div></div>`;
}

// ── Played ──
// what a game holds so far, and whether it is kept
const soFar = (n, saved) => (saved ? `${cardsWord(n)}. New ones are kept too.` : `${cardsWord(n)} so far.`);
function playedHTML() {
  const drawn = state.sessionLog, saved = !!state.activeSessionId, head = sheetHead('Played', '', { back: 'menu' });
  const now = (keep, say) => `<div class="now"><div class="set"><span class="sn" style="color:${deckColours()[0] ?? INK.stone}">${deckName()}</span>${keep}<p class="say">${say}</p></div><button type="button" class="ln to" data-do="go" data-to="saved"><span class="list gold">Saved games</span>${DOTS}<span class="num y">${savedGames().length}</span>${RIGHT}</button></div>`;
  if (!drawn.length) return `${head}<div class="scroll"><div class="dark none">${now('', 'Nothing drawn yet.')}</div></div>`;
  const keep = saved ? `<span class="num y">Saved</span>${diamond(true)}` : `<button type="button" class="save" data-do="save"><span class="list gold">Save</span>${diamond(false)}</button>`;
  return `${head}<div class="scroll"><div class="plan"><div class="leaf">${now(DOTS + keep, soFar(drawn.length, saved))}</div>${GOLD_EDGE}<div class="dark"><h3 class="label">Questions</h3><p class="say mid">${HINT_BACK}</p>${[...drawn].reverse().map(questionRow).join('')}</div></div></div>`;
}

// ── A saved game ──
const gameRow = (g, on) => `<button type="button" class="ev${on ? ' on' : ''}" data-key="${g.id}" data-do="game" data-id="${g.id}" aria-pressed="${on}"><span class="ln"><span class="list" style="color:${on ? g.colour : soft(g.colour)}">${g.deck}</span>${DOTS}<span class="num">${g.cards.length}</span></span><span class="say">${esc(g.title)}</span>${on ? linePair(menuPage.col, [g.colour]) : underline(menuPage.col, '')}</button>`;
/* What can be done with a game. Renaming turns the row into the name itself: Enter or leaving it keeps the new name,
   Escape the old one. */
function gameActs(g) {
  if (!g.saved) return `<div class="act"><button type="button" class="save" data-do="save"><span class="press">Save</span>${diamond(false)}</button></div><p class="say">${soFar(g.cards.length, false)}</p>`;
  const say = `<p class="say">${soFar(g.cards.length, true)}</p>`;
  if (menuPage.renaming) return `<div class="act" data-key="rename"><input class="sn" type="text" maxlength="80" value="${esc(g.name)}" aria-label="The name of this game" autocomplete="off" enterkeyhint="done"></div>${say}`;
  return `<div class="act"><span class="sn">Playing now</span><span class="op2">${listButton('rename', 'Rename', '')}${listButton('delete', 'Delete', '')}</span></div>${say}`;
}
function deviceHTML(g) {
  if (!g.saved) return `${onDesk() ? '' : openFileRow()}<div class="hairline"></div>`;
  const open = menuPage.device, step = (n, act, name, say) => `<button type="button" data-do="${act}"><span class="ln"><span class="num y">${n}</span><span class="list gold">${name}</span></span><span class="say">${say}</span></button>`;
  return `<section class="dev${open ? ' on' : ''}"><button type="button" class="nm" data-do="device" aria-expanded="${open}"><span class="ln"><span class="list gold">Move to another device</span>${DOTS}${DOWN}</span></button><div class="fold${open ? ' up' : ''}"><div><div class="steps">${step(1, 'makeFile', 'Make a file', 'Of this game. Then send it to yourself.')}${step(2, 'openFile', 'Open the file', `On the other device, go to Menu, Played${onDesk() ? '' : ', Saved games'}. Then press this.`)}</div></div></div><div class="hairline"></div></section>`;
}
const openFileRow = () => `<button type="button" class="it lone" data-do="openFile"><span class="list gold">Open a file</span><span class="say">${onDesk() ? 'A game from another device.' : 'A game you saved on another device.'}</span></button>`;
const gameHTML = g => `${gameActs(g)}${deviceHTML(g)}${[...g.cards].reverse().map(questionRow).join('')}`;

const NONE_YET = 'Nothing drawn yet.', PRESS_ONE = `${NONE_YET} Press a game to play on with it.`;

/* On a phone the games stand in rows of two, and the row with the picked one stays under the title when the list goes on (styles.css). */
function savedHTML() {
  const games = gamesHere(), g = pickedGame(), head = sheetHead('Saved games', '', { back: 'played', lines: 42 });
  if (!games.some(x => x.saved)) return `${head}<div class="scroll"><div class="dark none"><p class="say mid">Nothing saved yet. Save is in Played.</p>${openFileRow()}</div></div>`;
  const rows = list => list.filter((_, i) => i % 2 === 0).map((left, i) => {
    const pair = [left, list[2 * i + 1]].filter(Boolean);
    return `<div class="drow${pair.some(x => x.playing) ? ' stays' : ''}" data-key="${left.id}">${pair.map(x => gameRow(x, x.playing)).join('')}</div>`;
  }).join('');
  const older = games.slice(GAMES_SHOWN), olderOnes = menuPage.older ? rows(older) : '';
  const more = older.length ? `<div class="older"><button type="button" class="ln to" data-do="older" aria-expanded="${menuPage.older}"><span class="list">Older</span>${DOTS}<span class="num">${older.length}</span>${DOWN}</button></div>${olderOnes}` : '';
  const below = g ? `<h3 class="label name-of">${esc(g.title)}</h3>${gameHTML(g)}` : `<p class="say mid">${PRESS_ONE}</p>${openFileRow()}`;
  return `${head}<div class="scroll"><div class="plan"><div class="leaf"><div class="games">${rows(games.slice(0, GAMES_SHOWN))}${more}</div></div>${GOLD_EDGE}<div class="dark${g ? '' : ' none'}" data-key="${g ? 'game' : 'none'}">${below}</div></div></div>`;
}
// where in the rows the one that stays is
function gameRowAt() {
  const i = gamesHere().findIndex(g => g.playing);
  return (i >> 1) * GAME_ROW + (i >= GAMES_SHOWN ? OLDER_ROW : 0);
}
function deskPlayedHTML() {
  const games = gamesHere(), g = pickedGame(), saved = games.filter(x => x.saved), row = x => gameRow(x, x.playing);
  const none = saved.length ? PRESS_ONE : NONE_YET, right = g ? gameHTML(g) : `<p class="say">${none}</p>`;
  return `${BG}${sheetHead('Played', HINT_BACK, { back: 'menu' })}<div class="body"><div class="left scroll-left">${games.filter(x => !x.saved).map(row).join('')}<h3 class="label">Saved games</h3>${saved.map(row).join('') || '<p class="say">Nothing saved yet.</p>'}${openFileRow()}</div><div class="right scroll" data-key="${g?.id ?? ''}">${right}</div></div>`;
}
const holdOrder = () => { menuPage.order = gamesHere().map(g => g.id); };
// the game on the table was just saved: it keeps its place in the list under its new id
const nowIsSaved = () => { menuPage.order = menuPage.order.map(id => (id === NOW ? state.activeSessionId : id)); };
// a list that was scrolled starts at the top of the new game's questions, with its row still under the title
function toFirstQuestion() {
  const scroll = pageEl().querySelector('.scroll'), leaf = /** @type {HTMLElement | null} */ (scroll.querySelector('.leaf'));
  if (!leaf) return;
  const rest = (leaf.offsetHeight + parseFloat(getComputedStyle(scroll).marginTop)) / sheet.s - GAME_BAND;
  scroll.scrollTop = Math.min(scroll.scrollTop, (rest - brakeFor(rest)) * sheet.s);   // just before the edge slows down, so the heading has its room
}
const GAME_ACTS = {
  ...questionActs,
  // a press puts the game on the table; the one that was there is kept, in its own place in the list
  game: d => {
    if (d.id === pickedGame()?.id || d.id === NOW) return;
    menuPage.renaming = false;
    holdOrder();
    if (!keepCurrentGame()) { sayNotSaved(); return; }
    nowIsSaved();
    const before = state.activeSessionId;
    if (!openStoredSession(d.id)) return;
    menuPage.before = before;
    toFirstQuestion();
    fadeIn(pageEl().querySelector(onDesk() ? '.right' : '.dark'), 200);
  },
  older: () => {
    menuPage.older = !menuPage.older;
    if (!menuPage.older) menuPage.order = [];   // the picked game comes first again, so it never folds away
    refreshSheet();
  },
  save: () => {
    holdOrder();
    if (!saveGame()) return;
    nowIsSaved();
    refreshSheet();
  },
  rename: () => {
    menuPage.renaming = true;
    refreshSheet();
    const input = pageEl().querySelector('input');
    input.focus();
    input.select();
  },
  // the game leaves the table as well: the one played before it comes back, or else a fresh start
  delete: () => {
    holdOrder();
    const was = tableNow(), { order, before } = menuPage, gone = deleteStoredSession(pickedGame().id);
    if (!gone) return;
    menuPage.before = '';
    if (!before || !openStoredSession(before)) clearTable();
    showNote('Game deleted', { undo: () => {
      putBackStoredSession(gone);
      Object.assign(menuPage, { order, before });
      putTableBack(was);
    } });
  },
  device: () => { menuPage.device = !menuPage.device; refreshSheet(); },
  makeFile: () => { const g = pickedGame(); saveGameFile({ name: g.name, cards: g.cards, data: g.playing ? restorableSession() : g.data }); },
  openFile: () => chooseGameFile(() => { menuPage.order = []; if (sheet.open) refreshSheet(); }),
};
// The sheet may be drawing itself anew when the field loses its focus, so the row follows once that is through.
/** @param {boolean} keep  @param {EventTarget} field */
function endRename(keep, field) {
  if (!menuPage.renaming) return;
  menuPage.renaming = false;
  if (keep) renameStoredSession(pickedGame().id, /** @type {HTMLInputElement} */ (field).value);
  queueMicrotask(refreshSheet);
}
$('sheet').addEventListener('keydown', e => {
  if (!menuPage.renaming || !/** @type {Element} */ (e.target).matches('.act input')) return;
  if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endRename(e.key === 'Enter', e.target); }
});
$('sheet').addEventListener('focusout', e => { if (/** @type {Element} */ (e.target).matches('.act input')) endRename(true, e.target); });

// ── Favourites ──
// An unstarred one stays in the list until the page closes, so a slip can be put right.
function favouritesHTML() {
  const back = { back: 'menu' }, list = menuPage.favourites;
  if (!list.length) return `${sheetHead('Favourites', '', back)}<div class="scroll"><div class="dark none">${SIGN.star}<p class="say mid">Nothing starred yet. Press the star on a card.</p></div></div>`;
  return `${sheetHead('Favourites', HINT_BACK, back)}<div class="scroll"><div class="dark list-only">${list.map(questionRow).join('')}</div></div>`;
}

// ── Ways to play ── [name, its first sentence, the rest, its drawing]. A filled diamond answers.
const WAY_WIDTH = 157;
const person = (x, y, answers = true) => `<path d="M${x} ${y - 10}L${x + 5} ${y}L${x} ${y + 10}L${x - 5} ${y}Z" ${answers ? `fill="#f0e8d8"` : `fill="none" stroke="${INK.stone}"`}/>`;
const smallCard = (x, y, lit = true, w = 20) => {
  const h = w * 1.4;
  return `<g transform="translate(${x - w / 2} ${y - h / 2})"><path d="M0 0H${w}V${h}H0Z" fill="${lit ? INK.surface : 'none'}" stroke="${INK.dark}"/>${lit ? `<path d="M2.5 2.5H${w - 2.5}V${h - 2.5}H2.5Z" fill="none" stroke="${INK.bright}" stroke-width="1.25"/>` : ''}</g>`;
};
const tip = (x, y, turn, colour) => `<path transform="translate(${x} ${y}) rotate(${n2(turn)})" d="M-5 -4.4H-3.2L0 0L-3.2 4.4H-5L-1.8 0Z" fill="${colour}"/>`;
const arrowTo = (from, to, y, colour) => `<path d="M${from} ${y}H${to - (to > from ? 2 : -2)}" stroke="${colour}"/>${tip(to, y, to > from ? 0 : 180, colour)}`;
const hopTo = (from, to, y, r, colour) => `<path d="M${from} ${y}A${r} ${r} 0 0 1 ${to} ${y}" fill="none" stroke="${colour}"/>${tip(to, y, Math.asin((to - from) / 2 / r) * 180 / Math.PI, colour)}`;
const wayDrawing = (h, body) => drawing(WAY_WIDTH, h, body, 'pic');
const TABLE = [[78.5, 72], [18, 49], [41, 18], [116, 18], [139, 49]];
const WAYS = [
  ['Round the table', 'One card, and everyone answers it in turn.', 'Then the next person draws. Even, unhurried, the easiest one to start with.',
    wayDrawing(88, `<ellipse cx="78.5" cy="42" rx="62" ry="30" fill="none" stroke="#75623f"/>${TABLE.map(([x, y]) => `<path d="M${x} ${y - 14}L${x + 8} ${y}L${x} ${y + 14}L${x - 8} ${y}Z" fill="${INK.ground}"/>${person(x, y)}`).join('')}${smallCard(78.5, 38)}`)],
  ['Ask someone', 'Put the question to one person.', "They answer, then draw the next card and choose who answers that one. Nobody knows who's next.",
    wayDrawing(84, smallCard(14, 16) + [12, 45, 78.5, 112, 145].map((x, i) => person(x, 68, i === 2 || i === 4)).join('') + hopTo(16, 75, 54, 38, INK.bright) + hopTo(83, 141, 54, 38, INK.dark))],
  ['Pass the deck', 'Draw, answer it yourself, then hand the deck on.', 'Everyone gets their own question. The quickest one — it keeps moving.',
    wayDrawing(78, smallCard(18, 20) + smallCard(78.5, 20, false) + smallCard(139, 20, false) + arrowTo(36, 60, 20, INK.bright) + arrowTo(97, 121, 20, INK.dark) + [18, 78.5, 139].map(x => person(x, 62)).join(''))],
  ['Both of you', 'For two: take turns drawing, and you both answer every card.', 'The second answer is usually the honest one.',
    wayDrawing(48, person(14, 24) + person(143, 24) + smallCard(78.5, 24) + arrowTo(60, 28, 24, INK.bright) + arrowTo(97, 129, 24, INK.bright))],
  ['Choose your card', 'Switch on Three and every draw offers three questions.', 'Take one.',
    wayDrawing(64, smallCard(38.5, 42, false, 24) + smallCard(118.5, 42, false, 24) + smallCard(78.5, 30, true, 30))],
  ['On your own', 'Solo, five cards, no audience.', "Answer out loud or write them down, and star the ones that don't leave you alone.",
    wayDrawing(56, person(12, 28) + [43, 68, 93, 118, 143].map((x, i) => smallCard(x, 28, i === 2, i === 2 ? 22 : 17)).join('') + `<path transform="translate(85.8 20.8) scale(.6)" d="${STAR_PATH}" fill="${INK.bright}"/>`)],
];
const WAY_NOTES = ["There are more ways than these — invent your own. The deck doesn't mind, as long as everyone is playing the same one.",
  'No winners, no right answers — the deck only holds the door open. Whoever walks through first sets the depth for everyone.'];
function waysHTML() {
  const ways = onDesk()
    ? `<div class="six">${WAYS.map(([name, first, rest, art]) => `<div class="way">${art}<h3 class="sn">${name}</h3><p class="say"><span class="lit">${typo(first)}</span> ${typo(rest)}</p></div>`).join('')}</div>`
    : WAYS.map(([name, first, rest, art], i) => {
      const open = menuPage.way === i;
      return `<section class="chap${open ? ' on' : ''}" style="--c:${INK.bright}"><button type="button" class="nm" data-do="way" data-i="${i}" aria-expanded="${open}"><span class="ln"><span class="list gold">${name}</span>${DOTS}${DOWN}</span><span class="say">${typo(first)}</span></button><div class="fold${open ? ' up' : ''}"><div><div class="more"><p class="say lit">${typo(rest)}</p>${art}</div></div></div><div class="cl">${underline(PHONE.W - 2 * PHONE.margin, open ? lineIn(PHONE.W - 2 * PHONE.margin, INK.bright) : lineOut(PHONE.W - 2 * PHONE.margin))}</div></section>`;
    }).join('');
  return `${sheetHead('Ways to play', "This isn't a quiz. It's a door, left slightly open.", { back: PAGES.ways.back, lines: 42 })}<div class="scroll"><div class="dark list-only">${ways}<div class="notes">${WAY_NOTES.map(t => `<p class="say">${typo(t)}</p>`).join('')}</div></div></div>`;
}

// ── Place ──
function measureMenu() {
  if (!onDesk()) { menuPage.col = 157; return; }
  const inner = sheet.W - 2 * sheet.margin;
  menuPage.col = 157 + (inner - 530) * .25;
  menuPage.left = sheet.margin + menuPage.col + 20;
  $('sheet').style.setProperty('--left', rem(menuPage.left));
  $('sheet').style.setProperty('--col', rem(menuPage.col));
  $('sheet').style.setProperty('--p', String(n2(clamp(.6 + (sheet.tall - 470) * .4 / 105, .6, 1))));   // in a low window the drawings of Ways to play give way first
  $('sheet').classList.toggle('tight', inner < 680);
}
function placeLeaf(el) {
  const leaf = el.querySelector('.leaf');
  if (leaf) leaf.querySelector('.bg').innerHTML = surfaceDown(sheet.W, leaf.offsetHeight / sheet.s);
}
// the island's edge points at what can be done with the picked game, level with its row
function placeGames(el) {
  if (!onDesk()) {
    const edge = el.querySelector('.edge');
    if (edge) edge.innerHTML = surfaceDown(sheet.W, EDGE);
    return;
  }
  const left = el.querySelector('.left'), row = el.querySelector('.ev.on'), head = 84, level = row ? head + (row.offsetTop - left.scrollTop) / sheet.s + 23.5 : 0;
  el.querySelector('.bg').innerHTML = surfaceSide(sheet.W, sheet.tall, { x: menuPage.left, y: clamp(level, head + 39, sheet.tall - 40), head, end: sheet.tall, half: row ? SWEEP[0] : 0 });
  left.onscroll = () => placeGames(el);
}
const EDGE_ONLY = 6;   // what stays under the title where no row does
const DESK_MENU = { width: 570, height: 1 };
const freshGames = () => Object.assign(menuPage, { order: [], before: '', older: false, device: false, renaming: false });
Object.assign(PAGES, {
  menu: {
    title: 'Menu', html: menuHTML, place: placeLeaf, measured: measureMenu, desk: DESK_MENU,
    acts: {
      save: () => { if (saveGame()) refreshSheet(); },
      startOver: () => { closeSheet(); startOver(); },
      intermezzo: () => { setIntermezzo(!state.intermezzo); refreshSheet(); },
    },
  },
  played: { title: 'Played', back: 'menu', html: () => (onDesk() ? deskPlayedHTML() : playedHTML()), place: placeGames, rests: EDGE_ONLY, measured: measureMenu, desk: { ...DESK_MENU, fills: true }, opened: freshGames, acts: GAME_ACTS },
  saved: { title: 'Saved games', back: 'played', html: () => (onDesk() ? deskPlayedHTML() : savedHTML()), place: placeGames, get rests() { return pickedGame() ? GAME_BAND : EDGE_ONLY; }, scrolled: (el, gone, edge) => rowStays(el, gone, edge, gameRowAt()), measured: measureMenu, desk: { ...DESK_MENU, fills: true }, opened: freshGames, acts: GAME_ACTS },
  favourites: { title: 'Favourites', back: 'menu', html: favouritesHTML, measured: measureMenu, desk: DESK_MENU, opened: () => { menuPage.favourites = [...state.favourites].reverse(); }, acts: questionActs },
  ways: { title: 'Ways to play', back: 'menu', html: waysHTML, measured: measureMenu, desk: DESK_MENU, opened: from => { menuPage.way = 0; PAGES.ways.back = from ?? ''; },   // from the card there is nothing behind it
    acts: { way: d => { menuPage.way = menuPage.way === +d.i ? -1 : +d.i; refreshSheet(); } } },
});
