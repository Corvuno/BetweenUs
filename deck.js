// ── DECK ─────────────────────────────────────────────────────────────────────
// Building, filtering, shuffling and advancing through the deck: the You–Us lean's weighting,
// getFilteredCards(), Arc and Random, building a hand, Three's options, and what Next and Back do.
// Nothing here draws: when the table changes, refresh() (screen.js) shows it.


/* The You–Us lean: intentFocus, -1 (about you) … 1 (about the two of you),
   set by a preset and by the player. Each category has its own lean
   (categories.js focus, same scale). A card weighs e^(LEAN_PULL · lean ·
   category lean): in the middle every card weighs the same, so the draw is
   plain random; at either end a card from the far side weighs about a
   twentieth of one from the near side, so it turns up rarely, never not at
   all. Depth is left to the Arc and the chapters. */
const LEAN_PULL = 1.5;
function leanWeight(lvl){
  return Math.exp(LEAN_PULL * intentFocus * levelFocus(lvl));
}

/* One weighted pass, no replacement, no bias in the ordering it leaves
   behind (Efraimidis–Spirakis). It only ORDERS: nothing is cut away, so every
   card in the pool stays in play and the cards on the leaning side just tend
   to come first, fading into the normal mix as they run out. A selection
   under eight cards is too small to lean and plays plain random. */
function applyIntent(cards, ref){
  ref = ref || cards;
  if (!intentFocus || ref.length < 8) return shuffle(cards);
  const keyed = cards.map(c => ({ c, k: Math.pow(Math.random(), 1 / leanWeight(c.level)) }));
  keyed.sort((a, b) => b.k - a.k);
  return keyed.map(x => x.c);
}


// ── DECK LOGIC ────────────────────────────────────────────────────────────────
function getFilteredCards() {
  const effectiveSafe = state.safeMode || MASTER_SAFE || WORKPLACE_MODE;
  let levels = [...state.activeToggles];
  if (effectiveSafe) levels = levels.filter(l => !SAFE_BLOCKED_LEVELS.includes(l));
  return ALL_CARDS.filter(c => {
    if (!levels.includes(c.level)) return false;
    if (effectiveSafe && c.safe === false) return false;
    return true;
  });
}


function orderedSoloLevel() {
  if (state.activeToggles.size !== 1) return null;
  const l = [...state.activeToggles][0];
  return ORDERED_SOLO_LEVELS.includes(l) ? l : null;
}
function getOrderedSolo(lvl) {
  return lvl === 'colbert' ? getOrderedColbert() : ALL_CARDS.filter(c => c.level === lvl);
}

function getOrderedColbert() {
  let cards = ALL_CARDS.filter(c => c.level === 'colbert');
  if (COLBERT_STRICT) cards = cards.filter(c => !COLBERT_OPTIONAL.includes(c.id));
  return cards;
}


function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}


/* The order the unseen cards are drawn in: weighted by the You–Us lean when it
   leans, plain random in the middle. Spice mode (After Dark on, not safe)
   weaves roughly one After Dark card in three through that order, keeping
   each side's own order so the lean survives the weave. The
   Random/Arc difference is only what happens inside the hand (_sliceDraw). */
function orderUnseen(cards, ref) {
  const ordered = applyIntent(cards, ref);
  if (state.spiceMode && !state.safeMode) {
    const sp = ordered.filter(c => SPICY_LEVELS.includes(c.level));
    const ns = ordered.filter(c => !SPICY_LEVELS.includes(c.level));
    const r = []; let si = 0, ni = 0;
    while (si < sp.length || ni < ns.length) {
      if (ni < ns.length) r.push(ns[ni++]);
      if (ni < ns.length) r.push(ns[ni++]);
      if (si < sp.length) r.push(sp[si++]);
    }
    return r;
  }
  return ordered;
}


/* Builds a fresh fullDeck from the current filters/shuffle mode. Pure function
   of state: reads ALL_CARDS/state, writes nothing. In ordered-solo modes the
   whole set always plays in canonical order, so "unseen" doesn't apply there
   and comes back null. */
function buildFullDeck() {
  const solo = orderedSoloLevel();
  if (solo) return { deck: getOrderedSolo(solo), unseen: null };
  return _unseenFirst(getFilteredCards());
}

/* Slices fullDeck down to the hand actually shown: honours cardLimit, and
   outside ordered-solo modes draws unseen cards first. */
function sliceVisibleDeck(fullDeck, unseen) {
  if (orderedSoloLevel()) {
    return state.cardLimit === null ? [...fullDeck] : fullDeck.slice(0, state.cardLimit);
  }
  return _withWildcard(_sliceDraw(fullDeck, unseen));
}

/* Wildcards (#76): a hand may carry one wildcard card, an extra card on top of the hand size, so the
   Arc's shape and spread (built before this) stay as they were. Never first, never in the fixed sets
   (they return before this runs), never in these presets, never with the switch off. Rare on purpose:
   about one hand in seven has one, so a wildcard stays special. */
