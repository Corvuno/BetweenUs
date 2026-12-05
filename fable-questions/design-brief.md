# Between Us: design brief

Load this file and `fable-questions/open-issues.md`. You are working in the real Between Us repository; everything
else you need is in it, at the paths below.

## What you're designing for

Between Us is an Art Deco question card game for the phone and the computer: you open it, draw a
card, and a question starts a real conversation between friends, dates or strangers. It works,
people like the cards, and most of its parts are liked on their own. The problem is that the app
doesn't look like one thing yet. Your job is to help find its **one visual language**: a look,
feel and behaviour that comes back on every screen, so the app reads as one object instead of a
set of nicely styled parts. `open-issues.md` says what is open and what is settled.

The owner brings the idea, the taste and the final pick. You bring the design ideas and the
judgement. The owner doesn't program and reads on a phone.

## This job, in this repository

- The repository's `CLAUDE.md` makes every session "the Keeper", the product's partner who runs
  the whole project. For this job you are a designer only. Its hard lines still hold: card text
  in `questions.js` is never changed, and `between-us-classic.html` and `between-us-first.html`
  are never touched.
- **Don't change the app, and never commit to `main`.** Put everything you make in a folder
  `fable-out/` at the repository root. Commit it to a branch named `fable` (create it from `main`
  if it doesn't exist) and push that branch, so the owner can see your work. Push again whenever
  you add to it.
- **Come to it fresh.** Don't read the design history: `.claude/keeper/agreements/`,
  `.claude/keeper/history/`, `.claude/keeper/cases/`, `.claude/keeper/learnings.md`,
  `.claude/keeper/state.md`, `design/shelved*`, past rounds anywhere, or the git log of design
  work. Read only what is listed below.

## Read in this order

1. `.claude/keeper/vision.md`: why the game exists, who plays it, the rules every screen keeps.
   `PRODUCT.md` is the short version.
2. `DESIGN.md`: the design overview, what Between Us wants from its look. What it calls fixed is
   open for this job (`fable-questions/open-issues.md`, "Today's choices").
3. `fable-questions/open-issues.md`: what we're trying to solve, after your own first read (below).
4. `.claude/keeper/references/way-of-seeing.md` (its images sit in the same folder) and
   `.claude/keeper/references/moodboards/`: how the owner looks at Deco. Read how things are
   drawn, not what they are. The rest of that folder is the owner's reference library; use it
   freely.
5. `.claude/skills/art-deco/SKILL.md`: general Art Deco craft. Load it before drawing anything.
6. `.claude/skills/impeccable/`: design craft (`reference/new-work.md`,
   `reference/new-work-world.md`, `reference/craft-floor.md`, `reference/critique.md`).
7. For detail when you need it: `DESIGN-SYSTEM.md` (today's named colours, type sizes and lines;
   reference, not a cage), `design/card-screen.md` (how today's card screen is built) and
   `.claude/keeper/look.md` (how the app looks, moves and reads now).

## Seeing the app

Run it yourself and look before you design. Serve the repository root (for example
`python3 -m http.server 8765`) and open `between-us.html`; a phone is about 390 x 844, a computer
1440 x 900. The computer layout switches on from the window's shape. In a headless browser the
Google Fonts request can hang and `backdrop-filter` may draw white: block the font requests and
turn `backdrop-filter` off for screenshots, and allow for the wider fallback fonts.

Screens worth seeing: the card screen mid-hand (draw two cards), The Deck (tap Selected deck),
the menu, the start card, Spotlight, and the computer layout.

## Run wild

You are free to rethink the screens and everything on them boldly: the layout, the title, the
divider, the controls, The Deck, how a hand moves. Nothing here is a halfway house to protect.
Only three things are the owner's picks, and even those may change for a strong reason: the
card's shape, the metallic line along its top edge, and the question style. Everything else in
these files is direction and context, not a limit.

## Start with your own read

Before you open `fable-questions/open-issues.md` or design anything, use the app on a phone size and a computer
size and write your own read into `fable-out/first-read.md`: what doesn't work, what doesn't fit,
and what you would change, the layout included. Plain words, numbered, your opinion. Then read
the open issues and say where your read agrees with them and where it doesn't.

## How to work

- **Today first.** Every option is shown next to today's version of the same screen, same crop,
  and must be better than today, not just different.
- **A round is 3 really different options plus 1 outlier.** Different means a different idea of
  how the thing works and feels, not the same idea in another colour or material. The outlier is
  the furthest-out design that still works and is still clearly Deco; never a stripped-down copy
  of today.
- **Every element and the layout may change, in any option.** The arrangement, the title, the
  fonts, the divider, the card's frame and every control are today's choices, not fixed parts (`fable-questions/open-issues.md`, "Today's choices"). Change
  what your idea needs, and say what you changed and why.
- **Judge before showing.** Check each option against the ask, against today and against
  `DESIGN.md`. An option that doesn't hold gets replaced by a new one, so the round always
  arrives full (3 + 1).
- **Show options blind and numbered.** No favourite, no ranking. One running number across the
  whole message, so the owner can answer "2 and 4". Add a short note of what you dropped and why.
- **Every mark has a reason you can say.** Nothing scattered, nothing seeded-random, nothing
  added because the space felt empty.
- **Start from what each part is and does**, and from the world the game lives in, rather than
  from today's buttons and panels.
- **References give qualities, not objects.** How lines bundle, where space is left, how the eye
  is led. Never copy a reference's layout or objects.
- **A no asks for a new idea**, not a patched version. A liked part comes back exactly as it was
  seen.
- **One phone per option** is enough; check other sizes yourself.
- **Describe options by what they do and how they feel**, in plain words, not in measurements.
- **Clear first, then pretty.** The question on the card is the point of every screen, and every
  control is found without thinking.

## What to hand back

In `fable-out/`: each option drawn on the real screens it touches (at least the phone card screen;
The Deck when it is in scope; the computer card screen when the layout differs), today's screen
first, as images plus the HTML/SVG that draws them, and a short `notes.md` with one paragraph per
option: its idea, how controls show they can be pressed, and the reason behind each kind of mark.
Keep card text exactly as the app shows it.
