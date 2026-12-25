# Movement

Code: `motion.js` (times in `MOVE`, curves in `EASE`); Spotlight's own in `spotlight.js`.

**One idea:** everything grows out of the crown. The gold and the card never leave.

- **The app opens** on an empty table: the crown comes, unfolds, and the frame draws itself out of it down to the foot, with the light running along.
  The title and the rows round the card follow from top to bottom, then the sentence, and the logo draws itself last. The frame takes about 1.7s; every
  control works from the first moment. It waits for the letters, at most 0.7s. Only here does the frame draw itself: nothing lay there yet.
- **The next card.** The words go, the crown folds shut (130ms), opens in the next card's colour, and that colour runs down both sides of the frame to
  the foot, over the old one. The question can be read after about a third of a second.
- **The first card, from the start card or a newly chosen deck,** comes like any other: the card lies there already, so its frame stays, and only
  the logo and its sentence give way to the name and the question.
- **The row under the card** changes along with the card: a word or sign that gives way goes with the card's words, the next one follows
  (`changeInPlace`). The counter fades over itself, so the stones that stay never dim.
- **Twist, turned on or off** while its card lies there: the question travels to its new place, Twist and its lines come or go.
  A question that then breaks into other lines gives way to itself.
- **A press during a movement** starts the next one from what is on the screen; the screen never waits. The lines beside the card and
  the counter are only drawn again when they differ, so a press elsewhere doesn't cut them off.
- **Into Spotlight and out again** is one movement, there and back (0.42s). What the card and Spotlight both have (the crown, the category, the
  question, the star, the three cards) travels from where it is seen to where it stands next and never leaves the screen. The frame rolls up into
  the crown on the way in and runs down from it on the way out; only what the other side doesn't have fades. A question that breaks into other
  lines crosses over while it travels, and so do three questions that go from rows to columns. Called back half way, everything returns from where it is.
- **What travels is what will stay.** The crown is one drawing (`frame.js`), used by the card and by Spotlight. On the way in Spotlight's own parts
  travel, on the way out the card's own, and the twin is hidden from the first moment, so nothing is swapped on arrival. The card, its words and
  its signs stand on whole pixels, and the frame's fine pieces and Spotlight's crown are drawn afresh while they move (`--shown`, `--at-s` in
  `styles.css`; `--shown` thins the paint and never fades a piece as a group, which Firefox on a phone can leave in the old colour): a picture laid between the pixels goes soft and snaps sharp when it stops. A check lays the last moment over what stays.
- **Full screen** moves the page up under the phone's bars while Spotlight comes. The movement goes on from what was seen, by an estimate of how much
  of the new height lies above the page (`BAR_SHARE`).
- **Turning a phone.** The crown and the category stand in their new place at once with the card hanging from them; then the same movement follows.
  Turning back, the lines run down into the card again. A window changes more than once during a turn: the movement goes on over the new
  drawing from the moment it had reached.
- **The last card of an arc** comes like any other. Two seconds later the lights go down around the question (1.6s), and the light in the frame,
  in Spotlight the crown, fades and swells every 6s until another card comes. Nothing else ends it, and every control works all the while.
  The question never dims. Reduced motion: it sinks and lies still.
- **A swipe** gives a little under the finger; the card never travels.
- **On a computer** the next card moves as on a phone, with a longer and firmer light, because the frame lies far from the question. The lines beside the
  rows belong to that same light: those at the top answer when it leaves the crown, those at the foot when it gets there. The fine ones slip
  behind the card and come out with it.
- **In The Deck** a chapter's line keeps its pieces and only moves them: the diamond runs to the share that is in, the colour comes
  behind it, and out is the same way back (a third of a second, `styles.css`, `.moves`). Another press turns it round from where it is.
  All lines move together when a deck is picked; the count changes at once, so there is one thing to follow.
- **Reduced motion:** nothing travels; what is new fades in, and a sheet fades where it stands.
