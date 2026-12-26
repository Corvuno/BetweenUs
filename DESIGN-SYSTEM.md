# Between Us: design system

What applies on every screen of the app. Where this file and the code disagree, the code wins.
The parts themselves, drawn and with their exact values, are on the page `design/system/index.html`
(`python3 design/system/src/build.py` writes it again after a change); why they are the way they are
is in `DESIGN.md`. Each screen has its own file in `design/` (index at the end).

Category, chapter and deck colours are content, not chrome: they live in `categories.js` and
`config.js` and stay outside this file.

## Where the values live

- `styles.css`, `:root`: the colours of words, ground and gold, and the two movement curves.
- `INK` in `frame.js`: the same colours for what is drawn in SVG. A colour that is in both has one value.
- `FACE` in `screen.js`, `GEO` in `frame.js`: what stands where on the card, in the card's own units.
- `SPOT_PLACES` in `spotlight.js`: the same for Spotlight.
- `EASE` and `MOVE` in `motion.js`: every curve and time of the card's movement.

A new part takes these names. A value of its own is a sign that the part doesn't belong yet.

## Units

Nothing is sized for one device. `layout()` measures the window and sets:

- `--t`: the size of the words and signs round the card.
- `--k`: the size of the card. The card is 350 by 490 units upright, 490 by 350 wide.
- `--u`: the size of Spotlight's drawing.
- `1rem`: a hundred units of a sheet, so `.13rem` is a sheet's 13px text.

Three shapes: `upright` (a phone, a narrow window), `side` (a phone on its side: Spotlight only) and
`wide` (a computer, a tablet on its side, a square window). `shapeNow()` decides.

## Colour

| Name | Value | For |
|---|---|---|
| `--ground` | #0e0c0a | the table |
| `--surface` | #1a150f | the card, and what lies on a sheet |
| `--lip` | #292116 | a surface's edge, where it catches a little light |
| `--bright` | #e2c27e | leads: what can be pressed, the frame's bright line |
| `--dark` | #a48047 | carries: outlines, signs at rest |
| `--light` | #efd9a6 | the crown's point, a wildcard |
| `--hover` | #fff0cf | a pressable word or sign under the mouse |
| `--pressed` | #fff0cf, with a mouse `--deep` | the same while it is held |
| `--deep` | #b38a4a | gold with its light taken down |
| `--dots` / `--hair` | #75623f / #39301f | the dots that lead to a number / the thin line under a row |
| `--cream` | #f0e8d8 | the question |
| `--name` / `--lit` / `--stone` | #e6dccb / #d8cdb9 / #b5a892 | a setting's name / a sentence under what is on / every other sentence |
| `--rest` | #8d836f | nothing here to press yet |

Two colours carry meaning. The deck's colour stands outside the card: its name, the lines beside the logo, the
crown of The Deck. A Custom deck wears up to three of its categories' colours, from left to right. The category's
colour stands on the card: its name, its line in the frame, the crown, the counter's stone. On the start card the
frame is gold only. After Dark adds one red (`INK.mark`), rising from the card's foot.

## Letters

| Voice | Letters | For |
|---|---|---|
| Title | Poiret One | the name, nowhere else |
| Question | Bodoni Moda italic 550 | a question, wherever one stands |
| Press (`.press`, `.list`) | Federo capitals, firmed by a stroke in their own colour, set close | what can be pressed |
| Info (`.say`, `.num`, `.sn`, `.name`, `.label`) | Jost | everything that tells and can't be pressed; a label in thin, wide capitals (.28em) |

A question steps down in size only when it doesn't fit at the one before (`FACE.q`, `SPOT_PLACES.sizes`); every other
text keeps its size. `typo()` sets the quotes and keeps the last two words of a sentence together.

## Lines and shapes

- Three weights: the bright line, the outline in dark gold, the fine line. They keep their relation when a drawing grows.
- Lines turn at the same shallow angle (`SHALLOW`), and end in a point or behind something, never in the open.
- The pointed shapes (crown, corners, diamonds, stones) come from one family in `frame.js`; the signs (`SIGN`) are
  drawn in the same line.
- A small diamond is filled for in and hollow for out. An arrow down means: this opens. An arrow right: this goes on.
- Buttons have no outline and no box. Letters, colour and place say what can be pressed.
- A surface that lies on another has a lip that catches light and a shadow under it.

## What a press does

- Hover and keyboard focus are separate: every `:hover` sits in `@media (hover: hover) and (pointer: fine)`, so nothing
  stays lit after a finger; focus draws a gold line around the part, only while someone moves with the Tab key (`press.js`).
- Every press on a phone has at least 44 by 44 pixels, however small its sign.
- What is pressed goes light at the touch and fades back in .24s, so the light is still there when the finger lifts. Its own letters or
  sign do it: gold goes to `--pressed`, a question from cream to gold, a coloured name brightens in its colour. Nothing moves and nothing
  stays lit. `press.js` marks it with `.down`, because a browser holds its own `:active` back until the finger lifts.
  The colour a phone's browser lays over what is touched is off for the whole page (`html` in `styles.css`).
- Under the mouse the whole of a pressable thing takes the full light, never only its arrow. It is lit already then, so a press with the
  mouse takes the light down (`--deep`) instead, and it comes back as the button is let go. The diamond and the lines that say what is
  picked stay out of both. Where the lights are down on the last card of an arc, the row under the mouse comes up once
  the mouse moves; one left lying there lights nothing.
- What is pressed answers at once. A setting takes effect where it stands; nothing needs saving.
- Signs that aren't needed all the time sink to a third of their strength when nobody touches the screen, and keep working.

## Movement

Two curves: `--ease-out` for what comes in, `--ease-move` for what travels. Colours and states ease in about .2s.
Nothing on the card screen keeps moving, except the logo on the start card, which breathes. With reduced motion
nothing travels: things fade in 150ms. Movement never holds a press up. The card's own movement: `design/motion.md`.

## Index of `design/`

- `parts.md`: what each screen has to hold, and why.
- `card-screen.md`: the card, the start card, Three, Twist, and the rows around the card.
- `spotlight.md`: the question alone, and what turning a phone does.
- `sheets.md`: The Deck, the Menu and what opens from it.
- `motion.md`: the draw, the turn, a sheet.
- `system/`: the page with every part drawn.
- `shelved/start-cards/`: the start cards with a drawn back; `index.html` shows them moving.
