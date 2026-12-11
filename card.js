// ── CARD ─────────────────────────────────────────────────────────────────────
// Everything about the single card in front of you: question text
// (translateQ), face rendering (setCardDisplay/flipToCard), the Twist
// modifier, the favourite star, and the pick-3 picker UI.


// ── TWIST — a lens on the card, chosen the moment it's opened, not a
// follow-up on an answer that doesn't exist yet. Four modifiers, each one
// changing who's telling the story or what it costs to tell it — never a
// request to critique or reverse an answer already given, and never an
// abstract argument-for/against move (this deck is stories, not positions).
// Twist is a setting, like Three: on in the Menu's Twist line, in Spotlight's Twist button or with the T key
// in Spotlight, it stays on across cards and hands until switched off. While it is on, every card shown gets
// a fresh line (never the same twice in a row), shown at the bottom of the card, underneath the question
// (#twistSentence, main mode) or in the party header (#party-number, party mode). A wildcard shows none, and
// Twist stays on for the card after it.
const MODIFIERS = [
  { en: "How would you have answered this five years ago?" },
  { en: "What do you suspect you'll answer differently five years from now?" },
  { en: "What would someone close to you notice about this before you do?" },
  { en: "What would you say if there were no consequences at all?" },
];
let twistOn = false;       // the setting
let currentTwist = null;   // the line on the card showing now
let lastTwist = null;      // the line before it, so no line comes twice in a row
function pickTwist() {
  const pool = MODIFIERS.filter(m => m !== lastTwist);
  lastTwist = pool[Math.floor(Math.random() * pool.length)];
  return lastTwist;
}
// Applies (or clears) the twist text on a counter element. party-number shows
// only the Twist sentence (the count lives in #party-count), so clearing it
// just empties it out, same as twistSentence.
function applyTwistToCounter(el) {
  if (!el) return;
  if (currentTwist) {
    el.textContent = currentTwist.en;
    el.classList.add('twist');
  } else {
    el.textContent = '';
    el.classList.remove('twist');
  }
}
function renderTwist() {
  applyTwistToCounter(document.getElementById('twistSentence'));
  applyTwistToCounter(document.getElementById('party-number'));
}
// A card is on screen: with Twist on it gets its line (a wildcard none: it already asks you to ask your own).
function twistCard(card) {
  currentTwist = twistOn && card && card.level !== WILDCARD_LEVEL ? pickTwist() : null;
  renderTwist();
}
// Twist on or off; the card showing now gets or loses its line, and everything that mirrors the setting follows.
function setTwist(on) {
  twistOn = on;
  twistCard(shownCard());
  if (currentTwist) flashTwist();
  syncSpotlightSettings();
}
function toggleTwist() { setTwist(!twistOn); hintRetire('twist'); }   // every switch by hand (Menu, Spotlight, the computer's word, T)
// Restart a one-shot CSS animation class on an element.
function replayClass(el, cls, ms) {
  if (!el) return;
  el.classList.remove(cls);
  el.getBoundingClientRect();   // forces a reflow so the animation restarts on a quick second tap
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}
// Twist just landed: the new line on the card lights up, then settles.
function flashTwist() {
  replayClass(document.getElementById('twistSentence'), 'twist-lit', 520);
}
function clearTwist() { currentTwist = null; renderTwist(); }   // the line only: the setting stays

// ── TRANSLATION ───────────────────────────────────────────────────────────────
function translateQ(card) {
  return card.question;
}


// A card brought back from Played or Favourites (see bringBackCard): it fills the card screen in place of the
// hand's own view, which is left exactly as it was. null whenever the hand's own view is showing.
let broughtBack = null;
let viewBeforeBringBack = null;   // { options, step, handSide }: the Three options that were up, and the end-of-hand side, if any
// The app opens on the start card: a hand carried over from the last visit waits under it (see coverWithStartBack).
let startCovered = false;

// The card on screen now: the brought-back one, else the hand's current card (null before the first draw
// and at the end-of-hand screen).
function shownCard() {
  return broughtBack ?? (hasCurrentCard() ? state.visibleDeck[state.currentIndex] : null);
}

