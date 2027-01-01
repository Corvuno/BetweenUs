// ── SELECTION ────────────────────────────────────────────────────────────────
// Which categories are in: decks (PRESETS), chapters and single categories, and After Dark's gate.
// Nothing here touches the page: The Deck (deck-sheet.js) draws from these answers.

// Colbert and The 36 are a fixed, ordered sequence: Three and Twist assume a hand that is mixed, so both are
// off while one of them plays.
const FIXED_SEQ_PRESETS = ['colbertmode', 'aronmode'];
const isFixedSet = () => FIXED_SEQ_PRESETS.includes(state.activePreset);

// The categories a preset turns on, given the current After Dark state.
// After Dark is opt-in: adult categories stay reachable but are never
// pre-activated unless this build ships with spice on (editor), which keeps
// them on in every mode that reaches them (OPT_IN_ONLY ones excepted).
function presetSelection(preset) {
  const on = new Set(preset.on.filter(l => DECK_LEVELS.has(l)));
  if (state.safeMode || !window.SPICE_MODE) SAFE_BLOCKED_LEVELS.forEach(l => on.delete(l));
  if (window.SPICE_MODE && !state.safeMode && !MASTER_SAFE && !WORKPLACE_MODE) {
    SAFE_BLOCKED_LEVELS
      .filter(l => !OPT_IN_ONLY.includes(l) && DECK_LEVELS.has(l) && (preset.on.includes(l) || preset.available.includes(l)))
      .forEach(l => on.add(l));
  }
  return on;
}

// The last preset applied. Going Custom keeps it, so undoing the edits can
// bring the preset back; it is not saved with sessions.
let _lastPreset = '';
// The deck whose categories The Deck lists: a fixed set has none of its own to show, so the list stays as it was.
let _listedPreset = '';
const CUSTOM_NAME = 'Custom', CUSTOM_SUBTITLE = 'Off script.';
const deckName = (preset = state.activePreset) => PRESETS[preset]?.name ?? CUSTOM_NAME;
const deckSubtitle = () => PRESETS[state.activePreset]?.subtitle ?? CUSTOM_SUBTITLE;

// Everything and Balanced promise a set of categories, so an edit makes them Custom, and undoing the edits
// brings the name back. A deck for a kind of company keeps its name whatever is added or left out: Friends
// without Attract is still for friends. After Dark never counts as an edit: it is a safety switch, not a
// customisation.
const EXACT_PRESETS = ['open', 'balanced'];
function syncActivePreset() {
  if (!EXACT_PRESETS.includes(_lastPreset)) { state.activePreset = isFixedSet() ? state.activePreset : _lastPreset; return; }
  const counts = l => !SAFE_BLOCKED_LEVELS.includes(l);
  const set = [...presetSelection(PRESETS[_lastPreset])].filter(counts), current = [...state.activeToggles].filter(counts);
  state.activePreset = set.length === current.length && set.every(l => state.activeToggles.has(l)) ? _lastPreset : '';
}

// A deck limits The Deck to its own on + available categories; the limits belong to the last preset applied,
// so going Custom keeps them and only picking another of the ten changes them.
function categoryShown(l) {
  const limits = PRESETS[_listedPreset];
  return categoryOffered(l) && (!limits || reachesLevel(limits, l));
}
// Whether this version of the app has the category at all.
const categoryOffered = l => DECK_LEVELS.has(l) && (l !== 'backup' || !!window.SHOW_BACKUP) && !((MASTER_SAFE || WORKPLACE_MODE) && SAFE_BLOCKED_LEVELS.includes(l));
const reachesLevel = (preset, l) => preset.on.includes(l) || preset.available.includes(l);

const CHAPTER_LEVELS = Object.fromEntries(Object.keys(CHAPTERS_META)
  .map(id => [id, Object.keys(CATEGORIES).filter(l => CATEGORIES[l].chapter === id)]));
const shownLevels = chapter => CHAPTER_LEVELS[chapter].filter(categoryShown);
const levelsOn = levels => levels.filter(l => state.activeToggles.has(l) && !(state.safeMode && SAFE_BLOCKED_LEVELS.includes(l)));

let _prevSafeModeHS = null;   // remembers your After Dark state across decks that lock it

