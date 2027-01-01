// ── FILES ────────────────────────────────────────────────────────────────────
// A game as a file, to take it to another device, and back again; and Start over with its Undo.

// One file for a whole game: its name, the numbered list anyone can read, and at the very end the game's state
// (serializeSession(), the one definition of what a game captures) in a block a reader can ignore.
const STATE_FILE_FORMAT = 'between-us-state';
const STATE_BLOCK_MARK = '— state (for Open a file; you can ignore everything below this line) —';
// the marker of files made before the button was called Open a file
const OLD_STATE_BLOCK_MARK = '— state (for Open a list; you can ignore everything below this line) —';
function saveGameFile({ name, cards, data }) {
  if (!cards.length) return;
  const lines = cards.map((c, i) => `${i + 1}. [${LEVEL_LABELS[c.level] || c.level}]${isFavouriteCard(c) ? ' ★' : ''}\n   ${c.question}`).join('\n\n');
  // version 2 holds cards by question number (deckIds); version 1 held their wording (deckQuestions); openGameFile reads both
  const stateBlock = JSON.stringify({ format: STATE_FILE_FORMAT, version: 2, data }, null, 2), rule = '─'.repeat(40);
  const text = `${name}\nBetween Us — ${new Date().toLocaleDateString()}\n${rule}\n\n${lines}\n\n${rule}\n${STATE_BLOCK_MARK}\n${stateBlock}\n`;
  const link = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  link.href = url;
  link.download = `between-us-${new Date().toISOString().slice(0, 10)}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showNote('Saved as a file');
}

// The state in a file, when it is one this app wrote and holds a hand: otherwise null.
function stateFileData(file) {
  return file?.format === STATE_FILE_FORMAT && (file.data?.deckIds ?? file.data?.deckQuestions)?.length ? file.data : null;
}
function parseJSON(text) { try { return JSON.parse(text); } catch (error) { console.warn('Could not read the state in this file:', error); return null; } }

// The game on the table is kept before another one takes its place. False: it could not be, and would be lost.
function keepCurrentGame() {
  if (!state.sessionLog.length || state.activeSessionId) return true;
  if (!storeCurrentSession()) return false;
  showNote('Your last game is kept in Played');
  return true;
}
// A whole game back from its file, added to the saved games under its name as the one playing now.
function openGameFile(text) {
  // the marker is a line of its own, and the state is by design the last thing in the file: a question that
  // quotes the marker sits inside a line of text or a JSON string, never alone on a line
  const [at, line] = [STATE_BLOCK_MARK, OLD_STATE_BLOCK_MARK].map(mark => /** @type {const} */ ([text.lastIndexOf(`\n${mark}\n`), `\n${mark}\n`])).reduce((a, b) => (b[0] > a[0] ? b : a));
  const data = stateFileData(parseJSON(text.slice(at + line.length)));
  if (!data) return false;
  const name = text.split('\n')[0].trim().slice(0, 80);
  keepCurrentGame();
  if (!restoreSessionData(data)) return false;
  setActiveSessionId('');
  storeCurrentSession(name || autoSessionName());
  return true;
}
// What Open a file does with a file's text: true when it was a Between Us game and is now open.
function openListFile(text) {
  if (text.includes(STATE_BLOCK_MARK) || text.includes(OLD_STATE_BLOCK_MARK)) return openGameFile(text);
  // an older state file restores the selection, settings and position
  if (text.trimStart().startsWith('{')) {
    const data = stateFileData(parseJSON(text));
    if (!data) return false;
    keepCurrentGame();
    return restoreSessionData(data);
  }
  const imported = [];
  text.split('\n').forEach((line, i, all) => {
    const question = /^\d+\. \[/.test(line.trim()) && all[i + 1]?.trim();
    if (question) imported.push(currentEntry({ question, level: 'deep' }));
  });
  if (!imported.length) return false;
  const cards = imported.filter(c => !lockedOut(c.level));
  keepCurrentGame();
  setActiveSessionId('');
  lookingBack = null;
  Object.assign(state, { pastHands: [], sessionLog: cards, seenFrom: 0, loggedQuestions: new Set(cards.map(c => c.id).filter(Number.isInteger)) });
  return true;
}
/** @param {() => void} opened  what to do once a file is open */
function chooseGameFile(opened) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.txt,.json,text/plain,application/json';
  input.onchange = async () => {
    const text = await input.files[0]?.text();
    if (!text) return;
    if (openListFile(text)) opened();
    else showNote("That file isn't a Between Us game");
  };
  input.click();
}

// Everything on the table, for an Undo: the hand and its order, the card, the list, the stars and the saved game it was playing.
const tableNow = () => ({ session: restorableSession(), log: state.sessionLog, activeSessionId: state.activeSessionId, handStarred: new Set(state.handStarred) });
function putTableBack(was) {
  setActiveSessionId(was.activeSessionId);
  restoreSessionData(was.session);
  state.sessionLog = was.log;
  state.handStarred = was.handStarred;
  autoSaveSession();
  refresh();
}
// Every card back in, a new list and a fresh hand. A saved game stays as it was.
function clearTable() {
  setActiveSessionId('');
  Object.assign(state, { sessionLog: [], seenFrom: 0, pastHands: [] });
  lookingBack = null;
  state.skippedSeen.clear();
  dropBroughtBack();
  startCovered = false;
  initDeck();
  autoSaveSession();
  refresh();
}
function startOver() {
  const was = tableNow();
  clearTable();
  showNote('Every card back in', { undo: () => putTableBack(was) });
}