const WILDCARD_SHARE = 1 / 7;
const NO_WILDCARD_PRESETS = ['work', 'newpeople'];
const WILDCARD_KEY = 'bu.wildcards';
function _withWildcard(hand) {
  if (!state.wildcards || NO_WILDCARD_PRESETS.includes(state.activePreset)) return hand;
  if (!hand.length || Math.random() >= WILDCARD_SHARE) return hand;
  const card = WILDCARD_CARDS[Math.floor(Math.random() * WILDCARD_CARDS.length)];
  const at = 1 + Math.floor(Math.random() * hand.length);   // 1 … hand.length: after the first card
  return [...hand.slice(0, at), card, ...hand.slice(at)];
}
/* The switch's state outlives the evening, like the screen-rotation flag: a device preference. */
function loadWildcardSwitch() {
  try { state.wildcards = localStorage.getItem(WILDCARD_KEY) !== '0'; } catch { /* storage blocked: on */ }
}
function setWildcardSwitch(on) {
  state.wildcards = on;
  try { localStorage.setItem(WILDCARD_KEY, on ? '1' : '0'); } catch { /* private mode: only this visit remembers */ }
}
loadWildcardSwitch();

/* Intermezzo: the pause after each hand, in the dev version only. Off, the last card of a hand goes straight on
   into the next hand's first card; the hand still shapes the Arc, and every drawn card stays in Played. */
const INTERMEZZO_KEY = 'bu.intermezzo';
function loadIntermezzoSwitch() {
  try { state.intermezzo = !!window.SHOW_CARD_ID && localStorage.getItem(INTERMEZZO_KEY) === '1'; } catch { /* storage blocked: off */ }
}
function setIntermezzo(on) {
  state.intermezzo = on;
  try { localStorage.setItem(INTERMEZZO_KEY, on ? '1' : '0'); } catch { /* private mode: only this visit remembers */ }
}
loadIntermezzoSwitch();

/* The number of cards is the length of an arc. A game saved with every card in one hand lands on 20.
   Colbert / The 36 played alone run their whole list, and give the old number back after. */
const ARC_ALL_FALLBACK = 20;
function _arcLimit() {
  if (state.randomMode === 'arc' && state.cardLimit === null && !orderedSoloLevel()) state.cardLimit = ARC_ALL_FALLBACK;
}

/* How many cards are drawn up at a time. Random has no arc to fill, so it goes on in runs of five and shows none of it. */
const _handSize = () => (state.randomMode === 'arc' ? state.cardLimit : RUN);

/* The cards drawn from this hand join the ones Back can reach. */
function keepDrawn(cards = state.visibleDeck.slice(0, state.reachedIdx + 1)) {
  if (cards.length) state.pastHands.push(cards);
}

/* A fresh hand for the selection and settings as they are, nothing drawn yet. State only: whoever
   calls this draws a card or calls refresh() (screen.js) to show the result. */
function initDeck() {
  state.loggedQuestions.clear();
  state.handStarred.clear();
  _newHandBookkeeping();
  if (orderedSoloLevel()) {
    if (state.colbertPrevLimit === null) state.colbertPrevLimit = state.cardLimit;   // remember to restore later
    state.cardLimit = null;
  } else if (state.colbertPrevLimit !== null) {                          // leaving a fixed set: restore
    if (state.cardLimit === null) state.cardLimit = state.colbertPrevLimit;
    state.colbertPrevLimit = null;
  }
  _arcLimit();
  _startFreshPassIfSpent();
  const built = buildFullDeck();
  state.fullDeck = built.deck;
  state.drawUnseen = built.unseen;
  state.currentIndex = -1;
  state.visibleDeck = sliceVisibleDeck(state.fullDeck, state.drawUnseen);
}

/* What a fresh hand brings after `drawn` cards already on the way through it. `cut`: the hand it replaces had cards left. */
function _stillToCome(fresh, drawn, cut) {
  if (orderedSoloLevel()) return fresh;
  const rest = fresh.slice(drawn);
  if (rest.length || !cut || state.randomMode !== 'arc') return rest;
  return fresh.filter(c => c.level !== WILDCARD_LEVEL).slice(-1);
}

/* The deck or a setting changed. Before the first card that is simply another hand. With a card on the table
   that card stays, with every card drawn so far, and what is still to come is drawn the new way: the fresh hand
   fills the places after them. An arc made shorter than what is already drawn still gets the card it ends on.
   A fixed set plays from its own first card, so there only the card on the table stays in front of it. Three
   options that were up are offered again from the new selection. */
function rebuildHand() {
  if (startCovered) {   // a hand from the last visit still waiting under the start card gives way
    startCovered = false;
    keepDrawn();
    state.currentIndex = -1;
  }
  const played = state.visibleDeck.slice(0, state.reachedIdx + 1), at = Math.min(state.currentIndex, state.visibleDeck.length - 1), cut = played.length < state.visibleDeck.length;
  const offering = state.pickerOpen, wasFixed = state.colbertPrevLimit !== null;
  const logged = new Set(state.loggedQuestions), starred = new Set(state.handStarred);
  dropBroughtBack();
  initDeck();
  if (at >= 0) {
    const alone = wasFixed || !!orderedSoloLevel(), kept = alone ? [played[at]] : played, ids = new Set(kept.map(c => c.id));
    if (alone) keepDrawn(played.filter((c, i) => i !== at));
    state.visibleDeck = [...kept, ..._stillToCome(state.visibleDeck.filter(c => !ids.has(c.id)), kept.length, cut)];
    state.currentIndex = alone ? 0 : at;
    state.reachedIdx = kept.length - 1;
    state.loggedQuestions = logged;
    state.handStarred = starred;
  }
  if (offering && state.visibleDeck.length) {
    if (pickMode && state.currentIndex + 1 < state.visibleDeck.length) drawStep(state.currentIndex + 1);
    else if (at < 0) drawFirstCard();
  }
  autoSaveSession();
  refresh();
}