// The After Dark categories the player has switched on, kept across preset
// changes. Only categories the outgoing preset could show are updated from the
// selection; the ones it hid keep their remembered value, so they come back
// when a preset that offers them returns.
const _afterDarkOn = new Set();
function rememberAfterDark() {
  const outgoing = PRESETS[_lastPreset];
  if (!outgoing || state.safeMode) return;
  SAFE_BLOCKED_LEVELS.filter(l => reachesLevel(outgoing, l))
    .forEach(l => state.activeToggles.has(l) ? _afterDarkOn.add(l) : _afterDarkOn.delete(l));
}

// The remembered After Dark categories the preset offers, while After Dark is open.
function carriedAfterDark(preset) {
  if (state.safeMode || MASTER_SAFE || WORKPLACE_MODE) return [];
  return [..._afterDarkOn].filter(l => DECK_LEVELS.has(l) && !OPT_IN_ONLY.includes(l) && reachesLevel(preset, l));
}

// After Dark's gate: opens it where this version allows it. Returns whether it is open.
function openAfterDark() {
  if (MASTER_SAFE || WORKPLACE_MODE) return false;
  state.safeMode = false;
  return true;
}

function applyPreset(mode) {
  const preset = PRESETS[mode];
  if (!preset) return;
  rememberAfterDark();
  state.activePreset = _lastPreset = mode;
  if (isFixedSet()) pickMode = twistOn = false;
  else _listedPreset = mode;
  // A mode is hard-safe when none of its categories — on or merely available —
  // ever reach adult territory; such a mode locks After Dark away.
  const hasAfterDark = SAFE_BLOCKED_LEVELS.some(l => DECK_LEVELS.has(l) && reachesLevel(preset, l));
  if (!hasAfterDark) {
    if (_prevSafeModeHS === null) _prevSafeModeHS = state.safeMode;
    state.safeMode = true;
  } else if (_prevSafeModeHS !== null) {
    state.safeMode = _prevSafeModeHS;
    _prevSafeModeHS = null;
  }
  state.activeToggles = presetSelection(preset);
  carriedAfterDark(preset).forEach(l => state.activeToggles.add(l));
}

// ── What a press in The Deck does ──
// Picking a deck: its categories, its place on About, and the hand still to come.
function pickDeck(mode) {
  applyPreset(mode);
  intentFocus = PRESETS[mode].lean;
  rebuildHand();
}
function selectionChanged() {
  syncActivePreset();
  rebuildHand();
}
function setLevels(levels, on) {
  levels.forEach(l => {
    if (!on) state.activeToggles.delete(l);
    else if (!(state.safeMode && SAFE_BLOCKED_LEVELS.includes(l))) state.activeToggles.add(l);
  });
}
// A chapter or category pressed while a fixed set plays starts a mix of your own, from nothing.
function leaveFixedSet() {
  if (!isFixedSet()) return;
  applyPreset('open');
  state.activeToggles.clear();
}
// A category that waits behind After Dark's gate opens it, and switches on only itself.
function toggleCategory(l) {
  leaveFixedSet();
  if (state.safeMode && SAFE_BLOCKED_LEVELS.includes(l)) {
    if (!openAfterDark()) return;
    state.activeToggles.add(l);
  } else state.activeToggles[state.activeToggles.has(l) ? 'delete' : 'add'](l);
  selectionChanged();
}
// A chapter goes in whole, or out whole when all of it was in. Opt-in-only categories are never swept up.
function toggleChapter(id) {
  leaveFixedSet();
  const levels = shownLevels(id), reachable = levels.filter(l => !OPT_IN_ONLY.includes(l));
  const turningOn = levelsOn(reachable).length < reachable.length;
  if (turningOn && id === 'afterdark' && !openAfterDark()) return;
  setLevels(turningOn ? reachable : levels, turningOn);
  selectionChanged();
}
// None empties the selection, Wildcards with it; All brings in every category this deck reaches.
function selectNone() {
  state.activeToggles.clear();
  setWildcardSwitch(false);
  selectionChanged();
}
function selectAll() {
  leaveFixedSet();
  const levels = Object.keys(CHAPTER_LEVELS).flatMap(shownLevels).filter(l => !OPT_IN_ONLY.includes(l));
  if (levels.some(l => SAFE_BLOCKED_LEVELS.includes(l))) openAfterDark();
  setLevels(levels, true);
  setWildcardSwitch(true);
  selectionChanged();
}
// The categories The Deck shows as in: a fixed set's own category is not one of them.
const levelsPicked = () => Object.keys(CHAPTER_LEVELS).flatMap(id => levelsOn(shownLevels(id)));
const cardCount = levels => ALL_CARDS.filter(c => levels.includes(c.level)).length;
const wildcardsOffered = () => !NO_WILDCARD_PRESETS.includes(_listedPreset);
function toggleWildcards() {
  setWildcardSwitch(!state.wildcards);
  rebuildHand();
}
// The star at After Dark: more of it among the cards still to come. A fixed set has its own cards, so there it only waits.
function toggleSpice() {
  state.spiceMode = !state.spiceMode;
  if (isFixedSet()) { autoSaveSession(); refresh(); } else rebuildHand();
}
function setShuffle(mode) {
  state.randomMode = mode;
  rebuildHand();
}
// About: -1 (you) to 1 (the two of you), in quarter steps.
const LEAN_STEPS = 4;
function setLean(steps) {
  intentFocus = Math.max(-LEAN_STEPS, Math.min(LEAN_STEPS, steps)) / LEAN_STEPS;
}

