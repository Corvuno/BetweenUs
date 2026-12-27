// The Deck and the Menu, with what opens from it.

export default ({ check, assert, openApp, PHONE, COMPUTER }) => {
  const SLIDE_MS = 380;
  const page$ = '#sheet .page:not(.leaving)';
  const wait = page => page.waitForTimeout(SLIDE_MS);
  const draw = async (page, n) => { for (let i = 0; i < n; i++) await page.locator('#btnNext').click(); };
  const open = async (page, name, ...to) => {
    await page.locator(name === 'deck' ? '#btnDeck' : '#btnMenu').click(); await wait(page);
    for (const t of to) { await page.locator(`${page$} [data-to="${t}"]`).first().click(); await wait(page); }
  };
  const act = async (page, what) => { await page.locator(`${page$} ${what}`).first().click(); await page.waitForTimeout(120); };
  const text = page => page.locator(page$).textContent();
  const facts = page => page.evaluate(() => ({ open: sheetOpen(), name: sheet.name, deck: deckName(), kind: tableView().kind, at: state.currentIndex }));

  for (const [name, size] of [['a phone', PHONE], ['a computer', COMPUTER]]) {
    check(`the back arrow and the cross in a sheet can be pressed all over: ${name}`, size, async page => {
      await page.evaluate(() => openSheet('menu')); await page.waitForTimeout(500);
      for (const to of ['played', 'favourites', 'ways']) {
        await page.locator(`#sheet [data-to="${to}"]`).click(); await page.waitForTimeout(500);
        const dead = await page.evaluate(() => [...document.querySelectorAll('#sheet .page:last-child .sh-sign')].filter(b => {
          const r = b.getBoundingClientRect(), points = [.1, .3, .5, .7, .9];
          return points.some(x => points.some(y => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)?.closest('button') !== b));
        }).map(b => b.getAttribute('aria-label')));
        assert(!dead.length, `${to}: something lies over ${dead.join(' and ')}`);
        await page.locator('#sheet .bk').click(); await page.waitForTimeout(500);
        assert(await page.evaluate(() => sheet.name) === 'menu', `${to}: the arrow did not go back`);
      }
    });
  }

  check('the Menu opens and closes by Escape, a press beside it and the phone\'s back button, one step at a time', {}, async page => {
    await open(page, 'menu', 'ways'); await page.keyboard.press('Escape'); await wait(page);
    let r = await facts(page); assert(r.open && r.name === 'menu', `Escape on Ways to play: ${JSON.stringify(r)}`);
    await page.keyboard.press('Escape'); await wait(page); assert(!(await facts(page)).open, 'Escape on the Menu');
    await open(page, 'menu', 'played'); await page.goBack(); await wait(page);
    r = await facts(page); assert(r.open && r.name === 'menu', `back on Played: ${JSON.stringify(r)}`);
    await page.goBack(); await wait(page); assert(!(await facts(page)).open && page.url() === page.url0, 'back on the Menu');
    await open(page, 'menu'); await page.locator('#dim').click({ position: { x: 20, y: 20 } }); await wait(page);
    assert(!(await facts(page)).open && (await facts(page)).kind === 'start', 'a press beside the Menu');
    await open(page, 'menu'); await page.keyboard.press('Escape'); await wait(page);
    const depth = await page.evaluate(() => [history.state?.buLayer ?? false, sheetOpen()].join());
    assert(depth === 'false,false', `closing by its own control left a step behind: ${depth}`);
  });

  check('while a sheet is open the card screen rests, and focus returns to what opened it', COMPUTER, async page => {
    await open(page, 'menu');
    assert(await page.evaluate(() => document.getElementById('table').inert && document.getElementById('sheet').contains(document.activeElement)), 'focus is not in the sheet');
    await page.keyboard.press('ArrowRight'); assert((await facts(page)).at === -1, 'an arrow key drew a card behind the sheet');
    await page.keyboard.press('Escape'); await wait(page);
    assert(await page.evaluate(() => document.activeElement?.id) === 'btnMenu', 'focus did not return');
  });

  for (const [name, size] of [['a phone', PHONE], ['a computer', COMPUTER]]) {
    check(`After Dark in or out keeps Everything and Balanced by name, also after reopening: ${name}`, size, async page => {
      await draw(page, 1);
      const shown = () => page.evaluate(() => `${document.getElementById('deckName').textContent}, ${SAFE_BLOCKED_LEVELS.filter(l => state.activeToggles.has(l)).length} dark`);
      const is = async (want, when) => { const now = await shown(); assert(now === want, `${when}: ${now}, not ${want}`); };
      const dark = '[data-do="chapter"][data-id="afterdark"]', surface = '[data-do="chapter"][data-id="surface"]';
      for (const [id, deck] of [['open', 'Everything'], ['balanced', 'Balanced']]) {
        await open(page, 'deck');
        await act(page, `[data-do="pick"][data-id="${id}"]`);
        await act(page, dark); await is(`${deck}, 5 dark`, 'After Dark in');
        assert(await page.locator(`${page$} [data-id="${id}"][aria-pressed="true"]`).count() === 1, `${deck} is not the picked deck`);
        await act(page, surface); await is('Custom, 5 dark', 'another chapter out');
        await act(page, dark); await is('Custom, 0 dark', 'After Dark out of a Custom deck');
        await act(page, dark); await act(page, surface); await is(`${deck}, 5 dark`, 'the other chapter back');
        await act(page, dark); await is(`${deck}, 0 dark`, 'After Dark out');
        await act(page, dark); await act(page, '[data-do="select"]'); await wait(page);
        await draw(page, 1); await page.reopen(); await is(`${deck}, 5 dark`, 'the app opened again');
        await page.evaluate(() => { storeCurrentSession(); setActiveSessionId(''); pickDeck('friends'); openStoredSession(getStoredSessions().at(-1).id); });
        await is(`${deck}, 5 dark`, 'a saved game opened');
        await open(page, 'deck'); await act(page, dark); await act(page, '[data-do="select"]'); await wait(page);
      }
    });
  }

  check('The Deck: a deck, a chapter, a category, None and All work at once and leave the card on the table', {}, async page => {
    await draw(page, 2); const card = await page.evaluate(() => shownCard().id);
    await open(page, 'deck');
    await act(page, '[data-do="pick"][data-id="friends"]'); assert((await facts(page)).deck === 'Friends', 'the deck');
    const on = l => page.evaluate(k => state.activeToggles.has(k), l);
    await act(page, '[data-do="fold"][data-id="surface"]'); await wait(page);
    const id = await page.locator(`${page$} [data-key="surface"] [data-do="category"]`).first().getAttribute('data-id'), before = await on(id);
    await act(page, `[data-do="category"][data-id="${id}"]`); assert(await on(id) !== before, 'the category');
    await act(page, '[data-do="pick"][data-id="balanced"]'); await act(page, '[data-do="none"]');
    assert(await page.evaluate(() => state.activeToggles.size === 0) && await page.locator(`${page$} [data-do="select"]`).isDisabled(), 'None');
    await act(page, '[data-do="all"]'); assert((await facts(page)).deck === 'Custom' && /Custom/.test(await text(page)), 'All');
    assert(await page.evaluate(() => shownCard().id) === card, 'the card on the table changed');
    assert(await page.evaluate(() => state.visibleDeck.slice(state.currentIndex + 1).every(c => state.activeToggles.has(c.level) || c.level === WILDCARD_LEVEL)), 'the hand still to come is not from the deck');
  });

  check('the star at After Dark in The Deck is a switch of its own: more of it to come, kept with the game', {}, async page => {
    await draw(page, 2); await open(page, 'deck');
    const star = page.locator(`${page$} [data-key="afterdark"] .spice`), now = () => page.evaluate(() => [state.spiceMode, levelsOn(CHAPTER_LEVELS.afterdark).length > 0, shownCard().id].join());
    const [, , card] = (await now()).split(',');
    assert(await now() === `false,false,${card}` && await star.getAttribute('aria-pressed') === 'false', `at the start: ${await now()}`);
    await star.click(); assert(await now() === `true,false,${card}` && await star.getAttribute('aria-pressed') === 'true', `the star took more with it than itself: ${await now()}`);
    await act(page, '[data-key="afterdark"] .under'); assert(await now() === `true,true,${card}`, `the name beside it: ${await now()}`);
    // the same draws every run: chance is set to a fixed row of numbers
    const share = () => page.evaluate(() => { let seed = 7, dark = 0, all = 0; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }; for (let i = 0; i < 400; i++) { rebuildHand(); state.visibleDeck.slice(state.currentIndex + 1).forEach(c => { all++; dark += SPICY_LEVELS.includes(c.level); }); } return dark / all; });
    await page.evaluate(() => { state.randomMode = 'wild'; state.sessionLog = []; });
    const lit = await share(); await star.click(); const plain = await share();
    assert(lit > .25 && lit > plain * 1.4, `on ${lit.toFixed(2)}, off ${plain.toFixed(2)}`);
    await star.click(); await page.reopen(); assert(await page.evaluate(() => state.spiceMode), 'it was forgotten');
    await open(page, 'deck'); assert(await star.getAttribute('aria-pressed') === 'true', 'it does not show what was kept');
  });

  check('The Deck: a chapter\'s line runs to its new place and turns round on a second press; chapters a deck lacks fold away', {}, async page => {
    await open(page, 'deck');
    const at = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('[data-key="surface"] .head')).transform).e);
    const full = await at();
    const [half, back] = await page.evaluate(async () => {
      const chapter = document.querySelector('[data-key="surface"]'), name = chapter.querySelector('.nm'), head = chapter.querySelector('.head');
      const x = () => new DOMMatrix(getComputedStyle(head).transform).e, run = () => head.getAnimations().find(a => a.transitionProperty === 'transform');
      name.click(); run().pause(); run().currentTime = 160;
      const there = x(); name.click();
      return [there, x()];
    });
    assert(half > 10 && half < full - 10 && Math.abs(back - half) < 5, `from ${full}, halfway ${half}, after the second press ${back}`);
    await wait(page); assert(Math.abs(await at() - full) < 1, 'it did not come back');
    await act(page, '[data-id="work"]'); await wait(page);
    const dark = page.locator(`${page$} [data-key="afterdark"]`);
    assert(await dark.evaluate(el => el.offsetHeight === 0 && !!el.inert), 'After Dark is still there with Coworkers');
    await act(page, '[data-id="open"]'); await wait(page);
    assert(await dark.evaluate(el => el.offsetHeight > 30 && !el.inert), 'After Dark did not come back');
  });

  check('Start over tells how many cards are left, once one is drawn', {}, async page => {
    const says = () => page.evaluate(() => [...document.querySelectorAll('#sheet [data-do="startOver"] .num')].map(el => el.textContent).join());
    await open(page, 'menu'); assert(await says() === '', 'it counts before a card is drawn');
    await page.keyboard.press('Escape'); await wait(page);
    await page.evaluate(() => { nextCard(); nextCard(); }); await open(page, 'menu');
    assert(await says() === await page.evaluate(() => `${state.fullDeck.length - 2} left`), `it says ${await says()}`);
  });

  check('The Deck: a chapter counts what is on out of what the deck offers, and its line says the same', {}, async page => {
    await open(page, 'deck');
    const read = () => page.evaluate(() => { const el = document.querySelector('[data-key="surface"]'), head = el.querySelector('.head'); return { says: el.querySelector('.num').textContent, there: el.querySelectorAll('[data-do="category"]').length, at: new DOMMatrix(getComputedStyle(head).transform).e }; });
    const full = await read();
    await act(page, '[data-id="dating"]'); await wait(page);
    const date = await read();
    assert(date.says === '2 / 2' && date.there === 2 && Math.abs(date.at - full.at) < 1, `Date: ${JSON.stringify(date)}, a full line ends at ${full.at}`);
    await act(page, '[data-do="fold"][data-id="surface"]'); await wait(page);
    await act(page, '[data-id="life"]'); await wait(page);
    const less = await read();
    assert(less.says === '1 / 2' && less.at < full.at - 10, `one switched off: ${JSON.stringify(less)}`);
  });

  check('The Deck on a laptop: every setting keeps its sentence, whole and inside the sheet', { viewport: { width: 1366, height: 640 } }, async page => {
    await open(page, 'deck');
    for (const [width, height] of [[1366, 640], [1335, 720], [1440, 780]]) {
      await page.setViewportSize({ width, height }); await wait(page);
      const seen = await page.evaluate(() => [...document.querySelectorAll('.page--deck .set')].map(set => ({ say: set.querySelector('.say').offsetHeight, right: set.getBoundingClientRect().right, foot: set.getBoundingClientRect().bottom })));
      const line = await page.evaluate(() => .17 * parseFloat(getComputedStyle(document.documentElement).fontSize));
      const edge = await page.locator(`${page$} .sh-sign.x`).evaluate(el => el.getBoundingClientRect().right), below = await page.locator(`${page$} .select`).evaluate(el => el.getBoundingClientRect().top);
      assert(seen.length === 5 && seen.every(s => s.say > 0 && s.say < 2.5 * line && s.right <= edge && s.foot <= below + 1), `${width}x${height}: ${JSON.stringify(seen)}`);
    }
  });

  check('under reduced motion a sheet stands at its full height the first time it opens', { viewport: { width: 412, height: 780 }, reducedMotion: 'reduce' }, async page => {
    await open(page, 'deck');
    const [top, high, drawn] = await page.evaluate(() => { const sheet = $('sheet').getBoundingClientRect(); return [sheet.top, 72 * parseFloat(getComputedStyle(document.documentElement).fontSize) / 100, pageEl().querySelector('.edge svg').getBoundingClientRect().height]; });
    assert(top < 200, `only ${780 - top}px of it shows`);
    assert(Math.abs(high - drawn) < 2, `its light part is ${high} high and drawn ${drawn}`);
  });

  check('under reduced motion a sheet fades where it stands, in and out', { reducedMotion: 'reduce' }, async page => {
    const watch = act => page.evaluate(async run => {
      const tops = new Set(), shown = [];
      (run === 'open' ? () => openSheet('deck') : closeSheet)();
      for (const start = performance.now(); performance.now() - start < 450;) { await new Promise(requestAnimationFrame); const style = getComputedStyle($('sheet')); if (style.visibility === 'visible') { tops.add(Math.round($('sheet').getBoundingClientRect().top)); shown.push(+style.opacity); } }
      return { tops: tops.size, half: shown.some(o => o > .05 && o < .95), hidden: getComputedStyle($('sheet')).visibility === 'hidden' };
    }, act);
    const opens = await watch('open'); assert(opens.tops === 1 && opens.half && !opens.hidden, `opening: ${JSON.stringify(opens)}`);
    const closes = await watch('close'); assert(closes.tops === 1 && closes.half && closes.hidden, `closing: ${JSON.stringify(closes)}`);
  });

  check('The Deck on a laptop: the list fades while there is more, and stands clear at its end', { viewport: { width: 1366, height: 700 } }, async page => {
    await open(page, 'deck');
    const fade = async at => { await page.locator(`${page$} .scroll`).evaluate((el, at) => { el.scrollTop = at * el.scrollHeight; }, at); await wait(page); return page.locator(`${page$} .scroll`).evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue('--to'))); };
    const start = await fade(0), end = await fade(1);
    assert(start > 50 && end < 1, `${start} ${end}`);
  });

  check('The Deck on a phone: the light on a card\'s edge runs into the head and the foot with the finger, and never jumps', { viewport: { width: 393, height: 808 }, hasTouch: true, isMobile: true }, async page => {
    await open(page, 'deck');
    const seen = await page.locator(`${page$} .scroll`).evaluate(async list => {
      const page = /** @type {HTMLElement} */ (list.closest('.page')), at = [];
      for (let y = 0; y <= list.scrollHeight - list.clientHeight + 4; y += 4) {
        list.scrollTop = y;
        await new Promise(requestAnimationFrame);
        at.push(['.sh-head', '.sh-foot'].map(part => 100 * parseFloat(/** @type {HTMLElement} */ (page.querySelector(part)).style.getPropertyValue('--seen'))));
      }
      return at;
    });
    const first = seen[0], last = seen[seen.length - 1], step = Math.max(...seen.slice(1).flatMap((at, i) => at.map((v, k) => Math.abs(v - seen[i][k]))));
    assert(first.join() === '72,0' && last.join() === '54,72', `starts at ${first}, ends at ${last}`);
    assert(step <= 5, `jumps ${step} at once`);
  });

  check('The Deck on a phone: the gold edges ride on their card and rest at the head and the foot; the row with the picked deck stays', { viewport: { width: 393, height: 808 }, hasTouch: true, isMobile: true }, async page => {
    await open(page, 'deck');
    for (const id of ['open', 'family_p']) {
      await page.evaluate(id => pickDeck(id), id); await page.evaluate(() => { refreshSheet(); }); await wait(page);
      const at = await page.locator(`${page$} .scroll`).evaluate(async list => {
        const page = /** @type {HTMLElement} */ (list.closest('.page')), top = part => page.querySelector(part).getBoundingClientRect().top, seen = [];
        for (let y = 0; y <= list.scrollHeight - list.clientHeight; y += 15) {
          list.scrollTop = y;
          await new Promise(requestAnimationFrame);
          const head = page.querySelector('.sh-head').getBoundingClientRect().bottom, row = page.querySelector('.drow.stays').getBoundingClientRect();
          const under = (way, at) => { const b = Math.min(64, at / sheet.s) * sheet.s; return way >= b ? way : way <= -b ? 0 : (way + b) ** 2 / (4 * b); };   // slows down from 64 units before its place
          const high = top('.sh-foot') - top('.leaf.up'), low = page.querySelector('.leaf').getBoundingClientRect().bottom - head - 54 * sheet.s;
          const up = top('.sh-foot') - top('.edge.up') - under(high, y - high), down = top('.edge') - head - 54 * sheet.s - under(low, y + low);
          seen.push([y, up, down, Math.min(0, row.top - head - 12 * sheet.s), row.width]);
        }
        return seen;
      });
      assert(at.length > 20 && at.every(([, up, down, row, wide]) => Math.abs(up) < 1 && Math.abs(down) < 1 && Math.abs(row) < 1 && wide > 300), JSON.stringify(at));
    }
  });

  check('every sheet on a phone opens at one height, and scrolling leaves it there', { viewport: { width: 393, height: 640 }, hasTouch: true, isMobile: true }, async page => {
    await page.evaluate(() => {
      state.sessionLog = ALL_CARDS.slice(0, 40).map(entryOf); state.favourites = [...state.sessionLog];
      for (let i = 0; i < 14; i++) { storeCurrentSession(`Game ${i}`); state.activeSessionId = null; }
    });
    let scrolled = 0;
    for (const name of ['deck', 'menu', 'played', 'saved', 'favourites', 'ways']) {
      const [top, after, room] = await page.evaluate(async name => {
        const there = () => $('sheet').getBoundingClientRect().top, wait = () => new Promise(done => setTimeout(done, 400));
        openSheet(name); await wait();
        const list = document.querySelector('#sheet .page:not(.leaving) .scroll'), top = there(), room = list ? list.scrollHeight - list.clientHeight : 0;
        if (list) list.scrollTop = 200;
        await wait();
        const after = there();
        closeSheet(); await wait();
        return [top, after, room];
      }, name);
      assert(top === after, `${name}: from ${top} to ${after}`);
      scrolled += Number(room > 100);
    }
    assert(scrolled >= 5, `only ${scrolled} of them had more to show`);
  });

  check('Played and Saved games on a phone: the gold edge stays under the title and slows down on its way there', { viewport: { width: 393, height: 735 }, hasTouch: true, isMobile: true }, async page => {
    await page.evaluate(() => { state.sessionLog = ALL_CARDS.slice(0, 40).map(entryOf); storeCurrentSession('Old'); });
    for (const name of ['played', 'saved']) {
      const at = await page.evaluate(async name => {
        openSheet(name); await new Promise(done => setTimeout(done, 400));
        const page = document.querySelector('#sheet .page:not(.leaving)'), list = page.querySelector('.scroll'), seen = [];
        for (let y = 0; y <= 300; y += 5) {
          list.scrollTop = y;
          await new Promise(requestAnimationFrame);
          seen.push((page.querySelector('.edge').getBoundingClientRect().top - page.querySelector('.sh-head').getBoundingClientRect().bottom) / sheet.s);
        }
        closeSheet(); await new Promise(done => setTimeout(done, 400));
        return seen;
      }, name);
      const steps = at.slice(1).map((v, i) => at[i] - v);
      assert(at[0] > 40 && Math.abs(at.at(-1) - (name === 'saved' ? 69 : 6)) < 1, `${name}: from ${at[0]} to ${at.at(-1)}`);
      assert(steps.every((v, i) => v > -.3 && (!i || Math.abs(v - steps[i - 1]) < 1)), `${name}: ${steps.map(v => v.toFixed(1))}`);
    }
  });

  check('Saved games on a phone: the row with the game on the table stays under the title, and a press there starts at its first question', { viewport: { width: 393, height: 735 }, hasTouch: true, isMobile: true }, async page => {
    const r = await page.evaluate(async () => {
      const wait = () => new Promise(done => setTimeout(done, 400));
      for (let i = 0; i < 7; i++) { setActiveSessionId(''); state.sessionLog = ALL_CARDS.slice(i, i + 40).map(entryOf); storeCurrentSession(`Game ${i}`); }
      openSheet('saved'); await wait();
      const page = document.querySelector('#sheet .page:not(.leaving)'), list = page.querySelector('.scroll'), seen = [];
      const press = async name => { [...page.querySelectorAll('.ev')].find(e => e.textContent.includes(name)).click(); await wait(); };
      const place = () => {
        const row = page.querySelector('.ev.on').getBoundingClientRect(), under = page.querySelector('.sh-head').getBoundingClientRect().bottom;
        return { name: page.querySelector('.ev.on .say').textContent, top: (row.top - under) / sheet.s, hit: document.elementFromPoint(row.left + 20, row.top + 12)?.closest('.ev')?.textContent ?? '' };
      };
      page.querySelector('[data-do="older"]').click(); await wait();
      for (const name of ['Game 6', 'Game 3', 'Game 1']) {
        list.scrollTop = 0; await wait();
        await press(name); list.scrollTop = 1500; await wait();
        seen.push(place());
      }
      await press('Game 0');
      const heading = page.querySelector('.name-of').getBoundingClientRect(), edge = page.querySelector('.edge').getBoundingClientRect().top;
      return { seen, last: place(), first: (heading.top - edge) / sheet.s };
    });
    assert(r.seen.map(x => x.name).join() === 'Game 6,Game 3,Game 1' && r.seen.every(x => Math.abs(x.top - 5) < 1.5 && x.hit.includes(x.name)), JSON.stringify(r));
    assert(r.last.name === 'Game 0' && r.last.top > 4 && r.last.top < 5 + 65 && Math.abs(r.first - 21) < 2, JSON.stringify(r));
  });

  check('The Deck on a phone: the deck becomes Custom under the title and nothing in the list moves', { viewport: { width: 393, height: 808 }, hasTouch: true, isMobile: true }, async page => {
    for (const y of [0, 150, 260, 460]) {
      await page.evaluate(() => pickDeck('balanced')); await open(page, 'deck');
      const [moved, stays] = await page.locator(`${page$} .scroll`).evaluate(async (list, y) => {
        list.scrollTop = y;
        await new Promise(done => setTimeout(done, 400));
        const chapters = list.querySelectorAll('.chap'), before = chapters[4].getBoundingClientRect().top;
        /** @type {HTMLElement} */ (chapters[4].querySelector('.nm')).click();
        let most = 0;
        for (const start = performance.now(); performance.now() - start < 300;) { await new Promise(requestAnimationFrame); most = Math.max(most, Math.abs(chapters[4].getBoundingClientRect().top - before)); }
        return [most, list.querySelector('.drow.stays').textContent];
      }, y);
      assert(moved < 1 && stays.includes('Custom'), `from ${y}: moved ${moved}, ${stays}`);
      await page.evaluate(() => closeSheet()); await wait(page);
    }
  });

  check('no part of a drawing carries a name that another drawing can get', {}, async page => {
    const clash = await page.evaluate(() => [...SIGN.three('d3').matchAll(/id="([^"]+)"/g)].map(m => m[1]).filter(id => /^d\d+$/.test(id)));
    assert(!clash.length, clash.join());
  });

  for (const [where, options] of [['phone', { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true }], ['laptop', { viewport: { width: 1366, height: 640 } }], ['computer', { viewport: { width: 1440, height: 900 } }]]) {
    check(`The Deck on a ${where}: nothing under How you play moves when a setting is switched`, options, async page => {
      await open(page, 'deck');
      const places = () => page.evaluate(() => [...document.querySelectorAll('.page--deck :is(.set, .sn, .opts, .set .say, .select)')].flatMap(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
      const before = await places();
      for (const [does, value] of [['shuffle', 'wild'], ['three', 1], ['twist', 1], ['shuffle', 'arc'], ['three', 0], ['twist', 0]]) {
        await page.locator(`${page$} [data-do="${does}"][data-v="${value}"]`).evaluate(el => el.click()); await wait(page);
        const after = await places();
        assert(after.length === before.length && after.every((v, i) => Math.abs(v - before[i]) < 1), `${does} ${value} moved something`);
      }
    });
  }

  for (const [where, viewport] of [['a phone', { width: 412, height: 830 }], ['a computer', { width: 1440, height: 800 }]]) check(`The Deck on ${where}: a chapter low on the screen opens and closes, and the list stays where it is`, { viewport }, async page => {
    await open(page, 'deck');
    const list = page.locator(`${page$} ${where === 'a phone' ? '.scroll' : '.what'}`);
    await list.evaluate(el => { const row = el.querySelector('[data-key="aboutus"]'); el.scrollTop += row.getBoundingClientRect().bottom - (innerHeight - (document.querySelector('.sh-foot').offsetHeight + 40)); }); await wait(page);
    const moved = () => page.evaluate(async () => {
      const row = document.querySelector('[data-key="aboutus"] .row'), arrow = row.querySelector('.op'), at = row.getBoundingClientRect().top;
      let most = 0;
      arrow.click();
      for (const start = performance.now(); performance.now() - start < 900;) { await new Promise(requestAnimationFrame); most = Math.max(most, Math.abs(row.getBoundingClientRect().top - at)); }
      return [most, arrow.getAttribute('aria-expanded')].join();
    });
    const opens = await moved(); assert(opens === '0,true', `opening: ${opens}`);
    const closes = await moved(); assert(closes === '0,false', `closing: ${closes}`);
  });

  check('The Deck on a computer: picking another deck leaves the chapters where they are, and a shorter list never ends on nothing', { viewport: { width: 1440, height: 800 } }, async page => {
    await open(page, 'deck');
    const list = page.locator(`${page$} .what`), place = () => list.evaluate(el => [Math.round(el.scrollTop), Math.round(el.scrollHeight - el.clientHeight), el.lastElementChild.getBoundingClientRect().bottom > el.getBoundingClientRect().top + el.clientHeight / 2].join());
    await list.evaluate(el => { el.scrollTop = 60; }); await wait(page);
    await act(page, '[data-id="dating"]'); await wait(page);
    assert((await place()).startsWith('60,'), `after another deck: ${await place()}`);
    await act(page, '[data-id="open"]'); await wait(page); await act(page, '[data-do="foldAll"]'); await wait(page);
    await list.evaluate(el => { el.scrollTop = el.scrollHeight; }); await wait(page);
    await act(page, '[data-id="work"]'); await wait(page);
    const [top, end, filled] = (await place()).split(',');
    assert(+top <= +end && filled === 'true', `a shorter list: ${await place()}`);
  });

  check('The Deck: the settings each do what they say, and Cards belongs to Arc', {}, async page => {
    await open(page, 'deck');
    const has = () => page.evaluate(() => [state.randomMode, state.cardLimit, pickMode, twistOn].join());
    await act(page, '[data-do="shuffle"][data-v="arc"]'); const cards = page.locator(`${page$} [data-sets="cards"]`); await cards.focus(); await page.keyboard.press('ArrowRight'); await act(page, '[data-do="three"][data-v="1"]'); await act(page, '[data-do="twist"][data-v="1"]');
    assert(await has() === 'arc,10,true,true' && !await cards.evaluate(el => !!el.closest('[inert]')), await has());
    await act(page, '[data-do="shuffle"][data-v="wild"]'); await act(page, '[data-do="three"][data-v="0"]'); await act(page, '[data-do="twist"][data-v="0"]');
    const says = await page.locator(`${page$} [aria-label="Shuffle"] .say`).innerText();   // what is seen, without the sentence that only keeps its room
    assert(says.trim() === 'Any order.', `Random is described as: ${says}`);
    assert(await has() === 'wild,10,false,false' && await cards.evaluate(el => !!el.closest('[inert]')), await has());
    await page.locator(`${page$} [data-sets="lean"]`).focus(); await page.keyboard.press('ArrowRight');
    assert(await page.evaluate(() => intentFocus) === .25, 'About did not follow');
    await page.keyboard.press('Escape'); await wait(page); assert(!(await facts(page)).open, 'Escape on the slider');
  });

  check('Cards moved in the middle of an arc: the drawn cards stay, a longer arc goes on, a shorter one still ends on its last card', {}, async page => {
    await page.evaluate(() => { state.cardLimit = 20; state.wildcards = false; rebuildHand(); });
    await draw(page, 8); await open(page, 'deck');
    const slide = async key => {
      const was = await page.evaluate(() => state.visibleDeck.slice(0, 8).map(c => c.id).join());
      await page.locator(`${page$} [data-sets="cards"]`).focus(); await page.keyboard.press(key); await page.waitForTimeout(450);
      const r = await page.evaluate(() => { const depths = [...new Set(getFilteredCards().map(c => levelDepth(c.level)))].sort((a, b) => a - b); return { limit: state.cardLimit, len: state.visibleDeck.length, at: state.currentIndex, kept: state.visibleDeck.slice(0, 8).map(c => c.id).join(), end: levelDepth(state.visibleDeck.at(-1).level) === depths[Math.floor((depths.length - 1) / 2)] }; });
      assert(r.at === 7 && r.kept === was && r.end, JSON.stringify(r));
      return `${r.limit} ${r.len}`;
    };
    assert(await slide('End') === '30 30', 'longer'); assert(await slide('Home') === '5 9', 'shorter');
  });

  check('Three in The Deck waits for the next card and leaves the one on the table', {}, async page => {
    await draw(page, 2); const now = () => page.evaluate(() => `${shownCard()?.id} ${state.currentIndex} ${state.sessionLog.length}`), before = await now();
    await open(page, 'deck'); await act(page, '[data-do="three"][data-v="1"]'); assert(await now() === before, 'On changed the card');
    await act(page, '[data-do="three"][data-v="0"]'); assert(await now() === before, 'Off changed the card');
    await act(page, '[data-do="three"][data-v="1"]'); await page.keyboard.press('Escape'); await wait(page); await draw(page, 1);
    assert((await facts(page)).kind === 'three', 'the next card is not a choice of three');
  });

  check('a window that changes while a game is renamed keeps the name', { ...COMPUTER }, async page => {
    await draw(page, 1); await page.evaluate(() => storeCurrentSession('Old')); await open(page, 'menu', 'played');
    await act(page, '[data-do="rename"]'); await page.keyboard.type('New'); await page.setViewportSize({ width: 500, height: 900 }); await page.waitForTimeout(400);
    assert(await page.evaluate(() => getStoredSessions()[0].name === 'New' && !document.querySelector('.act input')) , 'the name is lost, or the field stayed');
  });

  check('Select deck closes The Deck and lays the first card of a fresh hand; Played goes on', {}, async page => {
    await draw(page, 3); await open(page, 'deck');
    await act(page, '[data-do="pick"][data-id="dating"]'); await act(page, '[data-do="select"]'); await wait(page);
    const r = await page.evaluate(() => ({ open: sheetOpen(), played: state.sessionLog.length, at: state.currentIndex, deck: state.activePreset, word: document.getElementById('deckName').textContent }));
    assert(!r.open && r.played === 4 && r.at === 0 && r.deck === 'dating' && r.word === 'Date', JSON.stringify(r));
  });

  check('The Deck on a phone: the row for a deck outside the ten never moves what you press', {}, async page => {
    await open(page, 'deck'); await page.waitForTimeout(200);
    const name = page.locator(`${page$} [data-key="surface"] .nm`), y = () => name.evaluate(el => el.getBoundingClientRect().top);
    await name.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
    const before = await y(); await name.click(); await page.waitForTimeout(200); const after = await y();
    assert(/Custom/.test(await text(page)) && Math.abs(after - before) < 2, `it moved ${after - before} pixels`);
    await name.click(); await page.waitForTimeout(200); assert(Math.abs(await y() - before) < 2, 'it moved as the deck got its name back');
  });

  check('a sheet on a phone grows and shrinks along with what opens in it', {}, async page => {
    await draw(page, 2); await open(page, 'menu', 'played'); await act(page, '[data-do="save"]');
    await page.locator(`${page$} [data-to="saved"]`).click(); await wait(page); await act(page, '[data-do="game"]'); await wait(page);
    const cut = () => page.evaluate(() => { const last = document.querySelector('#sheet .page:not(.leaving) .dev').getBoundingClientRect().bottom; return Math.round(last - innerHeight); });
    const top = () => page.evaluate(() => Math.round(document.querySelector('#sheet .page:not(.leaving) .sh-head').getBoundingClientRect().top));
    const shut = await top();
    await act(page, '[data-do="device"]'); await wait(page);
    assert(await cut() <= 0 && await top() < shut, `what opened is cut off: ${await cut()}`);
    await act(page, '[data-do="device"]'); await wait(page);
    assert(await top() === shut, 'the sheet stays up after it closed');
  });

  check('Wildcards can be pressed only when it does something', {}, async page => {
    await open(page, 'deck');
    const off = () => page.locator(`${page$} [data-do="wild"]`).isDisabled();
    assert(!await off(), 'off with a deck picked');
    await act(page, '[data-do="none"]'); assert(await off(), 'a press that does nothing, with nothing chosen');
    await act(page, '[data-do="all"]'); assert(!await off(), 'stays off');
  });

  check('a fixed set takes the settings out of play until another deck is picked', {}, async page => {
    await open(page, 'deck');
    await act(page, '[data-do="fold"][data-id="fixed"]'); await wait(page); await act(page, '[data-do="pick"][data-id="aronmode"]'); await wait(page);
    assert(await page.locator(`${page$} .sets`).evaluate(el => el.inert), 'the settings still work');
    const seen = await page.locator(`${page$} .sets`).evaluate(el => +getComputedStyle(el).opacity);
    assert(seen > .2 && seen < .5, `the settings lie at ${seen}: gone, or as if they work`);
    await act(page, '[data-do="pick"][data-id="friends"]');
    assert(!await page.locator(`${page$} .sets`).evaluate(el => el.inert), 'the settings stayed off');
  });

  check('Played, newest last: a question pressed there comes after the card on the table, and Back returns to it', {}, async page => {
    await draw(page, 4); const now = await page.evaluate(() => shownCard().id);
    await open(page, 'menu', 'played');
    const want = await page.evaluate(() => state.sessionLog[0].id), q = page.locator(`${page$} .qu`);
    assert(await q.count() === 4, `${await q.count()} questions listed`);
    const index = await page.evaluate(id => [...document.querySelectorAll('#sheet .page:not(.leaving) .qu')].findIndex(el => el.textContent.replace(/\s+/g, ' ').includes(CARDS_BY_ID.get(id).question.replace(/\s+/g, ' '))), want);
    await q.nth(index).locator('.qq').click(); await wait(page);
    assert(await page.evaluate(id => shownCard().id === id && !sheetOpen(), want), 'the question did not come up');
    await page.keyboard.press('ArrowLeft'); assert(await page.evaluate(() => shownCard().id) === now, 'Back did not return to the card');
  });

  check('a question put on the table is not also still to come, and the cards already drawn stay drawn', {}, async page => {
    await draw(page, 2);
    const early = await page.evaluate(() => { const ahead = state.visibleDeck[3], many = state.visibleDeck.length; playNext(ahead); return { times: state.visibleDeck.filter(c => c.id === ahead.id).length, shown: shownCard().id === ahead.id, same: state.visibleDeck.length === many }; });
    assert(early.times === 1 && early.shown && early.same, `a question still to come: ${JSON.stringify(early)}`);
    const back = await page.evaluate(() => { const last = state.visibleDeck[state.reachedIdx]; prevCard(); prevCard(); playNext(state.visibleDeck[0]); return { drawn: state.visibleDeck.indexOf(last) <= state.reachedIdx, at: state.currentIndex }; });
    assert(back.drawn && back.at === 1, `after Back, the last card drawn counts as still to come: ${JSON.stringify(back)}`);
  });

  check('in a window made lower, the gold point beside the picked deck stays whole on its way', { ...COMPUTER, hasTouch: false, isMobile: false }, async page => {
    await open(page, 'deck'); await page.locator(`${page$} .left .dk`).last().click(); await wait(page);
    const broken = []; page.on('console', m => { if (m.text().includes('NaN')) broken.push(m.text()); });
    await page.setViewportSize({ width: 1440, height: 560 }); await wait(page); await wait(page);
    assert(!broken.length, `${broken.length} times it could not be drawn, first: ${broken[0]}`);
  });

  check('the gold point beside the picked deck never leaves its edge when a frame comes late', { ...COMPUTER, hasTouch: false, isMobile: false }, async page => {
    await open(page, 'deck'); await page.locator(`${page$} .left .dk`).last().click(); await wait(page);
    const way = await page.evaluate(async () => {
      const seen = [deckPage.pointY], frame = window.requestAnimationFrame, el = document.querySelector('#sheet .page:not(.leaving)');
      let isFirst = true;
      window.requestAnimationFrame = step => frame.call(window, now => { const late = isFirst; isFirst = false; step(late ? now - 200 : now); seen.push(deckPage.pointY); });
      el.querySelector('.left .dk').click();
      await new Promise(done => { setTimeout(done, 500); });
      window.requestAnimationFrame = frame;
      return seen;
    });
    assert(way.length > 3 && way.at(-1) < way[0] && way.every(y => y <= way[0] && y >= way.at(-1)), `from ${way[0]} to ${way.at(-1)} by way of ${Math.max(...way)}`);
  });

  check('Favourites: a question unstarred stays in the list until the sheet closes', {}, async page => {
    await draw(page, 1); await page.evaluate(() => toggleFavourite()); await open(page, 'menu', 'favourites');
    await act(page, '.st');
    assert(await page.evaluate(() => !state.favourites.length) && await page.locator(`${page$} .qu`).count() === 1, 'it left the list at once');
    await act(page, '.st'); assert(await page.evaluate(() => state.favourites.length === 1), 'it could not be starred again');
    await act(page, '.st'); await page.keyboard.press('Escape'); await wait(page); await page.keyboard.press('Escape'); await wait(page);
    await open(page, 'menu', 'favourites'); assert(await page.locator(`${page$} .qu`).count() === 0, 'it was still there later');
  });

  check('an open sheet waits while the phone lies on its side, and is there again as it was', {}, async page => {
    await draw(page, 1); await open(page, 'menu', 'played');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(1100);
    await page.touchscreen.tap(600, 180); await page.waitForTimeout(300);
    assert((await facts(page)).at === 1, 'the cards could not be played on its side');
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(1100);
    const r = await facts(page); assert(r.open && r.name === 'played' && await page.locator(`${page$} .qu`).count() === 2, JSON.stringify(r));
  });

  check('a sheet comes down by dragging its head, and springs back from a small pull', {}, async page => {
    const drag = by => page.evaluate(async dy => {
      const head = document.querySelector('#sheet .page:not(.leaving) .sh-head'), box = head.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + 14, el = document.elementFromPoint(x, y);
      const send = (type, at) => { const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: at }); el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t] })); el.dispatchEvent(new PointerEvent({ touchstart: 'pointerdown', touchmove: 'pointermove', touchend: 'pointerup' }[type], { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: x, clientY: at })); };
      send('touchstart', y);
      for (let i = 1; i <= 8; i++) { send('touchmove', y + dy * i / 8); await new Promise(r => { setTimeout(r, 25); }); }
      send('touchend', y + dy);
    }, by);
    await open(page, 'menu'); await drag(20); await wait(page); assert((await facts(page)).open, 'a small pull closed it');
    await drag(330); await wait(page); assert(!(await facts(page)).open, 'a long pull did not close it');
  });

  for (const [label, screen] of [['a small phone', { ...PHONE, viewport: { width: 360, height: 640 } }], ['a phone', PHONE], ['a tablet', { ...PHONE, viewport: { width: 768, height: 1024 } }], ['a low laptop', { viewport: { width: 1280, height: 620 } }], ['a computer', COMPUTER], ['a large screen', { viewport: { width: 1920, height: 1080 } }]]) {
    check(`the sheets fit on ${label}: nothing runs off the side or out of its button`, screen, async page => {
      await draw(page, 3); await page.evaluate(() => { toggleFavourite(); storeCurrentSession('A long name for one of the evenings, to see what it does'); });
      for (const [name, ...to] of [['deck'], ['menu'], ['menu', 'played'], ['menu', 'favourites'], ['menu', 'ways']]) {
        await open(page, name, ...to);
        if (name === 'deck') { await act(page, '[data-do="foldAll"]'); await wait(page); }
        const bad = await page.evaluate(() => {
          const page = document.querySelector('#sheet .page:not(.leaving)'), hold = document.getElementById('sheet').getBoundingClientRect(), out = [];
          if (hold.left < -1 || hold.right > innerWidth + 1 || hold.top < -1) out.push('the sheet itself');
          page.querySelectorAll('button, h2, h3, p, .list, .say').forEach(el => { const b = el.getBoundingClientRect(); if (b.width && (b.left < hold.left - 1 || b.right > hold.right + 1)) out.push(`"${el.textContent.trim().slice(0, 24)}" off the side`); });
          page.querySelectorAll('.scroll').forEach(el => { if (el.scrollWidth > el.clientWidth + 1) out.push('a list scrolls sideways'); });
          return out;
        });
        assert(!bad.length, `${[name, ...to].join(' > ')}: ${bad.slice(0, 5).join('; ')}`);
        await page.evaluate(() => closeSheet()); await wait(page);
      }
    });
  }

  check('Intermezzo is a line in the dev version only', { query: '?profile=editor' }, async page => {
    const line = async p => { await open(p, 'menu'); return /Intermezzo/.test(await text(p)); };
    assert(await line(page), 'the dev version has no line for it');
    const other = await openApp(), shown = await line(other), on = await other.evaluate(() => state.intermezzo);
    await other.context().close();
    assert(!shown && !on, 'the public version has it');
  });
};
