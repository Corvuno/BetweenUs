// ── UI ───────────────────────────────────────────────────────────────────────
// DOM event wiring and app bootstrap. This is the file that actually runs at
// load time: the boot sequence that draws the opening hand, the two
// structural IIFEs that build the tray/drawer chrome and the Play/Explore
// controller, and the event listeners that don't belong to one specific
// domain file. Loads last, after every function it wires up. Executes top-
// to-bottom, so the boot logic is load-order-sensitive (the double init
// sequence, the final default-selection draw).

// Each chapter's category buttons are built from CATEGORIES in categories.js (the
// category's own .chapter field says where it goes), into that chapter's panel
// in the sheet. Runs first, before anything else in this file (or any file that
// loads after it) can touch a .toggle-btn expecting it to already exist. Order
// within a chapter follows CATEGORIES' key order. Categories with no chapter
// (Colbert, The 36, Magical, Abyss, Backup, Meta) have no button in the sheet.
(function renderChapterPanels(){
  document.querySelectorAll('.chapter-panel[data-chapter]').forEach(panel => {
    const ch = panel.dataset.chapter;
    let html = '';
    Object.keys(CATEGORIES).forEach(id => {
      const cat = CATEGORIES[id];
      if (cat.chapter !== ch) return;
      const desc = (typeof CATEGORY_DESCRIPTIONS !== 'undefined' && CATEGORY_DESCRIPTIONS[id]) || '';
      html += `<button type="button" class="toggle-btn" data-level="${id}" data-chapter="${ch}" style="--c:${levelColor(id)}"><span class="cat-name"><span class="pick-word" data-w="${esc(cat.label)}">${esc(cat.label)}</span></span><span class="cat-line">${esc(desc)}</span></button>`;
    });
    panel.innerHTML = html;
  });
})();

// ── INIT ──────────────────────────────────────────────────────────────────────
if (MASTER_SAFE || WORKPLACE_MODE) {
  state.safeMode = true;
  document.getElementById('afterDarkToggle').style.display  = 'none';
  SAFE_BLOCKED_LEVELS.forEach(l => {
    const btn = document.querySelector(`.toggle-btn[data-level="${l}"]`);
    if (btn) btn.style.display = 'none';
  });
}

// Backup is a dev-only overflow category — hidden unless SHOW_BACKUP is set
if (!window.SHOW_BACKUP) {
  const bb = document.querySelector('.toggle-btn[data-level="backup"]');
  if (bb) { bb.style.display = 'none'; bb.classList.add('hard-locked'); }
}

if (WORKPLACE_MODE) {
  state.safeMode = true;
  applyPreset('work');
} else {
  state.safeMode = false;
  applyPreset('open');
}
// SPICE_MODE: add adult categories to the active set by default
if (SPICE_MODE && !MASTER_SAFE && !WORKPLACE_MODE) {
  state.safeMode = false;
  applyToggleUI();
  /* the ✦ glyph button reflects spiceMode when its own setup runs, just below */
  state.spiceMode = true;
}
document.querySelectorAll('.mode-btn').forEach(b =>
  b.classList.toggle('active', b.dataset.mode === state.activePreset)
);
initDeck();

if (DEFAULT_COLLAPSED) {
  state.categoriesCollapsed = true;
  document.getElementById('toggles')?.classList.add('collapsed');
  const ca = document.getElementById('catArrow');
  if (ca) ca.textContent = '▶';
}

loadFavourites();

// ── EVENT LISTENERS ───────────────────────────────────────────────────────────


// Card limit — #limitBtnsDrawer is the only card-count picker in the app.
function selectCardLimit(limitAttr) {
  state.cardLimit = limitAttr === 'all' ? null : parseInt(limitAttr);
  syncLimitButtons();
  applyLimit();
}
const limitBtnsDrawer = document.getElementById('limitBtnsDrawer');
if (limitBtnsDrawer) limitBtnsDrawer.addEventListener('click', e => {
  const btn = e.target.closest('.limit-btn');
  if (!btn) return;
  selectCardLimit(btn.dataset.limit);
  hintRetire('cards');
});

// Draw controls
document.getElementById('drawMoreBtn').addEventListener('click', drawMore);
// The main button: the next card, Three's other options, and at the end of a hand ("Next hand") the next hand.
document.getElementById('btn-next').addEventListener('click', nextCard);

// Card star
document.getElementById('cardStar').addEventListener('click', e => {
  e.stopPropagation();
  toggleFavourite();
});

// Normal mode: tap the card to advance. The touch handler below owns every
// swipe gesture and calls preventDefault() when it acts, so the browser
// never synthesizes a click after a swipe — this handler only ever sees
// genuine taps and needs no "was that just a swipe?" flag to guard against.
//
// Mouse only: dragging to select the question text (card-question is the
// one part of the card with user-select re-enabled — see styles.css) also
// ends in a click on mouseup, same as a tap does. Distinguish them by
// actual pointer movement rather than by reading the selection in the
// click handler — selection state isn't reliably settled by the time
// click fires (e.g. the first click of a double-click-to-select-a-word
// hasn't selected anything yet), but "did the mouse move" always has.
let cardMouseDownAt = null;
document.getElementById('card').addEventListener('mousedown', e => {
  cardMouseDownAt = { x: e.clientX, y: e.clientY };
});
document.getElementById('card').addEventListener('click', e => {
  if (state.partyMode) return;
  if (e.target.closest('#cardStar, .hd-star')) return;
  if (cardMouseDownAt) {
    const dragged = Math.abs(e.clientX - cardMouseDownAt.x) > 6 || Math.abs(e.clientY - cardMouseDownAt.y) > 6;
    cardMouseDownAt = null;
    if (dragged) return; // was a drag-select, not a tap
  }
  if (window.getSelection && String(window.getSelection()).length > 0) return;
  if (atEnd()) { flipHandSide(); return; }   // a tap on the card at the end of a hand turns it over, either way (the button is Next hand)
  nextCard();
  updateDeckInfo();
});

// What a finished touch on the card means: a swipe that is mostly sideways moves through the hand (left =
// next, right = back) once it passes the point, a quarter of the card's width, or is a quick flick past 50px
// (under 400ms). Anything else, downward drags and long diagonals included, does nothing.
const SWIPE_POINT_SHARE = .25;
const SWIPE_FLICK = { ms: 400, px: 50 };
function swipeAction(dx, dy, ms, width) {
  if (Math.abs(dx) <= Math.abs(dy)) return null;
  const past = Math.abs(dx) >= width * SWIPE_POINT_SHARE || (ms < SWIPE_FLICK.ms && Math.abs(dx) > SWIPE_FLICK.px);
  if (!past) return null;
  return dx < 0 ? 'next' : 'prev';
}

// Where the card sits while the finger is dragged dx sideways: it gives a little, never travels. The whole drag is
// resistance, so the card leans at most 6% of its width toward the swipe (about 21px on a phone card, in the
// family of the change's own 8/178 rise) and is at about four fifths of that when the swipe reaches the point.
// When the swipe would do nothing it gives half as much.
const DRAG_START_PX = 8;
const DRAG_LEAN_SHARE = .06;
const DRAG_RETURN_MS = 260;
function dragOffset(dx, width, goes) {
  const limit = width * DRAG_LEAN_SHARE * (goes ? 1 : .5);
  const dist = Math.abs(dx);
  return Math.sign(dx) * dist * limit / (dist + limit);
}

// Card touch gestures: one handler owns all of them. The card follows the finger sideways on its wrapper
// (.card-area, never #card, so the card's own animations are untouched); released, the small lean eases back to
// zero in the same moment a swipe past the point does Next or Back, or alone when it was let go early.
// Registered non-passive so it can call preventDefault() and suppress the synthetic click a touch leaves
// behind after a drag. Under reduced motion the card stays still and the same release rules apply. The opening
// card, before the hand has begun, takes no swipe at all: it neither moves nor draws, only a tap or Next card opens it.
const cardEl = document.getElementById('card');
const cardArea = cardEl.parentElement;
const dragEase = getComputedStyle(document.documentElement).getPropertyValue('--ease-move').trim();
let cardTouch = null;   // { x, y, t, mode: 'wait' | 'drag' | 'vertical', offset }

// The card's wrapper goes back to its place: eased from where the finger left it.
function letCardGo(from) {
  cardArea.style.transform = '';
  if (from) cardArea.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(0)' }], { duration: DRAG_RETURN_MS, easing: dragEase });
}

// A touch becomes a drag once it has moved more than 8px, and a sideways one only if it moved more sideways than up or down.
function dragMode(dx, dy) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) <= DRAG_START_PX) return 'wait';
  return Math.abs(dx) > Math.abs(dy) ? 'drag' : 'vertical';
}

cardEl.addEventListener('touchstart', e => {
  cardArea.getAnimations().forEach(a => a.cancel());
  if (e.touches.length > 1) { letCardGo(cardTouch?.offset); cardTouch = null; return; }   // a second finger ends the drag, as an early release
  cardTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), mode: 'wait', offset: 0 };
}, { passive: true });

