# Between Us: question review note

Load this note on its own. It is about the question cards only.

Between Us is a question card game that brings people together: friends, dates, colleagues,
strangers. A card brings something up about the person: who they are, what they want, how they
think. A story, a confession, a position or a theory about themselves all count, as long as it
shows the person. The best cards catch the gap between who someone thinks they are and what they
actually do. What a card should leave behind: "I'd never have guessed that about you", or better,
"I didn't even know this about myself".

## This job, in this repository

You are working in the real Between Us repository. Its `CLAUDE.md` makes every session "the
Keeper"; for this job you are a reviewer only. Card text in `questions.js` is never changed:
everything you write is a proposal in a new file, `fable-out/question-review.md` at the
repository root. Commit it to a branch named `fable` (create it from `main` if it doesn't exist)
and push that branch, so the owner can see it. Never commit to `main`.

Come to it fresh: don't read the change log, the bench or the retired names in
`questions/between-us-deck.md`, the git history of the cards, or anything under
`.claude/keeper/` other than the files named here.

## What to read

1. This note: what to check and how to present what you find.
2. The cards: `questions.js`, the `NEWDECK_CARDS` list, 35 categories of 12 cards in the order
   the app holds them. A card's number is its place in its category, 1 to 12. Leave out Colbert,
   The 36 and Magical (`COLBERT_CARDS`, `ARON_CARDS`, `MAGIC_CARDS`: separate sets) and `RETIRED_CARDS`.
3. The categories: `categories.js`, `CATEGORIES`: each category's name, its depth (`band`, 1 to
   7), its line in the app (`desc`) and its chapter (names in `CHAPTERS_META`).
4. What each category is about and where it stops: the "WRITER BRIEFS" section of
   `questions/between-us-deck.md`.
5. Why the deck asks the way it does: `fable-questions/question-research.md`, the research
   (theory and direction, not rules). It ends with an open question you may explore: a depth for
   each card.
6. How a card is built: the "HOUSE STYLE" section of the same file (stop before its "How this
   works in practice" part), `.claude/keeper/cards.md`, and the "Cards and words" part of
   `.claude/keeper/taste.md`.

## What to check

### 1. Doubles

Two cards that get the same answer out of people are a double, even in different words or in
different categories.

- Check every card against the whole deck, not only its own category. Search the key nouns and
  verbs of each card across all 35 categories (grep `questions.js`).
- A double can be the same subject asked the same way (two cards about a nickname), or the same
  ask in a different frame (the best meal ever and the one meal you'd eat forever).
- Also flag near-doubles: two cards in one category that would produce mostly the same story.
- Flag one category that covers another's subject when the briefs say it belongs to the other
  (the "Where it stops" lines in the writer briefs).
- For each double, say which card fits its category's brief better, and why.

### 2. Depth

Every category has a depth from 1 (an icebreaker) to 7 (confrontational): how much its cards ask
you to reveal. It is scored by what the actual cards ask, not by topic, so an After Dark category
can sit at 3 and a non-sexual one at 7.

- Every card sits within one step of its category's depth. Flag each card that is lighter or
  heavier than that, with how far off you think it is and why.
- A hand of cards follows an arc, the way a good evening does: about the first half rises, then
  a deeper stretch of about a third of the hand holds one to three of the deepest cards, and the
  last fifth comes back down to a medium last card. So each category needs cards spread across its
  own range, not all at its lightest or heaviest point. Flag categories whose twelve cards
  cluster.
- Flag categories whose depth number no longer matches what their cards ask overall. Depths are
  where things stood when they were set and may move; say what you'd move it to.

### 3. Starting words

A card that starts like its neighbours reads as a machine.

- About six in twelve cards per category should start with a question word (What, Which, When,
  Who, How, Where, Why), eight at most. Count them per category and flag those over eight.
- The rest ask in other ways: an open sentence that trails off ("The time you went gloriously too
  far…"), a statement with a short ask, a scene, "Name…", "Quote…", "Point to…". The open
  sentence comes first among these. Flag categories where one shape takes over.
- Flag repeated openings across the deck: the same first two or three words on several cards ("What's
  the most…", "When did you last…").
- Flag "Tell about…": it reads as an order, and most such cards read better with those words
  taken out. A card invites; it doesn't order.
- Flag repeated devices too: the list of three with a dash and a twist, the mirror "X, and what X
  does to you", lists of subjects lifted from the cards.

### Also worth flagging

What the house style asks of every card: one question per card, concrete over abstract, at
most 95 characters, answerable by someone without a special story, nothing assumed about a
player's life (partner, children, money, a big group of friends), the spaced em dash. Only flag
these where you see them; the three checks above come first.

## How to present it

The card text is the owner's. Never rewrite a card as if it were settled: everything you write is
a proposal, and the owner approves exact words.

**Citing a card.** Every card you mention stands alone on its own line, in bold, as category,
number (its place in the category, 1 to 12) and its text in quotes:

**Wish, 11, "What do you want that would surprise the people who know you?"**
Comment: your remark on this card, on the next line, not bold.

(Quote each card exactly as `questions.js` has it.) A
group of cards is never mentioned without every card shown in this way.

**Findings.** Group them by check (doubles, depth, starting words, other), and number them in one
running count across the whole reply, so the owner can answer with numbers.

**Proposing a new card for a slot.** In this order:
1. Decide what the card should get out of people, and check that almost everyone has an answer.
2. Write three alternatives for the slot, each a complete card exactly as it would read, at most
   95 characters, numbered. They differ in substance (a different object, act, person or frame),
   not in wording, and at least one of them is not a question.
3. Check each alternative against the whole deck for doubles, and say that you did.
4. Show it as plain text:

**Category, number, "current card text"**
Reason for change: …
Alternative 1: …
Alternative 2: …
Alternative 3: …

No pick: the owner chooses.

**Proposing a new or reworked category.** In this order: its line for the app (three numbered
options of different shapes that cover what the cards actually ask), what it is about, where it
stops against its neighbours, then its twelve cards judged as a whole, then built slot by slot as
above.
