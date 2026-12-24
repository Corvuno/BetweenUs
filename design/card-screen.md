# The card screen

Code: `screen.js` (what stands where), `frame.js` (the drawing), `card.js` (what lies on the table).

**The card** is a playing card, 5 to 7: upright on a phone, wide on a computer, because questions are wide and a
computer's height is what runs out. It takes the room the rows leave. Its frame is one drawing for every size, made of
separate pieces from the crown down (`GEO`, `drawFrame`), so the colour can run along it.

**On its face:** the category's name between two lines, the question, the star low on the left and the three cards low on the
right. The question stands at the card's middle, at one size, and steps down only when it doesn't fit.

**Twist** stands on the card's foot under its own name, in dark gold, its sentence halfway between that
name and the point of the frame. The question gets the room above it. A wildcard has no Twist.

**Three** puts three questions on the one card, each with its category's name and an arrow; each is pressed as a whole. On a
computer the other two dim under the mouse. The frame then takes the deck's colour, and gold for a Custom deck. Next
reads Redraw.

**The start card** has the logo, which draws itself and then breathes in the deck's colour, over "Each question is a door, left slightly
open." It opens by a press, never by a swipe. A hand from the last visit waits under it.

**A wildcard** has its name in gold and a large faint question mark. **After Dark** has a red glow from the foot and a faint star behind the question.

**Around the card.** Above: the name with the logo in its lines, the deck's name with its sentence, the Menu, and on a computer
Spotlight. Below: Spotlight on a phone, Back on a computer, the counter, Next. The counter shows a stone per card of the arc: gone, now, still to come;
a longer arc shows the ten around the card. In Random there is no end to count to, so it shows only the cards that have been and flows on. On a computer four slants run from the rows to the window's edge, and the left and right of the card stay dark.

**The last card of an arc** has an open foot: the fan at the card's foot stands open like the crown and in its colours, so the
card ends the way it began, for as long as it lies there. It says "that was an arc" without a word. The card the counter's last
stone stands for wears it, also when Back brings it up again; three questions to choose from don't, the card picked from them does.
Random, a fixed set and a card brought back have none.

**Back** goes to the first card of the game, through every arc before this one, also after the app was closed; the counter then shows the arc
that card was in. Next walks forward through the same cards before it draws a new one. Three questions that were up wait where they were.

**The note** is one short line over the foot that says what just happened, with Undo where that can be undone. A new card or a new
hand lets go of an Undo that would take it away.