cardEl.addEventListener('touchmove', e => {
  if (cardTouch?.mode === 'vertical' || !cardTouch) return;
  const dx = e.touches[0].clientX - cardTouch.x, dy = e.touches[0].clientY - cardTouch.y;
  if (cardTouch.mode === 'wait') cardTouch.mode = dragMode(dx, dy);
  if (cardTouch.mode !== 'drag') return;
  if (e.cancelable) e.preventDefault();
  if (prefersReducedMotion.matches || !handBegun()) return;   // the opening card does not move: it opens by a tap or Next card
  cardTouch.offset = dragOffset(dx, cardEl.offsetWidth, dx < 0 || canGoBack());
  cardArea.style.transform = `translateX(${cardTouch.offset}px)`;
}, { passive: false });

cardEl.addEventListener('touchend', e => {
  if (!cardTouch) return;
  const { x, y, t, mode, offset } = cardTouch;
  cardTouch = null;
  const action = mode === 'vertical' || !handBegun() ? null : swipeAction(e.changedTouches[0].clientX - x, e.changedTouches[0].clientY - y, Date.now() - t, cardEl.offsetWidth);
  letCardGo(offset);
  if (mode === 'wait' && !action) return;   // a tap: the click draws
  e.preventDefault();
  if (action) action === 'next' ? nextCard() : prevCard();
}, { passive: false });

cardEl.addEventListener('touchcancel', () => { letCardGo(cardTouch?.offset); cardTouch = null; });

// ── Spotlight brightens once ── PROVISIONAL, for testing. When the third card
// of a session is drawn, the Spotlight button (symbol + word) brightens to near
// white for about a second, once per device ever. Tune or remove here only.
function spotlightBrightenOnce() {
  const KEY = 'bu.spotBrightened';
  try {
    if (localStorage.getItem(KEY)) return;
    localStorage.setItem(KEY, '1');
  } catch { return; }   // storage blocked: skip it rather than brighten on every visit
  replayClass(document.getElementById('btnParty'), 'spot-bright', 1050);
}

// ── Ways to play ── Spotlight's place before the first card: the same sheet as Menu > Ways to play.
document.getElementById('btnWays')?.addEventListener('click', e => {
  hintRetire('waysWord');
  openDrawer('helpDrawer', e.currentTarget);
});

// ── Fullscreen party ──
(function(){
  const btn = document.getElementById('btnParty');
  if (btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      hintRetire('spotlight');
      state.partyMode = true;
      document.getElementById('partyOverlay').classList.add('open');
      enterRealFullscreen();
      movePickerToScreen();   // Three options up: they move along into Spotlight
      if (broughtBack) {
        updatePartyDisplay(broughtBack);   // a card brought back from Played or Favourites is the one on screen
      } else if (state.currentIndex >= 0 && state.visibleDeck[state.currentIndex]) {
        updatePartyDisplay(state.visibleDeck[state.currentIndex]);
      } else if (state.handSide) {
        renderHandSide(false);   // the hand has ended: fullscreen shows the same side the card is on
      }
    });
  }

  const newOv = document.getElementById('partyOverlay');

  // Exit button — stop propagation so overlay listener doesn't also fire
  const exitBtn = newOv.querySelector('#partyExit');
  if (exitBtn) exitBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    exitParty();
  });

  // Three and Twist — the same settings as The Deck's Three and the Menu's Twist
  newOv.querySelector('#partyPick')?.addEventListener('click', e => { e.stopPropagation(); document.getElementById('pickToggle').click(); });
  newOv.querySelector('#partyBtnTwist')?.addEventListener('click', e => { e.stopPropagation(); toggleTwist(); });

  // The computer's top right: Three and Twist, the same two settings, and Back, what a swipe right and the left arrow do
  document.getElementById('btnPick')?.addEventListener('click', () => document.getElementById('pickToggle').click());
  document.getElementById('btnTwist')?.addEventListener('click', toggleTwist);
  document.getElementById('btn-prev')?.addEventListener('click', () => { prevCard(); updateDeckInfo(); });

  // Next/prev — chrome buttons forward to the same nav the tap zones use
  const partyNextBtn = newOv.querySelector('#partyNext');
  if (partyNextBtn) partyNextBtn.addEventListener('click', e => {
    e.stopPropagation();
    nextCard(); updateDeckInfo(); updateDrawMore();
  });
  const partyPrevBtn = newOv.querySelector('#partyPrevBtn');
  if (partyPrevBtn) partyPrevBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (partyPrevBtn.disabled) return;
    prevCard(); updateDeckInfo();
  });

  // Star — same handler as the main star
  const partyStarBtn = newOv.querySelector('#partyStar');
  if (partyStarBtn) partyStarBtn.addEventListener('click', e => {
    e.stopPropagation();
    toggleFavourite();
  });

  // Touch: single handler, always prevents click so mobile never double-fires
  let ptsx = 0, ptsy = 0, partyBusy = false;
  const partyThrottle = (fn) => {
    if (partyBusy) return;
    partyBusy = true;
    fn();
    setTimeout(() => { partyBusy = false; }, 350);
  };

  // A tap on the card: Back on its left zone, the card turning over at the end of a hand, otherwise the next card (outside the card: nothing)
  const partyTap = target => {
    if (!target.closest('.party-card')) return;
    if (target.closest('.party-zone-prev')) partyThrottle(() => { prevCard();  updateDeckInfo(); });
    else if (atEnd())                        partyThrottle(flipHandSide);
    else                                     partyThrottle(() => { nextCard();  updateDeckInfo(); updateDrawMore(); });
  };

  newOv.addEventListener('touchstart', e => {
    ptsx = e.touches[0].clientX;
    ptsy = e.touches[0].clientY;
  }, { passive: true });

  /* movement of the finger since touchstart, as the (possibly turned) content sees it */
  const touchDelta = e => contentDelta(e.changedTouches[0].clientX - ptsx, e.changedTouches[0].clientY - ptsy, newOv.dataset.turn);

  newOv.addEventListener('touchend', e => {
    if (e.target.closest('.party-chrome, .party-picker, .party-orient, .hd-star')) return;
    /* scrolling the hand's list is not a tap or a swipe of the card */
    if (e.target.closest('.hd-list')) {
      const [sdx, sdy] = touchDelta(e);
      if (Math.abs(sdy) > 10 && Math.abs(sdy) >= Math.abs(sdx)) return;
    }
    e.preventDefault(); // suppresses subsequent click event on mobile
    const [dx, dy] = touchDelta(e);
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      // swipe left = next, swipe right = prev
      if (dx < 0) partyThrottle(() => { nextCard();  updateDeckInfo(); updateDrawMore(); });
      else         partyThrottle(() => { prevCard();  updateDeckInfo(); });
    } else {
      partyTap(e.target);
    }
  }, { passive: false });

  // Click — desktop only (mobile click is suppressed by touchend's preventDefault above)
  newOv.addEventListener('click', function(e) {
    e.stopPropagation(); // prevent document-level handler from also firing
    if (e.target.closest('.party-chrome, .party-picker, .party-orient, .hd-star')) return;
    partyTap(e.target);
  });
})();

// ── Spotlight turned sideways ── For a phone whose screen is locked upright, Spotlight
// can turn its whole content a quarter (data-turn on the overlay: "cw" = turned
// clockwise, for a phone held with its top to the left; "ccw" = the other way). The turned frame is sized like a real
// sideways screen, and the sideways layout is the `.orient-landscape` class, which is
// also what a real sideways screen gets (the browser turns that one itself, no extra turn).
// Who turns it: tilt readings where the browser gives them freely (no word shown then),
// otherwise the word on the right edge ("Sideways" / "Upright").
const SETTLE_MS = 800;   // a tilt must hold this long, so a browser that turns the screen itself gets there first
const LOCK_MS = 2000;   // on a phone known to turn its own screen: how long "on its side while the screen stays upright" must hold
                        // before we believe the rotation lock is on now
const ROTATES_KEY = 'bu-screen-rotates';

/** Which way is up, in the screen's plane, from the beta/gamma tilt (degrees):
 *  how the content must turn so its top points up: 'cw' when the phone's top is to the left,
 *  'ccw' when it is to the right; null while clearly upright; otherwise `current`
 *  (flat on a table, upside down, or between: the hysteresis). */
function turnFromTilt(beta, gamma, current) {
  const rad = Math.PI / 180;
  const x = -Math.cos(beta * rad) * Math.sin(gamma * rad);
  const y = Math.sin(beta * rad);
  if (Math.hypot(x, y) < 0.5) return current;
  const off = Math.abs(Math.atan2(x, y)) / rad;   // 0 = upright, 90 = on its side
  if (off < 30) return null;
  if (off > 60 && off < 120) return x > 0 ? 'cw' : 'ccw';
  return current;
}

