// The game's rules: which cards come up, in what order, and what Three, Twist, Wildcards and About do to that.

export default ({ check, assert, openApp }) => {
  const next = page => page.locator('#btnNext').click();
  const freshHand = (page, { three = false, mode = 'arc' } = {}) => page.evaluate(({ three, mode }) => {
    setTwist(false);
    pickMode = three;
    Object.assign(state, { randomMode: mode, cardLimit: 5, sessionLog: [], seenFrom: 0, sitOut: {} });
    state.skippedSeen.clear();
    initDeck();
  }, { three, mode });
  const picker = (page, open = true) => page.waitForFunction(o => state.pickerOpen === o, open, { timeout: 3000 });
  const cardIs = (page, n) => page.waitForFunction(want => state.currentIndex + 1 === want && !state.pickerOpen, n, { timeout: 3000 });
  const options = page => page.evaluate(() => { const { step, options: cards, planned } = state.pickOptions; return { step, ids: cards.map(c => c.id), planned: planned.id, depths: cards.map(c => levelDepth(c.level)), depth: levelDepth(planned.level) }; });
  const onTable = page => page.locator('#faces .face:not([inert]) .pick');

  check('About leans the draw: a deck brings its own lean, a chapter leaves it, and leaning to Us brings those cards forward', {}, async page => {
    const r = await page.evaluate(() => {
      pickDeck('partner'); const partner = intentFocus;
      toggleChapter('surface'); toggleCategory('self'); const after = intentFocus;
      pickDeck('solo'); const solo = intentFocus;
      const pool = ALL_CARDS.filter(c => !SPICY_LEVELS.includes(c.level));
      const usShare = lean => { intentFocus = lean; let n = 0; for (let i = 0; i < 200; i++) n += applyIntent(pool).slice(0, 10).filter(c => levelFocus(c.level) === 1).length; return n / 2000; };
      return { partner, after, solo, mid: usShare(0), us: usShare(1), you: usShare(-1) };
    });
    assert(r.partner === .5 && r.after === .5 && r.solo === -1, `lean: ${JSON.stringify(r)}`);
    assert(r.us > r.mid * 2 && r.you < r.mid / 2 && r.you > 0, `lean did not weight the draw: ${JSON.stringify(r)}`);
  });

  check('hand size: a hand of 5 is 5, Random goes on in fives whatever an arc takes, and running out starts a fresh pass', {}, async page => {
    const r = await page.evaluate(() => {
    const keep = { lim: state.cardLimit, log: state.sessionLog, from: state.seenFrom, fo: intentFocus };
    intentFocus = 0.75;
    const sel = getFilteredCards(), unseenN = 12;
    const seed = () => { state.sessionLog = shuffle(sel).slice(0, sel.length - unseenN).map(c => entryOf(c)); state.seenFrom = 0; };
    const out = { sizes: [] };
    state.cardLimit = 5; seed();
    for (let i = 0; i < 3; i++) { initDeck(true); out.sizes.push(state.visibleDeck.length); state.visibleDeck.forEach(c => state.sessionLog.push(entryOf(c))); }
    const logLen = state.sessionLog.length;
    initDeck(true);
    out.fresh = { size: state.visibleDeck.length, seenFrom: state.seenFrom, logLen, logKept: state.sessionLog.length === logLen };
    state.randomMode = 'wild'; state.cardLimit = 20; seed(); initDeck(true); out.wild = state.visibleDeck.length; state.randomMode = 'arc';
    state.cardLimit = keep.lim; state.sessionLog = keep.log; state.seenFrom = keep.from;
    intentFocus = keep.fo;
    return out;
  });
    assert(r.sizes.join() === '5,5,2', `hands of 5 from 12 unseen: got ${r.sizes.join()}`);
    assert(r.fresh.size === 5 && r.fresh.seenFrom === r.fresh.logLen && r.fresh.logKept, `fresh pass after the last unseen card: ${JSON.stringify(r.fresh)}`);
    assert(r.wild === 5, `Random drew up ${r.wild}`);
  });

  check('Three inside a hand of 5: three different questions at the planned depth on every step, then the next hand offers three too', {}, async page => {
    await freshHand(page, { three: true });
    for (let i = 0; i < 5; i++) {
      await next(page); await picker(page);
      const o = await options(page), others = await page.evaluate(() => {
        const { planned } = state.pickOptions, hand = new Set(state.visibleDeck.map(c => c.id)), seen = _seenSet();
        return getFilteredCards().filter(c => levelDepth(c.level) === levelDepth(planned.level) && !hand.has(c.id) && !seen.has(c.id) && !_sittingOut(c) && !state.handOffered.has(c.id)).map(c => c.level);
      });
      assert(o.step === i && new Set(o.ids).size === 3 && o.ids.includes(o.planned), `step ${i}: ${JSON.stringify(o)}`);
      const reach = new Set(others).size >= 3 ? 0 : 1;   // a depth short of categories borrows from the one beside it
      if (others.length >= 2) assert(o.depths.every(d => Math.abs(d - o.depth) <= reach), `step ${i}: options at depths ${o.depths}, planned at ${o.depth}`);
      await onTable(page).nth(i % 3).click(); await cardIs(page, i + 1);
      assert(await page.evaluate(id => shownCard().id === id, o.ids[i % 3]), `step ${i}: the card is not the one picked`);
    }
    const st = await page.evaluate(() => ({ len: state.visibleDeck.length, logged: state.sessionLog.length, hand: state.handNo }));
    assert(st.len === 5 && st.logged === 5, `after 5 picks: ${JSON.stringify(st)}`);
    await next(page); await picker(page);
    const o = await options(page);
    assert(o.step === 0 && o.ids.length === 3 && await page.evaluate(() => state.handNo) === st.hand + 1, `next hand: ${JSON.stringify(o)}`);
    assert(await page.evaluate(() => Object.keys(state.sitOut).length) >= 10, 'the ten passed over do not sit out the new hand');
  });

  check('Three late in a pass: three options on every step, none twice, none from the hand, every card logged once', {}, async page => {
    for (const mode of ['arc', 'wild']) {
      await freshHand(page, { three: true, mode });
      await page.evaluate(() => { const all = getFilteredCards(); state.loggedQuestions.clear(); state.sessionLog = all.slice(0, all.length - 7).map(entryOf); state.sessionLog.forEach(c => state.loggedQuestions.add(c.id)); initDeck(); });
      const offered = new Set();
      for (let i = 0; i < 5; i++) {
        await next(page); await picker(page);
        const o = await options(page), hand = await page.evaluate(() => state.visibleDeck.map(c => c.id));
        assert(o.step === i && new Set(o.ids).size === 3, `${mode} step ${i}: ${JSON.stringify(o)}`);
        o.ids.filter(id => id !== o.planned).forEach(id => { assert(!hand.includes(id) && !offered.has(id), `${mode} step ${i}: an extra option is from the hand or was offered before`); offered.add(id); });
        await onTable(page).first().click(); await cardIs(page, i + 1);
      }
      assert(await page.evaluate(() => new Set(state.sessionLog.map(c => c.id)).size === state.sessionLog.length), `${mode}: a card was logged twice`);
    }
  });

  check('Three offers three categories; late in a pass an unseen card of the same category beats a seen one of another', {}, async page => {
    const r = await page.evaluate(() => {
    const out = { bad: [], cats: 0, late: [] };
    closePicker(); state.pickOptions = null;
    state.cardLimit = 5; state.sitOut = {}; state.skippedSeen.clear(); state.seenFrom = 0;
    const resetSeen = () => { state.sessionLog = []; state.loggedQuestions.clear(); };
    for (const mode of ['arc', 'wild']) {
      state.randomMode = mode;
      out.cats = new Set(getFilteredCards().map(c => c.level)).size;
      for (let n = 0; n < 40; n++) {
        resetSeen(); state.handOffered = new Set(); initDeck();
        for (let step = 0; step < state.visibleDeck.length; step++) {
          const o = buildPickOptions(step);
          const lv = new Set(o.map(c => c.level));
          if (o.length !== 3 || lv.size !== 3) out.bad.push(`${mode} hand ${n} step ${step}: ${o.map(c => c.level).join(' / ')}`);
        }
      }
      // late in a pass: everything seen except cards of the planned card's own category
      for (const step of [2, 3]) {
        resetSeen(); state.handOffered = new Set(); initDeck();
        const planned = state.visibleDeck[step], hand = new Set(state.visibleDeck.map(c => c.question));
        const same = getFilteredCards().filter(c => c.level === planned.level && !hand.has(c.question));
        getFilteredCards().filter(c => c.level !== planned.level).forEach(c => { state.sessionLog.push(entryOf(c)); state.loggedQuestions.add(c.id); });
        const o = buildPickOptions(step);
        const extras = o.filter(c => c.question !== planned.question);
        out.late.push({ mode, step, n: same.length, ok: extras.length === 2 && extras.every(c => c.level === planned.level) });
      }
    }
    resetSeen(); initDeck();
    return out;
  });
    assert(r.cats >= 3 && !r.bad.length, `options from repeated categories: ${r.bad.slice(0, 5).join('; ')} (${r.bad.length} in all)`);
    r.late.forEach(l => { if (l.n >= 2) assert(l.ok, `${l.mode} step ${l.step}: an unseen card of the same category was passed over`); });
  });

  check('Redraw gives three others, which count as passed over, on the card and in Spotlight; Back closes the choice', {}, async page => {
    await freshHand(page, { three: true });
    await next(page); await picker(page);
    await onTable(page).first().click(); await cardIs(page, 1);
    await next(page); await picker(page);
    assert((await page.locator('#nextWord').textContent()) === 'Redraw', 'Next does not read Redraw');
    const one = await options(page);
    await next(page); await page.waitForTimeout(300);
    const two = await options(page);
    assert(two.step === one.step && two.ids.length === 3 && two.ids.every(id => !one.ids.includes(id)), `Redraw: ${JSON.stringify([one, two])}`);
    assert(await page.evaluate(ids => ids.every(id => state.handOffered.has(id) && state.sitOut[id] > state.handNo), one.ids), 'the three passed over are not counted as passed over');
    await page.evaluate(() => openSpotlight()); await page.waitForTimeout(500);
    await page.locator('#spotlight [data-act="redraw"]').click(); await page.waitForTimeout(400);
    const three = await options(page);
    assert(three.ids.every(id => !two.ids.includes(id)), 'Redraw in Spotlight gave the same questions');
    await page.keyboard.press('Escape'); await page.keyboard.press('ArrowLeft'); await picker(page, false);
    assert((await page.locator('#nextWord').textContent()) === 'Next', 'Next did not get its word back');
  });

  check('Three on and off in the middle of a hand: no restart, and off with the choice up lays the planned card', {}, async page => {
    await freshHand(page);
    await next(page); await cardIs(page, 1);
    const hand = await page.evaluate(() => state.handNo);
    await page.locator('#faces [data-act="three"]').click();
    await picker(page);
    assert(await page.evaluate(() => pickMode && state.currentIndex === 0 && state.pickOptions.step === 1), 'Three did not offer the next card');
    const { planned } = await options(page);
    await page.keyboard.press('3'); await cardIs(page, 2);
    assert(await page.evaluate(([id, no]) => shownCard().id === id && state.handNo === no && !pickMode, [planned, hand]), 'the planned card did not take the step');
  });

  check('cards passed over in Three sit out the next hand, come back in the one after, and are never logged', {}, async page => {
    await freshHand(page, { three: true });
    await next(page); await picker(page);
    const passed = (await options(page)).ids.slice(1);
    await onTable(page).first().click(); await cardIs(page, 1);
    const r = await page.evaluate(ids => {
      const unseen = () => new Set(state.fullDeck.slice(0, state.drawUnseen).map(c => c.id));
      const out = { logged: ids.some(id => state.sessionLog.some(c => c.id === id)) };
      initDeck(true); out.next = ids.some(id => unseen().has(id) || state.visibleDeck.some(c => c.id === id));
      initDeck(true); out.after = ids.every(id => unseen().has(id) && !(id in state.sitOut));
      return out;
    }, passed);
    assert(!r.logged && !r.next && r.after, JSON.stringify(r));
  });

  check('a hand never stacks three of one category while others are unseen (Random and Arc in fives, longer runs of the spread; Three too)', {}, async page => {
    const r = await page.evaluate(() => {
    closePicker(); state.pickOptions = null;
    const out = { bad: 0, hands: 0, short: 0, worst: 0, threeBad: 0, threeTried: 0, cappedOnly: null };
    const all = getFilteredCards();
    const lv = [...new Set(all.map(c => c.level))];
    const big = lv.includes('family') ? 'family' : lv[0];
    const others = lv.filter(l => l !== big).slice(0, 10);
    const setPool = (levels, perOther, perBig) => {
      const keep = new Set();
      levels.forEach(l => all.filter(c => c.level === l).slice(0, l === big ? perBig : perOther).forEach(c => keep.add(c.question)));
      state.sessionLog = all.filter(c => !keep.has(c.question)).map(c => entryOf(c));
      state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {};
      return keep.size;
    };
    const maxRun = (hand) => { let w = 0; for (let i = 0; i < hand.length; i += 5) { const m = {}; hand.slice(i, i + 5).forEach(c => { m[c.level] = (m[c.level] || 0) + 1; }); w = Math.max(w, ...Object.values(m)); } return w; };
    for (const [mode, lim] of [['arc', 5], ['wild', 5]]) {
      state.randomMode = mode; state.cardLimit = lim; pickMode = false;
      for (let i = 0; i < 150; i++) {
        const n = setPool([big, ...others], 2, 10);
        state.handNo++;
        const b = buildFullDeck(); const hand = sliceVisibleDeck(b.deck, b.unseen);
        out.hands++;
        if (hand.length !== Math.min(lim, n)) out.short++;
        const w = maxRun(hand); out.worst = Math.max(out.worst, w);
        if (w > 2) out.bad++;
      }
    }
    /* Three: the options for a step must not push its run of five past two */
    state.randomMode = 'arc'; state.cardLimit = 5;
    for (let i = 0; i < 60; i++) {
      setPool([big, ...others], 2, 10); state.handNo++;
      const b = buildFullDeck(); state.fullDeck = b.deck; state.drawUnseen = b.unseen;
      state.visibleDeck = sliceVisibleDeck(b.deck, b.unseen); state.handOffered.clear();
      for (let step = 0; step < 5; step++) {
        const opts = buildPickOptions(step);
        const rest = state.visibleDeck.filter((c, k) => k !== step);
        out.threeTried++;
        opts.forEach(o => { const cnt = rest.filter(c => c.level === o.level).length; if (cnt >= 2) out.threeBad++; });
      }
    }
    /* crowded long hands: whenever the unseen cards CAN fill the hand at two per category
       per run (exact max-flow/min-cut check), no run may hold a third */
    const fillable = (counts, size) => {
      const runs = Array.from({ length: Math.ceil(size / 5) }, (_, i) => Math.min(5, size - i * 5)).sort((x, y) => y - x);
      const sum = (xs) => xs.reduce((a, b) => a + b, 0);
      return Math.min(...Array.from({ length: runs.length + 1 }, (_, k) =>
        sum(runs.slice(k)) + sum(counts.map(n => Math.min(n, sum(runs.slice(0, k).map(r => Math.min(2, r))))))));
    };
    out.crowded = { hands: 0, avoidable: 0, short: 0 };
    intentFocus = 0; state.spiceMode = false; state.handOffered.clear();
    const shapes = [[3, 6, 6, 11, 4, 4], [8, 3, 3, 3, 3], [10, 3, 3, 3, 3, 3], [12, 12, 12, 12, 12, 12], [9, 9, 2, 2, 2]];
    for (const lim of [null, 20]) for (const shape of shapes) for (let i = 0; i < 24; i++) {
      const keep = new Set();
      lv.slice().sort(() => Math.random() - 0.5).slice(0, shape.length).forEach((l, j) => all.filter(c => c.level === l).slice(0, shape[j]).forEach(c => keep.add(c.question)));
      state.sessionLog = all.filter(c => !keep.has(c.question)).map(c => entryOf(c));
      state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {}; state.handNo++;
      const unseen = all.filter(c => keep.has(c.question)), size = Math.min(lim ?? Infinity, unseen.length);
      const hand = _spreadRuns(orderUnseen(unseen, all), size, false).slice(0, size);
      const counts = Object.values(Object.groupBy(unseen, c => c.level)).map(g => g.length);
      out.crowded.hands++;
      if (hand.length !== Math.min(lim ?? Infinity, keep.size)) out.crowded.short++;
      if (maxRun(hand) > 2 && fillable(counts, hand.length) >= hand.length) out.crowded.avoidable++;
    }
    /* After Dark joining an Arc hand: it never opens, and the hand still climbs from the lightest depth and lands on medium */
    const savedToggles = new Set(state.activeToggles), savedSpice = state.spiceMode, savedSafe = state.safeMode;
    SPICY_LEVELS.forEach(l => state.activeToggles.add(l));
    state.spiceMode = true; state.safeMode = false; intentFocus = 0; state.randomMode = 'arc'; state.cardLimit = 5;
    out.shape = { hands: 400, broken: 0 };
    const bandsOn = [...new Set(getFilteredCards().map(c => levelDepth(c.level)))].sort((a, b) => a - b);
    for (let i = 0; i < out.shape.hands; i++) {
      state.sessionLog = []; state.seenFrom = 0; state.skippedSeen.clear(); state.sitOut = {}; state.handNo++;
      const b = buildFullDeck();
      const h = sliceVisibleDeck(b.deck, b.unseen), d = h.map(c => levelDepth(c.level));
      if (SPICY_LEVELS.includes(h[0].level) || d[0] !== bandsOn[0] || d.at(-1) !== bandsOn[Math.floor((bandsOn.length - 1) / 2)]) out.shape.broken++;
    }
    state.activeToggles = savedToggles; state.spiceMode = savedSpice; state.safeMode = savedSafe;
    /* only two categories selected: hands still fill to the size picked (long Arc too) */
    state.randomMode = 'arc'; state.cardLimit = 10;
    const n2 = setPool([big, others[0]], 8, 8);
    state.handNo++;
    const b2 = buildFullDeck(); out.cappedOnly = { n: n2, got: sliceVisibleDeck(b2.deck, b2.unseen).length };
    return out;
  });
    assert(r.short === 0, `hands came out short: ${r.short}/${r.hands}`);
    assert(r.bad === 0, `${r.bad} of ${r.hands} hands had 3+ cards of one category in a run of five (worst ${r.worst})`);
    assert(r.crowded.short === 0 && r.crowded.avoidable === 0, `crowded hands: ${JSON.stringify(r.crowded)}`);
    assert(r.shape.broken === 0, `${r.shape.broken} of ${r.shape.hands} Arc hands with After Dark opened on it or lost their shape`);
    assert(r.threeBad === 0, `${r.threeBad} Three options would stack a third card of a category`);
    assert(r.cappedOnly.got === Math.min(10, r.cappedOnly.n), `two categories did not fill a hand: ${JSON.stringify(r.cappedOnly)}`);
  });

  check('Arc opens on the lightest depth, peaks after the climb and ends on medium, at every length from 5 to 30', {}, async page => {
    const r = await page.evaluate(() => {
    closePicker(); state.pickOptions = null; pickMode = false;
    const saved = new Set(state.activeToggles), keepIntent = intentFocus;
    const out = { hands: 0, len: 0, shape: 0, repeats: 0, deepMiddle: 0, tops: {} };
    const broad = Object.keys(CATEGORIES).filter(k => !CATEGORIES[k].optIn && !CATEGORIES[k].gate && k !== 'backup');
    for (const sel of [saved, new Set(broad)]) for (const lim of ARC_SIZES) for (let i = 0; i < 80; i++) {
      state.activeToggles = new Set(sel); state.randomMode = 'arc'; state.cardLimit = lim;
      state.sessionLog = []; state.seenFrom = 0; state.sitOut = {}; state.skippedSeen.clear(); state.handNo++;
      const b = buildFullDeck(); const h = sliceVisibleDeck(b.deck, b.unseen);
      out.hands++;
      if (h.length !== lim) out.len++;
      const d = h.map(c => levelDepth(c.level));
      const bands = [...new Set(getFilteredCards().map(c => levelDepth(c.level)))].sort((a, b) => a - b);
      const top = bands.at(-1), medium = bands[Math.floor((bands.length - 1) / 2)];
      const early = d.slice(0, Math.floor(lim * 0.4));
      if (d[0] !== bands[0] || d.at(-1) !== medium || early.includes(top) || d.some((x, k) => k && x === top && d[k - 1] === top)) out.shape++;
      if (!d.includes(top)) out.deepMiddle++;
      const tops = d.filter(x => x === top).length;
      out.tops[lim] = Math.max(out.tops[lim] ?? 0, tops);
      h.forEach((c, k) => { if (k && c.level === h[k - 1].level) out.repeats++; });
    }
    /* a one-card hand (the last unseen card), After Dark or not, comes back as that card */
    out.single = [ALL_CARDS.find(c => !SPICY_LEVELS.includes(c.level)), ALL_CARDS.find(c => SPICY_LEVELS.includes(c.level))]
      .every(c => { const h = _arcRuns([c], 5); return h.length === 1 && h[0] === c; });
    state.activeToggles = saved; intentFocus = keepIntent;
    /* an older game saved with every card in one hand lands on 20 */
    state.randomMode = 'arc'; state.cardLimit = null; initDeck();
    const arc = { lim: state.cardLimit, len: state.visibleDeck.length };
    return { out, arc };
  });
    assert(r.out.tops[5] === 1 && r.out.tops[10] <= 2 && r.out.tops[20] <= 4, `too many of the deepest depth in a hand: ${JSON.stringify(r.out.tops)}`);
    assert(r.out.len === 0 && r.out.single, `${r.out.len} Arc hands came out short, a hand of one ${r.out.single ? 'is' : 'is not'} that card`);
    assert(r.out.shape === 0 && r.out.deepMiddle === 0, `${r.out.shape} of ${r.out.hands} hands lost the shape, ${r.out.deepMiddle} never reached the deepest`);
    assert(r.out.repeats === 0, `${r.out.repeats} back-to-back repeats of a category`);
    assert(r.arc.lim === 20 && r.arc.len === 20, `All: ${JSON.stringify(r.arc)}`);
  });

  check('the look-ahead that spreads categories agrees with trying every possibility', {}, async page => {
    const r = await page.evaluate(() => {
    const every = (left, places, runRoom, inRun, plan) => {
      const roomIn = level => Math.max(0, Math.min(RUN_CAP - (inRun.get(level) ?? 0), runRoom));
      const holds = (k, withCurrent) => {
        let supply = plan.outside[k] + (withCurrent ? 0 : runRoom);
        for (const [level, n] of left) supply += Math.min(n, plan.cap[k] + (withCurrent ? roomIn(level) : 0));
        return supply >= places;
      };
      return plan.cap.every((_, k) => holds(k, false) && holds(k, true));
    };
    const rnd = (n) => Math.floor(Math.random() * (n + 1));
    let states = 0, disagree = 0, firstBad = null, fillable = 0;
    for (let i = 0; i < 4000; i++) {
      const after = rnd(40), runRoom = rnd(5);
      const left = new Map(), inRun = new Map();
      const cats = 1 + rnd(8);
      for (let c = 0; c < cats; c++) { left.set('c' + c, rnd(14)); inRun.set('c' + c, rnd(3)); }
      if (i % 7 === 0) inRun.set('c0', 3);
      const plan = _laterRunsPlan(after);
      const places = Math.max(0, runRoom + after - rnd(3));
      const a = _canFillRuns(left, places, runRoom, inRun, plan), b = every(left, places, runRoom, inRun, plan);
      states++; if (b) fillable++;
      if (a !== b) { disagree++; firstBad ??= JSON.stringify({ after, runRoom, places, left: [...left], inRun: [...inRun] }); }
    }
    return { states, disagree, firstBad, fillable };
  });
    assert(r.disagree === 0, `${r.disagree} of ${r.states} states differ; first: ${r.firstBad}`);
    assert(r.fillable > 200 && r.fillable < r.states - 200, `the random states are one-sided (${r.fillable} of ${r.states})`);
  });

  check('cards an older version skipped still count as seen, and a fresh pass empties them', {}, async page => {
    const r = await page.evaluate(() => {
      const all = getFilteredCards();
      state.skippedSeen = new Set([all[0].id]);
      const seen = _seenSet().has(all[0].id), logged = state.sessionLog.some(c => c.id === all[0].id);
      state.sessionLog = all.slice(1).map(entryOf); state.seenFrom = 0;
      initDeck(true);
      return { seen, logged, fresh: state.seenFrom === state.sessionLog.length, left: state.skippedSeen.size, hand: state.visibleDeck.length };
    });
    assert(r.seen && !r.logged && r.fresh && r.left === 0 && r.hand === 5, JSON.stringify(r));
  });

  // [is it a wildcard, for every card] for a number of hands the app builds by itself
  const wildcardHands = (page, hands, limit) => page.evaluate(({ hands, limit }) => {
    state.cardLimit = limit;
    return Array.from({ length: hands }, () => { state.sessionLog = []; state.seenFrom = 0; initDeck(); return state.visibleDeck.map(c => c.level === WILDCARD_LEVEL); });
  }, { hands, limit });
  check('wildcards: one in about seven hands, never first, never two; none in Strangers, Coworkers, a fixed set or with the switch off', { wildcards: true }, async page => {
    for (const limit of [5, 10, 20]) {
      const hands = await wildcardHands(page, 150, limit), some = hands.filter(h => h.some(Boolean)).length;
      assert(hands.every(h => !h[0] && h.filter(Boolean).length <= 1), `a wildcard came first or twice (${limit})`);
      assert(some > 5 && some < 45, `${some} of 150 hands had a wildcard (${limit})`);
    }
    for (const deck of ['work', 'newpeople', 'colbertmode', 'aronmode']) {
      await page.evaluate(d => applyPreset(d), deck);
      assert((await wildcardHands(page, 100, 5)).every(h => !h.some(Boolean)), `a wildcard came up in ${deck}`);
    }
    await page.evaluate(() => { applyPreset('balanced'); setWildcardSwitch(false); });
    assert((await wildcardHands(page, 150, 5)).every(h => !h.some(Boolean)), 'a wildcard came up with the switch off');
    await page.reopen();
    assert(await page.evaluate(() => !state.wildcards), 'the switch was not remembered');
  });

  check('a wildcard on the table: its name in gold, no Twist, and it is kept with a saved hand', { wildcards: true }, async page => {
    const wild = await page.evaluate(() => {
      const [a, b] = ALL_CARDS.filter(c => c.level === 'culture');
      state.visibleDeck = [a, WILDCARD_CARDS[0], b]; state.fullDeck = [...state.visibleDeck]; state.currentIndex = state.reachedIdx = -1;
      twistOn = true; nextCard(); nextCard();
      return { q: shownCard().question, line: twistLine };
    });
    await page.waitForTimeout(900);
    const face = page.locator('#faces .face:not([inert])');
    assert(wild.line === '' && /Wildcard/i.test(await face.locator('.name').textContent()) && (await face.locator('.box .q').textContent()) === wild.q, 'the wildcard is not shown as one');
    await page.evaluate(() => openSpotlight()); await page.waitForTimeout(900);
    const mark = await page.evaluate(() => { const el = document.querySelector('#spFaces .wild'), box = document.querySelector('#spFaces .sp-q').getBoundingClientRect(), own = el?.getBoundingClientRect(); return el && { light: +getComputedStyle(el).opacity, off: Math.abs(own.top + own.height / 2 - box.top - box.height / 2) }; });
    assert(mark && mark.light < .1 && mark.off < 2, `the wildcard's mark in Spotlight: ${JSON.stringify(mark)}`);
    await page.evaluate(() => closeSpotlight()); await page.waitForTimeout(700);
    await next(page);
    assert(await page.evaluate(() => twistLine !== ''), 'Twist did not come back after the wildcard');
    const back = await page.evaluate(() => { const data = JSON.parse(JSON.stringify(serializeSession())); state.visibleDeck = []; restoreSessionData(data); return state.visibleDeck.map(c => c.level).join(); });
    assert(back === 'culture,wildcard,culture', `a saved hand lost its wildcard: ${back}`);
  });

  check('After Dark is opt-in: a deck never switches it on, what you switched on returns with a deck that offers it, and the work version has none', {}, async page => {
    const r = await page.evaluate(() => {
      const dark = () => SAFE_BLOCKED_LEVELS.filter(l => state.activeToggles.has(l)).join(), out = {};
      pickDeck('partner'); out.fresh = dark();
      toggleCategory('flesh'); out.on = dark(); out.name = deckName();
      pickDeck('work'); out.work = dark(); out.locked = state.safeMode;
      pickDeck('partner'); out.back = dark();
      toggleCategory('flesh'); pickDeck('friends'); pickDeck('partner'); out.off = dark();
      return out;
    });
    assert(r.fresh === '' && r.on === 'flesh' && r.name === 'Partner' && r.work === '' && r.locked && r.back === 'flesh' && r.off === '', JSON.stringify(r));
    const work = await openApp({ query: '?profile=work' });
    const w = await work.evaluate(() => { selectAll(); toggleChapter('afterdark'); toggleCategory('flesh'); return { dark: SAFE_BLOCKED_LEVELS.some(l => state.activeToggles.has(l)), shown: SAFE_BLOCKED_LEVELS.some(categoryShown), cards: getFilteredCards().some(c => SPICY_LEVELS.includes(c.level)) }; });
    await work.context().close();
    assert(!w.dark && !w.shown && !w.cards, `the work version: ${JSON.stringify(w)}`);
  });

  check('a deck keeps its name when edited, except Everything and Balanced, which turn Custom and back', {}, async page => {
    const names = await page.evaluate(() => {
      const out = [], say = () => out.push(deckName());
      pickDeck('balanced'); toggleCategory('flesh'); say(); toggleCategory('flesh');
      toggleCategory('culture'); say(); toggleCategory('culture'); say();
      pickDeck('friends'); toggleCategory('attract'); say();
      pickDeck('balanced'); selectNone(); say(); out.push(state.activeToggles.size);
      selectAll(); say(); out.push(deckSubtitle());
      pickDeck('work'); selectAll(); out.push(state.activeToggles.has('deep') || SAFE_BLOCKED_LEVELS.some(l => state.activeToggles.has(l)));
      return out;
    });
    assert(names.join() === 'Balanced,Custom,Balanced,Friends,Custom,0,Custom,Off script.,false', names.join());
  });

  check('Balanced has Warm on and the Us categories for one kind of company off, also in a game saved before that', {}, async page => {
    const r = await page.evaluate(() => {
      const is = () => ['warm', 'us', 'uscolleague', 'usfriend', 'uslove', 'flesh'].filter(l => state.activeToggles.has(l)).join();
      const fresh = is(), offered = ['uscolleague', 'usfriend', 'uslove'].every(categoryShown);
      const toggles = [...state.activeToggles].filter(l => l !== 'warm').concat('usfriend', 'uslove', 'flesh');
      restoreSessionData({ ...serializeSession(), toggles });
      const old = is(); toggleCategory('flesh');
      return [fresh, offered, old, deckName()].join(' ');
    });
    assert(r === 'warm,us true warm,us,flesh Balanced', r);
  });

  check('Three offers three categories on the first card of an arc, also where one category is the lightest alone', {}, async page => {
    const bad = await page.evaluate(() => ['balanced', 'friends'].flatMap(deck => {
      state.randomMode = 'arc'; applyPreset(deck);
      return Array.from({ length: 20 }, () => { initDeck(); return buildPickOptions(0).map(c => c.level); })
        .filter(levels => new Set(levels).size !== 3).map(levels => `${deck}: ${levels.join(' / ')}`);
    }));
    assert(!bad.length, `${bad.length} repeated, such as ${bad[0]}`);
  });

  check('fixed sets play in order without Three and Twist: Colbert its fifteen, The 36 all of them', {}, async page => {
    const r = await page.evaluate(() => {
      twistOn = pickMode = true;
      const play = d => { pickDeck(d); initDeck(); return state.visibleDeck.map(c => c.id); }, order = l => ALL_CARDS.filter(c => c.level === l && !COLBERT_OPTIONAL.includes(c.id)).map(c => c.id);
      const aron = play('aronmode'), off = !twistOn && !pickMode; setThree(true); setTwist(true);
      const still = !twistOn && !pickMode, colbert = play('colbertmode');
      return { aron: aron.join() === order('aron').slice(0, aron.length).join(), n: aron.length, colbert: colbert.join() === order('colbert').slice(0, colbert.length).join(), m: colbert.length, off, still };
    });
    assert(r.aron && r.colbert && r.n === 36 && r.m === 15 && r.off && r.still, JSON.stringify(r));
  });

  check('card numbers: every card has its own, none is both live and retired, and slots follow from the category names', {}, async page => {
    const r = await page.evaluate(() => {
    const ids = KNOWN_CARDS.map(c => c.id), retired = RETIRED_CARDS.map(c => c.id);
    return {
      badId: KNOWN_CARDS.filter(c => !Number.isInteger(c.id)).map(c => c.question),
      dupes: ids.filter((id, i) => ids.indexOf(id) !== i),
      retiredDupes: retired.filter((id, i) => retired.indexOf(id) !== i),
      both: ids.filter(id => retired.includes(id)),
      retiredBad: RETIRED_CARDS.filter(c => !Number.isInteger(c.id) || typeof c.question !== 'string' || typeof c.level !== 'string').length,
      next: nextFreeCardId(), top: Math.max(...ids, ...retired),
      slots: [CARDS_BY_ID.get(1), WILDCARD_CARDS[0], WILDCARD_CARDS[1], ALL_CARDS.filter(c => c.level === 'aron')[4], ALL_CARDS.filter(c => c.level === 'usfriend')[3]].map(cardSlot),
      optional: COLBERT_OPTIONAL.map(id => CARDS_BY_ID.get(id)?.question),
      allSlotsOnce: new Set(KNOWN_CARDS.map(cardSlot)).size === KNOWN_CARDS.length,
      stored: (json => KNOWN_CARDS.some(c => json.includes(`"${cardSlot(c)}"`)))(JSON.stringify(serializeSession())),
    };
  });
    assert(!r.badId.length && !r.dupes.length, `cards without a number: ${r.badId}; numbers used twice: ${r.dupes}`);
    assert(!r.retiredDupes.length && !r.both.length && !r.retiredBad, `retired cards: repeated ${r.retiredDupes}, also live ${r.both}, malformed ${r.retiredBad}`);
    assert(r.next === r.top + 1, `next free number ${r.next}, expected ${r.top + 1}`);
    assert(r.slots.join() === `${r.slots[0]},wildcard-1,wildcard-2,the36-5,usfriends-4` && /^[a-z0-9]+-1$/.test(r.slots[0]) && r.allSlotsOnce, `slots: ${r.slots}`);
    assert(r.optional.join('|') === 'Window or aisle?|Earliest memory?|Cats or dogs?', `Colbert's optional cards: ${r.optional}`);
    assert(!r.stored, 'a slot was written into a save');
  });

  check('test link: a number, a slot, a display name or an old code name pulls up the card, and never touches the saved game', {}, async page => {
    const want = await page.evaluate(() => { const nth = (l, n) => ALL_CARDS.filter(c => c.level === l)[n - 1].id; return { fr7: nth('friends', 7), us4: nth('usfriend', 4), a5: nth('aron', 5), d3: nth('date', 3), k2: nth('kinks', 2), wild: WILDCARD_CARDS[1].id }; });
    for (const [query, ids] of [['?Q=214', [214]], ['?q=friendship7,USFRIENDS4', [want.fr7, want.us4]], ['?q=the36-5', [want.a5]], ['?q=date3,kinks2', [want.d3, want.k2]], ['?q=wildcard-2,nonsense,99999,214', [want.wild, 214]]]) {
      const link = await openApp({ query });
      const got = await link.evaluate(() => { nextCard(); return { ids: state.visibleDeck.map(c => c.id), active: state.queryDeckActive, saved: localStorage.getItem('bu-session') }; });
      await link.context().close();
      assert(got.active && got.ids.join() === ids.join() && !got.saved, `${query} gave ${JSON.stringify(got)}, expected ${ids}`);
    }
  });
};