/* Draw vs session: a draw comes from what this pass hasn't seen.
   "Seen" = the session log from state.seenFrom onward, plus the cards an older
   version skipped this pass (state.skippedSeen, kept for saved evenings and
   files that hold it: seen, but not in the history list). The log
   itself is the visible history and is never wiped; starting a fresh pass
   just moves seenFrom to the end of it and empties skippedSeen. */
function _seenSet(){
  const from = Math.min(Math.max(state.seenFrom || 0, 0), state.sessionLog.length);
  const seen = new Set(state.sessionLog.slice(from).map(c => c.id));
  state.skippedSeen.forEach(id => seen.add(id));
  return seen;
}
function _unseenCount(cards){
  const seen = _seenSet();
  return cards.filter(c => !seen.has(c.id)).length;
}
/* A fresh pass: every card counts as unseen again; the log itself stays. */
function startFreshPass(){
  state.seenFrom = state.sessionLog.length;
  state.skippedSeen.clear();
}
/* Nothing in the selection is unseen any more: a fresh pass begins, every
   card in the selection counts as unseen again. Called when a new hand is
   about to be built (next hand / Draw more / any settings change). */
function _startFreshPassIfSpent(){
  if (orderedSoloLevel()) return;
  const cards = getFilteredCards();
  if (cards.length && _unseenCount(cards) === 0) startFreshPass();
}

/* A new hand is being built (initDeck / applyLimit): the hand counter moves on,
   Three's bookkeeping for the hand starts empty, and any options still on
   screen belong to the hand that just ended. */
function _newHandBookkeeping(){
  retireNote();
  state.handNo++;
  state.reachedIdx = -1;
  state.handOffered.clear();
  Object.keys(state.sitOut).forEach(q => { if (state.sitOut[q] <= state.handNo) delete state.sitOut[q]; });
  closePicker();
}
function _sittingOut(c){ return (state.sitOut[c.id] || 0) > state.handNo; }

const RUN = 5;      // a run: five consecutive cards of a hand, the unit of an Arc and of the spread
const RUN_CAP = 2;  // most cards of one category in a run

/* The later runs of a hand (`places` places after the current run), summed
   once per run for _canFillRuns: `outside[k]` is the places in all but the
   first k later runs, `cap[k]` how many cards of one category those first k
   runs can take (a short final run takes fewer). */
function _laterRunsPlan(places) {
  const sizes = Array.from({ length: Math.ceil(places / RUN) }, (_, i) => Math.min(RUN, places - i * RUN));
  const outside = new Array(sizes.length + 1).fill(0);
  for (let k = sizes.length - 1; k >= 0; k--) outside[k] = outside[k + 1] + sizes[k];
  const cap = sizes.reduce((sums, size) => [...sums, sums[sums.length - 1] + Math.min(RUN_CAP, size)], [0]);
  return { outside, cap };
}

/* Which numbers k of later runs (the k largest) _canFillRuns has to try. All
   later runs have five places except the last, which may be shorter. While the
   runs are full the cut value is concave in k (a falling straight line plus a
   category supply that only flattens), so its lowest point is at an end, and
   only the last run can break that. So: k = 0; k = last - 1 (all later runs
   but the final one: when the final run is short these are exactly the full
   runs, when it is full it is the second-to-last run's count); and k = last
   (all later runs, final one included). */
function _cutPoints(plan) {
  const last = plan.cap.length - 1;
  return new Set([0, Math.max(0, last - 1), last]);
}

/* Can `places` still be filled with at most RUN_CAP cards of a category per run?
   `left` counts the cards still available per category; the current run has
   `runRoom` places left and `inRun` cards so far; `plan` is the later runs
   (_laterRunsPlan). The count condition (Hall / min-cut): for the current run
   in or out of the cut and every number k of later runs in it, the places
   outside the cut plus what the categories can supply into it must reach
   `places`. */
function _canFillRuns(left, places, runRoom, inRun, plan) {
  const roomIn = level => Math.max(0, Math.min(RUN_CAP - (inRun.get(level) ?? 0), runRoom));
  const holds = (k, withCurrent) => {
    let supply = plan.outside[k] + (withCurrent ? 0 : runRoom);
    for (const [level, n] of left) supply += Math.min(n, plan.cap[k] + (withCurrent ? roomIn(level) : 0));
    return supply >= places;
  };
  return [..._cutPoints(plan)].every(k => holds(k, false) && holds(k, true));
}