async function toggleFavourite(forCard) {
  // No argument: the card on screen (the card's own star). The end-of-hand list
  // passes the question it is starring, so both go through this one store.
  const card = forCard || shownCard();
  if (!card) return;
  const idx = favouriteIndex(card);
  if (idx >= 0) { state.favourites.splice(idx, 1); state.handStarred.delete(card.id); }
  else { state.favourites.push(entryOf(card)); state.handStarred.add(card.id); }
  try { localStorage.setItem('bu-favourites', JSON.stringify(state.favourites)); }
  catch (error) { console.warn('Could not save favourites:', error); }
  updateStarUI();
  renderFavourites();
  if (typeof syncHandStars === 'function') syncHandStars();
}

/* A card's name in its title spot (main card and Spotlight): the category's, in its own lifted colour; a
   wildcard's is lettered by the stylesheet (styles.css .mark-wildcard), so no colour is set on it. */
function paintLevelLabel(el, card) {
  if (!el) return;
  el.textContent = LEVEL_LABELS[card.level] || '';
  el.style.color = card.level === WILDCARD_LEVEL ? '' : labelColor(levelColor(card.level));
}

/* Dev build only (SHOW_CARD_ID): the card's place in its category and its question number, in a small line
   on the card ("Friendship 7 · Question 214"). A card with no live number (retired) shows nothing. */
function paintCardId(card) {
  const el = document.getElementById('cardId');
  if (!el) return;
  const live = window.SHOW_CARD_ID && card ? CARDS_BY_ID.get(card.id) : null;
  el.textContent = live ? `${LEVEL_LABELS[live.level].replace(' \u2726', '')} ${cardPlace(live)} \u00b7 Question ${live.id}` : '';
}

function updateStarUI() {
  const card = shownCard();
  const star = document.getElementById('cardStar');
  const starred = isFavouriteCard(card);
  if (star) star.classList.toggle('active', starred);
  const pStar = document.getElementById('partyStar');   // Spotlight's twin lights with it
  if (pStar) pStar.classList.toggle('on', starred);
}

// Marking on the card face itself: every category sets --cat (the frame's inner line, in the name's colour).
// After Dark categories get the full treatment (frame line + border tint + radial wash + watermark, in
// the decided Alarm Red); Colbert and The 36 get a border tint only,
// each in its own existing CATEGORIES colour, no wash or watermark. One place so setCardDisplay and flipToCard
// (the two card-render paths) can't drift apart on this.
function applyCardMark(el, card) {
  if (!el) return;
  el.classList.remove('mark-full', 'mark-border', 'mark-wildcard');
  el.style.removeProperty('--mark');
  el.style.removeProperty('--cat');
  if (!card) return;
  if (card.level === WILDCARD_LEVEL) { el.classList.add('mark-wildcard'); return; }
  el.style.setProperty('--cat', labelColor(levelColor(card.level)));   // the category's colour, as its name has it: the frame's inner line
  const meta = CATEGORIES[card.level];
  if (!meta) return;
  if (meta.bucket === 'afterdarkb') {
    el.style.setProperty('--mark', 'var(--mark-afterdark)');
    el.classList.add('mark-full');
  } else if (card.level === 'colbert' || card.level === 'aron') {
    el.style.setProperty('--mark', meta.color);
    el.classList.add('mark-border');
  }
}

/* The Intermezzo look is a variant of the back, so it stays while the back fades out and goes with it
   (at once when no back is showing, as on the list side). */
function dropIntermezzoWhenBackIsGone(el) {
  const back = el.querySelector('.card-back');
  const drop = () => { if (!el.classList.contains('is-start')) el.classList.remove('is-intermezzo'); };
  if (back && +getComputedStyle(back).opacity > 0) {
    // transitionend bubbles from descendants too; only the back's own fade ends the Intermezzo look
    back.addEventListener('transitionend', function onEnd(e) {
      if (e.target !== back || e.propertyName !== 'opacity') return;
      back.removeEventListener('transitionend', onEnd);
      drop();
    });
  } else drop();
}

// The start card's drawing is picked again each time the start card comes up (opening the app, a preset,
// Start over), never the same one twice in a row, and kept while it stays up.
// Its lines and areas play their arrival whenever the back's container goes from hidden to shown.
let startBack = null;
function fillStartBack(el, fresh) {
  const art = el.querySelector('.cb-streams');
  if (!art || (art.childElementCount && !fresh)) return;
  if (fresh || !startBack) startBack = Backs.pick(Backs.START_POOL.filter(b => b !== startBack));
  art.dataset.back = startBack;
  art.innerHTML = Backs.markup(startBack, 'bs');
}