/** True once this phone has been seen turning its own screen (rotation lock off). */
function readScreenRotates() {
  try { return localStorage.getItem(ROTATES_KEY) === '1'; } catch { return false; }
}
function writeScreenRotates(rotates) {
  try { localStorage.setItem(ROTATES_KEY, rotates ? '1' : '0'); } catch { /* private mode: only this visit remembers */ }
}

/** A movement on the screen (dx, dy) seen from inside the turned Spotlight content. */
function contentDelta(dx, dy, turn) {
  if (turn === 'ccw') return [-dy, dx];
  if (turn === 'cw') return [dy, -dx];
  return [dx, dy];
}

(function(){
  const orient = document.getElementById('partyOrient');
  if (!orient) return;
  const overlay = document.getElementById('partyOverlay');
  const btn = document.getElementById('partyOrientBtn');
  const realLandscape = matchMedia('(orientation: landscape)');
  const phoneLandscape = matchMedia('(orientation: landscape) and (max-height: 500px)');   // the app's phone-landscape rule, as in styles.css
  let turn = null, wanted = null, settleTimer = 0, screenRotates = readScreenRotates();

  function setTurn(next) {
    turn = realLandscape.matches ? null : next;   // a screen the browser turned needs no extra turn
    if (realLandscape.matches) {
      clearTimeout(settleTimer);
      wanted = null;
      if (phoneLandscape.matches && !screenRotates) { screenRotates = true; writeScreenRotates(true); }
    }
    overlay.classList.toggle('orient-landscape', realLandscape.matches || turn !== null);
    if (turn) overlay.dataset.turn = turn; else delete overlay.dataset.turn;
    orient.dataset.land = turn ? '1' : '0';
    btn?.setAttribute('aria-pressed', String(turn !== null));
    // the layout changed under the options: keep them clear of the bottom row
    if (state.pickerOpen && state.partyMode) fitPartyPicker();
  }
  if (btn) btn.addEventListener('click', e => {
    e.stopPropagation();
    setTurn(turn ? null : 'cw');   // the common way: phone turned counter-clockwise, so the content turns clockwise
  });
  const syncToDevice = () => setTurn(turn);
  syncToDevice();
  window.addEventListener('resize', syncToDevice);
  window.addEventListener('orientationchange', syncToDevice);
  realLandscape.addEventListener('change', syncToDevice);

  // iPhone only gives tilt after a permission popup: none is asked, the word stays.
  // Chrome has the same method too, but gives tilt without a popup while its sensor permission is granted.
  const hasPermissionApi = typeof DeviceOrientationEvent !== 'undefined'
    && 'requestPermission' in DeviceOrientationEvent;
  let sensorsGranted = false;
  if (hasPermissionApi) {
    navigator.permissions?.query({ name: /** @type {PermissionName} */ ('accelerometer') }).then(status => {
      const sync = () => { sensorsGranted = status.state === 'granted'; listenToTilt(); };
      status.addEventListener('change', sync);
      sync();
    }).catch(() => {});   // Safari has no such permission: the popup route stays the only one
  }
  let readingsProven = false;
  function onTilt(e) {
    if (e.beta == null || e.gamma == null) return;
    if (!readingsProven) {
      readingsProven = true;
      overlay.classList.add('auto-turn');   // this device sends readings: the word is not needed
    }
    if (realLandscape.matches || isPCLayout()) return;
    const next = turnFromTilt(e.beta, e.gamma, turn);
    if (next === turn) { clearTimeout(settleTimer); wanted = turn; return; }
    if (next === wanted) return;
    wanted = next;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => settle(next), screenRotates ? LOCK_MS : SETTLE_MS);
  }
  // A tilt that held while the screen stayed upright. On a phone that turns its own screen
  // that can only mean the rotation lock is on now, so own turning is allowed again.
  function settle(next) {
    if (realLandscape.matches) return;
    if (next && screenRotates) { screenRotates = false; writeScreenRotates(false); }
    setTurn(next);
  }

  // Tilt is only listened to while Spotlight is open; leaving it always returns to upright.
  function listenToTilt() {
    if (overlay.classList.contains('open') && (!hasPermissionApi || sensorsGranted)) {
      window.addEventListener('deviceorientation', onTilt);
      return;
    }
    window.removeEventListener('deviceorientation', onTilt);
    if (overlay.classList.contains('open')) return;
    clearTimeout(settleTimer);
    wanted = null;
    if (turn) setTurn(null);
  }
  new MutationObserver(listenToTilt).observe(overlay, { attributes: true, attributeFilter: ['class'] });
})();


// ── Keyboard ──
document.addEventListener('keydown',e=>{
  if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;   // don't hijack typing
  if(document.querySelector('[id$="Drawer"].open')){
    if(e.key==='Escape') closeAllDrawers();
    return;                                                               // drawers own the keys
  }
  if(document.getElementById('cat-area')?.classList.contains('sheet-open')){
    if(e.key==='Escape' && typeof closeCats==='function') closeCats();
    return;
  }
  if(state.partyMode){
    if(e.key==='Escape')     exitParty();
    if(e.key==='ArrowRight') { nextCard(); updateDeckInfo(); updateDrawMore(); }
    if(e.key==='ArrowLeft')  { prevCard(); updateDeckInfo(); }
    if(e.key==='t'||e.key==='T') toggleTwist();
    if(e.key==='3') document.getElementById('pickToggle').click();
  } else {
    if(e.key==='ArrowRight') { nextCard(); updateDeckInfo(); }
    if(e.key==='ArrowLeft')  { prevCard(); updateDeckInfo(); }
    if(e.key==='3') document.getElementById('pickToggle').click();
  }
});


// ── INIT ──
// Apply initial shuffle display
updateShuffleDisplay();

// Apply After Dark state
document.getElementById('afterDarkToggle').classList.toggle('on',!state.safeMode);

updateTimeOfDayHeading();

// Animate UI in
setTimeout(()=>document.getElementById('card-wrap').classList.add('in'),60);
setTimeout(()=>document.getElementById('hdr').classList.add('in'),200);
setTimeout(()=>document.getElementById('preset-outer').classList.add('in'),260);
setTimeout(()=>document.getElementById('cat-area').classList.add('in'),320);
setTimeout(()=>document.getElementById('controls-wrap').classList.add('in'),380);

// Set initial category label state

(function(){
  const wrap=document.getElementById('toggles-wrap');
  const lbl=document.getElementById('catLabel');
  const arrow=document.getElementById('catArrow');
  if(DEFAULT_COLLAPSED){
    if(wrap) wrap.classList.remove('open');
    if(arrow) arrow.textContent='▶';
    if(lbl) lbl.classList.remove('open');
  } else {
    if(wrap) wrap.classList.add('open');
    if(arrow) arrow.textContent='▼';
    if(lbl) lbl.classList.add('open');
  }
})();

// Initialise card-level visibility
(function(){
  const lv=document.getElementById('card-level');
  if(lv) setTimeout(()=>lv.classList.add('in'),400);
  const qEl=document.getElementById('card-question');
  if(qEl) setTimeout(()=>qEl.classList.add('in'),400);
})();

// ── Save ── Spotlight's place at the end of a hand (styles.css body.showing-hand-summary). A plain tap; the
// next hand is Next Card itself (in hold-mode).
document.getElementById('btnSave')?.addEventListener('click', () => {
  hintRetire('save');
  saveSessionFiles();
});

// ── Spice glyph buttons (one inline on the After Dark chapter in Play,
//    one inline on the After Dark drawer in Explore) — same state, kept in sync ──
(function(){
  const btns = [...document.querySelectorAll('.spice-glyph')];
  if (!btns.length) return;
  const update = () => btns.forEach(b => b.classList.toggle('on', state.spiceMode));
  window.syncSpiceGlyph = update;
  update();
  btns.forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();   // sits inside the After Dark chapter/bucket row — must not also toggle it
    state.spiceMode = !state.spiceMode;
    update();
    initDeck();
  }));
})();

// Fullscreen end-of-draw continue is handled by the shared end-gate above
// (bound to #partyOverlay too).

// ═══════════════════════════════════════════════════════════
// SPICE_AVAILABLE — hide spice glyph if configured off
// ═══════════════════════════════════════════════════════════

(function() {
  if (!window.SPICE_AVAILABLE) {
    const sg = document.getElementById('spiceGlyphBtn');
    if (sg) sg.classList.add('spice-hidden');
  }
})();


// ═══════════════════════════════════════════════════════════
// PICK-3 MODE — draw 3 cards, choose one, discard the others
// ═══════════════════════════════════════════════════════════

let pickMode = false;

/* Three on or off: the flag, the setting's lit state in The Deck, and everything that mirrors it */
function setPickMode(on) {
  pickMode = on;
  const toggle = document.getElementById('pickToggle');
  toggle?.classList.toggle('on', on);
  toggle?.querySelectorAll('.three-opt').forEach(opt => opt.classList.toggle('active', /** @type {HTMLElement} */ (opt).dataset.pick === (on ? 'on' : 'off')));
  updateDrawMore();
  renderShell();
}