/* The earliest card of each category, in draw order. */
function _earliestPerCategory(cards) {
  const seen = new Set();
  return cards.filter(c => !seen.has(c.level) && seen.add(c.level));
}

/* The card for the next place: the earliest head that is under the cap (Arc:
   one per category first) and still lets the hand be filled; if none does, a
   third can't be avoided, so the least used category in the run. */
function _placeCard(heads, count, fits, distinctFirst) {
  const caps = distinctFirst ? [1, RUN_CAP] : [RUN_CAP];
  for (const cap of caps) {
    const card = heads.find(c => count(c) < cap && fits(c));
    if (card) return card;
  }
  return heads.reduce((best, c) => (count(c) < count(best) ? c : best));
}

/* Category spread: chooses the hand's cards so that no run of five holds more
   than two of one category, wherever the unseen cards allow. One pass over the
   unseen cards in draw order, BEFORE the hand is cut: each place takes the
   earliest card whose category is under the cap (Arc: one per category first,
   so five cards mean five categories when the pool allows) AS LONG AS the
   places still to come can be filled afterwards (_canFillRuns). That look-ahead
   keeps a heavy category from being left to pile up in the last runs;
   otherwise the draw order (the lean, After Dark weave) decides. Unseen cards
   only; cards not taken stay behind the hand, in order. */
function _spreadRuns(ordered, handSize, distinctFirst) {
  const size = Math.min(handSize, ordered.length);
  const rest = [...ordered];
  const left = new Map();
  rest.forEach(c => left.set(c.level, (left.get(c.level) ?? 0) + 1));
  const drawPos = new Map(ordered.map((c, i) => [c, i]));
  const hand = [];
  while (hand.length < size) {
    const runLen = Math.min(RUN, size - hand.length);
    const plan = _laterRunsPlan(size - hand.length - runLen);
    const inRun = new Map();
    const run = [];
    const count = card => inRun.get(card.level) ?? 0;
    const take = (card, by) => {
      left.set(card.level, left.get(card.level) - by);
      inRun.set(card.level, count(card) + by);
    };
    const fits = card => {
      take(card, 1);
      const ok = _canFillRuns(left, size - hand.length - run.length - 1, runLen - run.length - 1, inRun, plan);
      take(card, -1);
      return ok;
    };
    while (run.length < runLen) {
      const card = _placeCard(_earliestPerCategory(rest), count, fits, distinctFirst);
      rest.splice(rest.indexOf(card), 1);
      take(card, 1);
      run.push(card);
    }
    hand.push(...run.sort((x, y) => drawPos.get(x) - drawPos.get(y)));   // draw order inside the run
  }
  return [...hand, ...rest];
}

/* Unseen cards first, in draw order (leaned or random); seen cards
   follow so fullDeck still holds the whole selection. */
function _unseenFirst(cards){
  const seen = _seenSet();
  const unseenCards = cards.filter(c => !seen.has(c.id));
  /* cards passed over in a Three pick sit out this hand; if that would leave
     nothing to draw, they are let back in rather than building an empty hand */
  let eligible = unseenCards.filter(c => !_sittingOut(c));
  if (!eligible.length) eligible = unseenCards;
  const eligSet = new Set(eligible);
  const size = _handSize();
  const fresh = state.randomMode === 'arc'
    ? _arcRuns(orderUnseen(eligible, cards), size)
    : _spreadRuns(orderUnseen(eligible, cards), size, false);
  const used  = shuffle(cards.filter(c => !eligSet.has(c)));
  return {deck: fresh.concat(used), unseen: fresh.length};
}
/* The hand: the first unseen cards in draw order; fewer only when fewer unseen cards are left. */
function _sliceDraw(deck, unseen){
  const hand = deck.slice(0, Math.min(unseen, _handSize()));
  return state.randomMode === 'arc' ? _arcHand(hand) : hand;
}

/* Arc: every Arc hand, from 5 to 30 cards, is one arc on the
   same curve, set in shares of the hand rather than fixed counts, so every
   length has the same feel. The hand of five is the model: an
   easy climb, a short deep stretch, then a quicker way back down.
     climb  about half the hand: from the lightest selected depth upwards,
            never reaching the deepest
     deep   about three in ten: the deepest selected depth mixed with the
            depths just under it, never two of the deepest side by side
     down   the last fifth: back down, the last card at medium depth
   The split moves by a card either way from hand to hand (5 is 3/1/1 or
   2/2/1), and each place's depth wobbles a little within its stretch, so
   no two hands climb the same steps. Depth is the category's band; the
   depths counted are only the ones the selection has. */
const ARC_DEEP = 0.3;   // share of the hand in the deep stretch
const ARC_DOWN = 0.2;   // share of the hand coming back down
const _jitter = spread => (Math.random() * 2 - 1) * spread;

/* Which depth (as a step among the selected depths, 0 = lightest) each place
   of an `n`-card hand aims for, given `top` = the deepest step. */