// ── The deck's colours ── one for a named deck; a Custom deck shows up to three of its categories' colours,
// picked at random and not near alike. A colour stays for as long as its category stays in: only a lost one
// is replaced, so editing the deck never reshuffles them.
const CUSTOM_COLOURS = 3, NEAR_ALIKE = .09;
let _customLevels = [];
function customLevels() {
  const pool = Object.keys(CATEGORIES).filter(l => levelsOn([l]).length && DECK_LEVELS.has(l) && l !== 'backup');
  _customLevels = _customLevels.filter(l => pool.includes(l));
  const colour = l => labelColor(levelColor(l));
  shuffle(pool.filter(l => !_customLevels.includes(l))).forEach(l => {
    if (_customLevels.length < CUSTOM_COLOURS && _customLevels.every(k => colourGap(colour(k), colour(l)) > NEAR_ALIKE)) _customLevels.push(l);
  });
  return _customLevels;
}
// From left to right; empty when nothing is chosen.
function deckColours() {
  if (!state.activeToggles.size) return [];
  const preset = PRESETS[state.activePreset];
  return preset ? [preset.color] : customLevels().map(l => labelColor(levelColor(l)));
}

// A saved evening brings its deck back: the name, and the limits that go with it. Everything and Balanced come
// back with the categories they have now, so a game saved before such a deck changed matches its name again;
// After Dark stays as it was saved.
function adoptPreset(mode) {
  state.activePreset = PRESETS[mode] ? mode : '';
  _lastPreset = state.activePreset || 'open';
  _listedPreset = isFixedSet() ? 'open' : _lastPreset;
  if (!EXACT_PRESETS.includes(state.activePreset)) return;
  const dark = l => SAFE_BLOCKED_LEVELS.includes(l);
  state.activeToggles = new Set([...[...presetSelection(PRESETS[mode])].filter(l => !dark(l)), ...[...state.activeToggles].filter(dark)]);
}

// ── What the app opens on (config.js DEFAULT_SELECTION) ──
function applyDefaultSelection() {
  const d = window.DEFAULT_SELECTION || { mode: 'preset', preset: 'balanced' };
  const opens = d.mode === 'preset' ? d.preset : 'open';
  applyPreset(WORKPLACE_MODE ? 'work' : opens);
  if (d.mode !== 'preset') {
    state.activePreset = _lastPreset = _listedPreset = '';   // a chapter set or everything is no deck of its own
    state.activeToggles.clear();
    if (d.mode === 'chapters') setLevels(d.chapters.flatMap(id => CHAPTER_LEVELS[id]).filter(l => DECK_LEVELS.has(l)), true);
    else setLevels(Object.keys(CATEGORIES).filter(l => categoryShown(l) && !OPT_IN_ONLY.includes(l)), true);
  }
  intentFocus = d.lean ?? PRESETS[d.preset]?.lean ?? 0;
}