// The Intermezzo's back: the Eye already in the page, or one of the two drawings from backs.js in
// .cb-ornament. A new hand end (fresh) picks again; flipping to the hand's list and back keeps it.
let intermezzoBack = null;
function applyIntermezzoBack(el, fresh = false) {
  if (!el) return;
  if (fresh || !intermezzoBack) intermezzoBack = Backs.pick(Backs.INTERMEZZO_POOL);
  const ornament = intermezzoBack !== 'eye';
  const fill = el.querySelector('.cb-ornament .cb-fill');
  if (fill && ornament && fill.dataset.back !== intermezzoBack) {
    fill.dataset.back = intermezzoBack;
    fill.innerHTML = Backs.markup(intermezzoBack, 'bi');
  }
  el.dataset.imBack = intermezzoBack;
  el.classList.toggle('im-ornament', ornament);
}

// The start card: the card's back with the "begin" text, shown only before
// the first draw. Pass the text to show it, or nothing to put the face back.
function setStartBack(text) {
  const el = document.getElementById('card');
  if (!el) return;
  const t = document.getElementById('cardBackText');
  if (text && t) t.replaceChildren(...text.flatMap((line, i) => (i ? [document.createElement('br'), line] : [line])));
  const wasStart = el.classList.contains('is-start');
  const comesUp = !!text && (!wasStart || el.classList.contains('is-intermezzo'));   // newly shown, or taking over from Intermezzo
  el.classList.toggle('is-start', !!text);
  if (text) fillStartBack(el, comesUp);
  // A start back that newly appears while the deck sheet is open or still
  // sliding shut holds its logo undrawn until the sheet is fully gone.
  if (!text) el.classList.remove('logo-wait');
  else if (!wasStart && typeof window.catsBusy === 'function' && window.catsBusy()) {
    el.classList.add('logo-wait');
    window.afterCatsClosed(() => el.classList.remove('logo-wait'));
  }
  // The end-of-hand states (presentation.js) are variants of this back. A new
  // start text drops the Intermezzo look; showing a face drops the list side.
  // Intermezzo itself stays on while the back fades out, so its mark doesn't
  // change under the dissolve.
  if (text) el.classList.remove('is-intermezzo');
  else dropIntermezzoWhenBackIsGone(el);
  el.classList.remove('is-hand-list');
}

/* The card between two hands of the same session (Next hand, Draw more): the ended hand's
   face is emptied, and nothing else is painted. The card is not "back at the start", so the start
   card (logo, the start line) must not show: whatever back is up (Intermezzo) stays until the
   first card's flip dissolves it, and the list side just empties. The rails keep their colour until
   that card's face swap repaints them. */
function clearCardFace() {
  broughtBack = viewBeforeBringBack = null;   // a new hand: nothing brought back is up any more
  startCovered = false;
  hideHandSummary();
  clearTwist();
  applyCardMark(document.getElementById('card'), null);
  const lvlEl = document.getElementById('card-level');
  if (lvlEl) { lvlEl.textContent = ''; lvlEl.classList.remove('in'); }
  paintCardId(null);
  const qEl = document.getElementById('card-question');
  if (qEl) { qEl.textContent = ''; qEl.classList.remove('in'); }
  ['party-question', 'party-level', 'party-count'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; });
  document.getElementById('party-question')?.classList.remove('is-end-msg');
  // Spotlight: no card is up, so the old hand's deck mark, star and Prev state go too.
  applyCardMark(document.querySelector('.party-frame'), null);
  document.getElementById('partyStar')?.classList.remove('on');
  const prev = /** @type {HTMLButtonElement | null} */ (document.getElementById('partyPrevBtn'));
  if (prev) prev.disabled = true;
}

// What a newcomer reads before the first draw. The card back sets it as two lines, broken at the
// comma (its text never wraps by itself); the question element carries it as one sentence.
const START_LINES = ['Each question is a door,', 'left slightly open.'];
const START_LINE = START_LINES.join(' ');