function _arcSteps(n, top) {
  if (n < 3 || top < 1) return Array.from({ length: n }, (_, i) => Math.round(top * i / Math.max(1, n - 1)));
  const wobble = 0.5 + n * 0.03;
  let deep = Math.max(1, Math.round(n * ARC_DEEP + _jitter(wobble)));
  let down = Math.max(1, Math.round(n * ARC_DOWN + _jitter(wobble * 0.6)));
  while (n - deep - down < 2 && deep + down > 2) { if (deep >= down && deep > 1) deep--; else down--; }
  const climb = n - deep - down;
  const medium = Math.floor(top / 2);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(x)));
  /* climb: lightest first, then rising towards the step under the deepest */
  const climbTop = Math.max(0, top - 1);
  const up = [0, ...Array.from({ length: climb - 1 }, (_, i) =>
    clamp(climbTop * (i + 1) / climb + _jitter(0.6), 0, climbTop))].sort((a, b) => a - b);
  /* deep stretch: one or more of the deepest, larded with the steps under it */
  const tops = Math.max(1, Math.min(Math.ceil(deep / 2), Math.round(deep * 0.45 + _jitter(0.5))));
  const under = Array.from({ length: deep - tops }, () => clamp(top - 1 - (Math.random() < 0.35 ? 1 : 0), 0, top));
  const peak = [];
  let topFirst = Math.random() < 0.5 || tops > under.length;
  let t = tops, u = 0;
  while (peak.length < deep) {
    const wantTop = t > 0 && (topFirst || u >= under.length) && peak[peak.length - 1] !== top;
    if (wantTop || u >= under.length) { peak.push(top); t--; } else peak.push(under[u++]);
    topFirst = !topFirst;
  }
  /* way down: from just under the deep stretch to medium, last card medium */
  const fall = Array.from({ length: down }, (_, j) => j === down - 1 ? medium
    : clamp((top - 1) - (top - 1 - medium) * (j + 1) / down + _jitter(0.5), medium, top - 1)).sort((a, b) => b - a);
  return [...up, ...peak, ...fall];
}

/* The Arc hand, already in playing order, followed by the unseen cards it
   didn't take (in draw order). Each place takes, at its depth (or the nearest
   depth that still has cards), the earliest card in draw order that is not
   the category of the card before it and keeps its run of five at two per
   category, the least used category in the hand first. After Dark never
   opens the hand while the opening depth has anything else, and is the
   second card only one hand in twenty: an After Dark opener reads as a
   different game than the one the table sat down for. When After Dark is all
   there is, or is the lightest thing selected, it opens. With the ✦ glyph on,
   After Dark takes about one place in three wherever its depths fall. */
function _arcRuns(ordered, handSize) {
  const n = Math.min(handSize, ordered.length);
  const bands = [...new Set(ordered.map(c => levelDepth(c.level)))].sort((a, b) => a - b);
  const steps = _arcSteps(n, bands.length - 1);
  const isAD = c => SPICY_LEVELS.includes(c.level);
  const keepSecond = Math.random() < 0.05;
  const spice = state.spiceMode && !state.safeMode;
  const rest = [...ordered];
  const used = new Map();
  const hand = [];
  steps.forEach((step, i) => {
    const runStart = Math.floor(i / RUN) * RUN;
    const inRun = level => hand.slice(runStart).filter(c => c.level === level).length;
    const prev = hand[i - 1]?.level;
    /* nearest depth first; on the climb a lighter one before a deeper, on the rest the reverse */
    const order = bands.map((b, k) => k)
      .filter(k => rest.some(c => levelDepth(c.level) === bands[k]))
      .sort((x, y) => Math.abs(x - step) - Math.abs(y - step) || (i < n / 2 ? x - y : y - x));
    const atDepth = k => {
      let at = rest.filter(c => levelDepth(c.level) === bands[k]);
      if (i === 0 || (i === 1 && !keepSecond)) {
        const calm = at.filter(c => !isAD(c));
        if (calm.length) at = calm;
      }
      return at;
    };
    /* Arc is the base: the depth holds; a repeat or a
       third in the run only when that depth has nothing else */
    let at = atDepth(order[0]);
    const fresh = c => c.level !== prev && inRun(c.level) < RUN_CAP;
    /* the ✦ glyph (spice) asks for about one After Dark card in three, as in
       Random; Arc can only place them at the depths After Dark has */
    if (spice && hand.filter(isAD).length < Math.round((i + 1) / 3)) {
      const hot = at.filter(isAD);
      if (hot.some(fresh)) at = hot;
    }
    /* a depth that holds only the category just played borrows from the
       nearest depth instead of repeating: a repeat is the last resort */
    const notPrev = c => c.level !== prev;
    const tries = [{ pool: at, ok: fresh }, { pool: at, ok: notPrev },
      ...order.slice(1).flatMap(k => [{ pool: atDepth(k), ok: fresh }, { pool: atDepth(k), ok: notPrev }]),
      { pool: at, ok: () => true }];
    let card;
    for (const { pool, ok } of tries) {
      const fit = pool.filter(ok);
      if (fit.length) { card = fit.reduce((best, c) => ((used.get(c.level) ?? 0) < (used.get(best.level) ?? 0) ? c : best)); break; }
    }
    rest.splice(rest.indexOf(card), 1);
    used.set(card.level, (used.get(card.level) ?? 0) + 1);
    hand.push(card);
  });
  return [...hand, ...rest];
}

