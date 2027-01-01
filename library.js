// ── LIBRARY ──────────────────────────────────────────────────────────────────
// The favourites: read from and kept in localStorage. The Menu (menu-sheet.js) draws the list.


/* Saved list from localStorage, or [] when nothing usable is stored: missing,
   unreadable, not JSON, not a list. Entries without a level and question are dropped. Each entry comes
   back as {id, level, question}: by its id, or (saved before cards had numbers) by its wording once;
   a card since retired keeps the wording it was saved with. Two entries for one card become one. A list
   with entries from before cards had numbers is written back at once with their numbers (saved wording kept),
   so the wording match happens only once. */
function readSavedCards(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(saved)) return [];
    const valid = saved.filter(c => typeof c?.question === 'string' && typeof c?.level === 'string');
    const seen = new Set();
    const kept = valid.map(c => ({ saved: c, entry: currentEntry(c) }))
      .filter(({ entry }) => { const k = entry.id ?? `q:${entry.question}`; return !seen.has(k) && seen.add(k); });
    if (kept.length !== valid.length || valid.some(c => !('id' in c))) {
      try { localStorage.setItem(key, JSON.stringify(kept.map(({ saved: c, entry }) => ({ ...c, id: entry.id })))); }
      catch (error) { console.warn(`Could not write "${key}" with card numbers:`, error); }
    }
    return kept.map(({ entry }) => entry);
  } catch (error) {
    console.warn(`Ignoring unreadable saved data "${key}":`, error);
    return [];
  }
}

/* Where a card (or a log entry) sits in the favourites, or -1. Entries are matched by id; an old entry no card
   matched has none, so it is matched by its saved wording. */
function favouriteIndex(c) {
  if (!c) return -1;
  return state.favourites.findIndex(f => Number.isInteger(c.id) ? f.id === c.id : (!Number.isInteger(f.id) && f.question === c.question));
}
// What this version shows. The list itself stays whole: all versions share it, and a star must not get lost here.
const shownFavourites = () => state.favourites.filter(c => !lockedOut(c.level));
function isFavouriteCard(c) { return favouriteIndex(c) >= 0; }

function loadFavourites() {
  state.favourites = readSavedCards('bu-favourites');
}

// Stars or unstars a card. No argument: the card on the table.
function toggleFavourite(forCard) {
  const card = forCard ?? shownCard();
  if (!card) return;
  const at = favouriteIndex(card);
  if (at >= 0) { state.favourites.splice(at, 1); state.handStarred.delete(card.id); }
  else { state.favourites.push(entryOf(card)); state.handStarred.add(card.id); }
  try { localStorage.setItem('bu-favourites', JSON.stringify(state.favourites)); }
  catch (error) { console.warn('Could not save favourites:', error); }
  refresh();
}
