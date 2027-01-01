# Cards — how card work goes

Read before proposing, judging or changing a card, with `taste.md` (what makes a good
card). `CLAUDE.md`'s card lines come first. `panel.md` describes the card panel, which gives
feedback only. The two build orders below are fixed (`baseline.md`); the notes under them are craft.

## How a card is built

1. Decide what the card should get out of people, and check that almost everyone has an answer.
2. Write three alternatives for the slot, each a complete question exactly as it would read on the
   card, at most 95 characters, numbered.
3. Check each against the whole deck except Colbert, The 36 and Magical, the retired cards and the
   bench in `questions/between-us-deck.md` (grep its key nouns and verbs), and say so; an unchecked
   claim is marked unverified. A benched card that fits the slot is offered as one of the three.
4. Show it as plain text, not a code block: the bold line `Category, number, "current question
   text"`, then `Reason for change: …`, then `Alternative 1: …`, `Alternative 2: …`,
   `Alternative 3: …`, each on its own line. No pick.

Craft notes:
- A card draws a concrete memory, not a theory about oneself. Open, position-inviting cards are a
  separate, wanted type.
- The three alternatives differ in substance (a different object, act, person or frame) and spread
  over two or three lines of thought. An example card shows tone and form, not the subject.
- Each slot has at least one alternative that isn't a question: an open sentence, a statement with
  a short ask, a scene, now and then "Name…" or "Quote…". "Tell about…" is rare.
- Borrowed devices miss: dating-app prompts, "if you ruled the world", desert island, superpowers.
- Write to the category's own subject and tone, not a neighbour's (Unwind is the experience and the
  why of leisure, Culture the tangible what; Attract is light and fun).
- Screen for what a card assumes about a player's life: group size (four friends at most is
  common), partner, family, money, children. Roots cards use family stories, things kept,
  grandparents, words and habits from home, not a sharp childhood scene.
- Each card sits within one depth step of its category's `band`. A band, a chapter and a category's
  borders are where things stood when they were set: moving them is as open as changing a card, and
  the user decides.
- After Dark is grown-up questions about sex that start a real conversation, Bare included. Its
  categories split by how far the answer goes and the kind of answer, not by subject.

## How a category is built

1. Its app line: three numbered options of different shapes that cover what the cards actually ask.
2. What it is about: its purpose and the subjects a card may cover, built outward from the purpose,
   mostly subjects no current card touches.
3. Where it stops: its borders with its neighbours.
4. Its twelve cards, judged as a whole, then built slot by slot as above.

App lines across the app vary in shape and trick. A preset tagline speaks to the people at the
table and to the cards. The line and brief live in the deck notes.

## Reading the user's answers

- A no to a proposed card, or no answer to it, retires its subject; "I like the subject, not the
  question" keeps the subject. A rejected idea comes back only when the user asks for a rephrase.
- A comment on one card changes that card only. A category the user called good gets no rework
  proposal without a concrete break.
- Silence on a list of cards to change is agreement. A message with no card answers means not
  looked at yet.
- In a long round, a reply reports what landed, one line each, and holds only what is new.

## Changing the deck

- A card change edits `questions.js` and adds a change-log entry in the same commit (slot,
  question number, old text, new text, why, rewording or replacement).
- A rewording keeps the question number; a replacement gets the next free number and the old card
  moves to `RETIRED_CARDS`. Numbers are never reused.
- A displaced card is removed, not benched, unless the user says "bench it".
- `questions/between-us-deck.md` holds retired category names, the bench, house style, writer
  briefs and the change log.
- The report cites every changed card in full, old and new.
