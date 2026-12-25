// ── UI ───────────────────────────────────────────────────────────────────────
// Presses, swipes and keys on the card screen and Spotlight, the phone's back button, and how the app starts.

// ── Presses ── every control names what it does in data-act; the card and Spotlight's ground are the rest.
const ACTS = {
  next: () => nextCard(),
  back: () => prevCard(),
  star: () => toggleFavourite(),
  three: () => setThree(!pickMode),
  pick: button => { const { options, step } = state.pickOptions; choosePick(options[+button.dataset.i], options, step); },
  redraw: () => nextCard(),
  spotlight: () => openSpotlight(),
  leave: () => closeSpotlight(),
  deck: () => openSheet('deck'),
  menu: () => openSheet('menu'),
  ways: () => openSheet('ways'),
};
const pressed = e => /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-act]'));
// Marking the question's words with the mouse ends in a click too; that one draws no card.
const DRAG_SELECT_PX = 6;
let mouseDownAt = null;
$('card').addEventListener('mousedown', e => { mouseDownAt = { x: e.clientX, y: e.clientY }; });
function markedWords(e) {
  const from = mouseDownAt;
  mouseDownAt = null;
  return (!!from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > DRAG_SELECT_PX) || !!String(getSelection());
}
$('table').addEventListener('click', e => {
  const button = pressed(e);
  if (button) { ACTS[button.dataset.act](button); return; }
  if (/** @type {Element} */ (e.target).closest('#card') && !state.pickerOpen && !markedWords(e)) nextCard();
});
$('spotlight').addEventListener('click', e => {
  wakeSpotlight();
  const button = pressed(e);
  if (button) { ACTS[button.dataset.act](button); return; }
  if (state.pickerOpen) return;   // three questions: choose one, or Redraw
  if (e.clientX < innerWidth * SPOT_BACK_SHARE) {
    if (canGoBack()) { hintRetire('back'); prevCard(); }
  } else { hintRetire('next'); nextCard(); }
});
['pointermove', 'pointerdown', 'keydown'].forEach(type => document.addEventListener(type, () => { if (spotVisible()) wakeSpotlight(); }, { passive: true }));

// ── Swipes ── mostly sideways moves through the hand: left is next, right is back, once past a quarter of the
// width or as a quick flick. The card gives a little under the finger, it never travels, and eases back.
const SWIPE_POINT_SHARE = .25;
const SWIPE_FLICK = { ms: 400, px: 50 };
function swipeAction(dx, dy, ms, width) {
  if (Math.abs(dx) <= Math.abs(dy)) return null;
  const past = Math.abs(dx) >= width * SWIPE_POINT_SHARE || (ms < SWIPE_FLICK.ms && Math.abs(dx) > SWIPE_FLICK.px);
  if (!past) return null;
  return dx < 0 ? 'next' : 'prev';
}
const DRAG_START_PX = 8, DRAG_LEAN_SHARE = .06, DRAG_RETURN_MS = 260;
function dragOffset(dx, width, goes) {
  const limit = width * DRAG_LEAN_SHARE * (goes ? 1 : .5), dist = Math.abs(dx);
  return Math.sign(dx) * dist * limit / (dist + limit);
}
function takeSwipes(el, moving) {
  let touch = null;   // { x, y, t, mode: 'wait' | 'drag' | 'vertical', offset }
  const letGo = () => {
    if (!touch?.offset) return;
    moving.style.transform = '';
    animate(moving, [{ transform: `translateX(${touch.offset}px)` }, { transform: 'none' }], DRAG_RETURN_MS, EASE.move, 0, 'none');
  };
  el.addEventListener('touchstart', e => {
    if (e.touches.length > 1) { letGo(); touch = null; return; }   // a second finger ends the drag
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), mode: 'wait', offset: 0 };
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!touch || touch.mode === 'vertical') return;
    const dx = e.touches[0].clientX - touch.x, dy = e.touches[0].clientY - touch.y;
    if (touch.mode === 'wait' && Math.max(Math.abs(dx), Math.abs(dy)) > DRAG_START_PX) touch.mode = Math.abs(dx) > Math.abs(dy) ? 'drag' : 'vertical';
    if (touch.mode !== 'drag') return;
    if (e.cancelable) e.preventDefault();
    if (reducedMotion.matches || !handBegun()) return;   // the opening card takes no swipe: it opens by a press
    touch.offset = dragOffset(dx, el.offsetWidth, dx < 0 || canGoBack());
    moving.style.transform = `translateX(${touch.offset}px)`;
  }, { passive: false });
  el.addEventListener('touchend', e => {
    if (!touch) return;
    const { x, y, t, mode } = touch, end = e.changedTouches[0];
    letGo();
    touch = null;
    if (mode === 'wait') return;   // a press: the click does it
    e.preventDefault();
    const action = handBegun() && mode === 'drag' ? swipeAction(end.clientX - x, end.clientY - y, Date.now() - t, el.offsetWidth) : null;
    if (action) action === 'next' ? nextCard() : prevCard();
  }, { passive: false });
  el.addEventListener('touchcancel', () => { letGo(); touch = null; });
}
takeSwipes($('card'), $('card'));
takeSwipes($('spotlight'), $('spFaces'));

