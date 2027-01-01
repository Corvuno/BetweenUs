// ── SESSION ──────────────────────────────────────────────────────────────────
// The session log (addToLog), the ephemeral autosave slot, and the
// multi-slot "Sessions" store: separate saved sessions (e.g. one per person/
// pairing you play with) that each keep their own deck/position/settings and
// don't overwrite each other. serializeSession()/restoreSessionData() are the
// single source of truth for what a saved session captures and how it's put
// back, shared by the ephemeral autosave and every named slot.

// Each version (config.js, BUILD PROFILE) keeps its own evening, so its link opens that version and never the
// evening another one left behind. The work version keeps its own saved games too: one from the main version can
// hold After Dark. The main version's names carry no ending; it shares its saved games with the dev version.
const OWN = { work: '-work', editor: '-dev' }[window.BUILD_PROFILE] ?? '';
const STORE = { evening: `bu-session${OWN}`, active: `bu-active-session-id${OWN}`, saved: WORKPLACE_MODE ? 'bu-sessions-work' : 'bu-sessions' };

// ── LOG ───────────────────────────────────────────────────────────────────────
function addToLog(card) {
  if (!card) return;
  if (state.loggedQuestions.has(card.id)) return;   // re-visiting via prev/next must not re-log
  state.loggedQuestions.add(card.id);
  /* Three can set a card already seen this pass beside the unseen ones; if it is
     picked it is already in the history and counted as seen — no second entry */
  if (state.sessionLog.slice(Math.max(state.seenFrom || 0, 0)).some(c => c.id === card.id)) return;
  retireNote();   // an Undo would take this card away again
  state.sessionLog.push(entryOf(card));
}

/* What a saved evening holds: cards by their question number (deckIds, fullDeckIds, skippedSeen, sitOut), the
   log as {id, level, question}. Saves from before cards had numbers hold the wording (deckQuestions,
   fullDeckQuestions, wording in skippedSeen and sitOut); restoreSessionData reads both. */
function serializeSession() {
  return {
    deckIds: state.visibleDeck.map(c=>c.id),
    fullDeckIds: state.fullDeck.map(c=>c.id),
    pastIds: state.pastHands.map(hand => hand.map(c => c.id)),
    position: state.currentIndex, reached: state.reachedIdx, toggles:[...state.activeToggles],
    safeMode: state.safeMode, spiceMode: state.spiceMode, lean: intentFocus, randomMode: state.randomMode, cardLimit: state.cardLimit,
    activePreset: state.activePreset,
    sessionLog: window.LOG_PERSIST ? state.sessionLog : undefined,
    seenFrom: window.LOG_PERSIST ? state.seenFrom : undefined,
    skippedSeen: window.LOG_PERSIST ? [...state.skippedSeen] : undefined,
    handNo: window.LOG_PERSIST ? state.handNo : undefined,
    sitOut: window.LOG_PERSIST ? state.sitOut : undefined,
    savedAt: new Date().toISOString(),
  };
}

/* serializeSession() for putting back: at the end of a hand the position is the last card (the hand's end is not a card to
   come back to). Used by the file Save and by Start over's Undo. */
function restorableSession() {
  const data = serializeSession();
  if (data.deckIds.length && data.position >= data.deckIds.length) data.position = data.deckIds.length - 1;
  return data;
}

/* A saved reference to a card: its number, or (older saves) its wording. The live card's number, or undefined. */
function savedCardId(ref) {
  if (typeof ref === 'number') return ref;
  if (typeof ref === 'string' && /^\d+$/.test(ref)) return +ref;
  return cardByWording(ref)?.id;
}
const skippedSeenIds = refs => (Array.isArray(refs) ? refs : []).map(savedCardId).filter(Number.isInteger);
const sitOutById = sitOut => Object.fromEntries(Object.entries(sitOut && typeof sitOut === 'object' ? sitOut : {})
  .map(([ref, handNo]) => [savedCardId(ref), handNo]).filter(([id]) => Number.isInteger(id)));

/* A snapshot saved before cards had numbers (deckQuestions) in the numbered form, found by wording this one
   time; the log keeps its saved wording. Unmatched cards leave the hand, unmatched log entries keep id null.
   A snapshot that already has numbers comes back as it is. */
function numberedSession(data) {
  if (!data || data.deckIds || !Array.isArray(data.deckQuestions)) return data;
  const { deckQuestions, fullDeckQuestions, ...rest } = data;
  const hand = liveHand(deckQuestions, data.position);
  return { ...rest, deckIds: hand.cards.map(c => c.id), fullDeckIds: liveHand(fullDeckQuestions ?? deckQuestions).cards.map(c => c.id), position: hand.position,
    sessionLog: Array.isArray(data.sessionLog) ? data.sessionLog.map(c => ({ ...c, id: cardOfEntry(c)?.id ?? null })) : data.sessionLog,
    skippedSeen: Array.isArray(data.skippedSeen) ? skippedSeenIds(data.skippedSeen) : data.skippedSeen,
    sitOut: data.sitOut && typeof data.sitOut === 'object' ? sitOutById(data.sitOut) : data.sitOut };
}

