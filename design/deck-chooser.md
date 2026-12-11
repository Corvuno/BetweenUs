# The evening chooser (The Deck sheet)

A box with three things in it: a printed leaf lying on top (the presets), the chapters standing in a well as
cards, and a plate on the floor (the settings). The sheet "What kind of evening?": Start from (ten presets), a
Chapters heading with None and Open all, eight cards (six groups, Wildcards, Fixed Sets), the plate with Shuffle,
Cards, Three and About, Select deck fixed at the foot. Chapter and category colours stay content colour, set from
`config.js` / `categories.js`. Heading: `deck-heading.md`; category lines: `deck-category-lines.md`; docked on a
computer: `deck-docked.md`. The look is the same on the phone sheet and on the docked panel, at the panel's own width.

**The box.** The sheet's ground is `--deck-box` (#0f0c0a). Named values for the box (`DESIGN-SYSTEM.md`):
`--deck-leaf` (#17130f, the leaf and plate), `--deck-well` (#0a0807), `--deck-card-a` / `--deck-card-b` (#110e0c to
#0b0908, a card's face). Sizes and tracking are the named steps: small capitals `--fs-1`, names `--fs-2`, category lines
and hints `--fs-3`, chapter lines and counts `--fs-4`.

## Readability
Every text measures at least 4.5:1 against its ground, as drawn.
- **Off is a solid colour, never an opacity.** Not-picked words are `--stone`; a preset's off name is its colour 48%
  into `--stone`. Picked is cream, sand or the item's own colour, plus the marks (weight 600, a lit line).
- **Hairline faces are firmed.** The counts (Poiret One) take a `--firm` (.4px) stroke in their own colour, the
  italics (Bodoni Moda: chapter lines, category lines, hints) .22px, as the title is firmed (`--title-stroke`).
- **No small capitals under `--fs-1`**; small words are Jost 500.
- **Leaders** (dotted runs between a name and its count) are at .32 strength with 10px clear of both words, so in a
  short row they shrink instead of touching the letters.

## The leaf (`.preset-host`)
A frame shared with the plate: a sheet a little lighter than the box (`--deck-leaf`), its corners stepped twice, one fine
gold line inset (.42), a small gold dot at each corner (nine-sliced SVG as `border-image` in `--frame` on
`.cat-area`, so it takes any size), and a drop shadow. It lies on top (`z-index:3`) and scrolls with the sheet.
- **Start from**: caps, `--fs-1`, `--track-3`, `--gold-l`, between two 34px hairlines.
- **Ten presets, two columns** (`.preset-row`, `column-gap:20px`), in this order: Everything and Balanced on top,
  then row by row Strangers / Coworkers, Friends / Close friends, Date / Partner, Family / Yourself. A row is 38px.
  There is no "Who's here" caption.
- **A preset**: a diamond in its colour (hollow while out, filled when picked), its name (`--fs-1`, `--track-1`, caps),
  a leader, its count in Poiret One (`--fs-4`; the cards in the categories it switches on, from the deck). Out: the
  name is its colour 48% into `--stone`, the count `--stone`. Picked (`.active`): the name its colour 78% into
  `--cream`, weight 600, the count cream, a lit line beneath (2.5px, dark-colour-light-colour-dark) with its light rising from it.
  Close friends' name uses its lightened tone (`--tc`, #8875aa).

## The cards (`.chapter-group` x 8 in `#chapters`)
The Chapters heading (`#chaptersLbl`): caps `--fs-1` `--gold-l`, a hairline, then None and Open all in the
`.deselect-btn` style (`--stone`, 500, hover gold) with a faint middle dot between them. "Open all" reads "Close all"
once every shown chapter is open. The cards sit in the well (`.play-sect--1`).
- **A card**: radius 7px at the top, a face a breath lighter than the well, a fine side edge fading down, a soft
  shadow above. Its colour is `--c` (set by `paintStation` in `ui.js` from `CHAPTERS_META`, Wildcards' card colour, Fixed Sets' pale metal).
- **State is the line along the top.** A lit 2px line in the card's colour (dark, colour, light, colour, dark) runs
  as far as the share of its reachable categories that are on (`--share`, 0 to 1, set by `ui.js`), with a faint light
  below it; a faint 1px line in the same colour (42% into the box) runs the whole width under it. Width eases over
  `--ch-ease` (.4s); instant under reduced motion.
- **Row**: name (Jost 500, caps, `--fs-2`, `--track-2`), a leader, the count "n / total" (Poiret One, `--fs-4`) and a
  celadon chevron (10 x 7). Out: name, count and line `--stone`. On or partly on: the name its lightened word colour
  `--lit` (per chapter, in `styles.css`; Wildcards and Fixed Sets keep `--stone`) at 600, the count cream, the line
  `--sand`. The line under the row is Bodoni Moda italic `--fs-4`.
- **Tapping the name** switches the group (the name button stretches over the card); the count and chevron
  (`.ch-fold`, a 44px-tall target kept inside the row) fold it. Folding never touches the selection. Several can be open at once.
- **Fold timing**: opening or closing a group's categories, and a group a preset hides or brings back, takes `foldMs`
  (top of `ui.js`): 170ms plus 0.55ms per pixel travelled, at most 560ms, closing at 0.8 of that.
- **Open card** (`.chapter-panel`): its categories on the card's face in two columns, each with its own line
  (`deck-category-lines.md`).
- **Wildcards** (`.ch-fold--row` in `.chapter-group--switch`): lit as far as it is on (all or nothing); the On / Off
  word at the right in `--stone`; one switch for the whole row.
- **Fixed Sets** (`.ch-fold--row` in `.chapter-group--fixed`): lit only while Colbert or The 36 is picked; the whole row
  is the fold, a chevron at the right; Colbert and The 36 inside are built like categories (name, then the line from `categories.js`).
  Picking one lights it, as every pick does, and Select deck starts it at its first question. A fixed set plays every
  card in its own order, so while one is picked the plate has nothing to set and steps aside, and None and Open all go
  with the chapters they act on (`body.fixed-seq-mode`).
- **A group a preset hides or brings back** opens or folds by its real height (`setChapterHidden` in `ui.js`), settling
  from 6px above while it fades; rows that change together go 40ms apart from the top. Instant under reduced motion.
- **Hover** (mouse only, docked): the name of an out card goes to cream; a lit one keeps its colour.

## The plate (`.seg-row`)
Shuffle, Cards, Three and About in the leaf's frame, a row each split by a `--dim` hairline. The name is at the left in
a fixed 76px column (`.seg-head`: `--fs-1`, `--track-2`, caps, `--stone`), the choices right of it, the hint under
the choices. Cards keeps 5, 10, 20 and All (All shows outside Arc).
- **Targets**: the words stay small, and each gives a finger at least 44px each way: it reaches halfway to its
  neighbour (the numbers stand 26px apart for it), the first reaches left into the name column, the last to the right.
  The After Dark ✦ beside its name has a 44px target too.
- **A choice** (`.shuffle-toggle-opt`, `.limit-btn`, `.three-opt`): a word in Jost `--fs-1`, `--track-2`, caps, 500, `--stone`;
  the picked one cream, 600, with a lit line beneath in the plate's gold (`--gold-l`). Words keep their bold width
  (`.pick-word`), so nothing moves when another is picked.
- **About** (`#lean`, the You–Us stops): YOU at the left and US at the right (`--stone`; the side it leans to cream,
  600), nine dots between them in `--gold-l`: dim, the middle one a small hollow diamond (no lean), the chosen one 8px
  and full with a lit line beneath it, the dots between the middle and the chosen one lit. An invisible range input
  over the dots takes touch, a tap on a dot, keys and screen readers. A preset moves it; nothing else does.
- **Their hints** (`.seg-hint`, `HINTS` entries `shuffle`, `cards`, `three` and `lean` in `state.js`): one text under each
  setting's choices, aligned with them, Bodoni italic `--fs-3` in `--stone`; phone and computer alike. Words: under Shuffle "Arc lets the questions go deeper step by step and come back up by the last card.
  Random: any order."; under Cards "how many questions before a pause"; under Three "Each draw shows three questions;
  you pick the one you ask or answer."; under About "Towards You: more questions about the one answering. Towards Us:
  more about the two of you." Each goes for good once its own setting is changed; "Show hints again" brings all back.
  A row closes up when its hint goes (`motion-details.md`, "Hints"); instant under reduced motion.

## The foot
**Select deck** (`#catGoBtn`): `--gold-l` Jost 600 `--fs-4`, `--track-3`, caps, a dot, a hairline and a ring either
side, no fill; it closes the sheet and draws. Hover cream, press scales to .98.

## The pick marks, by kind
- Presets, Shuffle, Cards, Three, About and Colbert / The 36 when off or on show the pick with a lit line beneath the
  word (or the row); chapters and categories carry it along their top. Off is a faint line in the item's own colour.
- **Lightened word colours** (text only, this sheet only). The real colours are too dark to read as
  small text, so `--tc` / `--lit` is a lighter version of the same hue: World #3b8c68 (real #2d6a4f), Roots #9f7755
  (#866448), Deep #6979c3 (#4e60b8), Raw #008b9d (#008495), Shadow #837899 (#615874), Us: Intimate #cd5861 (#a13039),
  Flesh #c45b81 (#832f4d), Carnal #db4b52 (#8d1c22), Bare #dc3b96 (#b52074), Kink #ce4d9e (#742055), Close friends
  preset #8875aa (#75609c); chapters Arrive #c99a41, The Surface #55b862, Beneath the Surface #58a7c6, Into the Deep
  #8a63cf, Between Us #e0608f, After Dark #d4606b. Lines, cards and everything outside the sheet keep the real
  colours; `config.js` is unchanged.