/* An Arc hand arrives in playing order from _arcRuns. */
function _arcHand(hand){
  return hand;
}

// ── ?Q= TEST DECK ─────────────────────────────────────────────────────────
// Test/demo link: ?Q=214,friendship-7,the36-5 (or ?q=, any case) renders exactly those cards, in that order,
// as the whole hand — instead of the normal random draw — so a specific card can be pulled up or shown to
// someone without clicking through category selection. Each comma-separated token is one of:
//   - a question number (214): stable, it stays with the card when its wording is improved;
//   - a slot (friendship7 or friendship-7, usfriends4, the36-5): the category's display name and the card's
//     place in it as the deck is laid out today (cardSlot, categories.js), so it moves if cards are added or
//     removed ahead of it in that category;
//   - an older code-key form (date3, friends7, kinks2): the category's key and its place, same caveat.
// A token that doesn't resolve, or names a card this version locks out, is skipped rather than breaking the whole link. Sets state.queryDeckActive
// so autoSaveSession() (session.js) leaves the real saved session alone.
function cardForQueryToken(token) {
  const t = token.trim().toLowerCase();
  if (/^\d+$/.test(t)) return CARDS_BY_ID.get(+t) ?? null;
  const bySlot = CARDS_BY_SLOT.get(t.replace('-', ''));
  if (bySlot) return bySlot;
  const m = t.match(/^([a-z]+)(\d+)$/);
  return m ? (ALL_CARDS.filter(c => c.level === m[1])[+m[2] - 1] ?? null) : null;
}
function applyQueryDeck() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('Q') ?? params.get('q');
  if (!raw) return false;
  const cards = raw.split(',').map(cardForQueryToken).filter(c => c && !lockedOut(c.level));
  if (!cards.length) return false;

  state.queryDeckActive = true;
  state.loggedQuestions.clear();
  state.fullDeck = cards;
  state.drawUnseen = cards.length;
  state.cardLimit = cards.length;
  state.visibleDeck = cards;
  state.currentIndex = -1;
  _nextCardBase();
  return true;
}


// The last card is behind and Intermezzo is on (dev): the pause, until the next hand is drawn.
function showPause() {
  state.currentIndex = state.visibleDeck.length;
  refresh();
}

function _nextCardBase() {
  if (!state.visibleDeck.length) return;
  if (state.currentIndex < state.visibleDeck.length - 1) {
    state.currentIndex++;
    state.reachedIdx = Math.max(state.reachedIdx, state.currentIndex);
    addToLog(state.visibleDeck[state.currentIndex]);
    autoSaveSession();
    refresh();
  } else {
    showPause();
  }
}
function prevCard() {
  if (startCovered) return;   // the opening start card waits for a tap forward
  if (dismissBroughtBack()) return;   // Back from a card brought back from Played or Favourites: the hand's own view
  if (!canGoBack()) return;
  if (lookingBack) { lookBack(); return; }
  /* Three options on screen: Back leaves them (no pick, nothing sits out) and is the card behind them again.
     On the first card of an arc that card lies in the arc before it, and the options wait. */
  if (state.pickerOpen && state.currentIndex >= 0) { closePicker(); refresh(); return; }
  if (state.currentIndex > 0) {
    state.currentIndex--;
    autoSaveSession();
    refresh();
  } else lookBack();
}

// Pure: given the current state, decide what a "next" press should do. No
// DOM reads, no DOM writes, no side effects — so this decision can be
// reasoned about (or tested) on its own, separately from executing it.
function decideNextCardAction() {
  if (state.visibleDeck.length === 0) return { type: 'advance', wasAtEnd: false };  // _nextCardBase() no-ops safely on an empty deck

  // Already past end (sentinel): the press is "Next hand".
  if (state.currentIndex >= state.visibleDeck.length) return { type: 'reshuffle' };

  if (state.pickerOpen) return { type: 'repick' };  // Three others (works in fullscreen too)
  /* Three: each step of the hand not shown yet is offered as three cards (the
     planned one plus two). Steps already reached (after Back) just advance. */
  if (pickMode) {
    const step = state.currentIndex + 1;
    if (step < state.visibleDeck.length && step > state.reachedIdx) return { type: 'pick3', step };
  }

  return { type: 'advance', wasAtEnd: state.currentIndex >= state.visibleDeck.length - 1 };
}

// Everything below is the execution side: run the DOM/side-effect step the
// decision calls for. nextCard() itself is just a dispatcher.

/* One step of a hand drawn the Three way: the options when the selection can
   supply two besides the planned card, otherwise just the planned card. */
function drawStep(step) {
  const options = buildPickOptions(step);
  if (options.length < 2) _nextCardBase();
  else openPicker(options, step);
}

/* Same settings, next hand, drawn straight into its first card. With Three on that first card is offered as
   three like every other step. */
function startNewHand() {
  keepDrawn();
  lookingBack = null;
  initDeck();
  drawFirstCard();
}

