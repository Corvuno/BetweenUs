# Agreement — the evening chooser (2026-10-18)

Approved by the user 2026-10-18 ("show me some options" after the draft).

## Why
The sheet headed "What kind of evening?" feels clunky and unclear. Two jobs share one long
scroll: picking an evening, and mixing your own categories. Explore categories was folded
away to fix the layering; it didn't work well. The user and friends regularly mix
categories across chapters (e.g. Carnal, Past, Connect, Deep), on the mood of the moment.
The user never uses the Depth and Focus sliders.

History: mix-and-match used to be its own tab. It confused people because the tabs had
fancy names, felt like separate paths, and sat on top.

## C) How it works
- The sheet opens on the evening only: Start from (presets), Chapters, Shuffle and Cards, Draw.
- Depth and Focus sliders go from the sheet. Each preset keeps setting them underneath
  (ui.js preset intent values), so presets play exactly as now.
- "Explore categories" becomes one plainly named door at the bottom. It opens its own view:
  every category from every chapter side by side, All / None, Fixed Sets (Colbert, The 36).
  A clear way back to the evening.
- The door is an extra, never a second path: no fancy name, not on top.

## B) Looks
Mockup rounds, each on its own link, the current sheet next to the options, one real
rethink per round. The builder builds only the chosen mockup. Door wording and how the mix
view opens are shown as options.

## A) Deck
Nothing changes.

## Does not change
Presets and what they select, chapter names and lines, Save, the main screen, the
time-of-day title, the cards. Draw without opening the sheet plays as today.

## Done when
The evening part fits one phone screen without scrolling; the mix door can't be mistaken
for a second path; the user picked a mockup and it's built and live.

## Rounds
- Round 1 (2026-10-18): https://claude.ai/artifact/7z6eYydX1a8DVzC2s2d2Hc — current, Trimmed, Two steps, Layers (rethink).

## Change 2026-10-18 (after round 1)
The user liked round 1's mix view (categories grouped under their chapters) and asked to make it
the same view: each chapter on the evening sheet unfolds in place to show its categories.
Replaces the separate door and mix view. The evening still fits one screen while folded.
- Tapping a chapter still switches it on/off; unfolding is a separate, clear target.
- A chapter with only some categories on shows that plainly (e.g. 1 / 5).
- Fixed Sets (Colbert, The 36) sit as the last fold in the same list. Abyss and Magical stay out.
- Sliders stay out, also when mixing (Keeper's call, the user may overrule). A mix plays with
  the preset's tuning as it was.
- The user picked Option 1 (Trimmed) as the base, with the chapters unfolding (2026-10-18).
  Tap heights stay as today (round 1 had shrunk them). Next: one mockup of exactly this,
  folded and unfolded, then build.
- Round 2 (2026-10-18): https://claude.ai/artifact/HHAV2hmi89asrdHZ8vXAnw — Option 1 with chapters unfolding; presets folded behind one row to fit.

## Final call 2026-10-18 (after round 2) — build this
The user: "this is the way to go… cleaned up, this is better." Build round 2 with these corrections:
- Start from stays unfolded: the ten presets shown as today (folding them was tried before;
  nobody touched them any more).
- The chapter row's left line stays as in today's app (one continuous line, not split into
  segments). A partly-on chapter keeps the colour running the full length, paler/lighter
  than a fully-on one. Same idea for the row tint.
- Everything else as round 2: chapters unfold via the count + chevron on the right, the row
  itself switches the chapter; categories in cream with the colour on dot + underline; None
  at the Chapters heading (no All); Fixed Sets as the last foldable row; Shuffle and Cards on
  one line, no Round heading; no sliders; After Dark mark next to its name.
- The sheet may scroll now (presets open). Draw Cards stays fixed.

## Built 2026-10-19
Landed on main. Shuffle/Cards one-line fix and spice-glow removal sent back once after the Keeper check. Open: a name for the sheet (the user asked 2026-10-19; options shown, waiting).

## Name 2026-10-19
The user: the sheet is called **The Deck** (heading of the sheet; the time-of-day question stays as the line under it). The card screen's label "Selected" becomes "Selected deck" (the " · tap to change" hint stays as today, hiding once learned).
- Round 3 (2026-10-19): https://claude.ai/artifact/QkFmv98CuXm1duJVUyepH3 — one picked look: A cream words + coloured dot, B words in own colour (lightens 11 colours, needs the user OK); Fixed Sets aligned; Shuffle/Cards as two labelled lines.

## One picked look 2026-10-19
The user: keep the presets' picked/not-picked look as the style for everything in the sheet. Built: word + dot in own colour, dim when off, full + underline when on, no glow; eleven dark colours lightened as text only in the sheet (the user OK); Fixed Sets aligned like categories; Shuffle/Cards as two labelled lines. Custom rule built the same day: Custom as soon as the deck differs from its starting preset, undo restores it. Open: tagline under the logo when Custom.

## Feedback 2026-10-20
The user: design good. Build: (1) preset lockouts back — a preset shows only categories in its on+available lists; chapters with nothing reachable hidden (Coworkers: no Into the Deep/After Dark; Family: no After Dark; etc.). Allowed-but-off categories stay selectable. Going Custom keeps the starting preset's limits; Everything/Balanced are the open starts. (2) Visible link between preset tap and chapters changing: changed rows ease into their new state, counts update visibly (Keeper's reading). (3) Open all / close all next to None. (4) Partly-on chapter clearer. (5) Custom tagline: "Off script."