(function(){
  const toggle = document.getElementById('pickToggle');
  if (!toggle) return;

  /* Three is a layer on the hand, not a different hand: it never touches the
     card count or restarts anything. On: the very next card is three options
     (when there is a next step). Off: the next card is the step's single
     planned card; with the options on screen, the planned card takes the step
     now and the other two go back (no pick, so nothing sits out). */
  toggle.addEventListener('click', e => {
    // a tap on Off or On sets it; a click on the setting as a whole (key 3, the fixed-set switch-off) flips it
    const chosen = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-pick]'))?.dataset.pick;
    const on = chosen ? chosen === 'on' : !pickMode;
    if (on === pickMode) return;
    setPickMode(on);
    hintRetire('three');

    if (pickMode) {
      // Turning this on IS the draw — show the next step's three straight
      // away (only from the front of a begun hand, and only if there is a next step).
      // At the start screen it only sets Three: Select deck or Draw starts the hand with three.
      // The draw is never swallowed: not by the start card lying over a hand carried on from the last visit
      // (it lifts here, as part of this draw), nor by Next's guard against double taps (the tap was on Three).
      if (state.currentIndex >= 0 && state.currentIndex === state.reachedIdx && state.currentIndex + 1 < state.visibleDeck.length) {
        uncoverStartBack();
        _nextLockedUntil = 0;
        nextCard();
      }
      updateDeckInfo();
    } else if (state.pickerOpen && state.pickOptions) {
      const o = state.pickOptions;
      choosePick(o.planned, o.options, o.step, true);
      updateDeckInfo();
    } else {
      closePicker();
    }
  });
})();

// ── Category card counts in the grid ──

updateCatCounts();

// Initial "What kind of …?" heading
updateTimeOfDayHeading();


// ── Category grid: make it obvious that it scrolls ──
(function(){
  const wrap = document.getElementById('toggles-wrap');
  if (!wrap) return;
  /* class-only and inserted once: an id here could never be unique if this ever
     ran twice, and nothing looks the element up by id anyway */
  if (!wrap.querySelector(':scope > .grid-fade'))
    wrap.insertAdjacentHTML('beforeend', '<div class="grid-fade"></div>');
  function upd(){
    const scrollable = wrap.scrollHeight > wrap.clientHeight + 4;
    const atBottom   = wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 6;
    wrap.classList.toggle('can-scroll', scrollable && !atBottom);
  }
  window.updateGridScrollHint = upd;
  wrap.addEventListener('scroll', upd, { passive: true });
  window.addEventListener('resize', upd);
  new MutationObserver(upd).observe(wrap, { childList: true, subtree: true, attributes: true });
  const mb = document.getElementById('modeBar');
  if (mb) mb.addEventListener('click', () => setTimeout(() => { wrap.scrollTop = 0; upd(); }, 60));
  upd();
})();

