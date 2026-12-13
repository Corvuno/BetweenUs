# Product

<!-- impeccable:product-schema 1 -->

The full, agreed vision is `.claude/keeper/vision.md`; this is the short record Impeccable reads.
The look is in `DESIGN.md`.

## Platform

web

## Users

Anyone curious about people: friends, colleagues, dates, strangers. Played in a queue, in a car on
the way home, at work introductions and team-building, with one friend or six, on dates. Also a
first visitor looking through it on their own.

## Product Purpose

A way into another person. A question card game that lets a conversation go where it rarely gets to
on its own, in steps. What it leaves behind: surprise at someone else, sometimes at yourself, and the
pause before an answer.

## Operating Context

You open it and draw. Everything beyond the draw (presets, chapters, categories, Twist, the ways to
play) is there to discover once you're curious.

Design starts from how the game is played. It goes wherever there is room for a conversation: around
a table, standing in a queue, side by side in a car. Usually one phone serves the whole group: it is
held, handed on, and laid down when there is somewhere to lay it. One person reads the question aloud,
or everyone leans in and reads it at once. So a screen is seen by several people at the same moment,
from different sides and distances, often by someone who isn't holding it.

Most play is on a phone, and it starts upright, the way people hold their phones; the upright phone
leads every design. Turned sideways it gets a layout of its own, which may look different.

The group is two to eight people: friends, colleagues, a date, a team session. It is played at any
time of day, in good light and bad, so nothing relies on a dim room.

Every screen is read at three distances. From across the table, the screen is a shape: what it is showing
and where the question sits must be clear from there. At arm's length, the question reads in full.
Up close, the detail and finish reward the person holding it. The test is to blur a screen to
thumbnail size: what still reads is what reads from across the table, and that should be the card
and its question.

A big screen, a laptop or a TV, serves both a group in a room, reading from a distance, and two
people side by side, reading at arm's length. The same screen has to work for both.

## Capabilities and Constraints

- The card screen focuses on the question, and the question alone, plus the controls needed to play.
- Everything else is hidden or layered.
- No card other than the current one is on screen (Three's three cards are the exception).
- An element exists on phone, computer and Spotlight alike, or not at all.
- Card text lives in `questions.js` and is never changed without the user approving the exact words.

## Brand Commitments

- The name Between Us, its title and the graphic under it.
- "Draw" is the verb for every card action; no gambling or card-table words.
- Fixed in the look: the title font, the question font, the category header above the question, the
  card's shape and its top line in the category colour (`DESIGN.md`).

## Product Principles

- The question is the point of every screen.
- Discovery over instruction: the draw first, everything else when curious.
- One app on every device, not a set of separate screens.
