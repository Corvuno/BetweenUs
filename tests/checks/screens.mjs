// The card screen and Spotlight: what a press, a swipe, a key or a turned phone does, and that everything fits.

export default ({ check, assert, openApp, PHONE, COMPUTER }) => {
  const TURN_MS = 1100, SETTLE_MS = 700;
  const settle = page => page.waitForTimeout(SETTLE_MS);
  const next = page => page.locator('#btnNext').click();
  const at = page => page.evaluate(() => state.currentIndex + 1);
  const kind = page => page.evaluate(() => tableView().kind);
  const size = (width, height) => ({ viewport: { width, height } });
  const turn = async (page, width, height) => { await page.setViewportSize({ width, height }); await page.waitForTimeout(TURN_MS); };
  const swipe = (page, on, dx, ms = 60) => page.evaluate(async ({ on, dx, ms }) => {
    const el = document.querySelector(on), box = el.getBoundingClientRect(), y = box.top + box.height / 2, from = box.left + box.width / 2;
    const send = (type, x) => { const touch = new Touch({ identifier: 1, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] })); };
    send('touchstart', from); send('touchmove', from + dx / 2); send('touchmove', from + dx);
    await new Promise(done => { setTimeout(done, ms); });
    send('touchend', from + dx);
  }, { on, dx, ms });

  check('the app opens on the start card, in the deck it is set to, and a swipe does not open it', {}, async page => {
    assert(await kind(page) === 'start' && /Each question is a door/.test(await page.locator('#faces').textContent()), 'no start card');
    assert((await page.locator('#deckName').textContent()) === 'Balanced', 'not the deck the app opens on');
    await swipe(page, '#card', -200);
    assert(await kind(page) === 'start', 'a swipe opened the start card');
  });

  check('a press on the card draws; Next, the keys and swipes go on and back', {}, async page => {
    await page.locator('#card').click({ position: { x: 150, y: 220 } });
    assert(await at(page) === 1, 'a press on the card drew nothing');
    await next(page); assert(await at(page) === 2, 'Next');
    await page.keyboard.press('ArrowRight'); assert(await at(page) === 3, 'ArrowRight');
    await page.keyboard.press(' '); assert(await at(page) === 4, 'Space');
    await page.keyboard.press('ArrowLeft'); assert(await at(page) === 3, 'ArrowLeft');
    await swipe(page, '#card', -200); assert(await at(page) === 4, 'a swipe to the left');
    await swipe(page, '#card', 200); assert(await at(page) === 3, 'a swipe to the right');
    await swipe(page, '#card', -30, 500); assert(await at(page) === 3, 'a small slow move counted as a swipe');
    await settle(page);
    const r = await page.evaluate(() => ({ q: document.querySelector('#faces .face .q').textContent.replace(/\s+/g, ' '), card: shownCard().question, count: document.getElementById('count').getAttribute('aria-label') }));
    assert(r.q === r.card.replace(/\s+/g, ' ') && /3/.test(r.count) && /5/.test(r.count), JSON.stringify(r));
  });

  check('the question can be marked with the mouse without drawing a card', COMPUTER, async page => {
    await next(page); await settle(page);
    const box = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#faces .face .q')); const b = r.getClientRects()[0]; return { x: b.left, y: b.top + b.height / 2, w: b.width }; });
    await page.mouse.move(box.x + 2, box.y); await page.mouse.down(); await page.mouse.move(box.x + box.w - 2, box.y, { steps: 6 }); await page.mouse.up();
    assert((await page.evaluate(() => String(getSelection()))).length > 5, 'nothing was marked'); assert(await at(page) === 1, 'marking it drew a card');
    const press = async () => { await page.mouse.click(box.x + box.w / 2, box.y); await page.waitForTimeout(600); };
    await press(); await press(); assert(await at(page) === 2, 'one press lets go of the marking, the next draws');
  });

  check('on a computer Back goes a card back, and has nothing to do on the first', COMPUTER, async page => {
    await next(page); await next(page); await page.locator('#btnBack').click();
    assert(await at(page) === 1, 'Back did not go back');
    assert(await page.evaluate(() => { prevCard(); return state.currentIndex === 0; }), 'Back went past the first card');
  });

  check('past the last card the next hand runs on, and Played keeps every card', {}, async page => {
    await page.evaluate(() => { state.cardLimit = 5; rebuildHand(); });
    const hand = await page.evaluate(() => state.handNo);
    for (let i = 0; i < 6; i++) await next(page);
    const r = await page.evaluate(() => ({ hand: state.handNo, at: state.currentIndex, played: state.sessionLog.length, kind: tableView().kind }));
    assert(r.hand === hand + 1 && r.at === 0 && r.played === 6 && r.kind === 'card', JSON.stringify(r));
  });

  const shown = page => page.evaluate(() => shownCard()?.id ?? tableView().kind);
  check('Back goes through every arc to the first card of the game, and Next walks forward again before drawing', {}, async page => {
    const drawn = [];
    for (let i = 0; i < 12; i++) { await next(page); drawn.push(await shown(page)); }
    const back = [drawn.at(-1)];
    while (await page.evaluate(() => canGoBack())) { await page.keyboard.press('ArrowLeft'); back.unshift(await shown(page)); }
    assert(back.join() === drawn.join(), `back: ${back} drawn: ${drawn}`);
    assert(await page.evaluate(() => document.getElementById('count').getAttribute('aria-label')) === 'Card 1 of 5', 'the counter is not on the first arc');
    await page.reopen(); await next(page);
    assert(await shown(page) === drawn[10] && await page.evaluate(() => canGoBack()), 'the way back was lost on a reload');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
    const forward = [await shown(page)];
    while (await page.evaluate(() => !!lookingBack || state.currentIndex < state.reachedIdx)) { await next(page); forward.push(await shown(page)); }
    assert(forward.join() === drawn.slice(5).join() && await page.evaluate(() => state.sessionLog.length) === 12, `forward: ${forward}`);
    await next(page); assert(await page.evaluate(() => state.sessionLog.length) === 13, 'Next did not draw a new card');
  });

  check('Back from the first three of a new arc shows the card before it, and Next brings the same three back', {}, async page => {
    await page.evaluate(() => { state.cardLimit = 5; rebuildHand(); });
    for (let i = 0; i < 5; i++) await next(page);
    const last = await shown(page);
    await page.evaluate(() => setThree(true, { later: true })); await next(page);
    const three = await page.evaluate(() => tableView().key);
    await page.keyboard.press('ArrowLeft'); assert(await shown(page) === last, 'Back stayed on the three');
    await next(page); assert(await page.evaluate(() => tableView().key) === three, 'other questions came up');
  });

  check('Random counts the cards that have been, with one empty stone for the next', {}, async page => {
    await page.evaluate(() => setShuffle('wild'));
    for (let i = 0; i < 7; i++) await next(page);
    const r = await page.evaluate(() => [document.getElementById('count').getAttribute('aria-label'), document.querySelectorAll('#count path[stroke-width=".9"]').length].join());
    assert(r === 'Card 7,1', r);
  });

  check('with the pause on, a hand ends in one, and one press starts the next', { query: '?profile=editor' }, async page => {
    await page.evaluate(() => { setIntermezzo(true); state.cardLimit = 5; rebuildHand(); });
    for (let i = 0; i < 6; i++) await next(page);
    assert(await kind(page) === 'pause', `after the last card: ${await kind(page)}`);
    await next(page);
    assert(await kind(page) === 'card' && await at(page) === 1, 'one press did not start the next hand');
  });

  check('a double press draws one card, and the tail of one never runs through the pause', { guard: true, query: '?profile=editor' }, async page => {
    await page.evaluate(() => { setIntermezzo(true); state.cardLimit = 5; rebuildHand(); });
    for (let n = 1; n <= 5; n++) { await page.locator('#btnNext').dblclick(); assert(await at(page) === n, `press ${n} came to card ${await at(page)}`); await page.waitForTimeout(560); }
    await page.locator('#btnNext').dblclick(); await page.waitForTimeout(600); await next(page);
    assert(await kind(page) === 'pause', 'a press as the pause came in went on');
  });

  check('the row under the card ends in an empty stone while cards follow, in Random always, in an arc until its last card', {}, async page => {
    // the stones after the current one, and how many stand in the row
    const row = () => page.evaluate(() => { const all = [...document.querySelectorAll('#count svg > path')], now = all.findIndex(p => p.getAttribute('d').includes(' -10.8L')); return { after: all.length - now - 2, empty: all.at(-1).getAttribute('fill') === INK.empty, stones: all.length - 1 }; });
    await page.evaluate(() => { state.randomMode = 'random'; rebuildHand(); });
    for (let n = 1; n <= 13; n++) {
      await next(page);
      const { after, empty, stones } = await row();
      assert(after === 1 && empty && stones === Math.min(n + 1, 10), `card ${n} in Random: ${after} after it, ${stones} in the row`);
    }
    for (let n = 1; n <= 3; n++) await page.keyboard.press('ArrowLeft');
    assert((await row()).after >= 1 && (await row()).empty, 'going back lost the empty stone');
    await page.evaluate(() => { state.randomMode = 'arc'; state.cardLimit = 20; rebuildHand(); });
    for (let n = 1; n <= 20; n++) {
      await next(page);
      const { after, empty } = await row();
      assert(n === 20 ? after === 0 : after >= 1 && empty, `card ${n} of 20: ${after} after it`);
    }
  });

  check('the last card of an arc comes lit, then the lights go down around the question until another card comes; Random never rests', {}, async page => {
    await page.evaluate(() => { MOVE.rest.after = 1200; MOVE.rest.sink = 100; state.cardLimit = 5; rebuildHand(); });
    const lit = () => page.evaluate(() => ['.brand', '.head', '.foot', '.mark'].map(part => +getComputedStyle(document.querySelector(part)).opacity));
    const isLit = async () => (await lit()).every(o => o === 1), isDown = async () => (await lit()).every(o => o < .5);
    const question = () => page.evaluate(() => +getComputedStyle(document.querySelector('#faces .face:last-child .q')).opacity);
    for (let n = 1; n <= 4; n++) await next(page);
    await page.waitForTimeout(1600); assert(await isLit(), 'the fourth card of five came to rest');
    await next(page); await page.waitForTimeout(900); assert(await isLit(), `the last card came in dimmed: ${await lit()}`);
    await page.waitForTimeout(700); assert(await isDown() && await question() === 1, `the last card did not come to rest: ${await lit()}`);
    await next(page); await page.waitForTimeout(900); assert(await isLit(), `the lights stayed down on the next card: ${await lit()}`);
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(1600); assert(await isDown(), 'Back to the last card did not rest');
    await page.evaluate(() => { state.randomMode = 'random'; rebuildHand(); });
    for (let n = 1; n <= 5; n++) await next(page);
    await page.waitForTimeout(1600); assert(await isLit(), 'a card in Random came to rest');
  });

  check('while the last card rests, a mouse left lying on Next lights nothing, and one that moves lights its row', { ...COMPUTER, hasTouch: false, isMobile: false }, async page => {
    await page.evaluate(() => { MOVE.rest.after = 600; MOVE.rest.sink = 100; state.cardLimit = 5; rebuildHand(); });
    const row = () => page.evaluate(() => +getComputedStyle(document.getElementById('foot')).opacity);
    for (let n = 1; n <= 5; n++) await next(page);
    await page.waitForTimeout(1300); assert(await row() < .5, `the row stayed lit under a mouse that lies still: ${await row()}`);
    const at = await page.locator('#btnNext').boundingBox();
    await page.mouse.move(at.x + at.width / 2 + 5, at.y + at.height / 2, { steps: 3 }); await page.waitForTimeout(500);
    assert(await row() === 1, `the row stayed down under a moving mouse: ${await row()}`);
  });

  check('Next goes on as soon after an arc as after any other card, and a double press there still draws one', { guard: true }, async page => {
    await page.evaluate(() => { state.cardLimit = 5; rebuildHand(); });
    const hand = () => page.evaluate(() => state.handNo);
    for (let n = 1; n <= 5; n++) { await next(page); await page.waitForTimeout(560); }
    const before = await hand();
    await page.locator('#btnNext').dblclick(); await page.waitForTimeout(560);
    assert(await hand() === before + 1 && await at(page) === 1, 'a double press at the end of an arc did not come to the first card of the next');
    await next(page);
    assert(await at(page) === 2, 'Next was ignored on the first card of the next arc');
  });

  check('however fast you press, one card is left on the table and nothing keeps moving', {}, async page => {
    for (let i = 0; i < 9; i++) { await next(page); await page.waitForTimeout(40 * (i % 4)); }
    await page.waitForTimeout(1600);
    const r = await page.evaluate(() => ({ faces: document.querySelectorAll('#faces .face').length, colours: document.querySelectorAll('#frColours > g').length, moving: document.getAnimations().filter(a => a.playState === 'running').length, q: document.querySelector('#faces .face .q').textContent.replace(/\s+/g, ' ') === shownCard().question.replace(/\s+/g, ' ') }));
    assert(r.faces === 1 && r.colours === 1 && r.moving === 0 && r.q, JSON.stringify(r));
  });

  // Firefox on a phone kept the last card's colour in the corners and the foot: the pieces that faded as a group.
  check('the next colour reaches the corners and the foot as paint, never as a group that fades', {}, async page => {
    await next(page); await page.waitForTimeout(900);
    await page.keyboard.press('ArrowRight');
    const r = await page.evaluate(async () => {
      const seen = { groups: 0, half: 0 }, start = performance.now();
      while (performance.now() - start < 900) {
        await new Promise(requestAnimationFrame);
        for (const el of document.querySelectorAll('#frColours [data-at]:not(.fr-run, .fr-top)')) {
          const { opacity, fillOpacity, strokeOpacity } = getComputedStyle(el);
          if (opacity !== '1') seen.groups++;
          if (+fillOpacity > 0 && +fillOpacity < 1 && fillOpacity === strokeOpacity) seen.half++;
        }
      }
      return seen;
    });
    assert(r.groups === 0 && r.half > 0, JSON.stringify(r));
  });

  check('a touch never gets the colour a phone lays over it, on the card, in Spotlight or in a sheet', {}, async page => {
    await next(page); await settle(page);
    const coloured = () => page.evaluate(() => [...document.body.querySelectorAll('*')].filter(el => getComputedStyle(el).webkitTapHighlightColor !== 'rgba(0, 0, 0, 0)').map(el => el.id || el.tagName).slice(0, 5));
    assert(!(await coloured()).length, `the card screen: ${await coloured()}`);
    await page.evaluate(() => openSheet('deck')); await settle(page);
    assert(!(await coloured()).length, `The Deck: ${await coloured()}`);
  });

  check('the star, Three and Twist on the card do their own thing and never draw', {}, async page => {
    await next(page); await settle(page);
    await page.locator('#faces [data-act="star"]').click();
    assert(await page.evaluate(() => isFavouriteCard(shownCard()) && state.currentIndex === 0) && (await page.locator('#faces [data-act="star"]').getAttribute('aria-pressed')) === 'true', 'the star');
    await page.locator('#faces [data-act="star"]').click();
    assert(await page.evaluate(() => !state.favourites.length), 'the star did not come off');
    await page.keyboard.press('t'); await settle(page);
    assert(await page.evaluate(() => twistOn && twistLine && document.getElementById('faces').textContent.replace(/\s+/g, ' ').includes(twistLine)) && await at(page) === 1, 'Twist is not on the card');
  });

  check('nothing chosen: the card says so, and Next draws nothing', {}, async page => {
    await page.evaluate(() => { selectNone(); nextCard(); }); await settle(page);
    assert(await page.locator('#btnNext').isDisabled() && await kind(page) === 'none' && /at least one category/.test(await page.locator('#faces').textContent()), 'no word about it');
  });

  check('a card brought back from Played lies over the hand, and Next carries the hand on where it was', {}, async page => {
    for (let i = 0; i < 3; i++) await next(page);
    const r = await page.evaluate(() => { const old = state.visibleDeck[0], log = state.sessionLog.length; bringBackCard(old); return { shown: shownCard() === old, at: state.currentIndex, log: state.sessionLog.length === log }; });
    assert(r.shown && r.at === 2 && r.log, JSON.stringify(r));
    await page.keyboard.press('ArrowLeft'); assert(await page.evaluate(() => !broughtBack && state.currentIndex === 2), 'back did not return to the hand');
    await page.evaluate(() => bringBackCard(state.visibleDeck[1])); await next(page);
    assert(await at(page) === 4, 'Next did not carry the hand on');
  });

  check('the dev version names the card on the card screen; the public and work versions show nothing', { query: '?profile=editor&q=friendship-7' }, async page => {
    const line = async p => { await next(p); await settle(p); return p.evaluate(() => { const el = document.querySelector('#faces .card-id'); return { text: el?.textContent ?? '', want: `Friendship 7 · Question ${shownCard().id}` }; }); };
    const dev = await line(page); assert(dev.text === dev.want, JSON.stringify(dev));
    for (const profile of ['public', 'work']) {
      const other = await openApp({ query: `?profile=${profile}&q=friendship-7` }), r = await line(other);
      await other.context().close();
      assert(r.text === '', `${profile} shows "${r.text}"`);
    }
  });

  check('Spotlight opens by its sign, plays on, and leaves by its own sign, Escape and the phone\'s back button', {}, async page => {
    await next(page); await settle(page);
    await page.locator('#foot [data-act="spotlight"]').click(); await page.waitForTimeout(1000);
    const words = () => page.evaluate(() => document.querySelector('#spFaces .sp-face:last-child .q').textContent.replace(/\s+/g, ' ') === shownCard().question.replace(/\s+/g, ' '));
    assert(await page.evaluate(() => spotVisible() && document.getElementById('table').inert) && await words(), 'Spotlight does not show the card');
    await page.touchscreen.tap(300, 300); await settle(page); assert(await at(page) === 2 && await words(), 'a press on the right');
    await page.touchscreen.tap(40, 300); await settle(page); assert(await at(page) === 1 && await words(), 'a press on the left');
    await swipe(page, '#spotlight', -200); assert(await at(page) === 2, 'a swipe');
    await page.locator('#spotlight [data-sign="star"]').click(); assert(await page.evaluate(() => state.favourites.length === 1 && state.currentIndex === 1), 'the star');
    await page.locator('#spotlight [data-sign="leave"]').click(); await settle(page); assert(await page.evaluate(() => !spotVisible() && !document.getElementById('table').inert), 'its own sign');
    for (const leave of [() => page.keyboard.press('Escape'), () => page.goBack()]) {
      await page.evaluate(() => openSpotlight()); await settle(page); await leave(); await settle(page);
      assert(await page.evaluate(() => !spotVisible()) && page.url() === page.url0, 'Spotlight stayed open, or the app was left');
    }
  });

  for (const [label, screen] of [['a phone', {}], ['a computer', COMPUTER]]) check(`going into Spotlight and out of it, nothing jumps on ${label}: crown, name and question start where they were seen`, screen, async page => {
    await next(page); await page.waitForTimeout(2200);
    const places = (name, q) => page.evaluate(([name, q]) => {
      window.middles = (...parts) => parts.map(part => { const b = document.querySelector(part).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; });
      return middles(name, q);
    }, [name, q]);
    const jump = (a, b) => Math.max(...a.flatMap((part, i) => part.slice(0, 2).map((v, j) => Math.abs(v - b[i][j]))));
    const card = ['#faces .name', '#faces .q'], spotlight = ['#spFaces .sp-name', '#spFaces .q'], crowns = ['#frame .fr-mid', '#spCrown .fr-mid'];
    const before = await places(...card), crown = await places(crowns[0], crowns[0]);
    const into = await page.evaluate(parts => { openSpotlight(); return middles(...parts); }, [...spotlight, crowns[1]]);
    assert(jump([...before, crown[0]], into) < 6, `in: ${JSON.stringify([before, crown[0], into])}`);
    await page.waitForTimeout(1100);
    const there = await places(...spotlight), crownThere = await places(crowns[1], crowns[1]);
    const out = await page.evaluate(parts => { closeSpotlight(); return middles(...parts); }, [...spotlight, crowns[0]]);
    assert(jump([...there, crownThere[0]], out) < 6, `out: ${JSON.stringify([there, crownThere[0], out])}`);
    await page.waitForTimeout(1100);
    assert(jump(before, await places(...card)) < 1 && await page.evaluate(() => getComputedStyle(document.getElementById('spotlight')).visibility === 'hidden' && [...document.querySelectorAll('#table, #card, #frame, #cardGround, #head, #foot, #faces .name, #faces .q, #faces .mark')].every(el => getComputedStyle(el).opacity === '1')), 'the card did not come back whole');
  });

  check('three questions leave Spotlight from where they were seen, and their arrows fade instead of vanishing', {}, async page => {
    await next(page); await page.evaluate(() => { setThree(true); nextCard(); openSpotlight(); }); await page.waitForTimeout(1600);
    const middles = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].map(el => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; }), sel);
    const seen = await middles('#spFaces .sp-pick');
    const { after, arrows } = await page.evaluate(() => { closeSpotlight(); return {
      after: [...document.querySelectorAll('#faces .pick .q')].map(el => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; }),
      arrows: [...document.querySelectorAll('#spFaces .sp-pick')].map(el => +getComputedStyle(el).opacity * +getComputedStyle(el.querySelector('.arrow')).opacity) }; });
    assert(seen.length === 3 && seen.every((y, i) => Math.abs(y - after[i]) < 6), `the questions jump: ${JSON.stringify([seen, after])}`);
    assert(arrows.every(o => o > .5), `the arrows are gone at once: ${arrows}`);
  });

  check('Twist turned on or off: the question goes from where it was, or gives way when it breaks into other lines, and nothing vanishes at once', COMPUTER, async page => {
    await next(page); await page.waitForTimeout(1600);
    // every length of question, each turned on and off while its card lies there
    const wrong = await page.evaluate(async () => {
      const face = currentFace(), q = face.querySelector('.box .q'), whole = ALL_CARDS.map(c => c.question).sort((a, b) => a.length - b.length), wrong = [], ways = new Set();
      const middle = el => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; }, rest = () => new Promise(done => { setTimeout(done, 420); });
      for (const share of [0, .3, .6, .9, 1]) {
        setTwist(false); await rest();
        q.innerHTML = questionHTML(whole[Math.round((whole.length - 1) * share)]); sizeFace(face);
        for (const on of [true, false]) {
          const was = middle(q); setTwist(on);
          const going = document.querySelector('.going'), old = going?.querySelector('.q:not(.twist .q)'), way = old ? 'gives way' : 'travels';
          ways.add(way);
          if (Math.abs(middle(old ?? q) - was) > 1) wrong.push(`${share} ${on}: ${way}, jumps ${middle(old ?? q) - was}`);
          if (old && +getComputedStyle(q).opacity > .1) wrong.push(`${share} ${on}: twice at once`);
          if (on && [...face.querySelectorAll('.lines > :not(.beside)')].some(el => +getComputedStyle(el).opacity > .1)) wrong.push(`${share}: Twist's lines stand there at once`);
          if (!on && !going?.querySelector('.twist')) wrong.push(`${share}: Twist vanishes at once`);
          await rest();
          if (document.querySelector('.going')) wrong.push(`${share} ${on}: something stays behind`);
        }
      }
      return ways.size === 2 ? wrong : [...wrong, `only ${[...ways]}`];
    });
    assert(!wrong.length, wrong.join('; '));
  });

  check('the row under the card changes along with it, and nothing is left behind', {}, async page => {
    const copies = first => page.evaluate(first => { if (first) nextCard(); return document.querySelectorAll('#table > [aria-hidden="true"][inert]').length; }, first);
    assert(await copies(true) >= 2, 'the old words vanish at once');
    await page.waitForTimeout(1600);
    assert(await copies(false) === 0 && await page.evaluate(() => ['btnSpot', 'count', 'nextWord'].every(id => getComputedStyle(document.getElementById(id)).opacity === '1')), 'something stays behind');
  });

  check('a press while the card moves leaves the lines beside it moving', COMPUTER, async page => {
    await next(page); await page.waitForTimeout(1600);
    assert(await page.evaluate(() => { nextCard(); const mark = document.querySelector('#rules .mk'); refresh(); return mark.isConnected; }), 'the lines were drawn again');
  });

  for (const [label, width, height] of [['a low laptop', 1280, 600], ['a laptop', 1366, 650], ['a computer', 1920, 960], ['a tall window', 820, 1180]]) check(`whichever deck is picked, the lines beside the title keep their place and all of them stay, on ${label}`, { ...size(width, height), hasTouch: false, isMobile: false }, async page => {
    const seen = await page.evaluate(() => [...DECK_ORDER, ...FIXED_SEQ_PRESETS].map(id => {
      pickDeck(id);
      const line = document.querySelector('#rules [data-side="top"] path').getBoundingClientRect(), fines = [...document.querySelectorAll('#rules [data-side="top"] .fine')].filter(el => +el.parentNode.getAttribute('opacity') > .8);
      const words = document.createRange(); words.selectNodeContents(document.getElementById('deckLine'));
      return { id, place: [line.x, document.getElementById('deckName').getBoundingClientRect().y, document.getElementById('divider').offsetWidth].map(Math.round).join(), fines: fines.length, rows: new Set([...words.getClientRects()].map(r => Math.round(r.top))).size };
    }));
    assert(new Set(seen.map(s => s.place)).size === 1, `something moves: ${JSON.stringify(seen)}`);
    assert(seen.every(s => s.fines === 4 && s.rows <= 2), `lines missing, or a sentence on three rows: ${JSON.stringify(seen)}`);
  });

  check('only the Tab key draws a line round a button', COMPUTER, async page => {
    const ringed = () => page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none' && document.activeElement !== document.body);
    await next(page); await page.keyboard.press('ArrowRight');
    assert(!await ringed(), 'a line round Next after the mouse and an arrow key');
    await page.locator('#btnMenu').click(); await settle(page); await page.keyboard.press('Escape'); await settle(page);
    assert(!await ringed(), 'a line round the Menu sign after Escape');
    await page.keyboard.press('Tab');
    assert(await ringed(), 'no line for the Tab key');
  });

  check('the note stands on one line on a phone', {}, async page => {
    await page.evaluate(() => showNote('Every card back in', { undo: () => {} }));
    const lines = await page.evaluate(() => { const words = document.createRange(); words.selectNodeContents(document.getElementById('noteText')); return words.getClientRects().length; });
    assert(lines === 1, `${lines} lines`);
    await page.waitForTimeout(600);
    const covers = await page.evaluate(() => { const top = document.getElementById('btnNext').getBoundingClientRect(), note = document.getElementById('note').getBoundingClientRect(); return note.bottom - (top.top + top.height / 2 - 10); });
    assert(covers <= 0, `it lies ${covers} over the words of the row under the card`);
  });

  check('with nothing chosen before the first card, Ways to play keeps its place', {}, async page => {
    const none = () => page.evaluate(() => { selectNone(); refresh(); });
    await none(); await settle(page);
    assert(await kind(page) === 'none' && await page.locator('#btnWays').isVisible() && !await page.locator('#btnSpot').isVisible(), 'Ways to play left before a card was up');
  });

  // The last moment of the movement and what then stays, laid over each other: how many pixels differ.
  // A few may, at the edge of a line; a crown that is another drawing, or arrives between the pixels, gives thousands.
  // A phone here is as sharp as a real one: on a coarse screen the browser colours the edges of letters, but only while they stand still.
  const swapAtTheEnd = async (page, go) => {
    await go();
    await page.waitForFunction(() => document.getAnimations().length > 5);
    await page.evaluate(async () => {
      clearTimeout(glide.timer);
      const running = () => document.getAnimations().filter(a => Number.isFinite(a.effect.getComputedTiming().endTime));
      for (let i = 0; i < 3; i++) {   // some start others
        running().forEach(a => { a.pause(); a.currentTime = Math.max(0, a.effect.getComputedTiming().endTime - .01); });
        await new Promise(done => { setTimeout(done, 400); });
      }
    });
    const last = (await page.screenshot()).toString('base64');
    await page.evaluate(() => document.getAnimations().forEach(a => { if (Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish(); }));
    await page.evaluate(() => endGlide());
    await settle(page);
    const still = (await page.screenshot()).toString('base64');
    const differ = await page.evaluate(async pictures => {
      const [a, b] = await Promise.all(pictures.map(async data => {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'image/png' })), canvas = new OffscreenCanvas(bitmap.width, bitmap.height), pen = canvas.getContext('2d');
        pen.drawImage(bitmap, 0, 0);
        return pen.getImageData(0, 0, bitmap.width, bitmap.height);
      }));
      const seen = { share: 0, pixels: 0, most: 0, box: [a.width, a.height, 0, 0] };
      for (let i = 0; i < a.data.length; i += 4) {
        const off = Math.max(...[0, 1, 2].map(c => Math.abs(a.data[i + c] - b.data[i + c])));
        if (off <= 48) continue;
        const x = i / 4 % a.width, y = Math.floor(i / 4 / a.width), box = seen.box;
        seen.pixels++; seen.most = Math.max(seen.most, off); seen.box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
      }
      seen.share = seen.pixels / (a.width * a.height);
      return seen;
    }, [last, still]);
    return differ;
  };
  const intoSpotlight = page => page.evaluate(() => openSpotlight()), outOfSpotlight = page => page.evaluate(() => closeSpotlight());
  for (const [label, screen, there, back] of [
    ['a phone', { deviceScaleFactor: 3 }, intoSpotlight, outOfSpotlight],
    ['a phone, with a question of one line', { deviceScaleFactor: 3, query: '?q=94' }, intoSpotlight, outOfSpotlight],
    ['a phone that is turned', { deviceScaleFactor: 3 }, page => page.setViewportSize({ width: 844, height: 390 }), page => page.setViewportSize({ width: 390, height: 844 })],
    ['a phone with a sharp screen', { viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.625 }, intoSpotlight, outOfSpotlight],
    ['a computer', COMPUTER, intoSpotlight, outOfSpotlight],
    ['a computer with a sharp screen', { ...COMPUTER, deviceScaleFactor: 2 }, intoSpotlight, outOfSpotlight],
  ]) check(`the crown, the name and the rest arrive in Spotlight and on the card as exactly what stays, on ${label}`, screen, async page => {
    await next(page); await page.waitForTimeout(2200);
    for (const [way, go] of [['into Spotlight', there], ['back to the card', back]]) {
      const r = await swapAtTheEnd(page, () => go(page));
      assert(r.share < .0005, `${way}: ${JSON.stringify(r)}`);
      await page.waitForTimeout(600);
    }
  });

  check('the first card leaves the frame where it lies, from the start card and from a newly chosen deck', {}, async page => {
    const frameMoves = go => page.evaluate(async go => {
      (0, eval)(go);
      let gone = 0;
      for (let i = 0; i < 20; i++) {
        await new Promise(done => { setTimeout(done, 20); });
        const gold = [...document.querySelectorAll('#frUnder [data-at], #frOver [data-at]')];
        gone += [document.getElementById('frame'), ...gold].filter(el => el.getAnimations().length || getComputedStyle(el).opacity !== '1').length;
      }
      return gone;
    }, go);
    await page.waitForTimeout(1900);   // the opening, where it does draw itself, is over
    assert(await frameMoves('nextCard()') === 0 && await kind(page) === 'card', 'the frame drew itself again after the start card');
    await settle(page); await page.evaluate(() => openSheet('deck')); await settle(page);
    assert(await frameMoves("document.querySelector('[data-do=select]').click()") === 0, 'the frame drew itself again for a new deck');
  });

  check('turning the phone brings Spotlight, and turning back brings back what was there: the card, or Spotlight itself', {}, async page => {
    for (let i = 0; i < 3; i++) await next(page);
    await turn(page, 844, 390); assert(await page.evaluate(() => shape === 'side' && spotVisible()), 'no Spotlight on its side');
    await page.touchscreen.tap(600, 180); await settle(page); assert(await at(page) === 4, 'a press on its side drew nothing');
    await turn(page, 390, 844); assert(await page.evaluate(() => !spotVisible() && !document.getElementById('table').inert), 'the card did not come back');
    await page.evaluate(() => openSpotlight()); await turn(page, 844, 390); await turn(page, 390, 844);
    assert(await page.evaluate(() => spotVisible()), 'Spotlight, opened by its sign, was closed by turning');
  });

  // A phone whose picture can be turned by the page. `picture` is what the page asked of it (the checks then turn the
  // window themselves, and `free` leaves it to the phone's own setting); hold() is the motion sensor.
  const turnable = () => {
    let full = null;
    Object.assign(window, { picture: 'free', hold: way => {
      const pull = { side: { x: 9.6, y: 1, z: 1 }, upright: { x: .5, y: 9, z: 3 }, flat: { x: .4, y: .5, z: 9.8 } }[way];
      dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: pull }));
    } });
    const fullscreenIs = el => { full = el; document.dispatchEvent(new Event('fullscreenchange')); };
    Object.defineProperty(document, 'fullscreenElement', { get: () => full });
    Element.prototype.requestFullscreen = async () => fullscreenIs(document.documentElement);
    document.exitFullscreen = async () => { window.picture = 'free'; fullscreenIs(null); };
    ScreenOrientation.prototype.lock = async way => { if (!full) throw new DOMException('', 'SecurityError'); window.picture = way; };
    ScreenOrientation.prototype.unlock = () => { window.picture = 'free'; };
  };
  const held = async (page, way) => { await page.evaluate(w => window.hold(w), way); await page.waitForTimeout(600); return page.evaluate(() => window.picture); };
  const picture = page => page.evaluate(() => window.picture);
  const leave = page => page.locator('#spotlight [data-sign="leave"]').click();

  check('Spotlight turns along under rotation lock, only for a turn made while it is open', { init: turnable }, async page => {
    await next(page); await settle(page);
    assert(await held(page, 'side') === 'free', 'the card screen turned against the lock');
    await page.evaluate(() => openSpotlight()); await settle(page);
    assert(await held(page, 'side') === 'free', 'Spotlight turned for someone who lay down before opening it');
    await held(page, 'upright'); await held(page, 'flat'); assert(await picture(page) === 'free', 'a phone put flat turned the picture');
    assert(await held(page, 'side') === 'landscape', 'the picture did not come along');
    await turn(page, 844, 390); assert(await held(page, 'flat') === 'landscape', 'put flat on its side, it let go');
    assert(await held(page, 'upright') === 'free', 'upright again, the picture was not let go');
    await turn(page, 390, 844); assert(await page.evaluate(() => spotVisible() && shape === 'upright'), 'not back in upright Spotlight');
    await leave(page); await settle(page); assert(await held(page, 'side') === 'free' && await page.evaluate(() => !spotVisible() && !document.fullscreenElement), 'left, it still listens');
  });

  check('one press on the way-out sign brings the card from a phone on its side, however Spotlight was opened', { init: turnable }, async page => {
    const isNew = () => page.evaluate(() => document.querySelector('#spotlight [data-sign="leave"]').classList.contains('new'));
    await next(page); await settle(page);
    for (const bySign of [false, true]) {
      if (bySign) await page.evaluate(() => openSpotlight());
      await turn(page, 844, 390); assert(await isNew() === !bySign, `the sign's light, ${bySign ? 'the second' : 'the first'} time`);
      await leave(page); await page.waitForTimeout(100); assert(await picture(page) === 'portrait', 'the picture did not stand up');
      await turn(page, 390, 844); assert(await page.evaluate(() => !spotVisible() && shape === 'upright' && !document.getElementById('table').inert), 'no card');
      assert(await held(page, 'side') === 'portrait', 'let go while the phone still lay');
      assert(await held(page, 'upright') === 'free' && await page.evaluate(() => !document.fullscreenElement), 'not let go once upright');
    }
    await page.evaluate(() => openSheet('deck')); await settle(page); await turn(page, 844, 390); await leave(page); await turn(page, 390, 844);
    assert(await page.evaluate(() => sheetOpen() && !sheet.aside && !spotVisible()), 'the open Deck did not come back');
  });

  check('called back to the card and opened again with the phone still on its side, Spotlight lies that way at once', { init: turnable }, async page => {
    await next(page); await turn(page, 844, 390); await leave(page); await turn(page, 390, 844); await held(page, 'side');
    await page.locator('#foot [data-act="spotlight"]').click(); await page.waitForTimeout(100);
    assert(await picture(page) === 'landscape', `the picture is ${await picture(page)}`);
  });

  check('a phone that cannot turn its picture shows no way-out sign on its side; turning back still leaves', {}, async page => {
    await next(page); await turn(page, 844, 390);
    assert(await page.evaluate(() => document.querySelector('#spotlight [data-sign="leave"]').disabled), 'a sign that does nothing');
    await turn(page, 390, 844); assert(await page.evaluate(() => !spotVisible()), 'turning back did not leave');
  });

  check('a phone turned while a card is on its way in leaves one card', {}, async page => {
    await next(page); await settle(page);
    await page.evaluate(() => { nextCard(); }); await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(TURN_MS);
    await page.evaluate(() => { nextCard(); }); await turn(page, 390, 844);
    assert(await page.evaluate(() => document.querySelectorAll('#faces .face').length === 1 && document.querySelectorAll('#spFaces .sp-face').length <= 1), 'two cards on the table');
  });

  for (const [width, height] of [[1024, 600], [1920, 1080], [3440, 1440]]) check(`the star and the three cards are as large in Spotlight as on the card, in a window of ${width} by ${height}`, size(width, height), async page => {
    const drawn = where => page.evaluate(where => ['star', 'three'].map(act => document.querySelector(`${where} [data-act="${act}"] svg`).getBoundingClientRect().width), where);
    await next(page); await settle(page);
    const onCard = await drawn('#table');
    await page.evaluate(() => openSpotlight()); await page.waitForTimeout(TURN_MS);
    const there = await drawn('#spotlight');
    assert(there.every((w, i) => Math.abs(w - onCard[i]) < 1), `${onCard} on the card, ${there} in Spotlight`);
  });

  check('three questions in Spotlight: opened with them up nothing is drawn, one press takes one', {}, async page => {
    await page.evaluate(() => setThree(true)); await next(page); await settle(page);
    await page.locator('#foot [data-act="spotlight"]').click(); await page.waitForTimeout(1000);
    assert(await page.evaluate(() => state.currentIndex === -1 && state.pickerOpen) && await page.locator('#spotlight .sp-pick').count() === 3, 'the three are not in Spotlight');
    await page.touchscreen.tap(195, 60); assert(await page.evaluate(() => state.pickerOpen), 'a press beside them took one');
    const id = await page.evaluate(() => state.pickOptions.options[1].id);
    await page.locator('#spotlight .sp-pick').nth(1).click(); await settle(page);
    assert(await page.evaluate(want => shownCard().id === want && !state.pickerOpen, id), 'the one pressed is not the card');
  });

  check('the app opens on an empty table and the card draws itself; a press on the way works, and the logo comes after the frame', {}, async page => {
    await page.reload({ waitUntil: 'commit' });
    await page.waitForFunction(() => typeof tableKind === 'string' && tableKind === 'start' && !document.documentElement.classList.contains('unopened') && $('foot').getAnimations().length > 0);
    const early = await page.evaluate(() => ({ foot: +getComputedStyle($('foot')).opacity, words: +getComputedStyle(document.querySelector('#faces .box')).opacity, next: $('nextWord').textContent }));
    assert(early.foot < .5 && early.words < .5 && early.next === 'Draw', `it did not start empty: ${JSON.stringify(early)}`);
    await page.locator('#btnNext').click(); await settle(page);
    assert(await at(page) === 1 && await page.locator('#faces .face').count() === 1, 'a press while it opened did not draw');
    await page.waitForTimeout(1200);
    assert(await page.evaluate(() => ['brand', 'head', 'foot', 'cardGround'].every(id => getComputedStyle($(id)).opacity === '1')), 'something stayed dim');
  });

  check('the start card\'s logo: every corner of both diamonds is closed, and no line runs into them', { reducedMotion: 'reduce' }, async page => {
    const faults = await page.evaluate(() => {
      const logo = document.querySelector('#faces .logo'), drawn = (path, x, y) => path.isPointInStroke(new DOMPoint(x, y)), tip = 2.1;
      const open = [['.lg-a', 90], ['.lg-b', 110]].flatMap(([cls, x]) => [[x - 36 - tip, 100], [x, 64 - tip], [x + 36 + tip, 100], [x, 136 + tip]].filter(at => !drawn(logo.querySelector(cls), ...at)).map(at => `${cls} is open at ${at}`));
      const inside = [...logo.querySelectorAll('.lg-lines path')].filter(path => [82, 91, 109, 118].some(y => [-1, 1].some(side => drawn(path, 100 + side * (46 - Math.abs(y - 100) - 2.6), y)))).map(path => `${path.getAttribute('d')} runs into a diamond`);
      return [...open, ...inside];
    });
    assert(!faults.length, faults.join('; '));
  });

  check('reduced motion: nothing travels, and every step still arrives', { reducedMotion: 'reduce' }, async page => {
    await next(page); await page.waitForTimeout(60);
    const moves = await page.evaluate(() => document.getAnimations().filter(a => a instanceof Animation && a.effect.getKeyframes().some(k => k.transform || k.clipPath || k.strokeDashoffset)).length);
    assert(moves === 0, `${moves} things travel`);
    await page.evaluate(() => openSpotlight()); await settle(page); await next2(page); await settle(page);
    assert(await at(page) === 2 && await page.locator('#spFaces .sp-face').count() === 1, 'Spotlight did not follow');
  });
  const next2 = page => page.keyboard.press('ArrowRight');

  // What stands on the card screen, in any window: inside it, the words inside the card, and nothing over anything else.
  const misfits = page => page.evaluate(() => {
    const out = [], box = el => el.getBoundingClientRect(), seen = el => { const b = box(el); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const inside = (el, name, hold = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }) => { const b = box(el); if (b.left < hold.left - 1 || b.top < hold.top - 1 || b.right > hold.right + 1 || b.bottom > hold.bottom + 1) out.push(`${name} sticks out (${[b.left, b.top, b.right, b.bottom].map(Math.round)})`); };
    const spot = spotVisible(), parts = [...document.querySelectorAll(spot ? '#spotlight .sp-sign:not(.gone)' : '#title, #btnDeck, #head .sign, #foot > *')].filter(seen);
    parts.forEach(el => inside(el, el.id || el.dataset.sign));
    const words = [...document.querySelectorAll(spot ? '#spFaces .q, #spFaces .sp-name' : '#faces .q, #faces .name')].filter(seen), hold = spot ? undefined : box(document.getElementById('card'));
    words.forEach(el => inside(el, `"${el.textContent.slice(0, 20)}"`, hold));
    words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (!a.contains(b) && !b.contains(a) && over(box(a), box(b))) out.push(`"${a.textContent.slice(0, 20)}" over "${b.textContent.slice(0, 20)}"`); }));
    if (!spot) { inside(document.getElementById('card'), 'the card'); parts.forEach(el => { if (over(box(el), hold)) out.push(`${el.id || el.dataset.sign} over the card`); }); }
    else parts.forEach(s => words.forEach(w => { if (over(box(s), box(w))) out.push(`${s.dataset.sign} over "${w.textContent.slice(0, 20)}"`); }));
    if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) out.push('the page scrolls');
    return out;
  });
  const longest = page => page.evaluate(() => {
    const long = l => ALL_CARDS.filter(c => l(c)).sort((a, b) => b.question.length - a.question.length)[0];
    const card = long(c => c.level !== 'aron');
    state.visibleDeck = [card, long(c => c.level === 'aron')]; state.fullDeck = [...state.visibleDeck]; state.currentIndex = -1; startCovered = false;
    nextCard();
  });
  for (const [label, screen] of [['a small phone', { ...PHONE, ...size(360, 640) }], ['a phone', { ...PHONE, ...size(390, 750) }], ['a large phone', { ...PHONE, ...size(430, 932) }],
    ['a phone on its side, with its browser bar', { ...PHONE, ...size(844, 320), init: turnable }], ['a phone on its side', { ...PHONE, ...size(844, 390), init: turnable }], ['a tablet', { ...PHONE, ...size(768, 1024) }], ['a tablet on its side', { ...PHONE, ...size(1024, 768) }],
    ['a low laptop', size(1280, 620)], ['a computer', size(1440, 900)], ['a large screen', size(1920, 1080)], ['half a window', size(800, 600)], ['a narrow window', size(500, 900)]]) {
    check(`everything fits on ${label}: start card, the longest questions, three questions, Spotlight`, screen, async page => {
      const fits = async what => { await page.waitForTimeout(1000); const bad = await misfits(page); assert(!bad.length, `${what}: ${bad.join('; ')}`); };
      await fits('start card');
      await page.evaluate(() => { twistOn = true; }); await longest(page); await fits('the longest question with Twist');
      await page.evaluate(() => { twistOn = false; nextCard(); }); await fits('the longest of The 36');
      await page.evaluate(() => { if (shape !== 'side') openSpotlight(); }); await fits('Spotlight');
      await page.evaluate(() => { initDeck(); pickMode = true; nextCard(); }); await fits('three questions in Spotlight');
      await page.evaluate(() => closeSpotlight()); await fits('three questions');
    });
  }

  for (const [name, size] of [['a phone', PHONE], ['a computer', COMPUTER]]) {
    check(`the opening screen says Draw, and Next once a card is up: ${name}`, size, async page => {
      const words = () => page.evaluate(() => [document.getElementById('nextWord').textContent, document.querySelector('#spSigns [data-act="next"]').getAttribute('aria-label')].join());
      assert((await page.locator('#nextWord').textContent()) === 'Draw', 'the opening screen does not say Draw');
      await page.evaluate(() => openSpotlight()); await page.waitForTimeout(600);
      assert(await words() === 'Draw,Draw', `on the start card in Spotlight: ${await words()}`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(600);
      await page.locator('#btnNext').click(); await page.waitForTimeout(400);
      assert((await page.locator('#nextWord').textContent()) === 'Next', 'Next did not come with the first card');
    });
  }

  for (const [name, size] of [['a phone', PHONE], ['a computer', COMPUTER]]) {
    check(`what is pressed lights at the touch and lets go again: ${name}`, size, async page => {
      await next(page); await settle(page);
      for (const on of ['#btnDeck', '#btnMenu', '#btnNext']) {
        const lit = await page.evaluate(on => {
          const el = document.querySelector(on), look = () => [el, ...el.querySelectorAll('*')].map(e => { const s = getComputedStyle(e); return s.color + s.fill + s.filter; }).join();
          const send = type => el.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, button: 0, pointerType: 'touch' }));
          const before = look(); send('pointerdown'); const held = look(); send('pointerup');
          return held !== before;
        }, on);
        assert(lit, `${on} shows nothing while it is held`);
        await page.waitForTimeout(500);
        assert(!await page.locator('.down').count(), `${on} stays lit`);
      }
    });

    check(`Ways to play is on the start card, and gives its place back with the first card: ${name}`, size, async page => {
      const ways = page.locator('#btnWays'), clear = await page.evaluate(() => {
        const range = document.createRange(); range.selectNodeContents(document.getElementById('btnWays'));
        return range.getBoundingClientRect().right + 8 <= document.querySelector('#count svg').getBoundingClientRect().left;
      });
      assert(clear, 'Ways to play runs into the counter');
      await ways.click(); await settle(page);
      assert(await page.evaluate(() => sheetOpen() && sheet.name === 'ways') && !await page.locator('#sheet .bk').count(), 'it did not open, or has an arrow back to a Menu nobody opened');
      await page.locator('#sheet .x').click(); await settle(page);
      assert(await kind(page) === 'start', 'closing it did not return to the start card');
      await next(page); await settle(page);
      assert(!await ways.isVisible() && await page.locator(size === PHONE ? '#btnSpot' : '#btnBack').isVisible(), 'its place was not given back');
    });
  }

  check('every button in the app lights under the mouse, all of its words, and shows a press', { ...COMPUTER, hasTouch: false, isMobile: false, reducedMotion: 'reduce' }, async page => {
    const dull = [];
    // the diamond and the lines of a row say what is picked, so they stay as they are
    const look = button => button.evaluate(async el => {
      for (let n = 0; n < 3; n++) await new Promise(requestAnimationFrame);
      const from = el.matches('.under') ? el.parentElement : el;
      const words = [...from.querySelectorAll('.press, .list, .qt, .q, path')].filter(e => !e.closest('mask, .dia, .rl') && (el === from || !e.closest('button'))), seen = words.length ? words : [from];
      const own = e => { const s = getComputedStyle(e); return s.color + s.fill + s.stroke + s.filter; };
      return seen.map(e => { let all = own(e); for (let p = e; p !== from; p = p.parentElement) all += own(p.parentElement); return all; });
    });
    const go = async (where, buttons) => {
      for (const button of await buttons.all()) {
        if (!await button.isVisible() || !await button.isEnabled() || !await button.evaluate(el => !el.closest('[inert]'))) continue;
        await page.mouse.move(2, 2); const rest = await look(button);
        await button.hover(); const lit = await look(button);
        await button.evaluate(el => el.classList.add('down')); const held = await look(button);
        await button.evaluate(el => el.classList.remove('down'));
        const name = `${where}: ${(await button.getAttribute('aria-label')) || (await button.innerText()).trim().split('\n')[0]}`;
        if (lit.some((l, i) => l === rest[i])) dull.push(`${name} (mouse)`);
        if (held.some((h, i) => h === lit[i])) dull.push(`${name} (press)`);
      }
    };
    await go('start card', page.locator('button:not(#sheet button):not(#spotlight button)'));
    await next(page); await next(page);
    await go('card', page.locator('button:not(#sheet button):not(#spotlight button)'));
    for (const name of ['deck', 'menu', 'played']) {
      await page.evaluate(n => openSheet(n), name); await settle(page);
      await go(name, page.locator('#sheet .page:last-child button'));
      await page.evaluate(() => closeSheet()); await settle(page);
    }
    assert(!dull.length, dull.join('; '));
  });
  for (const [name, size] of [['a phone', PHONE], ['a small phone', { ...PHONE, viewport: { width: 320, height: 568 } }], ['a computer', COMPUTER]]) {
    check(`a game from the last visit goes on with Continue, and a new deck says Draw again: ${name}`, size, async page => {
      const word = () => page.locator('#nextWord').textContent();
      await page.evaluate(() => { state.cardLimit = 30; rebuildHand(); });
      for (let n = 1; n <= 12; n++) await next(page);
      const card = await page.evaluate(() => shownCard().question);
      await page.reopen();
      assert(await kind(page) === 'start' && await word() === 'Continue', `reopened, the button says ${await word()}`);
      const clear = await page.evaluate(() => document.getElementById('count').getBoundingClientRect().right <= document.querySelector('#nextWord').getBoundingClientRect().left);
      assert(clear, 'Continue runs into the counter');
      await next(page);
      assert(await page.evaluate(() => shownCard().question) === card && await word() === 'Next', 'Continue did not bring back the card that was there');
      await page.reopen();
      await page.evaluate(() => { pickDeck('friends'); initDeck(); refresh(); });
      assert(await word() === 'Draw', `a new deck over the waiting game: ${await word()}`);
    });
  }

  check('on a computer the signs on the card are no larger than those around it, with more room to press', COMPUTER, async page => {
    await page.locator('#btnNext').click(); await page.waitForTimeout(400);
    const [sign, ...marks] = await page.evaluate(() => ['#btnMenu svg', '.mark--star svg', '.mark--three svg', '.mark--star', '.mark--three'].map(s => document.querySelector(s).getBoundingClientRect().width));
    assert(marks[0] <= sign && marks[1] <= sign && marks[2] >= 44 && marks[3] >= 44, `sign ${sign}, on the card ${marks}`);
  });

  check('every press on a phone has room for a finger: 44 pixels each way', {}, async page => {
    const small = () => page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !b.disabled && !b.closest('[inert], .gone')).map(b => {
      // the room is the button with what it adds around itself (::before / ::after)
      const box = b.getBoundingClientRect(), grown = ['::before', '::after'].map(p => getComputedStyle(b, p)).filter(s => s.content !== 'none' && s.position === 'absolute');
      const w = Math.max(box.width, ...grown.map(s => parseFloat(s.width) || 0)), h = Math.max(box.height, ...grown.map(s => parseFloat(s.height) || 0));
      return { name: b.id || b.dataset.sign || b.dataset.act || b.textContent.trim().slice(0, 20), w: Math.round(w), h: Math.round(h) };
    }).filter(b => b.w < 44 || b.h < 44));
    await next(page); await settle(page);
    let bad = await small(); assert(!bad.length, `card screen: ${JSON.stringify(bad)}`);
    await page.evaluate(() => openSpotlight()); await page.waitForTimeout(1000);
    bad = await small(); assert(!bad.length, `Spotlight: ${JSON.stringify(bad)}`);
  });

  // ── The first moment, the screen's sleep, the notch ──
  check('while the app loads nothing stands in the wrong place, in other letters or under another name', { init: () => {
    window.early = [];
    const look = () => { const table = document.getElementById('table'); if (table && getComputedStyle(table).visibility !== 'hidden') window.early.push(`${document.getElementById('nextWord').textContent} ${document.getElementById('btnWays').offsetWidth > 0} ${!!document.querySelector('#table [aria-hidden] #nextWord, #table > .go')}`); requestAnimationFrame(look); };
    requestAnimationFrame(look);
  } }, async page => {
    await settle(page);
    const seen = await page.evaluate(() => [...new Set(window.early)]);
    assert(seen.join() === 'Draw true false', `seen: ${seen.join(' | ')}`);
    const letters = await page.evaluate(() => [...document.fonts].map(f => `${f.display} ${f.status}`));
    assert(letters.length === 5 && letters.every(l => l.startsWith('block')) && letters.filter(l => l.endsWith(' loaded')).length === 4, letters.join());
  });
  check('after one visit the app opens without internet, in its own letters', { serviceWorkers: 'allow' }, async page => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.context().setOffline(true);
    await page.reopen(); await next(page); await settle(page);
    const { card, fonts } = await page.evaluate(() => ({ card: tableView().kind, fonts: [...document.fonts].filter(f => f.status === 'loaded').length }));
    assert(card === 'card' && fonts === 4, `${card}, ${fonts} fonts`);
  });
  const lock = () => { window.held = 0; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { await new Promise(done => { setTimeout(done, 200); }); window.held++; return { released: false, async release() { if (!this.released) window.held--; this.released = true; } }; } } }); };
  check('the screen stays on while a card lies there, and is let go on the start card and out of sight', { init: lock }, async page => {
    const held = async () => { await page.waitForTimeout(450); return page.evaluate(() => window.held); };
    const sight = state => page.evaluate(s => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, state);
    assert(await held() === 0, 'held before the first card');
    await page.evaluate(() => { openSpotlight(); setTimeout(closeSpotlight, 50); });
    assert(await held() === 0, 'still held after a short look at Spotlight');
    await next(page); assert(await held() === 1, 'not held with a card up');
    await next(page); assert(await held() === 1, 'asked for twice');
    await sight('hidden'); assert(await held() === 0, 'held out of sight');
    await sight('visible'); assert(await held() === 1, 'not taken up again');
  });
  const SAFE = { upright: [390, 844, 47, 34, 0], side: [844, 390, 0, 21, 59], wide: [1180, 820, 24, 20, 0] };
  for (const [name, [width, height, top, bottom, side]] of Object.entries(SAFE)) check(`the notch and the home bar cover nothing: ${name}`, { viewport: { width, height } }, async page => {
    await page.addStyleTag({ content: `:root { --safe-top: ${top}px !important; --safe-bottom: ${bottom}px !important; --safe-left: ${side}px !important; --safe-right: ${side}px !important; }` });
    await page.evaluate(() => { layout(); nextCard(); }); await page.waitForTimeout(1200);
    const under = () => page.evaluate(([t, b, x]) => [...document.querySelectorAll('button, .q, .name, .sp-name, #title, .label, .say')]
      .filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[inert], .gone, .scroll'))
      .filter(e => { const r = e.getBoundingClientRect(); return r.top < t - 1 || r.bottom > innerHeight - b + 1 || r.left < x - 1 || r.right > innerWidth - x + 1; }).map(e => e.id || e.textContent.slice(0, 20) || e.dataset.sign), [top, bottom, side]);
    let bad = await under(); assert(!bad.length, `the card: ${bad}`);
    if (name === 'side') return;
    for (const which of ['deck', 'menu']) {
      await page.evaluate(w => openSheet(w), which); await page.waitForTimeout(450);
      bad = await under(); assert(!bad.length, `${which}: ${bad}`);
      await page.evaluate(() => closeSheet()); await page.waitForTimeout(350);
    }
    await page.evaluate(() => openSpotlight()); await page.waitForTimeout(1000);
    bad = await under(); assert(!bad.length, `Spotlight: ${bad}`);
  });
  check('Twist switched on while a card is still on its way in stands on that card', {}, async page => {
    await page.evaluate(() => { nextCard(); setTwist(true); }); await settle(page);
    assert(await page.locator('#faces .twist:not([hidden])').count() === 1, 'no Twist on the card');
    await page.evaluate(() => { nextCard(); setTwist(false); }); await settle(page);
    assert(await page.locator('#faces .twist:not([hidden])').count() === 0, 'Twist stayed');
  });

  // ── A new version, picked up while the app stays open ──
  const versioned = async (options = {}) => {
    const page = await openApp(options), served = { stamp: null };
    await page.route(page.url0, async route => {
      const response = await route.fetch(), body = await response.text();
      await route.fulfill({ response, body: route.request().resourceType() === 'fetch' && served.stamp ? body.replace(/\?v=[\w.-]+/g, `?v=${served.stamp}`) : body });
    });
    const show = how => page.evaluate(hidden => {
      if (hidden) Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      else { const t = Date.now(); Date.now = () => t + 6e7; }   // a minute later
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.visibilityState;
    }, how === 'away');
    const stays = async why => { await page.waitForTimeout(700); assert(await page.evaluate(() => window.same === true).catch(() => false), `reloaded ${why}`); };
    const reloads = () => page.waitForFunction(() => window.same !== true && document.readyState === 'complete' && typeof tableView === 'function', null, { timeout: 5000 });
    const mark = () => page.evaluate(() => { window.same = true; });
    await mark();
    return { page, served, show, stays, reloads, mark, close: async () => { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.context().close(); } };
  };
  check('a new version goes in only on the start card with nothing open, never offline, never twice; Three stays on', {}, async () => {
    const { page, served, show, stays, reloads, mark, close } = await versioned();
    await show('front'); await stays('although nothing changed');
    served.stamp = 'NEWER';
    await next(page); await show('front'); await stays('in the middle of a hand');
    await page.evaluate(() => { startOver(); setThree(true); openSheet('menu'); }); await show('away'); await stays('with the menu open');
    await page.evaluate(() => closeSheet()); await page.context().setOffline(true); await show('away'); await stays('while offline');
    await page.context().setOffline(false); await show('away'); await reloads();
    assert(await page.evaluate(() => pickMode && tableView().kind === 'start' && sessionStorage.getItem('bu-reloaded-for') === 'NEWER'), 'after the reload Three was off, or it was not the start card');
    await mark(); await show('front'); await stays('twice for the same version');
    await close();
  });
  check('without a place to remember the reload, no new version is looked for', { init: () => Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } }) }, async page => {
    let fetched = 0;
    page.on('request', r => { if (r.resourceType() === 'fetch') fetched++; });
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(400);
    assert(fetched === 0, 'it looked for one');
  });

  check('every deck\'s line keeps to its two lines above the card on a computer', COMPUTER, async page => {
    const tall = await page.evaluate(async () => {
      await document.fonts.ready;
      const el = document.getElementById('deckLine'), two = parseFloat(getComputedStyle(el).lineHeight) * 2 + 1;
      return Object.keys(PRESETS).filter(id => { pickDeck(id); refresh(); return el.offsetHeight > two; });
    });
    assert(!tall.length, `too long: ${tall.join()}`);
  });
};