// ── Keep the screen awake during fullscreen play ──
(function(){
  let lock = null;
  async function acquire(){ try { if ('wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); } catch { /* refused (tab hidden, battery saver): the screen may dim */ } }
  function release(){ try { lock && lock.release(); } catch { /* already released */ } lock = null; }
  const ov = document.getElementById('partyOverlay');
  if (!ov) return;
  new MutationObserver(() => { ov.classList.contains('open') ? acquire() : release(); })
    .observe(ov, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ov.classList.contains('open')) acquire();
  });
})();

// Apply category colors to initial state

applyToggleUI();

/* How long a fold in The Deck takes: a fixed start plus a share of the distance it travels, so a tall group takes longer
   than a short one at about the same speed; capped so the tallest stays quick. Closing is a little faster than opening. */
const FOLD_BASE_MS = 170, FOLD_MS_PER_PX = 0.55, FOLD_MAX_MS = 560, FOLD_CLOSE = 0.8;
const foldMs = (px, opening) => Math.round(Math.min(FOLD_MAX_MS, FOLD_BASE_MS + px * FOLD_MS_PER_PX) * (opening ? 1 : FOLD_CLOSE));

/* ═════════ APP SHELL WIRING — trays, drawers, presets, the lean ═════════ */
(function(){
  const $=id=>document.getElementById(id);

  /* ── slide a fold open/closed by animating max-height against its real,
     measured content height — never a guessed constant. A guessed max
     that's much bigger than the real content makes opening look near-
     instant (the content reaches full height long before the transition's
     nominal duration is up) while closing, which always travels the real
     distance, reads as the properly-paced one — that mismatch makes
     open/close feel asymmetric.
     Once fully open the cap is released to "none" so anything that grows
     inside the fold afterward (a bucket expanding inside Explore, say)
     isn't clipped by a stale measurement; closing re-measures the real
     height first so it always starts the animation from where the box
     actually is, not from "none". ── */
  function slideFold(el, opening, ms){
    if (!el) return;
    el.style.transition = 'none';
    if (opening) {
      el.style.maxHeight = el.getBoundingClientRect().height + 'px';
    } else {
      el.style.maxHeight = 'none';
      el.style.maxHeight = el.scrollHeight + 'px';   // re-measure, then snap the start point to it
    }
    el.offsetHeight; // force layout so the jump above doesn't itself animate
    // the inline transition replaces the stylesheet's, so it keeps the panel's colour ease (instant under reduced motion)
    const colourEase = matchMedia('(prefers-reduced-motion:reduce)').matches ? '' : ', background var(--ch-ease), border-color var(--ch-ease)';
    el.style.transition = `max-height ${ms ?? 260}ms var(--ease-out)${colourEase}`;
    requestAnimationFrame(() => {
      el.style.maxHeight = opening ? el.scrollHeight + 'px' : '0px';
    });
    if (opening) {
      const onEnd = e => {
        if (e.target !== el || e.propertyName !== 'max-height') return;
        el.removeEventListener('transitionend', onEnd);
        el.style.maxHeight = 'none';
      };
      el.addEventListener('transitionend', onEnd);
    }
  }
  window.slideFold = slideFold;   // used from the separate Play/Explore wiring IIFE below

  /* ── lock the page's own scroll behind any open sheet/drawer ──
     Every sheet/drawer is position:fixed, but the page underneath it was
     never actually stopped from scrolling — a touch that landed on the
     sliver of body still reachable around/behind the overlay (or a mouse
     wheel over it on desktop) scrolled the page invisibly, so closing
     often landed somewhere the player never scrolled to on purpose. Pins
     the body in place at its exact current scroll position while anything
     is open, and restores that exact position on close, instead of
     leaving the page free to drift underneath. A count guards nested opens
     (e.g. opening Categories from inside the menu drawer, which closes
     the menu drawer first — two calls in a row, only the outer one should
     actually restore scroll). */
  let _scrollLockY = 0, _scrollLockDepth = 0;
  function lockBodyScroll(){
    if (_scrollLockDepth++ > 0) return;
    _scrollLockY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${_scrollLockY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
  }
  function unlockBodyScroll(){
    if (_scrollLockDepth === 0) return;
    if (--_scrollLockDepth > 0) return;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    window.scrollTo(0, _scrollLockY);
  }
  window.lockBodyScroll = lockBodyScroll;
  window.unlockBodyScroll = unlockBodyScroll;

  /* ── re-home existing controls into trays ── */
  /* modes live in the categories drawer as presets — always visible under a
     plain "Start from" label, the same section-heading language
     Chapters/Tune/Round use. No collapse/toggle: a collapsed row read as
     inert text, not something to tap. */
  const presetHost=document.createElement('div');
  presetHost.className='preset-host open';
  presetHost.innerHTML='<div class="sect-lbl"><span>Start from</span></div>';
  presetHost.appendChild($('preset-outer'));
  /* A picked word turns bold, which is wider; without room kept for that, a row rewraps or its
     neighbours slide when another is picked. Each word keeps its bold width (styles.css, .pick-word);
     the categories get theirs in their markup above. */
  [...presetHost.querySelectorAll('.mode-btn'),...document.querySelectorAll('.cat-area :is(.mode-btn,.shuffle-toggle-opt,.limit-btn,.three-opt)')].forEach(b=>{
    const w=b.textContent.trim(), s=document.createElement('span');
    s.className='pick-word'; s.dataset.w=w; s.textContent=w; b.replaceChildren(s);
  });
  /* each preset's count: the cards in the categories it switches on, after its name on a dotted leader */
  const cardsIn = {};
  ALL_CARDS.forEach(c => { cardsIn[c.level] = (cardsIn[c.level] || 0) + 1; });
  /** @type {NodeListOf<HTMLElement>} */ (presetHost.querySelectorAll('.mode-btn[data-mode]')).forEach(b=>{
    const preset=PRESETS[b.dataset.mode]; if(!preset) return;
    const leader=document.createElement('span'), count=document.createElement('span');
    leader.className='mode-ld'; count.className='mode-ct';
    count.textContent=String(preset.on.filter(l=>DECK_LEVELS.has(l)).reduce((n,l)=>n+(cardsIn[l]||0),0));
    b.append(leader,count);
  });
  /* Colbert and The 36 are built like a category: a name, then its line */
  /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.fixed-seq-btn')).forEach(b=>{
    const name=document.createElement('span'), line=document.createElement('span');
    name.className='cat-name'; name.append(...b.childNodes);
    line.className='cat-line'; line.textContent=CATEGORY_DESCRIPTIONS[b.dataset.mode==='aronmode'?'aron':'colbert'];
    b.append(name,line);
  });
  const topbar=document.querySelector('.cat-area .cat-topbar');
  topbar.before(presetHost);            /* presets first … */
  presetHost.after(topbar);             /* … then After Dark · All · None */
  const openRow=$('tokCats');
  const dc=$('deckCount'); dc.style.display='none'; openRow.appendChild(dc);

  /* ── category sheet ── */
  const catArea=document.getElementById('cat-area'), scrim=$('catScrim'),
        togglesWrap=$('toggles-wrap'), catLabel=$('catLabel');
  /* .app is a stacking context (z-index:1); the body-level scrim was painting OVER
     the drawer and eating its taps. Re-home both to <body>: scrim below, drawer above. */
  document.body.appendChild(scrim);
  document.body.appendChild(catArea);
  /* Things that must wait for the sheet to be fully gone (the start-card logo
     animation) register with afterCatsClosed(); they run on the sheet's own
     transitionend, with a timeout as a safety net. */
  let catsClosing=false; const closeWaiters=[];
  function catsBusy(){ return catArea.classList.contains('sheet-open') || catsClosing; }
  function flushCloseWaiters(){ catsClosing=false; if(catArea.classList.contains('sheet-open')) { return; } closeWaiters.splice(0).forEach(fn=>fn()); }
  window.afterCatsClosed=function(fn){ if(catsBusy()) { closeWaiters.push(fn); } else { fn(); } };
  window.catsBusy=catsBusy;
  /* On a wide window with a mouse The Deck is a panel docked beside the card (styles.css, "THE DECK AS
     A PANEL"): no scrim, and the main screen makes room while it is open. `dockedQuery` is in selection.js. */
  const syncDock=()=>{
    const docked=dockedQuery.matches;
    document.documentElement.classList.toggle('deck-docked',docked);
    catArea.setAttribute('aria-modal',String(!docked));
  };
  dockedQuery.addEventListener('change',()=>{ if(catArea.classList.contains('sheet-open')) syncDock(); });
  function openCats(){
    if(!togglesWrap.classList.contains('open')) catLabel.click(); /* keep original state machine in sync */
    catArea.classList.add('sheet-open'); scrim.classList.add('on');
    syncDock();
    lockBodyScroll();
    document.querySelectorAll('.tray.open,.tok.open').forEach(el=>el.classList.remove('open'));
    catArea.removeAttribute('aria-hidden');
    document.querySelectorAll('[data-menu="cats"]').forEach(el=>el.setAttribute('aria-expanded', 'true'));
    // Reset to the top on every open, so the sheet doesn't reopen scrolled
    // wherever it was left (e.g. deep in Explore's list).
    const pp = $('panePlay'); if (pp) pp.scrollTop = 0;
    // preventScroll: catArea is position:fixed, covering the viewport — it
    // needs no scroll to be "in view," but browsers don't know that and will
    // scroll the page to it anyway without this.
    catArea.focus({preventScroll: true});
  }
  function closeCats(){
    const wasOpen=catArea.classList.contains('sheet-open');
    catArea.classList.remove('sheet-open'); scrim.classList.remove('on');
    document.documentElement.classList.remove('deck-docked');
    if(wasOpen){
      catsClosing=true;
      const done=e=>{ if(e && (e.target!==catArea || e.propertyName!=='transform')) return;
        catArea.removeEventListener('transitionend',done); flushCloseWaiters(); };
      catArea.addEventListener('transitionend',done);
      setTimeout(()=>{ catArea.removeEventListener('transitionend',done); if(catsClosing) flushCloseWaiters(); },600);
    }
    unlockBodyScroll();
    catArea.setAttribute('aria-hidden', 'true');
    document.querySelectorAll('[data-menu="cats"]').forEach(el=>el.setAttribute('aria-expanded', 'false'));
    // the menu's Deck line is inside a drawer already closed by the time this fires — a
    // stable, always-visible anchor (same one closeAllDrawers uses) is safer to
    // refocus than a trigger that may now sit inside a hidden dialog.
    // preventScroll here too: btn-menu sits down in the Controls section,
    // below the Card section — without it, closing the sheet would scroll the
    // whole page down to bring btn-menu into view, pushing the header off the top.
    const btnMenu = $('btn-menu'); if (btnMenu) { try { btnMenu.focus({preventScroll: true}); } catch { /* old browser without focus options */ } }
  }
  window.openCats=openCats; window.closeCats=closeCats;
  // "· tap to change" teaches the preset token opens something, then
  // retires for good once it's done its job, the way every hint goes (state.js).
  openRow.addEventListener('click', () => {
    hintRetire('tok');
    openCats();
  });
  $('catClose').addEventListener('click', closeCats);
  scrim.addEventListener('click', closeCats);
  /* Docked, there is no scrim to click: a press of the main button anywhere outside the panel closes it,
     and that press does nothing else (no Next card underneath). The rest of the same press (the mouse
     events and the click that follow) is swallowed: until its own click, however long it was held, or
     a short while after its release if no click ever comes. */
  let swallowPress=false, swallowTimer=0;
  const outsidePanel=e=>!catArea.contains(e.target);
  ['pointerdown','mousedown','pointerup','mouseup','touchstart','touchend','click'].forEach(type=>
    document.addEventListener(type,e=>{
      if(type==='pointerdown'){ swallowPress=false; clearTimeout(swallowTimer); }
      const closing=type==='pointerdown' && /** @type {PointerEvent} */(e).button===0 && catArea.classList.contains('sheet-open')
        && dockedQuery.matches && outsidePanel(e);
      if(closing){ swallowPress=true; closeCats(); }
      if(closing || (swallowPress && outsidePanel(e))){
        e.stopPropagation();
        if(type==='click'){ e.preventDefault(); swallowPress=false; }
        if(type==='pointerup') swallowTimer=setTimeout(()=>{ swallowPress=false; },400);
      }
    },true));

  /* ── swipe the sheet down to dismiss it, same gesture a bottom sheet is
     expected to have — dragging from the handle follows the finger live
     and either snaps back or finishes the close, instead of only reading
     a start/end delta like the card's swipe does (a sheet this tall needs
     the live feedback to feel grabbed, not just gestured at). ── */
  (function(){
    const handle = document.querySelector('.cat-sheet-handle');
    if (!handle) return;
    let startY = 0, dragging = false;
    const SNAP_THRESHOLD = 90;
    handle.addEventListener('touchstart', e => {
      startY = e.touches[0].clientY;
      dragging = true;
      catArea.style.transition = 'none';
    }, {passive:true});
    handle.addEventListener('touchmove', e => {
      if (!dragging) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 0) catArea.style.transform = `translateY(${dy}px)`;
    }, {passive:true});
    handle.addEventListener('touchend', e => {
      if (!dragging) return;
      dragging = false;
      catArea.style.transition = '';
      const dy = e.changedTouches[0].clientY - startY;
      catArea.style.transform = '';
      if (dy > SNAP_THRESHOLD) closeCats();
    });
  })();

  /* ── same swipe-down-to-dismiss on every other bottom-sheet drawer (the
     hamburger menu, and Log/Favourites/Help underneath it) — they're
     the same kind of sheet as Categories and deserve the same handle, not
     just a small "x" in the corner. ── */
  (function(){
    const SNAP_THRESHOLD = 90;
    document.querySelectorAll('.drawer, .sub-drawer').forEach(sheet => {
      const handle = sheet.querySelector('.drawer-handle');
      if (!handle) return;
      let startY = 0, dragging = false;
      handle.addEventListener('touchstart', e => {
        startY = e.touches[0].clientY;
        dragging = true;
        sheet.style.transition = 'none';
      }, {passive:true});
      handle.addEventListener('touchmove', e => {
        if (!dragging) return;
        const dy = e.touches[0].clientY - startY;
        if (dy > 0) sheet.style.transform = `translateY(${dy}px)`;
      }, {passive:true});
      handle.addEventListener('touchend', e => {
        if (!dragging) return;
        dragging = false;
        sheet.style.transition = '';
        const dy = e.changedTouches[0].clientY - startY;
        sheet.style.transform = '';
        if (dy > SNAP_THRESHOLD && typeof closeAllDrawers === 'function') closeAllDrawers();
      });
    });
  })();

  // "Select deck" — closes the sheet and draws straight into the first hand
  // of whatever's now selected (three options first with Three on), the same reshuffle-then-draw the app already
  // does elsewhere (deck.js's end of a hand) — so finishing the sheet
  // never leaves the placeholder card sitting there waiting for one more tap.
  const goBtn = $('catGoBtn');
  if (goBtn) goBtn.addEventListener('click', () => {
    // Drawing a brand-new hand from the sheet is the "starting over" moment —
    // if a stored session was live, detach from it so these new cards land
    // only in the ephemeral autosave slot, never silently overwriting it.
    // Ordinary continued play (next/prev/draw more/reshuffle/toggling a
    // category) never goes through here, so it never unbinds.
    if (typeof setActiveSessionId === 'function') setActiveSessionId('');
    initDeck();
    drawFirstCard();
    updateDeckInfo(); updateDrawMore();
    closeCats();
    if (typeof renderSessionsList === 'function') renderSessionsList();
  });

  /* ── shuffle toggle: Arc vs Wild, a straight two-way switch ──
     Arc and Wild are the only shuffle modes (SHUFFLE_MODES in config.js),
     so this is a plain toggle, not a list. */
  function selectShuffleMode(mode){
    state.randomMode = mode;
    shuffleModeIdx = SHUFFLE_MODES.indexOf(state.randomMode);
    initDeck(); updateDeckInfo(); updateDrawMore();
    renderShell();
  }
  const shuffleToggle = $('shuffleToggle');
  if (shuffleToggle) shuffleToggle.addEventListener('click', e => {
    const btn = e.target.closest('.shuffle-toggle-opt'); if (!btn) return;
    selectShuffleMode(btn.dataset.mode);
    hintRetire('shuffle');
  });

  /* token labels are rendered from state by renderShell() — no self-observation */
  renderShell();
  // .limit-btn's "active" state was only ever applied reactively, after a
  // tap — Section 3's #limitBtnsDrawer copy has no hardcoded default in its
  // markup, so on load neither of its buttons showed the actual default
  // (state.cardLimit, set from DEFAULT_LIMIT in state.js) as selected.
  if (typeof syncLimitButtons === 'function') syncLimitButtons();
  $('tokLine').classList.add('in');

  /* ── fullscreen idle fade (concept B: resting state is only the card) ── */
  const party=$('partyOverlay'); let idleT=null, partyWasOpen=false;
  function wake(){
    if(party.classList.contains('idle')) party.classList.remove('idle');
    clearTimeout(idleT);
    if(party.classList.contains('open'))
      idleT=setTimeout(()=>{ if(party.classList.contains('open')) party.classList.add('idle'); },2800);
  }
  ['pointerdown','pointermove','keydown'].forEach(ev=>party.addEventListener(ev,wake,{passive:true}));
  new MutationObserver(()=>{
    const isOpen=party.classList.contains('open');
    if(isOpen && !partyWasOpen) wake();                       /* just entered fullscreen */
    if(!isOpen && partyWasOpen){                              /* just left it */
      clearTimeout(idleT);
      if(party.classList.contains('idle')) party.classList.remove('idle');
    }
    partyWasOpen=isOpen;
  }).observe(party,{attributes:true,attributeFilter:['class']});
})();
// A group's card draws its lit line and its light from its own colour (--c); CHAPTERS_META (categories.js) is the one
// stored copy of the chapter colours, and the end-of-set screen reads the same object. The name's lightened word colour
// (--lit) is in styles.css, beside the other lightened word colours.
const FIXED_SETS_COLOR = '#d9cfbb';   // Fixed Sets' pale metal (cream-gold), lit while Colbert or The 36 is picked
const paintStation = (group, hex) => group.style.setProperty('--c', hex);
document.querySelectorAll('.chapter[data-chapter]').forEach(el => {
  const meta = CHAPTERS_META[el.dataset.chapter];
  if (meta) paintStation(el.parentElement, meta.color);
});
// Wildcards lights up in the wildcard card colour, Fixed Sets in its pale metal.
paintStation(document.querySelector('.chapter-group--switch'), levelColor(WILDCARD_LEVEL));
paintStation(document.querySelector('.chapter-group--fixed'), FIXED_SETS_COLOR);