// After Dark in a version that has none: a game opened from a file can still hold it.
const lockedOut = level => (MASTER_SAFE || WORKPLACE_MODE) && SAFE_BLOCKED_LEVELS.includes(level);

/* A saved hand's live cards. A card that is retired, locked out or no longer matches is left out, and the position moves
   with it so the player lands on the same card they were on. */
function liveHand(refs, position) {
  const cards = refs.map(ref => CARDS_BY_ID.get(savedCardId(ref)) ?? null).map(c => (c && lockedOut(c.level) ? null : c));
  const at = position ?? -1;
  return { cards: cards.filter(Boolean), position: at < 0 ? -1 : cards.slice(0, at).filter(Boolean).length };
}

// Shared by the silent boot-time resume and openStoredSession() — puts a
// serializeSession() snapshot back into state and shows it. True when it came back, false when it could not.
function restoreSessionData(data) {
  if (!data) return false;
  retireNote();
  try {
    state.safeMode=data.safeMode||MASTER_SAFE||WORKPLACE_MODE; state.spiceMode=data.spiceMode??SPICE_MODE;
    state.randomMode=data.randomMode||'wild'; state.cardLimit=data.cardLimit;
    // ignore keys that no longer exist (e.g. a retired category like "abyss")
    state.activeToggles=new Set((data.toggles||[]).filter(l => Object.prototype.hasOwnProperty.call(CATEGORIES, l) && !lockedOut(l)));
    adoptPreset(data.activePreset);
    intentFocus = data.lean ?? PRESETS[state.activePreset]?.lean ?? 0;   // older saves: where the deck puts it
    // restore session log
    if (window.LOG_PERSIST && Array.isArray(data.sessionLog)) {
      state.sessionLog = data.sessionLog.filter(c => typeof c?.question === 'string' && typeof c?.level === 'string' && !lockedOut(c.level)).map(currentEntry);
      state.seenFrom = Math.min(Math.max(+data.seenFrom || 0, 0), state.sessionLog.length);
      state.loggedQuestions = new Set(state.sessionLog.map(c => c.id).filter(Number.isInteger));
      state.skippedSeen = new Set(skippedSeenIds(data.skippedSeen));
      state.handNo = Math.max(+data.handNo || 0, 0);
      state.sitOut = sitOutById(data.sitOut);
    }
    const hand = liveHand(data.deckIds ?? data.deckQuestions ?? [], data.position);
    state.visibleDeck=hand.cards;
    state.fullDeck=liveHand(data.fullDeckIds ?? data.fullDeckQuestions ?? data.deckIds ?? data.deckQuestions ?? []).cards;
    state.currentIndex=hand.position;
    state.reachedIdx=Math.max(state.currentIndex, liveHand(data.deckIds ?? [], data.reached).position);
    state.pastHands = (Array.isArray(data.pastIds) ? data.pastIds : []).map(ids => liveHand(ids).cards).filter(cards => cards.length);
    lookingBack = null;
    closePicker();
    dropBroughtBack();
    startCovered = false;
    refresh();
    return true;
  } catch(e) { console.error('restoreSessionData:',e); return false; }
}

// ═══════════════════════════════════════════════════════════
// AUTO-SAVE — called on every card advance (deck.js)
// ═══════════════════════════════════════════════════════════
function autoSaveSession() {
  if (state.queryDeckActive) return;   // a ?Q= test deck never touches the real saved session
  if (!state.visibleDeck.length) return;
  try {
    const data = serializeSession();
    localStorage.setItem(STORE.evening, JSON.stringify(data));
    // Mirror into the bound stored slot, if any, so re-opening it later
    // (Played, under Saved) reflects the cards drawn since it was opened —
    // not just the moment it was stored.
    if (state.activeSessionId) {
      const list = getStoredSessions();
      const entry = list.find(s => s.id === state.activeSessionId);
      if (entry) {
        entry.data = data;
        entry.savedAt = data.savedAt;
        saveStoredSessions(list);
      } else {
        setActiveSessionId('');   // bound slot was deleted elsewhere
      }
    }
  } catch { /* storage full or blocked: this moment just isn't saved */ }
}

// Silent, automatic — no button to notice, no "Continue?" step. Called once
// at boot; if nothing was ever saved this is a no-op and the default preset
// draw from ui.js's init block stands.
function autoResumeSession() {
  getStoredSessions();   // reading the saved evenings rewrites any from before card numbers, once
  try { state.activeSessionId = localStorage.getItem(STORE.active) || ''; }
  catch { state.activeSessionId = ''; }
  try {
    const v = localStorage.getItem(STORE.evening);
    if (!v) return;
    const data = JSON.parse(v);
    const numbered = numberedSession(data);
    if (numbered !== data) localStorage.setItem(STORE.evening, JSON.stringify(numbered));   // found by wording once, then kept by number
    restoreSessionData(numbered);
  } catch(e) { console.error('autoResumeSession:',e); }
}

