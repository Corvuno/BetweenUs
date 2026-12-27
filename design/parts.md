# What each screen holds

What every screen has to show, and why: a brief a designer can start from. It names each thing
and what it is for, never how it looks, what it is called on screen or where it sits, so a new
design starts from what the screen must hold instead of from today's screen. How it looks today
is in the screen records next to this file (`card-screen.md` and the others).

Each screen starts with its default state, the one people see while just playing; the other
states follow, each in its own short section. Each item ends with its family and territory from
`DESIGN.md` ("The families") in brackets, since a design is checked family by family: *game* is
the core, what shapes the questions and the evening; *around* is keeping, going back, starting
again, learning the app. Things that hold on every device are listed plainly; "computer" marks
the rest. A copy without the brackets, for handing to a designer, is kept in the project files.

## 1. The card screen

Where the game is played. The question card is the reason for the screen; everything else on it
serves the card or gets out of its way.

### Playing (default, mid-hand)
1. **The name, Between Us**: says at once which product this is. _[identity]_
2. **The logo**: the name's mark; it stands for two people and what lies between them. _[identity]_
3. **The deck's line**, such as "Everything on the table": what kind of evening the deck is set
   for. _[information riding on identity]_
4. **The selected deck**: which deck is being played, by its name. _[information · game]_
5. **The deck's colour**: every deck has its own colour, so which deck is playing reads at a
   glance and the screen belongs to the deck. It shows outside the card, never on its face. A deck
   put together by hand takes the colours of the categories picked. _[colour · game]_
6. **A way to change the deck.** _[control, link · game]_
7. **A way into the menu.** _[control, link · around]_
8. **The card**: holds the question; the one thing people come for. _[centre · game]_
9. **The question**: the card's words, not the app's voice; the main thing to read.
   _[centre · game]_
10. **The category**: which category the question comes from, by its name. _[information · game]_
11. **The category's colour**: every category has its own, so the kind of question reads before
    its words, and cards from one category belong together. It shows only on the card's face.
    _[colour · game]_
12. **A way to keep the question as a favourite**, which also shows whether it is kept.
    _[control, action · around]_
13. **Where you are in the arc**: how many cards are drawn, out of how many; in Random, the cards that have been.
    _[information · game]_
14. **A way to the next card**: the most used control. _[control · game]_
15. **A way to show the question big**, for reading out or passing round. _[control, link · game]_
16. **A way back to the card before** (computer; a phone has it as a gesture).
    _[control · game]_
17. **A way to turn Three on or off**, showing whether it is on. Three: each draw
    offers three questions to choose from. _[control, setting · game]_

On some cards only:
18. **That the card comes from After Dark.** _[information · game]_
19. **That the card is a wildcard**: the players ask their own question. _[information · game]_

### Before the first card
20. **The card before the first question**: nothing has started; the first press draws.
    It carries the logo and the line "Each question is a door, left slightly open."
    _[centre · game]_
21. **A way to draw the first card.** _[control · game]_
    **A way to the rules**: Ways to play, one press away while nothing has started. _[control · game]_
22. **No category chosen**: the card asks for at least one category. _[information · game]_

### Three on
23. **Three questions to choose from**, one of which becomes the card. _[centre · game]_
24. **A way to pass all three over** and get three others for the same step. _[control · game]_

### Twist on
25. **The twist**: a new angle on the question, with it on the card. _[centre · game]_

### End of a hand
A hand runs straight into the next; Played keeps its questions. In the dev version Intermezzo can be on:
26. **The pause**: the card at rest between hands, marked Intermezzo. _[centre · game]_
27. **A way to start the next hand.** _[control · game]_

### Now and then
28. **What just happened**, said once and then gone, with a way to undo it where that can be
    undone. _[information, temporary · around]_

### Fixed sets
The 36 and the Colbert Questionnaire are played start to finish, so Three and Twist are not there.

## 2. The Deck

Where the deck is set: who it's for, what's in it, how it comes.