/* ═════════ PLAY · EXPLORE — the two ways in ═══════════════════════════════
   Play asks what kind of evening this is: six chapters you can mix, and the
   You–Us lean that weights the draw inside them. Explore is the same deck as a
   handful of drawers, each opening onto the categories it is made of. One
   selection underneath both, and one spice toggle and After Dark link
   shared above both tabs, so neither view goes without them.            */
(function(){
  const $ = id => document.getElementById(id);

  // Derived from CATEGORIES' own .chapter field (categories.js) rather than
  // hand-listed here — a category's chapter is set in exactly one place.
  const CHAPTERS = {};
  Object.keys(CATEGORIES).forEach(id => {
    const ch = CATEGORIES[id].chapter;
    if (ch) (CHAPTERS[ch] = CHAPTERS[ch] || []).push(id);
  });
  const inDeck = l => DECK_LEVELS.has(l);
  const chapterLevels = id => (CHAPTERS[id] || []).filter(inDeck);
  // the chapter's categories the sheet shows under the current preset limits
  const visibleLevels = id => chapterLevels(id).filter(l =>
    document.querySelector('.toggle-btn[data-level="' + l + '"]')?.style.display !== 'none');
  /* A bucket can hold opt-in-only members (Ease In has the ordered lists)
     that a bulk click deliberately never turns on. Judging a bucket's
     on/off state against ALL its members meant it could never reach "on" —
     every click re-ran the turn-on branch, so it looked stuck and never
     deselected. On/off is judged only against the members a click can
     actually control; the count badge still shows against every member. */
  const controllable = levels => { const c = levels.filter(l => !OPT_IN_ONLY.includes(l)); return c.length ? c : levels; };

  function stateOf(levels){
    const live = levels.filter(l => !(state.safeMode && SAFE_BLOCKED_LEVELS.includes(l)));
    const pool = live.length ? live : levels;
    if (!pool.length) return 'off';
    const on = pool.filter(l => state.activeToggles.has(l)).length;
    return on === 0 ? 'off' : (on === pool.length ? 'on' : 'part');
  }

  function openAfterDark(){
    if (MASTER_SAFE || WORKPLACE_MODE) return false;
    if (state.safeMode) { state.safeMode = false; state.spiceMode = true; updateAfterDarkBtn(); }
    return true;
  }

  window.openAfterDark = openAfterDark;

  function setLevels(levels, on){
    levels.forEach(l => {
      if (on) { if (!(state.safeMode && SAFE_BLOCKED_LEVELS.includes(l))) state.activeToggles.add(l); }
      else state.activeToggles.delete(l);
    });
  }

  /* A chapter that comes or goes with a preset opens or folds by its real height: pinned at where it is now,
     then moved to its full height or to 0, so an arriving row pushes the rest down gently instead of jumping
     (its cap is far above its height, or none when open) and a row caught halfway turns back from there.
     `delay` lets rows changing together go one after another. Under reduced motion it simply appears or goes. */
  function setChapterHidden(group, hidden, delay){
    if (!group || group.classList.contains('ch-hidden') === hidden) return false;
    if (!group.getClientRects().length || matchMedia('(prefers-reduced-motion:reduce)').matches) {
      group.classList.toggle('ch-hidden', hidden);   // nothing on screen to move, or the player asked for less motion
      return true;
    }
    group.style.setProperty('--ch-delay', `${delay}ms`);
    group.style.setProperty('--ch-move', `${foldMs(hidden ? group.offsetHeight : group.scrollHeight, !hidden)}ms`);
    group.style.maxHeight = `${group.offsetHeight}px`;
    group.classList.add('ch-moving');
    group.classList.toggle('ch-hidden', hidden);
    group.getBoundingClientRect();   // settle the pinned height, so the move starts from it
    group.style.maxHeight = hidden ? '' : `${group.scrollHeight}px`;
    return true;
  }
  /* the move is over: back to the stylesheet's cap. Also when it was cut off because the row left the screen
     (Colbert or The 36 put the chapters away); a move turned back halfway carries on and ends here later. */
  function endChapterMove(e){
    const group = e.target;
    if (!group.matches('.chapter-group.ch-moving') || e.propertyName !== 'max-height') return;
    if (e.type === 'transitioncancel' && group.getClientRects().length) return;
    group.classList.remove('ch-moving');
    group.style.maxHeight = '';
    group.style.removeProperty('--ch-delay');
    group.style.removeProperty('--ch-move');
  }
  ['transitionend', 'transitioncancel'].forEach(type => $('chapters').addEventListener(type, endChapterMove));
  function syncIntentUI(){
    let moved = 0;   // rows that come or go together take turns from the top, 40ms apart
    const listMode = state.activePreset in LIST_MODE_TEXT;
    document.querySelectorAll('.chapter[data-chapter]').forEach(btn => {
      const visible = visibleLevels(btn.dataset.chapter);
      const st = stateOf(visible);
      btn.classList.toggle('on',   st === 'on');
      btn.classList.toggle('part', st === 'part');
      /* a chapter with nothing reachable under it in the current mode doesn't
         belong on screen at all — the same rule an Explore drawer already
         follows (bkt-hidden), applied one level up. Applies to any chapter
         in any mode, e.g. After Dark in New people/Solo, or Into the Deep in
         Work/Date/New people. Colbert and The 36 put every chapter away. */
      if (setChapterHidden(btn.closest('.chapter-group'), listMode || visible.length === 0, moved * 40)) moved++;
      /* how much of the line beside the group is metal: the share of its reachable categories that are on, from the top;
         partly on also draws the whole stretch hollow in the group colour, so the fill reads against its full length (styles.css) */
      const share = st === 'on' ? 1 : visible.filter(l => state.activeToggles.has(l)).length / (visible.length || 1);
      btn.closest('.chapter-group').style.setProperty('--share', String(share));
      /* "n / total": how many of this chapter's categories are on, of those reachable here */
      btn.querySelector('.ch-ct').textContent = `${visible.filter(l => state.activeToggles.has(l)).length} / ${visible.length}`;
    });
    setChapterHidden(document.querySelector('.chapter-group--switch'), listMode, moved * 40);
    /* Fixed Sets is lit only while Colbert or The 36 is picked */
    $('fixedSeqToggle').classList.toggle('on', listMode);
    $('fixedSeqToggle').closest('.chapter-group').style.setProperty('--share', listMode ? '1' : '0');
    updateListModeNote();
    syncFoldAll();
    $('deselectAll').firstElementChild.textContent = state.activeToggles.size ? 'None' : 'All';
  }
  window.syncIntentUI = syncIntentUI;

  // Colbert / The 36 aren't evenings built from chapters — they're fixed,
  // ordered lists, so "What kind of evening?" has nothing under it to show
  // once one is picked. The chapters step aside (syncIntentUI; Fixed Sets
  // stays, so you can switch from one set to the other) and a line says
  // what's actually playing.
  const LIST_MODE_TEXT = {
    colbertmode: CATEGORY_DESCRIPTIONS.colbert,
    aronmode:    CATEGORY_DESCRIPTIONS.aron,
  };
  function updateListModeNote(){
    const note  = $('listModeNote');
    if (!note) return;
    const text = LIST_MODE_TEXT[state.activePreset];
    if (text) note.textContent = text;
    note.style.display = text ? 'block' : 'none';
  }

  function commit(){
    syncActivePreset();
    applyToggleUI();   // calls syncIntentUI() itself
    initDeck();
    if (typeof renderShell === 'function') renderShell();
  }

  /* ── chapters: plain add/remove toggles on whatever's already selected —
     same rule as an Explore bucket, no matter what put the current
     selection there (a preset, Explore, another chapter). A chapter never
     wipes the rest of the room; it only ever adds or removes its own
     categories. ── */
  $('chapters').addEventListener('click', e => {
    if (e.target.closest('.spice-glyph, .ch-fold')) return;   // the spice toggle and the fold target handle themselves
    const btn = e.target.closest('.chapter'); if (!btn) return;
    const id = btn.dataset.chapter;
    const levels = visibleLevels(id);
    const turningOn = stateOf(controllable(levels)) !== 'on';
    if (id === 'afterdark' && turningOn && !openAfterDark()) return;
    syncCategoryButtons();   // After Dark may just have opened
    setLevels(levels, turningOn);
    commit();
  });

  /* None / All at the Chapters heading: None while anything is on, All once nothing is.
     All switches on every category the sheet shows under the current limits, After Dark
     included when its gate opens; opt-in-only categories are never swept up. */
  $('deselectAll').addEventListener('click', () => {
    if (state.activeToggles.size) state.activeToggles.clear();
    else {
      const levels = Object.keys(CHAPTERS).flatMap(visibleLevels).filter(l => !OPT_IN_ONLY.includes(l));
      if (state.safeMode && levels.some(l => SAFE_BLOCKED_LEVELS.includes(l)) && openAfterDark()) syncCategoryButtons();
      setLevels(levels, true);
    }
    commit();
  });

  /* ── defaults: what the app opens on, and what Draw plays ── */
  function applyDefaultSelection(){
    const d = window.DEFAULT_SELECTION || { mode:'preset', preset:'balanced' };
    if (d.mode === 'preset') {
      // Routes through the exact same applyPreset() every mode button
      // uses, so the matching button legitimately shows active — a
      // selection that doesn't match any preset shouldn't leave every
      // button looking equally (un)selected, see PRESETS.balanced.
      applyPreset(d.preset);
      document.querySelectorAll('.mode-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.mode === d.preset));
    } else {
      // Unlike an in-flight edit, this genuinely isn't any preset — the
      // config named a chapter set or "all" instead, so nothing should
      // claim to be Balanced (or anything else) here.
      state.activePreset = '';
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      _lastPreset = '';   // not any preset: no limits
      syncCategoryButtons();
      state.activeToggles.clear();
      if (d.mode === 'all') {
        document.querySelectorAll('.toggle-btn').forEach(b => {
          const lvl = b.dataset.level;
          if (!lvl || b.style.display === 'none') return;
          if (lvl === 'backup' && !window.SHOW_BACKUP) return;
          if (OPT_IN_ONLY.includes(lvl)) return;
          if (state.safeMode && SAFE_BLOCKED_LEVELS.includes(lvl)) return;
          state.activeToggles.add(lvl);
        });
      } else {
        (d.chapters || []).forEach(id => {
          if (id === 'afterdark') { if (!openAfterDark()) return; }
          setLevels(chapterLevels(id), true);
        });
      }
    }
    /* the lean starts where the config says, else where the preset sits; a chapter set or "all" starts in the middle */
    setLean(d.lean ?? (d.mode === 'preset' ? (PRESET_LEAN[d.preset] ?? 0) : 0));
  }

  /* ── the You–Us lean (intentFocus, deck.js) ──
     Each "Start from" room has its own lean: Partner, Date and Close friends
     towards Us, Strangers and Coworkers towards You (Us questions don't fit
     people who just met), Yourself all the way to You. Picking a preset moves
     the lean there; the player's own setting then stays, whatever chapters or
     categories they change, until they pick a preset again. It runs in the
     capture phase so the lean is set before the preset rebuilds the deck. */
  const PRESET_LEAN = {
    open: 0, balanced: 0, friends: 0, family_p: 0,
    dating: 0.25, latenight: 0.25, partner: 0.5,
    newpeople: -0.5, work: -0.5, solo: -1,
  };
  /* The slider (About, in The Deck's plate, as the stops): nine steps, four each side of the middle. */
  const LEAN_STEPS = 4;
  const leanSlider = /** @type {HTMLInputElement|null} */ ($('leanSlider'));
  const leanStops = /** @type {HTMLElement|null} */ (leanSlider?.closest('.lean-stops') ?? null);
  /** @type {HTMLElement[]} */
  const leanDots = [];
  if (leanStops) {
    // nine dots on the thumb's path, the middle one a small diamond
    for (let st = -LEAN_STEPS; st <= LEAN_STEPS; st++) {
      const d = document.createElement('i');
      d.className = st ? 'lean-dot' : 'lean-dot zero';
      d.setAttribute('aria-hidden', 'true');
      d.style.left = `calc(var(--lean-k) / 2 + (100% - var(--lean-k)) * ${(st + LEAN_STEPS) / (2 * LEAN_STEPS)})`;
      leanStops.insertBefore(d, leanSlider);
      leanDots.push(d);
    }
  }
  const LEAN_WORDS = ['all about you', 'mostly about you', 'a bit more about you', 'a touch more about you', 'no lean',
    'a touch more about the two of you', 'a bit more about the two of you', 'mostly about the two of you', 'all about the two of you'];
  function syncLeanUI(){
    if (!leanSlider || !leanStops) return;
    const st = Math.round(intentFocus * LEAN_STEPS);
    leanSlider.value = String(st);
    leanSlider.setAttribute('aria-valuetext', LEAN_WORDS[st + LEAN_STEPS]);
    leanDots.forEach((d, i) => {
      const at = i - LEAN_STEPS;
      d.classList.toggle('on', at === st);
      d.classList.toggle('lit', st > 0 ? at > 0 && at < st : st < 0 && at < 0 && at > st);
    });
    /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.lean-word')).forEach(w =>
      w.classList.toggle('on', (w.dataset.end === 'us' && st > 0) || (w.dataset.end === 'you' && st < 0)));
  }
  function setLean(v){
    intentFocus = Math.max(-1, Math.min(1, v));
    syncLeanUI();
  }
  if (leanSlider) {
    /* Moving it shows at once and retires its hint. The deck is dealt again
       once it is let go, or a moment after the last step: some phones
       (Safari on iPhone) don't send a change event at the end of a drag. */
    let dealAfter = 0;
    const deal = () => {
      clearTimeout(dealAfter);
      initDeck(); updateDeckInfo(); updateDrawMore(); renderShell();
    };
    leanSlider.addEventListener('input', () => {
      setLean(Number(leanSlider.value) / LEAN_STEPS);
      hintRetire('lean');
      clearTimeout(dealAfter);
      dealAfter = setTimeout(deal, 350);
    });
    leanSlider.addEventListener('change', deal);
  }
  const modeBarEl = $('modeBar');
  if (modeBarEl) modeBarEl.addEventListener('click', e => {
    const modeBtn = e.target.closest('.mode-btn'); if (!modeBtn) return;
    if (modeBtn.dataset.mode in PRESET_LEAN) setLean(PRESET_LEAN[modeBtn.dataset.mode]);
  }, true);

  /* ── folds: a chapter's count + chevron (and the whole Fixed Sets row) opens its
     panel in place. Several can be open at once; looking is not choosing, so
     opening or closing never touches the selection or the hand. ── */
  function setFold(btn, open){
    const grp = btn.closest('.chapter-group');
    const panel = grp && grp.querySelector('.chapter-panel');
    if (!panel || panel.classList.contains('open') === open) return;
    panel.classList.toggle('open', open);
    grp.classList.toggle('open', open);
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    window.slideFold(panel, open, prefersReducedMotion.matches ? 1 : foldMs(panel.scrollHeight, open));
    if (typeof updateGridScrollHint === 'function') updateGridScrollHint();
  }

  /* "Open all" at the Chapters heading: every chapter the sheet shows (not Fixed Sets). */
  function shownChapterFolds(){
    return [...document.querySelectorAll('.chapter-group:not(.ch-hidden):not(.chapter-group--fixed) .chapter .ch-fold')];
  }
  function syncFoldAll(){
    const folds = shownChapterFolds();
    const allOpen = folds.length > 0 && folds.every(f => f.classList.contains('open'));
    $('foldAll').firstElementChild.textContent = allOpen ? 'Close all' : 'Open all';
  }
  $('foldAll').addEventListener('click', () => {
    const folds = shownChapterFolds();
    const open = !folds.every(f => f.classList.contains('open'));
    folds.forEach(f => setFold(f, open));
    syncFoldAll();
  });

  /* Wildcards: an on/off row in The Deck. Like Shuffle and Cards it draws a fresh hand (the hand on
     screen was built under the old setting). The row stays in Coworkers and New people, where no
     wildcard comes up whatever it says. */
  const wildcardToggle = $('wildcardToggle');
  function syncWildcardRow(){
    wildcardToggle.setAttribute('aria-checked', String(state.wildcards));
    wildcardToggle.closest('.chapter-group').style.setProperty('--share', state.wildcards ? '1' : '0');
    $('wildcardState').firstElementChild.textContent = state.wildcards ? 'On' : 'Off';
  }
  wildcardToggle.addEventListener('click', () => {
    setWildcardSwitch(!state.wildcards);
    syncWildcardRow();
    initDeck(); updateDeckInfo(); updateDrawMore();
    renderShell();
  });
  syncWildcardRow();

  $('chapters').addEventListener('click', e => {
    const f = e.target.closest('.ch-fold:not([role="switch"])');
    if (!f) return;
    setFold(f, !f.classList.contains('open'));
    syncFoldAll();
  });

  /* ── move the re-homed presets into Play, where they belong ── */
  const presetHost = document.querySelector('.preset-host'), playPane = $('panePlay');
  if (presetHost && playPane) playPane.insertBefore(presetHost, playPane.firstChild);

  /* ── the app should never open empty: play the build's defaults now ── */
  applyDefaultSelection();
  commit();

  syncIntentUI();
})();

