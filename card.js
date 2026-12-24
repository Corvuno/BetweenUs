// ── CARD ─────────────────────────────────────────────────────────────────────
// What lies on the table now, and why: the hand's own card, the start card over it, a card brought back
// from Played or Favourites, or three to choose from. Also Twist, the line under a question.
// Nothing here draws: screen.js and spotlight.js show what tableView() answers.

// ── TWIST — a lens on the card, chosen the moment it's opened, not a
// follow-up on an answer that doesn't exist yet. Four modifiers, each one
// changing who's telling the story or what it costs to tell it — never a
// request to critique or reverse an answer already given, and never an
// abstract argument-for/against move (this deck is stories, not positions).
// Twist is a setting in The Deck, like Three: it stays on across cards and hands until switched off. While it is
// on, every card gets a fresh line, never the same twice in a row. A wildcard shows none (it already asks you to
// ask your own), and Twist stays on for the card after it.
const MODIFIERS = [
  { en: "How would you have answered this five years ago?" },
  { en: "What do you suspect you'll answer differently five years from now?" },
  { en: "What would someone close to you notice about this before you do?" },
  { en: "What would you say if there were no consequences at all?" },
];
let twistOn = false;     // the setting
let twistLine = '';      // the line on the card showing now
let lastTwist = null;    // the line before it
function pickTwist() {
  const pool = MODIFIERS.filter(m => m !== lastTwist);
  lastTwist = pool[Math.floor(Math.random() * pool.length)];
  return lastTwist.en;
}
function setTwist(on) {
  if (isFixedSet()) return;
  twistOn = on;
  refresh();
}
const twistFor = card => (twistOn && card && card.level !== WILDCARD_LEVEL ? pickTwist() : '');

// A card brought back from Played or Favourites lies on the table in place of the hand's own view, which waits
// untouched: no draw, nothing logged, the counter stays. Three options that were up come back after it.
let broughtBack = null;
// The app opens on the start card. A hand carried over from the last visit waits under it, and the first press
// only lifts it.
let startCovered = false;

const START_LINES = ['Each question is a door,', 'left slightly open.'];

function atEnd() { return state.currentIndex >= state.visibleDeck.length && state.visibleDeck.length > 0; }
function hasCurrentCard() { return state.currentIndex >= 0 && state.currentIndex < state.visibleDeck.length; }
// The card on the table: null on the start card, with three to choose from, and in the pause.
function shownCard() {
  if (broughtBack) return broughtBack;
  return hasCurrentCard() && !startCovered && !state.pickerOpen ? state.visibleDeck[state.currentIndex] : null;
}
/* What to show: { kind, key, card?, options? }. A new key is a new thing on the table, so it moves in; the same
   key is the same thing again (a star, a setting), so nothing moves. */
function tableView() {
  const card = shownCard();
  if (card) return { kind: 'card', key: `card ${broughtBack ? 'back' : `${state.handNo} ${state.currentIndex}`} ${card.id ?? card.question}`, card };
  if (startCovered) return { kind: 'start', key: 'start' };
  if (!state.visibleDeck.length) return { kind: 'none', key: 'none' };
  if (state.pickerOpen) return { kind: 'three', key: `three ${state.pickOptions.options.map(c => c.id).join(' ')}`, options: state.pickOptions.options };
  if (atEnd()) return { kind: 'pause', key: `pause ${state.handNo}` };
  return { kind: 'start', key: 'start' };
}

function canGoBack() { return !!broughtBack || (!startCovered && state.currentIndex > 0) || (state.pickerOpen && state.currentIndex >= 0); }
function handBegun() { return (state.currentIndex >= 0 && !startCovered) || state.pickerOpen || !!broughtBack; }

function coverWithStart() { startCovered = hasCurrentCard() && !state.pickerOpen; }
function uncoverStart() {
  if (!startCovered) return false;
  startCovered = false;
  if (!hasCurrentCard()) return false;
  refresh();
  return true;
}

function bringBackCard(card) {
  retireNote();   // a note with an Undo still up belongs to the view that steps aside
  startCovered = false;
  broughtBack = card;
  refresh();
}
function dropBroughtBack() {
  const had = !!broughtBack;
  broughtBack = null;
  return had;
}
function dismissBroughtBack() {
  if (!dropBroughtBack()) return false;
  refresh();
  return true;
}

/* A question put back into the hand from Played: it comes after the card on the table, so Back returns there. */
function playNext(card) {
  const live = cardOfEntry(card);
  if (!live) { bringBackCard(card); return; }
  if (!hasCurrentCard()) { bringBackCard(live); return; }
  closePicker();
  startCovered = false;
  state.visibleDeck.splice(state.currentIndex + 1, 0, live);
  state.currentIndex++;
  state.reachedIdx = Math.max(state.reachedIdx, state.currentIndex);
  autoSaveSession();
  refresh();
}
