# Movement

Code: `motion.js` (times in `MOVE`, curves in `EASE`); Spotlight's own in `spotlight.js`.

**One idea:** everything grows out of the crown. The gold and the card never leave.

- **The next card.** The words go, the crown folds shut (130ms), opens in the next card's colour, and that colour runs down both sides of the frame to
  the foot, over the old one. The question can be read after about a third of a second.
- **The last card of an arc.** The same, and as the colour reaches the foot, the foot opens (from about .7 s, 340ms). On Next it shuts
  together with the crown, and the new arc opens from the crown.
- **The first card of a hand.** The frame draws itself from the crown down, then the words come (about 1.8s).
- **A press during a movement** starts the next one from what is on the screen; the screen never waits.
- **Turning a phone.** The crown and the category stay, the card fades, the lines stretch across, the question comes large. Turning back,
  the lines run down into the card again. A window changes more than once during a turn: the movement goes on over the new drawing from the moment it had reached.
- **Spotlight by its sign:** the crown glides from the card to its place.
- **A swipe** gives a little under the finger; the card never travels.
- **On a computer** the fine lines beside the rows slip behind the card and come out again with a run of light.
- **Reduced motion:** nothing travels; what is new fades in.