// ── Keys ──
document.addEventListener('keydown', e => {
  const typing = /** @type {Element} */ (e.target).closest?.('input, textarea, select');
  if (typing && e.key !== 'Escape' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (sheetOpen() && shape !== 'side') { sheetKey(e); return; }
  const onButton = !!document.activeElement?.closest('button');
  if (e.key === 'Escape') closeSpotlight();
  else if (e.key === 'ArrowRight' && !state.pickerOpen) nextCard();
  else if (e.key === 'ArrowLeft') prevCard();
  else if (e.key === ' ' && !onButton && !state.pickerOpen) { e.preventDefault(); nextCard(); }
  else if (e.key === '3') setThree(!pickMode);
  else if (e.key === 't' || e.key === 'T') setTwist(!twistOn);
});

// ── The phone's back button ── closes what is open (a sheet, Spotlight) and stays in the app. One history entry
// stands while anything is open: pushed when it opens, popped by back, given up when it closes by its own control.
// On a phone's side a sheet waits unseen: back does not close it there.
const layerOpen = () => (shape === 'side' ? spot.open : sheetOpen() || spot.open);
let entryStands = false, givingUp = false;
function syncBackEntry() {
  if (layerOpen() && !entryStands) { history.pushState({ buLayer: true }, ''); entryStands = true; }
  else if (!sheetOpen() && !spot.open && entryStands && !givingUp) { givingUp = true; history.back(); }
}
addEventListener('popstate', () => {
  entryStands = false;
  if (givingUp) givingUp = false;   // our own history.back(): nothing is open, nothing to close
  else if (sheetOpen() && shape !== 'side') sheetBack();
  else if (spot.open) closeSpotlight();
  syncBackEntry();
});
if (history.state?.buLayer) history.replaceState(null, '');   // a reload leaves nothing open
new MutationObserver(syncBackEntry).observe($('sheet'), { attributes: true, attributeFilter: ['class'] });
new MutationObserver(syncBackEntry).observe($('spotlight'), { attributes: true, attributeFilter: ['class'] });

$('noteUndo').addEventListener('click', () => {
  const undo = noteUndo;
  hideNote();
  undo?.();
});

// The signs are drawn once (SIGN in frame.js).
const SIGN_OF = { menu: SIGN.menu, spotlight: SIGN.spotlight, leave: SIGN.leave, star: SIGN.star, three: SIGN.three('sp3'), back: SIGN.arrow(-1), next: SIGN.arrow(1) };
document.querySelectorAll('[data-sign]').forEach(b => { if (SIGN_OF[b.dataset.sign]) b.innerHTML = SIGN_OF[b.dataset.sign]; });

// ── The start ── the default selection, then a ?Q= hand or the evening that was playing, under the start card.
if (MASTER_SAFE || WORKPLACE_MODE) state.safeMode = true;
applyDefaultSelection();
initDeck();
loadFavourites();
if (!applyQueryDeck()) autoResumeSession();
coverWithStart();
tableKey = '';
layout();
refresh();
if (shape === 'side') showSpotlight(true, true);
addEventListener('resize', layout);
screen.orientation?.addEventListener?.('change', layout);
// Widths that were measured before the fonts came are measured again with them. The opening waits for the letters, though not for long.
const LETTERS_WAIT_MS = 700;
const lettersIn = Promise.all(['400 20px "Poiret One"', '400 20px Federo', '400 20px Jost', '500 20px Jost', 'italic 550 20px "Bodoni Moda"'].map(font => document.fonts.load(font)))
  .catch(() => { /* offline without the fonts: the fallbacks stand */ })
  .then(layout);
if (shape !== 'side') {
  document.documentElement.classList.add('unopened');
  Promise.race([lettersIn, new Promise(resolve => { setTimeout(resolve, LETTERS_WAIT_MS); })]).then(() => {
    document.documentElement.classList.remove('unopened');
    if (tableKind === 'start' && shape !== 'side') openTable();
  });
}