// The start face: no card drawn yet (fresh load, settings change) or nothing to draw.
function showStartFace({ qEl, nextBtn, accent }) {
  clearCardFace();
  if (accent)   { giltRailPaint(accent, null); }
  if (qEl)      { qEl.textContent = state.visibleDeck.length===0
    ? 'Select at least one category.'
    : START_LINE;
    qEl.classList.remove('in'); setTimeout(()=>qEl.classList.add('in'),20);
  }
  // nothing to draw (no categories) keeps the plain message; otherwise the
  // start card shows the same "begin" text on the card's back
  setStartBack(state.visibleDeck.length===0 ? null : START_LINES);
  if (nextBtn) {
    nextBtn.textContent = 'Draw Card';
    // nothing's been drawn yet (fresh load, or a settings change just
    // reset the hand) — make this the obvious "start" tap, not just
    // another "next" tap.
    nextBtn.classList.add('btn-draw--start');
  }
  // Update party display too
  updatePartyDisplay(null);
}

/* A question too long for the card scrolls inside it (phones: styles.css, the phone block). The edge it carries on past
   fades (more-above / more-below), so nobody reads a cut line as the end; a new face starts at the top. */
const cardBody = /** @type {HTMLElement} */ (document.querySelector('#card .card-body-inner'));
function markCardOverflow() {
  const rest = cardBody.scrollHeight - cardBody.clientHeight - cardBody.scrollTop;
  cardBody.classList.toggle('more-above', cardBody.scrollTop > 1);
  cardBody.classList.toggle('more-below', rest > 1);
}
cardBody.addEventListener('scroll', markCardOverflow, { passive: true });
if (window.ResizeObserver) {
  const watch = new ResizeObserver(markCardOverflow);
  [cardBody, document.getElementById('card-question'), document.getElementById('twistSentence')].forEach(el => el && watch.observe(el));
}

function setCardDisplay(card) {
  broughtBack = viewBeforeBringBack = null;   // a fresh face: nothing brought back is up any more
  startCovered = false;
  // Whatever got us here — a fresh hand, a settings change, the initial
  // boot placeholder — a real (or placeholder) card face is about to be
  // shown, so the previous hand's end-of-hand summary can't still be
  // showing. hideHandSummary() is a no-op if it wasn't showing.
  hideHandSummary();
  const el     = document.getElementById('card');
  const lvlEl  = document.getElementById('card-level');
  const qEl    = document.getElementById('card-question');
  const nextBtn= document.getElementById('btn-next');
  const accent = document.getElementById('c-accent');

  if (!card) {
    showStartFace({ qEl, nextBtn, accent });
    return;
  }
  setStartBack('');
  applyCardMark(el, card);
  const color = levelColor(card.level);
  if (accent) {
    giltRailPaint(accent, color);
  }
  paintLevelLabel(lvlEl, card);
  paintCardId(card);
  if (qEl)   qEl.textContent = translateQ(card);
  cardBody.scrollTop = 0;
  /* .card-level and .card-question are invisible until they carry `in` —
     every route that shows a card without the flip (Spotlight before the first
     draw, a restored session) must turn them on itself, or the category title
     stays at opacity 0. */
  if (lvlEl) lvlEl.classList.add('in');
  if (qEl)   qEl.classList.add('in');
  // Update party display
  updatePartyDisplay(card);
  twistCard(card);   // a card shown without the flip (a restored session): it gets its line here
}

// flipToCard — shows a card: the first draw of a hand lands (CSS, styles.css .drawing-in), every card after
// swaps with the "B+C" beat below. Both update accent, arc indicator, fullscreen sync.

/* The first-draw landing (styles.css .card.drawing-in: 1300ms, ghosts 1300ms after a 150ms delay; a 250ms
   fade under reduced motion). The question swaps in at ~60% so its fade overlaps the landing; the
   animation classes and ghosts stay until `done`, so the landing is never cut short. */
