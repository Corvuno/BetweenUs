// ── STATE ────────────────────────────────────────────────────────────────────
// The app's mutable, cross-cutting variables: the `state` object plus the few
// loose globals read/written from more than one other file (the You–Us
// lean). Feature-local
// mutable variables (twistLine, pickMode, …) stay declared
// next to the feature that owns them, in that feature's own file.

let intentFocus = 0;   /* the You–Us lean, -1 (about you) … 1 (about the two of you); 0 = no lean (deck.js) */


const state = {
  activeToggles: new Set(),
  activePreset: '',       // tracks current preset so we avoid DOM queries
  activeSessionId: '',    // id of the stored session (bu-sessions) currently bound
                          // as "live" — autoSaveSession() mirrors into it on every
                          // card if set; '' means only the ephemeral bu-session slot
                          // is being written to.
  pickerOpen: false,      // tracks the pick-3 picker so nextCard() avoids a DOM query
  safeMode: false,
  spiceMode: SPICE_MODE,  // the star at After Dark in The Deck: its cards come up about one time in three once it is open (deck.js)
  randomMode: window.DEFAULT_SHUFFLE || 'wild',
  cardLimit: window.DEFAULT_LIMIT || 5,   // cards in an arc; null while a fixed set plays its whole list
  wildcards: true,        // the Wildcards switch in The Deck (deck.js reads and remembers it)
  intermezzo: false,      // dev version only: a pause after each hand instead of straight on into the next (deck.js)
  fullDeck: [],
  visibleDeck: [],
  drawUnseen: undefined,  // how many of fullDeck this session hasn't shown yet; set by buildFullDeck()
  currentIndex: -1,
  pastHands: [],                // the cards drawn in each earlier hand of this game, oldest first: where Back goes past this hand's first card
  sessionLog: [],               // {id, level, question} per card drawn
  seenFrom: 0,                  // index into sessionLog: cards logged from here on count as "seen" this pass (a fresh pass moves it to the end; the log itself is never wiped)
  loggedQuestions: new Set(),   // question numbers; per-round guard against duplicate log entries
  skippedSeen: new Set(),       // question numbers an older version skipped this pass, still read from saved evenings and files: they count as seen (_seenSet) without being in the history list; cleared when a fresh pass starts (seenFrom moves)
  handNo: 0,                    // counts the hands built this session (initDeck/applyLimit); the clock for sitOut
  sitOut: {},                   // question number -> first handNo it may be drawn again: the cards passed over in a Three pick sit out the next hand
  reachedIdx: -1,               // furthest index of this hand that has been shown (Three only offers options on steps not reached yet)
  handOffered: new Set(),       // question numbers already offered as Three options in this hand (never offered twice)
  pickOptions: null,            // {step, options, planned} while the Three options are on screen
  colbertPrevLimit: null,       // limit to restore after Colbert-solo play
  favourites: [],
  handStarred: new Set(),   // question numbers actually starred during THIS hand, via the star
                            // button — cleared by initDeck(). A card that was already a
                            // favourite from an earlier session doesn't count as "starred"
                            // for this hand's end-of-set summary unless the star was
                            // actually tapped this time.
  queryDeckActive: false, // set by applyQueryDeck() (?Q=214,friendship-7,...) — a hand pinned
                           // to specific cards by URL, for testing/demoing. Blocks
                           // autoSaveSession() so opening a test link never overwrites a
                           // real in-progress saved session.
};

// ── HINTS ─────────────────────────────────────────────────────────────────────
// Spotlight's two arrows show someone new where to press. Each goes for good, on this device, once its own
// side has been pressed; "Show hints again" in the Menu brings both back.
const HINT_KEYS = { next: 'bu.spotNextTaught', back: 'bu.spotBackTaught' };
const _hintsGone = new Set();   // this visit's own memory, for when storage is blocked
function hintIsTaught(id) {
  if (_hintsGone.has(id)) return true;
  try { return !!localStorage.getItem(HINT_KEYS[id]); } catch { return false; }
}
function hintRetire(id) {
  _hintsGone.add(id);
  try { localStorage.setItem(HINT_KEYS[id], '1'); } catch { /* storage blocked: only this visit remembers */ }
}
function hintsReset() {
  _hintsGone.clear();
  Object.values(HINT_KEYS).forEach(key => { try { localStorage.removeItem(key); } catch { /* storage blocked */ } });
}