applyQueryDeck();   // ?Q=214,friendship-7,... overrides the drawn default hand, if present

// Silently resume whatever was last live (the ephemeral autosave slot, and
// the stored session it may be bound to) — after the default draw and the
// ?Q= override, so it's the last word on what's actually on screen. A ?Q=
// test link must stay exactly what it says, never quietly swapped for a
// saved session.
if (!state.queryDeckActive) autoResumeSession();
coverWithStartBack();   // the app always opens on the start card; a carried-over hand waits under it



// Wide screens (see styles.css "WIDE SCREENS"): one scale for the chrome around the card, 1 at 1920x1080 and
// smaller on smaller windows, so the composition keeps its shape and the card gets the room. Phone: unused.
function setWideScale() {
  const k = Math.max(0.62, Math.min(1, Math.min(innerWidth / 1920, innerHeight / 1080) * 1.08));
  document.documentElement.style.setProperty('--k', k.toFixed(3));
}
setWideScale();
window.addEventListener('resize', setWideScale);

// The card screen's sheet (styles.css "THE CARD SCREEN"): its top edge runs through the title's middle and opens
// round the title. The title's place follows the grid's rows and its width the font, so both are measured.
function placeSheet() {
  /** @type {HTMLElement|null} */ const app = document.querySelector('.app');
  /** @type {HTMLElement|null} */ const title = app && app.querySelector('.title');
  if (!title) return;
  const r = document.createRange();
  r.selectNodeContents(title);
  const w = r.getBoundingClientRect().width;
  const y = el => {   // layout place, untouched by the logo's fade-in move
    let n = 0;
    for (; el; el = el.offsetParent) { n += el.offsetTop; }
    return n;
  };
  const top = y(title) - y(app) + title.offsetHeight / 2 - parseFloat(getComputedStyle(app).paddingTop);
  app.style.setProperty('--sheet-top', Math.round(top) + 'px');
  app.style.setProperty('--title-gap', Math.round(w / 2 + 14) + 'px');
  placeNote(y);
}
/* The note (design/note-line.md) stands over the hand's count, centred on the ticker, on every layout: the one place that is
   free of the name, the card and every control on a phone upright, a phone sideways and a computer, and it says what just
   happened to the evening where the evening's count is. Sideways the ticker heads the strip beside the card, so the note
   keeps to the strip's width (and wraps there) instead of reaching over the card. */