const DRAW_TIMING = {
  full:    { backFade: 150, swap: 775, done: 1450 },
  reduced: { backFade: 0,  swap: 150, done: 250 },
};
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* Next/Back swap (option B+C), Web Animations on transform and opacity only.
   Out (110ms): the rail flares lighter from the centre, the card tightens a hair, the frame dips, the label
   and question fade out with a small lift. The text changes while invisible. In (230ms): the rail settles, the
   card eases back, the frame returns (in the new card's colour), the new text rises from below. The lift and the rise are shares of the card's width, so they read the same on every
   card size (the chosen preview's 178px card: 2px and 8px). Under reduced motion: an 80ms fade out, 120ms fade in.
   The question is never scaled: the card tightens as a whole and the text block carries the exact inverse
   scale, so the text's own scale stays 1. */
const SWAP_EASE = { leave: 'cubic-bezier(.4,0,1,1)', settle: 'cubic-bezier(.16,1,.3,1)', breath: 'cubic-bezier(.3,0,.4,1)' };
const FRAME_TIGHT = .992;
const FRAME_DIP = .4;
const FLARE_PEAK = .95;
const TEXT_LIFT_SHARE = 2 / 178;
const TEXT_RISE_SHARE = 8 / 178;

/* The out beat starts from `from`: by default the resting look (flare hidden), or, on a restart during the in beat,
   the look at that moment, so a fast tap never snaps. A keyframe left empty starts from the element's resting value;
   a single keyframe on the in beat, with offset 0, ends there. */
const currentLook = ({ card, body, lift, frame, text }) => {
  const look = (e, ...props) => Object.fromEntries(props.map(p => [p, getComputedStyle(e)[p]]));
  return {
    lift: look(lift, 'opacity', 'transform'),
    card: look(card, 'transform'),
    body: look(body, 'transform'),
    frame: look(frame, 'opacity'),
    text: text.map(e => look(e, 'opacity', 'transform')),
  };
};
const RESTING_LOOK = { lift: { opacity: 0, transform: 'scaleX(.5)' }, card: {}, body: {}, frame: {}, text: [{}, {}] };

function playSwapOut({ card, body, lift, frame, text }, reduced, from = RESTING_LOOK) {
  if (reduced) return text.map((e, i) => e.animate([from.text[i], { opacity: 0 }], { duration: 80, easing: 'linear', fill: 'forwards' }));
  const hold = { duration: 110, easing: SWAP_EASE.breath, fill: 'forwards' };
  return [
    lift.animate([from.lift, { opacity: FLARE_PEAK, transform: 'scaleX(1)' }], { ...hold, easing: SWAP_EASE.settle }),
    card.animate([from.card, { transform: `scale(${FRAME_TIGHT})` }], hold),
    body.animate([from.body, { transform: `scale(${1 / FRAME_TIGHT})` }], hold),
    frame.animate([from.frame, { opacity: FRAME_DIP }], hold),
    ...text.map((e, i) => e.animate([from.text[i], { opacity: 0, transform: `translateY(${-TEXT_LIFT_SHARE * card.offsetWidth}px)` }], { duration: 80, delay: 30, easing: SWAP_EASE.leave, fill: 'both' })),
  ];
}

function playSwapIn({ card, body, lift, frame, text }, reduced) {
  if (reduced) return text.map(e => e.animate([{ offset: 0, opacity: 0 }], { duration: 120, easing: 'linear', fill: 'backwards' }));
  const settle = { duration: 230, easing: SWAP_EASE.settle };
  const rise = delay => ({ duration: 190, delay, easing: SWAP_EASE.settle, fill: 'backwards' });
  return [
    lift.animate([{ offset: 0, opacity: FLARE_PEAK }], settle),
    card.animate([{ offset: 0, transform: `scale(${FRAME_TIGHT})` }], settle),
    body.animate([{ offset: 0, transform: `scale(${1 / FRAME_TIGHT})` }], settle),
    frame.animate([{ offset: 0, opacity: FRAME_DIP }], settle),
    ...text.map((e, i) => e.animate([{ offset: 0, opacity: 0, transform: `translateY(${TEXT_RISE_SHARE * card.offsetWidth}px)` }], rise(20 * (i + 1)))),   // label slightly ahead of the question
  ];
}

const settled = animations => Promise.all(animations.map(a => a.finished));

/* The swap currently going out or in: { card, phase, animations }. A tap while it is still going out only retargets it. */
let swap = null;

/* The timers of the card currently changing, and how to undo its animation. A fast tap
   cancels the previous card's timers so only the latest card ever lands. */
let pendingFlip = null;

function flipToCard(card, isFirstDraw) {
  startCovered = false;
  retireNote();   // a card is shown: what an Undo would bring back has changed
  /* fast tap: the swap already leaving lands on the newest card. Returning before hideHandSummary()/clearTwist() is safe:
     the swap's first tap already ran them, and neither can come back during a 110ms beat */
  if (!isFirstDraw && swap?.phase === 'out') { swap.card = card; return; }
  const el      = document.getElementById('card');
  const lvlEl   = document.getElementById('card-level');
  const qEl     = document.getElementById('card-question');
  const accent  = document.getElementById('c-accent');
  const nextBtn = document.getElementById('btn-next');
  const parts   = { card: el, body: el.querySelector('.card-body-inner'), lift: document.getElementById('c-lift'), frame: el.querySelector('.card-frame'), text: [lvlEl, qEl] };
  const from    = swap ? currentLook(parts) : undefined;   // a restart during the in beat continues from what is on screen
  pendingFlip?.cancel();
  hideHandSummary();
  clearTwist();   // a Twist never survives a new draw — it's a layer on this card, not the deck
  if (nextBtn) nextBtn.classList.remove('btn-draw--start');
  // The start card's back dissolves instead of cutting: on the first draw it
  // starts fading as the card drops and is gone as it lands; on a plain swap
  // it fades straight away.
  const timing = prefersReducedMotion.matches ? DRAW_TIMING.reduced : DRAW_TIMING.full;
  const timers = [];
  if (el.classList.contains('is-start')) timers.push(setTimeout(() => setStartBack(''), isFirstDraw ? timing.backFade : 0));
  /* The face changes here: during the first draw's landing, or while a swap's text is invisible. If another
     card has taken this step meanwhile (Three can be used during the first draw's animation), this late
     face change must not overwrite it. */
  const paintFace = shown => {
    setStartBack('');   // the back turns over with the face swap, not before
    applyCardMark(el, shown);
    const color = levelColor(shown.level);
    giltRailPaint(accent, color);
    paintLevelLabel(lvlEl, shown);
    paintCardId(shown);
    if (qEl)   qEl.textContent = translateQ(shown);
    cardBody.scrollTop = 0;   // a new question starts at its first line
    lvlEl?.classList.add('in');
    qEl?.classList.add('in');
    /* let updateDrawMore own the button label — hard-coding "Next Card" here
       ran 175ms later and clobbered the "Draw more cards"/"Continue" states */
    updateDrawMore();
  };
  const isStale = shown => shown !== broughtBack && state.currentIndex < state.visibleDeck.length && state.visibleDeck[state.currentIndex] !== shown;
  const finishFace = shown => {
    renderProgress();
    updatePartyDisplay(shown);
    twistCard(shown);
    autoSaveSession();   // auto-save on every card
  };

  if (!isFirstDraw) {
    const reduced = prefersReducedMotion.matches;
    const run = swap = { card, phase: 'out', animations: playSwapOut(parts, reduced, from) };
    pendingFlip = { cancel: () => { timers.forEach(clearTimeout); run.animations.forEach(a => a.cancel()); swap = pendingFlip = null; } };
    settled(run.animations).then(() => {
      if (swap !== run) return;   // cancelled
      if (isStale(run.card)) { pendingFlip.cancel(); return; }
      paintFace(run.card);
      const entering = playSwapIn(parts, reduced);
      run.animations.forEach(a => a.cancel());   // the out end-state hands over to the in animation's start
      run.animations = entering;
      run.phase = 'in';
      finishFace(run.card);
      settled(entering).then(() => { if (swap === run) swap = pendingFlip = null; }).catch(() => {});
    }).catch(() => {});   // a cancelled animation rejects its promise
    return;
  }

  // The first draw of a hand gets thrown onto the table — two ghost cards
  // trail behind the real one as it drops in at an angle (shows the
  // settings that were just chosen are actually taking effect). Ghosts are
  // real, temporary elements (not a pure-CSS trick) — removed once the
  // animation is done.
  lvlEl?.classList.remove('in');   // invisible until the face swap gives them `in` back
  qEl?.classList.remove('in');
  el.classList.add('drawing-in');
  const area = el.parentElement;
  const ghosts = [0, 1].map(i => {
    const g = document.createElement('div');
    g.className = 'draw-ghost';
    g.style.animationDelay = (i * 150) + 'ms';
    area.insertBefore(g, el);
    return g;
  });
  const endAnimation = () => {
    el.classList.remove('drawing-in', 'face-in');
    ghosts.forEach(g => g.remove());
  };
  timers.push(setTimeout(() => {
    if (isStale(card)) { pendingFlip.cancel(); return; }
    paintFace(card);
    accent?.classList.remove('accent-bloom');   // the rail blooms in as the first card lands (replayed by reflow)
    accent?.getBoundingClientRect();   // forces a reflow
    accent?.classList.add('accent-bloom');
    el.classList.add('face-in');   // the question may show now; the landing runs on to `done`
    finishFace(card);
  }, timing.swap));
  timers.push(setTimeout(() => { endAnimation(); pendingFlip = null; }, timing.done));
  pendingFlip = { cancel: () => { timers.forEach(clearTimeout); endAnimation(); pendingFlip = null; } };
}

/* The app opens on the start card, also when a hand from the last visit carries on: the card it was on waits,
   painted, under the back. The first tap (the card, Draw, the arrow key) only lifts the back, which dissolves
   (styles.css .card-back) onto that card; nothing is drawn. Swipes and Back wait for that tap, as on any start card. */
function coverWithStartBack() {
  if (!hasCurrentCard() || state.pickerOpen) return;
  setStartBack(START_LINES);
  startCovered = true;
  giltRailPaint(document.getElementById('c-accent'), null);   // the bare start card: the rail takes the card's colour as it shows
  updateDrawMore();
}
function uncoverStartBack() {
  if (!startCovered) return false;
  startCovered = false;
  if (!hasCurrentCard()) return false;   // the hand moved on underneath (only scripts do that): the tap acts as usual
  // the back dissolves first (styles.css .card-back, .45s), then the question rises in as after any swap:
  // the logo and the question never show smudged together
  const text = ['card-level', 'card-question'].map(id => document.getElementById(id));
  text.forEach(t => { if (t) { t.style.transition = 'none'; t.classList.remove('in'); } });   // out at once, while still under the back
  text[0]?.getBoundingClientRect();   // forces a reflow, so the next change transitions again
  text.forEach(t => t?.style.removeProperty('transition'));
  setTimeout(() => { if (!startCovered) text.forEach(t => t?.classList.add('in')); }, 450);
  setStartBack('');
  const accent = document.getElementById('c-accent');
  giltRailPaint(accent, levelColor(state.visibleDeck[state.currentIndex].level));
  accent?.classList.remove('accent-bloom');   // the rail blooms in with the card, as on a first draw (replayed by reflow)
  accent?.getBoundingClientRect();
  accent?.classList.add('accent-bloom');
  updateDrawMore();
  return true;
}

/* A card from Played or Favourites fills the card screen again. No draw: the hand, its counters, the progress
   and the history list stay exactly as they were, and nothing is logged. It is shown by the ordinary card swap.
   Three options that were up are put away meanwhile and come back with dismissBroughtBack(). */
function bringBackCard(card) {
  closeAllDrawers();
  if (!broughtBack) viewBeforeBringBack = { options: state.pickerOpen ? state.pickOptions?.options : null, step: state.pickOptions?.step, handSide: state.handSide };
  closePicker();
  retireNote();   // the card is on screen in place of the hand's own view: a note with an Undo still up is let go
  broughtBack = card;
  flipToCard(card);
  updateStarUI();
  updateDrawMore();   // Back, Twist and Spotlight are live from the tap, not 110ms later when the face is painted
}

/* Back from a brought-back card (and the first thing Draw does): the hand's own view comes back as it was,
   the card, the start card, the end-of-hand screen, or the Three options. Returns whether there was one to drop. */
function dismissBroughtBack() {
  if (!broughtBack) return false;
  const view = viewBeforeBringBack;
  broughtBack = viewBeforeBringBack = null;
  if (hasCurrentCard()) flipToCard(state.visibleDeck[state.currentIndex]);
  else if (state.currentIndex >= state.visibleDeck.length && state.visibleDeck.length > 0) showHandSummary({ still: true, side: view?.handSide ?? 'intermezzo' });   // the side it was on, finished, no closing replay
  else setCardDisplay(null);
  updateDrawMore();   // the controls' disabled states follow the view that is back (the start card has Back, Twist and Spotlight off)
  if (view?.options) openPicker(view.options, view.step);
  updateStarUI();
  return true;
}

function openPicker(options, step) {
  const inParty = state.partyMode;
  const picker = document.getElementById(inParty ? 'partyPicker' : 'cardPicker');
  const optsEl = document.getElementById(inParty ? 'partyPickerOptions' : 'pickerOptions');
  if (!picker || !optsEl) return;

  optsEl.innerHTML = '';
  let prevColor = null;
  options.forEach(card => {
    const div = document.createElement('div');
    div.className = 'pick-opt';
    const color = levelColor(card.level);
    const { light } = giltStops(color);
    div.style.setProperty('--pc-solid', color);   // arrow colour on the normal-screen Three
    div.style.setProperty('--pc', `linear-gradient(180deg,${color},${light} 50%,${color})`);
    div.innerHTML = `
      <div class="pick-opt-accent" style="background:linear-gradient(90deg,${color},${light} 50%,${color})"></div>
      <div class="pick-opt-text">
        <span class="pick-opt-level" style="color:${color}">${LEVEL_LABELS[card.level]||''}</span>
        <span class="pick-opt-q">${esc(translateQ(card))}</span>
      </div>`;
    // stopPropagation prevents the card's own click handler from also firing
    // Spotlight: the divider between options, a bar in each neighbour's category colour (styles.css .pick-div)
    if (inParty && prevColor) {
      const d = document.createElement('i');
      d.className = 'pick-div'; d.setAttribute('aria-hidden', 'true');
      d.style.setProperty('--pd-a', prevColor); d.style.setProperty('--pd-b', color);
      div.appendChild(d);
    }
    prevColor = color;
    div.addEventListener('click', e => { e.stopPropagation(); choosePick(card, options, step); });
    optsEl.appendChild(div);
  });

  picker.classList.add('open');
  state.pickerOpen = true;
  state.pickOptions = { step, options, planned: state.visibleDeck[step] };
  document.getElementById('partyOverlay')?.classList.toggle('picking', inParty);
  if (inParty) fitPartyPicker(); else fitPicker(optsEl);
  updateDrawMore();
}

function closePicker() {
  ['cardPicker','partyPicker'].forEach(id=>{
    const p=document.getElementById(id); if(p) p.classList.remove('open');
  });
  document.getElementById('partyOverlay')?.classList.remove('picking');
  state.pickerOpen = false;
}

/* The player moved between the main screen and Spotlight with the Three
   options up: the same options (same step) open in the screen they went to. */
function movePickerToScreen() {
  if (!state.pickerOpen || !state.pickOptions) return;
  const o = state.pickOptions;
  closePicker();
  openPicker(o.options, o.step);
}

/* Three in Spotlight: the options sit under Close, Back, Twist, Three and Next
   (those stay tappable, see .party-overlay.picking in styles.css); this keeps
   the options clear of the bottom row, whatever the layout puts there. */
function fitPartyPicker() {
  const ov = document.getElementById('partyOverlay'), pk = document.getElementById('partyPicker');
  const bar = ov && ov.querySelector('.party-bottom');
  if (!pk || !bar) return;
  const o = ov.getBoundingClientRect(), b = bar.getBoundingClientRect();
  // in a turned Spotlight the content's bottom edge is the screen's right (ccw) or left (cw) edge
  const need = { ccw: o.right - b.left, cw: b.right - o.left }[ov.dataset.turn] ?? o.bottom - b.top;
  const pad = parseFloat(getComputedStyle(pk).paddingBottom) || 0;
  pk.style.setProperty('--pk-x', Math.max(0, need - pad) + 'px');
}

// Normal screen only: if a question needs a 3rd line, step the text down (max 20%).
function fitPicker(el) {
  el.style.removeProperty('--pq');
  const base = parseFloat(getComputedStyle(el).fontSize);
  const over = () => [...el.children].some(o => o.scrollHeight > o.clientHeight + 1);
  for (let px = base; over() && px > base * 0.8; px -= 0.5) el.style.setProperty('--pq', px + 'px');
}
window.addEventListener('resize', () => {
  if (state.pickerOpen && !state.partyMode) fitPicker(document.getElementById('pickerOptions'));
  if (state.pickerOpen && state.partyMode) fitPartyPicker();
});


