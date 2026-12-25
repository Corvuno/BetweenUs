# The card screen

Code: `screen.js` (what stands where), `frame.js` (the drawing), `card.js` (what lies on the table).

**The card** is a playing card, 5 to 7: upright on a phone, wide on a computer, because questions are wide and a
computer's height is what runs out. It takes the room the rows leave. Its frame is one drawing for every size, made of
separate pieces from the crown down (`GEO`, `drawFrame`), so the colour can run along it.

**On its face:** the category's name between two lines, the question, the star low on the left and the three cards low on the
right. The question's words can be marked and copied; marking them draws no card. On a computer these two keep the size of the signs in the rows, since the card there grows far more than its surroundings; what can be pressed is larger than the sign. The question stands at the card's middle, at one size, and steps down only when it doesn't fit.

**Twist** stands on the card's foot under its own name, in dark gold, its sentence halfway between that
name and the point of the frame. The question gets the room above it. A wildcard has no Twist.

**Three** puts three questions on the one card, each with its category's name and an arrow; each is pressed as a whole. On a
computer the other two dim under the mouse. The frame then takes the deck's colour, and gold for a Custom deck. Next
reads Redraw.

**The start card** has the logo, which draws itself and then breathes in the deck's colour, over "Each question is a door, left slightly
open." Next reads Draw as long as no card is on the table, and Continue when a game from the last visit waits under it. It opens by a press, never by a swipe. A hand from the last visit waits under it.

**A wildcard** has its name in gold and a large faint question mark. **After Dark** has a red glow from the foot and a faint star behind the question.

**Around the card.** Above: the name with the logo in its lines, the deck's name with its sentence, the Menu, and on a computer
Spotlight. Below: Spotlight on a phone, Back on a computer, the counter, Next. Until a card is up there is nothing to go back to or to
show large, so Ways to play stands in that place; on a computer Draw then goes without its small line where Ways to play has no room for one. The counter shows a stone per card of the arc: gone, now, still to come;
a longer arc shows the ten around the card. In Random there is no end to count to, so it shows the cards that have been and one empty stone for the next, and flows on. On a computer four slants run from the rows to the window's edge, and the left and right of the card stay dark.
The two beside the title have two fine lines each: together they read as a drawing, one alone as a stray mark. The deck's name and
sentence get the same room for every deck (`HEAD_ROW` in `screen.js`), so nothing there moves when another is picked, and where it
gets tight the divider under the title grows shorter. Only a window too narrow for the title to hang between them goes without all of them.

**Back** goes to the first card of the game, through every arc before this one, also after the app was closed; the counter then shows the arc
that card was in. Next walks forward through the same cards before it draws a new one. Three questions that were up wait where they were.

**The note** is one short line that says what just happened, with Undo where that can be undone. On a phone it stands between the card and
the row under it, so it covers nothing to press; on a computer over the counter. A new card or a new hand lets go of an Undo that would take
it away.

**The phone round it.** The screen stays on while a card lies on the table, for a long answer, and is let go on the start card and out of
sight (`syncAwake()` in `spotlight.js`). Installed, the app has the whole screen: everything to read or press stays clear of the notch and
the home bar (`safeArea()` in `screen.js`), and only the ground and the slanted lines run on under them. Nothing shows until it has its place.