// ═══════════════════════════════════════════════════════════
// NAMED SESSIONS — multiple independent saved slots (bu-sessions), so
// playing with one person doesn't overwrite where you left off with another.
// ═══════════════════════════════════════════════════════════
function getStoredSessions() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE.saved) || '[]');
    const numbered = list.map(s => { const data = numberedSession(s.data); return data === s.data ? s : { ...s, data }; });
    if (numbered.some((s, i) => s !== list[i])) saveStoredSessions(numbered);   // evenings from before card numbers are rewritten once
    return numbered;
  } catch { return []; }
}
// Whether it was kept: storage can be full or blocked, and then the list stays as it was.
let storageFull = false;
function saveStoredSessions(list) {
  try { localStorage.setItem(STORE.saved, JSON.stringify(list)); return true; } catch (error) { storageFull = /quota/i.test(error.name); return false; }
}
function setActiveSessionId(id) {
  state.activeSessionId = id || '';
  try {
    if (id) localStorage.setItem(STORE.active, id);
    else localStorage.removeItem(STORE.active);
  } catch { /* storage blocked: only this visit remembers */ }
}
// The evening's name: the saved one it is playing, or the name Save for later would give it.
function eveningName() {
  const saved = state.activeSessionId && getStoredSessions().find(s => s.id === state.activeSessionId);
  return saved ? saved.name : autoSessionName();
}
function autoSessionName() {
  const now = new Date(), date = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });   // two games of one day are told apart by it
  return `${deckName()} · ${date.replace(',', '')}, ${time}`;
}

// Stores what's currently live as a named slot. If a slot is already bound
// (state.activeSessionId), updates that same slot in place rather than
// creating a duplicate — matches "open it, keep playing, it stays live".
function storeCurrentSession(customName) {
  if (!state.visibleDeck.length) return null;
  const list = getStoredSessions();
  const data = serializeSession();
  const existing = state.activeSessionId ? list.find(s => s.id === state.activeSessionId) : null;
  let id;
  if (existing) {
    existing.data = data;
    existing.savedAt = data.savedAt;
    if (customName) existing.name = customName;
    id = existing.id;
  } else {
    id = 'sess-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    list.push({ id, name: customName || autoSessionName(), savedAt: data.savedAt, data });
  }
  if (!saveStoredSessions(list)) return null;
  setActiveSessionId(id);
  return id;
}

function renameStoredSession(id, name) {
  if (!name || !name.trim()) return;
  const list = getStoredSessions();
  const entry = list.find(s => s.id === id);
  if (!entry) return;
  entry.name = name.trim();
  saveStoredSessions(list);
}

// Returns what Delete's Undo needs to put the evening back: the entry, its place in the list, and whether it was playing now.
function deleteStoredSession(id) {
  const all = getStoredSessions();
  const at = all.findIndex(s => s.id === id);
  if (at < 0) return null;
  const entry = all[at];
  const wasActive = state.activeSessionId === id;
  saveStoredSessions(all.filter(s => s.id !== id));
  if (wasActive) setActiveSessionId('');
  return { entry, at, wasActive };
}

// Delete's Undo: the whole entry back at its place, with the playing-now link if it had one.
function putBackStoredSession({ entry, at, wasActive }) {
  const list = getStoredSessions();
  list.splice(Math.min(at, list.length), 0, entry);
  saveStoredSessions(list);
  if (wasActive) setActiveSessionId(entry.id);
}

// Select deck starts a fresh hand: the saved game that was playing goes back to how it was when The Deck opened,
// before its presses reached it.
function putBackSavedData({ id, data }) {
  const list = getStoredSessions(), entry = list.find(s => s.id === id);
  if (!entry) return;
  Object.assign(entry, { data, savedAt: data.savedAt });
  saveStoredSessions(list);
}

// Loads a stored slot into the live view and binds it as active — from here
// on, autoSaveSession() keeps writing new cards back into this same slot. It is also what the app opens with
// next time, before anything new is drawn from it.
function openStoredSession(id) {
  const entry = getStoredSessions().find(s => s.id === id), was = state.activeSessionId;
  if (!entry) return false;
  setActiveSessionId(id);   // first, so what restoring draws already knows which game it is
  if (!restoreSessionData(entry.data)) { setActiveSessionId(was); return false; }
  try { localStorage.setItem(STORE.evening, JSON.stringify(entry.data)); } catch { /* storage full or blocked: this moment just isn't saved */ }
  return true;
}
