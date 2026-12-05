# Between Us: new alternatives for the cards to change

Load this note on its own, after your card review (`fable-out/question-review.md`). It is about
question cards only. Everything in `question-review.md` about this job still holds: reviewer
only, `questions.js` never changed, no pick, the owner approves exact words, and the citation
format.

## The ask

Your review flagged 46 cards to change and gave three alternatives for each. The owner wants new
alternatives for those cards. Write a fresh set of three for every one of those 46 slots, new
ones, not your first set reworded. Where your first set holds an alternative you still think is
the strongest, you may keep it, marked as kept from round 1, as long as the other two are new.

Leave out the cards you flagged without alternatives (including Kink 10): those are the owner's
call first.

## What you may read now

Your first review came to the deck fresh, so some alternatives may repeat something the owner
already turned down or retired. For this job, read what you were kept from before, in
`questions/between-us-deck.md`:

- "ARCHIVE — retired category names" and "BENCH — cards parked for later";
- the "Change log": what was replaced, why, and what the owner picked or turned down;
- `RETIRED_CARDS` in `questions.js`.

How to use them:

- A card the owner turned down or retired retires its subject for that slot: don't bring it back
  in other words.
- A benched card may be offered for the slot it was benched for; say that it is from the bench.
- Where the change log shows the owner chose a slot's current card from several on purpose, say
  so in the reason for change, so the owner sees the card was picked once.

Still leave the design history alone: this job is cards only.

## How to build each slot

As in `question-review.md` and `.claude/keeper/cards.md`, in this order:

1. Decide what the card should get out of people, and check that almost everyone has an answer.
2. Write three alternatives, each a complete card exactly as it would read, at most 95
   characters, numbered. They differ in substance (a different object, act, person or frame), not
   in wording. At least one is not a question: an open sentence first, also a statement with a
   short ask, a scene, "Name…" or "Quote…". No "Tell about…".
3. Each sits within one step of its category's depth (`band` in `categories.js`). Where you
   proposed moving a category's depth, write to today's number and say what would change at your
   proposed one.
4. Check each against the whole deck (except Colbert, The 36 and Magical), the bench, the retired
   cards and the change log, and say that you did and what you searched.

## How to present it

Into `fable-out/card-alternatives.md`, grouped by category in the app's order, numbered in one
running count across the file so the owner can answer by number. Per slot:

**Category, number, "current card text"**
Reason for change: … (point to your finding number in the review)
Alternative 1: …
Thoughts: what it gets out of people, the follow-up it invites, where it could fall short.
Alternative 2: …
Thoughts: …
Alternative 3: …
Thoughts: …

No pick. Commit to the `fable` branch and push it; if pushing is not possible, leave the file
ready to zip with the rest of `fable-out/`.