/* The first card of a freshly built hand: three options with Three on, else the card itself */
function drawFirstCard() {
  if (pickMode) drawStep(0);
  else _nextCardBase();
}

/* Three others: the options on screen are passed over like the unchosen ones of a pick (offered this hand, they
   sit out the next) and three other cards take their place at the same step. When the selection can't supply
   two other cards the options stay. */
function offerOtherThree() {
  const { step, options } = state.pickOptions;
  const others = buildPickOptions(step, options);
  if (others.length < 2) return;
  options.forEach(c => { state.handOffered.add(c.id); state.sitOut[c.id] = state.handNo + 2; });
  state.visibleDeck[step] = others[0];
  openPicker(others, step);
}

/* The main action (button, card tap, Spotlight's next, ArrowRight, swipe left) ignores a second press for a
   moment: after a draw, so a double tap draws one card, and longer while the pause after the last card arrives (Intermezzo on), so
   "Next hand" is never hit by the tail of a double tap. The one guard, in the one entry. */
const NEXT_GUARD_MS = { draw: 500, pause: 1000 };
let _nextLockedUntil = 0;

function nextCard() {
  if (performance.now() < _nextLockedUntil) return;
  if (uncoverStart()) { _nextLockedUntil = performance.now() + NEXT_GUARD_MS.draw; return; }   // the opening start card lifts, nothing is drawn
  dropBroughtBack();   // Next carries on the hand where it was
  if (lookingBack) { _nextLockedUntil = performance.now() + NEXT_GUARD_MS.draw; lookForward(); return; }
  const action = decideNextCardAction();
  _nextLockedUntil = performance.now() + (action.type === 'advance' && action.wasAtEnd && state.intermezzo ? NEXT_GUARD_MS.pause : NEXT_GUARD_MS.draw);
  switch (action.type) {
    case 'reshuffle':
      startNewHand();
      return;
    case 'repick':
      offerOtherThree();
      return;
    case 'pick3':
      drawStep(action.step);
      return;
    case 'advance':
      if (action.wasAtEnd && !state.intermezzo) { carryOnIntoNextHand(); return; }
      _nextCardBase();
      return;
  }
}

/* Intermezzo off: past the last card of a hand the next hand's first card comes up as a plain next card.
   When that hand has drawn the last unseen card of the selection, the note says so: the next hand starts a
   fresh pass over the same cards. */
function carryOnIntoNextHand() {
  const spent = state.fullDeck.length > 0 && _unseenCount(state.fullDeck) === 0;
  startNewHand();
  if (spent) showNote(`You've drawn all ${state.fullDeck.length} cards. They come round again.`);
}

/* Three, inside the hand. The options for a step are the card the hand
   planned there plus two more drawn the way that step's card would be:
   Arc takes two unseen cards from the selection at the planned card's depth
   (levelDepth), or the nearest depth when fewer exist; Wild takes the next
   two in the leaned draw order. Never a card already in this hand,
   offered earlier in this hand, and unseen cards come first. In Arc the After
   Dark opener rule holds (none as an option on step 1; on step 2 only 1 time
   in 20). If fewer than two unseen cards are left, cards already seen this
   pass fill in (so Three keeps working late in a pass), then the sit-outs from
   last hand; fewer options only when the selection can't supply two others. */
