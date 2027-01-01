// What the app keeps: the game that was playing, saved games, favourites, and files.

import { readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export default ({ check, assert, openApp, PHONE, COMPUTER, ROOT }) => {
  const draw = async (page, n) => { for (let i = 0; i < n; i++) await page.locator('#btnNext').click(); };
  const press = async (page, what) => { await page.locator(`#sheet .page:not(.leaving) [data-do="${what}"]`).first().click(); await page.waitForTimeout(280); };
  const menuTo = async (page, ...pages) => {
    await page.locator('#btnMenu').click(); await page.waitForTimeout(350);
    for (const to of pages) { await page.locator(`#sheet .page:not(.leaving) [data-to="${to}"]`).first().click(); await page.waitForTimeout(350); }
  };
  const facts = page => page.evaluate(() => ({ log: state.sessionLog.map(c => c.id).join(), hand: state.visibleDeck.map(c => c.id).join(), at: state.currentIndex, active: state.activeSessionId, names: getStoredSessions().map(s => s.name), favs: state.favourites.map(c => c.id).join() }));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  check('the game that was playing waits under the start card, and the first press only lifts it', {}, async page => {
    await draw(page, 3);
    const before = await facts(page);
    await page.reopen();
    assert(await page.evaluate(() => tableView().kind === 'start'), 'the app did not open on the start card');
    await draw(page, 1);
    assert(same(await facts(page), before) && await page.evaluate(() => tableView().kind === 'card'), 'the first press did more than lift the start card');
  });

  check('each version opens as itself after a game in another one: its own deck, its own game, its own home-screen icon', {}, async page => {
    const at = async profile => {
      await page.goto(page.url0 + (profile ? `?profile=${profile}` : ''));
      await page.waitForFunction(() => document.readyState === 'complete' && typeof tableView === 'function');
      return page.evaluate(async () => {
        const href = document.querySelector('link[rel="manifest"]').href, manifest = await (await fetch(href)).json();
        return { deck: deckName(), log: state.sessionLog.length, saved: getStoredSessions().length, dark: [...state.activeToggles, ...state.visibleDeck.map(c => c.level)].some(l => SAFE_BLOCKED_LEVELS.includes(l)), id: manifest.id, opens: new URL(manifest.start_url, href).search };
      });
    };
    const fresh = [await at('work'), await at('editor')].map(v => v.deck).join();
    assert(fresh === 'Coworkers,Everything', `a first visit opens on ${fresh}`);
    await at('');
    await page.evaluate(() => { openAfterDark(); pickDeck('partner'); setLevels(['flesh', 'carnal'], true); selectionChanged(); NEXT_GUARD_MS.draw = 0; nextCard(); nextCard(); storeCurrentSession('Us'); autoSaveSession(); });
    const work = await at('work'), dev = await at('editor'), main = await at('');
    assert(work.deck === 'Coworkers' && !work.log && !work.saved && !work.dark && work.opens === '?profile=work', `work: ${JSON.stringify(work)}`);
    assert(dev.deck === 'Everything' && !dev.log && dev.saved === 1 && dev.opens === '?profile=editor', `dev: ${JSON.stringify(dev)}`);
    assert(main.deck === 'Partner' && main.log > 0 && main.saved === 1 && main.opens === '', `main: ${JSON.stringify(main)}`);
    assert(new Set([work.id, dev.id, main.id]).size === 3, 'two versions install as the same app');
    const game = await page.evaluate(() => serializeSession());
    await at('work');
    const opened = await page.evaluate(data => { restoreSessionData(data); return { safe: state.safeMode, dark: [...state.activeToggles, ...[...state.visibleDeck, ...state.fullDeck, ...state.sessionLog].map(c => c.level)].some(l => SAFE_BLOCKED_LEVELS.includes(l)) }; }, game);
    assert(opened.safe && !opened.dark, `After Dark came into the work version with a game: ${JSON.stringify(opened)}`);
  });

  check('a restored game shows its own deck and line: Custom, and a named one', {}, async page => {
    const words = () => page.evaluate(() => `${document.getElementById('deckName').textContent}|${document.getElementById('deckLine').textContent}`);
    await page.evaluate(() => { selectAll(); drawFirstCard(); }); await page.reopen();
    assert((await words()) === 'Custom|Off script.', `Custom came back as ${await words()}`);
    await page.evaluate(() => { pickDeck('friends'); initDeck(); drawFirstCard(); }); await page.reopen();
    assert((await words()) === 'Friends|Getting to know another side.', `Friends came back as ${await words()}`);
  });

  check('After Dark never shows in the work version: not in Favourites, a link or an opened list, and the stars stay', {}, async page => {
    const ids = await page.evaluate(() => {
      const one = level => ALL_CARDS.find(c => c.level === level), dark = one('flesh'), light = one('culture');
      [dark, light].forEach(c => toggleFavourite(c));
      return { dark: dark.id, light: light.id, list: `1. [x]\n${dark.question}\n2. [x]\n${light.question}` };
    });
    const at = async query => { await page.goto(page.url0 + query); await page.waitForFunction(() => document.readyState === 'complete' && typeof tableView === 'function'); };
    await at(`?profile=work&q=${ids.dark},${ids.light}`);
    const hand = await page.evaluate(() => state.visibleDeck.map(c => c.id).join());
    assert(hand === `${ids.light}`, `a link drew ${hand}`);
    await at('?profile=work');
    await menuTo(page, 'favourites');
    const work = await page.evaluate(({ list }) => {
      const shown = menuPage.favourites.map(c => c.id).join(), count = shownFavourites().length;
      toggleFavourite(ALL_CARDS.find(c => c.level === 'home'));
      openListFile(list);
      return { shown, count, log: state.sessionLog.map(c => c.id).join() };
    }, ids);
    assert(work.shown === `${ids.light}` && work.count === 1 && work.log === `${ids.light}`, JSON.stringify(work));
    await at('');
    const main = await page.evaluate(() => shownFavourites().map(c => c.id));
    assert(main.length === 3 && main.includes(ids.dark), `main kept ${main.join()}`);
  });

  check('About stays where it was put when the app is opened again; an older save takes the deck\'s own place', {}, async page => {
    await page.evaluate(() => { pickDeck('solo'); drawFirstCard(); setLean(3); rebuildHand(); }); await page.reopen();
    assert(await page.evaluate(() => intentFocus) === .75, 'About moved');
    await page.evaluate(() => { const old = JSON.parse(localStorage.getItem('bu-session')); delete old.lean; localStorage.setItem('bu-session', JSON.stringify(old)); }); await page.reopen();
    assert(await page.evaluate(() => intentFocus) === -1, 'an older save lost the deck\'s place');
  });

  for (const [label, screen] of [['a phone', PHONE], ['a computer', COMPUTER]]) check(`Save says so when there is no room left to save in, on ${label}`, screen, async page => {
    await draw(page, 1);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await menuTo(page); await press(page, 'save');
    assert(await page.evaluate(() => !state.activeSessionId && !getStoredSessions().length), 'it counts as saved');
    assert(await page.locator('#sheet .page [data-do="save"]').isEnabled(), 'Save went out as if it had worked');
    const says = () => page.evaluate(() => { const note = document.getElementById('note'), box = note.getBoundingClientRect(); return { text: document.getElementById('noteText').textContent, seen: note.classList.contains('visible') && note.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)) }; });
    await page.waitForTimeout(400);
    let note = await says(); assert(note.seen && note.text === 'Not saved. Your device is full.', `on the Menu: ${JSON.stringify(note)}`);
    await page.evaluate(() => hideNote()); await page.locator('#sheet .page [data-to="played"]').first().click(); await page.waitForTimeout(500);
    await press(page, 'save'); await page.waitForTimeout(400);
    note = await says(); assert(note.seen && note.text === 'Not saved. Your device is full.', `in Played: ${JSON.stringify(note)}`);
  });

  check('Start over starts a new list and leaves the saved game as it was; Undo puts everything back', {}, async page => {
    await draw(page, 3);
    await page.evaluate(() => toggleFavourite());
    await menuTo(page); await press(page, 'save');
    const before = await facts(page);
    assert(before.names.length === 1 && before.active, 'Save kept nothing');
    await press(page, 'startOver');
    assert(await page.evaluate(() => !state.sessionLog.length && !state.activeSessionId && tableView().kind === 'start'), 'Start over did not start over');
    await page.locator('#noteUndo').click();
    assert(same(await facts(page), before), `Undo: ${JSON.stringify([before, await facts(page)])}`);
    await menuTo(page); await press(page, 'startOver'); await draw(page, 2);
    assert(await page.evaluate(() => getStoredSessions()[0].data.sessionLog.length === 3), 'the new list was written into the saved game');
  });

  check('Start over and every kept note: Undo goes when something new is drawn', {}, async page => {
    await draw(page, 2); await menuTo(page); await press(page, 'startOver');
    assert(await page.locator('#noteUndo').isVisible(), 'no Undo');
    await draw(page, 1);
    assert(await page.evaluate(() => !noteUndo), 'Undo stayed after a new card');
  });

  // two saved games of 4 and 3 cards and a third of 2 that isn't saved, with Saved games open
  const threeGames = async page => {
    for (const n of [4, 3]) { await draw(page, n); await menuTo(page); await press(page, 'save'); await press(page, 'startOver'); }
    await draw(page, 2); await menuTo(page, 'played');
    const saved = page.locator('#sheet .page:not(.leaving) [data-to="saved"]');   // on a computer the games stand in Played itself
    if (await saved.count()) { await saved.click(); await page.waitForTimeout(350); }
  };
  const list = page => page.evaluate(() => [...document.querySelectorAll('#sheet .page:not(.leaving) .ev')].map(e => `${e.querySelector('.num').textContent}${e.matches('.on') ? '*' : ''}`).join());
  const pressGame = async (page, cards) => { await page.locator('#sheet .page:not(.leaving) .ev', { has: page.locator('.num', { hasText: new RegExp(`^${cards}$`) }) }).click(); await page.waitForTimeout(280); };
  const onTable = page => page.evaluate(() => state.sessionLog.length);

  for (const [label, screen] of [['a phone', PHONE], ['a computer', COMPUTER]]) check(`Saved games: a press puts that game on the table, keeps the one that was there and moves nothing, on ${label}`, screen, async page => {
    await threeGames(page);
    assert(await list(page) === '2*,3,4', `at first: ${await list(page)}`);
    await pressGame(page, 4);
    assert(await list(page) === '2,3,4*' && await onTable(page) === 4, `after a press: ${await list(page)}, ${await onTable(page)} on the table`);
    assert((await facts(page)).names.length === 3, 'the game that was not saved is gone');
    await pressGame(page, 2);
    assert(await list(page) === '2*,3,4' && await onTable(page) === 2, `and back: ${await list(page)}`);
    await pressGame(page, 3);
    await page.reopen();
    assert(await onTable(page) === 3, `the app opened again with ${await onTable(page)} cards`);
    await draw(page, 2);
    assert(await page.evaluate(() => getStoredSessions().map(s => s.data.sessionLog.length).join()) === '4,4,2', 'a new card went into another game');
  });

  check('Saved games: with no room to keep the game on the table, a press leaves it there and says so', {}, async page => {
    await threeGames(page);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await pressGame(page, 4);
    assert(await onTable(page) === 2 && await list(page) === '2*,3,4', 'the game that could not be kept is gone');
    assert((await page.locator('#noteText').textContent()) === 'Not saved. Your device is full.', 'no word about it');
  });

  for (const [label, screen] of [['a phone', PHONE], ['a computer', COMPUTER]]) check(`Saved games: Delete brings back the game played before it, or a fresh start; Undo puts it back on the table, on ${label}`, screen, async page => {
    await threeGames(page); await pressGame(page, 4);
    const before = await facts(page);
    await press(page, 'delete');
    assert(await list(page) === '2*,3' && await onTable(page) === 2, `after Delete: ${await list(page)}`);
    await page.locator('#noteUndo').click(); await page.waitForTimeout(150);
    assert(same(await facts(page), before) && await list(page) === '2,3,4*', `Undo: ${await list(page)}`);
    await press(page, 'delete'); await press(page, 'delete');
    assert(await list(page) === '3' && await onTable(page) === 0, `after both: ${await list(page)}`);
    await pressGame(page, 3);
    assert(await list(page) === '3*' && (await facts(page)).names.length === 1, 'a deleted game came back');
  });

  check('saved games: rename, and Escape keeps the old name', {}, async page => {
    await draw(page, 4); await menuTo(page); await press(page, 'save'); await page.locator('#sheet .page [data-to="played"]').first().click(); await page.waitForTimeout(350);
    await page.locator('#sheet .page:not(.leaving) [data-to="saved"]').click(); await page.waitForTimeout(350);
    await press(page, 'rename'); await page.keyboard.type('Oma & the <dog>'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    await press(page, 'rename'); await page.keyboard.type('Nope'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    assert((await facts(page)).names.join() === 'Oma & the <dog>' && await page.evaluate(() => sheetOpen()), `names: ${(await facts(page)).names}`);
    assert((await page.locator('#sheet .ev .say').first().textContent()) === 'Oma & the <dog>', 'the row does not show the new name');
  });

  check('two games of one day with the same deck are told apart by their time', {}, async page => {
    const titles = await page.evaluate(() => {
      const Now = Date;
      for (const hour of [20, 22]) {
        window.Date = /** @type {any} */ (class extends Now { constructor(...at) { super(...(at.length ? at : [2026, 11, 25, hour, 5])); } });
        drawFirstCard(); storeCurrentSession(); initDeck(); setActiveSessionId('');
      }
      window.Date = Now;
      return savedGames().map(g => g.title);
    });
    assert(titles.join('|') === 'Fri 25 Dec, 22:05|Fri 25 Dec, 20:05', `they are called ${titles.join('|')}`);
  });

  check('Select deck leaves the saved game that was playing exactly as it was', COMPUTER, async page => {
    await draw(page, 3); await menuTo(page); await press(page, 'save');
    const saved = () => page.evaluate(() => { const { data, name } = getStoredSessions()[0]; return `${name} ${data.activePreset} ${data.deckIds} ${data.position}`; });
    const before = await saved();
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await page.locator('#btnDeck').click(); await page.waitForTimeout(350);
    await page.locator('#sheet [data-do="pick"][data-id="friends"]').click(); await press(page, 'select');
    assert((await saved()) === before && await page.evaluate(() => !state.activeSessionId && state.activePreset === 'friends'), `the saved game changed: ${before} / ${await saved()}`);
  });

  check('a game as a file: a list anyone can read, and the whole game back from it on another device', {}, async page => {
    await draw(page, 4); await page.evaluate(() => toggleFavourite());
    await menuTo(page); await press(page, 'save'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await menuTo(page, 'played', 'saved'); await press(page, 'device');
    const [download] = await Promise.all([page.waitForEvent('download'), press(page, 'makeFile')]);
    const file = await download.path(), text = await readFile(file, 'utf8'), before = await facts(page);
    assert(text.startsWith(before.names[0]) && /^1\. \[/m.test(text) && text.includes('★'), 'the file is not a readable list');
    const other = await openApp();
    await menuTo(other, 'played', 'saved');
    const [chooser] = await Promise.all([other.waitForEvent('filechooser'), press(other, 'openFile')]);
    await chooser.setFiles(file); await other.waitForTimeout(400);
    const after = await facts(other);
    await other.context().close();
    assert(after.log === before.log && after.hand === before.hand && after.at === before.at && same(after.names, before.names), `opened as ${JSON.stringify(after)}`);
  });

  check('files that are odd or not ours: a quoted marker, a long or missing name, no cards, an older marker, plain text', {}, async page => {
    await draw(page, 2);
    const data = await page.evaluate(() => serializeSession()), first = data.sessionLog[0], game = mark => `— state (for ${mark}; you can ignore everything below this line) —`;
    const make = (name, d, mark = 'Open a file') => `${name}\nBetween Us\n\n1. [Culture]\n   ${d.sessionLog[0].question}\n\n${game(mark)}\n${JSON.stringify({ format: 'between-us-state', version: 2, data: d }, null, 2)}\n`;
    const open = async text => page.evaluate(t => { localStorage.removeItem('bu-sessions'); setActiveSessionId(''); state.sessionLog = []; const ok = openListFile(t); return { ok, log: state.sessionLog.length, names: getStoredSessions().map(s => s.name) }; }, text);
    const quoted = { ...data, sessionLog: [{ ...first, id: null, question: `${first.question} ${game('Open a file')}` }, data.sessionLog[1]] };
    let r = await open(make('Quoted', quoted)); assert(r.ok && r.log === 2 && r.names.join() === 'Quoted', `quoted marker: ${JSON.stringify(r)}`);
    r = await open(make('Older', data, 'Open a list')); assert(r.ok && r.names.join() === 'Older', `older marker: ${JSON.stringify(r)}`);
    r = await open(make('y'.repeat(200), data)); assert(r.names[0].length === 80, `a long name: ${r.names[0]?.length}`);
    r = await open(make('', data)); assert(r.names[0].length > 0, 'a missing name');
    const hand = (await facts(page)).hand;
    for (const bad of [make('Empty', { ...data, deckIds: [], fullDeckIds: [] }), 'just some text', '{oops', '{"format":"other"}']) { r = await open(bad); assert(!r.ok && !r.names.length, `opened: ${bad.slice(0, 30)}`); }
    assert((await facts(page)).hand === hand, 'a file that is not a game changed the hand');
    const file = path.join(os.tmpdir(), `bu-not-ours-${process.pid}.txt`);
    await writeFile(file, 'nothing here');
    await menuTo(page, 'played', 'saved');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press(page, 'openFile')]);
    await chooser.setFiles(file); await page.waitForTimeout(300);
    assert((await page.locator('#noteText').textContent()) === "That file isn't a Between Us game", 'no word about the file');
  });

  for (const [label, value] of [['null', 'null'], ['an object', '{"a":1}'], ['not JSON', '{oops'], ['entries without text', '[null, 5, {"level":"light"}]']]) {
    check(`damaged favourites (${label}): the app opens and Favourites is empty`, { storage: { 'bu-favourites': value } }, async page => {
      await menuTo(page, 'favourites');
      assert(/Nothing starred yet/.test(await page.locator('#sheet .page:not(.leaving)').textContent()), 'Favourites is not empty');
    });
  }

  check('a reworded card keeps its place, its star and its entry; a retired card leaves the hand and stays in the lists', {}, async page => {
    await draw(page, 3);
    const r = await page.evaluate(() => {
      const out = {};
      const second = state.visibleDeck[1];
      toggleFavourite(second);
      const data = JSON.parse(JSON.stringify(serializeSession()));
      out.keys = Object.keys(data).filter(k => /Questions$/.test(k));
      out.logHasIds = data.sessionLog.every(c => Number.isInteger(c.id) && c.question && c.level);
      out.favHasIds = JSON.parse(localStorage.getItem('bu-favourites')).every(c => Number.isInteger(c.id));
      // the wording is improved after the evening was saved
      const was = second.question;
      second.question = 'A reworded question, after the evening was saved';
        state.visibleDeck = []; state.fullDeck = []; state.sessionLog = []; state.favourites = [];
      restoreSessionData(data); loadFavourites();
      out.pos = state.currentIndex; out.expectPos = data.position;
      out.sameCards = state.visibleDeck.map(c => c.id).join() === data.deckIds.join();
      out.logWording = state.sessionLog[1].question;
      out.favWording = state.favourites[0].question;
      out.starred = isFavouriteCard(second);
      second.question = was;
      // a card retired after the save: left out of the hand, position follows the card the player was on
      const retired = { id: 90001, level: 'life', question: 'A question that was retired' };
      const withRetired = { ...data, deckIds: [data.deckIds[0], retired.id, ...data.deckIds.slice(1)], position: data.position + 1,
        sessionLog: [...data.sessionLog, retired], seenFrom: 0 };
      localStorage.setItem('bu-favourites', JSON.stringify([retired, ...JSON.parse(localStorage.getItem('bu-favourites'))]));
      restoreSessionData(withRetired); loadFavourites();
      out.retiredLeftOut = state.visibleDeck.length === data.deckIds.length && state.visibleDeck.every(c => c.id !== retired.id);
      out.samePlace = state.currentIndex === data.position && state.visibleDeck[state.currentIndex].id === data.deckIds[data.position];
      out.retiredLog = state.sessionLog.at(-1).question;
      out.retiredFav = state.favourites[0].question;
      out.retiredNeverSeen = !state.loggedQuestions.has(null);
        return out;
    });
    assert(!r.keys.length && r.logHasIds && r.favHasIds, `saved by wording: ${r.keys}`);
    assert(r.sameCards && r.pos === r.expectPos, `restored hand: ${JSON.stringify(r)}`);
    assert(r.logWording.startsWith('A reworded question') && r.favWording.startsWith('A reworded question') && r.starred, `wording: "${r.logWording}" / "${r.favWording}"`);
    assert(r.retiredLeftOut && r.samePlace && r.retiredLog === 'A question that was retired' && r.retiredFav === 'A question that was retired', `retired: ${JSON.stringify(r)}`);
  });

  check('older saves that hold the wording still open, and are written with numbers from then on', {}, async page => {
    await draw(page, 2);
    const r = await page.evaluate(() => {
      const [a, b, c] = state.visibleDeck;
      const out = {};
      const legacy = {
        deckQuestions: [a.question, 'A question no card has any more', b.question.toUpperCase() + '  ', c.question],
        fullDeckQuestions: [a.question, b.question, c.question],
        position: 3, toggles: [...state.activeToggles], randomMode: 'wild', cardLimit: 5, activePreset: state.activePreset,
        sessionLog: [{ question: a.question, level: a.level }, { question: 'A question no card has any more', level: 'life' }],
        seenFrom: 0, skippedSeen: [c.question], handNo: 2, sitOut: { [b.question]: 9, 'not a card': 9 },
      };
      localStorage.setItem('bu-favourites', JSON.stringify([{ question: a.question, level: a.level }, { question: 'A question no card has any more', level: 'life' }]));
      state.visibleDeck = []; state.fullDeck = []; state.sessionLog = []; state.favourites = [];
      restoreSessionData(JSON.parse(JSON.stringify(legacy))); loadFavourites();
      out.deck = state.visibleDeck.map(x => x.id).join() === [a, b, c].map(x => x.id).join();
      out.pos = state.currentIndex; out.onC = state.visibleDeck[state.currentIndex]?.id === c.id;
      out.full = state.fullDeck.length;
      out.log = state.sessionLog.map(x => [x.id, x.question === a.question || x.question]);
      out.skipped = [...state.skippedSeen].join() === String(c.id);
      out.sit = JSON.stringify(state.sitOut) === JSON.stringify({ [b.id]: 9 });
      out.favs = state.favourites.map(x => x.id === a.id ? 'live' : x.id === null ? x.question : 'other');
      out.starred = isFavouriteCard(a);
      const saved = JSON.parse(JSON.stringify(serializeSession()));
      out.rewritten = Array.isArray(saved.deckIds) && saved.deckQuestions === undefined && saved.sessionLog[0].id === a.id;
      return out;
    });
    assert(r.deck && r.onC && r.pos === 2 && r.full === 3, `old hand: ${JSON.stringify(r)}`);
    assert(r.log.length === 2 && Number.isInteger(r.log[0][0]) && r.log[0][1] === true && r.log[1][0] === null, `old log: ${JSON.stringify(r.log)}`);
    assert(r.skipped && r.sit && r.favs.join('|') === 'live|A question no card has any more' && r.starred && r.rewritten, JSON.stringify(r));
  });

  check('older saves are rewritten once at load; a later rewording keeps the star and the card', {}, async page => {
    const old = await page.evaluate(() => {
      const [a, b, c] = ALL_CARDS.filter(x => x.level === 'life');
      const data = { deckQuestions: [a.question, b.question, c.question], fullDeckQuestions: [a.question, b.question, c.question], position: 1, toggles: ['life'], randomMode: 'wild', cardLimit: 5, activePreset: '',
        sessionLog: [{ question: a.question, level: a.level }, { question: 'Gone for good', level: 'life' }], seenFrom: 0, skippedSeen: [c.question], handNo: 1, sitOut: { [c.question]: 4 }, savedAt: new Date().toISOString() };
      localStorage.setItem('bu-session', JSON.stringify(data));
      localStorage.setItem('bu-sessions', JSON.stringify([{ id: 'sess-old', name: 'Old evening', savedAt: data.savedAt, data }]));
      localStorage.setItem('bu-favourites', JSON.stringify([{ question: b.question, level: b.level }, { question: ` ${b.question.toUpperCase()} `, level: b.level }, { question: 'Gone for good', level: 'life' }]));
      return { ids: [a.id, b.id, c.id], bq: b.question };
    });
    await page.reopen();
    const read = () => page.evaluate(() => ['bu-session', 'bu-sessions', 'bu-favourites'].map(k => localStorage.getItem(k)));
    const raw = await read(), [session, sessions, favs] = raw.map(s => JSON.parse(s));
    const inIds = d => d.deckIds?.join() === old.ids.join() && d.fullDeckIds?.join() === old.ids.join() && d.deckQuestions === undefined && d.position === 1
      && d.sessionLog[0].id === old.ids[0] && d.sessionLog[1].id === null && d.skippedSeen.join() === String(old.ids[2]) && d.sitOut[old.ids[2]] === 4;
    assert(inIds(session) && inIds(sessions[0].data), 'saves not in number form after load');
    assert(favs.length === 2 && favs[0].id === old.ids[1] && favs[1].id === null, `favourites after load: ${JSON.stringify(favs)}`);
    await page.reopen();
    assert(same(await read(), raw), 'a second load wrote the saves again');
    const questions = await readFile(path.join(ROOT, 'questions.js'), 'utf8');
    await page.route('**/questions.js*', route => route.fulfill({ contentType: 'text/javascript', body: questions.replace(old.bq.replace(/"/g, '\\"'), 'Reworded after the move to numbers') }));
    await page.reopen();
    const r = await page.evaluate(() => { openStoredSession('sess-old'); return { fav: state.favourites[0].question, starred: isFavouriteCard(state.visibleDeck[1]), at: shownCard().question }; });
    assert(r.fav === 'Reworded after the move to numbers' && r.starred && r.at === r.fav, `after the rewording: ${JSON.stringify(r)}`);
  });
};