/** @param {(el: HTMLElement) => number} y the layout place, untouched by the fade-in moves */
function placeNote(y) {
  const note = document.getElementById('note'), ticker = document.getElementById('ticker'), card = document.getElementById('card');
  if (!note || !ticker || !card) return;
  const x = /** @param {HTMLElement|null} el */ el => {   // layout place across, as y is down
    let n = 0;
    for (; el; el = /** @type {HTMLElement|null} */ (el.offsetParent)) { n += el.offsetLeft; }
    return n;
  };
  const tx = x(ticker), ty = y(ticker), cx = x(card), cy = y(card);
  const mid = tx + ticker.offsetWidth / 2, edge = 16;
  const sideBySide = cy < ty + ticker.offsetHeight && cy + card.offsetHeight > ty;   // the card shares the ticker's height
  const left = sideBySide && cx + card.offsetWidth <= tx ? cx + card.offsetWidth + edge / 2 : edge;
  const right = sideBySide && cx >= tx + ticker.offsetWidth ? cx - edge / 2 : innerWidth - edge;
  note.style.setProperty('--note-x', Math.round(mid) + 'px');
  note.style.setProperty('--note-top', Math.round(ty + ticker.offsetHeight / 2) + 'px');
  note.style.setProperty('--note-max', Math.floor(2 * Math.min(mid - left, right - mid)) + 'px');
}
placeSheet();
if (document.fonts) document.fonts.ready.then(placeSheet);
if (window.ResizeObserver) new ResizeObserver(placeSheet).observe(document.querySelector('.app'));

// ── The phone's back button ── Closes what is open (the Menu, a sheet, The Deck, Spotlight) and stays in the app.
// One history entry stands while any layer is open: pushed when the first one opens, popped by back (which closes
// the top layer), and given up with history.back() when the layers are closed by their own controls.
(function() {
  const layers = () => [...document.querySelectorAll('[id$="Drawer"], #cat-area, #partyOverlay')];
  const anyOpen = () => !!document.querySelector('[id$="Drawer"].open, #cat-area.sheet-open, #partyOverlay.open');
  let entryStands = false, givingUp = false;
  const closeTopLayer = () => {
    if (document.querySelector('[id$="Drawer"].open')) closeAllDrawers();
    else if (document.getElementById('cat-area').classList.contains('sheet-open')) /** @type {any} */ (window).closeCats();
    else if (state.partyMode) exitParty();
  };

  const sync = () => {
    if (anyOpen() && !entryStands) { history.pushState({ buLayer: true }, ''); entryStands = true; }
    else if (!anyOpen() && entryStands && !givingUp) { givingUp = true; history.back(); }
  };
  window.addEventListener('popstate', () => {
    entryStands = false;
    if (givingUp) givingUp = false;   // our own history.back(): nothing is open, nothing to close
    else closeTopLayer();
    sync();   // a layer still open (or opened meanwhile) gets its entry back
  });
  if (history.state?.buLayer) history.replaceState(null, '');   // a reload leaves no layer open: the entry it kept is plain
  const watch = new MutationObserver(sync);
  layers().forEach(el => watch.observe(el, { attributes: true, attributeFilter: ['class'] }));
})();