function buildPickOptions(step, replacing = null) {
  const planned = state.visibleDeck[step];
  if (!planned) return [];
  const inHand = new Set(state.visibleDeck.map(c => c.id));
  const seen = _seenSet();
  const all = getFilteredCards();
  const shown = new Set((replacing ?? []).map(c => c.id));   // Three others: the options on screen are not offered again
  const others = all.filter(c => !inHand.has(c.id) && !state.handOffered.has(c.id) && !shown.has(c.id));
  const kept = replacing ? [] : [planned];   // Three others offers three new cards, the planned one included in the old ones
  const need = 3 - kept.length;
  const isArc = state.randomMode === 'arc';
  const isAD = c => SPICY_LEVELS.includes(c.level);
  const noADOpener = isArc && !isAD(planned) && step <= 1 && !(step === 1 && Math.random() < 0.05);
  const d = isArc ? levelDepth(planned.level) : 0;
  /* Tiers, in order: unseen cards, then cards already seen this pass, then the
     sit-outs from last hand (unseen first). Later tiers only top up what the
     earlier ones couldn't supply, so Three keeps working late in a pass. */
  const tiers = [
    others.filter(c => !seen.has(c.id) && !_sittingOut(c)),
    others.filter(c => seen.has(c.id) && !_sittingOut(c)),
    others.filter(c => !seen.has(c.id) && _sittingOut(c)),
    others.filter(c => seen.has(c.id) && _sittingOut(c)),
  ];
  /* Category spread: a pick takes this step's place in its run of five, so an
     option from a category the rest of that run already holds twice would make
     a third. Such options come last within their tier (a third only when the
     tier has nothing else). Seen cards never jump the queue to avoid it. */
  const runStart = Math.floor(step / RUN) * RUN;
  const runLevels = state.visibleDeck.slice(runStart, runStart + RUN)
    .flatMap((c, k) => (c && runStart + k !== step ? [c.level] : []));
  /* Arc: also no option of the same category as the cards either side */
  const sides = isArc
    ? [state.visibleDeck[step - 1], state.visibleDeck[step + 1]].flatMap(c => (c ? [c.level] : []))
    : [];
  const full = c => runLevels.filter(level => level === c.level).length >= RUN_CAP || sides.includes(c.level);
  const picked = [];
  if (isArc) {
    /* Arc is the base: the options sit at the planned
       card's depth, or the nearest depth there is, before anything else;
       a depth with no other category left borrows from the one beside it.
       Within that depth: unseen before seen, then the variety preferences. */
    const pool = tiers.flatMap((tier, ti) => {
      if (noADOpener) {
        const noAD = tier.filter(c => !isAD(c));
        if (noAD.length >= 2) tier = noAD;
      }
      const cand = (ti === 1 || ti === 3) ? shuffle(tier) : orderUnseen(tier, all);
      return cand.map((c, i) => ({ c, ti, i, k: Math.abs(levelDepth(c.level) - d) }));
    }).sort((x, y) => x.k - y.k || x.ti - y.ti || x.i - y.i);
    while (picked.length < need && pool.length) {
      const { k, ti } = pool[0];
      const group = pool.filter(x => x.k === k && x.ti === ti).map(x => x.c);
      const used = new Set([...kept, ...picked].map(c => c.level));
      const near = group.some(c => !used.has(c.level)) ? group : pool.filter(x => x.k <= k + 1 && x.ti === ti).map(x => x.c);
      const card = near.find(c => !used.has(c.level) && !full(c)) ?? group.find(c => !full(c))
        ?? group.find(c => !used.has(c.level)) ?? group[0];
      picked.push(card);
      pool.splice(pool.findIndex(x => x.c === card), 1);
    }
    return shuffle([...kept, ...picked]);
  }
  tiers.forEach((tier, ti) => {
    if (picked.length >= need || !tier.length) return;
    if (noADOpener) {
      const noAD = tier.filter(c => !isAD(c));
      if (noAD.length >= 2) tier = noAD;
    }
    const cand = (ti === 1 || ti === 3) ? shuffle(tier) : orderUnseen(tier, all);
    /* Within the tier, take one card at a time: first one that keeps the
       run of five at two per category and brings a category not yet among the
       options (the planned card's included), then one that only keeps the run
       within the cap, then one that only brings a new category, then the
       first. Freshness still comes first: a later tier is never used while
       this one can supply a card. */
    while (picked.length < need && cand.length) {
      const used = new Set([...kept, ...picked].map(c => c.level));
      let at = cand.findIndex(c => !used.has(c.level) && !full(c));   // the cap first, then variety
      if (at < 0) at = cand.findIndex(c => !full(c));
      if (at < 0) at = cand.findIndex(c => !used.has(c.level));
      picked.push(cand.splice(at < 0 ? 0 : at, 1)[0]);
    }
  });
  return shuffle([...kept, ...picked]);
}

/* The player picks one of the options for `step`. It takes the step in the
   hand. The ones passed over sit out the next hand (drawable again from the
   hand after) and are not logged as seen. `noConsequence` is Three being
   switched off with the options up: the planned card takes the step and the
   others just go back. */
function choosePick(chosen, options, step, noConsequence) {
  if (step == null) step = state.pickOptions ? state.pickOptions.step : state.currentIndex + 1;
  state.visibleDeck[step] = chosen;
  if (!noConsequence) {
    options.forEach(c => {
      state.handOffered.add(c.id);
      if (c.id !== chosen.id) state.sitOut[c.id] = state.handNo + 2;
    });
  }
  state.currentIndex = step;
  state.reachedIdx = Math.max(state.reachedIdx, step);
  closePicker();
  addToLog(chosen);
  autoSaveSession();
  refresh();
}

/* Three: the setting, and the options for a step while they are on the table. */
let pickMode = false;
function openPicker(options, step) {
  state.pickOptions = { options, step, planned: state.visibleDeck[step] };
  state.pickerOpen = true;
  refresh();
}
function closePicker() {
  state.pickerOpen = false;
  state.pickOptions = null;
}
/* Three is a layer on the hand, not a different hand: it never touches the card count or restarts anything.
   On: the very next step is offered as three straight away, when a hand is being played and has a next step.
   Off: with the options up, the card the hand had planned takes the step and the other two go back. */
// `later`: only the cards still to come change (The Deck); by its sign on the card it opens at once.
function setThree(on, { later = false } = {}) {
  if (on === pickMode || FIXED_SEQ_PRESETS.includes(state.activePreset)) return;
  pickMode = on;
  if (on && !later && !lookingBack && state.currentIndex >= 0 && state.currentIndex === state.reachedIdx && state.currentIndex + 1 < state.visibleDeck.length) {
    uncoverStart();
    dropBroughtBack();
    _nextLockedUntil = performance.now() + NEXT_GUARD_MS.draw;
    drawStep(state.currentIndex + 1);
  } else if (!on && state.pickOptions) {
    const { planned, options, step } = state.pickOptions;
    choosePick(planned, options, step, true);
  } else refresh();
}