### Default
1. **What this is, The Deck, and what it asks: what kind of evening?** _[menu · game]_
2. **A way to close it.** _[control, link]_
3. **Presets**: who it's for, ten in all: Everything, Balanced, Strangers, Coworkers, Friends,
   Close friends, Date, Partner, Family, Yourself. _[control, deck choice · game]_
4. **Each preset's colour**: the same colour the deck carries on the card screen, so a deck is
   known by it in both places. _[colour · game]_
5. **Chapters**: six, each with its name and its one line; a chapter can be taken in whole.
   _[control, deck choice · game]_
6. **Each chapter's colour**: marks the chapter. _[colour · game]_
7. **How many of a chapter's categories are in.** _[information · game]_
   **After Dark's star**, on or off: more of After Dark among the cards. _[control, setting · game]_
8. **A chapter's categories**, each one in or out. _[control, deck choice · game]_
9. **Each category's colour**: the same colour its cards carry. _[colour · game]_
10. **A way to take every chapter out**, and **a way to show or hide every chapter's categories
    at once.** _[control]_
11. **Wildcards**, in or out: cards that ask the players to ask their own question.
    _[control, setting · game]_
12. **Fixed sets**: The 36 and the Colbert Questionnaire, played start to finish, each with its
    own colour. _[control, deck choice · game]_
13. **Shuffle**: Arc (deeper step by step, back up by the last card) or Random.
    _[control, setting · game]_
14. **How many cards an arc takes**: 5 to 30 in steps of five, only with Arc. _[control, setting · game]_
15. **Three** and **Twist**, each off or on. Twist: the question comes with a new angle on it.
    _[control, setting · game]_
16. **Who the questions are about**, from You to Us, in steps. _[control, setting · game]_
17. **A way to take the chosen deck** and start a fresh hand with it. _[control · game]_

### A fixed set chosen
18. **What the set is**: a line on what that set does. _[information · game]_

## 3. The menu

A list of choices and paths. Each line shows its name, a line on what it does, and how it
stands now. _[menu]_
1. **This game**: save it, or start over (every card back in, freshly shuffled). _[control, action]_
2. **Played** and **Favourites**, each with how much is in it. _[control, link]_
3. **Ways to play.** _[control, link]_
4. **Intermezzo**, a pause after each arc, on or off: in the dev version only. _[control, setting]_
5. **A way to close it.**

## 4. Played

The evenings kept and the cards drawn so far. _[menu · around]_
1. **What this is, Played, and a way back.**
2. **Saved games**: pressing one plays on with it; the one being played can be renamed, deleted or taken to
   another device as a file.
3. **Drawn so far**: every card drawn, each with its category's name and colour, its question
   and a way to keep it as a favourite. A question pressed here comes next.
4. **A way to open a game from a file.** _[control, action]_
5. **When there is nothing yet**: nothing saved, nothing drawn. _[information]_

## 5. Favourites

The cards kept as favourites. _[menu · around]_
1. **What this is, Favourites, and a way back.**
2. **The kept cards**, each with its category's name and colour, its question and a way to stop
   keeping it. A card can be brought back onto the card screen.
3. **When there is nothing yet**, and how a card gets here. _[information]_

## 6. Spotlight

The question big, for reading out or passing round. _[screen · game]_

### Default
1. **The card**, the question, its category and the category's colour. _[centre]_
2. **A way to keep the question as a favourite.** _[control, action · around]_
3. **A way to turn Three on or off.** _[control, setting]_
4. **A way to the card before and the card after**, shown until both have been used. _[control, hint]_
5. **A way out**, back to the card screen; on a phone's side, turning back is the way out.
   _[control, link]_

### Other states
The start card, Three's choices with a way to three others, no category chosen, and the pause.

## 7. Ways to play

How to play round the table. _[screen · around]_
1. **What this is, Ways to play, and a way back.**
2. **The opening line**: "This isn't a quiz. It's a door, left slightly open."
3. **Six ways to play**, each with its name, a few lines on how it goes and a picture of it:
   Round the table, Ask someone, Pass the deck, Both of you, Choose your card, On
   your own.
4. **Two closing lines**: invent your own; no winners, no right answers.
