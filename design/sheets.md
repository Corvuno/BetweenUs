# The Deck and the Menu

Code: `sheet.js` (the sheet itself), `deck-sheet.js`, `menu-sheet.js`; the rules of picking are in `selection.js`.

**The sheet** slides up over the dimmed card screen. A page that is shorter than the screen shows whole, a longer one opens at
the full height; either way it opens in one go, and scrolling leaves it where it is. It closes by a pull on its head, a press beside it, Escape or the back button, one page at a time. On a computer it is as wide as the card, and what is
chosen stands left, what belongs to it right; a gold line between them points at the picked deck and ends alike above and below it. Its top edge wears the deck's colour with the crown's dip in the middle.
Light surfaces lie on the dark; where a part begins the gold dips to a point at its heading.

**The Deck.** Ten decks, then the chapters with their categories, then how you play, then Select deck.
- A deck shows whether it is picked the way a chapter and Wildcards do. Not picked: a grey name and a hollow diamond that keeps the
  deck's colour. Picked: a filled diamond, the name firmer and in its colour, a bright number and the double line.
- Under How you play a setting's name leads and its choices stand a step smaller; only the picked one is gold.
- Every press works at once on the cards still to come; the card on the table stays. Select deck starts a fresh hand.
- A chapter's name takes it in or out whole; its arrow opens it. It unfolds downward and
  the list stays where it is, also when it runs on past the foot. Picking another deck leaves it there too. Its number is what is on out of what the picked deck
  offers there, so a chapter with everything on reads as full. The line under it shows the same, and moves there (`design/motion.md`). Chapters the picked deck doesn't have fold away.
- The star beside After Dark is a switch of its own: hollow is off, filled is on. On, about one card in three comes from After Dark once
  that chapter is in. It can be set before the chapter is, and is kept with the game.
- Everything and Balanced become Custom when edited; the other decks keep their name. After Dark, whole or one category of it, is no
  edit: it is a safety switch, so Everything and Balanced keep their name with it in or out.
- What plays outside the ten (Custom, a fixed set) gets a row of its own, only while it plays. On a phone the list moves with it, so
  nothing under the finger shifts.
- A fixed set rests the settings: they stay in their place, dimmed and out of reach. Cards is the length of an arc, 5 to 30 in steps of five, and reads on from Shuffle's line; with Random it
  stays in its place, dimmed and out of reach. Nothing under How you play moves when something is switched: a sentence that changes keeps the
  room of its longest version. Moved in the middle of an arc, the cards drawn so far stay and the rest follows the new length; an arc made shorter than
  that still gets the card it ends on. Shuffle's sentence is about the one picked. Strangers and Coworkers have no Wildcards. With
  nothing chosen, or a fixed set, Wildcards lies in the grey of what can't be pressed.
- On a phone the head and the foot behind Select deck are two solid parts with a clear edge, and nothing lies over the list: a row that
  runs on under them stays readable up to the cut, so half a chapter shows that there is more. Each belongs to the card that slides under
  it, the decks and How you play. The light on that card's edge runs into the head or the foot with the finger and comes to rest there,
  so with their card in view they are one block, and once it has gone by they keep its edge. The brown never switches at one point.
  The other phone pages have the same head. The list stays where the finger leaves it.
- The two gold edges of those cards never leave a phone's screen (Played and Saved games keep theirs under the title the same way): each rides on its card, and where the card goes under the head or the
  foot the edge rests there and the list goes on beneath it. So above Select deck its point is there from the start and says that more
  comes; How you play lifts it off when it arrives.
- The row with the picked deck stays under the title in the same way, both decks of it, while the other rows go by beneath. A chapter
  changed further down makes the deck Custom in sight: the old row fades, Custom comes and its line is drawn; nothing in the list moves. With
  None the row it was in last stays, with nothing picked.
- The row and the edges slow down on the way to their place and speed up the same way when they leave, always with the finger and in no
  time of their own (`BRAKE` in `sheet.js`). With reduced motion, or a browser that can't tie a movement to the scroll, they just stop.
- On a computer the chapters dissolve over a chapter and a half above How you play, less as the end comes near.
- In a low window on a computer the list of decks stands closer, then the headings go; the settings' sentences stay on any ordinary laptop.

**The Menu.** Played, Favourites, Save, Start over, and under How it works: Ways to play, which also opens straight from the start card and then has only its cross. Press a question in Played to have it come next; Back returns to the
card that was there. A favourite that loses its star stays in the list until the sheet closes. A game as a file, to take it to another
device, is under Saved games. A saved game is called by its day and time until it gets a name. When the device has no room left, Save says so in the note. Start over tells how many cards of the deck are left. Start over and Delete have an Undo.
A press on a saved game puts it on the table at once, the way a press on a deck does, and the sheet stays open on it: the game that is
lit in the list is always the one being played. The game that was there is kept first, also when it wasn't saved yet; when the device has
no room for it, the press does nothing but say so. The games stay in their places while the page is open, so a second press goes back.
Under the lit game stand Playing now, Rename, Delete, moving it to another device, and its questions. Delete takes the game off the table
too: the one played before it comes back, or else a fresh start. On a phone the row with the game on the table stays under the title like
the picked deck's, and pressing the other game in it starts at the top of that one's questions.
Intermezzo is a line in the dev version only.
